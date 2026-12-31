import { Calx } from '../../src/Calx';

describe('Financial Functions (XIRR & IRR convergence)', () => {
    it('computes Excel reference XIRR accurately', () => {
        const workbook = Calx.createWorkbook();
        const sheet = workbook.createSheet('Sheet1');
        sheet.createCell('A1', { value: -10000 });
        sheet.createCell('A2', { value: 2750 });
        sheet.createCell('A3', { value: 4250 });
        sheet.createCell('A4', { value: 3250 });
        sheet.createCell('A5', { value: 2750 });

        sheet.createCell('B1', { formula: '=DATE(2008,1,1)' });
        sheet.createCell('B2', { formula: '=DATE(2008,3,1)' });
        sheet.createCell('B3', { formula: '=DATE(2008,10,30)' });
        sheet.createCell('B4', { formula: '=DATE(2009,2,15)' });
        sheet.createCell('B5', { formula: '=DATE(2009,4,1)' });

        sheet.createCell('C1', { formula: '=XIRR(A1:A5, B1:B5)' });
        workbook.build();
        workbook.calculate();

        expect(sheet.getCellValue('C1')).toBeCloseTo(0.373362535, 5);
    });

    it('converges on steep negative-return XIRR without diverging to Infinity or below -100%', () => {
        const workbook = Calx.createWorkbook();
        const sheet = workbook.createSheet('Sheet1');
        // -90% 1-year loss (-10000 -> +1000 over 365 days) where @formulajs/formulajs returns Infinity
        sheet.createCell('A1', { value: -10000 });
        sheet.createCell('A2', { value: 1000 });
        sheet.createCell('B1', { value: 45292 });
        sheet.createCell('B2', { value: 45657 });
        sheet.createCell('C1', { formula: '=XIRR(A1:A2, B1:B2)' });

        // -60% 2-year total loss (-100 -> +40 over 730 days => -36.7544%) where @formulajs/formulajs returns -1.63245
        sheet.createCell('D1', { value: -100 });
        sheet.createCell('D2', { value: 40 });
        sheet.createCell('E1', { value: 43831 });
        sheet.createCell('E2', { value: 44561 });
        sheet.createCell('F1', { formula: '=XIRR(D1:D2, E1:E2)' });

        workbook.build();
        workbook.calculate();

        expect(sheet.getCellValue('C1')).toBeCloseTo(-0.9, 6);
        expect(sheet.getCellValue('F1')).toBeCloseTo(Math.sqrt(0.4) - 1, 6);
    });

    it('returns #NUM! for IRR cashflows with no real root instead of echoing 10% guess', () => {
        const workbook = Calx.createWorkbook();
        const sheet = workbook.createSheet('Sheet1');
        sheet.createCell('A1', { value: -100 });
        sheet.createCell('A2', { value: 200 });
        sheet.createCell('A3', { value: -110 });
        sheet.createCell('B1', { formula: '=IRR(A1:A3)' });

        workbook.build();
        workbook.calculate();

        expect(sheet.getCellValue('B1')).toBe('#NUM!');
    });
});
