import * as formulajs from '@formulajs/formulajs';
import { SharedContext } from '../Parser/SharedContext';
import { calxIrr, calxXirr, calxXnpv } from './Financial';
/**
 * FormulaJS Wrapper for Calx Environment
 *
 * This wrapper provides access to FormulaJS functions in the Calx context.
 * It handles type conversions and provides a consistent interface.
 */
export declare class FormulaJSWrapper {
    private context;
    constructor(context: SharedContext);
    /**
     * Get a function registered via Calx.setFormula
     */
    getCustomFunction(name: string): Function | undefined;
    /**
     * Get a FormulaJS function by name
     */
    getFunction(name: string): Function | undefined;
    /**
     * Custom SEQUENCE function (Excel 365 dynamic array function)
     * SEQUENCE(rows, [columns], [start], [step])
     */
    private sequenceFunction;
    private transpose;
    /**
     * Custom SORT function (Excel 365 dynamic array function)
     * SORT(array, [sort_index], [sort_order], [by_col])
     */
    private sortFunction;
    /**
     * Custom FILTER function (Excel 365 dynamic array function)
     * FILTER(array, include, [if_empty])
     */
    private filterFunction;
    /**
     * Custom UNIQUE function (Excel 365 dynamic array function)
     * UNIQUE(array, [by_col], [exactly_once])
     */
    private uniqueFunction;
    /**
     * YEAR function wrapper - extracts year from date using UTC
     * @param dateValue Excel serial number or Date object
     */
    private yearFunction;
    /**
     * MONTH function wrapper - extracts month from date using UTC
     * @param dateValue Excel serial number or Date object
     */
    private monthFunction;
    /**
     * DAY function wrapper - extracts day from date using UTC
     * @param dateValue Excel serial number or Date object
     */
    private dayFunction;
    /**
     * DATE function wrapper - creates date using UTC
     * @param year Full year
     * @param month Month (1-12)
     * @param day Day of month
     */
    private dateFunction;
    /**
     * DATEVALUE function wrapper - converts date string to serial number using UTC
     * @param dateString Date string to parse
     */
    private dateValueFunction;
    /**
     * Helper to convert Date to Excel serial number (UTC)
     */
    private dateToSerial;
    /**
     * Helper to convert various date formats to UTC Date object
     * @param value Excel serial, Date object, or Cell with date
     */
    private convertToUTCDate;
    /**
     * Call a FormulaJS function with arguments
     */
    callFunction(name: string, args: any[]): any;
    /**
     * Check if a function is a dynamic array function that should spill
     */
    private isDynamicArrayFunction;
    /**
     * Convert argument to appropriate type for FormulaJS
     */
    private convertArg;
    /**
     * Get all available FormulaJS functions
     */
    getAvailableFunctions(): string[];
    /**
     * Check if a function exists
     */
    hasFunction(name: string): boolean;
}
/**
 * Create a FormulaJS wrapper instance
 */
export declare function createFormulaJSWrapper(context: SharedContext): FormulaJSWrapper;
/**
 * Export commonly used FormulaJS functions for convenience
 */
export declare const FormulaJSFunctions: {
    SUM: typeof formulajs.SUM;
    AVERAGE: typeof formulajs.AVERAGE;
    MIN: typeof formulajs.MIN;
    MAX: typeof formulajs.MAX;
    COUNT: typeof formulajs.COUNT;
    COUNTA: typeof formulajs.COUNTA;
    ROUND: typeof formulajs.ROUND;
    ROUNDUP: typeof formulajs.ROUNDUP;
    ROUNDDOWN: typeof formulajs.ROUNDDOWN;
    ABS: typeof formulajs.ABS;
    SQRT: typeof formulajs.SQRT;
    POWER: typeof formulajs.POWER;
    MOD: typeof formulajs.MOD;
    MEDIAN: typeof formulajs.MEDIAN;
    MODE: typeof formulajs.MODE;
    STDEV: typeof formulajs.STDEV;
    VAR: typeof formulajs.VAR;
    IF: typeof formulajs.IF;
    AND: typeof formulajs.AND;
    OR: typeof formulajs.OR;
    NOT: typeof formulajs.NOT;
    XOR: typeof formulajs.XOR;
    CONCATENATE: typeof formulajs.CONCATENATE;
    LEFT: typeof formulajs.LEFT;
    RIGHT: typeof formulajs.RIGHT;
    MID: typeof formulajs.MID;
    LEN: typeof formulajs.LEN;
    LOWER: typeof formulajs.LOWER;
    UPPER: typeof formulajs.UPPER;
    TRIM: typeof formulajs.TRIM;
    TEXT: typeof formulajs.TEXT;
    VLOOKUP: typeof formulajs.VLOOKUP;
    HLOOKUP: typeof formulajs.HLOOKUP;
    MATCH: typeof formulajs.MATCH;
    INDEX: typeof formulajs.INDEX;
    DATE: typeof formulajs.DATE;
    TODAY: typeof formulajs.TODAY;
    NOW: typeof formulajs.NOW;
    YEAR: typeof formulajs.YEAR;
    MONTH: typeof formulajs.MONTH;
    DAY: typeof formulajs.DAY;
    PMT: typeof formulajs.PMT;
    FV: typeof formulajs.FV;
    PV: typeof formulajs.PV;
    RATE: typeof formulajs.RATE;
    NPV: typeof formulajs.NPV;
    IRR: typeof calxIrr;
    XIRR: typeof calxXirr;
    XNPV: typeof calxXnpv;
};
