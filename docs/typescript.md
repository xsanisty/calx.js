# Core API and TypeScript

The calculation engine works without jQuery, in the browser and in Node.js. Type definitions are included.

```typescript
import { Calx } from '@xsanisty/calxjs';

const workbook = Calx.createWorkbook();
const sheet = workbook.createSheet('Sales');

sheet.createCell('A1', { value: 100 });
sheet.createCell('A2', { formula: '=A1*2' });

workbook.build();
workbook.calculate();

sheet.getCell('A2').value; // 200

sheet.getCell('A1').value = 150;
sheet.getCell('A2').value; // 300
```

Call `build()` after creating cells, so the workbook knows which cells depend on each other. After that, changing a value recalculates the cells that depend on it.

## Loading data

```typescript
const workbook = Calx.createWorkbookFromData({
    variables: { RATE: 'Tax!A1' },
    sheets: {
        Sales: { cells: { A1: { value: 1000 } } },
        Tax: { cells: { A1: { value: 0.08 }, A2: { formula: '=Sales!A1*RATE' } } }
    }
});

workbook.build();
workbook.calculate();

workbook.getSheet('Tax').getCell('A2').value; // 80
```

`workbook.exportJSON()` returns data in the same form.

A cell accepts `value`, `formula`, `format` and `type`. The type is `number` (default), `text`, `boolean`, `date`, `time` or `datetime`.

## Connecting to a page

```html
<div id="calculator">
    <input data-cell="A1" value="10">
    <input data-cell="A2" value="20">
    <span data-cell="A3" data-formula="A1+A2"></span>
</div>
```

```typescript
const workbook = Calx.createWorkbookFromElement('calculator');
```

The results are shown on the page and follow the inputs. The [data attributes](jquery-plugin.md#data-attributes) are the same as in the jQuery plugin, but a sheet is named by `data-sheet`. Without it, there is one sheet called `Sheet1`.

- Call `workbook.update()` after adding or removing elements.
- Set `workbook.autoCalculate = false` to recalculate only when you call `workbook.calculate()`.

## Custom functions

Write the name in capitals:

```typescript
Calx.setFormula('DISCOUNT', (price: number, percent: number) => price * (1 - percent));

sheet.createCell('B1', { formula: '=DISCOUNT(A1, 0.15)' });
```

## Circular references

Formulas that depend on each other are calculated once by default. To repeat them until the results settle, enable it for each sheet involved:

```typescript
sheet.configureCircularReference({
    enabled: true,
    maxIterations: 100, // stop after this many rounds
    maxChange: 0.001    // or when no result changes by more than this
});
workbook.calculate();
```

To decide yourself when to stop, use `stopWhen` instead of `maxChange`. It is called after each round:

```typescript
sheet.configureCircularReference({
    enabled: true,
    maxIterations: 1000,
    stopWhen: ({ iteration, change }) =>
        iteration >= 50 || sheet.getCell('A1').value >= 5000
});
```

`iteration` is the number of rounds done, `change` the largest change in the last round, and `cells` the cells in the loop. `maxIterations` (100 by default) always applies, so raise it if you need more rounds.

`build()` looks for circular references, `calculate()` does not. When a loop passes through cells filled by an array formula, call `build()` again after the first `calculate()`.

Try it in the [circular reference example](../examples/jquery-circular-reference.html).

## Main methods

| Workbook | Description |
|----------|-------------|
| `createSheet(name)` | Add a sheet |
| `getSheet(name)`, `getSheets()` | Get one or all sheets |
| `build()` | Find out which cells depend on each other |
| `calculate()` | Calculate all sheets |
| `update()` | Follow elements that were added to or removed from the page |
| `exportJSON()` | Get the workbook as data |

| Sheet | Description |
|-------|-------------|
| `createCell(address, data)` | Add a cell |
| `getCell(address)` | Get a cell |
| `removeCell(address)` | Remove a cell |
| `eval(formula)` | Calculate a formula without a cell |
| `setVariable(name, value)` | Set a value that formulas can use by name |
| `loadArray(rows, address)` | Fill cells from an array of rows |
| `moveRange(range, address)` | Move cells, formulas that refer to them follow |
| `copyRange(range, address)` | Copy cells, copied formulas are adjusted |
| `listen(event, callback)` | Listen to an [event](jquery-plugin.md#events) |

| Cell | Description |
|------|-------------|
| `value`, `formula`, `type` | Read or change the cell |
| `isError()`, `isEmpty()`, `isNumeric()` | Check the value |
| `getPrecedents()` | Cells this cell depends on |
| `getDependents()` | Cells that depend on this cell |

See also [Array formulas](array-formulas.md) and [Dates](dates.md).
