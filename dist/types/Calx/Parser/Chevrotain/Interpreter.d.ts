import { CstNode } from 'chevrotain';
import { SharedContext } from '../SharedContext';
import { ArrayResult } from '../../Cell/ArrayResult';
declare const CalxInterpreter_base: new (...args: any[]) => import("chevrotain").ICstVisitor<any, any>;
export declare class CalxInterpreter extends CalxInterpreter_base {
    private context?;
    /** Column count of the flat arrays returned for cell ranges */
    private rangeColumns;
    constructor();
    setContext(context: SharedContext): void;
    getContext(): SharedContext | undefined;
    expression(ctx: any): any;
    arrayFormula(ctx: any): ArrayResult;
    comparisonExpression(ctx: any): any;
    additionExpression(ctx: any): any;
    /**
     * Perform array operation - applies operation element-wise if either operand is an array
     */
    private arrayOperation;
    /**
     * Convert ranges and arrays to ArrayResult, returns undefined for a single value
     */
    private toArrayResult;
    private hasArray;
    /**
     * Apply operation to single values, or to each element if any of the values is an array.
     * Single values, rows and columns are repeated to match the size of the other operands.
     */
    private mapElements;
    /**
     * Check if a value is an Excel error
     */
    private isError;
    concatenationExpression(ctx: any): any;
    multiplicationExpression(ctx: any): any;
    exponentiationExpression(ctx: any): any;
    unaryExpression(ctx: any): any;
    atomicExpression(ctx: any): any;
    ifFunctionCall(ctx: any): any;
    functionCall(ctx: any): any;
    /**
     * CHOOSE(index, value1, [value2], ...), only the chosen value is evaluated
     */
    private choose;
    /**
     * Get the choice for each position, only the choices that are used are evaluated
     *
     * @param positions start at 1, anything that is not a number is an error and becomes the result
     */
    private chooseEach;
    /**
     * IFNA(value, value_if_na), the second argument is only evaluated for #N/A
     */
    private ifNotAvailable;
    /**
     * Functions about rows and columns. Formula.js can't tell them, ranges are passed to it as flat arrays
     */
    private applyShapeFunction;
    /**
     * Functions that search their first argument in the second one, for example XLOOKUP
     */
    private applySearchFunction;
    /**
     * Functions that take matrices, for example MMULT. An error in one of the cells is the result
     */
    private applyMatrixFunction;
    private invokeFunction;
    ifErrorFunctionCall(ctx: any): any;
    ifsFunctionCall(ctx: any): any;
    switchFunctionCall(ctx: any): any;
    /** Text is the same regardless of case, like in Excel */
    private isSameValue;
    arrayExpression(ctx: any): any[];
    arrayRow(ctx: any): any[];
    private resolveVariable;
    private resolveCellReference;
    private resolveCellRange;
    private resolveRowRange;
    private resolveColumnRange;
    private isTruthy;
    private isErrorValue;
    private executeBuiltInFunction;
    private flattenAndSum;
    private flattenArray;
    parseInput(inputText: string): any;
    parseCst(cst: CstNode): any;
    parse(inputText: string): any;
}
export {};
