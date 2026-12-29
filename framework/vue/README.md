# Calx.js for Vue

Vue 3 components for [Calx.js](../../readme.md).

## Install

```bash
npm install @xsanisty/calxjs @xsanisty/calxjs-vue vue
```

The packages are not on npm yet. Until they are, [build them from this repository](../README.md#build-and-run-the-samples).

## Usage

```vue
<script setup>
import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-vue';
</script>

<template>
  <Calx>
    <Workbook name="shop">
      <Sheet name="Order">
        <input data-cell="A1" type="number" value="99.99" />
        <input data-cell="A2" type="number" value="2" />
        <span data-cell="A3" data-formula="A1*A2" data-format="currency"></span>
      </Sheet>
    </Workbook>
  </Calx>
</template>
```

To register the components for the whole app, use the plugin. The names are then `Calx`, `CalxWorkbook` and `CalxSheet`:

```javascript
import CalxVue from '@xsanisty/calxjs-vue';

createApp(App).use(CalxVue).mount('#app');
```

## Components

**`<Calx>`** holds the workbooks.

- `autoCalculate`: recalculate when a value changes. Default `true`.

**`<Workbook>`** holds the sheets. Formulas can use any sheet in the same workbook.

- `name`: default `'default'`.
- `dataSource`: sheets to load, see [Load data](#load-data).
- `@ready`: the workbook is created. Receives the workbook. The sheets are not there yet.
- `@calculated`: the page is updated after a change on any sheet. Receives the workbook.
- Methods, through a template ref: `calculate()`, `build()` and `getSheet(name)`.

**`<Sheet>`** holds the cells.

- `name`: required, and unique on the page.
- `@ready`: the cells are created and calculated. Receives the sheet.
- `@calculated`: the page is updated after a change.

## Cells

Any element with `data-cell` inside a sheet is a cell. Inputs and textareas set values, other elements show results.

```html
<input data-cell="A1" type="date" value="2024-01-15" />
<input data-cell="A2" type="number" value="30" />
<span data-cell="A3" data-formula="A1+A2" data-format="date"></span>
```

The attributes are the same in all frameworks, see [Cell attributes](../README.md#cell-attributes).

## Read values

```vue
<script setup>
import { ref } from 'vue';
import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-vue';

const workbook = ref(null);

function showTotal() {
  alert(workbook.value.getSheet('Order').getCellValue('A3'));
}
</script>

<template>
  <Calx>
    <Workbook ref="workbook" name="shop">
      <Sheet name="Order">
        <input data-cell="A1" type="number" value="99.99" />
        <input data-cell="A2" type="number" value="2" />
        <span data-cell="A3" data-formula="A1*A2" data-format="currency"></span>
      </Sheet>
    </Workbook>
  </Calx>
  <button @click="showTotal">Show total</button>
</template>
```

## Load data

`dataSource` takes an object with sheets that formulas can use, or the URL of a JSON file with the same content.

```vue
<script setup>
import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-vue';

const rates = {
  sheets: {
    Rates: { cells: { A1: { value: 0.08 } } }
  }
};
</script>

<template>
  <Calx>
    <Workbook name="shop" :data-source="rates">
      <Sheet name="Order">
        <input data-cell="A1" type="number" value="100" />
        <span data-cell="A2" data-formula="A1*Rates!A1" data-format="currency"></span>
      </Sheet>
    </Workbook>
  </Calx>
</template>
```

Loaded data can also fill the sheets in the template. For a cell that is in both, the loaded value replaces the value in the template, but a formula in the template is kept. When the URL changes, the new data is loaded.

## Without a bundler

Load Vue, Calx.js and the UMD build with script tags:

```html
<script src="https://unpkg.com/vue@3/dist/vue.global.prod.js"></script>
<script src="path/to/calxjs/dist/index.js"></script>
<script src="path/to/calxjs-vue/dist/index.umd.js"></script>
<script>
  Vue.createApp({ /* ... */ }).use(CalxVue.default).mount('#app');
</script>
```

In a template written in the HTML page, use `<calx>`, `<calx-workbook>` and `<calx-sheet>`.

## Build

```bash
cd framework/vue
npm install
npm run build          # the package, in dist/
npm run build:example  # the sample app
```

The sample is [examples/basic.html](examples/basic.html). Open it through a web server that serves the root of the repository.

## License

MIT
