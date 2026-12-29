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

interface Binding {
    address: string;
    formula: string | null;
    name: string | null;
}

/** All bindings of a sheet, several elements can show the same one */
const bindingsOfSheet = new WeakMap<Sheet, Set<SheetElements>>();

/**
 * The elements on the page that belong to the cells of a sheet
 */
export class SheetElements {
    private bindings: Map<HTMLElement, Binding> = new Map();

    constructor(
        private root: HTMLElement,
        private sheet: Sheet,
        private adapter: ElementAdapter
    ) {
        const siblings = bindingsOfSheet.get(sheet) || new Set();
        bindingsOfSheet.set(sheet, siblings.add(this));
    }

    /**
     * Read all elements for the first time
     */
    public scan(): void {
        this.assignAddresses(false);

        this.findElements().forEach(element => {
            this.bind(element);
            this.adapter.read(element, this.sheet.getCell(this.bindings.get(element)!.address));
        });
    }

    /**
     * Follow changes on the page: remove cells whose elements are gone, add cells for new elements,
     * and read elements that were changed. Other cells are not touched.
     * Dependencies have to be rebuilt afterwards, see rebuildDependencies()
     */
    public update(): void {
        this.withoutCalculation(() => {
            this.assignAddresses(true);

            const elements = this.findElements();
            this.release(elements);

            elements.forEach(element => {
                const previous = this.bindings.get(element);

                if (previous) {
                    this.readChanges(element, previous);
                } else {
                    this.add(element);
                }
            });
        });
    }

    /**
     * Remove the cells of all elements
     */
    public clear(): void {
        this.withoutCalculation(() => this.release([]));
        bindingsOfSheet.get(this.sheet)?.delete(this);
    }

    private findElements(): HTMLElement[] {
        return Array.from(this.root.querySelectorAll<HTMLElement>('[data-cell]'))
            .filter(element => element.getAttribute('data-cell'));
    }

    /**
     * Give formulas without a cell address an address that is not used yet
     */
    private assignAddresses(checkSheet: boolean): void {
        this.root.querySelectorAll('[data-formula]:not([data-cell])').forEach(element => {
            let address: string;

            do {
                address = this.adapter.nextAddress();
            } while (
                this.root.querySelector(`[data-cell="${address}"]`) ||
                (checkSheet && this.sheet.getCellIfExists(address))
            );

            element.setAttribute('data-cell', address);
        });
    }

    private bind(element: HTMLElement): void {
        const binding = {
            address: element.getAttribute('data-cell')!,
            formula: element.getAttribute('data-formula'),
            name: element.getAttribute('data-var')
        };

        this.bindings.set(element, binding);

        if (binding.name) {
            this.sheet.workbook.nameManager.define(binding.name, binding.address, this.sheet.name);
        }
    }

    /**
     * Forget elements that are gone or show another cell now, with cells and names nobody else uses
     */
    private release(elements: HTMLElement[]): void {
        const current = new Set(elements);
        const released: Binding[] = [];

        this.bindings.forEach((binding, element) => {
            if (!current.has(element) || element.getAttribute('data-cell') !== binding.address) {
                this.bindings.delete(element);
                released.push(binding);
            }
        });

        const used = this.getBindings();
        const addresses = new Set(used.map(binding => binding.address));
        const names = new Set(used.map(binding => binding.name));

        released.forEach(({ address, name }) => {
            if (!addresses.has(address)) {
                this.sheet.removeCell(address);
            }
            if (name && !names.has(name)) {
                this.sheet.workbook.nameManager.remove(name, this.sheet.name);
            }
        });
    }

    /** Bindings of the sheet, also those of other elements */
    private getBindings(): Binding[] {
        const all: Binding[] = [];
        bindingsOfSheet.get(this.sheet)!.forEach(elements => elements.bindings.forEach(binding => all.push(binding)));
        return all;
    }

    private add(element: HTMLElement): void {
        const address = element.getAttribute('data-cell')!;
        const isShown = this.getBindings().some(binding => binding.address === address);
        const isNew = !this.sheet.getCellIfExists(address);

        this.bind(element);

        // Another element for a cell only shows it, and a blank one does not erase what is there
        if (!element.hasAttribute('data-formula') && (isShown || (!isNew && !getText(element)))) return;

        const cell = this.sheet.getCell(address);
        this.adapter.read(element, cell);
        this.adapter.configure?.(cell);
    }

    private readChanges(element: HTMLElement, previous: Binding): void {
        const cell = this.sheet.getCell(previous.address);
        const formula = element.getAttribute('data-formula');

        if (previous.name !== element.getAttribute('data-var') && previous.name) {
            this.sheet.workbook.nameManager.remove(previous.name, this.sheet.name);
        }
        this.bind(element);

        if (formula !== previous.formula) {
            // The attribute was removed, continue with the value
            if (!formula) cell.value = '';
            this.adapter.read(element, cell);
        } else if (!formula && !cell.formula && !this.shows(element, cell)) {
            this.adapter.read(element, cell);
        }
    }

    /**
     * Check if the element shows the value of the cell. Reading it again could lose digits hidden by the format
     */
    private shows(element: HTMLElement, cell: Cell): boolean {
        const text = getText(element);
        const expected = [this.adapter.format(element, cell), String(cell.value ?? '')];

        if (expected.includes(text)) return true;

        // Browsers change some values, <input type="number"> is blank for "$5.00"
        return expected.some(value => {
            const copy = element.cloneNode(true) as HTMLElement;
            if (isField(copy)) {
                copy.value = value;
            } else {
                copy.textContent = value;
            }
            return getText(copy) === text;
        });
    }

    private withoutCalculation(change: () => void): void {
        const autoCalculate = this.sheet.autoCalculate;
        this.sheet.autoCalculate = false;

        try {
            change();
        } finally {
            this.sheet.autoCalculate = autoCalculate;
        }
    }
}

/**
 * Follow the references of all formulas again, after cells were added or removed
 */
export function rebuildDependencies(workbook: Workbook, calculate: boolean): void {
    workbook.build();

    const sheets = workbook.getSheets();
    for (const sheetName in sheets) {
        for (const address in sheets[sheetName].cells) {
            const cell = sheets[sheetName].cells[address];
            if (cell.formula) cell.markAsDirty();
        }
    }

    if (calculate) workbook.calculate();
}

function isField(element: HTMLElement): element is HTMLInputElement {
    return ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName);
}

function getText(element: HTMLElement): string {
    return isField(element) ? element.value : (element.textContent || '').trim();
}
