# Calx.js for React

React 18 components for [Calx.js](../../readme.md).

## Install

```bash
npm install @xsanisty/calxjs @xsanisty/calxjs-react react
```

The packages are not on npm yet. Until they are, [build them from this repository](../README.md#build-and-run-the-samples).

## Usage

```jsx
import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-react';

export function Order() {
  return (
    <Calx>
      <Workbook name="shop">
        <Sheet name="Order">
          <input data-cell="A1" type="number" defaultValue="99.99" />
          <input data-cell="A2" type="number" defaultValue="2" />
          <span data-cell="A3" data-formula="A1*A2" data-format="currency" />
        </Sheet>
      </Workbook>
    </Calx>
  );
}
```

Use `defaultValue`, not `value`. Calx.js reads the inputs itself, and React blocks typing in an input that has `value` without `onChange`.

## Components

**`<Calx>`** holds the workbooks.

- `autoCalculate`: recalculate when a value changes. Default `true`.

**`<Workbook>`** holds the sheets. Formulas can use any sheet in the same workbook.

- `name`: default `'default'`.
- `dataSource`: sheets to load, see [Load data](#load-data).
- `onReady(workbook)`: the workbook is created. The sheets are not there yet.
- `onCalculated(workbook)`: the page is updated after someone changed an input on any sheet.

**`<Sheet>`** holds the cells.

- `name`: required.
- `onReady(sheet)`: the cells are created and calculated.
- `onCalculated(sheet)`: the page is updated after someone changed an input.

## Cells

Any element with `data-cell` inside a sheet is a cell. Inputs and textareas set values, other elements show results.

```jsx
<input data-cell="A1" type="date" defaultValue="2024-01-15" />
<input data-cell="A2" type="number" defaultValue="30" />
<span data-cell="A3" data-formula="A1+A2" data-format="date" />
```

The attributes are the same in all frameworks, see [Cell attributes](../README.md#cell-attributes).

## Read values

```jsx
<Sheet name="Order" onCalculated={sheet => setTotal(sheet.getCellValue('A3'))}>
```

## Load data

`dataSource` takes an object with sheets that formulas can use, or the URL of a JSON file with the same content.

```jsx
const rates = {
  sheets: {
    Rates: { cells: { A1: { value: 0.08 } } }
  }
};

<Workbook name="shop" dataSource={rates}>
  <Sheet name="Order">
    <input data-cell="A1" type="number" defaultValue="100" />
    <span data-cell="A2" data-formula="A1*Rates!A1" data-format="currency" />
  </Sheet>
</Workbook>
```

Loaded data can also fill the sheets in the template. For a cell that is in both, the loaded value replaces the value in the template, but a formula in the template is kept.

## Without a bundler

Load React, Calx.js and the UMD build with script tags. The components are in `CalxReact`:

```html
<script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
<script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
<script src="path/to/calxjs/dist/index.js"></script>
<script src="path/to/calxjs-react/dist/index.umd.js"></script>
```

The sample page works this way.

## Build

```bash
cd framework/react
npm install
npm run build          # the package, in dist/
```

The sample is [examples/basic.html](examples/basic.html). Open it through a web server that serves the root of the repository.

## License

MIT
