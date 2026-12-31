# Changelog

## 3.2.0 (31 December 2026)

- The text result of a formula was cut to its first number: `=30 & " years"` gave `30`, and `=TEXT(1234.5, "#,##0.00")` gave `1`. The whole text is kept now. A result such as `"30"` is still a number.
- `+` only adds, as in Excel. Before, it also joined texts: `="a" + 1` gave `a1` and is `#VALUE!` now, and `="10" + "5"` gave `105` and is `15` now. Use `&` to join texts.
- Other calculations with a text that is not a number give `#VALUE!` instead of `NaN`.
- Cells can be created in any order. `Workbook.createFromData()` and `sheet.createCell()` failed with "Cell B2 already exists" when a formula came before the cells it uses, and a formula could not use a sheet that was loaded after it.
- Formulas are calculated again when a name or sheet is added, changed or removed. Before, they could keep a `#NAME?` or `#REF!` error, or the old value.

## 3.1.2 (29 December 2026)

- Entering a formatted input with Tab did not select its text, so typing added to the old value instead of replacing it. This was the case with and without jQuery.
- New [circular reference example](examples/jquery-circular-reference.html), and a section about it in the [jQuery guide](docs/jquery-plugin.md#circular-references).

## 3.1.1 (29 December 2026)

- Chevrotain, the parser library, is no longer installed with the package. All builds already contain it, and the separate copy caused security warnings from `npm audit`.
- The package includes the licenses of the libraries inside the builds.

## 3.1.0 (29 December 2026)

Changes since 3.0.1.

### Check when upgrading

Some formulas give a different result than in 3.0.1, to match Excel:

- Comparing text ignores case: `"Red"="red"` is true. This applies to `=`, `<>`, `<`, `>`, `<=`, `>=` and `SWITCH`. Use `EXACT` to compare with case.
- An error in a condition is the result: `IF(1/0, 1, 2)` gives `#DIV/0!` instead of 1. The same goes for `IFS`, `SWITCH`, `CHOOSE` and comparisons.
- An error in a calculation stays that error: `1/0+1` gives `#DIV/0!` instead of the text `#DIV/0!1`.
- Array formulas fill the cells next to them. `TRANSPOSE(A1:A3)` and `IF(A1:A3>1, "y", "n")` gave a single value before.

The TypeScript definitions no longer list a default export, or `Sheet` and `Cell` as classes. The package never contained them. `Sheet` and `Cell` are available as types.

### Added

Formulas:

- `XLOOKUP`, `XMATCH`, `MMULT`, `MDETERM` and `MINVERSE`.
- More calculations with ranges, such as `-A1:A3`, `ROUND(A1:A3/3, 1)` and `SUM(IF(A1:A3>1, A1:A3, 0))`.
- `A1#` refers to all cells filled by the array formula in A1.
- `CHOOSE` and `IFNA` only calculate the arguments they need, like `IF` already did.

Workbooks and sheets:

- `workbook.exportJSON()` saves a workbook, with its names, variables and formats. `Calx.createWorkbookFromData()` loads it again.
- `sheet.loadArray()`, `sheet.moveRange()` and `sheet.copyRange()`.
- `sheet.removeCell()`.
- `stopWhen` in `sheet.configureCircularReference()`, a function that decides when to stop repeating a [circular reference](docs/typescript.md#circular-references).
- Names can belong to one sheet, so several sheets can use the same `data-var`.

Pages:

- Connect a workbook to a page without jQuery, with `Calx.createWorkbookFromElement()` or `workbook.mount()`.
- `calx('update')` in the jQuery plugin and `workbook.update()` without it. They follow rows that were added to or removed from the page, and keep the rest of the workbook.

Package:

- Thin builds without Formula.js: `@xsanisty/calxjs/thin` and `@xsanisty/calxjs/jquery-thin`.
- TypeScript definitions for all builds, including `$('form').calx()`.
- Components for Vue, React, Angular, Svelte, Solid and Lit, in the [framework](framework/README.md) folder. They are not on npm yet.

### Fixed

Formulas:

- `VLOOKUP`, `INDEX`, `COLUMNS` and `FILTER` with a range gave errors or wrong results.
- `RANK` gave `#NAME?`.
- Functions with a digit, underscore or dot in their name gave `#ERROR!`, for example `LOG10`, `ATAN2` and `STDEV.P`. This includes custom functions such as `MY_TAX`.
- `ISERROR` and `ISERR` did not recognize an error in another cell.
- `CHOOSE` gave 0 for a position with decimals.
- `SWITCH` gave `#ERROR!` when its default was a calculation.
- `SUM({1,2,3})` gave 0.
- Circular references with `sheet.configureCircularReference()` were not repeated when it was called before `workbook.build()`, when a value changed later, or when the loop included several sheets.
- `workbook.calculate()` built all dependencies and looked for circular references every time. Now `build()` does this.

jQuery plugin:

- Changes made with `setCellValue` and `setCellFormula` now show on the page.
- `destroy` disconnects the elements.

Package:

- `import { Calx } from '@xsanisty/calxjs'` failed, the file it needs was missing from the package.
- The TypeScript definitions referred to files that were missing from the package.

## 3.0.0 and 3.0.1 (29 January 2026)

Rewrite of jQuery Calx in TypeScript, with a calculation engine that also works without jQuery. See [Migrating from 2.x](docs/index.html#migration).
