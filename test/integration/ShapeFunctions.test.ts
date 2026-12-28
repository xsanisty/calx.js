import { Calx } from '../../src/Calx';

describe('TRANSPOSE, ROWS and COLUMNS', () => {
    let workbook: any;
    let sheet: any;

    // A1:C3 is 1 2 3 / 4 5 6 / 7 8 9
    beforeEach(() => {
        workbook = Calx.createWorkbook();
        sheet = workbook.createSheet('S');
        ['A1', 'B1', 'C1', 'A2', 'B2', 'C2', 'A3', 'B3', 'C3'].forEach((address, i) => {
            sheet.createCell(address, { value: i + 1 });
        });
    });

    const calculate = (formula: string) => {
        sheet.createCell('F1', { formula });
        workbook.build();
        workbook.calculate();
    };
    const read = (rows: string[][]) => rows.map(row => row.map(address => sheet.getCellIfExists(address)?.value));

    test('a column becomes a row', () => {
        calculate('=TRANSPOSE(A1:A3)');
        expect(read([['F1', 'G1', 'H1']])).toEqual([[1, 4, 7]]);
        expect(sheet.getCellIfExists('F2')).toBeNull();
    });

    test('a row becomes a column', () => {
        calculate('=TRANSPOSE(A1:C1)');
        expect(read([['F1'], ['F2'], ['F3']])).toEqual([[1], [2], [3]]);
        expect(sheet.getCellIfExists('G1')).toBeNull();
    });

    test.each(['TRANSPOSE(A1:C2)', 'TRANSPOSE({1,2,3;4,5,6})', 'TRANSPOSE(Table)', 'TRANSPOSE(S!A1:C2)'])('%s', formula => {
        workbook.nameManager.define('Table', 'S!A1:C2');
        calculate(formula);
        expect(read([['F1', 'G1'], ['F2', 'G2'], ['F3', 'G3']])).toEqual([[1, 4], [2, 5], [3, 6]]);
    });

    test('follows changes, also in cells that use the result', () => {
        sheet.createCell('J1', { formula: 'H1*10' });
        calculate('=TRANSPOSE(A1:A3)');
        sheet.getCell('A3').value = 70;
        expect(sheet.getCellValue('H1')).toBe(70);
        expect(sheet.getCellValue('J1')).toBe(700);
    });

    test('is blocked by a cell in the way', () => {
        sheet.createCell('G1', { value: 'taken', type: 'text' });
        calculate('=TRANSPOSE(A1:A3)');
        expect(sheet.getCellValue('F1')).toBe('#SPILL!');
        expect(sheet.getCellValue('G1')).toBe('taken');
    });

    test.each([
        ['SUM(TRANSPOSE(A1:C2))', 21],
        ['SUM(A1:C1*TRANSPOSE(A1:A3))', 30],
        ['INDEX(TRANSPOSE(A1:C2), 3, 1)', 3],
        ['TRANSPOSE(B2)', 5],
        ['TRANSPOSE(B2:B2)+1', 6],
        ['TRANSPOSE(1/0)', '#DIV/0!'],
        ['ROWS(A1:B3)', 3],
        ['COLUMNS(A1:B3)', 2],
        ['COLUMNS(A1:C1)', 3],
        ['ROWS(TRANSPOSE(A1:C1))', 3],
        ['ROWS({1,2;3,4;5,6})', 3],
        ['ROWS(A1)+COLUMNS(A1)', 2]
    ])('%s is %s', (formula, expected) => {
        calculate(formula);
        expect(sheet.getCellValue('F1')).toBe(expected);
    });

    test('transposing twice gives the original', () => {
        calculate('=TRANSPOSE(TRANSPOSE(A1:C2))');
        expect(read([['F1', 'G1', 'H1'], ['F2', 'G2', 'H2']])).toEqual([[1, 2, 3], [4, 5, 6]]);
    });
});
