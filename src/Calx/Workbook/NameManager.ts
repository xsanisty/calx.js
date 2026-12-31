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
export class NameManager {
    private _workbook : Workbook

    /**
     * Definitions by name. A name has at most one definition for the whole workbook,
     * and one for each sheet.
     */
    private _nameRegistry : Map<string, NamedRange[]> = new Map();

    public setContext(workbook : Workbook) {
        this._workbook = workbook;
    }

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
    public define(name : string, reference : string, sheetName?: string, comment?: string): boolean {
        // Validate name: must start with letter or underscore, can contain letters, numbers, underscores
        // Cannot be a cell reference (e.g., "A1")
        if (!this.isValidName(name)) {
            return false;
        }

        // Replace the definition with the same scope, keep the others
        const others = this.getDefinitions(name).filter(definition => definition.sheetName !== sheetName);
        this._nameRegistry.set(name, [...others, { name, reference, sheetName, comment }]);
        this._workbook?.requestCalculation();
        return true;
    }

    /**
     * Check if a name is valid for a named range
     * - Must start with letter or underscore
     * - Can contain letters, numbers, underscores, dots
     * - Cannot be a cell reference (A1, B2, etc.)
     * - Cannot be a reserved keyword
     */
    private isValidName(name: string): boolean {
        // Must start with letter or underscore
        if (!/^[a-zA-Z_]/.test(name)) {
            return false;
        }

        // Can only contain letters, numbers, underscores, dots
        if (!/^[a-zA-Z_][a-zA-Z0-9_\.]*$/.test(name)) {
            return false;
        }

        // Cannot be a cell reference
        if (/^[A-Z]+[0-9]+$/.test(name)) {
            return false;
        }

        // Reserved keywords
        const reserved = ['TRUE', 'FALSE', 'NULL'];
        if (reserved.includes(name.toUpperCase())) {
            return false;
        }

        return true;
    }

    /**
     * Get the reference string for a named range
     *
     * @param name the alias name
     * @param sheetName sheet where the name is used, the active sheet by default
     * @returns the reference string or undefined if not found
     */
    public getReference(name: string, sheetName?: string): string | undefined {
        return this.get(name, sheetName)?.reference;
    }

    /**
     * Resolve a named range to its value(s)
     *
     * @param name the alias name
     * @param sheetName sheet where the name is used, the active sheet by default
     * @returns target cell value or array of values
     */
    public resolve(name : string, sheetName?: string) {
        const namedRange = this.get(name, sheetName);
        if (!namedRange) {
            return '#NAME?';
        }

        // Find the first sheet to use as context if no active sheet
        let targetSheet = this._workbook.getActiveSheet();
        if (!targetSheet) {
            const sheets = this._workbook.getSheets();
            const sheetNames = Object.keys(sheets);
            if (sheetNames.length > 0) {
                targetSheet = sheets[sheetNames[0]];
            }
        }

        const previousSheet = targetSheet;

        // A name that belongs to a sheet refers to the cells of that sheet
        if (namedRange.sheetName) {
            targetSheet = this._workbook.getSheets()[namedRange.sheetName];

            if (!targetSheet) {
                return '#REF!';
            }
        }

        // Set active sheet temporarily
        if (targetSheet) {
            this._workbook.setActiveSheet(targetSheet);
        }

        // If the reference includes sheet name, parse it as-is
        // Otherwise, prepend with "=" to make it a formula
        const formula = namedRange.reference.startsWith('=')
            ? namedRange.reference
            : `=${namedRange.reference}`;

        try {
            return this._workbook.parser.parse(formula);
        } finally {
            // The formula that uses the name continues in its own sheet
            if (previousSheet) {
                this._workbook.setActiveSheet(previousSheet);
            }
        }
    }

    /**
     * Check if a named range exists
     *
     * @param name the alias name
     * @returns true if the named range exists
     */
    public has(name: string): boolean {
        return this._nameRegistry.has(name);
    }

    /**
     * Get all named ranges. A name used by several sheets is listed once for each definition
     *
     * @returns array of all named range definitions
     */
    public getAll(): NamedRange[] {
        return Array.from(this._nameRegistry.values()).reduce((all, definitions) => all.concat(definitions), []);
    }

    /**
     * Get a named range definition: the one of the given sheet, else the one for the whole
     * workbook, else the last one defined by another sheet
     *
     * @param name the alias name
     * @param sheetName sheet where the name is used, the active sheet by default
     * @returns the named range definition or undefined
     */
    public get(name: string, sheetName: string | undefined = this._workbook?.getActiveSheet()?.name): NamedRange | undefined {
        const definitions = this.getDefinitions(name);

        return definitions.find(definition => !!sheetName && definition.sheetName === sheetName)
            || definitions.find(definition => !definition.sheetName)
            || definitions[definitions.length - 1];
    }

    private getDefinitions(name: string): NamedRange[] {
        return this._nameRegistry.get(name) || [];
    }

    /**
     * Remove the alias, with all of its definitions
     *
     * @param name the alias name
     * @param sheetName only remove the definition of this sheet
     * @returns true if removed, false if not found
     */
    public remove(name : string, sheetName?: string): boolean {
        this._workbook?.requestCalculation();
        const others = sheetName ? this.getDefinitions(name).filter(definition => definition.sheetName !== sheetName) : [];

        if (others.length > 0) {
            const removed = others.length < this.getDefinitions(name).length;
            this._nameRegistry.set(name, others);
            return removed;
        }

        return this._nameRegistry.delete(name);
    }

    /**
     * Clear all named ranges
     */
    public clear(): void {
        this._nameRegistry.clear();
        this._workbook?.requestCalculation();
    }
}