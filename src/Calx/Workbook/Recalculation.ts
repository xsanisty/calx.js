import { Cell } from '../Cell';
import { Sheet } from '../Sheet';
import { CircularReferenceConfig } from './CircularReferenceConfig';
import { collectInOrder } from './CircularReferences';

/**
 * Spilled arrays can touch cells that were not known to be affected when the
 * order was computed, which needs another round. The cap only matters for
 * spills that keep changing each other through a circular reference.
 */
const MAX_ROUNDS = 100;

/** Difference between two results, anything but two numbers is either equal or not */
function getChange(before: any, after: any): number {
    if (before === after) return 0;

    const change = typeof before === 'number' && typeof after === 'number' ? Math.abs(after - before) : NaN;
    return isNaN(change) ? Infinity : change;
}

/**
 * Repeat a circular reference until it settles, or until the settings say to stop
 *
 * @returns cells whose value changed, including the ones they spilled into
 */
function settleLoop(loop: Cell[], configs: CircularReferenceConfig[]): Set<Cell> {
    const maxIterations = Math.max(...configs.map(config => config.maxIterations));
    const maxChange = Math.min(...configs.map(config => config.maxChange));
    const custom = configs.filter(config => config.stopWhen);
    const changed = new Set<Cell>();

    for (let iteration = 1, stop = false; !stop; iteration++) {
        let change = 0;

        for (const cell of loop) {
            const before = cell.value;
            cell.evaluate().forEach(changedCell => changed.add(changedCell));
            change = Math.max(change, getChange(before, cell.value));
        }

        stop = !(iteration < maxIterations) || (custom.length > 0
            ? custom.some(config => config.stopWhen!({ iteration, change, cells: [...loop] }))
            : change <= maxChange);
    }

    return changed;
}

/**
 * Get the settings for a circular reference, when all sheets involved have it enabled
 */
function getLoopConfigs(loop: Cell[]): CircularReferenceConfig[] | undefined {
    const configs = [...new Set(loop.map(cell => cell.sheet))].map(sheet => sheet.getCircularReferenceConfig());

    return configs.every(config => config.enabled) ? configs : undefined;
}

/**
 * Calculate everything that is waiting for it, and continue all circular references
 */
export function recalculateSheets(sheets: Sheet[]): void {
    const pending = new Set<Cell>(sheets.flatMap(sheet => sheet.getPendingCells()));
    const loops = new Set<Cell[]>();

    for (const sheet of sheets) {
        if (!sheet.getCircularReferenceConfig().enabled) continue;

        for (const cell of Object.values(sheet.cells)) {
            const loop = sheet.workbook?.circularReferences.get(cell);
            if (loop) loops.add(loop);
        }
    }

    // One cell is enough, the others depend on it
    loops.forEach(loop => getLoopConfigs(loop) && pending.add(loop[0]));

    recalculate([...pending], [], true);
}

/**
 * Bring the workbook up to date after a change
 *
 * @param pending  cells that need to be evaluated themselves
 * @param changed  cells whose value already changed, only their dependents need evaluation
 * @param evaluate when false, affected cells are only marked as dirty
 */
export function recalculate(pending: Cell[], changed: Cell[], evaluate: boolean): void {
    let roots = new Set<Cell>(pending);
    changed.forEach(cell => cell.getAffectedCells().forEach(affected => roots.add(affected)));

    for (let round = 0; roots.size > 0 && round < MAX_ROUNDS; round++) {
        const order = collectInOrder([...roots]);
        order.forEach(cell => cell.markAsDirty());

        if (!evaluate) return;

        const remaining = new Set<Cell>(order);
        roots = new Set<Cell>();

        for (const cell of order) {
            // Already done, as part of a circular reference
            if (!remaining.has(cell)) continue;

            const loop = cell.sheet.workbook?.circularReferences.get(cell);
            const configs = loop && getLoopConfigs(loop);
            const evaluated = new Set(loop && configs ? loop : [cell]);
            const changedCells = loop && configs ? settleLoop(loop, configs) : cell.evaluate();
            evaluated.forEach(member => remaining.delete(member));

            for (const changedCell of changedCells) {
                // Dependents of the cell itself are already in the order, but
                // cells it spilled into may have dependents that were passed
                if (evaluated.has(changedCell)) continue;

                for (const affected of changedCell.getAffectedCells()) {
                    if (!evaluated.has(affected) && !remaining.has(affected)) {
                        roots.add(affected);
                    }
                }
            }
        }
    }
}
