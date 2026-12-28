/**
 * Represents the result of an array formula evaluation
 * Array formulas can spill into multiple cells
 */
export declare class ArrayResult {
    values: any[][];
    rows: number;
    cols: number;
    /**
     * Creates an ArrayResult
     * @param values 2D array of values [row][col]
     * @param rows Number of rows
     * @param cols Number of columns
     */
    constructor(values: any[][], rows: number, cols: number);
    /**
     * Create ArrayResult from 1D array (vertical)
     */
    static fromVerticalArray(values: any[]): ArrayResult;
    /**
     * Create ArrayResult from 1D array (horizontal)
     */
    static fromHorizontalArray(values: any[]): ArrayResult;
    /**
     * Create ArrayResult from 2D array
     */
    static from2DArray(values: any[][]): ArrayResult;
    /**
     * Create ArrayResult from single value
     */
    static fromSingleValue(value: any): ArrayResult;
    /**
     * Get value at specific position
     */
    getValue(row: number, col: number): any;
    /**
     * Check if this is a single value (1x1 array)
     */
    isSingleValue(): boolean;
    /**
     * Get the single value if this is a 1x1 array
     */
    getSingleValue(): any;
    /**
     * Convert to flat array
     */
    toFlatArray(): any[];
}
