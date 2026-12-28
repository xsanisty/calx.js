import { Calx } from '../../src/Calx';

describe('XLOOKUP, XMATCH and RANK', () => {
    let workbook: any;
    let sheet: any;

    beforeEach(() => {
        workbook = Calx.createWorkbook();
        sheet = workbook.createSheet('S');
        const rows = [['Apple', 10, 1.5], ['Banana', 20, 0.5], ['Cherry', 30, 4], ['Banana', 40, 0.7], ['5*', 20, 9]];
        rows.forEach(([name, amount, price], i) => {
            sheet.createCell(`A${i + 1}`, { value: name, type: 'text' });
            sheet.createCell(`B${i + 1}`, { value: amount });
            sheet.createCell(`C${i + 1}`, { value: price });
        });
    });

    const calculate = (formula: string) => {
        sheet.createCell('F1', { formula });
        workbook.build();
        workbook.calculate();
        return sheet.getCellValue('F1');
    };
    const read = (addresses: string[]) => addresses.map(address => sheet.getCellIfExists(address)?.value);

    test.each([
        // Basic
        ['XLOOKUP("Cherry",A1:A5,B1:B5)', 30],
        ['XLOOKUP("cherry",A1:A5,B1:B5)', 30],
        ['XLOOKUP(30,B1:B5,A1:A5)', 'Cherry'],
        ['XLOOKUP("Kiwi",A1:A5,B1:B5)', '#N/A'],
        ['XLOOKUP("Kiwi",A1:A5,B1:B5,"none")', 'none'],
        ['XLOOKUP("30",B1:B5,A1:A5)', '#N/A'],
        // Next smaller, next larger
        ['XLOOKUP(29,B1:B5,A1:A5,"none",-1)', 'Banana'],
        ['XLOOKUP(29,B1:B5,A1:A5,"none",1)', 'Cherry'],
        ['XLOOKUP(5,B1:B5,A1:A5,"none",-1)', 'none'],
        ['XLOOKUP(50,B1:B5,A1:A5,"none",1)', 'none'],
        // Wildcards
        ['XLOOKUP("Ch*",A1:A5,B1:B5,0,2)', 30],
        ['XLOOKUP("?pple",A1:A5,B1:B5,0,2)', 10],
        ['XLOOKUP("5~*",A1:A5,C1:C5,0,2)', 9],
        ['XLOOKUP("Ch*",A1:A5,B1:B5)', '#N/A'],
        // Last match
        ['XLOOKUP("Banana",A1:A5,B1:B5,0,0,1)', 20],
        ['XLOOKUP("Banana",A1:A5,B1:B5,0,0,-1)', 40],
        // Rows, constants and other formulas
        ['XLOOKUP("b",{"a","b","c"},{1,2,3})', 2],
        ['XLOOKUP(10,B1:C1,B2:C2)', 20],
        ['XLOOKUP("Apple",A1:A5,B1:B5)*2', 20],
        ['SUM(XLOOKUP("Cherry",A1:A5,B1:C5))', 34],
        // Errors
        ['XLOOKUP(1/0,A1:A5,B1:B5)', '#DIV/0!'],
        ['XLOOKUP("Apple",A1:A5,B1:B4)', '#VALUE!'],
        ['XLOOKUP("Apple",A1:B5,B1:B5)', '#VALUE!'],
        ['XLOOKUP("Apple",A1:A5,B1:B5,0,7)', '#VALUE!'],

        ['XMATCH("Cherry",A1:A5)', 3],
        ['XMATCH("Banana",A1:A5,0,-1)', 4],
        ['XMATCH(25,B1:B5,1)', 3],
        ['XMATCH("Kiwi",A1:A5)', '#N/A'],
        ['INDEX(B1:B5,XMATCH("Cherry",A1:A5))', 30],

        ['RANK(40,B1:B5)', 1],
        ['RANK(B2,B1:B5)', 3],
        ['RANK(B2,B1:B5,1)', 2],
        ['RANK(10,B1:B5,0)', 5],
        ['RANK(11,B1:B5)', '#N/A'],
        ['RANK.EQ(B2,B1:B5)', 3],
        ['RANK.AVG(B2,B1:B5)', 3.5],
        ['RANK.AVG(B2,B1:B5,1)', 2.5],

        // Other functions with a dot in the name
        ['ROUND(STDEV.P({1,2,3,4}),4)', 1.118],
        ['ROUND(STDEV.S({1,2,3,4}),4)', 1.291]
    ])('%s is %s', (formula, expected) => {
        expect(calculate(formula)).toBe(expected);
    });

    test('returns a whole row, or a whole column', () => {
        calculate('=XLOOKUP("Cherry",A1:A5,A1:C5)');
        expect(read(['F1', 'G1', 'H1', 'F2'])).toEqual(['Cherry', 30, 4, undefined]);

        sheet.createCell('F4', { formula: 'XLOOKUP(20,B2:C2,B1:C3)' });
        workbook.build();
        workbook.calculate();
        expect(read(['F4', 'F5', 'F6', 'G4'])).toEqual([10, 20, 30, undefined]);
    });

    test('looks up and ranks a list of values', () => {
        calculate('=XLOOKUP(A3:A5,A1:A5,C1:C5)');
        expect(read(['F1', 'F2', 'F3'])).toEqual([4, 0.5, 9]);

        sheet.createCell('H1', { formula: 'RANK(B1:B5,B1:B5)' });
        workbook.build();
        workbook.calculate();
        expect(read(['H1', 'H2', 'H3', 'H4', 'H5'])).toEqual([5, 3, 2, 1, 3]);
    });

    test('follows changes', () => {
        calculate('=XLOOKUP("Cherry",A1:A5,B1:B5)+RANK(B1,B1:B5)');
        sheet.getCell('B3').value = 5;
        expect(sheet.getCellValue('F1')).toBe(9);
    });

    test('works with other sheets and named ranges', () => {
        const other = workbook.createSheet('Other');
        workbook.nameManager.define('fruits', 'S!A1:A5');
        workbook.nameManager.define('amounts', 'S!B1:B5');
        other.createCell('A1', { formula: 'XLOOKUP("Cherry",S!A1:A5,S!B1:B5)' });
        other.createCell('A2', { formula: 'XLOOKUP("Cherry",fruits,amounts)' });
        other.createCell('A3', { formula: 'RANK(30,amounts)' });
        workbook.build();
        workbook.calculate();
        const results = () => ['A1', 'A2', 'A3'].map(address => other.getCellValue(address));
        expect(results()).toEqual([30, 30, 2]);

        sheet.getCell('B4').value = 25;
        sheet.getCell('B3').value = 35;
        expect(results()).toEqual([35, 35, '#N/A']);
    });

    test('custom functions with the same name come first', () => {
        Calx.setFormula('XLOOKUP', (value: string, list: any[]) => `${value} ${list.length}`);
        Calx.setFormula('TRANSPOSE', (list: any[]) => list.length);
        try {
            expect(calculate('=XLOOKUP("mine",A1:A5)&TRANSPOSE(A1:A3)')).toBe('mine 53');
        } finally {
            Calx.setFormula('XLOOKUP', undefined as any);
            Calx.setFormula('TRANSPOSE', undefined as any);
        }
    });
});
