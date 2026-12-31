import { CstNode } from 'chevrotain';
import { CalxLexer, CalxParser } from './Parser';
import { SharedContext } from '../SharedContext';
import { ErrorType } from '../../Cell/ErrorType';
import { ArrayResult } from '../../Cell/ArrayResult';
import { strToNum } from '../../Utility/Utility';

const parserInstance = new CalxParser();

/**
 * Functions that take single values, given an array they are applied to each element
 */
const ELEMENTWISE_FUNCTIONS = new Set([
    'ABS', 'SIGN', 'SQRT', 'EXP', 'LN', 'LOG', 'LOG10', 'POWER', 'MOD', 'QUOTIENT', 'INT', 'TRUNC',
    'ROUND', 'ROUNDUP', 'ROUNDDOWN', 'MROUND', 'CEILING', 'CEIL', 'FLOOR', 'EVEN', 'ODD', 'FACT',
    'SIN', 'COS', 'TAN', 'ASIN', 'ACOS', 'ATAN', 'ATAN2', 'SINH', 'COSH', 'TANH', 'DEGREES', 'RADIANS',
    'LEN', 'LOWER', 'UPPER', 'PROPER', 'TRIM', 'LEFT', 'RIGHT', 'MID', 'VALUE', 'TEXT', 'SUBSTITUTE',
    'REPLACE', 'REPT', 'FIND', 'SEARCH', 'EXACT', 'CHAR', 'CODE',
    'NOT', 'ISNUMBER', 'ISTEXT', 'ISBLANK', 'ISERROR', 'ISERR', 'ISNA', 'ISLOGICAL', 'ISEVEN', 'ISODD',
    'YEAR', 'MONTH', 'DAY', 'DATE', 'HOUR', 'MINUTE', 'SECOND', 'WEEKDAY', 'EDATE', 'EOMONTH', 'DAYS'
]);

/**
 * Functions that need rows and columns, any other function receives ranges as flat array
 */
const TABLE_FUNCTIONS = new Set(['SORT', 'FILTER', 'UNIQUE', 'VLOOKUP', 'HLOOKUP', 'INDEX']);

/** Functions that need to know the rows and columns of an array */
const SHAPE_FUNCTIONS = new Set(['TRANSPOSE', 'ROWS', 'COLUMNS']);

/** Functions that search their first argument in the second one */
const SEARCH_FUNCTIONS = new Set(['XLOOKUP', 'XMATCH', 'RANK', 'RANK.EQ', 'RANK.AVG']);

/** Functions that calculate with whole matrices */
const MATRIX_FUNCTIONS = new Set(['MMULT', 'MDETERM', 'MINVERSE']);

export class CalxInterpreter extends parserInstance.getBaseCstVisitorConstructorWithDefaults() {
    private context?: SharedContext;

    /** Column count of the flat arrays returned for cell ranges */
    private rangeColumns: WeakMap<any[], number> = new WeakMap();

    constructor() {
        super();
        this.validateVisitor();
    }

    setContext(context: SharedContext) {
        this.context = context;
    }

    getContext(): SharedContext | undefined {
        return this.context;
    }

    expression(ctx: any) {
        return this.visit(ctx.comparisonExpression[0]);
    }

    arrayFormula(ctx: any) {
        // Array formula with curly braces: {1,2,3} or {1;2;3} or {1,2;3,4}

        // Check if we have the ArrayRowSep (semicolon) which indicates multiple rows
        const hasRowSeparator = ctx.ArrayRowSep && ctx.ArrayRowSep.length > 0;

        if (hasRowSeparator) {
            // Multi-row array: {1,2;3,4} creates [[1,2],[3,4]]
            // Need to figure out which separator comes after each expression

            // Build a map of separator positions
            const separators: Array<{offset: number, type: 'comma' | 'semicolon'}> = [];

            if (ctx.Comma) {
                ctx.Comma.forEach((token: any) => {
                    separators.push({ offset: token.startOffset, type: 'comma' });
                });
            }

            if (ctx.ArrayRowSep) {
                ctx.ArrayRowSep.forEach((token: any) => {
                    separators.push({ offset: token.startOffset, type: 'semicolon' });
                });
            }

            // Sort separators by offset
            separators.sort((a, b) => a.offset - b.offset);

            // Build rows by grouping expressions based on separator types
            const rows: any[][] = [];
            let currentRow: any[] = [];

            for (let i = 0; i < ctx.comparisonExpression.length; i++) {
                currentRow.push(this.visit(ctx.comparisonExpression[i]));

                // Check what separator comes after this expression (if any)
                if (i < separators.length) {
                    if (separators[i].type === 'semicolon') {
                        // Semicolon means end of current row
                        rows.push(currentRow);
                        currentRow = [];
                    }
                    // Comma means continue in the same row, so do nothing
                }
            }

            // Add last row if not empty
            if (currentRow.length > 0) {
                rows.push(currentRow);
            }

            return ArrayResult.from2DArray(rows);
        }

        // Single row array: {1,2,3} or single value {5}
        const expressions = ctx.comparisonExpression.map((exp: any) => this.visit(exp));

        if (expressions.length === 1) {
            const result = expressions[0];

            return this.toArrayResult(result) ?? ArrayResult.fromSingleValue(result);
        }

        // Multiple expressions separated by commas = horizontal array
        return ArrayResult.fromHorizontalArray(expressions);
    }

    comparisonExpression(ctx: any) {
        const left = this.visit(ctx.lhs[0]);

        // If there's no comparison operator, just return the left value
        if (!ctx.rhs || ctx.rhs.length === 0) {
            return left;
        }

        const right = this.visit(ctx.rhs[0]);

        // Handle different comparison operators
        let compare: (a: any, b: any) => any;
        if (ctx.GreaterThan) {
            compare = (a, b) => a > b;
        } else if (ctx.LessThan) {
            compare = (a, b) => a < b;
        } else if (ctx.GreaterThanEqual) {
            compare = (a, b) => a >= b;
        } else if (ctx.LessThanEqual) {
            compare = (a, b) => a <= b;
        } else if (ctx.Equal) {
            compare = (a, b) => a === b;
        } else {
            compare = (a, b) => a !== b;
        }

        // Comparing with an error gives that error
        return this.mapElements([left, right], (a, b) => {
            if (this.isErrorValue(a)) return a;
            if (this.isErrorValue(b)) return b;

            // The order of text ignores case as well, "a" can't be equal to "A" and also larger
            const isText = typeof a === 'string' && typeof b === 'string';
            return isText ? compare(a.toLowerCase(), b.toLowerCase()) : compare(a, b);
        });
    }

    additionExpression(ctx: any) {
        let result = this.visit(ctx.lhs[0]);

        // Process all additions/subtractions from left to right
        if (ctx.rhs && ctx.rhs.length > 0) {
            // Build array of operators in order they appear
            const operators: Array<{type: 'plus' | 'minus', offset: number}> = [];

            if (ctx.Plus) {
                ctx.Plus.forEach((token: any) => {
                    operators.push({ type: 'plus', offset: token.startOffset });
                });
            }

            if (ctx.Minus) {
                ctx.Minus.forEach((token: any) => {
                    operators.push({ type: 'minus', offset: token.startOffset });
                });
            }

            // Sort operators by offset to get correct order
            operators.sort((a, b) => a.offset - b.offset);

            for (let i = 0; i < ctx.rhs.length; i++) {
                const rightValue = this.visit(ctx.rhs[i]);
                const operator = operators[i];

                if (operator.type === 'plus') {
                    result = this.arrayOperation(result, rightValue, (a, b) => a + b);
                } else if (operator.type === 'minus') {
                    result = this.arrayOperation(result, rightValue, (a, b) => a - b);
                }
            }
        }

        return result;
    }

    /**
     * Number of a text in a calculation, such as '1.50'. Texts are joined with &, not with +
     */
    private toOperand(value: any): any {
        if (typeof value !== 'string') return value;

        const number = Number(value); // An empty text is 0
        return isNaN(number) ? '#VALUE!' : number;
    }

    /**
     * Perform array operation - applies operation element-wise if either operand is an array
     */
    private arrayOperation(left: any, right: any, operation: (a: any, b: any) => any): any {
        return this.mapElements([left, right], (a, b) => {
            // Check for error values first
            if (this.isError(a)) return a;
            if (this.isError(b)) return b;

            const left = this.toOperand(a);
            const right = this.toOperand(b);
            return left === '#VALUE!' || right === '#VALUE!' ? '#VALUE!' : operation(left, right);
        });
    }

    /**
     * Convert ranges and arrays to ArrayResult, returns undefined for a single value
     */
    private toArrayResult(value: any): ArrayResult | undefined {
        if (value instanceof ArrayResult) return value;
        if (!Array.isArray(value)) return undefined;
        if (Array.isArray(value[0])) return ArrayResult.from2DArray(value);

        const cols = this.rangeColumns.get(value) ?? 1;
        if (cols === 1) return ArrayResult.fromVerticalArray(value);

        const rows: any[][] = [];
        for (let i = 0; i < value.length; i += cols) {
            rows.push(value.slice(i, i + cols));
        }
        return ArrayResult.from2DArray(rows);
    }

    private hasArray(values: any[]): boolean {
        return values.some(value => value instanceof ArrayResult || Array.isArray(value));
    }

    /**
     * Apply operation to single values, or to each element if any of the values is an array.
     * Single values, rows and columns are repeated to match the size of the other operands.
     */
    private mapElements(values: any[], operation: (...values: any[]) => any): any {
        if (!this.hasArray(values)) {
            return operation(...values);
        }

        const arrays = values.map(value => this.toArrayResult(value) ?? ArrayResult.fromSingleValue(value));
        const rows = Math.max(...arrays.map(array => array.rows));
        const cols = Math.max(...arrays.map(array => array.cols));
        const result: any[][] = [];

        for (let r = 0; r < rows; r++) {
            const row: any[] = [];
            for (let c = 0; c < cols; c++) {
                const elements = arrays.map(array => {
                    const sourceRow = array.rows === 1 ? 0 : r;
                    const sourceCol = array.cols === 1 ? 0 : c;
                    return sourceRow < array.rows && sourceCol < array.cols
                        ? array.getValue(sourceRow, sourceCol)
                        : "#N/A"; // Sizes do not match
                });
                row.push(operation(...elements));
            }
            result.push(row);
        }

        return ArrayResult.from2DArray(result);
    }

    /**
     * Check if a value is an Excel error
     */
    private isError(value: any): boolean {
        // FormulaJS reports errors as Error object
        if (value instanceof Error) return true;
        if (typeof value !== 'string') return false;
        return /^#[A-Z0\/!]+\??$/.test(value); // Matches #NAME?, #REF!, #DIV/0!, etc.
    }

    concatenationExpression(ctx: any) {
        let result = this.visit(ctx.lhs[0]);

        // Process all concatenations from left to right
        if (ctx.rhs && ctx.rhs.length > 0) {
            for (let i = 0; i < ctx.rhs.length; i++) {
                const rightValue = this.visit(ctx.rhs[i]);
                // Convert both sides to strings for concatenation
                result = this.mapElements([result, rightValue], (a, b) => String(a) + String(b));
            }
        }

        return result;
    }

    multiplicationExpression(ctx: any) {
        let result = this.visit(ctx.lhs[0]);

        // Process all multiplications/divisions from left to right
        if (ctx.rhs && ctx.rhs.length > 0) {
            // Build array of operators in order they appear
            const operators: Array<{type: 'mult' | 'div', offset: number}> = [];

            if (ctx.Mult) {
                ctx.Mult.forEach((token: any) => {
                    operators.push({ type: 'mult', offset: token.startOffset });
                });
            }

            if (ctx.Div) {
                ctx.Div.forEach((token: any) => {
                    operators.push({ type: 'div', offset: token.startOffset });
                });
            }

            // Sort operators by offset to get correct order
            operators.sort((a, b) => a.offset - b.offset);

            for (let i = 0; i < ctx.rhs.length; i++) {
                const rightValue = this.visit(ctx.rhs[i]);
                const operator = operators[i];

                if (operator.type === 'mult') {
                    result = this.arrayOperation(result, rightValue, (a, b) => a * b);
                } else if (operator.type === 'div') {
                    result = this.arrayOperation(result, rightValue, (a, b) => {
                        // Check for division by zero
                        if (b === 0) {
                            return "#DIV/0!";
                        }
                        return a / b;
                    });
                }
            }
        }

        return result;
    }

    exponentiationExpression(ctx: any) {
        let result = this.visit(ctx.lhs[0]);

        // Process all exponentiations from left to right
        if (ctx.rhs && ctx.rhs.length > 0) {
            for (let i = 0; i < ctx.rhs.length; i++) {
                const rightValue = this.visit(ctx.rhs[i]);
                result = this.arrayOperation(result, rightValue, (a, b) => Math.pow(a, b));
            }
        }

        return result;
    }

    unaryExpression(ctx: any) {
        if (ctx.Minus) {
            // Handle unary minus (negation)
            const value = this.visit(ctx.unaryExpression[0]);
            return this.arrayOperation(0, value, (a, b) => a - b);
        } else {
            // Otherwise, process the atomic expression
            return this.visit(ctx.atomicExpression[0]);
        }
    }

    atomicExpression(ctx: any) {
        // Handle literals
        if (ctx.NumberLiteral) {
            return Number(ctx.NumberLiteral[0].image);
        } else if (ctx.StringLiteral) {
            // Remove quotes from string literals
            const str = ctx.StringLiteral[0].image;
            return str.substring(1, str.length - 1);
        } else if (ctx.TrueKeyword) {
            return true;
        } else if (ctx.FalseKeyword) {
            return false;
        } else if (ctx.NullKeyword) {
            return null;
        } else if (ctx.ErrorConstant) {
            // Return error constants as is
            return ctx.ErrorConstant[0].image;
        }

        // Handle cell references and variables
        if (ctx.Variable || ctx.CellRef || ctx.SpillRef || ctx.CellRange || ctx.RowRange || ctx.ColumnRange) {
            let ref;
            let sheetName = '';

            // Extract sheet name if present
            if (ctx.SheetName && ctx.SheetName.length > 0) {
                sheetName = ctx.SheetName[0].image;
                // Remove the trailing '!'
                sheetName = sheetName.substring(0, sheetName.length - 1);
            }

            if (ctx.Variable && ctx.Variable.length > 0) {
                ref = ctx.Variable[0].image;
                return this.resolveVariable(ref, sheetName);
            } else if (ctx.CellRef && ctx.CellRef.length > 0) {
                ref = ctx.CellRef[0].image;
                return this.resolveCellReference(ref, sheetName);
            } else if (ctx.SpillRef && ctx.SpillRef.length > 0) {
                const spillRange = this.context?.getSpillRange(ctx.SpillRef[0].image.slice(0, -1), sheetName);
                return spillRange ? this.resolveCellRange(spillRange, sheetName) : "#REF!";
            } else if (ctx.CellRange && ctx.CellRange.length > 0) {
                ref = ctx.CellRange[0].image;
                return this.resolveCellRange(ref, sheetName);
            } else if (ctx.RowRange && ctx.RowRange.length > 0) {
                ref = ctx.RowRange[0].image;
                return this.resolveRowRange(ref, sheetName);
            } else if (ctx.ColumnRange && ctx.ColumnRange.length > 0) {
                ref = ctx.ColumnRange[0].image;
                return this.resolveColumnRange(ref, sheetName);
            }
        }

        if (ctx.arrayFormula) {
            return this.visit(ctx.arrayFormula[0]);
        }

        // Handle function calls
        if (ctx.ifFunctionCall) {
            return this.visit(ctx.ifFunctionCall[0]);
        } else if (ctx.functionCall) {
            return this.visit(ctx.functionCall[0]);
        } else if (ctx.ifErrorFunctionCall) {
            return this.visit(ctx.ifErrorFunctionCall[0]);
        } else if (ctx.ifsFunctionCall) {
            return this.visit(ctx.ifsFunctionCall[0]);
        } else if (ctx.switchFunctionCall) {
            return this.visit(ctx.switchFunctionCall[0]);
        }

        // Handle parenthesized expressions
        if (ctx.LParen) {
            return this.visit(ctx.expression[0]);
        }

        // Fallback
        console.warn("Unhandled atomic expression:", ctx);
        return null;
    }

    ifFunctionCall(ctx: any) {
        const condition = this.visit(ctx.condition[0]);

        if (this.hasArray([condition])) {
            // Only evaluate the branches that are taken by at least one element
            const tests = this.toArrayResult(condition)!.toFlatArray().filter(test => !this.isErrorValue(test));
            const whenTrue = tests.some(test => this.isTruthy(test)) ? this.visit(ctx.whenTrue[0]) : null;
            const whenFalse = ctx.whenFalse && tests.some(test => !this.isTruthy(test))
                ? this.visit(ctx.whenFalse[0])
                : false;

            return this.mapElements([condition, whenTrue, whenFalse], (test, a, b) => {
                if (this.isErrorValue(test)) return test;
                return this.isTruthy(test) ? a : b;
            });
        }

        // An error in the condition is the result, neither branch is evaluated
        if (this.isErrorValue(condition)) {
            return condition;
        }

        if (this.isTruthy(condition)) {
            return this.visit(ctx.whenTrue[0]);
        } else if (ctx.whenFalse && ctx.whenFalse.length > 0) {
            return this.visit(ctx.whenFalse[0]);
        }

        // If condition is false and no false branch, Excel returns FALSE
        return false;
    }

    functionCall(ctx: any) {
        const funcName = ctx.FunctionName[0].image.toUpperCase();
        const args: any[] = [];

        // These only evaluate the arguments they need
        if (ctx.expression?.length > 1 && !this.context?.hasCustomFunction(funcName)) {
            if (funcName === 'CHOOSE') return this.choose(ctx.expression);
            if (funcName === 'IFNA' && ctx.expression.length === 2) return this.ifNotAvailable(ctx.expression);
        }

        // Collect all arguments
        if (ctx.expression) {
            for (const expr of ctx.expression) {
                args.push(this.visit(expr));
            }
        }

        // Custom functions with the same name are called as usual
        if (!this.context?.hasCustomFunction(funcName)) {
            if (SHAPE_FUNCTIONS.has(funcName) && args.length === 1) {
                return this.applyShapeFunction(funcName, args[0]);
            }

            if (SEARCH_FUNCTIONS.has(funcName) && args.length > 1) {
                return this.applySearchFunction(funcName, args);
            }

            if (MATRIX_FUNCTIONS.has(funcName)) {
                return this.applyMatrixFunction(funcName, args);
            }
        }

        if (ELEMENTWISE_FUNCTIONS.has(funcName) && this.hasArray(args)) {
            return this.mapElements(args, (...elements) => {
                const error = elements.find(element => this.isError(element));
                if (error !== undefined && !funcName.startsWith('IS')) return error;

                const result = this.invokeFunction(funcName, elements);
                return result instanceof Error ? result.message : result;
            });
        }

        return this.invokeFunction(funcName, args.map(arg => {
            const array = this.toArrayResult(arg);
            if (!array) return arg;

            if (TABLE_FUNCTIONS.has(funcName)) {
                const isLookup = !['SORT', 'FILTER', 'UNIQUE'].includes(funcName);
                return array.cols === 1 || (isLookup && array.rows === 1) ? array.toFlatArray() : array.values;
            }

            if (Array.isArray(arg)) return arg;
            return array.rows === 1 || array.cols === 1 ? array.toFlatArray() : array.values;
        }));
    }

    /**
     * CHOOSE(index, value1, [value2], ...), only the chosen value is evaluated
     */
    private choose([index, ...choices]: any[]): any {
        const toPosition = (value: any): number | string | Error => {
            if (this.isErrorValue(value)) return value;

            const position = typeof value === 'string' && value.trim() === '' ? NaN : Math.trunc(Number(value));
            return position >= 1 && position <= choices.length ? position : "#VALUE!";
        };

        const value = this.visit(index);
        const array = this.toArrayResult(value);

        if (!array || array.isSingleValue()) {
            const position = toPosition(array ? array.getSingleValue() : value);
            return typeof position === 'number' ? this.visit(choices[position - 1]) : position;
        }

        return this.chooseEach(array.values.map(row => row.map(toPosition)), choices);
    }

    /**
     * Get the choice for each position, only the choices that are used are evaluated
     *
     * @param positions start at 1, anything that is not a number is an error and becomes the result
     */
    private chooseEach(positions: any[][], choices: any[]): any {
        const chosen = new Set(positions.reduce((all, row) => all.concat(row), []));
        const values = choices.map((choice, i) => chosen.has(i + 1) ? this.visit(choice) : null);

        return this.mapElements([ArrayResult.from2DArray(positions), ...values], (position, ...elements) =>
            typeof position === 'number' ? elements[position - 1] : position
        );
    }

    /**
     * IFNA(value, value_if_na), the second argument is only evaluated for #N/A
     */
    private ifNotAvailable([expression, fallback]: any[]): any {
        // #N/A is an Error object when it comes from Formula.js
        const isNotAvailable = (item: any) => (item instanceof Error ? item.message : item) === '#N/A';
        const value = this.visit(expression);
        const array = this.toArrayResult(value);

        if (!array) return isNotAvailable(value) ? this.visit(fallback) : value;
        if (!array.toFlatArray().some(isNotAvailable)) return value;

        return this.mapElements([array, this.visit(fallback)], (a, b) => isNotAvailable(a) ? b : a);
    }

    /**
     * Functions about rows and columns. Formula.js can't tell them, ranges are passed to it as flat arrays
     */
    private applyShapeFunction(funcName: string, value: any): any {
        if (this.isError(value)) return value;

        const array = this.toArrayResult(value) ?? ArrayResult.from2DArray([[value]]);

        if (funcName === 'ROWS') return array.rows;
        if (funcName === 'COLUMNS') return array.cols;
        if (array.isSingleValue()) return array.getSingleValue();

        return ArrayResult.from2DArray(
            Array.from({ length: array.cols }, (_, col) => array.values.map(row => row[col]))
        );
    }

    /**
     * Functions that search their first argument in the second one, for example XLOOKUP
     */
    private applySearchFunction(funcName: string, [value, ...rest]: any[]): any {
        // The arrays to search in and to return from keep their rows and columns
        const tables = funcName === 'XLOOKUP' ? 2 : 1;
        const error = rest.slice(0, tables).find(arg => this.isError(arg));
        if (error !== undefined) return error;

        const args = rest.map((arg, index) => {
            const array = this.toArrayResult(arg);
            return index < tables ? (array ? array.values : [[arg]]) : (array ? array.values[0][0] : arg);
        });

        const search = (item: any) => this.isError(item) ? item : this.invokeFunction(funcName, [item, ...args]);
        const values = this.toArrayResult(value);

        if (!values || values.isSingleValue()) {
            const result = search(values ? values.getSingleValue() : value);
            return Array.isArray(result) ? ArrayResult.from2DArray(result) : result;
        }

        // Search each value, there is only place for one result
        return ArrayResult.from2DArray(values.values.map(row => row.map(item => {
            const result = search(item);
            return result instanceof ArrayResult ? result.values[0][0] : Array.isArray(result) ? result[0][0] : result;
        })));
    }

    /**
     * Functions that take matrices, for example MMULT. An error in one of the cells is the result
     */
    private applyMatrixFunction(funcName: string, args: any[]): any {
        const matrices = args.map(arg => this.toArrayResult(arg)?.values ?? [[arg]]);

        for (const matrix of matrices) {
            for (const row of matrix) {
                const error = row.find(value => this.isError(value));
                if (error !== undefined) return error;
            }
        }

        const result = this.invokeFunction(funcName, matrices);
        if (!Array.isArray(result)) return result;

        const array = ArrayResult.from2DArray(result);
        return array.isSingleValue() ? array.getSingleValue() : array;
    }

    private invokeFunction(funcName: string, args: any[]): any {
        // Errors can be text, which Formula.js does not recognize
        if (args.length === 1 && ['ISERROR', 'ISERR', 'ISNA'].includes(funcName)) {
            const value = args[0] instanceof Error ? args[0].message : args[0];
            const isError = this.isErrorValue(value) || (typeof value === 'number' && !isFinite(value));

            if (funcName === 'ISNA') return value === '#N/A';
            return isError && (funcName === 'ISERROR' || value !== '#N/A');
        }

        // Without significance, round down to integer
        if (funcName === 'FLOOR' && args.length === 1) {
            args = [args[0], 1];
        }

        // Prioritize callFunction to ensure ArrayResult wrapping for dynamic arrays
        if (this.context && typeof this.context.callFunction === 'function') {
            try {
                let result = this.context.callFunction(funcName, args);

                // Handle Date objects - convert to Excel serial number
                if (result instanceof Date) {
                    const excelEpoch = new Date(1899, 11, 30).getTime();
                    const msPerDay = 24 * 60 * 60 * 1000;
                    result = Math.floor((result.getTime() - excelEpoch) / msPerDay);
                }

                return result;
            } catch (e) {
                console.warn(`Function ${funcName} not found in callFunction, trying getFunction`);
            }
        }

        // Fallback to getFunction for custom/user-defined functions
        if (this.context && typeof this.context.getFunction === 'function') {
            const func = this.context.getFunction(funcName);
            if (typeof func === 'function') {
                try {
                    let result = func(...args);

                    // Handle Date objects - convert to Excel serial number
                    if (result instanceof Date) {
                        const excelEpoch = new Date(1899, 11, 30).getTime();
                        const msPerDay = 24 * 60 * 60 * 1000;
                        result = Math.floor((result.getTime() - excelEpoch) / msPerDay);
                    }

                    return result;
                } catch (e) {
                    console.error(`Error executing function ${funcName}:`, e);
                    return "#ERROR!";
                }
            }
        }

        // Handle common Excel functions directly as fallback
        return this.executeBuiltInFunction(funcName, args);
    }

    ifErrorFunctionCall(ctx: any) {
        try {
            const value = this.visit(ctx.value[0]);
            if (this.hasArray([value])) {
                return this.mapElements([value, this.visit(ctx.valueIfError[0])], (a, b) => this.isErrorValue(a) ? b : a);
            }
            // Check if the result is an error value
            if (this.isErrorValue(value)) {
                return this.visit(ctx.valueIfError[0]);
            }
            return value;
        } catch (e) {
            // If any exception occurs during evaluation, return the valueIfError
            return this.visit(ctx.valueIfError[0]);
        }
    }

    ifsFunctionCall(ctx: any) {
        const conditions = ctx.condition;
        const values = ctx.value;

        for (let i = 0; i < conditions.length; i++) {
            const condition = this.visit(conditions[i]);

            // An error stops the search, unless an earlier condition was true
            if (this.isErrorValue(condition)) {
                return condition;
            }

            if (this.isTruthy(condition)) {
                return this.visit(values[i]);
            }
        }

        // If no conditions are true, return #N/A
        return "#N/A";
    }

    switchFunctionCall(ctx: any) {
        // Pairs of a value and a result, and a default when one argument is left
        const values = ctx.argument.filter((_: any, i: number) => i % 2 === 0);
        const choices = ctx.argument.filter((_: any, i: number) => i % 2 === 1);
        const hasDefault = values.length > choices.length;
        if (hasDefault) choices.push(values.pop());

        const cases: any[] = [];

        // Find the position of the result, cases after the match are not evaluated
        const toPosition = (value: any): any => {
            if (this.isErrorValue(value)) return value;

            for (let i = 0; i < values.length; i++) {
                if (i === cases.length) cases.push(this.visit(values[i]));
                if (this.isErrorValue(cases[i])) return cases[i];
                if (this.isSameValue(value, cases[i])) return i + 1;
            }

            return hasDefault ? choices.length : "#N/A";
        };

        const value = this.visit(ctx.expression[0]);
        const array = this.toArrayResult(value);

        if (!array || array.isSingleValue()) {
            const position = toPosition(array ? array.getSingleValue() : value);
            return typeof position === 'number' ? this.visit(choices[position - 1]) : position;
        }

        return this.chooseEach(array.values.map(row => row.map(toPosition)), choices);
    }

    /** Text is the same regardless of case, like in Excel */
    private isSameValue(a: any, b: any): boolean {
        return typeof a === 'string' && typeof b === 'string' ? a.toLowerCase() === b.toLowerCase() : a === b;
    }

    arrayExpression(ctx: any) {
        // Process array expressions as 2D arrays
        const rows = [];
        rows.push(this.visit(ctx.arrayRow[0]));

        if (ctx.arrayRow.length > 1) {
            for (let i = 1; i < ctx.arrayRow.length; i++) {
                rows.push(this.visit(ctx.arrayRow[i]));
            }
        }

        return rows;
    }

    arrayRow(ctx: any) {
        // Process array rows as arrays
        const row = [];
        row.push(this.visit(ctx.expression[0]));

        if (ctx.expression.length > 1) {
            for (let i = 1; i < ctx.expression.length; i++) {
                row.push(this.visit(ctx.expression[i]));
            }
        }

        return row;
    }

    // Helper methods
    private resolveVariable(name: string, sheetName: string = ''): any {
        // First check if it's a named range (priority over sheet variables)
        if (this.context && typeof this.context.getNamedRange === 'function') {
            // Check if the workbook has this named range
            if (this.context.workbook?.nameManager.has(name)) {
                return this.context.getNamedRange(name, sheetName);
            }
        }

        // Fall back to sheet variables
        if (this.context && typeof this.context.getVariable === 'function') {
            return this.context.getVariable(name, sheetName);
        }
        return "#NAME?"; // Excel's error for undefined names
    }

    private resolveCellReference(ref: string, sheetName: string = ''): any {
        if (this.context && typeof this.context.getCellValue === 'function') {
            return this.context.getCellValue(ref, sheetName);
        }
        return "#REF!"; // Excel's error for invalid cell references
    }

    private resolveCellRange(range: string, sheetName: string = ''): any {
        if (this.context && typeof this.context.getCellRange === 'function') {
            const values = this.context.getCellRange(range, sheetName);
            const [start, end] = range.replace(/[$\d]/g, '').split(':').map(strToNum);
            this.rangeColumns.set(values, Math.abs(end - start) + 1);
            return values;
        }
        return "#REF!";
    }

    private resolveRowRange(range: string, sheetName: string = ''): any {
        if (this.context && typeof this.context.getRowRange === 'function') {
            return this.context.getRowRange(range, sheetName);
        }
        return "#REF!";
    }

    private resolveColumnRange(range: string, sheetName: string = ''): any {
        if (this.context && typeof this.context.getColumnRange === 'function') {
            return this.context.getColumnRange(range, sheetName);
        }
        return "#REF!";
    }

    private isTruthy(value: any): boolean {
        if (typeof value === 'boolean') {
            return value;
        } else if (typeof value === 'number') {
            return value !== 0;
        } else if (typeof value === 'string') {
            // Excel treats non-empty strings as true except "FALSE"
            return value !== '' && value.toUpperCase() !== 'FALSE';
        } else {
            return value != null;
        }
    }

    private isErrorValue(value: any): boolean {
        // FormulaJS reports errors as Error object
        if (value instanceof Error) return true;
        if (typeof value !== 'string') return false;

        const errorValues = [
            "#DIV/0!", "#N/A", "#NAME?", "#NULL!",
            "#NUM!", "#REF!", "#VALUE!", "#SPILL!", "#ERROR!"
        ];

        return errorValues.includes(value);
    }

    private executeBuiltInFunction(name: string, args: any[]): any {
        // Implement common Excel functions
        let count = 0;

        switch (name) {
            case "SUM":
                return args.reduce((sum, val) => {
                    if (Array.isArray(val)) {
                        // Handle arrays/ranges
                        return sum + this.flattenAndSum(val);
                    } else if (!isNaN(val)) {
                        return sum + Number(val);
                    }
                    return sum;
                }, 0);

            case "AVERAGE":
                let sum = 0;

                args.forEach(val => {
                    if (Array.isArray(val)) {
                        // Handle arrays/ranges
                        const flattenedArray = this.flattenArray(val);
                        sum += flattenedArray.reduce((s, v) => s + (isNaN(v) ? 0 : Number(v)), 0);
                        count += flattenedArray.filter(v => !isNaN(v)).length;
                    } else if (!isNaN(val)) {
                        sum += Number(val);
                        count++;
                    }
                });

                return count > 0 ? sum / count : "#DIV/0!";

            case "MAX":
                let max = -Infinity;

                args.forEach(val => {
                    if (Array.isArray(val)) {
                        // Handle arrays/ranges
                        const flattenedArray = this.flattenArray(val);
                        const arrayMax = Math.max(...flattenedArray.filter(v => !isNaN(v)).map(Number));
                        if (arrayMax > max) max = arrayMax;
                    } else if (!isNaN(val) && Number(val) > max) {
                        max = Number(val);
                    }
                });

                return max === -Infinity ? 0 : max;

            case "MIN":
                let min = Infinity;

                args.forEach(val => {
                    if (Array.isArray(val)) {
                        // Handle arrays/ranges
                        const flattenedArray = this.flattenArray(val);
                        const arrayMin = Math.min(...flattenedArray.filter(v => !isNaN(v)).map(Number));
                        if (arrayMin < min) min = arrayMin;
                    } else if (!isNaN(val) && Number(val) < min) {
                        min = Number(val);
                    }
                });

                return min === Infinity ? 0 : min;

            case "COUNT":

                args.forEach(val => {
                    if (Array.isArray(val)) {
                        // Handle arrays/ranges
                        const flattenedArray = this.flattenArray(val);
                        count += flattenedArray.filter(v => !isNaN(v)).length;
                    } else if (!isNaN(val)) {
                        count++;
                    }
                });

                return count;

            case "CONCATENATE":
                return args.reduce((result, val) => result + String(val), "");

            case "AND":
                return args.every(val => this.isTruthy(val));

            case "OR":
                return args.some(val => this.isTruthy(val));

            case "CEIL":
                return Math.ceil(Number(args[0]));

            default:
                return "#NAME?"; // Unknown function
        }
    }

    private flattenAndSum(arr: any[]): number {
        if (!Array.isArray(arr)) return isNaN(arr) ? 0 : Number(arr);

        return arr.reduce((sum, val) => {
            if (Array.isArray(val)) {
                return sum + this.flattenAndSum(val);
            }
            return sum + (isNaN(val) ? 0 : Number(val));
        }, 0);
    }

    private flattenArray(arr: any[]): any[] {
        return arr.reduce((flat, val) => {
            if (Array.isArray(val)) {
                return flat.concat(this.flattenArray(val));
            } else {
                return flat.concat(val);
            }
        }, []);
    }

    parseInput(inputText: string) {
        // Strip leading '=' if present
        const cleanInput = inputText.startsWith('=') ? inputText.substring(1) : inputText;

        const lexResult = CalxLexer.tokenize(cleanInput);
        parserInstance.input = lexResult.tokens;

        const cst = parserInstance.expression();

        if (parserInstance.errors.length > 0) {
            console.error('Parser errors:', JSON.stringify(parserInstance.errors, null, 2));
            throw Error('Parsing errors detected');
        }

        return this.visit(cst);
    }

    parseCst(cst: CstNode) {
        return this.visit(cst);
    }

    parse(inputText: string) {
        try {
            const result = this.parseInput(inputText);
            return result;
        } catch (error) {
            console.error("Parsing error for input:", inputText);
            console.error("Error details:", error);
            if (error instanceof Error) {
                console.error("Stack trace:", error.stack);
            }
            return ErrorType.ERROR; // Return a generic error type
        }
    }
}
