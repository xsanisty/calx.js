import { Sheet } from './Sheet';
import { CellEvent } from './Cell/CellEvent';
import { DataType } from './Cell/DataType';
import { ErrorType } from './Cell/ErrorType';
import { FormatterInterface } from './Cell/Formatter';
import { ArrayResult } from './Cell/ArrayResult';
import { DateUtil } from './Utility/DateUtil';
import { recalculate } from './Workbook/Recalculation';

/** Reference to whole columns (A:C) or whole rows (1:3), without sheet name it refers to the cell's own sheet */
type DynamicRange = { axis : 'column' | 'row', start : number, end : number, sheetName ?: string };

/**
 * Cell object, hold single value or formula
 */
export class Cell {
    private _value : any;                               //Cell original value
    private _dateValue?: Date;                          //Internal UTC Date object for DATE cells
    private _address!: string;                          //Cell address
    private _formula!: string;                          //Cell formula
    private _computed : any;                            //Result of the computed formula
    private _rules : Record<string, RegExp> = {
        address : /^\$?[A-Z]+\$?[0-9]+$/,               //Cell address validation rule (allows $ for absolute refs)
    };

    protected precedents : Record<string, Cell> = {};   //Cells registry required by the formula
    protected dependents : Record<string, Cell> = {};   //Cells registry that depend on this cell

    protected remotePrecedents : Record<string, Cell> = {}; //Cells registry required by the formula from other sheets
    protected remoteDependents : Record<string, Cell> = {}; //Cells registry that depend on this cell from other sheets

    /** Dynamic precedents (column/row ranges) */
    private dynamicPrecedents : DynamicRange[] = [];

    /** Flags */
    private _dirty : boolean = false;
    private _calculated : boolean = false;
    private _hasRemotePrecedents : boolean = false;
    private _hasRemoteDependents : boolean = false;

    /** Array formula properties */
    private _isArrayAnchor : boolean = false;           // Is this the anchor cell of an array formula?
    private _spillRange ?: string;                       // Range that this array spills into (e.g., "A1:C3")
    private _spillCells : Set<Cell> = new Set();         // Cells filled by this anchor
    private _spillAnchor ?: Cell;                        // Anchor that filled this cell, if any
    private _createdBySpill : boolean = false;           // Did this cell not exist before it was filled?

    protected format!: string;
    protected formatter!: FormatterInterface;
    protected el ?: any;

    constructor(
        address : string,
        public readonly sheet : Sheet,
        protected _type : DataType = DataType.NUMBER
    ) {
        this.address = address;
        this.init();
    }

    public init() {

    }

    /** Mount cell object into specific element */
    public mount(el: any) {
        this.el = el;

        this.sheet.dispatcher.dispatch(CellEvent.ELEMENT_MOUNTED, {cell : this.address, el : el});
    }

    /** Check if cell has error value */
    public isError() {
        return Object.values(ErrorType).includes(this.value as ErrorType);
    }

    /** Check if cell has empty-able value, like null, empty string, undefined */
    public isEmpty() {
        // Check the raw value, not the processed value (which may convert null to 0 for NUMBER type)
        const rawValue = this.formula ? this._computed : this._value;
        return rawValue === null || rawValue === undefined || rawValue === '';
    }

    /**
     * Calculate the cell value based on its formula, and bring its dependents
     * up to date (or mark them as dirty when auto-calculate is disabled)
     */
    public calculate() {
        const changed = this.evaluate();

        if (changed.length > 0) {
            recalculate([], changed, this.sheet.autoCalculate);
        }

        return this._formula ? this._computed : this._value;
    }

    /**
     * Evaluate the formula of this cell only, without touching its dependents
     *
     * @returns cells whose value changed: this cell, and any cell it spilled into
     */
    public evaluate() : Cell[] {
        this._calculated = true;
        this._dirty = false;

        if (!this._formula) {
            return [];
        }

        let result : any;
        let changed : Cell[];

        try {
            result = this.sheet.eval(this._formula);
        } catch (error) {
            console.error(`Error calculating cell ${this.address}:`, error);
            result = ErrorType.ERROR;
        }

        this._isArrayAnchor = result instanceof ArrayResult;

        if (result instanceof ArrayResult && result.rows * result.cols > 1) {
            changed = this.spill(result);
            result = this._spillRange ? result.getValue(0, 0) : ErrorType.SPILL;
        } else {
            changed = this.clearSpill();
            if (result instanceof ArrayResult) {
                result = result.isSingleValue() ? result.getSingleValue() : ErrorType.INVALID_VAL;
            }
        }

        if (this._computed !== result || changed.length > 0) {
            changed.push(this);
        }

        this._computed = result;

        // For date type cells, sync internal _dateValue with computed result
        this._dateValue = undefined;
        if (this.isDate() && typeof result === 'number' && DateUtil.isValidSerialDate(result)) {
            const date = DateUtil.serialToDate(result);
            this._dateValue = new Date(Date.UTC(
                date.getUTCFullYear(),
                date.getUTCMonth(),
                date.getUTCDate(),
                0, 0, 0, 0
            ));
        }

        this.sheet.dispatcher.dispatch(CellEvent.CALCULATED, {
            cell : this.address,
            value : this._computed
        });

        return changed;
    }

    /**
     * Spill array values into the neighbouring cells. When any of them is
     * occupied nothing is written, and the spill range is left undefined.
     *
     * @returns cells whose value changed
     */
    private spill(arrayResult : ArrayResult) : Cell[] {
        const {row, col} = this.getCellCoordinates(this.address);
        const addressAt = (r : number, c : number) => this.coordinatesToAddress(row + r, col + c);
        const region = {
            startRow : row,
            startCol : col,
            endRow : row + arrayResult.rows - 1,
            endCol : col + arrayResult.cols - 1
        };

        for (let r = 0; r < arrayResult.rows; r++) {
            for (let c = 0; c < arrayResult.cols; c++) {
                if (r === 0 && c === 0) continue;

                const target = this.sheet.getCellIfExists(addressAt(r, c));
                if (target && target._spillAnchor !== this &&
                    (target._spillAnchor || target.formula || !target.isEmpty())) {
                    const released = this.clearSpill();
                    // Remember the wanted range, to retry when the blocking cell is cleared
                    this.sheet.setSpillRegion(this, region);
                    return released;
                }
            }
        }

        const changed : Cell[] = [];
        const previous = this._spillCells;
        this._spillCells = new Set();

        for (let r = 0; r < arrayResult.rows; r++) {
            for (let c = 0; c < arrayResult.cols; c++) {
                if (r === 0 && c === 0) continue;

                const address = addressAt(r, c);
                const isNew = !this.sheet.getCellIfExists(address);
                const target = this.sheet.getCellDirect(address);
                if (isNew) target._createdBySpill = true;
                this._spillCells.add(target);
                previous.delete(target);

                if (target.setSpillValue(this, arrayResult.getValue(r, c))) {
                    changed.push(target);
                }
            }
        }

        this._spillRange = `${this.address}:${addressAt(arrayResult.rows - 1, arrayResult.cols - 1)}`;
        this.sheet.setSpillRegion(this, region);

        // The array may have shrunk
        previous.forEach(cell => {
            cell.releaseSpillValue();
            changed.push(cell);
        });

        return changed;
    }

    /**
     * Empty all cells filled by this anchor
     *
     * @returns the emptied cells
     */
    private clearSpill() : Cell[] {
        const released = [...this._spillCells];

        this._spillCells = new Set();
        this._spillRange = undefined;
        this.sheet.setSpillRegion(this, undefined);

        released.forEach(cell => cell.releaseSpillValue());

        return released;
    }

    /**
     * Set the value on behalf of an array anchor
     *
     * @returns true if anything changed
     */
    private setSpillValue(anchor : Cell | undefined, value : any) : boolean {
        const changed = this._spillAnchor !== anchor || this._value !== value;

        this._spillAnchor = anchor;
        this._value = value;
        this._dateValue = undefined;

        if (changed) {
            this.sheet.dispatcher.dispatch(CellEvent.VALUE_CHANGED, {cell : this.address, value : value});
        }

        return changed;
    }

    /**
     * Empty this cell when the anchor no longer reaches it, and drop it from
     * the sheet if nothing else needs it
     */
    private releaseSpillValue() : void {
        this.setSpillValue(undefined, undefined);

        if (this._createdBySpill && !this.el && Object.keys(this.getDependents()).length === 0) {
            this.sheet.removeSpillCell(this);
        }
    }

    /**
     * Spill the given values from this cell, as if they came from an array formula
     *
     * @returns false if any of the cells is occupied
     */
    public spillValues(values : any[][]) : boolean {
        if (this._spillAnchor) {
            return false; // Filled by another anchor
        }

        const arrayResult = ArrayResult.from2DArray(values);
        const isSingleValue = arrayResult.isSingleValue();
        const changed = isSingleValue ? this.clearSpill() : this.spill(arrayResult);
        const success = isSingleValue || this._spillRange !== undefined;

        if (success) {
            const value = arrayResult.getValue(0, 0);
            this._isArrayAnchor = true;
            if (this._formula) {
                this._computed = value;
            } else {
                this._value = value;
            }
            changed.push(this);
            this.sheet.dispatcher.dispatch(CellEvent.VALUE_CHANGED, {cell : this.address, value : value});
        } else {
            // There is no formula to retry with
            this.sheet.setSpillRegion(this, undefined);
        }

        recalculate([], changed, this.sheet.autoCalculate);

        return success;
    }

    /**
     * Empty the cells this anchor spilled into, the anchor keeps its own value
     */
    public clearSpillResults() : void {
        const released = this.clearSpill();
        this._isArrayAnchor = false;
        recalculate([], released, this.sheet.autoCalculate);
    }

    /**
     * Detach this cell from the workbook when it is removed from its sheet
     */
    public dispose() : void {
        const released = this.clearSpill();

        this.detachPrecedents();
        this.dynamicPrecedents = [];
        this.sheet.workbook?.dynamicCells.delete(this);
        this.sheet.workbook?.circularReferences.update(this);

        // Formulas that refer to this cell have to follow a new cell with the same address
        if (Object.keys(this.getDependents()).length > 0) {
            this.sheet.workbook?.requestBuild();
        }

        if (this._spillAnchor) {
            this._spillAnchor._spillCells.delete(this);
            this._spillAnchor = undefined;
        }

        recalculate([], [this, ...released], false);
    }

    /**
     * Convert cell address to row/col coordinates
     */
    private getCellCoordinates(address: string): {row: number, col: number} {
        const match = address.match(/^([A-Z]+)(\d+)$/);
        if (!match) throw new Error(`Invalid cell address: ${address}`);

        const colStr = match[1];
        const row = parseInt(match[2]);

        // Convert column letters to number
        let col = 0;
        for (let i = 0; i < colStr.length; i++) {
            col = col * 26 + (colStr.charCodeAt(i) - 64);
        }

        return {row, col};
    }

    /**
     * Convert row/col coordinates to cell address
     */
    private coordinatesToAddress(row: number, col: number): string {
        let colStr = '';
        let c = col;

        while (c > 0) {
            const remainder = (c - 1) % 26;
            colStr = String.fromCharCode(65 + remainder) + colStr;
            c = Math.floor((c - 1) / 26);
        }

        return colStr + row;
    }

    /**
     * Check if this cell is an array anchor
     */
    public isArrayAnchor(): boolean {
        return this._isArrayAnchor;
    }

    /**
     * Get the spill range if this is an array anchor
     */
    public getSpillRange(): string | undefined {
        return this._spillRange;
    }

    /**
     * Check if the value of this cell comes from an array formula in another cell
     */
    public isSpillResult(): boolean {
        return this._spillAnchor !== undefined;
    }

    /**
     * Get the address of the anchor cell that spilled into this cell
     */
    public getSpillAnchor(): string | null {
        return this._spillAnchor?.address ?? null;
    }

    /**
     * Check if the value will be recreated by the formula of the anchor cell
     */
    public isSpilledByFormula(): boolean {
        return !!this._spillAnchor?.formula;
    }

    /**
     * Set cell format
     */
    public setFormat(format: string) {
        this.format = format;
    }

    /**
     * Get cell format
     */
    public getFormat() : string | undefined {
        return this.format;
    }

    /**
     * Set cell formatter
     */
    public setFormatter(formatter: any) {
        this.formatter = formatter;
    }

    /**
     * Get formatted value
     */
    public getFormattedValue(): string {
        if (this.formatter) {
            return this.formatter.format(this.value);
        }
        return this.value?.toString() || '';
    }

    /** Check if cell is calculated already */
    public isCalculated() : boolean {
        return this._calculated
    }

    /** Check if cell is affected by changes on other cells and need recalculation */
    public isDirty() : boolean {
        return this._dirty
    }

    public markAsDirty() {
        this._dirty = true;
    }

    /** Check if the current is numeric */
    public isNumeric() : boolean {
        return !isNaN(this.value - parseFloat(this.value));
    }

    public get address() : string {
        return this._address;
    }

    public set address(address : string) {
        if (address.match(this._rules.address)) {
            this._address = address;
            return;
        }

        throw new Error("Cell address should follow spreadsheet like address rule");
    }

    /**
     * Get cell data type
     */
    public get type() : DataType {
        return this._type;
    }

    /**
     * Set cell data type
     */
    public set type(type : DataType) {
        this._type = type;
    }

    /**
     * Get cell formula
     */
    public get formula() : string {
        return this._formula;
    }

    /**
     * Set cell formula, and notify the parent sheet
     */
    public set formula(formula : string) {
        const oldFormula = this._formula;
        this._formula = formula;

        // Writing into a spilled range takes the cell over from its anchor
        if (this._spillAnchor) {
            this._spillAnchor._spillCells.delete(this);
            this._spillAnchor = undefined;
            this._createdBySpill = false;
        }

        // Detect and store dynamic precedents (column/row ranges)
        this.updateDynamicPrecedents(formula);

        this.sheet.dispatcher.dispatch(
            CellEvent.FORMULA_CHANGED,
            {
                cell : this.address,
                oldFormula : oldFormula,
                newFormula : formula
            }
        );

        // Precedents will be rebuilt from the new formula
        this.detachPrecedents();

        // Arrays that want to spill into this cell are blocked by the formula
        this.sheet.getSpillAnchorsCovering(this).forEach(anchor => anchor.markAsDirty());

        // Mark as dirty so it recalculates and rebuilds dependencies on next calculate()
        this.markAsDirty();

        // Trigger immediate dependency rebuild if workbook has been built
        if (this.sheet.workbook && formula) {
            this.sheet.rebuildCellDependencies(this);
        }

        this.sheet.workbook?.circularReferences.update(this);
    }

    /**
     * Stop following the cells referenced by the previous formula
     */
    private detachPrecedents() : void {
        for (const address in this.precedents) {
            this.precedents[address]?.removeDependent(this);
        }

        const remoteKey = this.sheet.name + '!' + this.address;
        for (const key in this.remotePrecedents) {
            delete this.remotePrecedents[key].remoteDependents[remoteKey];
        }

        this.precedents = {};
        this.remotePrecedents = {};
    }

    /**
     * Get the value of the cell, if it has formula, return the computed value
     */
    public get value() : any | ErrorType {
        let value : any | ErrorType = this.formula ? this._computed : this._value;

        // Check if it's an error value first, return as-is
        if (typeof value === 'string' && Object.values(ErrorType).includes(value as ErrorType)) {
            return value;
        }

        switch (this._type) {
            case DataType.NUMBER:
                // Handle null, undefined, or empty string as 0 for calculations
                if (value === null || value === undefined || value === '') {
                    return 0;
                }
                // Only parse as number if it's not already a number
                if (typeof value === 'number') {
                    return value;
                }
                // The text of a formula is a number only if nothing gets lost, '30 years' and '1.50' stay text
                if (typeof value === 'string' && (this.formula || this._spillAnchor)) {
                    return String(Number(value)) === value && value !== 'NaN' ? Number(value) : value;
                }
                // Parse to number, but check if result is NaN
                const parsed = parseFloat(value);
                // Return the original value if it can't be parsed (like text)
                // This allows text values to remain text even in NUMBER cells
                return isNaN(parsed) ? value : parsed;
            case DataType.BOOLEAN:
                return !!value;
            case DataType.DATE:
            case DataType.DATETIME:
            case DataType.TIME:
                // For date types with internal dateValue, convert to Excel serial number
                if (this._dateValue instanceof Date) {
                    return DateUtil.dateToSerial(this._dateValue);
                }
                // Otherwise return the stored value (for backward compatibility)
                return value;
            case DataType.ERROR:
                return ErrorType[value as keyof typeof ErrorType];
            default:
                return value;
        }
    }

    /**
     * Set cell value, this will reset the formula
     */
    public set value(value : any) {
        // Convert boolean strings to actual booleans for BOOLEAN type cells
        if (this._type === DataType.BOOLEAN && typeof value === 'string') {
            const upperValue = value.trim().toUpperCase();
            if (upperValue === 'TRUE') {
                value = true;
            } else if (upperValue === 'FALSE') {
                value = false;
            }
        }

        // Forget the previous date, the new value may not be one
        this._dateValue = undefined;

        // Convert date strings/objects to UTC Date for DATE type cells
        if (this._type === DataType.DATE || this._type === DataType.DATETIME) {
            if (typeof value === 'string' && value.trim() !== '') {
                try {
                    // Try to parse as ISO date string (YYYY-MM-DD)
                    const parts = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
                    if (parts) {
                        const year = parseInt(parts[1], 10);
                        const month = parseInt(parts[2], 10) - 1; // Month is 0-based
                        const day = parseInt(parts[3], 10);
                        // Create UTC date
                        const date = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
                        this._dateValue = date;
                        value = DateUtil.dateToSerial(date);
                    } else {
                        // Fallback to default Date parsing
                        const date = new Date(value);
                        if (!isNaN(date.getTime())) {
                            // Convert to UTC (use UTC methods to avoid timezone shifts)
                            const utcDate = new Date(Date.UTC(
                                date.getUTCFullYear(),
                                date.getUTCMonth(),
                                date.getUTCDate(),
                                0, 0, 0, 0
                            ));
                            this._dateValue = utcDate;
                            value = DateUtil.dateToSerial(utcDate);
                        }
                    }
                } catch (e) {
                    // If parsing fails, keep original value
                }
            } else if (value instanceof Date) {
                // Convert to UTC
                // When given a Date object, interpret its local date components as the intended date
                const utcDate = new Date(Date.UTC(
                    value.getFullYear(),
                    value.getMonth(),
                    value.getDate(),
                    0, 0, 0, 0
                ));
                this._dateValue = utcDate;
                value = DateUtil.dateToSerial(utcDate);
            } else if (typeof value === 'number' && DateUtil.isValidSerialDate(value)) {
                // Convert serial date to UTC Date object
                const date = DateUtil.serialToDate(value);
                const utcDate = new Date(Date.UTC(
                    date.getUTCFullYear(),
                    date.getUTCMonth(),
                    date.getUTCDate(),
                    0, 0, 0, 0
                ));
                this._dateValue = utcDate;
            }
        }

        // The formula and everything it spilled are replaced by the value
        const released = this.clearSpill();
        if (this._formula) {
            this.detachPrecedents();
            this.updateDynamicPrecedents('');
            this.sheet.workbook?.circularReferences.update(this);
        }

        // Writing into a spilled range takes the cell over from its anchor
        if (this._spillAnchor) {
            this._spillAnchor._spillCells.delete(this);
            this._spillAnchor = undefined;
            this._createdBySpill = false;
        }

        this._value = value;
        this._formula = '';
        this._isArrayAnchor = false;

        this.sheet.dispatcher.dispatch(CellEvent.VALUE_CHANGED, {cell : this.address, value : value});

        // Dependents are marked as dirty regardless of autoCalculate setting
        recalculate([], [this, ...released], this.sheet.autoCalculate);

        if (this.sheet.autoCalculate) {
            this.sheet.recalculateDirtyCells();
        }
    }

    /**
     * Get cells that need to be evaluated again when this cell changes
     */
    public getAffectedCells() : Cell[] {
        const affected = new Set<Cell>();

        for (const cell of [this as Cell, ...this._spillCells]) {
            Object.values(cell.getDependents()).forEach(dependent => affected.add(dependent));
            cell.sheet.getDynamicDependents(cell.address).forEach(dependent => affected.add(dependent));
            cell.sheet.getSpillAnchorsCovering(cell).forEach(anchor => affected.add(anchor));
        }

        affected.delete(this);

        return [...affected];
    }

    /** Check if the formula refers to its own cell */
    public dependsOnItself() : boolean {
        return Object.values(this.getDependents()).includes(this) ||
            this.dependsOnAddress(this.address, this.sheet.name);
    }

    public getStringValue() : string {
        return this.value.toString();
    }

    public getNumericValue() : number {
        return isNaN (parseFloat(this.value)) ? 0 : parseFloat(this.value);
    }

    /**
     * Get cell value as JavaScript Date object
     * Works for DATE, TIME, and DATETIME types
     * @returns JavaScript Date object if cell contains a date, null otherwise
     */
    public getDateValue(): Date | null {
        // Check if cell is a date type
        if (this._type !== DataType.DATE && this._type !== DataType.DATETIME && this._type !== DataType.TIME) {
            return null;
        }

        // Return internal UTC Date object if available
        if (this._dateValue instanceof Date) {
            return this._dateValue;
        }

        const val = this.value;

        // If already a Date object, return it
        if (val instanceof Date) {
            return val;
        }

        // If it's a number (Excel serial date), convert it
        if (typeof val === 'number' && DateUtil.isValidSerialDate(val)) {
            return DateUtil.serialToDate(val);
        }

        // Try parsing as date string
        if (typeof val === 'string') {
            const date = new Date(val);
            if (!isNaN(date.getTime())) {
                return date;
            }
        }

        return null;
    }

    /**
     * Get cell value as Excel serial date number
     * Works for DATE, TIME, and DATETIME types
     * @returns Excel serial date number if cell contains a date, null otherwise
     */
    public getSerialDateValue(): number | null {
        // Check if cell is a date type
        if (this._type !== DataType.DATE && this._type !== DataType.DATETIME && this._type !== DataType.TIME) {
            return null;
        }

        const val = this.value;

        // If it's already a number and valid, return it
        if (typeof val === 'number' && DateUtil.isValidSerialDate(val)) {
            return val;
        }

        // If it's a Date object, convert it
        if (val instanceof Date) {
            return DateUtil.dateToSerial(val);
        }

        // Try parsing as date string and converting
        if (typeof val === 'string') {
            try {
                return DateUtil.fromISOString(val);
            } catch {
                return null;
            }
        }

        return null;
    }

    /**
     * Set cell value from a JavaScript Date object
     * Automatically sets the cell type to DATE and stores as Excel serial number
     * @param date JavaScript Date object
     */
    public setDateValue(date: Date): void {
        if (!(date instanceof Date) || isNaN(date.getTime())) {
            throw new Error('Invalid date: must be a valid Date object');
        }

        this._type = DataType.DATE;
        // Store as UTC Date object
        // When given a Date object, interpret its local date components as the intended date
        // (e.g., Jan 15 local time should be Jan 15 UTC, not shifted by timezone)
        const utcDate = new Date(Date.UTC(
            date.getFullYear(),
            date.getMonth(),
            date.getDate(),
            0, 0, 0, 0
        ));
        this._dateValue = utcDate;
        this.value = DateUtil.dateToSerial(utcDate);
    }

    /**
     * Set cell value from Excel serial date number
     * Automatically sets the cell type to DATE
     * @param serialDate Excel serial date number
     */
    public setSerialDateValue(serialDate: number): void {
        if (!DateUtil.isValidSerialDate(serialDate)) {
            throw new Error('Invalid serial date: must be a valid number');
        }

        this._type = DataType.DATE;
        // Convert to UTC Date object and store
        const date = DateUtil.serialToDate(serialDate);
        const utcDate = new Date(Date.UTC(
            date.getUTCFullYear(),
            date.getUTCMonth(),
            date.getUTCDate(),
            0, 0, 0, 0
        ));
        this._dateValue = utcDate;
        this.value = serialDate;
    }

    /**
     * Get formatted date string (ISO format: YYYY-MM-DD)
     * @returns ISO date string if cell contains a date, null otherwise
     */
    public getFormattedDate(): string | null {
        const serialDate = this.getSerialDateValue();
        if (serialDate === null) {
            return null;
        }

        return DateUtil.toISOString(serialDate);
    }

    /**
     * Check if this cell contains a date value
     * @returns True if cell has DATE, TIME, or DATETIME type
     */
    public isDate(): boolean {
        return this._type === DataType.DATE ||
               this._type === DataType.DATETIME ||
               this._type === DataType.TIME;
    }

    public getPrecedents() : Record<string, Cell>|null {
        if (this.hasDynamicPrecedents()) {
            return null;
        } else {
            return this.precedents;
        }
    }

    /**
     * Get all cells on the same sheet that have to be calculated before this one,
     * including formulas inside whole column/row references and anchors of spilled cells
     */
    public getCalculationPrecedents() : Cell[] {
        const result = new Set<Cell>(Object.values(this.precedents));

        if (this.hasDynamicPrecedents()) {
            for (const address in this.sheet.cells) {
                const cell = this.sheet.cells[address];
                if ((cell.formula || cell._spillAnchor) && this.dependsOnAddress(address)) {
                    result.add(cell);
                }
            }
        }

        [...result].forEach(cell => cell._spillAnchor && result.add(cell._spillAnchor));
        result.delete(this);

        return [...result];
    }

    public setPrecedents(precedents : Record<string, Cell>) {
        this.precedents = precedents;
    }

    public addPrecedent(cell : Cell) {
        this.precedents[cell.address] = cell;
    }

    public getDependents() : Record<string, Cell> {
        // Combine local and remote dependents
        return {...this.dependents, ...this.remoteDependents};
    }

    public setDependents(dependents : Record<string, Cell>) {
        this.dependents = dependents;
    }

    public addDependent(cell : Cell) {
        this.dependents[cell.address] = cell;
    }

    public removeDependent(cell : Cell) {
        delete this.dependents[cell.address];
    }

    public addRemoteDependent(cell : Cell) {
        // Use sheet name + address as key to differentiate cells from different sheets
        const key = cell.sheet.name + '!' + cell.address;
        this.remoteDependents[key] = cell;
        this._hasRemoteDependents = true;
    }

    public addRemotePrecedent(cell : Cell) {
        // Use sheet name + address as key to differentiate cells from different sheets
        const key = cell.sheet.name + '!' + cell.address;
        this.remotePrecedents[key] = cell;
    }

    /**
     * Update dynamic precedents by parsing formula for column/row ranges
     */
    private updateDynamicPrecedents(formula: string): void {
        this.dynamicPrecedents = [];

        // Text between quotes is not a reference
        const source = (formula || '').replace(/"[^"]*"|'[^']*'/g, '""');

        // Match A:A, $B:$C, 1:1, Sheet1!A:C, but not cell ranges like A1:B2
        const pattern = /(?:^|[^A-Za-z0-9_$!])(?:([A-Za-z_][A-Za-z0-9_-]*)!)?(?:\$?([A-Z]+)\s*:\s*\$?([A-Z]+)|\$?(\d+)\s*:\s*\$?(\d+))(?![A-Za-z0-9_(])/g;
        let match;

        while ((match = pattern.exec(source)) !== null) {
            const [, sheetName, startCol, endCol, startRow, endRow] = match;
            const bounds = startCol
                ? [this.columnToNumber(startCol), this.columnToNumber(endCol)]
                : [parseInt(startRow), parseInt(endRow)];

            this.dynamicPrecedents.push({
                axis : startCol ? 'column' : 'row',
                start : Math.min(...bounds),
                end : Math.max(...bounds),
                sheetName
            });
        }

        if (this.dynamicPrecedents.length > 0) {
            this.sheet.workbook?.dynamicCells.add(this);
        } else {
            this.sheet.workbook?.dynamicCells.delete(this);
        }
    }

    /**
     * Check if this cell has dynamic precedents
     */
    public hasDynamicPrecedents(): boolean {
        return this.dynamicPrecedents.length > 0;
    }

    /**
     * Check if this cell depends on a specific column
     */
    public dependsOnColumn(column: string, sheetName: string = this.sheet.name): boolean {
        return this.dependsOnDynamicRange('column', this.columnToNumber(column), sheetName);
    }

    /**
     * Check if this cell depends on a specific row
     */
    public dependsOnRow(row: number, sheetName: string = this.sheet.name): boolean {
        return this.dependsOnDynamicRange('row', row, sheetName);
    }

    /**
     * Check if the given address is part of any whole column/row reference in this cell
     */
    public dependsOnAddress(address: string, sheetName: string = this.sheet.name): boolean {
        const match = address.match(/^([A-Z]+)(\d+)$/);

        return !!match && (
            this.dependsOnColumn(match[1], sheetName) ||
            this.dependsOnRow(parseInt(match[2]), sheetName)
        );
    }

    private dependsOnDynamicRange(axis: 'column' | 'row', index: number, sheetName: string): boolean {
        return this.dynamicPrecedents.some(range =>
            range.axis === axis &&
            (range.sheetName ?? this.sheet.name) === sheetName &&
            index >= range.start && index <= range.end
        );
    }

    /**
     * Convert column letter to number (A=1, B=2, etc.)
     */
    private columnToNumber(col: string): number {
        let num = 0;
        for (let i = 0; i < col.length; i++) {
            num = num * 26 + (col.charCodeAt(i) - 64);
        }
        return num;
    }
}
