# Migrating from 2.x

`data-cell`, `data-formula` and `$('#form').calx()` work as before. Check your code for the changes below.

Version 3 does not support Internet Explorer.

## Formats

`data-format` takes the name of a [formatter](formatters.md). Numeral patterns such as `0,0[.]00` are no longer supported. Use a built-in formatter or register your own.

## Plugin methods

| 2.x | 3 |
|-----|---|
| `setValue` | `setCellValue` |
| `registerFunction` | `$.calx.registerFunction` |
| `registerVariable` | The `variables` option, or `data-var` |
| `refresh` | `update` to follow added and removed elements, or `calx()` again to start over |
| `evaluate` | `getSheet` and then `eval(formula)` |
| `reset`, `getFormula`, `getUtility` | Removed |

## Sheets that refer to each other

Select the elements together, so they share one workbook. Both `Sales!A1` and the 2.x form `#Sales!A1` work in formulas.

```javascript
$('#Sales, #Tax').calx();
```

Elements that are set up separately have separate workbooks and cannot refer to each other.

## Results that differ

See "Check when upgrading" in the [changelog](../CHANGELOG.md) for formulas that changed after 3.0.1.

The 2.x documentation is still available at [xsanisty.com/project/calx2](https://www.xsanisty.com/project/calx2/).
