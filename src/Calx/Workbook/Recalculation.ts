import { Cell } from '../Cell';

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
            remaining.delete(cell);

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
}
