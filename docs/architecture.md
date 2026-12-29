# Architecture

This page is for people who work on Calx.js itself.

## Main parts

| Part | Source | Task |
|------|--------|------|
| `Calx` | `src/Calx.ts` | Entry point, creates workbooks and holds custom functions |
| `Workbook` | `src/Calx/Workbook.ts` | Holds the sheets and names, and calculates them together |
| `Sheet` | `src/Calx/Sheet.ts` | Holds cells, variables and spill ranges |
| `Cell` | `src/Calx/Cell.ts` | Holds a value or formula, its type and its dependencies |
| Parser | `src/Calx/Parser/Chevrotain/` | Splits formulas into tokens, parses and evaluates them |
| Functions | `src/Calx/Formula/` | Formula.js, and our own lookup and matrix functions |
| `DependencyBuilder`, `DependencyTree` | `src/Calx/Workbook/` | Find dependencies and the order of calculation |
| `NameManager` | `src/Calx/Workbook/NameManager.ts` | Names for cells and ranges |
| `CalxElement` | `src/Calx/Workbook/CalxElement.ts` | Connects a workbook to a page |
| jQuery plugin | `src/jquery.calx.ts` | Connects a workbook to a page through jQuery |

## How a formula is calculated

1. `workbook.build()` reads each formula and records which cells it refers to, on all sheets.
2. `workbook.calculate()` calculates the cells in order, so a cell comes after the cells it depends on.
3. When a value changes, the cells that depend on it are marked and calculated again.
4. The sheet sends an event for each changed cell, and the page shows the new value.

## Differences from 2.x

- The workbook is the main object, not the sheet. This makes references between sheets reliable.
- The parser uses [Chevrotain](https://chevrotain.io/) instead of Jison, so no parser code has to be generated.
- The engine does not need jQuery or a page.

The 2.x code is kept in `legacy/`.
