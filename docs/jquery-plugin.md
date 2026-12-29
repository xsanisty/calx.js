# jQuery plugin

## Installation

```bash
npm install @xsanisty/calxjs
```

```html
<script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
<script src="node_modules/@xsanisty/calxjs/dist/jquery.calx.js"></script>
```

## Basic use

```html
<form id="calculator">
    <input data-cell="A1" value="10">
    <input data-cell="A2" value="20">
    <input data-cell="A3" data-formula="A1+A2" readonly>
</form>

<script>
    $('#calculator').calx();
</script>
```

## Data attributes

| Attribute | Description | Example |
|-----------|-------------|---------|
| `data-cell` | Cell address | `A1` |
| `data-formula` | Formula, with or without `=` | `SUM(A1:A10)` |
| `data-format` | Name of a [formatter](formatters.md) | `currency` |
| `data-type` | `number` (default), `text`, `boolean` or `date` | `date` |
| `data-var` | Name to use for the cell in formulas | `TAX` |
| `data-style-if` | Name of a [style formatter](formatters.md#style-formatters) | `negative` |
| `data-sheet` | Sheet name, if the sheet element has no `id` | `Sales` |

An element with `data-formula` but no `data-cell` gets an address by itself: `CALX1`, `CALX2` and so on, in the order of the page. An empty `data-formula=""` does the same for an input without a formula.

## Options

```javascript
$('#form').calx({
    autoCalculate: true,    // recalculate as the user types (default)
    data: {                 // cell values, formulas, formats and types
        A1: { value: 100, format: 'currency' },
        A2: { formula: 'DOUBLE(PRICE)' }
    },
    variables: {            // names for cells
        PRICE: 'A1'
    },
    functions: {            // custom formula functions
        DOUBLE: function (x) { return x * 2; }
    }
});
```

- Settings in `data` override the attributes of the element.
- Cells in `data` do not need an element on the page. Use this for steps in between.
- `formatters` and `styleFormatters` are also accepted, see [Formatters](formatters.md).

## Multiple sheets

Select several elements together to put them in one workbook. Each element is a sheet, named after its `id`:

```html
<div id="Sales">
    <input data-cell="A1" value="1000">
</div>
<div id="Tax">
    <input data-cell="A1" value="0.08">
    <span data-cell="A2" data-formula="Sales!A1*A1"></span>
</div>

<script>
    $('#Sales, #Tax').calx();
</script>
```

With several sheets, group the `data` option by sheet name, and include the sheet in `variables`:

```javascript
$('#Sales, #Tax').calx({
    data: {
        Sales: { A1: { value: 1000 } },
        Tax: { A2: { formula: 'Sales!A1*RATE' } }
    },
    variables: { RATE: 'Tax!A1' }
});
```

## Methods

Call a method by name, for example `$('#form').calx('setCellValue', 'A1', 100)`.

| Method | Description |
|--------|-------------|
| `getCellValue(address)` | Get the value of a cell |
| `setCellValue(address, value)` | Set a value and recalculate |
| `setCellFormula(address, formula)` | Set a formula and recalculate |
| `getCell(address)` | Get the cell object |
| `getSheet(name)` | Get a sheet, by default the one for this element |
| `getWorkbook()` | Get the workbook |
| `calculate()` | Recalculate the workbook |
| `build()` | Rebuild the dependencies between cells |
| `update()` | Add and remove cells after elements were added or removed |
| `destroy()` | Disconnect the selected elements from their workbook |

## Circular references

Formulas that depend on each other are calculated once by default. To repeat them until the results settle, enable it on the sheet:

```javascript
const form = $('#form').calx();

form.calx('getSheet').configureCircularReference({ enabled: true });
form.calx('calculate');
```

With several sheets, enable it for each sheet involved. You can also limit the number of rounds, or decide yourself when to stop, see [Circular references](typescript.md#circular-references).

## Custom functions

```javascript
$.calx.registerFunction('DISCOUNT', function (price, percent) {
    return price * (1 - percent);
});

// data-formula="DISCOUNT(A1, 0.15)"
```

## Events

```javascript
const sheet = $('#form').calx('getSheet');

// A value was changed
sheet.listen('value.changed', function (event) {
    console.log(event.cell, event.value);
});

// A formula was calculated
sheet.listen('calculated', function (event) {
    console.log(event.cell, event.value);
});
```

## Examples

- [Basic calculator](../examples/jquery-basic.html)
- [Formatters and input masks](../examples/jquery-formatters.html)
- [Data types](../examples/jquery-datatypes.html)
- [Dynamic form](../examples/jquery-dynamic-form.html)
- [Multiple sheets](../examples/jquery-multisheet.html)
- [Circular reference](../examples/jquery-circular-reference.html)
- [Quote builder with four sheets](../examples/jquery-advanced.html)
