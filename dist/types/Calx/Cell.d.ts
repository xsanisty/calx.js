import { Sheet } from './Sheet';
import { DataType } from './Cell/DataType';
import { ErrorType } from './Cell/ErrorType';
import { FormatterInterface } from './Cell/Formatter';
/**
 * Cell object, hold single value or formula
 */
export declare class Cell {
    readonly sheet: Sheet;
    protected _type: DataType;
    private _value;
    private _dateValue?;
    private _address;
    private _formula;
    private _computed;
    private _rules;
    protected precedents: Record<string, Cell>;
    protected dependents: Record<string, Cell>;
    protected remotePrecedents: Record<string, Cell>;
    protected remoteDependents: Record<string, Cell>;
    /** Dynamic precedents (column/row ranges) */
    private dynamicPrecedents;
    /** Flags */
    private _dirty;
    private _calculated;
    private _hasRemotePrecedents;
    private _hasRemoteDependents;
    /** Array formula properties */
    private _isArrayAnchor;
    private _spillRange?;
    private _spillCells;
    private _spillAnchor?;
    private _createdBySpill;
    protected format: string;
    protected formatter: FormatterInterface;
    protected el?: any;
    get address(): string;
    set address(address: string);
    /**
     * Get cell data type
     */
    get type(): DataType;
    /**
     * Set cell data type
     */
    set type(type: DataType);
    /**
     * Get cell formula
     */
    get formula(): string;
    /**
     * Set cell formula, and notify the parent sheet
     */
    set formula(formula: string);
    /**
     * Get the value of the cell, if it has formula, return the computed value
     */
    get value(): any | ErrorType;
    /**
     * Set cell value, this will reset the formula
     */
    set value(value: any);
    constructor(address: string, sheet: Sheet, _type?: DataType);
    init(): void;
    /** Mount cell object into specific element */
    mount(el: any): void;
    /** Check if cell has error value */
    isError(): boolean;
    /** Check if cell has empty-able value, like null, empty string, undefined */
    isEmpty(): boolean;
    /**
     * Calculate the cell value based on its formula, and bring its dependents
     * up to date (or mark them as dirty when auto-calculate is disabled)
     */
    calculate(): any;
    /**
     * Evaluate the formula of this cell only, without touching its dependents
     *
     * @returns cells whose value changed: this cell, and any cell it spilled into
     */
    evaluate(): Cell[];
    /**
     * Spill array values into the neighbouring cells. When any of them is
     * occupied nothing is written, and the spill range is left undefined.
     *
     * @returns cells whose value changed
     */
    private spill;
    /**
     * Empty all cells filled by this anchor
     *
     * @returns the emptied cells
     */
    private clearSpill;
    /**
     * Set the value on behalf of an array anchor
     *
     * @returns true if anything changed
     */
    private setSpillValue;
    /**
     * Empty this cell when the anchor no longer reaches it, and drop it from
     * the sheet if nothing else needs it
     */
    private releaseSpillValue;
    /**
     * Spill the given values from this cell, as if they came from an array formula
     *
     * @returns false if any of the cells is occupied
     */
    spillValues(values: any[][]): boolean;
    /**
     * Empty the cells this anchor spilled into, the anchor keeps its own value
     */
    clearSpillResults(): void;
    /**
     * Detach this cell from the workbook when it is removed from its sheet
     */
    dispose(): void;
    /**
     * Convert cell address to row/col coordinates
     */
    private getCellCoordinates;
    /**
     * Convert row/col coordinates to cell address
     */
    private coordinatesToAddress;
    /**
     * Check if this cell is an array anchor
     */
    isArrayAnchor(): boolean;
    /**
     * Get the spill range if this is an array anchor
     */
    getSpillRange(): string | undefined;
    /**
     * Check if the value of this cell comes from an array formula in another cell
     */
    isSpillResult(): boolean;
    /**
     * Get the address of the anchor cell that spilled into this cell
     */
    getSpillAnchor(): string | null;
    /**
     * Check if the value will be recreated by the formula of the anchor cell
     */
    isSpilledByFormula(): boolean;
    /**
     * Set cell format
     */
    setFormat(format: string): void;
    /**
     * Get cell format
     */
    getFormat(): string | undefined;
    /**
     * Set cell formatter
     */
    setFormatter(formatter: any): void;
    /**
     * Get formatted value
     */
    getFormattedValue(): string;
    /** Check if cell is calculated already */
    isCalculated(): boolean;
    /** Check if cell is affected by changes on other cells and need recalculation */
    isDirty(): boolean;
    markAsDirty(): void;
    /** Check if the current is numeric */
    isNumeric(): boolean;
    /**
     * Stop following the cells referenced by the previous formula
     */
    private detachPrecedents;
    /**
     * Get cells that need to be evaluated again when this cell changes
     */
    getAffectedCells(): Cell[];
    /** Check if the formula refers to its own cell */
    dependsOnItself(): boolean;
    getStringValue(): string;
    getNumericValue(): number;
    /**
     * Get cell value as JavaScript Date object
     * Works for DATE, TIME, and DATETIME types
     * @returns JavaScript Date object if cell contains a date, null otherwise
     */
    getDateValue(): Date | null;
    /**
     * Get cell value as Excel serial date number
     * Works for DATE, TIME, and DATETIME types
     * @returns Excel serial date number if cell contains a date, null otherwise
     */
    getSerialDateValue(): number | null;
    /**
     * Set cell value from a JavaScript Date object
     * Automatically sets the cell type to DATE and stores as Excel serial number
     * @param date JavaScript Date object
     */
    setDateValue(date: Date): void;
    /**
     * Set cell value from Excel serial date number
     * Automatically sets the cell type to DATE
     * @param serialDate Excel serial date number
     */
    setSerialDateValue(serialDate: number): void;
    /**
     * Get formatted date string (ISO format: YYYY-MM-DD)
     * @returns ISO date string if cell contains a date, null otherwise
     */
    getFormattedDate(): string | null;
    /**
     * Check if this cell contains a date value
     * @returns True if cell has DATE, TIME, or DATETIME type
     */
    isDate(): boolean;
    getPrecedents(): Record<string, Cell> | null;
    /**
     * Get all cells on the same sheet that have to be calculated before this one,
     * including formulas inside whole column/row references and anchors of spilled cells
     */
    getCalculationPrecedents(): Cell[];
    setPrecedents(precedents: Record<string, Cell>): void;
    addPrecedent(cell: Cell): void;
    getDependents(): Record<string, Cell>;
    setDependents(dependents: Record<string, Cell>): void;
    addDependent(cell: Cell): void;
    removeDependent(cell: Cell): void;
    addRemoteDependent(cell: Cell): void;
    addRemotePrecedent(cell: Cell): void;
    /**
     * Update dynamic precedents by parsing formula for column/row ranges
     */
    private updateDynamicPrecedents;
    /**
     * Check if this cell has dynamic precedents
     */
    hasDynamicPrecedents(): boolean;
    /**
     * Check if this cell depends on a specific column
     */
    dependsOnColumn(column: string, sheetName?: string): boolean;
    /**
     * Check if this cell depends on a specific row
     */
    dependsOnRow(row: number, sheetName?: string): boolean;
    /**
     * Check if the given address is part of any whole column/row reference in this cell
     */
    dependsOnAddress(address: string, sheetName?: string): boolean;
    private dependsOnDynamicRange;
    /**
     * Convert column letter to number (A=1, B=2, etc.)
     */
    private columnToNumber;
}
