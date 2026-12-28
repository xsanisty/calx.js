# Calx.js for Solid

Components for [Calx.js](../../readme.md), for Solid 1.8 or later.

## Install

```bash
npm install @xsanisty/calxjs @xsanisty/calxjs-solid solid-js
```

The packages are not on npm yet. Until they are, [build them from this repository](../README.md#build-and-run-the-samples).

## Usage

```tsx
import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-solid';

export function Order() {
  return (
    <Calx>
      <Workbook name="shop">
        <Sheet name="Order">
          <input data-cell="A1" type="number" value="99.99" />
          <input data-cell="A2" type="number" value="2" />
          <span data-cell="A3" data-formula="A1*A2" data-format="currency" />
        </Sheet>
      </Workbook>
    </Calx>
  );
}
```

## Components

**`<Calx>`** holds the workbooks.

- `autoCalculate`: recalculate when a value changes. Default `true`.

**`<Workbook>`** holds the sheets. Formulas can use any sheet in the same workbook.

- `name`: required.
- `dataSource`: sheets to load, see [Load data](#load-data).

**`<Sheet>`** holds the cells.

- `name`: required.

## Cells

Any element with `data-cell` inside a sheet is a cell. Inputs and textareas set values, other elements show results.

```tsx
<input data-cell="A1" type="date" value="2024-01-15" />
<input data-cell="A2" type="number" value="30" />
<span data-cell="A3" data-formula="A1+A2" data-format="date" />
```

The attributes are the same in all frameworks, see [Cell attributes](../README.md#cell-attributes).

## Read values

`useWorkbook()` gives a component inside `<Workbook>` access to the workbook. `useCalx()` gives access to all workbooks.

```tsx
import { useWorkbook } from '@xsanisty/calxjs-solid';

function ShowTotal() {
  const context = useWorkbook();

  return (
    <button onClick={() => alert(context.workbook.getSheet('Order').getCellValue('A3'))}>
      Show total
    </button>
  );
}
```

## Load data

`dataSource` takes an object with sheets that formulas can use, or the URL of a JSON file with the same content.

```tsx
const rates = {
  sheets: {
    Rates: { cells: { A1: { value: 0.08 } } }
  }
};

<Workbook name="shop" dataSource={rates}>
  <Sheet name="Order">
    <input data-cell="A1" type="number" value="100" />
    <span data-cell="A2" data-formula="A1*Rates!A1" data-format="currency" />
  </Sheet>
</Workbook>
```

Loaded data can also fill the sheets in the template. For a cell that is in both, the loaded value replaces the value in the template, but a formula in the template is kept.

## Build

```bash
cd framework/solid
npm install
npm run build          # the package, in dist/
npm run build:example  # the sample app
```

The sample is [examples/basic.html](examples/basic.html). Open it through a web server that serves the root of the repository.

## License

MIT
