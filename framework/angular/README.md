# Calx.js for Angular

Standalone components for [Calx.js](../../readme.md), for Angular 19 to 21.

## Install

```bash
npm install @xsanisty/calxjs @xsanisty/calxjs-angular @angular/core @angular/common
```

The packages are not on npm yet. Until they are, [build them from this repository](../README.md#build-and-run-the-samples).

## Usage

```typescript
import { Component } from '@angular/core';
import { CalxComponent, WorkbookComponent, SheetComponent } from '@xsanisty/calxjs-angular';

@Component({
  selector: 'app-order',
  standalone: true,
  imports: [CalxComponent, WorkbookComponent, SheetComponent],
  template: `
    <calx-container>
      <calx-workbook name="shop">
        <calx-sheet name="Order">
          <input data-cell="A1" type="number" value="99.99" />
          <input data-cell="A2" type="number" value="2" />
          <span data-cell="A3" data-formula="A1*A2" data-format="currency"></span>
        </calx-sheet>
      </calx-workbook>
    </calx-container>
  `
})
export class OrderComponent {}
```

The package is not compiled for ahead-of-time (AOT) builds yet, so it needs the Angular compiler in the browser. Import it first in `main.ts`:

```typescript
import '@angular/compiler';
import { bootstrapApplication } from '@angular/platform-browser';
```

It is tested this way with Vite, as in the sample. It is not tested with the Angular CLI, which uses AOT by default.

## Components

**`<calx-container>`** holds the workbooks.

- `autoCalculate`: recalculate when a value changes. Default `true`.

**`<calx-workbook>`** holds the sheets. Formulas can use any sheet in the same workbook.

- `name`: default `'default'`.
- `dataSource`: sheets to load, see [Load data](#load-data).

**`<calx-sheet>`** holds the cells.

- `name`: required.

## Cells

Any element with `data-cell` inside a sheet is a cell. Inputs and textareas set values, other elements show results.

```html
<input data-cell="A1" type="date" value="2024-01-15" />
<input data-cell="A2" type="number" value="30" />
<span data-cell="A3" data-formula="A1+A2" data-format="date"></span>
```

The attributes are the same in all frameworks, see [Cell attributes](../README.md#cell-attributes).

## Load data

`dataSource` takes an object with sheets that formulas can use, or the URL of a JSON file with the same content.

```typescript
@Component({
  // ...
  template: `
    <calx-container>
      <calx-workbook name="shop" [dataSource]="rates">
        <calx-sheet name="Order">
          <input data-cell="A1" type="number" value="100" />
          <span data-cell="A2" data-formula="A1*Rates!A1" data-format="currency"></span>
        </calx-sheet>
      </calx-workbook>
    </calx-container>
  `
})
export class OrderComponent {
  rates = {
    sheets: {
      Rates: { cells: { A1: { value: 0.08 } } }
    }
  };
}
```

Loaded data can also fill the sheets in the template. For a cell that is in both, the loaded value replaces the value in the template, but a formula in the template is kept.

## Build

```bash
cd framework/angular
npm install
npm run build          # the package, in dist/
npm run build:example  # the sample app
```

The sample is [examples/basic.html](examples/basic.html). Open it through a web server that serves the root of the repository.

## License

MIT
