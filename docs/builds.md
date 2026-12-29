# Builds

| File | Contents | Size | Gzipped |
|------|----------|------|---------|
| `dist/index.js` | Core | 354 KB | 102 KB |
| `dist/calx.mjs` | Core, as an ES module | 354 KB | 102 KB |
| `dist/jquery.calx.js` | Core and jQuery plugin | 361 KB | 104 KB |
| `dist/calx.thin.js` | Core without Formula.js | 218 KB | 60 KB |
| `dist/jquery.calx.thin.js` | jQuery plugin without Formula.js | 225 KB | 62 KB |

Use a standard build unless your page already loads Formula.js, or you want to load it separately. The thin builds have the same functions and methods.

## Thin build in a page

Load Formula.js before Calx.js:

```html
<script src="https://cdn.jsdelivr.net/npm/@formulajs/formulajs/lib/browser/formula.min.js"></script>
<script src="node_modules/@xsanisty/calxjs/dist/calx.thin.js"></script>
<script>
    const workbook = Calx.createWorkbook();
</script>
```

For the jQuery plugin, load jQuery, then Formula.js, then `jquery.calx.thin.js`.

If the console says that `formulajs` is not defined, Formula.js is missing or is loaded after Calx.js.

## Thin build from npm

Formula.js is installed together with Calx.js, and the thin build loads it by itself:

```javascript
const Calx = require('@xsanisty/calxjs/thin');
```

The thin build is the `Calx` class itself. The standard build has named exports:

```javascript
const { Calx } = require('@xsanisty/calxjs');
```

## Examples

- [Core thin build](../examples/thin-build-example.html)
- [jQuery thin build](../examples/jquery-thin-build-example.html)
