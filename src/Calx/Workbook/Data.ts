import { DataType } from "../Cell/DataType";

export type Data = {
    /** Names for cells and ranges, for example { TaxRate: 'Config!A1' } */
    variables?: Record<string, NameData | NameData[]>;
    sheets: Record<string, {
        element?: any; // Changed from HTMLElement to any for test compatibility
        cells: Record<string, CellData>; // Simplified to direct mapping
        variables?: Record<string, any>; // Values set with sheet.setVariable()
    }>;
};

/**
 * Definition of a name: its reference, or an object if it belongs to a sheet or has a comment.
 * There is a list of them if several sheets define the same name.
 */
export type NameData = string | { reference: string; sheetName?: string; comment?: string };

// Define the Cell type
export type CellData = {
    formula?: string;
    value?: any;
    format?: string;
    type?: DataType | `${DataType}`; // DataType.TEXT or 'text'
    formatter?: Function;
};