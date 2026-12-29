import { Cell } from '../Cell';
import { Sheet } from '../Sheet';

/**
 * Spilled arrays can touch cells that were not known to be affected when the
 * order was computed, which needs another round. The cap only matters for
 * spills that keep changing each other through a circular reference.
 */
const MAX_ROUNDS = 100;

/**
 * Collect the given cells and everything downstream of them, ordered so that a
 * cell always comes after the cells it depends on. Each cell appears once, so
 * circular references terminate.
 */
function collectInOrder(roots: Cell[]): Cell[] {
    const visited = new Set<Cell>();
    const finished: Cell[] = [];

    for (let i = roots.length - 1; i >= 0; i--) {
        if (visited.has(roots[i])) continue;
        visited.add(roots[i]);

        // Iterative depth-first walk, long formula chains would overflow the call stack
        const stack = [{ cell: roots[i], affected: roots[i].getAffectedCells(), next: 0 }];

        while (stack.length > 0) {
            const top = stack[stack.length - 1];

            if (top.next < top.affected.length) {
                const cell = top.affected[top.next++];
                if (!visited.has(cell)) {
                    visited.add(cell);
                    stack.push({ cell, affected: cell.getAffectedCells(), next: 0 });
                }
            } else {
                finished.push(top.cell);
                stack.pop();
            }
        }
    }

    return finished.reverse();
}

/**
 * Find the circular references among the given cells: groups of cells that all
 * depend on each other. A loop comes after the loops it depends on.
 */
function findLoops(cells: Cell[]): Cell[][] {
    const loops: Cell[][] = [];
    const index = new Map<Cell, number>();
    const lowest = new Map<Cell, number>();
    const open: Cell[] = [];
    const isOpen = new Set<Cell>();

    const enter = (cell: Cell) => {
        index.set(cell, index.size);
        lowest.set(cell, index.get(cell)!);
        open.push(cell);
        isOpen.add(cell);
        return { cell, affected: cell.getAffectedCells(), next: 0 };
    };
    const lower = (cell: Cell, value: number) => lowest.set(cell, Math.min(lowest.get(cell)!, value));

    // Tarjan's algorithm, without recursion for the same reason as above
    for (const root of cells) {
        if (index.has(root)) continue;
        const stack = [enter(root)];

        while (stack.length > 0) {
            const top = stack[stack.length - 1];

            if (top.next < top.affected.length) {
                const cell = top.affected[top.next++];
                if (!index.has(cell)) {
                    stack.push(enter(cell));
                } else if (isOpen.has(cell)) {
                    lower(top.cell, index.get(cell)!);
                }
                continue;
            }

            stack.pop();
            if (stack.length > 0) {
                lower(stack[stack.length - 1].cell, lowest.get(top.cell)!);
            }

            if (lowest.get(top.cell) === index.get(top.cell)) {
                const group = open.splice(open.indexOf(top.cell));
                group.forEach(cell => isOpen.delete(cell));
                if (group.length > 1 || group[0].dependsOnItself()) {
                    loops.push(group);
                }
            }
        }
    }

    return loops.reverse();
}

/** Difference between two results, anything but two numbers is either equal or not */
function getChange(before: any, after: any): number {
    if (before === after) return 0;

    const change = typeof before === 'number' && typeof after === 'number' ? Math.abs(after - before) : NaN;
    return isNaN(change) ? Infinity : change;
}

/**
 * Repeat the circular references among the given cells until their values
 * settle, on sheets where this is enabled
 */
function settleLoops(cells: Iterable<Cell>): void {
    const isEnabled = new Map<Sheet, boolean>();
    const candidates: Cell[] = [];

    for (const cell of cells) {
        let enabled = isEnabled.get(cell.sheet);
        if (enabled === undefined) {
            enabled = cell.sheet.getCircularReferenceConfig().enabled;
            isEnabled.set(cell.sheet, enabled);
        }
        if (enabled && cell.formula) candidates.push(cell);
    }

    for (const loop of findLoops(candidates)) {
        const configs = [...new Set(loop.map(cell => cell.sheet))].map(sheet => sheet.getCircularReferenceConfig());
        if (!configs.every(config => config.enabled)) continue;

        const maxIterations = Math.max(...configs.map(config => config.maxIterations));
        const maxChange = Math.min(...configs.map(config => config.maxChange));
        const members = new Set<Cell>(loop);
        const order = collectInOrder([loop[0]]).filter(cell => members.has(cell));

        for (let iteration = 0, change = Infinity; iteration < maxIterations && change > maxChange; iteration++) {
            change = 0;
            for (const cell of order) {
                const before = cell.value;
                cell.evaluate();
                change = Math.max(change, getChange(before, cell.value));
            }
        }

        // Cells outside the loop follow once, with the final values
        const dependents = loop.flatMap(cell => cell.getAffectedCells()).filter(cell => !members.has(cell));
        evaluateAffected(dependents, [], true);
    }
}

/**
 * Bring the workbook up to date after a change
 *
 * @param pending  cells that need to be evaluated themselves
 * @param changed  cells whose value already changed, only their dependents need evaluation
 * @param evaluate when false, affected cells are only marked as dirty
 */
export function recalculate(pending: Cell[], changed: Cell[], evaluate: boolean): void {
    settleLoops(evaluateAffected(pending, changed, evaluate));
}

/**
 * Calculate everything that is waiting for it, and continue all circular references
 */
export function recalculateSheets(sheets: Sheet[]): void {
    evaluateAffected(sheets.flatMap(sheet => sheet.getPendingCells()), [], true);
    settleLoops(sheets.flatMap(sheet => Object.values(sheet.cells)));
}

/**
 * Evaluate the affected cells once, in order
 *
 * @returns the evaluated cells
 */
function evaluateAffected(pending: Cell[], changed: Cell[], evaluate: boolean): Iterable<Cell> {
    const evaluated = new Set<Cell>();
    let roots = new Set<Cell>(pending);
    changed.forEach(cell => cell.getAffectedCells().forEach(affected => roots.add(affected)));

    for (let round = 0; roots.size > 0 && round < MAX_ROUNDS; round++) {
        const order = collectInOrder([...roots]);
        order.forEach(cell => cell.markAsDirty());

        if (!evaluate) return [];

        const remaining = new Set<Cell>(order);
        roots = new Set<Cell>();

        for (const cell of order) {
            remaining.delete(cell);
            evaluated.add(cell);

            for (const changedCell of cell.evaluate()) {
                // Dependents of the cell itself are already in the order, but
                // cells it spilled into may have dependents that were passed
                if (changedCell === cell) continue;

                for (const affected of changedCell.getAffectedCells()) {
                    if (affected !== cell && !remaining.has(affected)) {
                        roots.add(affected);
                    }
                }
            }
        }
    }

    return evaluated;
}
