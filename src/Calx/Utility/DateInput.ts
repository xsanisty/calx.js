import { DateUtil } from './DateUtil';

/**
 * Check if an element is an <input type="date">. The browser formats these
 * itself, so they do not use data-format.
 */
export function isDateInput(element: Element): boolean {
    return element.tagName === 'INPUT' && (element as HTMLInputElement).type === 'date';
}

/**
 * Get the text to set on an <input type="date">, which only accepts YYYY-MM-DD.
 * A blank cell counts as 0, and leaves the input empty.
 */
export function toDateInputValue(value: any): string {
    if (DateUtil.isValidSerialDate(value)) {
        return value === 0 ? '' : DateUtil.toISOString(value);
    }

    return value != null ? String(value) : '';
}
