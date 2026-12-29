/**
 * Check if an element is an <input type="date">. The browser formats these
 * itself, so they do not use data-format.
 */
export declare function isDateInput(element: Element): boolean;
/**
 * Get the text to set on an <input type="date">, which only accepts YYYY-MM-DD.
 * A blank cell counts as 0, and leaves the input empty.
 */
export declare function toDateInputValue(value: any): string;
