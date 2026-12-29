/**
 * <input type="date"> in the jQuery plugin and in CalxElement
 */

import * as fs from 'fs';
import * as path from 'path';
import { Calx } from '../../src/Calx';
import { DataType } from '../../src/Calx/Cell/DataType';

const file = path.join(__dirname, '../../legacy/jquery-1.9.1.min.js');
new Function('module', 'exports', 'define', fs.readFileSync(file, 'utf8')).call(window);
require('../../src/jquery.calx');
const $ = (window as any).jQuery;

const HTML = `<div id="S">
    <input type="date" id="start" data-cell="A1" data-type="date" value="2024-01-15">
    <input data-cell="A2" value="30">
    <input type="date" id="end" data-cell="A3" data-type="date" data-formula="A1+A2" readonly>
    <span id="days" data-cell="A4" data-formula="A3-A1"></span>
</div>`;

const mounts: [string, () => any][] = [
    ['jQuery plugin', () => $('#S').calx().calx('getSheet')],
    ['CalxElement', () => Calx.createWorkbookFromElement('S').getSheet('Sheet1')]
];

describe.each(mounts)('Date inputs: %s', (_name, mount) => {
    const input = (id: string) => document.getElementById(id) as HTMLInputElement;
    const type = (id: string, value: string) => {
        input(id).value = value;
        input(id).dispatchEvent(new Event('input', { bubbles: true }));
        input(id).dispatchEvent(new Event('change', { bubbles: true }));
    };

    afterEach(() => {
        document.body.innerHTML = '';
    });

    test('keep their value, and show calculated dates', () => {
        document.body.innerHTML = HTML;
        const sheet = mount();

        expect(input('start').value).toBe('2024-01-15');
        expect(input('end').value).toBe('2024-02-14');
        expect(sheet.getCell('A1').value).toBe(45306);
        expect(document.getElementById('days')!.textContent).toBe('30');
    });

    test('update when a date is chosen or set from code', () => {
        document.body.innerHTML = HTML;
        const sheet = mount();

        type('start', '2024-02-28');
        expect(input('end').value).toBe('2024-03-29');

        sheet.getCell('A1').value = '2023-12-15';
        expect(input('start').value).toBe('2023-12-15');
        expect(input('end').value).toBe('2024-01-14');
    });

    test('stay empty when empty or cleared', () => {
        document.body.innerHTML = '<div id="S"><input type="date" id="start" data-cell="A1"></div>';
        const sheet = mount();
        expect(input('start').value).toBe('');

        type('start', '2024-02-28');
        type('start', '');
        expect(input('start').value).toBe('');
        expect(sheet.getCell('A1').value).toBe('');
    });

    test('are dates without data-type, and ignore data-format', () => {
        document.body.innerHTML = '<div id="S"><input type="date" id="start" data-cell="A1" data-format="number" value="2024-01-15"></div>';
        const sheet = mount();

        expect(sheet.getCell('A1').value).toBe(45306);
        expect(input('start').value).toBe('2024-01-15');

        type('start', '2024-01-16');
        expect(sheet.getCell('A1').value).toBe(45307);
    });
});

test('A date cell does not keep the previous date', () => {
    const workbook = Calx.createWorkbook();
    const sheet = workbook.createSheet('S');
    sheet.createCell('A1', { value: 1 });
    sheet.createCell('B1', { formula: '=IF(A1=1, 45306, "")', type: DataType.DATE });
    workbook.build();
    workbook.calculate();
    expect(sheet.getCell('B1').value).toBe(45306);

    sheet.getCell('A1').value = 2;
    expect(sheet.getCell('B1').value).toBe('');
});
