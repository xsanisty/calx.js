# CalxJS Angular Components

Angular standalone components for the CalxJS spreadsheet engine. Compatible with Angular 19+ (zoneless by default).

## Installation

```bash
npm install @xsanisty/calxjs-angular @xsanisty/calxjs @angular/core @angular/common
```

## Usage

### Import Components

```typescript
import { CalxComponent, WorkbookComponent, SheetComponent } from '@xsanisty/calxjs-angular';
```

### Basic Example

```typescript
import { Component } from '@angular/core';
import { CalxComponent, WorkbookComponent, SheetComponent } from '@xsanisty/calxjs-angular';

@Component({
  selector: 'app-calculator',
  standalone: true,
  imports: [CalxComponent, WorkbookComponent, SheetComponent],
  template: `
    <calx-container [autoCalculate]="true">
      <calx-workbook name="main">
        <calx-sheet name="Calculator">
          <label>Price: <input data-cell="A1" type="number" value="100" /></label>
          <label>Quantity: <input data-cell="A2" type="number" value="5" /></label>
          <p>Total: <span data-cell="A3" data-formula="A1*A2" data-format="currency"></span></p>
        </calx-sheet>
      </calx-workbook>
    </calx-container>
  `
})
export class CalculatorComponent {}
```

## Components

### `<calx-container>`

Root component that manages the CalxJS context.

**Inputs:**
- `autoCalculate` (boolean): Enable automatic calculation on changes (default: `true`)

**Example:**
```html
<calx-container [autoCalculate]="true">
  <!-- workbooks go here -->
</calx-container>
```

### `<calx-workbook>`

Manages a CalxJS workbook instance.

**Inputs:**
- `name` (string): Unique workbook identifier (default: `'default'`)
- `dataSource` (string | object): URL or object to load initial data from

**Example:**
```html
<calx-workbook name="main" [dataSource]="'/api/data.json'">
  <!-- sheets go here -->
</calx-workbook>
```

### `<calx-sheet>`

Represents a worksheet within a workbook.

**Inputs:**
- `name` (string, required): Sheet name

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

### Shopping Cart Component

```typescript
import { Component } from '@angular/core';
import { CalxComponent, WorkbookComponent, SheetComponent } from '@xsanisty/calxjs-angular';

@Component({
  selector: 'app-shopping-cart',
  standalone: true,
  imports: [CalxComponent, WorkbookComponent, SheetComponent],
  template: `
    <calx-container [autoCalculate]="true">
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
  `
})
export class ShoppingCartComponent {}
```

### Date Calculator Component

```typescript
@Component({
  selector: 'app-date-calculator',
  standalone: true,
  imports: [CalxComponent, WorkbookComponent, SheetComponent],
  template: `
    <calx-container [autoCalculate]="true">
      <calx-workbook name="dates">
        <calx-sheet name="Timeline">
          <label>Start: <input data-cell="A1" type="date" value="2024-01-01" data-type="date" /></label>
          <label>Days: <input data-cell="A2" type="number" value="30" /></label>
          <p>End Date: <span data-cell="A3" data-formula="A1+A2" data-format="date"></span></p>
        </calx-sheet>
      </calx-workbook>
    </calx-container>
  `
})
export class DateCalculatorComponent {}
```

### Statistics Component

```typescript
@Component({
  selector: 'app-statistics',
  standalone: true,
  imports: [CalxComponent, WorkbookComponent, SheetComponent],
  template: `
    <calx-container [autoCalculate]="true">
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
  `
})
export class StatisticsComponent {}
```

## App Integration

```typescript
import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { CalxComponent, WorkbookComponent, SheetComponent } from '@xsanisty/calxjs-angular';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CalxComponent, WorkbookComponent, SheetComponent],
  template: `
    <h1>My App</h1>
    <calx-container [autoCalculate]="true">
      <calx-workbook name="main">
        <calx-sheet name="Sheet1">
          <!-- your content -->
        </calx-sheet>
      </calx-workbook>
    </calx-container>
  `
})
export class App {}

bootstrapApplication(App);
```

## Features

✅ **Standalone Components** - No NgModule required
✅ **Zoneless** - Compatible with Angular 19+ zoneless mode
✅ **TypeScript** - Full type safety
✅ **Dependency Injection** - Uses Angular DI for services
✅ **Reactive** - Automatically updates when inputs change
✅ **Excel Formulas** - 400+ functions via FormulaJS
✅ **Formatting** - Currency, percentage, date formatting
✅ **Data Loading** - Load initial data from JSON/APIs

## Browser Support

Works in all modern browsers that support Angular 19+:
- Chrome/Edge 119+
- Firefox 115+
- Safari 16.4+

## License

MIT
