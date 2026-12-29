/**
 * jQuery Calx Plugin - Backward Compatibility Wrapper
 * Wraps the modern Calx.js implementation with jQuery plugin API
 */
import { DataType } from './Calx/Cell/DataType';
import { FormatterInterface } from './Calx/Cell/Formatter';
export interface JQueryCalxOptions {
    data?: Record<string, SheetData | CellConfig>;
    autoCalculate?: boolean;
    variables?: Record<string, string>;
    functions?: Record<string, Function>;
    formatters?: Record<string, FormatterInterface>;
    styleFormatters?: Record<string, StyleFormatterFunction>;
}
interface SheetData {
    [cellAddress: string]: CellConfig;
}
interface CellConfig {
    value?: any;
    formula?: string;
    format?: string;
    type?: DataType | `${DataType}`;
    styleFormatter?: StyleFormatterFunction;
}
type StyleFormatterFunction = (value: any, $element: any) => Record<string, string> | void;
export interface JQueryCalxStatic {
    registerFormatter(name: string, formatter: FormatterInterface): void;
    registerFunction(name: string, func: Function): void;
    registerStyleFormatter(name: string, formatter: StyleFormatterFunction): void;
    getFormatter(name: string): FormatterInterface | undefined;
}
declare global {
    interface JQuery<TElement = HTMLElement> {
        /** Set up the elements */
        calx(options?: JQueryCalxOptions): this;
        /** Call a method, for example calx('getCellValue', 'A1') */
        calx(method: string, ...args: any[]): any;
    }
    interface JQueryStatic {
        calx: JQueryCalxStatic;
    }
}
export {};
