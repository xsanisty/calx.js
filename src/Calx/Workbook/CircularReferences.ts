import type { Cell } from '../Cell';

/**
 * Collect the given cells and everything downstream of them, ordered so that a
 * cell always comes after the cells it depends on. Each cell appears once, so
 * circular references terminate.
 *
 * @param within only follow these cells
 */
export function collectInOrder(roots: Cell[], within?: Set<Cell>): Cell[] {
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
                if (!visited.has(cell) && (!within || within.has(cell))) {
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
 * depend on each other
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

    return loops;
}

/**
 * The circular references of a workbook. They are searched when dependencies are
 * built, calculation only looks up what was found.
 */
export class CircularReferences {
    private loops: Map<Cell, Cell[]> = new Map();

    /** Find all circular references among the given cells */
    public check(cells: Cell[]): void {
        this.loops.clear();
        findLoops(cells).forEach(loop => this.add(loop));
    }

    /** Follow a changed formula, only the cells around it are checked */
    public update(cell: Cell): void {
        const previous = this.loops.get(cell);
        previous?.forEach(member => this.loops.delete(member));

        findLoops(previous ? [cell, ...previous] : [cell]).forEach(loop => this.add(loop));
    }

    /** Get the cells that depend on each other together with this cell, in order of calculation */
    public get(cell: Cell): Cell[] | undefined {
        return this.loops.get(cell);
    }

    private add(loop: Cell[]): void {
        const ordered = collectInOrder([loop[0]], new Set(loop));
        ordered.forEach(cell => this.loops.set(cell, ordered));
    }
}
