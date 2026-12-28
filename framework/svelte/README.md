# CalxJS Svelte Components

Svelte components for the CalxJS spreadsheet engine. Compatible with Svelte 4 and 5.

## Installation

```bash
npm install @xsanisty/calxjs-svelte @xsanisty/calxjs svelte
```

## Usage

### Import Components

```javascript
import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-svelte';
```

### Basic Example

```svelte
<script>
  import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-svelte';
</script>

<Calx autoCalculate={true}>
  <Workbook name="main">
    <Sheet name="Calculator">
      <label>Price: <input data-cell="A1" type="number" value="100" /></label>
      <label>Quantity: <input data-cell="A2" type="number" value="5" /></label>
      <p>Total: <span data-cell="A3" data-formula="A1*A2" data-format="currency"></span></p>
    </Sheet>
  </Workbook>
</Calx>
```

## Components

### `<Calx>`

Root component that manages the CalxJS context using Svelte stores.

**Props:**
- `autoCalculate` (boolean): Enable automatic calculation on changes (default: `true`)

**Example:**
```svelte
<Calx autoCalculate={true}>
  <!-- workbooks go here -->
</Calx>
```

### `<Workbook>`

Manages a CalxJS workbook instance.

**Props:**
- `name` (string): Unique workbook identifier (default: `'default'`)
- `dataSource` (string | object): URL or object to load initial data from

**Example:**
```svelte
<Workbook name="main" dataSource="/api/data.json">
  <!-- sheets go here -->
</Workbook>
```

### `<Sheet>`

Represents a worksheet within a workbook.

**Props:**
- `name` (string, required): Sheet name

**Example:**
```svelte
<Sheet name="Sheet1">
  <!-- HTML with data-cell elements -->
</Sheet>
```

## Cell Attributes

Elements with these data attributes become CalxJS cells:

### `data-cell`
Cell address (e.g., "A1", "B5")

### `data-formula`
Formula to calculate (with or without leading `=`)

### `data-type`
Data type: `number`, `text`, `date`, `boolean`

### `data-format`
Display format: `currency`, `percentage`, `date`, or custom format

## Examples

### Shopping Cart Component

```svelte
<script>
  import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-svelte';
</script>

<Calx autoCalculate={true}>
  <Workbook name="cart">
    <Sheet name="Items">
      <div>
        <label>Price: <input data-cell="A1" type="number" value="99.99" /></label>
        <label>Qty: <input data-cell="A2" type="number" value="2" /></label>
        <label>Tax Rate: <input data-cell="A3" type="number" value="0.08" /></label>
      </div>
      <div>
        <p>Subtotal: <span data-cell="B1" data-formula="A1*A2" data-format="currency"></span></p>
        <p>Tax: <span data-cell="B2" data-formula="B1*A3" data-format="currency"></span></p>
        <p>Total: <span data-cell="B3" data-formula="B1+B2" data-format="currency"></span></p>
      </div>
    </Sheet>
  </Workbook>
</Calx>
```

### Date Calculator Component

```svelte
<script>
  import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-svelte';
</script>

<Calx autoCalculate={true}>
  <Workbook name="dates">
    <Sheet name="Timeline">
      <label>Start: <input data-cell="A1" type="date" value="2024-01-01" data-type="date" /></label>
      <label>Days: <input data-cell="A2" type="number" value="30" /></label>
      <p>End Date: <span data-cell="A3" data-formula="A1+A2" data-format="date"></span></p>
    </Sheet>
  </Workbook>
</Calx>
```

### Statistics Component

```svelte
<script>
  import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-svelte';
</script>

<Calx autoCalculate={true}>
  <Workbook name="stats">
    <Sheet name="Data">
      <div>
        <input data-cell="A1" type="number" value="10" />
        <input data-cell="A2" type="number" value="20" />
        <input data-cell="A3" type="number" value="30" />
        <input data-cell="A4" type="number" value="40" />
        <input data-cell="A5" type="number" value="50" />
      </div>
      <div>
        <p>Sum: <span data-cell="B1" data-formula="SUM(A1:A5)"></span></p>
        <p>Average: <span data-cell="B2" data-formula="AVERAGE(A1:A5)"></span></p>
        <p>Max: <span data-cell="B3" data-formula="MAX(A1:A5)"></span></p>
        <p>Min: <span data-cell="B4" data-formula="MIN(A1:A5)"></span></p>
      </div>
    </Sheet>
  </Workbook>
</Calx>
```

### With Reactive Variables

```svelte
<script>
  import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-svelte';

  let price = 100;
  let quantity = 5;
</script>

<Calx autoCalculate={true}>
  <Workbook name="main">
    <Sheet name="Calculator">
      <label>
        Price:
        <input data-cell="A1" type="number" bind:value={price} />
      </label>
      <label>
        Quantity:
        <input data-cell="A2" type="number" bind:value={quantity} />
      </label>
      <p>
        Total:
        <span data-cell="A3" data-formula="A1*A2" data-format="currency"></span>
      </p>
    </Sheet>
  </Workbook>
</Calx>
```

## Features

✅ **Svelte 4 & 5** - Compatible with both versions
✅ **Stores** - Uses Svelte stores for reactive state
✅ **Context API** - Uses getContext/setContext for component communication
✅ **Reactive** - Automatically updates when inputs change
✅ **Excel Formulas** - 400+ functions via FormulaJS
✅ **Formatting** - Currency, percentage, date formatting
✅ **Data Loading** - Load initial data from JSON/APIs
✅ **Two-way Binding** - Works with Svelte's bind directive
✅ **Lifecycle** - Proper cleanup with onDestroy

## Browser Support

Works in all modern browsers that support Svelte:
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Development

```bash
# Install dependencies
npm install

# Build library
npm run build

# Development server
npm run dev
```

## License

MIT
