import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { Calx } from '@xsanisty/calxjs';

@customElement('calx-sheet')
export class CalxSheet extends LitElement {
  @property({ type: String })
  name!: string;

  static styles = css`
    :host {
      display: block;
      width: 100%;
    }
  `;

  sheet: any = null;
  private workbookContext: any = null;
  private container: HTMLElement | null = null;

  async connectedCallback() {
    super.connectedCallback();

    // Get workbook context
    this.workbookContext = this.closest('calx-workbook');
    if (!this.workbookContext) {
      console.error('calx-sheet must be inside calx-workbook');
      return;
    }

    // Wait for workbook to be ready
    await this.waitForWorkbook();

    const workbook = this.workbookContext.workbook;
    if (!workbook) {
      console.error('Workbook not found');
      return;
    }

    // Use the loaded sheet if there is one
    this.sheet = workbook.getSheets()[this.name] || workbook.createSheet(this.name);

    // Register with parent
    this.dispatchEvent(new CustomEvent('register-sheet', {
      detail: { name: this.name, sheet: this.sheet },
      bubbles: true,
      composed: true
    }));

    // Wait for DOM to be ready
    await this.updateComplete;

    // Process elements in the light DOM
    this.processElements();

    // Build and calculate
    workbook.build();
    workbook.calculate();

    // Register update callback for cross-sheet updates
    this.workbookContext.registerUpdateCallback(this.name, () => {
      this.updateDisplays();
    });

    // Sheets that were there already may use this one
    this.workbookContext.updateAllSheets();

    // Set up event listener
    this.addEventListener('input', this.handleInput.bind(this));
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('input', this.handleInput.bind(this));
  }

  private waitForWorkbook(): Promise<void> {
    return new Promise((resolve) => {
      if (this.workbookContext?.workbook) {
        resolve();
        return;
      }

      const handler = () => {
        this.workbookContext?.removeEventListener('workbook-ready', handler);
        resolve();
      };

      this.workbookContext?.addEventListener('workbook-ready', handler);
    });
  }

  private processElements() {
    // Get all elements with data-cell in light DOM
    const elements = this.querySelectorAll('[data-cell]');
    const DataType = Calx.DataType as any;

    elements.forEach((element: Element) => {
      const cellAddress = element.getAttribute('data-cell');
      const formula = element.getAttribute('data-formula');
      const type = element.getAttribute('data-type');
      const format = element.getAttribute('data-format');

      if (!cellAddress) return;

      // Create cell config
      const loaded = this.workbookContext.getLoadedCell(this.name, cellAddress);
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

      // Set format
      if (format) {
        cell.format = format;
      }

      // Update display for output elements
      if (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA' && !formula) {
        element.textContent = cell.value;
      }

      // Store reference
      (element as any)._calxCell = cell;
    });
  }

  private handleInput(event: Event) {
    const element = event.target as any;
    if (!element._calxCell) return;

    const cell = element._calxCell;
    cell.value = element.value;

    // Update all sheets for cross-sheet references
    this.workbookContext.updateAllSheets();
  }

  private updateDisplays() {
    const elements = this.querySelectorAll('[data-cell]');

    elements.forEach((element: Element) => {
      const cell = (element as any)._calxCell;
      if (!cell) return;

      if (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA') {
        const format = element.getAttribute('data-format');
        let displayValue = cell.value;

        // Apply formatting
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
        // Handle date inputs
        const date = new Date((cell.value - 25569) * 86400 * 1000);
        (element as HTMLInputElement).value = date.toISOString().split('T')[0];
      }
    });

    // Dispatch calculated event
    this.dispatchEvent(new CustomEvent('calculated', {
      detail: { sheet: this.sheet },
      bubbles: true,
      composed: true
    }));
  }

  render() {
    return html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'calx-sheet': CalxSheet;
  }
}
