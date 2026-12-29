import * as path from 'path';
import * as ts from 'typescript';

// Compiles code that uses the package, with the definitions in dist
const root = path.resolve(__dirname, '../..');

const CORE = `
import { Calx, Workbook, DataType, CalxElement } from '@xsanisty/calxjs';
import type { Sheet, Cell, Data, CellData } from '@xsanisty/calxjs';

const data: Data = { sheets: { S: { cells: { A1: { value: 1, type: 'number' }, A2: { type: DataType.TEXT } } } } };
const workbook: Workbook = Calx.createWorkbookFromData(data);
const sheet: Sheet = workbook.getSheet('S');
const cell: Cell = workbook.createSheet('T').createCell('A1', { formula: 'A2*2' });
const result: any = Calx.createInterpreter().parse('1+1');
CalxElement.registerFormatter('unit', { format: value => value + ' kg' });

// @ts-expect-error
workbook.createSheet(5);
// @ts-expect-error
const wrong: CellData = { type: 'nonsense' };
`;

const THIN = `
import Calx from '@xsanisty/calxjs/thin';
Calx.createWorkbook().createSheet('S');
// @ts-expect-error
Calx.unknown();
`;

const JQUERY = `
import '@xsanisty/calxjs/jquery';
import '@xsanisty/calxjs/jquery-thin';
$('form').calx({ autoCalculate: true, data: { A1: { value: 1, type: 'number' } } }).addClass('ready');
$('form').calx('getCellValue', 'A1');
$.calx.registerFormatter('unit', { format: value => value + ' kg' });
// @ts-expect-error
$('form').calx({ autoCalculate: 'yes' });
`;

function compile(files: Record<string, string>, options: ts.CompilerOptions): string[] {
    const sources = new Map(Object.entries(files).map(([name, text]) => [path.join(root, name), text]));
    const compilerOptions: ts.CompilerOptions = {
        strict: true, noEmit: true, esModuleInterop: true, target: ts.ScriptTarget.ES2020,
        lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], types: ['jquery'], typeRoots: [path.join(root, 'node_modules/@types')],
        ...options
    };
    const host = ts.createCompilerHost(compilerOptions);
    const { fileExists, readFile, getSourceFile } = host;
    host.fileExists = name => sources.has(name) || fileExists(name);
    host.readFile = name => sources.get(name) ?? readFile(name);
    host.getSourceFile = (name, target, ...rest) => sources.has(name)
        ? ts.createSourceFile(name, sources.get(name)!, target)
        : getSourceFile(name, target, ...rest);

    const program = ts.createProgram([...sources.keys()], compilerOptions, host);
    return ts.getPreEmitDiagnostics(program).map(({ file, messageText }) =>
        `${file ? path.relative(root, file.fileName) : ''}: ${ts.flattenDiagnosticMessageText(messageText, '\n')}`
    );
}

test.each([
    ['Node', { 'core.ts': CORE, 'core.mts': CORE, 'thin.ts': THIN, 'jquery.ts': JQUERY },
        { module: ts.ModuleKind.Node16, moduleResolution: ts.ModuleResolutionKind.Node16 }],
    ['bundlers', { 'core.ts': CORE, 'thin.ts': THIN, 'jquery.ts': JQUERY },
        { module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler }]
])('the definitions work for %s', (_, files, options) => {
    expect(compile(files as unknown as Record<string, string>, options)).toEqual([]);
}, 60000);
