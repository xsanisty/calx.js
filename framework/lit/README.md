# Calx.js for Lit

Web components for [Calx.js](../../readme.md), made with Lit 3. They work in plain HTML and in any framework that supports custom elements.

## Install

```bash
npm install @xsanisty/calxjs @xsanisty/calxjs-lit lit
```

The packages are not on npm yet. Until they are, [build them from this repository](../README.md#build-and-run-the-samples).

## Usage

Import the package once to define the elements:

```javascript
import '@xsanisty/calxjs-lit';
```

```html
<calx-container>
  <calx-workbook name="shop">
    <calx-sheet name="Order">
      <input data-cell="A1" type="number" value="99.99" />
      <input data-cell="A2" type="number" value="2" />
      <span data-cell="A3" data-formula="A1*A2" data-format="currency"></span>
    </calx-sheet>
  </calx-workbook>
</calx-container>
```

## Elements

**`<calx-container>`** holds the workbooks.

**`<calx-workbook>`** holds the sheets. Formulas can use any sheet in the same workbook.

- `name`: default `default`.
- `data-source`: URL of sheets to load, see [Load data](#load-data).
- `workbook-ready` event: the workbook is created, in `event.detail.workbook`. The sheets are not there yet.

**`<calx-sheet>`** holds the cells.

- `name`: required.
- `calculated` event: the page is updated, in `event.detail.sheet`. It bubbles.

Do not move the elements to another place in the page after they are created. They would be created a second time, which gives an error.

## Cells

Any element with `data-cell` inside a sheet is a cell. Inputs and textareas set values, other elements show results.

```html
<input data-cell="A1" type="date" value="2024-01-15" />
<input data-cell="A2" type="number" value="30" />
<span data-cell="A3" data-formula="A1+A2" data-format="date"></span>
```

The attributes are the same in all frameworks, see [Cell attributes](../README.md#cell-attributes).

## Read values

```javascript
document.addEventListener('calculated', event => {
  console.log(event.detail.sheet.getCellValue('A3'));
});
```

## Load data

`data-source` is the URL of a JSON file with sheets that formulas can use:

```json
{
  "sheets": {
    "Rates": { "cells": { "A1": { "value": 0.08 } } }
  }
}
```

```html
<calx-workbook name="shop" data-source="/rates.json">
  <calx-sheet name="Order">
    <input data-cell="A1" type="number" value="100" />
    <span data-cell="A2" data-formula="A1*Rates!A1" data-format="currency"></span>
  </calx-sheet>
</calx-workbook>
```

Loaded data can also fill the sheets in the template. For a cell that is in both, the loaded value replaces the value in the template, but a formula in the template is kept.

## Without a bundler

Map the package names to files with an import map. The sample page has the complete map, including Lit from a CDN.

## Build

```bash
cd framework/lit
npm install
npm run build          # the package, in dist/
```

The sample is [examples/basic.html](examples/basic.html). Open it through a web server that serves the root of the repository.

## License

MIT
