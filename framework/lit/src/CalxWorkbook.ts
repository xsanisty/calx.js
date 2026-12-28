import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

@customElement('calx-workbook')
export class CalxWorkbook extends LitElement {
  @property({ type: String })
  name = 'default';

  @property({ type: String, attribute: 'data-source' })
  dataSource?: string;

  static styles = css`
    :host {
      display: block;
      width: 100%;
    }
  `;

  workbook: any = null;
  sheets = new Map();
  private calxContext: any = null;
  private updateCallbacks = new Map<string, () => void>();

  async connectedCallback() {
    super.connectedCallback();

    // Get Calx from global scope
    const Calx = (window as any).Calx;
    if (!Calx) {
      console.error('CalxJS library not found. Make sure to load it before the components.');
      return;
    }

    // Get parent context
    this.calxContext = this.closest('calx-container');
    if (!this.calxContext) {
      console.error('calx-workbook must be inside calx-container');
      return;
    }

    // Create workbook
    let data = null;
    if (this.dataSource) {
      try {
        const response = await fetch(this.dataSource);
        data = await response.json();
      } catch (error) {
        console.error('Failed to load data source:', error);
      }
    }

    this.workbook = data ? Calx.createWorkbookFromData(data) : Calx.createWorkbook();
    this.workbook.autoCalculate = this.calxContext.autoCalculate;

    // Register with parent
    this.dispatchEvent(new CustomEvent('register-workbook', {
      detail: { name: this.name, workbook: this.workbook },
      bubbles: true,
      composed: true
    }));

    // Listen for sheet registrations
    this.addEventListener('register-sheet', ((e: CustomEvent) => {
      const { name, sheet } = e.detail;
      this.sheets.set(name, sheet);
      e.stopPropagation();
    }) as EventListener);

    // Dispatch ready event
    await this.updateComplete;
    this.dispatchEvent(new CustomEvent('workbook-ready', {
      detail: { workbook: this.workbook },
      bubbles: true,
      composed: true
    }));
  }

  getCellValue(sheetName: string, cellAddress: string) {
    if (!this.workbook) return null;
    const sheet = this.workbook.getSheet(sheetName);
    return sheet ? sheet.getCellValue(cellAddress) : null;
  }

  registerUpdateCallback(name: string, callback: () => void) {
    this.updateCallbacks.set(name, callback);
  }

  updateAllSheets() {
    this.updateCallbacks.forEach((callback) => {
      if (typeof callback === 'function') {
        callback();
      }
    });
  }

  setCellValue(sheetName: string, cellAddress: string, value: any) {
    if (!this.workbook) return;
    const sheet = this.workbook.getSheet(sheetName);
    if (sheet) {
      const cell = sheet.getCell(cellAddress);
      if (cell) {
        cell.value = value;
      }
    }
  }

  render() {
    return html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'calx-workbook': CalxWorkbook;
  }
}
