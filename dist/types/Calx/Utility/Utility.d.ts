/**
 * translate numeric to alphabet, like 1 => A, 27 => AA
 * @param  {integer} num    numeric value translated to alphabet
 * @return {string}         alphabet representation of the value
 */
export declare function numToStr(num: number): string;
/**
 * translate alphabet to numeric, A => 1, B => 2, Z => 26, AA => 27 etc
 * @param  {string} char    Alphabet [A-Z]
 * @return {integer}        Integer representation of the alphabet
 */
export declare function strToNum(char: string): number;
/**
 * translate cellStart:cellStop to array containing all cell in range
 * e.g A1:B3 => [A1, A2, A3, B1, B2, B3]
 * @return {array} array containing all address in range
 */
export declare function getCellsInRange(range: string): string[];
/**
 * taken from Formula.VALIDBIN of stoic's formula.js (http://www.stoic.com/pages/formula)
 * check if number is in valid binary format
 * @param  {string}  number [the binary number]
 * @return {Boolean}        [true if valid, false if invalid]
 */
export declare function isValidBinary(number: string): boolean;
/**
 * String repeater, taken from underscore string (https://github.com/epeli/underscore.string)
 * @param  {[type]} str [description]
 * @param  {[type]} qty [description]
 * @return {[type]}     [description]
 */
export declare function strRepeat(str: string, qty: number): string;
export declare function repeat(str: string, qty: number, separator: string): string;
export declare function unique(array: Array<any>): any;
export declare function initial(array: Array<any>, n: any, guard: any): any;
export declare function rest(array: Array<any>, n: any, guard: any): any;
/** end of underscore func */
export declare function arrayMerge(args: any): any[];
export declare function toArray(args: any): any;
/**
 * Converting object into plain array
 * @param  {object} obj Object need to be converted
 * @return {array}      Plain array
 */
export declare function objectToArray(obj: any): unknown[];
/**
 * remove empty cell from cell range collection
 * @param  {object} cellRange
 * @return {object} trimmed cellRange
 */
export declare function trimEmptyCell(cellRange: Record<string, any>): Record<string, any>;
/**
 * convert range {A1: val1, A2: val2, B1: val3, B2: val4} into 2 dimensional table array
 * [
 *     [val1, val2],
 *     [val3, val4]
 * ]
 *
 * @param  {object} cellRange [description]
 * @return {array}            [description]
 */
export declare function rangeToTable(cellRange: Array<Array<any>>): Array<Array<any>>;
/**
 * transpose horizontal table to be vertical table, or vice-versa
 * e.g
 *  [
 *      [1,2,3,4],
 *      [1,2,3,4],
 *  ]
 *
 * to be
 *  [
 *      [1,1],
 *      [2,2],
 *      [3,3],
 *      [4,4],
 *  ]
 */
export declare function transposeTable(table: Array<Array<any>>): Array<Array<any>>;
/**
 * Translate all cell references in a formula by applying row and column offsets.
 * Respects absolute references ($ markers) and translates both individual cells and ranges.
 *
 * @param formula The formula to translate (must start with =)
 * @param cellRowOffset The row offset to apply to relative row references
 * @param cellColOffset The column offset to apply to relative column references
 * @returns The translated formula
 *
 * @example
 * translateFormula('=A1', 1, 1) // Returns '=B2'
 * translateFormula('=SUM(A1:B2)', 1, 1) // Returns '=SUM(B2:C3)'
 * translateFormula('=$A$1', 1, 1) // Returns '=$A$1' (absolute reference unchanged)
 * translateFormula('=A$1', 1, 1) // Returns '=B$1' (absolute row unchanged)
 */
export declare function translateFormula(formula: string, cellRowOffset: number, cellColOffset: number): string;
/**
 * Update references to a moved range in a formula
 * When a range is moved from oldRange to newRange, all formulas that reference
 * cells in oldRange need to be updated to reference newRange instead
 *
 * @param formula The formula to update
 * @param oldStartCol The starting column of the old range (e.g., 'A')
 * @param oldStartRow The starting row of the old range (e.g., 1)
 * @param oldEndCol The ending column of the old range (e.g., 'B')
 * @param oldEndRow The ending row of the old range (e.g., 2)
 * @param newStartCol The starting column of the new range
 * @param newStartRow The starting row of the new range
 * @param newEndCol The ending column of the new range
 * @param newEndRow The ending row of the new range
 * @returns The updated formula
 *
 * @example
 * updateMovedReferences('=SUM(A1:B2)', 'A', 1, 'B', 2, 'C', 3, 'D', 4)
 * // Returns '=SUM(C3:D4)'
 *
 * updateMovedReferences('=A1+B1', 'A', 1, 'B', 2, 'C', 3, 'D', 4)
 * // Returns '=C3+D3'
 */
export declare function updateMovedReferences(formula: string, oldStartCol: string, oldStartRow: number, oldEndCol: string, oldEndRow: number, newStartCol: string, newStartRow: number, newEndCol: string, newEndRow: number): string;
