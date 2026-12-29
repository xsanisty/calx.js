import { Calx } from '../../src/Calx';

describe('SWITCH', () => {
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
        [1, 2, 3].forEach((value, i) => sheet.createCell(`A${i + 1}`, { value }));
        sheet.createCell('B1', { formula: '1/0' });
        sheet.createCell('B2', { formula: 'NA()' });
    });

    afterEach(() => Calx.setFormula('TRACK', undefined as any));

    const calculate = (formula: string) => {
        sheet.createCell('F1', { formula });
        workbook.build();
        workbook.calculate();
        const value = sheet.getCellValue('F1');
        return value instanceof Error ? value.message : value;
    };

    test.each([
        ['SWITCH(A2,1,"one",2,"two","other")', 'two'],
        ['SWITCH(9,1,"one",2,"two","other")', 'other'],
        ['SWITCH(9,1,"one",2,"two")', '#N/A'],
        ['SWITCH("Red","red",1,2)', 1],
        ['SWITCH("1",1,"number","1","text")', 'text'],
        ['SWITCH(TRUE,A1>5,"high",A1>0,"low")', 'low'],
        ['SUM(SWITCH(1,1,A1:A3))', 6],
        ['SWITCH(A2:A2,2,"two","other")', 'two'],

        // The default can be any expression
        ['SWITCH(9,1,"one",A2*2+1)', 5],
        ['SWITCH(9,1,"one",SUM(A1:A3,4))', 10],
        ['SWITCH(9,1,"one",SWITCH(2,1,"a",2,IF(A1>0,"b","c")))', 'b'],
        ['SWITCH(A1+1,A1*2,A3*2,A3,1)', 6],

        // Errors
        ['SWITCH(1/0,1,2,3)', '#DIV/0!'],
        ['SWITCH(B1,1,2,3)', '#DIV/0!'],
        ['SWITCH(B2,1,2,3)', '#N/A'],
        ['SWITCH(1,B1,2,1,3)', '#DIV/0!'],
        ['SWITCH(1,1,3,B1,2)', 3],
        ['SWITCH(1,1,3,1/0)', 3],
        ['IFERROR(SWITCH(1/0,1,2,3),9)', 9]
    ])('%s is %s', (formula, expected) => {
        expect(calculate(formula)).toBe(expected);
    });

    test('only evaluates what it needs', () => {
        calculate('=SWITCH(2,TRACK(1),TRACK("a"),TRACK(2),TRACK("b"),TRACK(3),TRACK("c"),TRACK("d"))');
        expect([...new Set(evaluated)]).toEqual([1, 2, 'b']);
    });

    test('arrays give a result for each element', () => {
        calculate('=SWITCH(A1:A3,1,"one",3,"three")');
        expect(['F1', 'F2', 'F3'].map(address => sheet.getCellValue(address))).toEqual(['one', '#N/A', 'three']);
    });
});
