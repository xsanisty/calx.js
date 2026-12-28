# CalxJS Framework Integrations

Official framework integrations for CalxJS spreadsheet engine.

## Available Frameworks

### ✅ Vue 3
**Package:** `@xsanisty/calxjs-vue`
**Status:** Ready
**Docs:** [Vue README](./vue/README.md)

```vue
<Calx>
  <Workbook name="main">
    <Sheet name="Sheet1">
      <input data-cell="A1" value="10" />
      <span data-cell="B1" data-formula="A1*100"></span>
    </Sheet>
  </Workbook>
</Calx>
```

### ✅ LitElement (Web Components)
**Package:** `@xsanisty/calxjs-lit`
**Status:** Ready
**Docs:** [LitElement README](./lit/README.md)

```html
<calx-container auto-calculate>
  <calx-workbook name="main">
    <calx-sheet name="Sheet1">
      <input data-cell="A1" value="10" />
      <span data-cell="B1" data-formula="A1*100"></span>
    </calx-sheet>
  </calx-workbook>
</calx-container>
```

### ✅ React
**Package:** `@xsanisty/calxjs-react`
**Status:** Ready
**Docs:** [React README](./react/README.md)

```jsx
<Calx autoCalculate>
  <Workbook name="main">
    <Sheet name="Sheet1">
      <input data-cell="A1" defaultValue="10" />
      <span data-cell="B1" data-formula="A1*100" />
    </Sheet>
  </Workbook>
</Calx>
```

### ✅ Angular
**Package:** `@xsanisty/calxjs-angular`
**Status:** Ready (Angular 19+ / Zoneless)
**Docs:** [Angular README](./angular/README.md)

```html
<calx-container [autoCalculate]="true">
  <calx-workbook name="main">
    <calx-sheet name="Sheet1">
      <input data-cell="A1" value="10" />
      <span data-cell="B1" data-formula="A1*100"></span>
    </calx-sheet>
  </calx-workbook>
</calx-container>
```

### 🚧 Svelte (Coming Soon)
**Package:** `@xsanisty/calxjs-react`
**Status:** Planned

```jsx
<Calx>
  <Workbook name="main">
    <Sheet name="Sheet1">
      <input data-cell="A1" defaultValue="10" />
      <span data-cell="B1" data-formula="A1*100" />
    </Sheet>
  </Workbook>
</Calx>
```

### 🚧 Angular (Coming Soon)
**Package:** `@xsanisty/calxjs-angular`
**Status:** Planned

```html
<calx>
  <calx-workbook name="main">
    <calx-sheet name="Sheet1">
      <input data-cell="A1" value="10" />
      <span data-cell="B1" data-formula="A1*100"></span>
    </calx-sheet>
  </calx-workbook>
</calx>
```

### 🚧 Svelte (Coming Soon)
**Package:** `@xsanisty/calxjs-svelte`
**Status:** Planned

```svelte
<Calx>
  <Workbook name="main">
    <Sheet name="Sheet1">
      <input data-cell="A1" value="10" />
      <span data-cell="B1" data-formula="A1*100" />
    </Sheet>
  </Workbook>
</Calx>
```

### ✅ SolidJS
**Package:** `@xsanisty/calxjs-solid`
**Status:** Ready (Solid 1.8+)
**Docs:** [SolidJS README](./solid/README.md)

```tsx
<Calx autoCalculate={true}>
  <Workbook name="main">
    <Sheet name="Sheet1">
      <input data-cell="A1" value="10" />
      <span data-cell="B1" data-formula="A1*100" />
    </Sheet>
  </Workbook>
</Calx>
```

## Features

All framework integrations provide:

- 🎯 **Declarative API** - Component-based template syntax
- ⚡ **Reactive** - Automatic updates on data changes
- 📊 **Full CalxJS Power** - 400+ Excel functions
- 📅 **Date Support** - UTC date handling
- 💰 **Formatting** - Currency, percentage, date formats
- 🔗 **Data Binding** - Two-way data binding
- 📡 **External Data** - Load from JSON/APIs
- 🎨 **Customizable** - Bring your own styles

## Common Cell Attributes

All frameworks support these data attributes:

### `data-cell="A1"`
Cell address in Excel notation

### `data-formula="A1*100"`
Formula expression (with or without `=`)

### `data-type="number|text|date|boolean"`
Cell data type

### `data-format="currency|percentage|date"`
Display format

## Development Roadmap

- [x] Vue 3 integration
- [x] LitElement (Web Components) integration
- [x] React integration
- [x] Angular integration (19+ / Zoneless)
- [x] Svelte integration (4 & 5)
- [x] SolidJS integration (1.8+)
- [ ] Angular integration
- [ ] Svelte integration
- [ ] Solid.js integration
- [ ] Web Components

## Contributing

Contributions are welcome! Each framework integration should:

1. Follow the declarative component API pattern
2. Support all common cell attributes
3. Provide TypeScript definitions
4. Include comprehensive examples
5. Have proper documentation

## License

MIT
