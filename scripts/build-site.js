/**
 * Puts the documentation, the examples and the framework samples in site/, ready to upload to a web server.
 * The documentation is the home page. Run it with: npm run build:site
 */
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const { promisify } = require('util');

const run = promisify(exec);
const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'site');

/** Script that builds the files of each sample, and the folder they are in */
const FRAMEWORKS = {
    vue: ['build:example', 'examples-dist'],
    react: ['build', 'dist'],
    angular: ['build:example', 'examples-dist'],
    svelte: ['build:example', 'examples-dist'],
    solid: ['build:example', 'examples-dist'],
    lit: ['build', 'dist']
};

const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

function write(file, content) {
    const target = path.join(SITE, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
}

/** Replace text that has to be there, so a change in the source can't be missed */
function replace(text, from, to) {
    if (!text.includes(from)) throw new Error(`"${from}" was not found, update scripts/build-site.js`);
    return text.split(from).join(to);
}

/** Source maps are not uploaded */
const withoutSourceMap = text => text.replace(/\n?\/\/# sourceMappingURL=\S+\s*$/, '\n');

/** Copy the files of a folder with one of the extensions */
function copy(folder, extensions) {
    fs.readdirSync(path.join(ROOT, folder), { withFileTypes: true }).forEach(entry => {
        const file = path.posix.join(folder, entry.name);
        if (entry.isDirectory()) return copy(file, extensions);
        if (!extensions.includes(path.extname(entry.name))) return;

        const text = withoutSourceMap(read(file));
        // The documentation is the home page here
        write(file, ['.html', '.js'].includes(path.extname(file)) ? text.split('docs/index.html').join('index.html') : text);
    });
}

async function buildFramework(name) {
    const cwd = path.join(ROOT, 'framework', name);
    const [script, output] = FRAMEWORKS[name];

    if (!fs.existsSync(path.join(cwd, 'node_modules'))) await run('npm install', { cwd });
    await run(`npm run ${script}`, { cwd });

    copy(`framework/${name}/${output}`, ['.js', '.css']);
    // The pages, and the sources they show in a tab
    copy(`framework/${name}/examples`, ['.html', '.vue', '.svelte', '.ts', '.tsx']);
}

/** Find links and scripts in the pages that lead to a file that is not there */
function findBrokenLinks() {
    const files = fs.readdirSync(SITE, { recursive: true }).filter(file => file.endsWith('.html'));

    return files.flatMap(file => {
        // Code samples have links that are not meant for this site
        const html = fs.readFileSync(path.join(SITE, file), 'utf8').replace(/<pre>[^]*?<\/pre>/g, '');
        const links = [
            ...html.matchAll(/<(?:a|link|script|main)\b[^>]*?\s(?:href|src|data-source)="([^"]+)"/g),
            ...html.matchAll(/(?:from |import\()'(\.[^']+)'/g),
            ...html.matchAll(/"@xsanisty\/calxjs": "([^"]+)"/g)
        ].map(match => match[1].split('#')[0]);

        return links
            .filter(link => link && !/^[a-z]+:/i.test(link))
            .filter(link => !fs.existsSync(path.join(SITE, path.dirname(file), link)))
            .map(link => `${file}: ${link}`);
    });
}

async function build() {
    fs.rmSync(SITE, { recursive: true, force: true });

    // The home page is docs/index.html, moved up one folder
    write('index.html', replace(replace(read('docs/index.html'), '"../', '"'), 'href="docs.css"', 'href="docs/docs.css"'));
    copy('docs', ['.css']);
    copy('examples', ['.html', '.css', '.js']);
    copy('examplesESM', ['.html']);

    ['index', 'calx.esm', 'calx.thin', 'jquery.calx', 'jquery.calx.thin'].forEach(name => {
        write(`dist/${name}.js`, withoutSourceMap(read(`dist/${name}.js`)));
    });

    await Promise.all(Object.keys(FRAMEWORKS).map(buildFramework));

    const broken = findBrokenLinks();
    if (broken.length) throw new Error(`Broken links:\n${broken.join('\n')}`);

    console.log(`The site is ready in ${path.relative(process.cwd(), SITE) || '.'}/`);
}

build().catch(error => {
    // The output of a failed command says more than the error
    console.error([error.message, error.stdout, error.stderr].filter(Boolean).join('\n'));
    process.exit(1);
});
