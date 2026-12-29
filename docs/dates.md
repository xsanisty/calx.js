# Dates

Calx.js stores dates like Excel does: as the number of days since 30 December 1899. For example, 1 January 2024 is 45292. This makes it possible to calculate with them.

## Dates in a page

A date input works without further settings:

```html
<input type="date" data-cell="A1" value="2024-01-15">
<input type="date" data-cell="A2" data-formula="A1+30" readonly>
```

## Dates in code

```typescript
import { Calx } from '@xsanisty/calxjs';

const workbook = Calx.createWorkbook();
const sheet = workbook.createSheet('Dates');

sheet.createCell('A1', { value: '2024-01-15', type: 'date' });
sheet.createCell('A2', { formula: '=A1+7', type: 'date' });
sheet.createCell('A3', { formula: '=YEAR(A1)' });

workbook.build();
workbook.calculate();

sheet.getCell('A2').value;              // 45313
sheet.getCell('A2').getFormattedDate(); // "2024-01-22"
sheet.getCell('A3').value;              // 2024
```

Set `type: 'date'` on a cell to use the date methods below. Without it, they return `null`.

| Cell method | Description |
|-------------|-------------|
| `getDateValue()` | The date as a `Date`, at midnight UTC |
| `getSerialDateValue()` | The date as a number |
| `getFormattedDate()` | The date as text, such as `2024-01-15` |
| `setDateValue(date)` | Set the date from a `Date`, using its local day |
| `setSerialDateValue(number)` | Set the date from a number |
| `isDate()` | Whether the type is `date`, `time` or `datetime` |

`setDateValue` and `setSerialDateValue` set the type to `date`. They throw an error if the date is not valid.

## Converting dates

`DateUtil` converts between numbers, text and `Date` objects:

```typescript
import { DateUtil } from '@xsanisty/calxjs';

DateUtil.fromComponents(2024, 1, 15); // 45306
DateUtil.fromISOString('2024-01-01'); // 45292
DateUtil.toISOString(45292);          // "2024-01-01"
DateUtil.serialToDate(45292);         // Date, 2024-01-01 at midnight UTC
DateUtil.toComponents(45292);         // { year: 2024, month: 1, day: 1, weekday: 1, ... }
DateUtil.isValidSerialDate(45292);    // true
```

`DateUtil.dateToSerial(date)` uses the UTC day of a `Date`. East of Greenwich, `new Date(2024, 0, 1)` is still 31 December in UTC, so create the date with `Date.UTC`:

```typescript
DateUtil.dateToSerial(new Date(Date.UTC(2024, 0, 1))); // 45292
```
