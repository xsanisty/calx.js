import { Calx } from '../../src/Calx';

describe('Comparing text', () => {
    test.each([
        ['"Red"="red"', true],
        ['"Red"<>"red"', false],
        ['"Red"="blue"', false],
        ['"Red"<>"blue"', true],
        ['A1=A2', true],
        ['A1<>A2', false],
        ['IF(A1="GREEN","yes","no")', 'yes'],
        ['IFS(A1="x",1,A1="green",2)', 2],
        ['"É"="é"', true],
        // The order fits with it
        ['"a"<="A"', true],
        ['"a">="A"', true],
        ['"a">"A"', false],
        ['"a"<"B"', true],
        ['"B">"a"', true],
        // EXACT does look at case
        ['EXACT("Red","red")', false],
        ['EXACT("Red","Red")', true],
        // Other types are as before
        ['1="1"', false],
        ['1<>"1"', true],
        ['1=1', true],
        ['TRUE=TRUE', true],
        ['1/0="a"', '#DIV/0!']
    ])('%s is %s', (formula, expected) => {
        const workbook = Calx.createWorkbook();
        const sheet = workbook.createSheet('S');
        sheet.createCell('A1', { value: 'Green', type: 'text' } as any);
        sheet.createCell('A2', { value: 'green', type: 'text' } as any);
        sheet.createCell('B1', { formula });
        workbook.build();
        workbook.calculate();
        expect(sheet.getCellValue('B1')).toBe(expected);
    });

    test('filters and counts a range', () => {
        const workbook = Calx.createWorkbook();
        const sheet = workbook.createSheet('S');
        ['Red', 'blue', 'RED'].forEach((value, i) => sheet.createCell(`A${i + 1}`, { value, type: 'text' } as any));
        sheet.createCell('B1', { formula: 'SUM(IF(A1:A3="red",1,0))' });
        sheet.createCell('C1', { formula: 'FILTER(A1:A3,A1:A3="red")' });
        workbook.build();
        workbook.calculate();
        expect(['B1', 'C1', 'C2'].map(address => sheet.getCellValue(address))).toEqual([2, 'Red', 'RED']);
    });
});
