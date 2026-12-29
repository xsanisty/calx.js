import { execFileSync } from 'child_process';
import * as path from 'path';
import { pathToFileURL } from 'url';

// Jest has its own globals, so the bundles are loaded by Node itself. Uses the built files in dist
describe('the package in Node', () => {
    const entry = require('../../package.json').exports['.'];
    const resolve = (file: string) => path.resolve(__dirname, '../..', file);
    const run = (type: string, load: string) => execFileSync(process.execPath, [`--input-type=${type}`, '-e', `
        ${load}
        const workbook = Calx.createWorkbook();
        const sheet = workbook.createSheet('S');
        sheet.createCell('A1', { value: 2 });
        sheet.createCell('A2', { formula: 'A1*21' });
        workbook.build();
        workbook.calculate();
        console.log(sheet.getCellValue('A2'));
    `], { encoding: 'utf8' }).trim();

    test('loads with require', () => {
        expect(run('commonjs', `const { Calx } = require(${JSON.stringify(resolve(entry.require))});`)).toBe('42');
    });

    test('loads with import', () => {
        // Older versions of Node don't detect that a .js file is a module
        expect(entry.import).toMatch(/\.mjs$/);
        const url = pathToFileURL(resolve(entry.import)).href;
        expect(run('module', `import { Calx } from ${JSON.stringify(url)};`)).toBe('42');
    });
});
