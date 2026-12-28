/**
 * update() follows elements that are added to and removed from the page, in both page bindings
 */
import * as fs from 'fs';
import * as path from 'path';
import { Calx } from '../../src/Calx';

let $: any;

beforeAll(() => {
    const file = path.join(__dirname, '../../legacy/jquery-1.9.1.min.js');
    // Hide the CommonJS module, so that jQuery registers itself on window
    new Function('module', 'exports', 'define', fs.readFileSync(file, 'utf8')).call(window);
    $ = (window as any).jQuery;
    require('../../src/jquery.calx');
});

const bindings: Record<string, () => { workbook: any, update: () => void }> = {
    'jQuery plugin': () => {
        const $sheets = $('#page > div').calx();
        return { workbook: $sheets.calx('getWorkbook'), update: () => $sheets.calx('update') };
    },
    'workbook.update()': () => {
        const workbook: any = Calx.createWorkbookFromElement('page');
        return { workbook, update: () => workbook.update() };
    }
};

const row = (n: number, price: number, quantity: number) => `<p id="row${n}">
    <input data-cell="A${n}" value="${price}"><input data-cell="B${n}" value="${quantity}">
    <span data-cell="C${n}" data-formula="A${n}*B${n}" data-format="currency"></span></p>`;

const find = (selector: string) => document.querySelector(selector) as HTMLInputElement;
const cellOf = (address: string, sheet = 'Invoice') => find(`#${sheet} [data-cell="${address}"]`);
const add = (html: string, selector = '#rows') => find(selector).insertAdjacentHTML('beforeend', html);

const type = (element: HTMLInputElement, value: string) => {
    element.value = value;
    $(element).trigger('input').trigger('change');
    ['input', 'change'].forEach(name => element.dispatchEvent(new Event(name, { bubbles: true })));
};

describe.each(Object.keys(bindings))('update: %s', name => {
    let workbook: any;
    let update: () => void;
    let invoice: any;

    beforeEach(() => {
        document.body.innerHTML = `<div id="page">
            <div id="Invoice" data-sheet="Invoice">
                <div id="rows">${row(2, 10, 2)}${row(3, 5, 1)}</div>
                <b data-cell="C100" data-formula="SUM(C2:C50)"></b>
                <b data-formula="C100*Rate"></b>
            </div>
            <div id="Config" data-sheet="Config">
                <input data-cell="A1" data-var="Rate" value="0.1">
                <b data-cell="A2" data-formula="Invoice!C4+1"></b>
                <b data-cell="A3" data-formula="SUM(Invoice!C:C)"></b>
            </div>
        </div>`;
        ({ workbook, update } = bindings[name]());
        invoice = workbook.getSheet('Invoice');
    });

    test('adds cells for new elements and keeps the others', () => {
        const kept = invoice.getCell('A2');
        const total = invoice.getCell('C100');
        add(row(4, 7, 3));
        update();

        expect(cellOf('C4').textContent).toBe('$21.00');
        expect(cellOf('C100').textContent).toBe('46');
        expect(cellOf('CALX1').textContent).toBe('4.6000000000000005');
        expect(cellOf('A2', 'Config').textContent).toBe('22');
        expect(cellOf('A3', 'Config').textContent).toBe('92');

        expect(workbook.getSheet('Invoice')).toBe(invoice);
        expect(invoice.getCell('A2')).toBe(kept);
        expect(invoice.getCell('C100')).toBe(total);
    });

    test('new cells are followed when they change', () => {
        add(row(4, 7, 3));
        update();
        type(cellOf('A4'), '10');

        expect(cellOf('C4').textContent).toBe('$30.00');
        expect(cellOf('C100').textContent).toBe('55');
        expect(cellOf('A2', 'Config').textContent).toBe('31');
    });

    test('removes the cells of removed elements', () => {
        find('#row2').remove();
        update();

        expect(invoice.getCellIfExists('A2')).toBeNull();
        expect(cellOf('C100').textContent).toBe('5');

        type(cellOf('A3'), '6');
        expect(cellOf('C100').textContent).toBe('6');
    });

    test('a replaced row is read again, at the same address', () => {
        find('#row2').remove();
        add(row(2, 100, 1));
        update();

        expect(cellOf('C100').textContent).toBe('105');
        type(cellOf('A2'), '1');
        expect(cellOf('C100').textContent).toBe('6');
    });

    test('keeps typed values, and values and formulas set from code', () => {
        type(cellOf('A2'), '3');
        invoice.getCell('Z1').value = 99;
        invoice.getCell('C3').formula = 'A3*1000.126';
        add(row(4, 0, 0));
        update();

        expect(invoice.getCellValue('A2')).toBe(3);
        expect(invoice.getCellValue('Z1')).toBe(99);
        expect(invoice.getCell('C3').formula).toBe('A3*1000.126');
        expect(cellOf('C100').textContent).toBe('5006.63');
    });

    test('reads values and formulas that were changed on the page', () => {
        cellOf('A2').value = '20';
        cellOf('C3').setAttribute('data-formula', 'A3*B3*100');
        update();

        expect(cellOf('C2').textContent).toBe('$40.00');
        expect(cellOf('C100').textContent).toBe('540');
    });

    test('does not lose digits that the format hides', () => {
        add('<input data-cell="D1" data-format="currency" value="1.005">');
        update();
        expect(cellOf('D1').value).toBe('$1.00');
        update();
        expect(invoice.getCellValue('D1')).toBe(1.005);
    });

    test('formulas without an address get an unused one', () => {
        add('<i data-formula="1+1"></i>');
        update();
        const first = find('#rows i');
        expect(first.getAttribute('data-cell')).not.toBe('CALX1');
        expect(first.textContent).toBe('2');
        expect(invoice.getCell('CALX1').formula).toBe('C100*Rate');
    });

    test('names come and go with their elements', () => {
        add('<p id="extra"><input data-cell="E1" data-var="Extra" value="4"><i data-cell="E2" data-formula="Extra*2"></i></p>');
        update();
        expect(cellOf('E2').textContent).toBe('8');

        find('#extra').remove();
        add('<i data-cell="E3" data-formula="Extra*2"></i>');
        update();
        expect(workbook.nameManager.has('Extra')).toBe(false);
        expect(workbook.nameManager.has('Rate')).toBe(true);
        expect(cellOf('E3').textContent).toBe('#NAME?');
    });

    test('a second element for a cell shows it without changing it', () => {
        add('<i data-cell="A2"></i>');
        update();
        expect(find('#rows i').textContent).toBe('10');

        find('#rows i').remove();
        update();
        expect(invoice.getCellValue('A2')).toBe(10);
    });

    test('gives the same result as starting again', () => {
        find('#row3').remove();
        add(row(4, 7, 3) + row(5, 1, 9));
        update();
        type(cellOf('B5'), '4');

        const shown = () => Array.from(document.querySelectorAll<HTMLInputElement>('[data-cell]'))
            .map(element => `${element.dataset.cell}=${element.value ?? element.textContent}`);
        const updated = shown();
        ({ workbook } = bindings[name]());
        expect(updated).toEqual(shown());
    });
});

test('jQuery plugin: update returns the selection, and waits for calculate without autoCalculate', () => {
    document.body.innerHTML = '<div id="S"><input data-cell="A1" value="2"><b data-cell="B1" data-formula="SUM(A1:A3)"></b></div>';
    const $sheet = $('#S').calx({ autoCalculate: false, data: { A2: { value: 5 } } });
    add('<input data-cell="A2" value="1"><input data-cell="A3" value="4">', '#S');

    expect($sheet.calx('update')).toBe($sheet);
    expect(cellOf('B1', 'S').textContent).toBe('7');
    $sheet.calx('calculate');
    expect(cellOf('B1', 'S').textContent).toBe('11'); // the data option wins for A2
});

test('CalxElement: sheets are added and removed with their elements', () => {
    document.body.innerHTML = '<div id="page"><div data-sheet="One"><input data-cell="A1" value="1"></div></div>';
    const workbook: any = Calx.createWorkbookFromElement('page');
    add('<div data-sheet="Two" id="Two"><b data-cell="A1" data-formula="One!A1*5"></b></div>', '#page');
    workbook.update();
    expect(cellOf('A1', 'Two').textContent).toBe('5');

    type(find('[data-sheet=One] input'), '2');
    expect(cellOf('A1', 'Two').textContent).toBe('10');

    find('#Two').remove();
    workbook.update();
    expect(workbook.getSheet('Two').getCellIfExists('A1')).toBeNull();
});

test('workbook.update() explains what to do without an element', () => {
    expect(() => Calx.createWorkbook().update()).toThrow('no element to update from');
});
