# Calx.js

Calx.js adds spreadsheet formulas to HTML forms. Give an element a cell address or a formula, and its value is recalculated whenever a cell it depends on changes.

Version 3 is a TypeScript rewrite of jQuery Calx. Use it as a jQuery plugin, or use the calculation engine on its own without jQuery.

[Documentation](https://calx.xsanisty.com/) | [Examples](examples/index.html) | [Changelog](CHANGELOG.md) | [2.x documentation](https://www.xsanisty.com/project/calx2/)

## Features

- More than 400 spreadsheet functions through [Formula.js](https://formulajs.info/)
- Array formulas that spill into neighbouring cells
- Multiple sheets, with references between them
- [Circular references](docs/typescript.md#circular-references) that repeat until the results settle, or until your own rule says to stop
- Named cells, custom functions and custom formatters
- Input masks for currency, percent and number fields
- Styles that depend on a cell's value
- Import and export as JSON

## Installation

```bash
npm install @xsanisty/calxjs
```

For the jQuery plugin, load jQuery first:

```html
<script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
<script src="node_modules/@xsanisty/calxjs/dist/jquery.calx.js"></script>
```

### Thin build

The thin builds leave out Formula.js and are about 40% smaller (210 KB instead of 350 KB for the core). Load Formula.js before them:

```html
<script src="https://cdn.jsdelivr.net/npm/@formulajs/formulajs/lib/browser/formula.min.js"></script>
<script src="node_modules/@xsanisty/calxjs/dist/calx.thin.js"></script>
```

See the [thin build guide](docs/builds.md).

## Usage

### jQuery plugin

```html
<form id="invoice">
    <input data-cell="A1" data-var="PRICE" value="100" data-format="currency">
    <input data-cell="A2" data-var="QTY" value="5">
    <input data-cell="A3" data-var="TAX" value="8%" data-format="percent">
    <input data-formula="PRICE*QTY*(1+TAX)" data-format="currency" readonly>
</form>

<script>
    $('#invoice').calx();
</script>
```

Read and change cells from code:

```javascript
$('#invoice').calx('getCellValue', 'A1');
$('#invoice').calx('setCellValue', 'A1', 250);
$('#invoice').calx('setCellFormula', 'B1', 'A1*2');
```

After adding or removing rows, call `$('#invoice').calx('update')`. Without jQuery, call `workbook.update()`. Cells are added and removed to match the page, and the rest of the workbook is kept.

### Core API

```typescript
import { Calx } from '@xsanisty/calxjs';

const workbook = Calx.createWorkbook();
const sheet = workbook.createSheet('Sales');

sheet.createCell('A1', { value: 100 });
sheet.createCell('A2', { formula: '=A1*2' });

workbook.build();
workbook.calculate();

sheet.getCell('A2').value; // 200
```

Save a workbook and load it again:

```typescript
const json = JSON.stringify(workbook.exportJSON());

const copy = Calx.createWorkbookFromData(JSON.parse(json));
copy.build();
copy.calculate();
```

Move or copy a range:

```typescript
sheet.moveRange('A1:A2', 'C3'); // to C3:C4, formulas that refer to it follow
sheet.copyRange('C3:C4', 'E5'); // to E5:E6, copied formulas are adjusted
workbook.calculate();
```

### Framework components

Component wrappers for Vue, React, Angular, Svelte, Solid and Lit are in [framework/](framework/README.md). For example, in Vue 3:

```html
<script setup>
import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-vue';
</script>

<template>
  <Calx>
    <Workbook>
      <Sheet name="Calculator">
        <label>Price: <input data-cell="A1" type="number" /></label>
        <label>Quantity: <input data-cell="A2" type="number" /></label>
        <p>Total: <span data-cell="A3" data-formula="A1*A2" data-format="currency"></span></p>
      </Sheet>
    </Workbook>
  </Calx>
</template>
```

## Guides

- [jQuery plugin](docs/jquery-plugin.md)
- [Core API and TypeScript](docs/typescript.md)
- [Formatters](docs/formatters.md)
- [Array formulas and spilling](docs/array-formulas.md)
- [Dates](docs/dates.md)
- [Builds](docs/builds.md)
- [Migrating from 2.x](docs/migration.md)

For contributors: [Architecture](docs/architecture.md) and [Testing](docs/testing.md).

## Development

Requires Node.js 20.19 or later.

| Command | Description |
|---------|-------------|
| `npm install` | Install dependencies |
| `npm test` | Run all tests |
| `npm run test:watch` | Run tests when files change |
| `npm run test:coverage` | Run tests with a coverage report |
| `npm run test:performance` | Run the performance benchmarks |
| `npm run build` | Build the core and the jQuery plugin |
| `npm run build:thin` | Build the thin versions |
| `npm run build:all` | Build all of the above |
| `npm run build:site` | Build the website in `site/`: documentation, examples and framework samples |

The source is in `src/`, tests are in `test/`, and built files go to `dist/`. The 2.x code is kept in `legacy/`.

## Contributing

Report bugs and suggest features in the [issue tracker](https://github.com/xsanisty/calx.js/issues). Pull requests are welcome.

## License

MIT

Calx.js uses [Formula.js](https://formulajs.info/) for its functions and [Chevrotain](https://chevrotain.io/) for parsing.
