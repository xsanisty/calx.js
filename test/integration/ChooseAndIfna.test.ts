import { Calx } from '../../src/Calx';

describe('CHOOSE and IFNA', () => {
    let workbook: any;
    let sheet: any;
    let evaluated: any[];

    beforeEach(() => {
        evaluated = [];
        Calx.setFormula('TRACK', (value: any) => {
            evaluated.push(value);
            return value;
        });
        workbook = Calx.createWorkbook();
        sheet = workbook.createSheet('S');
        [1, 2, 3].forEach((value, i) => {
            sheet.createCell(`A${i + 1}`, { value });
            sheet.createCell(`B${i + 1}`, { value: value * 10 });
        });
        sheet.createCell('C1', { formula: 'NA()' });
        sheet.createCell('C2', { formula: '1/0' });
    });

    afterEach(() => Calx.setFormula('TRACK', undefined as any));

    const calculate = (formula: string) => {
        sheet.createCell('F1', { formula });
        workbook.build();
        workbook.calculate();
        const value = sheet.getCellValue('F1');
        return value instanceof Error ? value.message : value;
    };
    const read = (addresses: string[]) => addresses.map(address => sheet.getCellIfExists(address)?.value);

    test.each([
        ['CHOOSE(2,"a","b","c")', 'b'],
        ['CHOOSE(1,5,1/0)', 5],
        ['CHOOSE(2,5,1/0)', '#DIV/0!'],
        ['CHOOSE(2.9,1,2,3)', 2],
        ['CHOOSE("2",1,2)', 2],
        ['CHOOSE(TRUE,7)', 7],
        ['CHOOSE(A2:A2,1,2)', 2],
        ['CHOOSE("x",1,2)', '#VALUE!'],
        ['CHOOSE("",1,2)', '#VALUE!'],
        ['CHOOSE(0,1)', '#VALUE!'],
        ['CHOOSE(-1,1)', '#VALUE!'],
        ['CHOOSE(3,1,2)', '#VALUE!'],
        ['CHOOSE(1/0,1)', '#DIV/0!'],
        ['CHOOSE(C1,1)', '#N/A'],
        ['SUM(CHOOSE(2,A1:A3,B1:B3))', 60],
        ['VLOOKUP(20,CHOOSE({1,2},B1:B3,A1:A3),2,FALSE)', 2],

        ['IFNA(C1,9)', 9],
        ['IFNA(NA(),9)', 9],
        ['IFNA(XLOOKUP(9,A1:A3,B1:B3),"none")', 'none'],
        ['IFNA(MATCH(9,A1:A3,0),"none")', 'none'],
        ['IFNA(VLOOKUP(9,A1:B3,2,FALSE),"none")', 'none'],
        ['IFNA(C2,9)', '#DIV/0!'],
        ['IFNA(5,1/0)', 5],
        ['IFNA(NA(),1/0)', '#DIV/0!'],
        ['SUM(IFNA(A1:A3,0))', 6]
    ])('%s is %s', (formula, expected) => {
        expect(calculate(formula)).toBe(expected);
    });

    test.each([
        ['CHOOSE(2,TRACK(1),TRACK(2),TRACK(3))', [2]],
        ['CHOOSE(9,TRACK(1),TRACK(2))', []],
        ['CHOOSE({3;1;3},TRACK(1),TRACK(2),TRACK(3))', [1, 3]],
        ['IFNA(5,TRACK(9))', []],
        ['IFNA(1/0,TRACK(9))', []],
        ['IFNA(A1:A3,TRACK(9))', []],
        ['IFNA(NA(),TRACK(9))', [9]]
    ])('%s only evaluates what it needs', (formula, expected) => {
        calculate(formula);
        expect([...new Set(evaluated)]).toEqual(expected);
    });

    test('arrays give a result for each element', () => {
        calculate('=CHOOSE({2;1;5},"a","b")');
        expect(read(['F1', 'F2', 'F3'])).toEqual(['b', 'a', '#VALUE!']);

        sheet.createCell('H1', { formula: 'IFNA(XLOOKUP({1;9;3},A1:A3,B1:B3),"none")' });
        workbook.build();
        workbook.calculate();
        expect(read(['H1', 'H2', 'H3'])).toEqual([10, 'none', 30]);
    });

    test('follows changes in values that were not needed before', () => {
        expect(calculate('=CHOOSE(A1,B1,B2)+IFNA(XLOOKUP(A3,A1:A2,B1:B2),B3)')).toBe(40);
        sheet.getCell('B2').value = 21;
        sheet.getCell('A1').value = 2;
        expect(sheet.getCellValue('F1')).toBe(51);
        sheet.getCell('B2').value = 22;
        expect(sheet.getCellValue('F1')).toBe(52);
        sheet.getCell('A3').value = 2;
        // A1 is 2 as well, the first match is B1
        expect(sheet.getCellValue('F1')).toBe(32);
    });

    test('custom functions with the same name come first', () => {
        Calx.setFormula('CHOOSE', (...args: any[]) => args.length);
        try {
            expect(calculate('=CHOOSE(1,2,3)')).toBe(3);
        } finally {
            Calx.setFormula('CHOOSE', undefined as any);
        }
    });
});
