import { DataType } from "../Cell/DataType";
export type Data = {
    /** Names for cells and ranges, for example { TaxRate: 'Config!A1' } */
    variables?: Record<string, NameData | NameData[]>;
    sheets: Record<string, {
        element?: any;
        cells: Record<string, CellData>;
        variables?: Record<string, any>;
    }>;
};
/**
 * Definition of a name: its reference, or an object if it belongs to a sheet or has a comment.
 * There is a list of them if several sheets define the same name.
 */
export type NameData = string | {
    reference: string;
    sheetName?: string;
    comment?: string;
};
export type CellData = {
    formula?: string;
    value?: any;
    format?: string;
    type?: DataType | `${DataType}`;
    formatter?: Function;
};
