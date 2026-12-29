// Theme, header and page list shared by all example pages. Load it in <head>.
(function () {
    const root = document.documentElement;
    const site = new URL('..', document.currentScript.src).href;
    const systemTheme = matchMedia('(prefers-color-scheme: dark)');

    // Every example page lists all of them. Addresses are relative to the root of the site
    const sections = {
        'jQuery plugin': [
            ['examples/jquery-basic.html', 'Basic calculator'],
            ['examples/jquery-datatypes.html', 'Data types'],
            ['examples/jquery-formatters.html', 'Formatters'],
            ['examples/jquery-dynamic-form.html', 'Dynamic form'],
            ['examples/jquery-multisheet.html', 'Multiple sheets'],
            ['examples/jquery-mortgage.html', 'Mortgage calculator'],
            ['examples/jquery-circular-reference.html', 'Circular reference'],
            ['examples/jquery-advanced.html', 'Quote builder'],
            ['examples/jquery-thin-build-example.html', 'Thin build']
        ],
        'Frameworks': [
            ['framework/vue/examples/basic.html', 'Vue'],
            ['framework/react/examples/basic.html', 'React'],
            ['framework/angular/examples/basic.html', 'Angular'],
            ['framework/svelte/examples/basic.html', 'Svelte'],
            ['framework/solid/examples/basic.html', 'Solid'],
            ['framework/lit/examples/basic.html', 'Lit']
        ],
        'Without jQuery': [
            ['examplesESM/index.html', 'Overview'],
            ['examplesESM/esm-basic.html', 'Basic calculator'],
            ['examplesESM/esm-datatypes.html', 'Data types'],
            ['examplesESM/esm-formatters.html', 'Formatters'],
            ['examplesESM/esm-dynamic-form.html', 'Dynamic form'],
            ['examplesESM/esm-multisheet.html', 'Multiple sheets'],
            ['examplesESM/esm-mortgage.html', 'Mortgage calculator'],
            ['examplesESM/esm-advanced.html', 'Named cells and ranges'],
            ['examplesESM/api-example.html', 'API usage'],
            ['examples/calx-element-basic.html', 'Mount an element'],
            ['examples/createElement.html', 'Export to JSON'],
            ['examples/thin-build-example.html', 'Thin build']
        ],
        'Tests': [
            ['examples/jquery-test-suite.html', 'jQuery test suite'],
            ['examples/test-auto-calx-address.html', 'Automatic addresses'],
            ['examples/test-createcell.html', 'Create cells'],
            ['examples/test-currency-mask.html', 'Currency input'],
            ['examples/test-date-arithmetic.html', 'Date arithmetic'],
            ['examples/browser-initial-values-test.html', 'Initial values'],
            ['examplesESM/test-suite.html', 'ES module test suite'],
            ['examplesESM/debug-values.html', 'ES module initial values']
        ]
    };

    // The framework samples need files that are built first, and are not in the repository
    let failed = false;
    addEventListener('error', event => {
        const script = event.target;
        if (!(script instanceof HTMLScriptElement) || (script.src && !script.src.startsWith(site))) return;
        failed = true;
        showBuildHelp();
    }, true);
    addEventListener('unhandledrejection', event => {
        // import() failed, browsers use different words for it
        if (!/import|module/i.test(event.reason?.message)) return;
        failed = true;
        showBuildHelp();
    });

    // The script can fail before the page is ready, or after
    function showBuildHelp() {
        const folder = location.href.slice(site.length).match(/^framework\/\w+/);
        const panel = document.getElementById('panel-result');
        if (!failed || !folder || !panel || document.getElementById('build-help')) return;

        const command = /react|lit/.test(folder[0]) ? 'build' : 'build:example';
        panel.insertAdjacentHTML('afterbegin', `
            <p id="build-help">
                This sample could not be loaded. If it is not built yet, run <code>npm install</code> and
                <code>npm run ${command}</code> in <code>${folder[0]}</code>.
            </p>
        `);
    }

    function savedTheme() {
        try {
            return localStorage.getItem('calx-theme');
        } catch (e) {
            return null; // storage is blocked
        }
    }

    function setTheme(theme) {
        root.dataset.theme = theme;
        const toggle = document.getElementById('theme-toggle');
        if (!toggle) return;
        toggle.title = theme === 'dark' ? 'Light mode' : 'Dark mode';
        toggle.setAttribute('aria-label', toggle.title);
    }

    function initialTheme() {
        const saved = savedTheme();
        if (saved === 'dark' || saved === 'light') return saved;
        return systemTheme.matches ? 'dark' : 'light';
    }

    // Set the theme before the page is drawn
    setTheme(initialTheme());

    // Follow the system until the reader picks a theme
    systemTheme.addEventListener('change', () => setTheme(initialTheme()));

    // Put the example in a "Result" tab, followed by tabs with its source
    function addTabs(main, snapshot) {
        // Compiled examples name their source file in <main data-source>, others show the page itself
        const file = main.dataset.source;
        const sources = /\.tsx?$/.test(file)
            ? [['typescript', 'TypeScript']]
            : [['markup', 'HTML'], ['javascript', 'JavaScript']];
        const example = [...main.childNodes].filter(node => !(node.matches && node.matches('h1, .intro')));

        main.insertAdjacentHTML('beforeend', `
            <div class="tabs" role="tablist" aria-label="Example">
                ${[['result', 'Result'], ...sources].map(([id, name]) => `
                    <button type="button" role="tab" id="tab-${id}" aria-controls="panel-${id}">${name}</button>
                `).join('')}
            </div>
            <div class="tab-panel" role="tabpanel" id="panel-result" aria-labelledby="tab-result"></div>
            ${sources.map(([id]) => `
                <div class="tab-panel" role="tabpanel" id="panel-${id}" aria-labelledby="tab-${id}" hidden>
                    <pre tabindex="0"><code>Loading...</code></pre>
                </div>
            `).join('')}
        `);
        document.getElementById('panel-result').append(...example);

        const tabs = [...main.querySelectorAll('.tabs > [role="tab"]')];
        let loaded = false;

        function select(selected) {
            tabs.forEach(tab => {
                tab.setAttribute('aria-selected', tab === selected);
                tab.tabIndex = tab === selected ? 0 : -1;
                document.getElementById(tab.getAttribute('aria-controls')).hidden = tab !== selected;
            });

            if (selected.id !== 'tab-result' && !loaded) {
                loaded = true;
                showSources(sources.map(([id]) => id), file, snapshot);
            }
        }

        tabs.forEach((tab, index) => {
            tab.addEventListener('click', () => select(tab));
            tab.addEventListener('keydown', event => {
                const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
                if (!step) return;
                const next = tabs[(index + step + tabs.length) % tabs.length];
                select(next);
                next.focus();
            });
        });

        select(tabs[0]);
    }

    async function showSources(languages, file, snapshot) {
        const blocks = languages.map(language => document.querySelector(`#panel-${language} code`));

        try {
            let source = snapshot;
            if (file || !snapshot) {
                const response = await fetch(file || location.href);
                if (!response.ok) throw new Error(response.statusText);
                source = await response.text();
            }

            const parts = languages.length === 1 ? [source.trim()] : splitSource(file ? source : exampleSource(source));
            blocks.forEach((block, index) => { block.textContent = parts[index]; });
        } catch (e) {
            blocks.forEach(block => { block.textContent = 'The code could not be loaded.'; });
            return;
        }

        highlight(blocks, languages);
    }

    // The part of the page that makes the example, without the layout shared by all pages
    function exampleSource(html) {
        const start = html.indexOf('>', html.indexOf('<main')) + 1;
        const end = html.indexOf('</main>', start);
        const libraries = (html.slice(0, start).match(/^[ \t]*<script[^]*?<\/script>/gm) || [])
            .filter(script => !script.includes('navigation.js'));
        const content = html.slice(start, end)
            .replace(/<h1>[^]*?<\/h1>/, '')
            .replace(/<p class="intro">[^]*?<\/p>/, '');
        const scripts = html.slice(end + '</main>'.length, html.lastIndexOf('</body>'));

        return [libraries.join('\n'), content, scripts].map(unindent).filter(Boolean).join('\n\n');
    }

    // Separate the inline scripts from the HTML. Scripts loaded from a file stay in the HTML
    function splitSource(source) {
        const scripts = [];
        const html = source.replace(
            /(?:<!--(?:(?!-->)[^])*-->\s*)?<script(?![^>]*(?:src=|importmap))[^>]*>([^]*?)<\/script>/g,
            (match, script) => {
                scripts.push(unindent(script));
                return '';
            }
        );

        return [html.trim().replace(/\n\s*\n(\s*\n)+/g, '\n\n'), scripts.join('\n\n')];
    }

    function unindent(text) {
        const lines = text.replace(/^(\s*\n)+/, '').trimEnd().split('\n');
        const indent = new RegExp(`^\\s{0,${lines[0].search(/\S|$/)}}`);
        return lines.map(line => line.replace(indent, '')).join('\n');
    }

    // Colors are optional, the code is readable without them
    async function highlight(blocks, languages) {
        const load = url => new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/' + url;
            script.onload = resolve;
            script.onerror = reject;
            document.head.append(script);
        });

        try {
            window.Prism = { manual: true };
            await load('prism.min.js');
            if (languages.includes('typescript')) await load('components/prism-typescript.min.js');
            blocks.forEach((block, index) => {
                const language = languages[index];
                block.innerHTML = Prism.highlight(block.textContent, Prism.languages[language], language);
            });
        } catch (e) { /* offline */ }
    }

    document.addEventListener('DOMContentLoaded', () => {
        // Opened from disk, the page can't be fetched for the source tabs. Keep it as it is now
        const snapshot = location.protocol === 'file:' ? root.outerHTML : null;

        const current = location.pathname.replace(/\/$/, '/index.html');
        const isCurrent = url => new URL(site + url).pathname === current;
        const link = (url, name) => `<a href="${site}${url}"${isCurrent(url) ? ' aria-current="page"' : ''}>${name}</a>`;
        const isOverview = isCurrent('examples/index.html');

        // Open the section of this page, the overview shows everything except the tests
        const isOpen = (title, pages) => isOverview ? title !== 'Tests' : pages.some(([url]) => isCurrent(url));

        document.body.insertAdjacentHTML('afterbegin', `
            <header class="header">
                <div class="header-inner">
                    <a href="${site}docs/index.html" class="brand">Calx.js</a>
                    <a href="${site}docs/index.html">Documentation</a>
                    <a href="${site}examples/index.html" aria-current="true">Examples</a>
                    <a href="https://github.com/xsanisty/calx.js" class="icon-link">
                        <svg class="icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>
                        <span class="icon-label">GitHub</span>
                    </a>
                    <button type="button" class="theme-toggle" id="theme-toggle">
                        <svg class="icon icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
                        <svg class="icon icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
                    </button>
                </div>
            </header>
            <div class="layout">
                <nav class="toc" aria-label="Examples">
                    ${link('examples/index.html', 'All examples')}
                    ${Object.entries(sections).map(([title, pages]) => `
                        <details${isOpen(title, pages) ? ' open' : ''}>
                            <summary>${title}</summary>
                            <ul>${pages.map(page => `<li>${link(...page)}</li>`).join('')}</ul>
                        </details>
                    `).join('')}
                </nav>
            </div>
        `);

        document.querySelector('.layout').append(document.querySelector('main'));

        // The overview pages have no example, and no other script
        if (document.scripts.length > 1) addTabs(document.querySelector('main'), snapshot);
        showBuildHelp();

        setTheme(root.dataset.theme);
        document.getElementById('theme-toggle').addEventListener('click', () => {
            const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
            setTheme(theme);
            try {
                localStorage.setItem('calx-theme', theme);
            } catch (e) { /* storage is blocked */ }
        });
    });
})();
