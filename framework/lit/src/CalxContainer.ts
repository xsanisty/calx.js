import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

@customElement('calx-container')
export class CalxContainer extends LitElement {
  @property({ type: Boolean, attribute: 'auto-calculate' })
  autoCalculate = true;

  static styles = css`
    :host {
      display: block;
      width: 100%;
    }
  `;

  // Store workbooks map
  workbooks = new Map();

  connectedCallback() {
    super.connectedCallback();

    // Make context available to children
    this.addEventListener('register-workbook', ((e: CustomEvent) => {
      const { name, workbook } = e.detail;
      this.workbooks.set(name, workbook);
      e.stopPropagation();
    }) as EventListener);
  }

  render() {
    return html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'calx-container': CalxContainer;
  }
}
