import { execFileSync } from 'child_process';
import * as path from 'path';

// Jest has its own globals, so the bundle is loaded by Node itself. Uses the built file in dist
test('the main bundle loads and calculates in Node', () => {
    const { main } = require('../../package.json');
    const script = `
        const { Calx } = require(${JSON.stringify(path.resolve(__dirname, '../..', main))});
        const workbook = Calx.createWorkbook();
        const sheet = workbook.createSheet('S');
        sheet.createCell('A1', { value: 2 });
        sheet.createCell('A2', { formula: 'A1*21' });
        workbook.build();
        workbook.calculate();
        console.log(sheet.getCellValue('A2'));
    `;
    expect(execFileSync(process.execPath, ['-e', script], { encoding: 'utf8' }).trim()).toBe('42');
});
