import { Calx } from '../../src/Calx';

describe('Errors in IF and IFS conditions', () => {
    const run = (formula: string) => {
        const workbook = Calx.createWorkbook();
        const sheet = workbook.createSheet('S');
        sheet.createCell('A1', { formula: '=1/0' });
        sheet.createCell('A2', { value: 5 });
        sheet.createCell('B1', { formula });
        workbook.build();
        workbook.calculate();
        const value = sheet.getCell('B1').value;
        return value instanceof Error ? value.message : value;
    };

    test.each([
        ['=IF(1/0, 1, 2)', '#DIV/0!'],
        ['=IF(1/0, 1)', '#DIV/0!'],
        ['=IF(A1, 1, 2)', '#DIV/0!'],
        ['=IF(A1>0, 1, 2)', '#DIV/0!'],
        ['=IF(A1=0, 1, 2)', '#DIV/0!'],
        ['=IF(0<A1, 1, 2)', '#DIV/0!'],
        ['=IF(NA(), 1, 2)', '#N/A'],
        ['=IF(NA()>0, 1, 2)', '#N/A'],
        ['=IF(TRUE, IF(1/0, 1, 2), 3)', '#DIV/0!'],
        ['=IFS(1/0, 1, TRUE, 2)', '#DIV/0!'],
        ['=IFS(A1>0, 1, TRUE, 2)', '#DIV/0!'],
        ['=IFS(FALSE, 1, NA(), 2, TRUE, 3)', '#N/A']
    ])('%s gives %s', (formula, expected) => {
        expect(run(formula)).toBe(expected);
    });

    test.each([
        // Conditions after a true one are not evaluated
        ['=IFS(A2>0, 1, 1/0, 2)', 1],
        ['=IFERROR(IF(1/0, 1, 2), 9)', 9],
        ['=IFERROR(IFS(1/0, 1, TRUE, 2), 9)', 9],
        ['=IF("#TODO"="#TODO", 1, 2)', 1],
        ['=IFERROR(IF(A1>0, 1, 2), 9)', 9],
        ['=IF("text", 1, 2)', 1],
        ['=IF("#1 seller", 1, 2)', 1]
    ])('%s still gives %s', (formula, expected) => {
        expect(run(formula)).toBe(expected);
    });

    test('an array condition gives the error for that element only', () => {
        const workbook = Calx.createWorkbook();
        const sheet = workbook.createSheet('S');
        sheet.createCell('A1', { formula: '=1/0' });
        sheet.createCell('A2', { value: 5 });
        sheet.createCell('B1', { formula: '=IF(A1:A2>0, 1, 2)' });
        workbook.build();
        workbook.calculate();
        expect(sheet.getCellValue('B1')).toBe('#DIV/0!');
        expect(sheet.getCellValue('B2')).toBe(1);
    });
});
