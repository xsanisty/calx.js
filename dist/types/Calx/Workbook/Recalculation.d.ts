import { Cell } from '../Cell';
import { Sheet } from '../Sheet';
/**
 * Bring the workbook up to date after a change
 *
 * @param pending  cells that need to be evaluated themselves
 * @param changed  cells whose value already changed, only their dependents need evaluation
 * @param evaluate when false, affected cells are only marked as dirty
 */
export declare function recalculate(pending: Cell[], changed: Cell[], evaluate: boolean): void;
/**
 * Calculate everything that is waiting for it, and continue all circular references
 */
export declare function recalculateSheets(sheets: Sheet[]): void;
