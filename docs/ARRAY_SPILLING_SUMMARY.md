# Array formulas and spilling

A formula that returns more than one value writes the extra values into the neighbouring cells. The cell holding the formula is the anchor, and the cells it fills are its spill range.

```typescript
sheet.createCell('A1', { formula: '=SEQUENCE(3)' });
workbook.build();
workbook.calculate();

sheet.getCell('A1').value;    // 1 (anchor)
sheet.getCell('A3').value;    // 3 (spilled)
sheet.getSpillRange('A1');    // "A1:A3"
sheet.findSpillAnchor('A3');  // "A1"
```

## Supported syntax

| Syntax | Example |
|--------|---------|
| Array constants | `={1,2,3}` for a row, `={1;2;3}` for a column |
| Element-wise operators | `=A1:A3*2` |
| Array conditions | `=IF(A1:A3>1, "yes", "no")` |
| Spill operator | `=SUM(A1#)` reads the whole spill range of `A1` |
| Array functions | `SEQUENCE`, `FILTER`, `SORT`, `UNIQUE` |

`A1#` returns `#REF!` if `A1` has no spill range. When two arrays differ in size, elements without a counterpart become `#N/A`.

## Blocked ranges

The anchor shows `#SPILL!`, and nothing is written, if a cell in the target range:

- has a formula,
- has a value, or
- is filled by another anchor.

The formula is tried again when the blocking cell is cleared.

## Recalculation

- The spill range grows and shrinks with the result. Cells no longer covered are emptied.
- Cells that depend on a spilled cell are recalculated when its value changes.
- Writing a value or formula into a spilled cell takes that cell over, so the anchor becomes blocked.
- `exportJSON()` skips cells spilled by a formula. They are recreated when the workbook is loaded and calculated.

## API

```typescript
// Sheet
sheet.spill(anchorAddress: string, values: any[][]): boolean
sheet.clearSpillResults(anchorAddress: string): void
sheet.getSpillRange(anchorAddress: string): string | null
sheet.findSpillAnchor(address: string): string | null

// Cell
cell.isArrayAnchor(): boolean
cell.isSpillResult(): boolean
cell.isSpilledByFormula(): boolean
cell.getSpillRange(): string | undefined
cell.getSpillAnchor(): string | null
```

`sheet.spill()` writes values without a formula and returns `false` if the range is blocked.

## Source and tests

- `src/Calx/Cell.ts`: spilling and spill ownership
- `src/Calx/Sheet.ts`: spill ranges and the public methods
- `src/Calx/Workbook/Recalculation.ts`: calculation order
- `test/integration/ArraySpilling.test.ts`, `ArrayFormula.test.ts` and `ArrayRecalculation.test.ts`
