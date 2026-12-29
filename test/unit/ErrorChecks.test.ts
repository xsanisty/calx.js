import { Calx } from '../../src/Calx';

describe('ISERROR, ISERR and ISNA', () => {
    const run = (formula: string) => {
        const workbook = Calx.createWorkbook();
        const sheet = workbook.createSheet('S');
        sheet.createCell('A1', { formula: '=1/0' });
        sheet.createCell('A2', { formula: '=NA()' });
        sheet.createCell('A3', { value: 5 });
        sheet.createCell('A4', { formula: '=A2' });
        sheet.createCell('A5', { value: '#TODO' });
        sheet.createCell('B1', { formula });
        workbook.build();
        workbook.calculate();
        return sheet;
    };

    test.each([
        // value, ISERROR, ISERR, ISNA
        ['1/0', true, true, false],
        ['A1', true, true, false],
        ['A1+1', true, true, false],
        ['A1>0', true, true, false],
        ['NA()', true, false, true],
        ['A2', true, false, true],
        ['A4', true, false, true],
        ['A2+1', true, false, true],
        ['-A2', true, false, true],
        ['A2*A3', true, false, true],
        ['A3', false, false, false],
        ['A5', false, false, false],
        ['Z9', false, false, false],
        ['"text"', false, false, false]
    ])('%s', (value, isError, isErr, isNA) => {
        expect(run(`=ISERROR(${value})`).getCell('B1').value).toBe(isError);
        expect(run(`=ISERR(${value})`).getCell('B1').value).toBe(isErr);
        expect(run(`=ISNA(${value})`).getCell('B1').value).toBe(isNA);
    });

    test('guard a formula', () => {
        expect(run('=IF(ISERROR(A1), 0, A1)').getCell('B1').value).toBe(0);
        expect(run('=IF(ISERROR(A3), 0, A3)').getCell('B1').value).toBe(5);
    });

    test('check each cell of a range', () => {
        const sheet = run('=ISERROR(A1:A3)');
        expect(['B1', 'B2', 'B3'].map(address => sheet.getCellValue(address))).toEqual([true, true, false]);
    });
});
