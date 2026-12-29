# Formatters

A formatter sets how a value is shown. The value itself does not change, so formulas keep calculating with it.

```html
<input data-cell="A1" value="25%" data-format="percent">
```

The cell holds 0.25 and the input shows `25.00%`. While the input is being edited, it shows the raw value.

## Built-in formatters

| Name | Value | Shown as |
|------|-------|----------|
| `currency` | 4000 | $4,000.00 |
| `percent` | 0.25 | 25.00% |
| `number` | 1234.5 | 1234.50 |
| `integer` | 123.7 | 124 |
| `text` | Hello | Hello |

In a `percent` input, `30%` is stored as 0.3 and `30` is stored as 30.

## Custom formatters

`format` turns a value into text. `parse` turns typed text back into a value, and is only needed for inputs.

```javascript
const phone = {
    format: function (value) {
        const digits = String(value);
        return '(' + digits.slice(0, 3) + ') ' + digits.slice(3, 6) + '-' + digits.slice(6);
    },
    parse: function (input) {
        return input.replace(/\D/g, '');
    }
};

// jQuery plugin
$.calx.registerFormatter('phone', phone);

// Without jQuery
CalxElement.registerFormatter('phone', phone);
```

Then use it by name: `data-type="text" data-format="phone"`.

## Style formatters

A style formatter changes the look of an element depending on its value. Built in are `negative` (red below zero), `positive` (green above zero) and `zero` (gray at zero).

```html
<span data-cell="A3" data-formula="A1-A2" data-style-if="negative"></span>
```

To add your own, return the CSS to apply. Return an empty value to clear a style set earlier:

```javascript
function overBudget(value) {
    return { color: value > 1000 ? 'red' : '' };
}

// jQuery plugin
$.calx.registerStyleFormatter('overBudget', overBudget);

// Without jQuery
CalxElement.registerStyleFormatter('overBudget', overBudget);
```

Register formatters before connecting the page to a workbook. Import `CalxElement` from `@xsanisty/calxjs`. It is not available when Calx.js is loaded with a script tag.
