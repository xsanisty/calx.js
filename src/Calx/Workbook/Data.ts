import { DataType } from "../Cell/DataType";

export type Data = {
    /** Names for cells and ranges, for example { TaxRate: 'Config!A1' } */
    variables?: Record<string, string | { reference: string; sheetName?: string; comment?: string }>;
    sheets: Record<string, {
        element?: any; // Changed from HTMLElement to any for test compatibility
        cells: Record<string, CellData>; // Simplified to direct mapping
        variables?: Record<string, any>; // Values set with sheet.setVariable()
    }>;
};

// Define the Cell type
export type CellData = {
    formula?: string;
    value?: any;
    format?: string;
    type?: DataType;
    formatter?: Function;
};