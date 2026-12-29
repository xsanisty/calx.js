import { Cell } from './Cell';
import { Sheet } from './Sheet';
/**
 * Range class - Excel-like range that can contain one or more cells
 * This is the lowest unit of work in Calx, mimicking Excel's behavior
 *
 * Examples:
 * - Single cell: Range('A1') contains one cell
 * - Cell range: Range('A1:B10') contains multiple cells
 */
export declare class Range {
    private sheet;
    private _cells;
    private _address;
    private _startAddress;
    private _endAddress;
    /**
     * Get the address of this range
     */
    get address(): string;
    /**
     * Get all cells in this range
     */
    get cells(): Cell[];
    /**
     * Get the first cell in the range
     */
    get cell(): Cell;
    /**
     * Get value(s) from the range
     * - Single cell: returns single value
     * - Multiple cells: returns 2D array of values
     */
    get value(): any;
    /**
     * Set value(s) to the range
     * - Single cell: sets the value
     * - Multiple cells: if value is array, distributes values; otherwise sets all to same value
     */
    set value(val: any);
    /**
     * Get formula from the range (only for single cell)
     */
    get formula(): string | null;
    /**
     * Set formula to the range
     */
    set formula(formula: string);
    /**
     * Get count of cells in range
     */
    get count(): number;
    /**
     * Get row count
     */
    get rows(): number;
    /**
     * Get column count
     */
    get columns(): number;
    constructor(sheet: Sheet, address: string);
    /**
     * Parse address and determine if single cell or range
     */
    private parseAddress;
    /**
     * Load cells from the sheet
     */
    private loadCells;
    /**
     * Expand range address to array of cells
     */
    private expandRange;
    /**
     * Check if this is a single cell range
     */
    isSingleCell(): boolean;
    /**
     * Get values as 2D array
     */
    getValues(): any[][];
    /**
     * Set values from 2D array
     */
    setValues(values: any[][]): void;
    /**
     * Set values from flat array
     */
    private setValuesFromArray;
    /**
     * Get flat array of values
     */
    toArray(): any[];
    /**
     * Calculate all cells in the range
     */
    calculate(): void;
    /**
     * Iterate over each cell
     */
    each(callback: (cell: Cell, index: number) => void): void;
    /**
     * Map over cells
     */
    map<T>(callback: (cell: Cell, index: number) => T): T[];
    /**
     * Filter cells
     */
    filter(callback: (cell: Cell, index: number) => boolean): Cell[];
    /**
     * Find a cell
     */
    find(callback: (cell: Cell, index: number) => boolean): Cell | undefined;
    /**
     * Get cell at specific position in range (0-based index)
     */
    getCellAt(index: number): Cell | undefined;
    /**
     * Get cell at row, col position (0-based)
     */
    getCellAtPosition(row: number, col: number): Cell | undefined;
    /**
     * Convert column letter to number (A=1, Z=26, AA=27)
     */
    private colToNum;
    /**
     * Convert number to column letter (1=A, 26=Z, 27=AA)
     */
    private numToCol;
    /**
     * Get a sub-range
     */
    getRange(address: string): Range;
    /**
     * Clear all values in range
     */
    clear(): void;
    /**
     * Get string representation
     */
    toString(): string;
}
