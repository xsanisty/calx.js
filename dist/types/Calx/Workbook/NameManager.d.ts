import { Workbook } from "../Workbook";
/**
 * Named range definition
 */
export interface NamedRange {
    name: string;
    reference: string;
    sheetName?: string;
    comment?: string;
}
/**
 * Manage named cell or cell range
 */
export declare class NameManager {
    private _workbook;
    /**
     * Definitions by name. A name has at most one definition for the whole workbook,
     * and one for each sheet.
     */
    private _nameRegistry;
    setContext(workbook: Workbook): void;
    /**
     * Define named cell or cell range.
     *
     * @param name the alias name (e.g., "SalesData", "TaxRate")
     * @param reference the cell or cell range to be aliased (e.g., "A1", "A1:B10", "Sheet1!A1:B10")
     * @param sheetName optional sheet this name belongs to. A reference without a sheet points to
     *                  this sheet, and formulas in this sheet use this definition first
     * @param comment optional comment describing the named range
     * @returns true if defined successfully, false if name is invalid
     */
    define(name: string, reference: string, sheetName?: string, comment?: string): boolean;
    /**
     * Check if a name is valid for a named range
     * - Must start with letter or underscore
     * - Can contain letters, numbers, underscores, dots
     * - Cannot be a cell reference (A1, B2, etc.)
     * - Cannot be a reserved keyword
     */
    private isValidName;
    /**
     * Get the reference string for a named range
     *
     * @param name the alias name
     * @param sheetName sheet where the name is used, the active sheet by default
     * @returns the reference string or undefined if not found
     */
    getReference(name: string, sheetName?: string): string | undefined;
    /**
     * Resolve a named range to its value(s)
     *
     * @param name the alias name
     * @param sheetName sheet where the name is used, the active sheet by default
     * @returns target cell value or array of values
     */
    resolve(name: string, sheetName?: string): any;
    /**
     * Check if a named range exists
     *
     * @param name the alias name
     * @returns true if the named range exists
     */
    has(name: string): boolean;
    /**
     * Get all named ranges. A name used by several sheets is listed once for each definition
     *
     * @returns array of all named range definitions
     */
    getAll(): NamedRange[];
    /**
     * Get a named range definition: the one of the given sheet, else the one for the whole
     * workbook, else the last one defined by another sheet
     *
     * @param name the alias name
     * @param sheetName sheet where the name is used, the active sheet by default
     * @returns the named range definition or undefined
     */
    get(name: string, sheetName?: string | undefined): NamedRange | undefined;
    private getDefinitions;
    /**
     * Remove the alias, with all of its definitions
     *
     * @param name the alias name
     * @param sheetName only remove the definition of this sheet
     * @returns true if removed, false if not found
     */
    remove(name: string, sheetName?: string): boolean;
    /**
     * Clear all named ranges
     */
    clear(): void;
}
