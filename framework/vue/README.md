# CalxJS Vue Components

Vue 3 components for CalxJS spreadsheet engine with declarative template syntax.

## Installation

```bash
npm install @xsanisty/calxjs @xsanisty/calxjs-vue
```

## Usage

### Register Components

```javascript
import { createApp } from 'vue'
import CalxVue from '@xsanisty/calxjs-vue'
import App from './App.vue'

const app = createApp(App)
app.use(CalxVue)
app.mount('#app')
```

### Basic Example

```vue
<template>
  <Calx :auto-calculate="true">
    <Workbook name="main">
      <Sheet name="Calculator">
        <div>
          <input data-cell="A1" type="number" value="10" />
          <input data-cell="B1" type="number" value="20" />
          <span data-cell="C1" data-formula="A1+B1"></span>
        </div>
      </Sheet>
    </Workbook>
  </Calx>
</template>
```

## Component API

### `<Calx>`

Root component that provides CalxJS context to child components.

**Props:**
- `autoCalculate` (Boolean, default: `true`) - Automatically calculate formulas on value changes

### `<Workbook>`

Container for sheets and data management.

**Props:**
- `name` (String, required) - Unique workbook identifier
- `dataSource` (String | Object) - JSON data source URL or object

**Events:**
- `@ready` - Emitted when workbook is initialized
- `@calculated` - Emitted after calculation

**Methods (via ref):**
- `calculate()` - Manually trigger calculation
- `build()` - Rebuild dependency tree
- `getSheet(name)` - Get sheet instance

### `<Sheet>`

Container for cells and formulas.

**Props:**
- `name` (String, required) - Sheet name

**Events:**
- `@ready` - Emitted when sheet is initialized
- `@calculated` - Emitted after calculation

## Cell Attributes

### `data-cell`
Cell address (e.g., "A1", "B2")

### `data-formula`
Formula expression (with or without leading `=`)

```html
<span data-cell="C1" data-formula="A1+B1"></span>
<span data-cell="D1" data-formula="SUM(A1:A10)"></span>
```

### `data-type`
Cell data type: `number`, `text`, `date`, `boolean`

```html
<input data-cell="A1" data-type="number" />
<input data-cell="B1" data-type="date" type="date" />
```

### `data-format`
Display format: `currency`, `percentage`, `date`

```html
<span data-cell="C1" data-formula="A1*B1" data-format="currency"></span>
<span data-cell="D1" data-formula="A1/B1" data-format="percentage"></span>
```

## Advanced Examples

### Shopping Cart

```vue
<template>
  <Calx>
    <Workbook name="cart">
      <Sheet name="Items">
        <div class="cart">
          <input data-cell="A1" placeholder="Product" />
          <input data-cell="B1" type="number" placeholder="Price" />
          <input data-cell="C1" type="number" placeholder="Quantity" />
          <span data-cell="D1" data-formula="B1*C1" data-format="currency"></span>
        </div>
        <div class="total">
          Total: <span data-cell="E1" data-formula="SUM(D1:D10)" data-format="currency"></span>
        </div>
      </Sheet>
    </Workbook>
  </Calx>
</template>
```

### With External Data Source

```vue
<template>
  <Calx>
    <Workbook name="reports" data-source="/api/data.json">
      <Sheet name="Summary">
        <!-- Cells will be populated from data source -->
      </Sheet>
    </Workbook>
  </Calx>
</template>
```

### Programmatic Access

```vue
<template>
  <Calx>
    <Workbook ref="workbookRef" name="main" @ready="onReady">
      <Sheet name="Sheet1">
        <input data-cell="A1" />
        <span data-cell="B1" data-formula="A1*100"></span>
      </Sheet>
    </Workbook>
  </Calx>
</template>

<script setup>
import { ref } from 'vue'

const workbookRef = ref(null)

function onReady(workbook) {
  console.log('Workbook ready:', workbook)
}

function manualCalculate() {
  workbookRef.value?.calculate()
}

function getValue() {
  const sheet = workbookRef.value?.getSheet('Sheet1')
  const value = sheet?.getCellValue('B1')
  console.log('B1 value:', value)
}
</script>
```

## Features

✅ **Reactive** - Automatic updates on input changes
✅ **Declarative** - Template-based API
✅ **Type Safe** - Full TypeScript support
✅ **Excel Compatible** - 400+ Excel functions
✅ **Date Support** - UTC date handling
✅ **Formatting** - Currency, percentage, date formats
✅ **External Data** - Load from JSON files or APIs

## Browser Support

- Vue 3.0+
- Modern browsers (Chrome, Firefox, Safari, Edge)
- IE11 not supported

## License

MIT
