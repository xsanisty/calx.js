# Testing

The tests use Jest.

| Command | Description |
|---------|-------------|
| `npm test` | Run all tests |
| `npm run test:watch` | Run tests when files change |
| `npm run test:coverage` | Write a coverage report to `coverage/` |
| `npm run test:performance` | Run the performance tests |
| `npm test -- test/unit/Range.test.ts` | Run one file |
| `npm test -- -t "part of the name"` | Run tests by name |

The performance tests measure time, so they can fail when the computer is busy.

## Writing a test

Put tests of one class in `test/unit/`, and tests of several parts together in `test/integration/`:

```typescript
import { Calx } from '../../src/Calx';

test('recalculates when a value changes', () => {
    const workbook = Calx.createWorkbook();
    const sheet = workbook.createSheet('Sheet1');

    sheet.createCell('A1', { value: 10 });
    sheet.createCell('A2', { formula: '=A1*2' });
    workbook.build();
    workbook.calculate();

    sheet.getCell('A1').value = 15;

    expect(sheet.getCell('A2').value).toBe(30);
});
```

GitHub runs all tests on Node.js 20, 22 and 24 for every pull request.
