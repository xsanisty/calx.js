import { Workbook } from '../../src/Calx/Workbook';

function results(formulas: string[]) {
    const cells: Record<string, any> = {};
    formulas.forEach((formula, i) => { cells['A' + (i + 1)] = { formula }; });
    const workbook = Workbook.createFromData({ sheets: { Sheet1: { cells } } });
    workbook.build();
    workbook.calculate();
    return formulas.map((_, i) => workbook.getSheet('Sheet1').getCell('A' + (i + 1)).value);
}

describe('Formulas with a text as result', () => {
    test.each([
        ['30 & " years"', '30 years'],
        ['TEXT(1234.5, "#,##0.00")', '1,234.50'],
        ['TEXT(1.5, "0.00")', '1.50'],
        ['"2027-01-31"', '2027-01-31'],
        ['"50%"', '50%'],
        ['"007"', '007']
    ])('%s keeps the whole text', (formula, expected) => {
        expect(results([formula])[0]).toBe(expected);
    });

    test('a text with only a number is a number', () => {
        expect(results(['LEFT("10 m", 2)', 'A1 * 2', 'A1 + 1', '"-2.5"'])).toEqual([10, 20, 11, -2.5]);
    });

    test('other formulas get the whole text', () => {
        expect(results(['30 & " years"', '"After " & A1', 'LEN(A1)'])).toEqual(['30 years', 'After 30 years', 8]);
    });

    test('a numeric text can be calculated with', () => {
        expect(results(['TEXT(1.5, "0.00")', 'A1 + 1', '1 + A1', 'A1 * 2', 'SUM(A1, 1)'])).toEqual(['1.50', 2.5, 2.5, 3, 2.5]);
    });

    test('text in the cells of an array formula is kept too', () => {
        const workbook = Workbook.createFromData({ sheets: { Sheet1: { cells: {
            A1: { value: 1 }, A2: { value: 2 }, B1: { formula: 'A1:A2 & " years"' }
        } } } });
        workbook.build();
        workbook.calculate();
        const sheet = workbook.getSheet('Sheet1');
        expect([sheet.getCell('B1').value, sheet.getCell('B2').value]).toEqual(['1 years', '2 years']);
    });

    test('+ adds and never joins texts, that is what & is for', () => {
        expect(results(['"a" + 1', '"Hello " + "world"', '"10" + "5"', '"" + 1', '"Hello " & "world"', '10 & 5']))
            .toEqual(['#VALUE!', '#VALUE!', 15, 1, 'Hello world', 105]);
    });

    test('other calculations with a text are an error too', () => {
        expect(results(['"a" - 1', '"a" * 2', '"a" / 2', '"a" ^ 2', '-"a"', '-"5"', 'IFERROR("a" + 1, 0)', '1 / 0 + "a"']))
            .toEqual(['#VALUE!', '#VALUE!', '#VALUE!', '#VALUE!', '#VALUE!', -5, 0, '#DIV/0!']);
    });
});
