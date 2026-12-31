import { Sheet } from "./Sheet";
import { Cell } from "./Cell";
import { CalxInterpreter } from "./Parser/Chevrotain/Interpreter";
import type { FormulaInterpreter } from "./Parser/FormulaParser";
import { CalxParser } from "./Parser/Chevrotain/Parser";
import { SharedContext } from "./Parser/SharedContext";
import * as Utility from './Utility/Utility';
import { EventDispatcher } from "./Utility/EventDispatcher";
import { NameManager } from "./Workbook/NameManager";
import { CellData, Data, NameData } from "./Workbook/Data";
import { Comparator } from "./Utility/Comparator";
import { DependencyBuilder } from "./Workbook/DependencyBuilder";
import type { CalxElement } from "./Workbook/CalxElement";
import { CircularReferences } from "./Workbook/CircularReferences";
import { recalculateSheets } from "./Workbook/Recalculation";

/**
 * Create parser instance with shared context
 */
function createParser(context: SharedContext): FormulaInterpreter {
    const interpreter = new CalxInterpreter();
    interpreter.setContext(context);
    return interpreter;
}

export class Workbook {
    private _sheets : Record<string, Sheet>;
    private _functions!: Record<string, Function>;
    private _parser : FormulaInterpreter;
    private _dispatcher : EventDispatcher;
    private _nameManager : NameManager
    private _autoCalculate : boolean = true;
    private _element?: CalxElement;

    /** Cells with whole column/row references, on any sheet */
    public readonly dynamicCells : Set<Cell> = new Set();

    private _dependencyBuilder: DependencyBuilder;
    private _built: boolean = false;

    /** A change after build() that needs the dependencies to be built again */
    private _needsBuild: boolean = false;

    /** Cells that depend on each other, on any sheet */
    public readonly circularReferences: CircularReferences = new CircularReferences();

    private constructor(
        parser      : FormulaInterpreter,
        nameManager : NameManager,
        dispatcher  : EventDispatcher,
    ) {
        this._sheets        = {};
        this._parser        = parser;
        this._dispatcher    = dispatcher;
        this._nameManager   = nameManager;
        this._dependencyBuilder = new DependencyBuilder();
        this._dependencyBuilder.setWorkbook(this);

        this._nameManager.setContext(this);
    }

    public get parser() {
        return this._parser;
    }

    public get dispatcher() {
        return this._dispatcher;
    }

    /**
     * Get the name manager for managing named ranges
     */
    public get nameManager(): NameManager {
        return this._nameManager;
    }

    /**
     * Get the dependency builder for this workbook
     */
    public get dependencyBuilder(): DependencyBuilder {
        return this._dependencyBuilder;
    }

    /**
     * Get the CalxElement instance if the workbook has been mounted to a DOM element
     */
    public getElement(): CalxElement | undefined {
        return this._element;
    }

    /**
     * Mount the workbook to a DOM element
     * Creates a CalxElement instance to bind the workbook to DOM elements
     *
     * @param element - DOM element ID string or HTMLElement to mount
     */
    public mount(element: string | HTMLElement): void {
        // Import CalxElement dynamically to avoid circular dependency
        const { CalxElement } = require("./Workbook/CalxElement");

        // Create CalxElement with this workbook instance
        this._element = new CalxElement(element, this);
    }

    /**
     * Follow changes on the page, for example after rows were added to or removed from a form.
     *
     * Cells are added for new elements, and removed with their elements. The other cells are kept.
     */
    public update(): void {
        if (!this._element) {
            throw new Error(
                "The workbook has no element to update from. Use Calx.createWorkbookFromElement() or " +
                "workbook.mount(), or call $(element).calx('update') when using the jQuery plugin"
            );
        }

        this._element.update();
    }

    /**
     * Get autoCalculate option
     */
    public get autoCalculate(): boolean {
        return this._autoCalculate;
    }

    /**
     * Set autoCalculate option
     * When true, changes to cell values automatically trigger recalculation of all sheets
     * When false, manual calculation is required
     * This also updates all sheets' autoCalculate settings
     */
    public set autoCalculate(value: boolean) {
        this._autoCalculate = value;
        // Propagate to all sheets
        for (const sheetName in this._sheets) {
            this._sheets[sheetName].autoCalculate = value;
        }
    }

    public setActiveSheet(sheet : Sheet) {
        if (this._parser) {
            const context = this._parser.getContext();
            if (context) {
                context.activeSheet = sheet;
                context.setActiveSheet(sheet);
            }
        }
    }

    public getActiveSheet() {
        return this._parser.getContext()?.activeSheet;
    }

    public isValidCellAddress(address : string) {
        return address.match(/^[A-Z]+\d+$/);
    }

    /**
     * Calculate the whole workbook
     */
    public calculate() {
        if (!this._built || this._needsBuild) {
            this.build();
        }

        // Calculate all sheets together, formulas may refer back and forth between them
        recalculateSheets(Object.values(this._sheets));
    }

    /**
     * Build again before the next calculate(), used when a change can affect what other
     * formulas refer to
     */
    public requestBuild(): void {
        this._needsBuild = true;
    }

    /**
     * Build and calculate all formulas again with the next calculate(), after a name or sheet
     * was added or removed. Formulas may have an error because it was missing
     */
    public requestCalculation(): void {
        this.requestBuild();

        for (const sheet of Object.values(this._sheets)) {
            Object.values(sheet.cells).forEach(cell => cell.formula && cell.markAsDirty());
        }
    }

    /**
     * Build the workbook, create dependency tree, and other necessary things
     */
    public build() {
        // Mark as built
        this._built = true;
        this._needsBuild = false;

        // Build dependency trees for each sheet
        for (const sheetName in this._sheets) {
            this._sheets[sheetName].buildDependencyTree(false);
        }

        // Check for circular references across all sheets
        this.checkCircularReference();
    }

    /**
     * Check for circular references in the workbook
     * Must be called after build() to ensure dependency trees are constructed
     * Marks circular cells for tracking instead of throwing errors
     */
    public checkCircularReference(): void {
        // Ensure workbook has been built
        if (!this._built) {
            throw new Error('Workbook must be built before checking for circular references. Call build() first.');
        }

        this.circularReferences.check(
            Object.values(this._sheets).flatMap(sheet => Object.values(sheet.cells).filter(cell => cell.formula))
        );
    }

    /**
     * Check if a cell is part of a circular reference (cross-sheet or within-sheet)
     * @param cell The cell to check (Cell object)
     * @param sheetName The sheet name containing the cell
     * @returns true if the cell is in a circular reference chain
     */
    public isInCircularReference(cell: Cell, sheetName: string): boolean {
        return this._sheets[sheetName]?.isInCircularReference(cell) ?? false;
    }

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
    public hydrateObj(obj : any) {
        for (const key in obj) {
            if (typeof obj[key] === 'object') {
                this.hydrateObj(obj[key]);
            } else {
                if (typeof obj[key] === 'string' && obj[key].startsWith('#')) {
                    const [sheetName, address] = obj[key].split('!');

                    if (sheetName in this._sheets) {
                        obj[key] = this._sheets[sheetName].getCell(address).value;
                    }
                }
            }
        }
    }

    /**
     * Create new sheet object and register it to workbook sheet registry and parser shared context.
     */
    public createSheet(name: string, element ?: any) :Sheet
    {
        if (!name) {
            throw new Error('Sheet should have a name');
        }

        if (this._sheets[name]) {
            throw new Error(`Sheet with the name "${name}" is already exists`);
        }

        const sheet = new Sheet(this, name);

        // Inherit workbook's autoCalculate setting
        sheet.autoCalculate = this._autoCalculate;

        if (element) {
            sheet.element = element;
        }

        this._sheets[name] = sheet;
        this.requestCalculation();
        const context = this._parser?.getContext();
        if (context) {
            context.sheets[name] = sheet;
        }

        return sheet;
    }

    /**
     * Get sheets collection from the workbook
     */
    public getSheets() : Record<string, Sheet> {
        return this._sheets;
    }

    /**
     * Get particular sheet in the workbook sheet registry
     */
    public getSheet(name : string) : Sheet {
        if (name in this._sheets) {
            return this._sheets[name];
        }

        throw Error(`Sheet not found with name ${name}`);
    }


    /**
     * Load configuration to workbook
     */
    public loadData(data : Data) {
        // Names first, formulas may use them
        for (const name in data.variables) {
            const variables = data.variables[name];

            for (const variable of Array.isArray(variables) ? variables : [variables]) {
                if (typeof variable === 'string') {
                    this._nameManager.define(name, variable);
                } else {
                    this._nameManager.define(name, variable.reference, variable.sheetName, variable.comment);
                }
            }
        }

        for (const sheetName in data.sheets) {
            const { element, variables, cells } = data.sheets[sheetName];
            const sheet = this.createSheet(sheetName, element);

            // Left to calculate(), when all sheets and cells are there
            const autoCalculate = sheet.autoCalculate;
            sheet.autoCalculate = false;

            for (const name in variables) {
                sheet.setVariable(name, variables[name]);
            }

            for (const address in cells) {
                sheet.createCell(address, cells[address]);
            }

            sheet.autoCalculate = autoCalculate;
        }
    }

    /**
     * Export workbook to JSON Data format
     * Returns a Data object that can be used with createWorkbookFromData()
     */
    public exportJSON(): Data {
        const data: Data = {
            variables: {},
            sheets: {}
        };

        for (const { name, reference, sheetName, comment } of this._nameManager.getAll()) {
            const variable = sheetName || comment ? { reference, sheetName, comment } : reference;
            const others = data.variables![name];

            // Several sheets can define the same name
            data.variables![name] = others ? ([] as NameData[]).concat(others, variable) : variable;
        }

        for (const sheetName in this._sheets) {
            const sheet = this._sheets[sheetName];
            const allCells = sheet.cells;

            data.sheets[sheetName] = {
                element: sheet.element,
                cells: {},
                variables: sheet.getVariables()
            };

            // Export each cell's data
            for (const address in allCells) {
                const cell = allCells[address];
                const cellData: CellData = {};

                // Spilled values are recreated by the array formula
                if (cell.isSpilledByFormula()) continue;

                if (cell.formula) {
                    cellData.formula = cell.formula;
                } else if (cell.value !== undefined) {
                    cellData.value = cell.value;
                }

                if (cell.type) {
                    cellData.type = cell.type;
                }

                const format = cell.getFormat();
                if (format) {
                    cellData.format = format;
                }

                // Only include cells that have data
                if (cellData.formula || cellData.value !== undefined || format) {
                    data.sheets[sheetName].cells[address] = cellData;
                }
            }
        }

        return data;
    }

    /**
     * Create workbook object from given config
     */
    public static createFromData(data : Data) {
        const sharedContext = new SharedContext({
            sheets : {},
            utility : Utility,
            comparator : Comparator,
        });

        const parser = createParser(sharedContext);
        const dispatcher = new EventDispatcher();
        const nameManager = new NameManager();

        const workbook = new Workbook(parser, nameManager, dispatcher);

        sharedContext.workbook = workbook;

        /** TODO : read the configuration and configure the workbook */
        workbook.loadData(data);

        return workbook;
    }

    /**
     * Create workbook object from given element, and parse related data-tag
     * Creates a new workbook and mounts it to the specified DOM element
     *
     * @param element - DOM element ID string or HTMLElement to mount
     * @param data - Optional initial data configuration
     * @returns Workbook instance with element mounted
     */
    public static createFromElement(element : string | HTMLElement, data ?: Data) {
        // Create workbook from data if provided, otherwise create empty workbook
        const workbook = data ? Workbook.createFromData(data) : Workbook.createFromData({ sheets: {} });

        // Mount the workbook to the element
        workbook.mount(element);

        return workbook;
    }
}
