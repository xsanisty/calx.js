import { Workbook } from '../../src/Calx/Workbook';

const load = (sheets: Record<string, Record<string, any>>) => Workbook.createFromData({
    sheets: Object.fromEntries(Object.entries(sheets).map(([name, cells]) => [name, { cells }]))
});

describe('Formulas before the cells they use', () => {
    test('can be loaded', () => {
        const workbook = load({ Sheet1: {
            A1: { formula: '=SUM(B1:B3)' }, A2: { formula: '=A1*B2' },
            B1: { value: 1 }, B2: { value: 2 }, B3: { formula: '=B2*2' }
        } });
        workbook.calculate();

        const sheet = workbook.getSheet('Sheet1');
        expect([sheet.getCell('A1').value, sheet.getCell('A2').value]).toEqual([7, 14]);
        expect(sheet.autoCalculate).toBe(true);
    });

    test('can refer to a sheet that is loaded later', () => {
        const workbook = load({
            Sheet1: { A1: { formula: '=Sheet2!A2+B1' }, B1: { value: 1 } },
            Sheet2: { A1: { value: 3 }, A2: { value: 4 } }
        });
        workbook.calculate();

        expect(workbook.getSheet('Sheet1').getCell('A1').value).toBe(5);
    });

    test.each([false, true])('follow cells that are created later, workbook built: %s', built => {
        const workbook = load({ Sheet1: {} });
        const sheet = workbook.getSheet('Sheet1');
        if (built) workbook.build();

        sheet.createCell('A1', { formula: '=SUM(B1:B3)' });
        [1, 2, 3].forEach(i => sheet.createCell('B' + i, { value: i }));
        expect(sheet.getCell('A1').value).toBe(6);

        sheet.getCell('B2').value = 10;
        expect(sheet.getCell('A1').value).toBe(14);
    });

    test('a cell with a value or formula still can\'t be created twice', () => {
        const sheet = load({ Sheet1: { A1: { value: 1 }, A2: { formula: '=A3' } } }).getSheet('Sheet1');
        sheet.getCell('A3').value = 5;

        ['A1', 'A2', 'A3'].forEach(address => {
            expect(() => sheet.createCell(address, { value: 2 })).toThrow('already exists');
        });
    });

    test('find a name or sheet that is added after they were calculated', () => {
        const workbook = load({ Sheet1: {
            A1: { formula: '=total+1' }, A2: { formula: '=Sheet2!A1+1' }, B1: { value: 4 }, B2: { value: 5 }
        } });
        const sheet = workbook.getSheet('Sheet1');
        workbook.calculate();
        expect([sheet.getCell('A1').value, sheet.getCell('A2').value]).toEqual(['#NAME?', '#REF!']);

        workbook.nameManager.define('total', 'Sheet1!B1');
        workbook.createSheet('Sheet2').createCell('A1', { value: 8 });
        workbook.calculate();
        expect([sheet.getCell('A1').value, sheet.getCell('A2').value]).toEqual([5, 9]);

        workbook.nameManager.define('total', 'Sheet1!B2');
        workbook.calculate();
        expect(sheet.getCell('A1').value).toBe(6);

        workbook.nameManager.remove('total');
        workbook.calculate();
        expect(sheet.getCell('A1').value).toBe('#NAME?');
    });

    test('a chain created backwards follows every change', () => {
        const sheet = load({ Sheet1: {} }).getSheet('Sheet1');
        sheet.createCell('A1', { formula: '=B1*2' });
        sheet.createCell('B1', { formula: '=C1*2' });
        sheet.createCell('C1', { value: 1 });
        expect(sheet.getCell('A1').value).toBe(4);

        sheet.getCell('B1').formula = '=D1*3';
        sheet.createCell('D1', { value: 5 });
        expect(sheet.getCell('A1').value).toBe(30);
        expect(Object.keys(sheet.getCell('C1').getDependents())).toEqual([]);
    });
});
