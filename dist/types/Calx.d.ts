import type { FormulaInterpreter, FormulaParser } from "./Calx/Parser/FormulaParser";
import { Workbook } from "./Calx/Workbook";
import { Data } from "./Calx/Workbook/Data";
import { DateUtil } from "./Calx/Utility/DateUtil";
import { DataType } from "./Calx/Cell/DataType";
import { CalxElement } from "./Calx/Workbook/CalxElement";
export { DateUtil };
export { DataType };
export type { Data, CellData, NameData } from "./Calx/Workbook/Data";
export type { Sheet } from "./Calx/Sheet";
export type { Cell } from "./Calx/Cell";
export type { Range } from "./Calx/Range";
export type { CircularReferenceConfig, CircularReferenceProgress } from "./Calx/Workbook/CircularReferenceConfig";
export type { FormatterInterface } from "./Calx/Cell/Formatter";
export { CalxElement, Workbook };
export declare class Calx {
    static formulae: Record<string, Function>;
    static DataType: typeof DataType;
    static setFormula(name: string, formula: Function): void;
    static setFormulae(formulae: Record<string, Function>): void;
    static createWorkbook(): Workbook;
    static createWorkbookFromData(data: Data): Workbook;
    static createWorkbookFromElement(element: string | HTMLElement, data?: Data): Workbook;
    static createParser(): FormulaParser;
    static createInterpreter(): FormulaInterpreter;
    static exportJSON(workbook: Workbook): Data;
}
