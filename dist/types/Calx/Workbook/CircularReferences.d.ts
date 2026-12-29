import type { Cell } from '../Cell';
/**
 * Collect the given cells and everything downstream of them, ordered so that a
 * cell always comes after the cells it depends on. Each cell appears once, so
 * circular references terminate.
 *
 * @param within only follow these cells
 */
export declare function collectInOrder(roots: Cell[], within?: Set<Cell>): Cell[];
/**
 * The circular references of a workbook. They are searched when dependencies are
 * built, calculation only looks up what was found.
 */
export declare class CircularReferences {
    private loops;
    /** Find all circular references among the given cells */
    check(cells: Cell[]): void;
    /** Follow a changed formula, only the cells around it are checked */
    update(cell: Cell): void;
    /** Get the cells that depend on each other together with this cell, in order of calculation */
    get(cell: Cell): Cell[] | undefined;
    private add;
}
