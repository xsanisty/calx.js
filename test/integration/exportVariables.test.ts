import { Calx } from '../../src/Calx';

describe('exportJSON with variables', () => {
    const reload = (workbook: any) => {
        const copy: any = Calx.createWorkbookFromData(JSON.parse(JSON.stringify(workbook.exportJSON())));
        copy.build();
        copy.calculate();
        return copy;
    };

    test('data-var names are exported, and work in the copy', () => {
        document.body.innerHTML = `<div id="S" data-sheet="S">
            <input data-cell="A1" data-var="PRICE" value="100">
            <input data-cell="A2" data-var="QUANTITY" value="5">
            <input data-cell="A3" data-formula="=PRICE*QUANTITY">
        </div>`;
        const workbook = Calx.createWorkbookFromElement('S');
        expect(workbook.exportJSON().variables).toEqual({
            PRICE: { reference: 'A1', sheetName: 'S' },
            QUANTITY: { reference: 'A2', sheetName: 'S' }
        });

        const sheet = reload(workbook).getSheet('S');
        expect(sheet.getCellValue('A3')).toBe(500);

        sheet.getCell('A1').value = 10;
        expect(sheet.getCellValue('A3')).toBe(50);
    });

    test('ranges, other sheets, comments and sheet variables are kept', () => {
        const workbook = Calx.createWorkbook();
        workbook.nameManager.define('Sales', 'Data!A1:A2');
        workbook.nameManager.define('Rate', 'Data!B1', 'Data', 'Tax rate');
        const data = workbook.createSheet('Data');
        data.createCell('A1', { value: 10 });
        data.createCell('A2', { value: 20 });
        data.createCell('B1', { value: 2 });
        const total = workbook.createSheet('Total');
        total.setVariable('BONUS', 7);
        total.createCell('A1', { formula: '=SUM(Sales)*Rate+BONUS' });

        const copy = reload(workbook);
        expect(copy.getSheet('Total').getCellValue('A1')).toBe(67);
        expect(copy.nameManager.get('Rate').comment).toBe('Tax rate');
        expect(copy.exportJSON()).toEqual(workbook.exportJSON());
    });

    test('data without variables still loads', () => {
        const workbook = Calx.createWorkbookFromData({ sheets: { S: { cells: { A1: { value: 1 } } } } });
        expect(workbook.exportJSON().variables).toEqual({});
    });

    test('a name defined by several sheets is kept for each of them', () => {
        document.body.innerHTML = `<div id="page">
            <div data-sheet="One"><input data-cell="A1" data-var="PR" value="1"><input data-cell="B1" data-formula="PR*2"></div>
            <div data-sheet="Two"><input data-cell="A1" data-var="PR" value="5"><input data-cell="B1" data-formula="PR*2"></div>
        </div>`;
        const workbook = Calx.createWorkbookFromElement('page');
        const copy = reload(workbook);

        [workbook, copy].forEach(book => {
            expect(book.getSheet('One').getCellValue('B1')).toBe(2);
            expect(book.getSheet('Two').getCellValue('B1')).toBe(10);
        });
        expect(copy.exportJSON().variables).toEqual(workbook.exportJSON().variables);
    });

    test('formats are kept, also for cells without a value', () => {
        document.body.innerHTML = `<div id="S" data-sheet="S">
            <input data-cell="A1" data-format="currency" value="$1,200">
            <input data-cell="A2" data-format="percent">
            <input data-cell="A3" value="1">
        </div>`;
        const workbook = Calx.createWorkbookFromElement('S');
        const { A1, A2, A3 } = workbook.exportJSON().sheets.S.cells;
        expect([A1.format, A2.format, A3.format]).toEqual(['currency', 'percent', undefined]);

        const copy = reload(workbook);
        expect(copy.getSheet('S').getCell('A1').getFormat()).toBe('currency');
        expect(copy.exportJSON().sheets.S.cells).toEqual(workbook.exportJSON().sheets.S.cells);
    });
});
