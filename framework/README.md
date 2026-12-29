# Calx.js framework components

Components that connect [Calx.js](../readme.md) to a framework. You mark up cells in your template with `data-cell` and `data-formula`, and the components create the sheets, calculate the formulas and update the page as people type.

| Framework | Package | Versions | Guide |
|---|---|---|---|
| Vue | `@xsanisty/calxjs-vue` | 3 | [vue/](vue/README.md) |
| React | `@xsanisty/calxjs-react` | 18 | [react/](react/README.md) |
| Angular | `@xsanisty/calxjs-angular` | 19 to 21 | [angular/](angular/README.md) |
| Svelte | `@xsanisty/calxjs-svelte` | 4 and 5 | [svelte/](svelte/README.md) |
| Solid | `@xsanisty/calxjs-solid` | 1.8 or later | [solid/](solid/README.md) |
| Lit (web components) | `@xsanisty/calxjs-lit` | 3 | [lit/](lit/README.md) |

The packages are not on npm yet. Until they are, build them from this repository (see [Build and run the samples](#build-and-run-the-samples)).

## Usage

Install the package of your framework together with Calx.js. The components import Calx.js themselves, there is nothing to set up.

Put sheets in a workbook, and cells in a sheet. Vue, React, Svelte and Solid use the same three components:

```jsx
<Calx>
  <Workbook name="main">
    <Sheet name="Order">
      <input data-cell="A1" type="number" value="10" />
      <span data-cell="B1" data-formula="A1*100"></span>
    </Sheet>
  </Workbook>
</Calx>
```

In React, use `defaultValue` instead of `value`, so that the input stays editable.

Angular and Lit use elements:

```html
<calx-container>
  <calx-workbook name="main">
    <calx-sheet name="Order">
      <input data-cell="A1" type="number" value="10" />
      <span data-cell="B1" data-formula="A1*100"></span>
    </calx-sheet>
  </calx-workbook>
</calx-container>
```

Formulas can use other sheets in the same workbook, for example `Order!A1*2`.

### Without a bundler

Vue and React also have a UMD build for script tags. It uses the global that the Calx.js script creates, so load Calx.js first. See the [Vue](vue/README.md#without-a-bundler) and [React](react/README.md#without-a-bundler) guides. For Lit, use an import map.

## Cell attributes

| Attribute | Value |
|---|---|
| `data-cell` | Cell address, such as `A1`. Required. |
| `data-formula` | Formula, with or without `=` at the start. |
| `data-type` | `number`, `text`, `date` or `boolean`. Date inputs are dates without it. |
| `data-format` | `currency`, `percentage` or `date`. Applies to output elements, not inputs. |

## Build and run the samples

Each folder has a sample in `examples/basic.html`. Built files are not in the repository, so build the package first:

```bash
cd framework/vue
npm install
npm run build          # the package, in dist/
npm run build:example  # the sample; React and Lit do not have this step
```

Then open `framework/vue/examples/basic.html` through a web server that serves the root of the repository, for example with `npx http-server` started there.

## License

MIT
