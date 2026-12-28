# CalxJS LitElement Web Components

LitElement web components for the CalxJS spreadsheet engine.

## Installation

```bash
npm install @xsanisty/calxjs-lit @xsanisty/calxjs lit
```

## Usage

### Import Components

```typescript
import '@xsanisty/calxjs-lit';
```

Or in HTML:

```html
<script src="path/to/calxjs/dist/index.js"></script>
<script type="module" src="path/to/calxjs-lit/dist/index.js"></script>
```

### Basic Example

```html
<calx-container auto-calculate>
  <calx-workbook name="main">
    <calx-sheet name="Calculator">
      <label>Price: <input data-cell="A1" type="number" value="100" /></label>
      <label>Quantity: <input data-cell="A2" type="number" value="5" /></label>
      <p>Total: <span data-cell="A3" data-formula="A1*A2" data-format="currency"></span></p>
    </calx-sheet>
  </calx-workbook>
</calx-container>
```

## Components

### `<calx-container>`

Root component that manages the CalxJS context.

**Attributes:**
- `auto-calculate` (boolean): Enable automatic calculation on changes

**Example:**
```html
<calx-container auto-calculate>
  <!-- workbooks go here -->
</calx-container>
```

### `<calx-workbook>`

Manages a CalxJS workbook instance.

**Attributes:**
- `name` (string): Unique workbook identifier
- `data-source` (string): URL to load initial data from

**Events:**
- `workbook-ready`: Fired when workbook is initialized
- `calculated`: Fired after calculations complete

**Example:**
```html
<calx-workbook name="main" data-source="/api/data.json">
  <!-- sheets go here -->
</calx-workbook>
```

### `<calx-sheet>`

Represents a worksheet within a workbook.

**Attributes:**
- `name` (string, required): Sheet name

**Events:**
- `calculated`: Fired after sheet calculations complete

**Example:**
```html
<calx-sheet name="Sheet1">
  <!-- HTML with data-cell elements -->
</calx-sheet>
```

## Cell Attributes

Elements with these data attributes become CalxJS cells:

### `data-cell`
Cell address (e.g., "A1", "B5")

### `data-formula`
Formula to calculate (with or without leading `=`)

### `data-type`
Data type: `number`, `text`, `date`, `boolean`

### `data-format`
Display format: `currency`, `percentage`, `date`, or custom format

## Examples

### Shopping Cart

```html
<calx-container auto-calculate>
  <calx-workbook name="cart">
    <calx-sheet name="Items">
      <div>
        <label>Price: <input data-cell="A1" type="number" value="99.99" /></label>
        <label>Qty: <input data-cell="A2" type="number" value="2" /></label>
        <label>Tax Rate: <input data-cell="A3" type="number" value="0.08" /></label>
      </div>
      <div>
        <p>Subtotal: <span data-cell="B1" data-formula="A1*A2" data-format="currency"></span></p>
        <p>Tax: <span data-cell="B2" data-formula="B1*A3" data-format="currency"></span></p>
        <p>Total: <span data-cell="B3" data-formula="B1+B2" data-format="currency"></span></p>
      </div>
    </calx-sheet>
  </calx-workbook>
</calx-container>
```

### Date Calculations

```html
<calx-container auto-calculate>
  <calx-workbook name="dates">
    <calx-sheet name="Timeline">
      <label>Start: <input data-cell="A1" type="date" value="2024-01-01" data-type="date" /></label>
      <label>Days: <input data-cell="A2" type="number" value="30" /></label>
      <p>End Date: <span data-cell="A3" data-formula="A1+A2" data-format="date"></span></p>
    </calx-sheet>
  </calx-workbook>
</calx-container>
```

### Statistics

```html
<calx-container auto-calculate>
  <calx-workbook name="stats">
    <calx-sheet name="Data">
      <div>
        <input data-cell="A1" type="number" value="10" />
        <input data-cell="A2" type="number" value="20" />
        <input data-cell="A3" type="number" value="30" />
        <input data-cell="A4" type="number" value="40" />
        <input data-cell="A5" type="number" value="50" />
      </div>
      <div>
        <p>Sum: <span data-cell="B1" data-formula="SUM(A1:A5)"></span></p>
        <p>Average: <span data-cell="B2" data-formula="AVERAGE(A1:A5)"></span></p>
        <p>Max: <span data-cell="B3" data-formula="MAX(A1:A5)"></span></p>
        <p>Min: <span data-cell="B4" data-formula="MIN(A1:A5)"></span></p>
      </div>
    </calx-sheet>
  </calx-workbook>
</calx-container>
```

## Features

✅ **Web Components Standard**: Works with any framework or vanilla JS
✅ **Reactive**: Automatically updates when inputs change
✅ **Excel Formulas**: 400+ functions via FormulaJS
✅ **Type Safety**: Built with TypeScript
✅ **Lightweight**: Small bundle size with tree-shaking
✅ **Formatting**: Currency, percentage, date formatting
✅ **Data Loading**: Load initial data from JSON
✅ **Events**: Listen for calculation and ready events

## Browser Support

Modern browsers with Web Components support:
- Chrome/Edge 67+
- Firefox 63+
- Safari 10.1+

For older browsers, include the web components polyfills.

## License

MIT
