import { Calx } from '../../src/Calx';
import { determinant, inverse, multiply } from '../../src/Calx/Formula/Matrix';

describe('MMULT, MDETERM and MINVERSE', () => {
    let workbook: any;
    let sheet: any;

    // A1:B2 is 4 7 / 2 6, C1 is text, C2 is an error, row 3 is blank
    beforeEach(() => {
        workbook = Calx.createWorkbook();
        sheet = workbook.createSheet('S');
        sheet.createCell('A1', { value: 4 });
        sheet.createCell('B1', { value: 7 });
        sheet.createCell('A2', { value: 2 });
        sheet.createCell('B2', { value: 6 });
        sheet.createCell('C1', { value: 'text', type: 'text' });
        sheet.createCell('C2', { formula: '1/0' });
    });

    const calculate = (formula: string) => {
        sheet.createCell('F1', { formula });
        workbook.build();
        workbook.calculate();
        return sheet.getCellValue('F1');
    };
    const read = (addresses: string[]) => addresses.map(address => sheet.getCellIfExists(address)?.value);

    test.each([
        ['MDETERM(A1:B2)', 10],
        ['MDETERM(5)', 5],
        ['MDETERM({1,2;3,4})', -2],
        ['MDETERM({1,2,3;4,5,6;7,8,9})', 0],
        ['MDETERM({0,1;1,0})', -1],
        ['MDETERM({3,6,1;1,1,0;3,10,2})', 1],
        ['MMULT({1,2,3},{4;5;6})', 32],
        ['SUM(MMULT(A1:B2,A1:B2))', 170],
        ['MDETERM(MMULT(A1:B2,TRANSPOSE(A1:B2)))', 100],
        ['MINVERSE(4)', 0.25],
        ['MINVERSE({1,2;2,4})', '#NUM!'],
        ['MINVERSE({1,2,3;4,5,6;7,8,9})', '#NUM!'],
        ['MINVERSE({0.1,0.2;0.3,0.6})', '#NUM!'],
        // Wrong sizes, text and errors
        ['MDETERM(A1:B1)', '#VALUE!'],
        ['MINVERSE(A1:A2)', '#VALUE!'],
        ['MMULT(A1:B2,{1,2,3})', '#VALUE!'],
        ['MMULT(A1:B2)', '#VALUE!'],
        ['MDETERM(B1:C1)', '#VALUE!'],
        ['MMULT(C1,2)', '#VALUE!'],
        // Blank cells are 0, like in other functions
        ['MDETERM(A2:B3)', 0],
        ['SUM(MMULT(A1:B2,A2:B3))', 48],
        ['MDETERM(B1:C2)', '#DIV/0!']
    ])('%s is %s', (formula, expected) => {
        expect(calculate(formula)).toBe(expected);
    });

    test('results spill, and follow changes', () => {
        calculate('=MMULT(A1:B2,{1,0,2;0,1,1})');
        expect(read(['F1', 'G1', 'H1', 'F2', 'G2', 'H2'])).toEqual([4, 7, 15, 2, 6, 10]);
        sheet.getCell('B1').value = 1;
        expect(read(['F1', 'G1', 'H1'])).toEqual([4, 1, 9]);
    });

    test('solves equations, with a named range', () => {
        workbook.nameManager.define('Factors', 'S!A1:B2');
        // 4x + 7y = 29 and 2x + 6y = 22
        calculate('=MMULT(MINVERSE(Factors),{29;22})');
        const [x, y] = read(['F1', 'F2']);
        expect(x).toBeCloseTo(2, 12);
        expect(y).toBeCloseTo(3, 12);
    });

    test('custom functions with the same name come first', () => {
        Calx.setFormula('MMULT', (list: any[]) => list.length);
        try {
            expect(calculate('=MMULT(A1:B2)')).toBe(4);
        } finally {
            Calx.setFormula('MMULT', undefined as any);
        }
    });

    test('a matrix times its inverse is the identity', () => {
        let seed = 7;
        const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 20 - 10;

        for (let size = 1; size <= 12; size++) {
            const matrix = Array.from({ length: size }, () => Array.from({ length: size }, random));
            const copy = JSON.parse(JSON.stringify(matrix));
            multiply(matrix, inverse(matrix)).forEach((row: number[], r: number) =>
                row.forEach((value, c) => expect(value).toBeCloseTo(r === c ? 1 : 0, 8))
            );
            expect(determinant(matrix) * determinant(inverse(matrix))).toBeCloseTo(1, 8);
            expect(matrix).toEqual(copy);
        }
    });

    test('very small and very different numbers are not taken for rounding errors', () => {
        expect(inverse([[1, 0], [0, 1e-20]])[1][1]).toBeCloseTo(1e20, -8);
        expect(determinant([[1, 1e-20], [1, 2e-20]])).toBeCloseTo(1e-20, 30);
        expect(inverse([[1e-9, 0], [0, 1e9]])[0][0]).toBeCloseTo(1e9, 0);
    });
});
