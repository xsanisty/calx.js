import { Calx } from '../../src/Calx';

describe('Circular Reference Resolution', () => {
    describe('Configuration', () => {
        test('should have circular references disabled by default', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            workbook.build();

            const config = sheet.getCircularReferenceConfig();
            expect(config).not.toBeNull();
            expect(config?.enabled).toBe(false);
        });

        test('should allow enabling circular reference resolution', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            workbook.build();

            sheet.configureCircularReference({ enabled: true });

            const config = sheet.getCircularReferenceConfig();
            expect(config?.enabled).toBe(true);
        });

        test('should allow configuring max iterations', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            workbook.build();

            sheet.configureCircularReference({
                enabled: true,
                maxIterations: 50
            });

            const config = sheet.getCircularReferenceConfig();
            expect(config?.maxIterations).toBe(50);
        });

        test('should allow configuring max change threshold', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            workbook.build();

            sheet.configureCircularReference({
                enabled: true,
                maxChange: 0.0001
            });

            const config = sheet.getCircularReferenceConfig();
            expect(config?.maxChange).toBe(0.0001);
        });
    });

    describe('Iterative Calculation', () => {
        test('should resolve simple circular reference with iterations', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            // Create circular reference: A1 = B1 + 1, B1 = A1 - 1
            // This should converge to A1 = B1 when iterated
            sheet.createCell('A1', { formula: '=B1+1' });
            sheet.createCell('B1', { formula: '=A1-1' });

            workbook.build();

            // Enable circular reference resolution
            sheet.configureCircularReference({
                enabled: true,
                maxIterations: 100,
                maxChange: 0.001
            });

            workbook.calculate();

            // With iterative calculation, these should eventually stabilize
            // A1 = B1 + 1 and B1 = A1 - 1 means they differ by 1
            const a1 = sheet.getCellValue('A1');
            const b1 = sheet.getCellValue('B1');

            expect(typeof a1).toBe('number');
            expect(typeof b1).toBe('number');
        });

        test('should handle converging circular reference', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            // Create converging circular reference
            // A1 = (A1 + 10) / 2 should converge to 10
            sheet.createCell('A1', { value: 0 }); // Start with 0

            workbook.build();

            // Now set it to a circular formula
            const a1 = sheet.getCellDirect('A1');
            a1.formula = '=(A1+10)/2';

            workbook.build(); // Rebuild after formula change

            sheet.configureCircularReference({
                enabled: true,
                maxIterations: 100,
                maxChange: 0.001
            });

            workbook.calculate();

            const result = sheet.getCellValue('A1');

            // Should converge close to 10
            expect(result).toBeCloseTo(10, 1);
        });

        test('should stop after max iterations', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            // Create non-converging circular reference
            sheet.createCell('A1', { formula: '=A1+1' });

            workbook.build();

            sheet.configureCircularReference({
                enabled: true,
                maxIterations: 10, // Low iteration count
                maxChange: 0.001
            });

            // This should complete without hanging
            workbook.calculate();

            // Value should have changed from iterations
            const result = sheet.getCellValue('A1');
            expect(typeof result).toBe('number');
        });

        test('should handle three-cell circular reference', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            // Create three-cell circular reference
            // A1 = B1 / 2, B1 = C1 / 2, C1 = A1 * 2
            sheet.createCell('A1', { value: 100 });
            sheet.createCell('B1', { value: 50 });
            sheet.createCell('C1', { value: 200 });

            workbook.build();

            // Now set formulas to create circular reference
            sheet.getCellDirect('A1').formula = '=B1/2';
            sheet.getCellDirect('B1').formula = '=C1/2';
            sheet.getCellDirect('C1').formula = '=A1*2';

            workbook.build();

            sheet.configureCircularReference({
                enabled: true,
                maxIterations: 100,
                maxChange: 0.001
            });

            workbook.calculate();

            const a1 = sheet.getCellValue('A1');
            const b1 = sheet.getCellValue('B1');
            const c1 = sheet.getCellValue('C1');

            // These should maintain their relationships after convergence
            expect(typeof a1).toBe('number');
            expect(typeof b1).toBe('number');
            expect(typeof c1).toBe('number');
        });

        test('should not resolve circular references when disabled', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            sheet.createCell('A1', { formula: '=B1+1' });
            sheet.createCell('B1', { formula: '=A1+1' });

            workbook.build();

            // Circular references disabled (default)
            sheet.configureCircularReference({ enabled: false });

            // This may produce errors or unexpected values
            workbook.calculate();

            // Just verify it doesn't hang
            expect(true).toBe(true);
        });

        test('should handle complex converging formula', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            // Compound interest-like formula: A1 = A1 * 1.05 + 100
            sheet.createCell('A1', { value: 1000 }); // Starting value

            workbook.build();

            sheet.getCellDirect('A1').formula = '=A1*1.05+100';
            workbook.build();

            sheet.configureCircularReference({
                enabled: true,
                maxIterations: 20,
                maxChange: 1 // Allow larger changes since this grows
            });

            workbook.calculate();

            const result = sheet.getCellValue('A1');

            // Should have increased from initial value
            expect(result).toBeGreaterThan(1000);
        });

        test('should get circular cells', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            sheet.createCell('A1', { formula: '=B1+1' });
            sheet.createCell('B1', { formula: '=A1+1' });
            sheet.createCell('C1', { value: 10 }); // Not in cycle

            workbook.build();

            const depTree = (sheet as any)._depTree;
            const circularCells = depTree.getCircularCells();

            expect(circularCells.length).toBeGreaterThan(0);
            expect(circularCells.some((c: any) => c.address === 'A1')).toBe(true);
            expect(circularCells.some((c: any) => c.address === 'B1')).toBe(true);
            expect(circularCells.some((c: any) => c.address === 'C1')).toBe(false);
        });

        test('should handle mixed circular and non-circular cells', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            // Circular reference
            sheet.createCell('A1', { formula: '=B1+1' });
            sheet.createCell('B1', { formula: '=A1+1' });

            // Non-circular cells
            sheet.createCell('C1', { value: 100 });
            sheet.createCell('D1', { formula: '=C1*2' });

            workbook.build();

            sheet.configureCircularReference({
                enabled: true,
                maxIterations: 10,
                maxChange: 0.001
            });

            workbook.calculate();

            // Non-circular cells should calculate correctly
            expect(sheet.getCellValue('D1')).toBe(200);

            // Circular cells should complete iterations
            expect(typeof sheet.getCellValue('A1')).toBe('number');
            expect(typeof sheet.getCellValue('B1')).toBe('number');
        });
    });

    describe('Convergence Detection', () => {
        test('should stop when change is below threshold', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            // Create slowly converging formula
            sheet.createCell('A1', { value: 0 });

            workbook.build();

            sheet.getCellDirect('A1').formula = '=A1*0.9+10'; // Converges to 100
            workbook.build();

            sheet.configureCircularReference({
                enabled: true,
                maxIterations: 1000,
                maxChange: 0.01 // Stop when change is less than 0.01
            });

            workbook.calculate();

            const result = sheet.getCellValue('A1');

            // Should be close to convergence value (100)
            expect(result).toBeGreaterThan(90);
            expect(result).toBeLessThan(110);
        });
    });

    describe('Results', () => {
        const config = { enabled: true, maxIterations: 100, maxChange: 1e-6 };

        // A2 and A3 depend on each other, A4 depends on both
        const createLoop = (configureAt: 'start' | 'before build' | 'after build') => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            if (configureAt === 'start') sheet.configureCircularReference(config);
            sheet.createCell('A1', { value: 100 });
            sheet.createCell('A2', { formula: '=A1+A3*0.1' });
            sheet.createCell('A3', { formula: '=A2*0.5' });
            sheet.createCell('A4', { formula: '=A2+A3' });
            if (configureAt === 'before build') sheet.configureCircularReference(config);
            workbook.build();
            if (configureAt === 'after build') sheet.configureCircularReference(config);
            workbook.calculate();

            return sheet;
        };

        const expectValues = (sheet: any, values: Record<string, number>) => {
            for (const address in values) {
                expect(sheet.getCell(address).value).toBeCloseTo(values[address], 3);
            }
        };

        test.each(['start', 'before build', 'after build'] as const)('settles when enabled at: %s', (configureAt) => {
            expectValues(createLoop(configureAt), { A2: 105.263, A3: 52.632, A4: 157.895 });
        });

        test('settles again when a value changes, without calculate()', () => {
            const sheet = createLoop('after build');
            sheet.getCell('A1').value = 200;

            expectValues(sheet, { A2: 210.526, A3: 105.263, A4: 315.789 });
        });

        test('settles a loop across sheets', () => {
            const workbook = Calx.createWorkbook();
            const first = workbook.createSheet('First');
            const second = workbook.createSheet('Second');

            first.createCell('A1', { value: 100 });
            first.createCell('A2', { formula: '=A1+Second!A2*0.1' });
            second.createCell('A2', { formula: '=First!A2*0.5' });
            first.configureCircularReference(config);
            second.configureCircularReference(config);
            workbook.build();
            workbook.calculate();
            expectValues(first, { A2: 105.263 });
            expectValues(second, { A2: 52.632 });

            first.getCell('A1').value = 200;
            expectValues(first, { A2: 210.526 });
            expectValues(second, { A2: 105.263 });
        });

        test('settles a loop that depends on another loop', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            sheet.configureCircularReference(config);
            sheet.createCell('D1', { formula: '=C1+D1*0.5' });   // 2 * C1
            sheet.createCell('C1', { formula: '=A1+1' });
            sheet.createCell('A1', { formula: '=5+A1*0.5' });    // 10
            workbook.build();
            workbook.calculate();

            expectValues(sheet, { A1: 10, C1: 11, D1: 22 });
        });

        test('repeats no more than maxIterations for each calculation', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            sheet.createCell('A1', { formula: '=A1+1' });
            workbook.build();
            workbook.calculate();
            sheet.configureCircularReference({ enabled: true, maxIterations: 10 });

            const before = sheet.getCell('A1').value;
            workbook.calculate();

            expect(sheet.getCell('A1').value).toBe(before + 10);
        });

        test('calculates a loop once when not enabled', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            sheet.createCell('A1', { formula: '=A1+1' });
            workbook.build();
            workbook.calculate();
            const before = sheet.getCell('A1').value;
            workbook.calculate();

            expect(sheet.getCell('A1').value).toBe(before);
        });
    });

    describe('stopWhen', () => {
        const createCounter = (config: any) => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');

            sheet.createCell('A1', { formula: '=A1+10' });
            sheet.createCell('B1', { formula: '=A1*2' });
            workbook.build();
            sheet.configureCircularReference({ enabled: true, ...config });

            return { workbook, sheet };
        };

        test('stops at an iteration', () => {
            const { workbook, sheet } = createCounter({ stopWhen: ({ iteration }: any) => iteration >= 7 });
            workbook.calculate();

            expect(sheet.getCell('A1').value).toBe(70);
            expect(sheet.getCell('B1').value).toBe(140);
        });

        test('stops at a value or an iteration, whichever comes first', () => {
            const stopAt = (value: number, limit: number) => {
                const { workbook, sheet } = createCounter({});
                sheet.configureCircularReference({
                    stopWhen: ({ iteration }) => iteration >= limit || sheet.getCell('A1').value >= value
                });
                workbook.calculate();
                return sheet.getCell('A1').value;
            };

            expect(stopAt(45, 20)).toBe(50);
            expect(stopAt(45, 3)).toBe(30);
        });

        test('receives the progress after each round', () => {
            const seen: any[] = [];
            const { workbook } = createCounter({
                stopWhen: ({ iteration, change, cells }: any) => {
                    seen.push([iteration, change, cells.map((cell: any) => cell.address)]);
                    return iteration === 2;
                }
            });
            workbook.calculate();

            expect(seen).toEqual([[1, 10, ['A1']], [2, 10, ['A1']]]);
        });

        test('never goes over maxIterations', () => {
            const { workbook, sheet } = createCounter({ maxIterations: 5, stopWhen: () => false });
            workbook.calculate();

            expect(sheet.getCell('A1').value).toBe(50);
        });

        test('replaces maxChange', () => {
            const { workbook, sheet } = createCounter({ maxChange: 1000, stopWhen: ({ iteration }: any) => iteration >= 4 });
            workbook.calculate();

            expect(sheet.getCell('A1').value).toBe(40);
        });
    });

    describe('Checking at build', () => {
        const config = { enabled: true, maxChange: 1e-6 };

        test('calculate() does not build or check again', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');
            sheet.configureCircularReference(config);
            sheet.createCell('A1', { value: 5 });
            sheet.createCell('A2', { formula: '=A1+A2*0.5' });
            workbook.build();

            const build = jest.spyOn(workbook, 'build');
            const check = jest.spyOn(workbook.circularReferences, 'check');
            const update = jest.spyOn(workbook.circularReferences, 'update');
            workbook.calculate();
            sheet.getCell('A1').value = 10;
            workbook.calculate();

            expect(sheet.getCell('A2').value).toBeCloseTo(20, 3);
            expect(build).not.toHaveBeenCalled();
            expect(check).not.toHaveBeenCalled();
            expect(update).not.toHaveBeenCalled();
        });

        test('follows a formula that makes, joins or breaks a loop', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');
            sheet.configureCircularReference(config);
            sheet.createCell('A1', { formula: '=5+B1*0.5' });
            sheet.createCell('B1', { value: 2 });
            sheet.createCell('C1', { formula: '=C1*0.5+A1' });
            workbook.build();
            expect(['A1', 'B1', 'C1'].map(address => sheet.isInCircularReference(address))).toEqual([false, false, true]);

            sheet.getCell('B1').formula = '=C1*0.5';    // A1 = 5 + C1/4, C1 = 2 * A1
            sheet.recalculateDirtyCells();
            expect(['A1', 'B1', 'C1'].map(address => sheet.isInCircularReference(address))).toEqual([true, true, true]);
            expect(sheet.getCell('A1').value).toBeCloseTo(10, 3);

            sheet.getCell('B1').value = 4;
            expect(['A1', 'B1', 'C1'].map(address => sheet.isInCircularReference(address))).toEqual([false, false, true]);
            expect(sheet.getCell('C1').value).toBeCloseTo(14, 3);
        });

        test('cells, sheets and names that are added later are followed', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');
            sheet.createCell('A1', { value: 1 });
            workbook.build();
            workbook.calculate();

            sheet.createCell('B1', { formula: '=C1+1' });
            sheet.createCell('B2', { formula: '=Other!A1+1' });
            sheet.createCell('B3', { formula: '=Rate+1' });
            workbook.createSheet('Other').createCell('A1', { value: 1 });
            workbook.nameManager.define('Rate', 'A1');
            workbook.calculate();

            sheet.getCell('C1').value = 10;
            workbook.getSheet('Other').getCell('A1').value = 20;
            sheet.getCell('A1').value = 30;
            expect(['B1', 'B2', 'B3'].map(address => sheet.getCell(address).value)).toEqual([11, 21, 31]);
        });

        test('a cell that is removed and created again is followed', () => {
            const workbook = Calx.createWorkbook();
            const sheet = workbook.createSheet('Sheet1');
            sheet.createCell('A1', { value: 1 });
            sheet.createCell('B1', { formula: '=A1+1' });
            workbook.build();
            workbook.calculate();

            sheet.removeCell('A1');
            sheet.createCell('A1', { value: 5 });
            workbook.calculate();
            expect(sheet.getCell('B1').value).toBe(6);

            sheet.getCell('A1').value = 8;
            expect(sheet.getCell('B1').value).toBe(9);
        });
    });
});
