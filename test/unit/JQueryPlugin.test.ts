/**
 * jQuery plugin tests, run against the jQuery copy in legacy/
 */

import * as fs from 'fs';
import * as path from 'path';

describe('jQuery plugin', () => {
    let $: any;

    beforeAll(() => {
        const file = process.env.JQUERY_FILE || path.join(__dirname, '../../legacy/jquery-1.9.1.min.js');
        // Hide the CommonJS module, so that jQuery registers itself on window
        new Function('module', 'exports', 'define', fs.readFileSync(file, 'utf8')).call(window);
        $ = (window as any).jQuery;
        require('../../src/jquery.calx');
    });

    afterEach(() => {
        document.body.innerHTML = '';
    });

    const text = (selector: string) => $(selector).text();

    test('renders the initial values', () => {
        document.body.innerHTML = `<div id="S">
            <input data-cell="A1" value="10"><span data-cell="B1" data-formula="A1*2" data-format="currency"></span>
        </div>`;
        $('#S').calx();

        expect(text('[data-cell=B1]')).toBe('$20.00');
    });

    test('setCellValue updates the cell and its dependents on the page', () => {
        document.body.innerHTML = `<div id="S">
            <input data-cell="A1" value="10"><span data-cell="B1" data-formula="A1*2" data-format="currency"></span>
        </div>`;
        $('#S').calx();
        $('#S').calx('setCellValue', 'A1', 50);

        expect($('[data-cell=A1]').val()).toBe('50');
        expect(text('[data-cell=B1]')).toBe('$100.00');
    });

    test('setCellFormula updates the page', () => {
        document.body.innerHTML = `<div id="S"><input data-cell="A1" value="10"><span data-cell="B1"></span></div>`;
        $('#S').calx();
        $('#S').calx('setCellFormula', 'B1', 'A1+1');

        expect(text('[data-cell=B1]')).toBe('11');
    });

    test('updates the page on calculate when autoCalculate is off', () => {
        document.body.innerHTML = `<div id="S">
            <input data-cell="A1" value="10"><span data-cell="B1" data-formula="A1*2"></span>
        </div>`;
        $('#S').calx({ autoCalculate: false });
        $('#S').calx('getCell', 'A1').value = 7;
        expect(text('[data-cell=B1]')).toBe('20');

        $('#S').calx('calculate');
        expect(text('[data-cell=B1]')).toBe('14');
    });

    test('updates other sheets, and every element showing the same cell', () => {
        document.body.innerHTML = `
            <div id="S1"><input data-cell="A1" value="10"></div>
            <div id="S2"><i data-cell="A1"></i><b data-cell="A1" data-formula="S1!A1*3"></b></div>`;
        $('#S1, #S2').calx();
        $('#S1').calx('setCellValue', 'A1', 5);

        expect(text('#S2 b')).toBe('15');
        expect(text('#S2 i')).toBe('15');
    });

    test('updates sheets without an id when the user types', () => {
        document.body.innerHTML = `<div class="s">
            <input data-cell="A1" value="10"><span data-cell="B1" data-formula="A1*2"></span>
        </div>`;
        $('.s').calx();
        $('[data-cell=A1]').val('8').trigger('input');

        expect(text('[data-cell=B1]')).toBe('16');
    });

    test('shows spilled values and clears them when the array shrinks', () => {
        document.body.innerHTML = `<div id="S">
            <span data-cell="A1"></span><span data-cell="A2"></span><span data-cell="A3"></span>
        </div>`;
        $('#S').calx();
        $('#S').calx('setCellFormula', 'A1', '{1;2;3}');
        expect([1, 2, 3].map(row => text(`[data-cell=A${row}]`))).toEqual(['1', '2', '3']);

        // Blank number cells are shown as 0, like on the first render
        $('#S').calx('setCellFormula', 'A1', '{4;5}');
        expect([1, 2, 3].map(row => text(`[data-cell=A${row}]`))).toEqual(['4', '5', '0']);
    });

    test('applies formats and style formatters to updates', () => {
        document.body.innerHTML = `<div id="S">
            <span data-cell="A1" data-style-if="negative">1</span>
        </div>`;
        $('#S').calx({ data: { A1: { value: 1, format: 'currency' } } });
        $('#S').calx('setCellValue', 'A1', -2);

        expect(text('[data-cell=A1]')).toBe('$-2.00');
        expect($('[data-cell=A1]')[0].style.color).toBe('red');
    });

    test('does not overwrite the input being edited', () => {
        document.body.innerHTML = `<div id="S"><input data-cell="A1" value="10"></div>`;
        $('#S').calx();
        const input = $('[data-cell=A1]')[0];
        input.focus();
        input.value = '12.';
        $('#S').calx('setCellValue', 'A1', 12);

        expect(input.value).toBe('12.');
    });

    test.each([
        ['Tab', false, [0, 5]],
        ['a click', true, [5, 5]]
    ])('shows the plain value when a formatted input is entered with %s', (_, isActive, selection) => {
        document.body.innerHTML = `<div id="S"><input data-cell="A1" value="10000" data-format="currency"></div>`;
        $('#S').calx();
        const input = $('[data-cell=A1]')[0];
        // jsdom sees every input with the focus as active
        input.matches = () => isActive;
        input.focus();

        expect(input.value).toBe('10000');
        expect([input.selectionStart, input.selectionEnd]).toEqual(selection);
    });

    test('destroy disconnects all selected elements in both directions', () => {
        document.body.innerHTML = `
            <div id="S1"><input data-cell="A1" value="10"></div>
            <div id="S2"><span data-cell="A1" data-formula="S1!A1*3"></span></div>`;
        $('#S1, #S2').calx();
        const cell = $('#S1').calx('getCell', 'A1');
        $('#S1, #S2').calx('destroy');

        cell.value = 1;
        expect($('#S1 input').val()).toBe('10');
        expect(text('#S2 span')).toBe('30');

        $('#S1 input').val('99').trigger('input');
        expect(cell.value).toBe(1);
    });

    test('initializing again disconnects the previous workbook', () => {
        document.body.innerHTML = `<div id="S"><input data-cell="A1" value="10"></div>`;
        $('#S').calx();
        const oldCell = $('#S').calx('getCell', 'A1');
        $('#S').calx();
        oldCell.value = 1;

        expect($('#S input').val()).toBe('10');
        expect($('#S').calx('getCellValue', 'A1')).not.toBe(1);
    });
});
