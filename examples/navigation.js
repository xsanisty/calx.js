// Theme, header and page list shared by all example pages. Load it in <head>.
(function () {
    const root = document.documentElement;
    const site = new URL('..', document.currentScript.src).href;
    const systemTheme = matchMedia('(prefers-color-scheme: dark)');

    const jqueryPages = {
        'jQuery plugin': [
            ['index.html', 'Overview'],
            ['jquery-basic.html', 'Basic calculator'],
            ['jquery-datatypes.html', 'Data types'],
            ['jquery-formatters.html', 'Formatters'],
            ['jquery-dynamic-form.html', 'Dynamic form'],
            ['jquery-multisheet.html', 'Multiple sheets'],
            ['jquery-mortgage.html', 'Mortgage calculator'],
            ['jquery-advanced.html', 'Formulas in JavaScript'],
            ['jquery-thin-build-example.html', 'Thin build']
        ],
        'Without jQuery': [
            ['../examplesESM/index.html', 'ES module examples'],
            ['calx-element-basic.html', 'Mount an element'],
            ['createElement.html', 'Export to JSON'],
            ['thin-build-example.html', 'Core thin build']
        ],
        'Tests': [
            ['jquery-test-suite.html', 'Test suite'],
            ['test-auto-calx-address.html', 'Automatic addresses'],
            ['test-createcell.html', 'Create cells'],
            ['test-currency-mask.html', 'Currency input'],
            ['test-date-arithmetic.html', 'Date arithmetic'],
            ['browser-initial-values-test.html', 'Initial values']
        ]
    };

    const esmPages = {
        'ES modules': [
            ['index.html', 'Overview'],
            ['esm-basic.html', 'Basic calculator'],
            ['esm-datatypes.html', 'Data types'],
            ['esm-formatters.html', 'Formatters'],
            ['esm-dynamic-form.html', 'Dynamic form'],
            ['esm-multisheet.html', 'Multiple sheets'],
            ['esm-mortgage.html', 'Mortgage calculator'],
            ['esm-advanced.html', 'Named cells and ranges'],
            ['api-example.html', 'API usage']
        ],
        'jQuery': [
            ['../examples/index.html', 'jQuery examples']
        ],
        'Tests': [
            ['test-suite.html', 'Test suite'],
            ['debug-values.html', 'Initial values']
        ]
    };

    const frameworkPages = {
        'Frameworks': [
            ['framework/vue/examples/basic.html', 'Vue'],
            ['framework/react/examples/basic.html', 'React'],
            ['framework/angular/examples/basic.html', 'Angular'],
            ['framework/svelte/examples/basic.html', 'Svelte'],
            ['framework/solid/examples/basic.html', 'Solid'],
            ['framework/lit/examples/basic.html', 'Lit']
        ].map(([url, name]) => [site + url, name]),
        'Without a framework': [
            [site + 'examples/index.html', 'jQuery examples'],
            [site + 'examplesESM/index.html', 'ES module examples']
        ]
    };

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
        if (toggle) toggle.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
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

    document.addEventListener('DOMContentLoaded', () => {
        const current = location.pathname.replace(/\/$/, '/index.html');
        const isCurrent = url => new URL(url, location.href).pathname === current;
        const pages = location.href.startsWith(site + 'framework/') ? frameworkPages
            : location.href.startsWith(site + 'examplesESM/') ? esmPages
            : jqueryPages;

        document.body.insertAdjacentHTML('afterbegin', `
            <header class="header">
                <div class="header-inner">
                    <a href="${site}docs/index.html" class="brand">Calx.js</a>
                    <a href="${site}docs/index.html">Documentation</a>
                    <a href="https://github.com/xsanisty/calx.js">GitHub</a>
                    <button type="button" class="theme-toggle" id="theme-toggle"></button>
                </div>
            </header>
            <div class="layout">
                <nav class="toc" aria-label="Examples">
                    ${Object.entries(pages).map(([title, links]) => `
                        <h2>${title}</h2>
                        <ul>
                            ${links.map(([url, name]) => `
                                <li><a href="${url}"${isCurrent(url) ? ' aria-current="page"' : ''}>${name}</a></li>
                            `).join('')}
                        </ul>
                    `).join('')}
                </nav>
            </div>
        `);

        document.querySelector('.layout').append(document.querySelector('main'));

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
