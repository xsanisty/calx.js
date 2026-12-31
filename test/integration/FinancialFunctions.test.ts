import { Calx } from '../../src/Calx';

describe('IRR, XIRR and XNPV (cashflow-math)', () => {
    let workbook: any;
    let sheet: any;

    beforeEach(() => {
        workbook = Calx.createWorkbook();
        sheet = workbook.createSheet('Fin');
    });

    const evalSheet = (setup: (s: any) => void, targetCell: string) => {
        setup(sheet);
        workbook.build();
        workbook.calculate();
        return sheet.getCellValue(targetCell);
    };

    test('IRR converges on steep negative returns instead of diverging to Infinity', () => {
        const val = evalSheet(s => {
            s.createCell('A1', { value: -10000 });
            s.createCell('A2', { value: 1000 });
            s.createCell('B1', { formula: '=IRR(A1:A2)' });
        }, 'B1');
        expect(val).toBeCloseTo(-0.9, 9);
    });

    test('IRR matches standard multi-period Excel schedule', () => {
        const val = evalSheet(s => {
            s.createCell('A1', { value: -70000 });
            s.createCell('A2', { value: 12000 });
            s.createCell('A3', { value: 15000 });
            s.createCell('A4', { value: 18000 });
            s.createCell('A5', { value: 21000 });
            s.createCell('A6', { value: 26000 });
            s.createCell('B1', { formula: '=IRR(A1:A6)' });
        }, 'B1');
        expect(val).toBeCloseTo(0.086630948, 7);
    });

    test('IRR returns #NUM! string (not a raw Error object) when no sign change exists', () => {
        const val = evalSheet(s => {
            s.createCell('A1', { value: 100 });
            s.createCell('A2', { value: 200 });
            s.createCell('B1', { formula: '=IRR(A1:A2)' });
        }, 'B1');
        expect(val).toBe('#NUM!');
    });

    test('XIRR converges on negative returns with DATE() Excel serial numbers', () => {
        const val = evalSheet(s => {
            s.createCell('A1', { value: -10000 });
            s.createCell('A2', { value: 1000 });
            s.createCell('B1', { formula: '=DATE(2024,1,1)' });
            s.createCell('B2', { formula: '=DATE(2025,1,1)' });
            s.createCell('C1', { formula: '=XIRR(A1:A2, B1:B2)' });
        }, 'C1');
        // 2024 is a leap year (366 days): -10000 + 1000 / (1 + r)^(366/365) = 0
        const expected = Math.pow(0.1, 365 / 366) - 1;
        expect(val).toBeCloseTo(expected, 9);
    });

    test('XIRR converges on negative returns with ISO date strings without NaN or < -100% divergence', () => {
        const val = evalSheet(s => {
            s.createCell('A1', { value: -100 });
            s.createCell('A2', { value: 40 });
            s.createCell('B1', { value: '2025-01-01', type: 'date' });
            s.createCell('B2', { value: '2026-01-01', type: 'text' });
            s.createCell('C1', { formula: '=XIRR(A1:A2, B1:B2)' });
        }, 'C1');
        expect(val).toBeCloseTo(-0.6, 9);
    });

    test('XIRR and XNPV are mutually consistent at the solved root', () => {
        const npvAtRoot = evalSheet(s => {
            s.createCell('A1', { value: -10000 });
            s.createCell('A2', { value: 2750 });
            s.createCell('A3', { value: 4250 });
            s.createCell('A4', { value: 3250 });
            s.createCell('A5', { value: 2750 });
            s.createCell('B1', { formula: '=DATE(2008,1,1)' });
            s.createCell('B2', { formula: '=DATE(2008,3,1)' });
            s.createCell('B3', { formula: '=DATE(2008,10,30)' });
            s.createCell('B4', { formula: '=DATE(2009,2,15)' });
            s.createCell('B5', { formula: '=DATE(2009,4,1)' });
            s.createCell('C1', { formula: '=XIRR(A1:A5, B1:B5)' });
            s.createCell('C2', { formula: '=XNPV(C1, A1:A5, B1:B5)' });
        }, 'C2');
        expect(sheet.getCellValue('C1')).toBeCloseTo(0.3733625335, 8);
        expect(Math.abs(npvAtRoot)).toBeLessThan(1e-6);
    });

    test('XIRR and XNPV return #NUM! / #VALUE! and propagate upstream cell errors cleanly', () => {
        evalSheet(s => {
            s.createCell('A1', { value: 100 });
            s.createCell('A2', { value: 200 });
            s.createCell('B1', { formula: '=DATE(2025,1,1)' });
            s.createCell('B2', { formula: '=DATE(2026,1,1)' });
            s.createCell('B3', { formula: '=DATE(2027,1,1)' });
            s.createCell('D1', { formula: '=1/0' });
            s.createCell('D2', { value: 200 });
            s.createCell('C1', { formula: '=XIRR(A1:A2, B1:B2)' });
            s.createCell('C2', { formula: '=XIRR(A1:A2, B1:B3)' });
            s.createCell('C3', { formula: '=XNPV(-1, A1:A2, B1:B2)' });
            s.createCell('C4', { formula: '=XIRR(D1:D2, B1:B2)' });
        }, 'C1');
        expect(sheet.getCellValue('C1')).toBe('#NUM!');
        expect(sheet.getCellValue('C2')).toBe('#NUM!');
        expect(sheet.getCellValue('C3')).toBe('#NUM!');
        expect(sheet.getCellValue('C4')).toBe('#DIV/0!');
    });
});
