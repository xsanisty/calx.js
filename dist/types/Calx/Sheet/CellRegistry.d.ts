import { Cell } from "../Cell";
import { Sheet } from "../Sheet";
import { EventDispatcher } from "../Utility/EventDispatcher";
import { CellData } from "../Workbook/Data";
export declare class CellRegistry {
    private sheet;
    private event;
    private cells;
    private placeholders;
    constructor(sheet: Sheet, event: EventDispatcher);
    add(cell: Cell): void;
    remove(cell: Cell): void;
    get(address: string): Cell;
    has(address: string): boolean;
    create(address: string, data: CellData): Cell;
    all(): Record<string, Cell>;
    count(): number;
    clear(): void;
    each(callback: (cell: Cell) => void): void;
    filter(callback: (cell: Cell) => boolean): Record<string, Cell>;
}
