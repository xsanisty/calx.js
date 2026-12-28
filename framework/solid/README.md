# CalxJS SolidJS Components

SolidJS components for CalxJS - Build reactive spreadsheet applications with SolidJS.

## Installation

```bash
npm install @xsanisty/calxjs-solid solid-js @xsanisty/calxjs
```

## Features

- ✅ **Fine-Grained Reactivity** - Leverages SolidJS's reactive system
- ✅ **Lightweight** - Small bundle size with minimal overhead
- ✅ **TypeScript Support** - Full type definitions included
- ✅ **Context API** - Component communication via SolidJS context
- ✅ **JSX Integration** - Native JSX support with Solid

## Quick Start

```tsx
import { render } from 'solid-js/web';
import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-solid';

function App() {
  return (
    <Calx autoCalculate={true}>
      <Workbook name="main">
        <Sheet name="Sheet1">
          <input data-cell="A1" type="number" value="10" />
          <input data-cell="B1" type="number" value="20" />
          <span data-cell="C1" data-formula="A1+B1" />
        </Sheet>
      </Workbook>
    </Calx>
  );
}

render(() => <App />, document.getElementById('app')!);
```

## Components

### `<Calx>`

Root component providing CalxJS context.

```tsx
<Calx autoCalculate={true}>
  {/* Workbooks go here */}
</Calx>
```

**Props:**
- `autoCalculate?: boolean` - Enable automatic recalculation (default: `true`)

### `<Workbook>`

Manages a CalxJS workbook instance.

```tsx
<Workbook name="main" dataSource={data}>
  {/* Sheets go here */}
</Workbook>
```

**Props:**
- `name: string` - Unique workbook identifier
- `dataSource?: string | object` - Data to load into the workbook

### `<Sheet>`

Represents a worksheet within a workbook.

```tsx
<Sheet name="Sheet1">
  <input data-cell="A1" value="10" />
  <span data-cell="B1" data-formula="A1*100" />
</Sheet>
```

**Props:**
- `name: string` - Sheet name (required)

## Cell Attributes

Configure cells using data attributes:

- `data-cell="A1"` - Cell address (required)
- `data-formula="=A1+B1"` - Cell formula
- `data-type="date"` - Data type (text, number, date, boolean)
- `data-format="currency"` - Display format (currency, percentage, date)

## Examples

### Simple Calculator

```tsx
<Calx>
  <Workbook name="calculator">
    <Sheet name="Main">
      <div>
        <input data-cell="A1" type="number" value="10" />
        <input data-cell="B1" type="number" value="20" />
        <div>Sum: <span data-cell="C1" data-formula="A1+B1" /></div>
      </div>
    </Sheet>
  </Workbook>
</Calx>
```

### Shopping Cart

```tsx
<Sheet name="Cart">
  <input data-cell="A1" placeholder="Product" />
  <input data-cell="B1" type="number" placeholder="Price" />
  <input data-cell="C1" type="number" placeholder="Qty" />
  <div>
    Total: <span data-cell="D1" data-formula="B1*C1" data-format="currency" />
  </div>
</Sheet>
```

### Date Calculations

```tsx
<Sheet name="Dates">
  <input data-cell="A1" type="date" value="2024-01-15" data-type="date" />
  <input data-cell="B1" type="number" value="30" />
  <div>
    End Date: <span data-cell="C1" data-formula="A1+B1" data-format="date" />
  </div>
</Sheet>
```

## Building

This library uses Vite for building:

```bash
# Build library
npm run build

# Build example
npm run build:example

# Development
npm run dev
```

## How It Works

1. **Context System**: Uses SolidJS's `createContext` and signals for state management
2. **DOM Processing**: Scans for `data-cell` attributes to create CalxJS cells
3. **Reactivity**: Listens to input events and updates formula cells automatically
4. **Fine-Grained Updates**: Only updates changed cells thanks to Solid's reactivity

## API

### Context Hooks

```tsx
import { useCalx, useWorkbook } from '@xsanisty/calxjs-solid';

// Access CalxJS context
const calx = useCalx();

// Access current workbook
const workbook = useWorkbook();
```

## TypeScript

Full TypeScript support with included type definitions:

```tsx
import type { Component } from 'solid-js';
import { Calx, Workbook, Sheet } from '@xsanisty/calxjs-solid';

const MyApp: Component = () => {
  return (
    <Calx autoCalculate={true}>
      <Workbook name="main">
        <Sheet name="Sheet1">
          {/* Your content */}
        </Sheet>
      </Workbook>
    </Calx>
  );
};
```

## Browser Support

- Modern browsers with ES2015+ support
- SolidJS 1.8.0 or later
- CalxJS 3.0.0 or later

## License

MIT

## Links

- [CalxJS Documentation](https://github.com/xsanisty/calx.js)
- [SolidJS Documentation](https://www.solidjs.com/)
- [Examples](./examples/)
