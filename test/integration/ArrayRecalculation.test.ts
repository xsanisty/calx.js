import { Calx } from '../../src/Calx';

type Cells = Record<string, any>;

/** Create a calculated sheet, strings starting with "=" are formulas */
function createSheet(cells: Cells, autoCalculate = true, workbook: any = Calx.createWorkbook(), name = 'Test'): any {
    workbook.autoCalculate = autoCalculate;
    const sheet = workbook.createSheet(name);

    for (const address in cells) {
        const content = cells[address];
        const isFormula = typeof content === 'string' && content.startsWith('=');
        sheet.createCell(address, isFormula ? { formula: content } : { value: content });
    }

    workbook.build();
    workbook.calculate();
    return sheet;
}

const values = (sheet: any, ...addresses: string[]) => addresses.map(address => sheet.getCellValue(address));

describe('Array Spilling', () => {
    describe.each([true, false])('recalculation with autoCalculate %s', (autoCalculate) => {
        const set = (sheet: any, address: string, value: any) => {
            sheet.getCellDirect(address).value = value;
            sheet.workbook.calculate();
        };

        test('updates spilled cells and their dependents', () => {
            const sheet = createSheet({ A1: 2, A2: 3, B1: '=A1:A2*10', C1: '=B2+1', D1: '=SUM(B1#)' }, autoCalculate);
            expect(values(sheet, 'B1', 'B2', 'C1', 'D1')).toEqual([20, 30, 31, 50]);

            // Only the spilled part changes, the anchor value stays the same
            set(sheet, 'A2', 5);
            expect(values(sheet, 'B1', 'B2', 'C1', 'D1')).toEqual([20, 50, 51, 70]);
        });

        test('shrinks and grows', () => {
            const sheet = createSheet({ A1: 3, B1: '=SEQUENCE(A1)', C1: '=SUM(B1#)', D1: '=B4*2' }, autoCalculate);
            expect(values(sheet, 'B3', 'C1', 'D1')).toEqual([3, 6, 0]);

            set(sheet, 'A1', 1);
            expect(values(sheet, 'B1', 'B2', 'B3')).toEqual([1, 0, 0]);
            expect(sheet.getCellDirect('B2').isSpillResult()).toBe(false);

            set(sheet, 'A1', 4);
            expect(values(sheet, 'B4', 'C1', 'D1')).toEqual([4, 10, 8]);
        });

        test('blocks when a value is typed into the range, and recovers when cleared', () => {
            const sheet = createSheet({ A1: '=SEQUENCE(3)' }, autoCalculate);

            set(sheet, 'A2', 'X');
            expect(values(sheet, 'A1', 'A2', 'A3')).toEqual(['#SPILL!', 'X', 0]);

            set(sheet, 'A2', '');
            expect(values(sheet, 'A1', 'A2', 'A3')).toEqual([1, 2, 3]);
        });

        test('retries when the array that blocked it shrinks', () => {
            const sheet = createSheet({ E1: 3, A3: '=SEQUENCE(1,E1)', C1: '=SEQUENCE(3)' }, autoCalculate);
            expect(values(sheet, 'A3', 'C3', 'C1')).toEqual([1, 3, '#SPILL!']);

            set(sheet, 'E1', 2);
            expect(values(sheet, 'A3', 'C1', 'C3')).toEqual([1, 1, 3]);
        });

        test('clears the range when the formula is replaced', () => {
            const sheet = createSheet({ A1: '=SEQUENCE(3)', B1: '=SUM(A1:A3)' }, autoCalculate);
            expect(sheet.getCellValue('B1')).toBe(6);

            set(sheet, 'A1', 7);
            expect(values(sheet, 'A1', 'A2', 'A3', 'B1')).toEqual([7, 0, 0, 7]);
        });
    });

    test('spilled cells can be taken over by createCell', () => {
        const sheet = createSheet({ A1: '=SEQUENCE(3)' });
        sheet.createCell('A2', { value: 'X' });
        expect(values(sheet, 'A1', 'A2')).toEqual(['#SPILL!', 'X']);
        expect(() => sheet.createCell('A2', { value: 1 })).toThrow('already exists');
    });

    test('exposes the anchor and range', () => {
        const sheet = createSheet({ A1: '={1,2;3,4}' });
        expect(sheet.getCellDirect('A1').getSpillRange()).toBe('A1:B2');
        expect(sheet.getCellDirect('B2').getSpillAnchor()).toBe('A1');
        expect(sheet.getCellDirect('A1').isSpillResult()).toBe(false);
    });

    test('survives export and reload', () => {
        const sheet = createSheet({ A1: '={1,2,3}' });
        const data = sheet.workbook.exportJSON();
        delete data.sheets.Test.element;
        expect(Object.keys(data.sheets.Test.cells)).toEqual(['A1']);

        const reloaded: any = Calx.createWorkbookFromData(data);
        reloaded.build();
        reloaded.calculate();
        expect(values(reloaded.getSheet('Test'), 'A1', 'B1', 'C1')).toEqual([1, 2, 3]);
    });

    test('moves and copies together with the formula', () => {
        const sheet = createSheet({ A1: '=SEQUENCE(2)' });
        sheet.copyRange('A1:A2', 'C1');
        sheet.moveRange('A1:A2', 'E1');
        sheet.workbook.calculate();
        expect(values(sheet, 'A1', 'A2', 'C1', 'C2', 'E1', 'E2')).toEqual([0, 0, 1, 2, 1, 2]);
    });
});

describe('Array Operators', () => {
    test.each<[string, Cells, string[], any[]]>([
        ['horizontal range', { A3: '=A1:B1*10' }, ['A3', 'B3', 'A4'], [10, 20, 0]],
        ['2D range', { D1: '=A1:B2+1' }, ['D1', 'E1', 'D2', 'E2'], [2, 3, 4, 5]],
        ['row and column', { D1: '={1,2}*{10;20}' }, ['D1', 'E1', 'D2', 'E2'], [10, 20, 20, 40]],
        ['mismatched sizes', { D1: '={1,2,3}+{1,2}' }, ['D1', 'E1', 'F1'], [2, 4, '#N/A']],
        ['unary minus', { D1: '=-{1,2}' }, ['D1', 'E1'], [-1, -2]],
        ['concatenation', { D1: '={"a","b"}&"x"' }, ['D1', 'E1'], ['ax', 'bx']],
        ['error in one element', { D1: '=1/{0,2}+1' }, ['D1', 'E1'], ['#DIV/0!', 1.5]],
        ['IFERROR', { D1: '=IFERROR(1/{0,2},9)' }, ['D1', 'E1'], [9, 0.5]],
        ['IF with arrays in branches', { D1: '=IF({1,0},{5,6},{7,8})' }, ['D1', 'E1'], [5, 8]],
        ['FLOOR without significance', { D1: '=FLOOR({2.5,3.5})', D2: '=FLOOR(2.5)' }, ['D1', 'E1', 'D2'], [2, 3, 2]],
        ['array in aggregate', { D1: '=SUM(A1:A2*{1;10})' }, ['D1', 'D2'], [31, 0]],
        ['SORT 2D', { D1: '=SORT(A1:B2,1,-1)' }, ['D1', 'E1', 'D2', 'E2'], [3, 4, 1, 2]],
        ['SORT by column', { D1: '=SORT({3,1,2},1,1,TRUE)' }, ['D1', 'E1', 'F1'], [1, 2, 3]],
        ['UNIQUE by column', { D1: '=UNIQUE({1,1,2},TRUE)' }, ['D1', 'E1', 'F1'], [1, 2, 0]],
        ['FILTER rows', { D1: '=FILTER(A1:B2,A1:A2>1)' }, ['D1', 'E1', 'D2'], [3, 4, 0]],
        ['FILTER columns', { D1: '=FILTER(A1:B2,A1:B1>1)' }, ['D1', 'D2', 'E1'], [2, 4, 0]],
        ['VLOOKUP on a range', { D1: '=VLOOKUP(3,A1:B2,2,FALSE)' }, ['D1'], [4]],
        ['spill reference without spill', { D1: '=SUM(1,2)', E1: '=A1#' }, ['E1'], ['#REF!']],
    ])('%s', (_, cells, addresses, expected) => {
        const sheet = createSheet({ A1: 1, B1: 2, A2: 3, B2: 4, ...cells });
        expect(values(sheet, ...addresses)).toEqual(expected);
    });

    test('spill reference to another sheet', () => {
        const workbook: any = Calx.createWorkbook();
        createSheet({ A1: '=SEQUENCE(3)' }, true, workbook, 'Data');
        const summary = createSheet({ B1: '=SUM(Data!A1#)' }, true, workbook, 'Summary');
        expect(summary.getCellValue('B1')).toBe(6);
    });
});

describe('Recalculation', () => {
    test('absolute references follow changes', () => {
        const sheet = createSheet({ A1: 2, B1: '=$A$1*2', C1: '=SUM($A$1:$A$2)', D1: '=SUM($A:$A)' });
        sheet.getCellDirect('A1').value = 5;
        expect(values(sheet, 'B1', 'C1', 'D1')).toEqual([10, 5, 5]);
    });

    test('whole column references follow formulas in the column', () => {
        const sheet = createSheet({ B1: '=SUM(A:A)', D1: '=B1*2', C1: 1, A1: '=C1*2' });
        expect(values(sheet, 'B1', 'D1')).toEqual([2, 4]);
        sheet.getCellDirect('C1').value = 5;
        expect(values(sheet, 'B1', 'D1')).toEqual([10, 20]);
    });

    test('whole column references follow changes on another sheet', () => {
        const workbook: any = Calx.createWorkbook();
        const data = createSheet({ A1: 1 }, true, workbook, 'Data');
        const summary = createSheet({ A1: 100, B1: '=SUM(Data!A:A)' }, true, workbook, 'Summary');
        data.getCellDirect('A1').value = 5;
        expect(summary.getCellValue('B1')).toBe(5);
    });

    test('sheets are calculated in dependency order', () => {
        const workbook: any = Calx.createWorkbook();
        workbook.autoCalculate = false;
        const first = workbook.createSheet('First');
        const second = workbook.createSheet('Second');
        first.createCell('A1', { formula: '=Second!A1+1' });
        second.createCell('A1', { formula: '=B1*2' });
        second.createCell('B1', { value: 5 });
        workbook.build();
        workbook.calculate();
        expect(first.getCellValue('A1')).toBe(11);
    });

    test('circular references do not overflow the stack', () => {
        const sheet = createSheet({ A1: '=B1+1', B1: '=A1+1', C1: '=C1+1', E1: '=SUM(E1:E3)', F1: '=SUM(F:F)' });
        expect(() => { sheet.getCellDirect('D1').value = 1; sheet.workbook.calculate(); }).not.toThrow();
        expect(sheet.isInCircularReference('A1')).toBe(true);
        expect(sheet.isInCircularReference('D1')).toBe(false);
    });

    test('dependents of a circular reference follow the settled value', () => {
        const sheet = createSheet({ A1: '=A1*0.5+10', B1: '=A1*2' });
        sheet.configureCircularReference({ enabled: true, maxIterations: 200, maxChange: 1e-9 });
        sheet.workbook.calculate();
        expect(sheet.getCellValue('A1')).toBeCloseTo(20, 6);
        expect(sheet.getCellValue('B1')).toBeCloseTo(40, 6);
    });

    test('values spilled without a formula are kept in the export', () => {
        const sheet = createSheet({ A1: 0 });
        expect(sheet.spill('A1', [[1, 2]])).toBe(true);
        expect(Object.keys(sheet.workbook.exportJSON().sheets.Test.cells)).toEqual(['A1', 'B1']);
    });
});
