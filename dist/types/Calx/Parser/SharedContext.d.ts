import { Sheet } from "../Sheet";
import { Workbook } from "../Workbook";
export type SharedContextInterface = {
    /**
     * The workbook as main context of the parser
     */
    workbook?: Workbook;
    /**
     * Collection of sheets in the workbook
     */
    sheets: Record<string, Sheet>;
    /**
     * Current active sheet which the parser will refer to when parsing formula
     */
    activeSheet?: Sheet;
    /**
     * Utility that can be used inside the parser
     */
    utility: object;
    /**
     * Default comparator for comparing cell and value
     */
    comparator?: {
        equal: (a: any, b: any) => boolean;
        notEqual: (a: any, b: any) => boolean;
        lessThan: (a: any, b: any) => boolean;
        greaterThan: (a: any, b: any) => boolean;
        lessEqualThan: (a: any, b: any) => boolean;
        greaterEqualThan: (a: any, b: any) => boolean;
    };
    /**
     * Methods for getting values from the workbook
     */
    getFunction?: (name: string) => Function | undefined;
    getVariable?: (name: string, sheetName?: string) => any;
    getCellValue?: (ref: string, sheetName?: string) => any;
    getCellRange?: (range: string, sheetName?: string) => any[];
    getRowRange?: (range: string, sheetName?: string) => any[];
    getColumnRange?: (range: string, sheetName?: string) => any[];
    getNamedRange?: (name: string) => any;
    getSpillRange?: (cellAddress: string, sheetName?: string) => string | undefined;
};
export declare class SharedContext implements SharedContextInterface {
    workbook?: Workbook;
    sheets: Record<string, Sheet>;
    activeSheet?: Sheet;
    utility: object;
    private _formulaJSWrapper?;
    comparator?: {
        equal: (a: any, b: any) => boolean;
        notEqual: (a: any, b: any) => boolean;
        lessThan: (a: any, b: any) => boolean;
        greaterThan: (a: any, b: any) => boolean;
        lessEqualThan: (a: any, b: any) => boolean;
        greaterEqualThan: (a: any, b: any) => boolean;
    };
    constructor(init?: Partial<SharedContextInterface>);
    setActiveSheet(sheet: Sheet): void;
    setWorkbook(workbook: Workbook): void;
    addSheet(sheet: Sheet): void;
    callFunction(name: string, args: any[]): any;
    getFunction(name: string): Function | undefined;
    /** Check if a function was registered with Calx.setFormula */
    hasCustomFunction(name: string): boolean;
    getVariable(name: string, sheetName?: string): any;
    getCellValue(ref: string, sheetName?: string): any;
    getCellRange(range: string, sheetName?: string): any[];
    getRowRange(range: string, sheetName?: string): any[];
    getColumnRange(range: string, sheetName?: string): any[];
    getNamedRange(name: string, sheetName?: string): any;
    /**
     * Get address of the whole range spilled by an array formula, e.g. "A1:A3" for A1#
     */
    getSpillRange(cellAddress: string, sheetName?: string): string | undefined;
}
