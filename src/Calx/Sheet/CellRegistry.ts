import type { DataType } from "../Cell/DataType";
import { Cell } from "../Cell";
import { Sheet } from "../Sheet";
import { EventDispatcher } from "../Utility/EventDispatcher";
import { CellData } from "../Workbook/Data";
import { SheetEvent } from "./SheetEvent";

export class CellRegistry {
    private cells : Record<string, Cell> = {};
    private placeholders = new WeakSet<Cell>();          // Cells made by get(), such as those a formula refers to

    constructor(
        private sheet : Sheet,
        private event : EventDispatcher
    ) {

    }

    public add (cell : Cell) {
        this.cells[cell.address] = cell;

        this.event.dispatch(SheetEvent.CELL_ADDED, {cell : cell});
    }

    public remove (cell : Cell) {
        delete this.cells[cell.address];
        cell.dispose();

        this.event.dispatch(SheetEvent.CELL_REMOVED, {cell : cell});
    }

    public get (address : string) : Cell {
        if (this.cells.hasOwnProperty(address)) {
            return this.cells[address];
        } else {
            // create new cell on-the-fly if it doesn't exist
            const cell = new Cell(address, this.sheet);
            this.cells[address] = cell;
            this.placeholders.add(cell);
            this.event.dispatch(SheetEvent.CELL_CREATED, {cell : cell});
            return cell;
        }
    }

    public has (address : string) : boolean {
        return this.cells.hasOwnProperty(address);
    }

    public create (address : string, data : CellData) : Cell {
        const existing = this.has(address) ? this.cells[address] : undefined;

        // A cell filled by an array formula, or only known from a formula, can be taken over
        const isPlaceholder = existing && this.placeholders.has(existing) && !existing.formula && existing.isEmpty();
        if (existing && !existing.isSpillResult() && !isPlaceholder) {
            throw new Error(`Cell ${address} already exists`);
        }

        if (existing) {
            this.placeholders.delete(existing);
        }

        const type = data.type as DataType | undefined;
        const cell = existing ?? new Cell(address, this.sheet, type);

        if (existing && type) {
            existing.type = type;
        }

        // Add cell to registry FIRST, before setting any properties
        // This prevents issues where setting a value triggers auto-calculation
        // which might reference this cell before it's fully initialized
        this.cells[cell.address] = cell;

        // Set cell properties from data
        if (data.formula) {
            cell.formula = data.formula;
        } else if (data.value !== undefined) {
            cell.value = data.value;
        }

        if (data.format) {
            cell.setFormat(data.format);
        }

        if (data.formatter) {
            cell.setFormatter(data.formatter);
        }

        this.event.dispatch(SheetEvent.CELL_CREATED, {cell : cell});

        return cell;
    }

    public all () : Record<string, Cell> {
        return this.cells;
    }

    public count () : number {
        return Object.keys(this.cells).length;
    }

    public clear () {
        const removed = Object.values(this.cells);
        this.cells = {};
        removed.forEach(cell => cell.dispose());
    }

    public each (callback : (cell : Cell) => void) {
        for (const address in this.cells) {
            callback(this.cells[address]);
        }
    }

    public filter (callback : (cell : Cell) => boolean) : Record<string, Cell> {
        const filtered : Record<string, Cell> = {};

        for (const address in this.cells) {
            if (callback(this.cells[address])) {
                filtered[address] = this.cells[address];
            }
        }

        return filtered;
    }
}