import { Workbook } from './Workbook';
import { Cell } from './Cell';
import { Range } from './Range';
import { EventDispatcher } from './Utility/EventDispatcher';
import { CellData } from './Workbook/Data';
type SpillRegion = {
    startRow: number;
    startCol: number;
    endRow: number;
    endCol: number;
};
export declare class Sheet {
    private _el;
    private _id;
    private _cells;
    private _states;
    private _variables;
    private _depTree;
    private _autoCalculate;
    private _spillRegions;
    needCalculate: Array<string>;
    needRender: Array<any>;
    workbook: Workbook;
    name: string;
    dispatcher: EventDispatcher;
    /**
     * Get autoCalculate option
     */
    get autoCalculate(): boolean;
    /**
     * Set autoCalculate option
     * When true, changes to cell values automatically trigger recalculation of dependents
     * When false, manual calculation is required
     */
    set autoCalculate(value: boolean);
    /**
     * Set element where sheet should be mounted (optional)
     */
    set element(el: any);
    /**
     * Get element where sheet is mounted
     */
    get element(): any;
    /**
     * Get sheet id
     */
    get id(): string;
    /**
     * Get cells collection
     */
    get cells(): Record<string, Cell>;
    constructor(workbook: Workbook, name: string, dispatcher?: EventDispatcher);
    /**
     * Generate unique id for sheet.
     *
     * @returns generated id
     */
    private _generateId;
    /**
     * Recalculate all dirty cells
     */
    recalculateDirtyCells(): void;
    /**
     * Get formula cells that are not calculated yet, or affected by changes on other cells
     */
    getPendingCells(): Cell[];
    /**
     * Register the range an array formula fills, or wants to fill when it is blocked
     */
    setSpillRegion(anchor: Cell, region: SpillRegion | undefined): void;
    /**
     * Get array formulas, other than the one that filled the cell, that want to spill into it
     */
    getSpillAnchorsCovering(cell: Cell): Cell[];
    /**
     * Listen to sheet events
     * Convenience method that delegates to the dispatcher
     */
    listen(event: string, callback: (data: any) => void): void;
    /**
     * Calculate the entire sheet
     *
     * @param options calculation option
     */
    calculate(options?: {
        withoutEvent: boolean;
    }): void;
    /**
     * Request particular cell to be calculated.
     *
     * @param address cell address
     */
    requestCalculate(address: string): void;
    /**
     * Get range (Excel-like behavior)
     * - Single cell: getRange('A1') returns Range containing one cell
     * - Multiple cells: getRange('A1:B10') returns Range containing multiple cells
     */
    getRange(address: string): Range;
    /**
     * Get cell object directly (internal use)
     * For external use, prefer getRange() which is more Excel-like
     */
    getCellDirect(address: string): Cell;
    /**
     * Get a cell only if it already exists (doesn't auto-create)
     */
    getCellIfExists(address: string): Cell | null;
    /**
     * Alias for getRange (Excel-like)
     * @deprecated Use getRange() instead
     */
    getCell(address: string): Cell;
    getCellValue(cellAddr: string): any;
    createCell(address: string, data?: CellData): Cell;
    /**
     * Remove a cell. Formulas that refer to it see a blank cell
     */
    removeCell(address: string): void;
    /**
     * Evaluate the given formula.
     */
    eval(formula: string): any;
    /**
     * Build dependency tree for all registered cells
     */
    buildDependencyTree(): void;
    /**
     * Rebuild dependencies for a specific cell based on its current formula
     * Called when a cell's formula changes
     * @param cell The cell whose dependencies need to be rebuilt
     */
    rebuildCellDependencies(cell: Cell): void;
    /**
     * Configure circular reference handling for this sheet
     * @param config Configuration for iterative calculation
     */
    configureCircularReference(config: Partial<import('./Workbook/CircularReferenceConfig').CircularReferenceConfig>): void;
    /**
     * Get circular reference configuration
     */
    getCircularReferenceConfig(): import('./Workbook/CircularReferenceConfig').CircularReferenceConfig | null;
    /**
     * Iterate over circular references until they settle, if enabled for this sheet
     */
    resolveCircularReferences(): void;
    /**
     * Check if a cell is part of a circular reference
     * @param cell The cell to check (can be Cell object or address string)
     * @returns true if the cell is in a circular reference chain
     */
    isInCircularReference(cell: Cell | string): boolean;
    /**
     * Mark cells with dynamic precedents (column/row ranges) as dirty
     * when a cell at the given address is created or modified
     */
    invalidateDynamicDependents(address: string): void;
    /**
     * Get cells, on any sheet, with column/row ranges that include the given address
     */
    getDynamicDependents(address: string): Cell[];
    /**
     * Get variable value
     */
    getVariable(name: string): any;
    /**
     * Get all variables of this sheet
     */
    getVariables(): Record<string, any>;
    /**
     * Set variable value
     */
    setVariable(name: string, value: any): void;
    /**
     * Get values from a range of cells
     */
    getCellRangeValues(start: string, end: string): any[];
    /**
     * Get values from a range of rows
     */
    getRowRangeValues(range: string): any[];
    /**
     * Get values from a range of columns
     */
    getColumnRangeValues(range: string): any[];
    /**
     * Load data from a 2D array into the sheet, starting at the anchor cell
     * Formulas are automatically translated to the correct cell addresses based on the anchor offset
     *
     * @param data 2D array of values (numbers, strings, or formulas starting with =)
     * @param anchor Cell address where the array should start (e.g., 'B2')
     *
     * @example
     * sheet.loadArray([
     *   [100, 200, 300],
     *   [400, 500, 600],
     *   ['=SUM(A1:C1)', 0, 0]
     * ], 'B2');
     * // Creates cells at B2, C2, D2, B3, C3, D3, B4, C4, D4
     * // Formula '=SUM(A1:C1)' at array[2][0] becomes '=SUM(B2:D2)' at cell B4
     */
    loadArray(data: any[][], anchor: string): void;
    /**
     * Move a range of cells to a new location
     * - Moves cell values and formulas
     * - Translates formulas within the moved cells
     * - Updates references to moved cells in other formulas
     * - Rebuilds dependency tree
     *
     * @param srcRange Source range address (e.g., 'A1:B2' or 'A1')
     * @param dstAddress Destination starting address (e.g., 'C3')
     *
     * @example
     * sheet.moveRange('A1:B2', 'D5');
     * // Moves cells A1, A2, B1, B2 to D5, D6, E5, E6
     * // Formula =SUM(A1:B2) in moved cells becomes =SUM(D5:E6)
     * // Formula =A1+B1 in other cells becomes =D5+E5
     */
    moveRange(srcRange: string, dstAddress: string): void;
    /**
     * Copy a range of cells to a new location
     * - Copies cell values and formulas
     * - Translates formulas within the copied cells
     * - Does NOT update references in other formulas (they still point to original)
     * - Rebuilds dependency tree
     *
     * @param srcRange Source range address (e.g., 'A1:B2' or 'A1')
     * @param dstAddress Destination starting address (e.g., 'C3')
     *
     * @example
     * sheet.copyRange('A1:B2', 'D5');
     * // Copies cells A1, A2, B1, B2 to D5, D6, E5, E6
     * // Formula =SUM(A1:B2) in copied cells becomes =SUM(D5:E6)
     * // Other formulas that reference A1:B2 remain unchanged
     */
    copyRange(srcRange: string, dstAddress: string): void;
    /**
     * Make the current cell's value spill into adjacent cells (for array formulas)
     * Returns true if spill was successful, false if blocked (#SPILL! error)
     *
     * @param anchorAddress The anchor cell address where the array formula lives
     * @param values 2D array of values to spill
     * @returns true if successful, false if blocked
     */
    spill(anchorAddress: string, values: any[][]): boolean;
    /**
     * Clear all spill result cells for a given anchor
     */
    clearSpillResults(anchorAddress: string): void;
    /**
     * Drop a cell that only existed to show a spilled value
     */
    removeSpillCell(cell: Cell): void;
    /**
     * Get the spill range for a given anchor address
     * Returns null if the cell is not an array anchor
     */
    getSpillRange(anchorAddress: string): string | null;
    /**
     * Check if an address is within a spill range
     * Returns the anchor address if true, null otherwise
     */
    findSpillAnchor(address: string): string | null;
}
export {};
