import { Component, Input, OnDestroy, ElementRef, AfterViewInit, inject } from '@angular/core';
import { Calx } from '@xsanisty/calxjs';
import { WorkbookService } from './workbook.component';

@Component({
  selector: 'calx-sheet',
  standalone: true,
  template: '<ng-content></ng-content>'
})
export class SheetComponent implements AfterViewInit, OnDestroy {
  @Input() name!: string;

  private sheet: any = null;
  private destroyed = false;
  private inputListener?: (e: Event) => void;

  private workbookService = inject(WorkbookService);
  private elementRef = inject(ElementRef);

  async ngAfterViewInit() {
    // Data from a URL takes a while
    const workbook = await this.workbookService.ready;
    if (this.destroyed) return;

    // Use the loaded sheet if there is one
    this.sheet = workbook.getSheets()[this.name] || workbook.createSheet(this.name);
    this.workbookService.registerSheet(this.name, this.sheet);

    // Let the other sheets be created first, formulas may use them
    await Promise.resolve();
    if (this.destroyed) return;

    this.processElements();
    workbook.build();
    workbook.calculate();

    // Register update callback for cross-sheet updates
    this.workbookService.registerUpdateCallback(this.name, () => {
      this.updateDisplays();
    });

    // Sheets that were there already may use this one
    this.workbookService.updateAllSheets();

    // Set up event listener
    this.inputListener = (e: Event) => this.handleInput(e);
    this.elementRef.nativeElement.addEventListener('input', this.inputListener);
  }

  ngOnDestroy() {
    this.destroyed = true;
    if (this.inputListener) {
      this.elementRef.nativeElement.removeEventListener('input', this.inputListener);
    }
  }

  private processElements() {
    const container = this.elementRef.nativeElement;
    const elements = container.querySelectorAll('[data-cell]');
    const DataType = Calx.DataType as any;

    elements.forEach((element: Element) => {
      const cellAddress = element.getAttribute('data-cell');
      const formula = element.getAttribute('data-formula');
      const type = element.getAttribute('data-type');
      const format = element.getAttribute('data-format');

      if (!cellAddress) return;

      const loaded = this.workbookService.getLoadedCell(this.name, cellAddress);
      const isInput = element.tagName === 'INPUT' || element.tagName === 'TEXTAREA';
      const cellConfig: any = {};

      if (formula) {
        cellConfig.formula = formula.startsWith('=') ? formula : '=' + formula;
      } else if (loaded) {
        // Loaded data replaces what the template has
        if (loaded.formula) {
          cellConfig.formula = loaded.formula;
        } else {
          cellConfig.value = loaded.value;
        }

        if (isInput) {
          (element as HTMLInputElement).value = String(loaded.value ?? '');
        }
      } else if (isInput) {
        cellConfig.value = (element as HTMLInputElement).value;
      }

      // Set the type with the value, so that dates are converted
      const typeName = type || ((element as HTMLInputElement).type === 'date' ? 'date' : '');
      const dataType = DataType[typeName.toUpperCase()];
      if (dataType) {
        cellConfig.type = dataType;
      }

      // Loaded cells exist already
      let cell = this.sheet.cells[cellAddress];
      if (!cell) {
        cell = this.sheet.createCell(cellAddress, cellConfig);
      } else {
        if (cellConfig.type) cell.type = cellConfig.type;

        if (cellConfig.formula) {
          cell.formula = cellConfig.formula;
        } else if (cellConfig.value !== undefined) {
          cell.value = cellConfig.value;
        }
      }

      if (format) {
        cell.format = format;
      }

      if (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA' && !formula) {
        element.textContent = cell.value;
      }

      (element as any)._calxCell = cell;
    });
  }

  private handleInput(event: Event) {
    const element = event.target as any;
    if (!element._calxCell) return;

    const cell = element._calxCell;
    cell.value = element.value;

    // Update all sheets for cross-sheet references
    this.workbookService.updateAllSheets();
  }

  private updateDisplays() {
    const container = this.elementRef.nativeElement;
    const elements = container.querySelectorAll('[data-cell]');

    elements.forEach((element: Element) => {
      const cell = (element as any)._calxCell;
      if (!cell) return;

      if (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA') {
        const format = element.getAttribute('data-format');
        let displayValue = cell.value;

        if (format === 'date' && typeof displayValue === 'number') {
          const date = new Date((displayValue - 25569) * 86400 * 1000);
          displayValue = date.toLocaleDateString(undefined, { timeZone: 'UTC' });
        } else if (format === 'currency' && !isNaN(displayValue || 0)) {
          displayValue = '$' + parseFloat(displayValue || 0).toFixed(2);
        } else if (format === 'percentage' && !isNaN(displayValue || 0)) {
          displayValue = (parseFloat(displayValue || 0) * 100).toFixed(2) + '%';
        }

        element.textContent = displayValue;
      } else if (cell.formula && (element as HTMLInputElement).type !== 'date') {
        (element as HTMLInputElement).value = String(cell.value ?? '');
      } else if ((element as HTMLInputElement).type === 'date' && typeof cell.value === 'number') {
        const date = new Date((cell.value - 25569) * 86400 * 1000);
        (element as HTMLInputElement).value = date.toISOString().split('T')[0];
      }
    });
  }
}
