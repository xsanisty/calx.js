import { Cell } from "../Cell";
import { Sheet } from "../Sheet";
import { Workbook } from "../Workbook";
/** How a page binding reads and shows cells */
export interface ElementAdapter {
    /** Set up the cell from the attributes and the value of the element */
    read(element: HTMLElement, cell: Cell): void;
    /** Text the element shows for the current value of the cell */
    format(element: HTMLElement, cell: Cell): string;
    /** Next address for a formula without one */
    nextAddress(): string;
    /** Apply other settings of a cell that was added by update() */
    configure?(cell: Cell): void;
}
/**
 * The elements on the page that belong to the cells of a sheet
 */
export declare class SheetElements {
    private root;
    private sheet;
    private adapter;
    private bindings;
    constructor(root: HTMLElement, sheet: Sheet, adapter: ElementAdapter);
    /**
     * Read all elements for the first time
     */
    scan(): void;
    /**
     * Follow changes on the page: remove cells whose elements are gone, add cells for new elements,
     * and read elements that were changed. Other cells are not touched.
     * Dependencies have to be rebuilt afterwards, see rebuildDependencies()
     */
    update(): void;
    /**
     * Remove the cells of all elements
     */
    clear(): void;
    private findElements;
    /**
     * Give formulas without a cell address an address that is not used yet
     */
    private assignAddresses;
    private bind;
    /**
     * Forget elements that are gone or show another cell now, with cells and names nobody else uses
     */
    private release;
    /** Bindings of the sheet, also those of other elements */
    private getBindings;
    private add;
    private readChanges;
    /**
     * Check if the element shows the value of the cell. Reading it again could lose digits hidden by the format
     */
    private shows;
    private withoutCalculation;
}
/**
 * Follow the references of all formulas again, after cells were added or removed
 */
export declare function rebuildDependencies(workbook: Workbook, calculate: boolean): void;
