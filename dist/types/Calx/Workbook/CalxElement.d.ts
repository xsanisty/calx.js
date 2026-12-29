import { Workbook } from "../Workbook";
import { Data } from "./Data";
import { FormatterInterface } from "../Cell/Formatter";
type StyleFormatterFunction = (value: any, element: HTMLElement) => Record<string, string> | void;
/**
 * CalxElement - Vanilla JavaScript Workbook-to-DOM Binding
 *
 * Similar to the jQuery plugin but without jQuery dependency.
 *
 * Performance Optimization:
 * - Initial mount: Updates all cells after first calculation
 * - After mount: Only cells with VALUE_CHANGED events are updated automatically
 * - recalculate(): Only updates cells that were dirty before calculation
 * - updateAll(): Forces update of all cells (useful for manual value changes)
 *
 * This approach minimizes unnecessary DOM updates, only rendering cells that actually changed.
 */
export declare class CalxElement {
    private static formatterRegistry;
    private static styleFormatterRegistry;
    private _workbook;
    private _mountedElement?;
    private _isMounted;
    private _config?;
    private _calxCounter;
    private _eventListeners;
    private _sheetElementMap;
    private _sheetElements;
    /**
     * Get the workbook instance
     */
    get workbook(): Workbook;
    /**
     * Get the mounted element
     */
    get element(): HTMLElement | undefined;
    /**
     * Check if the workbook is mounted
     */
    get isMounted(): boolean;
    constructor(element: HTMLElement | string, workbook: Workbook, config?: Data);
    /**
     * Register a custom formatter
     */
    static registerFormatter(name: string, formatter: FormatterInterface): void;
    /**
     * Register a custom style formatter
     */
    static registerStyleFormatter(name: string, formatter: StyleFormatterFunction): void;
    /**
     * Get a formatter by name
     */
    static getFormatter(name: string): FormatterInterface | undefined;
    /**
     * Mounts the workbook into specified element.
     * - it will traverse the element, looking for any element with 'data-sheet' attribute,
     *   and attach event listeners to handle cell editing and updates.
     * - it will look for elements with 'data-formula', 'data-cell' attribute to display computed values.
     * - it will setup the necessary bindings to ensure that changes in the workbook
     * - are reflected in the DOM and vice versa.
     * - it then merges any provided configuration data and data gathered from the DOM into the workbook.
     *
     * @param {String|HTMLElement} element   The element or its ID where the workbook should be mounted.
     *
     * @returns true if mounted successfully, false otherwise.
     */
    mount(element: string | HTMLElement): boolean;
    /**
     * Unmount the workbook and clean up event listeners
     */
    unmount(): void;
    /**
     * Follow changes on the page, for example after rows were added to or removed from a form.
     *
     * Cells are added for new elements, and removed with their elements. The workbook and the
     * other cells are kept, and all references are followed again.
     */
    update(): void;
    /**
     * Recalculate and update only dirty cells
     */
    recalculate(): void;
    /**
     * Force update all cells regardless of dirty state
     */
    updateAll(): void;
    /**
     * Find all elements with data-sheet attribute
     */
    private findSheetElements;
    /**
     * Mount the sheets that are not mounted yet
     */
    private mountSheets;
    /**
     * Mount a single sheet
     */
    private mountSheet;
    /**
     * Set up a cell from the attributes and the value of its element
     */
    private readElement;
    /**
     * Setup event listeners for a sheet
     */
    private setupEventListeners;
    /**
     * Setup listener for value changes from the sheet
     */
    private setupValueChangeListener;
    /**
     * Collect all currently dirty cells across all sheets
     */
    private collectDirtyCells;
    /**
     * Update specific cells in the DOM
     */
    private updateSpecificCells;
    /**
     * Update only cells that are marked as dirty
     */
    private updateDirtyCells;
    /**
     * Update all cell elements with their current values
     */
    private updateAllCells;
    /**
     * Update a single cell element with its current value
     */
    private updateCellElement;
    /**
     * Get the text to show for a value in the given element
     */
    private formatValue;
    /**
     * Apply conditional styling to a cell element
     */
    private applyStyleFormatter;
}
export {};
