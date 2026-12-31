import { Sheet } from "./Sheet";
import { Cell } from "./Cell";
import type { FormulaInterpreter } from "./Parser/FormulaParser";
import { EventDispatcher } from "./Utility/EventDispatcher";
import { NameManager } from "./Workbook/NameManager";
import { Data } from "./Workbook/Data";
import { DependencyBuilder } from "./Workbook/DependencyBuilder";
import type { CalxElement } from "./Workbook/CalxElement";
import { CircularReferences } from "./Workbook/CircularReferences";
export declare class Workbook {
    private _sheets;
    private _functions;
    private _parser;
    private _dispatcher;
    private _nameManager;
    private _autoCalculate;
    private _element?;
    /** Cells with whole column/row references, on any sheet */
    readonly dynamicCells: Set<Cell>;
    private _dependencyBuilder;
    private _built;
    /** A change after build() that needs the dependencies to be built again */
    private _needsBuild;
    /** Cells that depend on each other, on any sheet */
    readonly circularReferences: CircularReferences;
    get parser(): FormulaInterpreter;
    get dispatcher(): EventDispatcher;
    /**
     * Get the name manager for managing named ranges
     */
    get nameManager(): NameManager;
    /**
     * Get the dependency builder for this workbook
     */
    get dependencyBuilder(): DependencyBuilder;
    /**
     * Get autoCalculate option
     */
    get autoCalculate(): boolean;
    /**
     * Set autoCalculate option
     * When true, changes to cell values automatically trigger recalculation of all sheets
     * When false, manual calculation is required
     * This also updates all sheets' autoCalculate settings
     */
    set autoCalculate(value: boolean);
    private constructor();
    /**
     * Create workbook object from given config
     */
    static createFromData(data: Data): Workbook;
    /**
     * Create workbook object from given element, and parse related data-tag
     * Creates a new workbook and mounts it to the specified DOM element
     *
     * @param element - DOM element ID string or HTMLElement to mount
     * @param data - Optional initial data configuration
     * @returns Workbook instance with element mounted
     */
    static createFromElement(element: string | HTMLElement, data?: Data): Workbook;
    /**
     * Get the CalxElement instance if the workbook has been mounted to a DOM element
     */
    getElement(): CalxElement | undefined;
    /**
     * Mount the workbook to a DOM element
     * Creates a CalxElement instance to bind the workbook to DOM elements
     *
     * @param element - DOM element ID string or HTMLElement to mount
     */
    mount(element: string | HTMLElement): void;
    /**
     * Follow changes on the page, for example after rows were added to or removed from a form.
     *
     * Cells are added for new elements, and removed with their elements. The other cells are kept.
     */
    update(): void;
    setActiveSheet(sheet: Sheet): void;
    getActiveSheet(): Sheet;
    isValidCellAddress(address: string): RegExpMatchArray;
    /**
     * Calculate the whole workbook
     */
    calculate(): void;
    /**
     * Build again before the next calculate(), used when a change can affect what other
     * formulas refer to
     */
    requestBuild(): void;
    /**
     * Build and calculate all formulas again with the next calculate(), after a name or sheet
     * was added or removed. Formulas may have an error because it was missing
     */
    requestCalculation(): void;
    /**
     * Build the workbook, create dependency tree, and other necessary things
     */
    build(): void;
    /**
     * Check for circular references in the workbook
     * Must be called after build() to ensure dependency trees are constructed
     * Marks circular cells for tracking instead of throwing errors
     */
    checkCircularReference(): void;
    /**
     * Check if a cell is part of a circular reference (cross-sheet or within-sheet)
     * @param cell The cell to check (Cell object)
     * @param sheetName The sheet name containing the cell
     * @returns true if the cell is in a circular reference chain
     */
    isInCircularReference(cell: Cell, sheetName: string): boolean;
    /**
     * Hydrate object using data from the workbook recusively
     *
     * {
     *   someKey : '#sheet1!A1',
     *   anotherKey : '#sheet2!B2',
     *   nested : {
     *    key : '#sheet3!C3'
     *   }
     * }
     *
     * @param obj
     */
    hydrateObj(obj: any): void;
    /**
     * Create new sheet object and register it to workbook sheet registry and parser shared context.
     */
    createSheet(name: string, element?: any): Sheet;
    /**
     * Get sheets collection from the workbook
     */
    getSheets(): Record<string, Sheet>;
    /**
     * Get particular sheet in the workbook sheet registry
     */
    getSheet(name: string): Sheet;
    /**
     * Load configuration to workbook
     */
    loadData(data: Data): void;
    /**
     * Export workbook to JSON Data format
     * Returns a Data object that can be used with createWorkbookFromData()
     */
    exportJSON(): Data;
}
