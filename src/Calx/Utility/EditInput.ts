/**
 * Show the plain value of a formatted input while it has the focus
 */
export function showForEditing(input: HTMLInputElement | HTMLTextAreaElement, value: any): void {
    input.value = String(value ?? '');

    // The browser selects the text of an input that is entered with Tab, but a new text loses that.
    // An input that is clicked is active, and keeps its cursor
    if (input.tagName === 'INPUT' && !input.matches(':active')) {
        input.select();
    }
}
