# CalxJS React Components

React components for the CalxJS spreadsheet engine.

## Installation

```bash
npm install @xsanisty/calxjs-react @xsanisty/calxjs react
```

## Usage

### Import Components

```jsx
import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-react';
```

### Basic Example

```jsx
import React from 'react';
import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-react';

function App() {
  return (
    <Calx autoCalculate>
      <Workbook name="main">
        <Sheet name="Calculator">
          <label>Price: <input data-cell="A1" type="number" defaultValue="100" /></label>
          <label>Quantity: <input data-cell="A2" type="number" defaultValue="5" /></label>
          <p>Total: <span data-cell="A3" data-formula="A1*A2" data-format="currency"></span></p>
        </Sheet>
      </Workbook>
    </Calx>
  );
}
```

## Components

### `<Calx>`

Root component that manages the CalxJS context.

**Props:**
- `autoCalculate` (boolean): Enable automatic calculation on changes (default: `true`)
- `children` (ReactNode): Child components

**Example:**
```jsx
<Calx autoCalculate>
  {/* workbooks go here */}
</Calx>
```

### `<Workbook>`

Manages a CalxJS workbook instance.

**Props:**
- `name` (string): Unique workbook identifier (default: `'default'`)
- `dataSource` (string | object): URL or object to load initial data from
- `onCalculated` (function): Callback fired after calculations complete
- `onReady` (function): Callback fired when workbook is initialized
- `children` (ReactNode): Child components

**Example:**
```jsx
<Workbook
  name="main"
  dataSource="/api/data.json"
  onReady={(wb) => console.log('Workbook ready', wb)}
  onCalculated={(wb) => console.log('Calculated', wb)}
>
  {/* sheets go here */}
</Workbook>
```

### `<Sheet>`

Represents a worksheet within a workbook.

**Props:**
- `name` (string, required): Sheet name
- `onCalculated` (function): Callback fired after sheet calculations complete
- `onReady` (function): Callback fired when sheet is initialized
- `children` (ReactNode): HTML elements with data-cell attributes

**Example:**
```jsx
<Sheet
  name="Sheet1"
  onReady={(sheet) => console.log('Sheet ready', sheet)}
  onCalculated={(sheet) => console.log('Sheet calculated', sheet)}
>
  {/* HTML with data-cell elements */}
</Sheet>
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

```jsx
import React from 'react';
import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-react';

function ShoppingCart() {
  return (
    <Calx autoCalculate>
      <Workbook name="cart">
        <Sheet name="Items">
          <div>
            <label>Price: <input data-cell="A1" type="number" defaultValue="99.99" /></label>
            <label>Qty: <input data-cell="A2" type="number" defaultValue="2" /></label>
            <label>Tax Rate: <input data-cell="A3" type="number" defaultValue="0.08" /></label>
          </div>
          <div>
            <p>Subtotal: <span data-cell="B1" data-formula="A1*A2" data-format="currency"></span></p>
            <p>Tax: <span data-cell="B2" data-formula="B1*A3" data-format="currency"></span></p>
            <p>Total: <span data-cell="B3" data-formula="B1+B2" data-format="currency"></span></p>
          </div>
        </Sheet>
      </Workbook>
    </Calx>
  );
}
```

### Date Calculations

```jsx
function DateCalculator() {
  return (
    <Calx autoCalculate>
      <Workbook name="dates">
        <Sheet name="Timeline">
          <label>Start: <input data-cell="A1" type="date" defaultValue="2024-01-01" data-type="date" /></label>
          <label>Days: <input data-cell="A2" type="number" defaultValue="30" /></label>
          <p>End Date: <span data-cell="A3" data-formula="A1+A2" data-format="date"></span></p>
        </Sheet>
      </Workbook>
    </Calx>
  );
}
```

### Statistics

```jsx
function Statistics() {
  return (
    <Calx autoCalculate>
      <Workbook name="stats">
        <Sheet name="Data">
          <div>
            <input data-cell="A1" type="number" defaultValue="10" />
            <input data-cell="A2" type="number" defaultValue="20" />
            <input data-cell="A3" type="number" defaultValue="30" />
            <input data-cell="A4" type="number" defaultValue="40" />
            <input data-cell="A5" type="number" defaultValue="50" />
          </div>
          <div>
            <p>Sum: <span data-cell="B1" data-formula="SUM(A1:A5)"></span></p>
            <p>Average: <span data-cell="B2" data-formula="AVERAGE(A1:A5)"></span></p>
            <p>Max: <span data-cell="B3" data-formula="MAX(A1:A5)"></span></p>
            <p>Min: <span data-cell="B4" data-formula="MIN(A1:A5)"></span></p>
          </div>
        </Sheet>
      </Workbook>
    </Calx>
  );
}
```

## With JSX

```jsx
function Calculator() {
  return (
    <Calx autoCalculate>
      <Workbook name="main">
        <Sheet name="Calculator">
          <div className="calculator">
            <h2>Simple Calculator</h2>
            <div>
              <label>
                Value A:
                <input data-cell="A1" type="number" defaultValue="10" />
              </label>
            </div>
            <div>
              <label>
                Value B:
                <input data-cell="B1" type="number" defaultValue="20" />
              </label>
            </div>
            <div>
              <p>Sum: <span data-cell="C1" data-formula="A1+B1"></span></p>
              <p>Product: <span data-cell="D1" data-formula="A1*B1"></span></p>
              <p>Average: <span data-cell="E1" data-formula="AVERAGE(A1,B1)"></span></p>
            </div>
          </div>
        </Sheet>
      </Workbook>
    </Calx>
  );
}
```

## Features

✅ **React Hooks** - Built with modern React hooks (useState, useEffect, useContext)
✅ **TypeScript** - Full type safety with TypeScript definitions
✅ **Context API** - Uses React Context for component communication
✅ **Reactive** - Automatically updates when inputs change
✅ **Excel Formulas** - 400+ functions via FormulaJS
✅ **Formatting** - Currency, percentage, date formatting
✅ **Data Loading** - Load initial data from JSON/APIs
✅ **Event Callbacks** - onReady and onCalculated events

## Browser Support

Works in all modern browsers that support React 18+:
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## License

MIT
