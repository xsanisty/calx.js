import { Calx } from '../../src/Calx';

const page = (first: string, firstCells: string, secondCells: string) => {
    document.body.innerHTML = `<div id="page">
        <div id="${first}" data-sheet="${first}">${firstCells}</div>
        <div id="Two" data-sheet="Two">${secondCells}</div>
    </div>`;
};

const change = (selector: string, value: string) => {
    const input = document.querySelector(selector) as HTMLInputElement;
    input.value = value;
    ['input', 'change', 'blur'].forEach(type => {
        input.dispatchEvent(new Event(type, { bubbles: true }));
    });
};

describe('data-var across sheets', () => {
    test.each(['One', 'my-sheet', 'Year 2024', '2024'])('is the cell of its own sheet "%s"', first => {
        page(first,
            '<input data-cell="A1" data-var="PR" value="7"><input data-cell="B1" data-formula="PR*3">',
            '<input data-cell="A1" value="99"><input data-cell="B1" data-formula="PR*2+A1">'
        );
        const workbook: any = Calx.createWorkbookFromElement('page');
        expect(workbook.getSheet(first).getCellValue('B1')).toBe(21);
        expect(workbook.getSheet('Two').getCellValue('B1')).toBe(113);

        // The other sheet follows the change
        change('[data-var]', '10');
        expect(workbook.getSheet(first).getCellValue('B1')).toBe(30);
        expect(workbook.getSheet('Two').getCellValue('B1')).toBe(119);
        expect((document.querySelector('#Two [data-cell=B1]') as HTMLInputElement).value).toBe('119');
    });

    test('each sheet uses its own definition first', () => {
        const cells = (value: number) =>
            `<input data-cell="A1" data-var="PR" value="${value}"><input data-cell="B1" data-formula="PR*2">`;
        page('One', cells(1), cells(5));
        const workbook: any = Calx.createWorkbookFromElement('page');
        expect(workbook.getSheet('One').getCellValue('B1')).toBe(2);
        expect(workbook.getSheet('Two').getCellValue('B1')).toBe(10);

        // Neither depends on the cell of the other sheet
        workbook.build();
        ['One', 'Two'].forEach(name => {
            const cell = workbook.getSheet(name).getCell('B1');
            expect(cell.getPrecedents()).toEqual({ A1: workbook.getSheet(name).getCell('A1') });
            expect(cell.remotePrecedents).toEqual({});
        });
    });
});

describe('names across sheets', () => {
    const create = (formula: string, define: (names: any) => void, sheetName = 'Data') => {
        const workbook: any = Calx.createWorkbook();
        define(workbook.nameManager);
        const data = workbook.createSheet(sheetName);
        data.createCell('A1', { value: 1 });
        data.createCell('A2', { value: 2 });
        const total = workbook.createSheet('Total');
        total.createCell('A1', { value: 50 });
        total.createCell('B1', { formula });
        workbook.build();
        workbook.calculate();
        return { workbook, data, total };
    };

    test.each([
        ['=SUM(Sales)', 'Data!A1:A2', undefined],
        ['=SUM(Sales)', 'A1:A2', 'Data'],
        ['=SUM(Sales)', '$A$1:$A$2', 'Data'],
        ['=SUM(Data!Sales)', 'A1:A2', 'Data']
    ])('%s follows changes in %s of %s', (formula, reference, sheetName) => {
        const { data, total } = create(formula, names => names.define('Sales', reference, sheetName));
        expect(total.getCellValue('B1')).toBe(3);
        data.getCell('A2').value = 10;
        expect(total.getCellValue('B1')).toBe(11);
    });

    test('the rest of the formula stays in its own sheet', () => {
        const { total } = create('=Rate+A1', names => names.define('Rate', 'A2', 'Data'));
        expect(total.getCellValue('B1')).toBe(52);
    });

    test('a direct reference to a sheet with a hyphen follows changes', () => {
        const { data, total } = create('=SUM(my-data!A1:A2)+my-data!A1', () => {}, 'my-data');
        expect(total.getCellValue('B1')).toBe(4);
        data.getCell('A1').value = 5;
        expect(total.getCellValue('B1')).toBe(12);
    });

    test('a name of a missing sheet is a #REF! error', () => {
        const { total } = create('=Rate', names => names.define('Rate', 'A2', 'Missing'));
        expect(total.getCellValue('B1')).toBe('#REF!');
    });

    test('the sheet definition comes first, then the one for the workbook', () => {
        const { workbook } = create('=1', names => {
            names.define('Rate', 'A1');
            names.define('Rate', 'A2', 'Data');
        });
        expect(workbook.nameManager.getReference('Rate', 'Data')).toBe('A2');
        expect(workbook.nameManager.getReference('Rate', 'Total')).toBe('A1');
        expect(workbook.nameManager.getAll()).toHaveLength(2);
        expect(workbook.nameManager.remove('Rate')).toBe(true);
        expect(workbook.nameManager.has('Rate')).toBe(false);
    });

    test('cells with the same address in two sheets both follow the name', () => {
        const { workbook, data, total } = create('=Rate*2', names => names.define('Rate', 'A1', 'Data'));
        const third = workbook.createSheet('Third');
        third.createCell('B1', { formula: '=Rate*3' });
        data.createCell('B1', { formula: '=Rate*4' });
        workbook.build();
        workbook.calculate();
        data.getCell('A1').value = 10;
        expect([total, third, data].map(sheet => sheet.getCellValue('B1'))).toEqual([20, 30, 40]);
    });
});
