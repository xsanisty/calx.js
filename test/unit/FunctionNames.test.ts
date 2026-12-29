import { Calx } from '../../src/Calx';

describe('Function names', () => {
    const evaluate = (formula: string) => {
        const sheet = Calx.createWorkbook().createSheet('S');
        sheet.createCell('A1', { value: 100 });
        return sheet.eval(formula);
    };

    beforeAll(() => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        Calx.setFormula('MY_TAX', (value: number) => value * 0.1);
        Calx.setFormula('_HALF', (value: number) => value / 2);
        Calx.setFormula('RATE_2024', (value: number) => value + 2024);
        Calx.setFormula('IF_ABOVE', (value: number, limit: number) => value > limit);
        Calx.setFormula('TRUE_COST', (value: number) => value * 2);
    });

    afterAll(() => jest.restoreAllMocks());

    test.each([
        ['MY_TAX(A1)', 10],
        ['my_tax(A1)+1', 11],
        ['_HALF(MY_TAX(A1))', 5],
        ['RATE_2024(1)', 2025],
        ['IF_ABOVE(A1, 5)', true],
        ['TRUE_COST(4)', 8]
    ])('custom function %s', (formula, expected) => {
        expect(evaluate(formula)).toBe(expected);
    });

    test.each([
        ['LOG10(A1)', 2],
        ['ATAN2(1,1)', Math.PI / 4],
        ['SUMX2MY2({3,4},{1,2})', 20]
    ])('built-in function with digits %s', (formula, expected) => {
        expect(evaluate(formula)).toBeCloseTo(expected, 10);
    });

    test.each([
        ['IF(A1>5, 1, 2)', 1],
        ['IFERROR(1/0, 3)', 3],
        ['IFS(A1>500, 1, TRUE, 2)', 2],
        ['SWITCH(A1, 100, "x", "y")', 'x'],
        ['A1*(1+1)', 200],
        ['SUM(S!A1, A1:A2)', 200]
    ])('%s still works', (formula, expected) => {
        expect(evaluate(formula)).toBe(expected);
    });
});
