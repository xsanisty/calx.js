const NOT_FOUND = '#N/A';
const INVALID = '#VALUE!';

/** Compare like Excel: text without case, and only values of the same type */
function compare(a: any, b: any): number | undefined {
    if (typeof a !== typeof b) return undefined;
    const [x, y] = typeof a === 'string' ? [a.toLowerCase(), b.toLowerCase()] : [a, b];
    return x < y ? -1 : x > y ? 1 : 0;
}

/** Turn a pattern with * and ? into an expression, ~ takes the next character literally */
function wildcard(pattern: string): RegExp {
    const source = pattern.replace(/~([*?~])|([*?])|([.+^${}()|[\]\\])/g, (match, literal, symbol, special) =>
        literal ? '\\' + literal : symbol ? (symbol === '*' ? '[^]*' : '[^]') : '\\' + special
    );
    return new RegExp(`^${source}$`, 'i');
}

/**
 * Find the position of a value in a list, or -1
 *
 * @param matchMode 0 exact, -1 exact or next smaller, 1 exact or next larger, 2 wildcard
 * @param searchMode negative to start at the end
 */
function search(value: any, list: any[], matchMode: number, searchMode: number): number {
    const order = list.map((_, index) => index);
    // 2 and -2 only tell that the list is sorted, the result is the same
    if (searchMode === -1) order.reverse();

    if (matchMode === 2 && typeof value === 'string') {
        const pattern = wildcard(value);
        return order.find(index => typeof list[index] === 'string' && pattern.test(list[index])) ?? -1;
    }

    let nearest = -1;
    for (const index of order) {
        const difference = compare(list[index], value);

        if (difference === 0) return index;
        if (difference === matchMode && (nearest < 0 || compare(list[index], list[nearest]) === -matchMode)) {
            nearest = index;
        }
    }

    return nearest;
}

const isValidMode = (matchMode: number, searchMode: number) =>
    [0, -1, 1, 2].includes(matchMode) && [1, -1, 2, -2].includes(searchMode);

/** Get a single row or column as a list */
const toList = (table: any[][]) =>
    table.length === 1 ? table[0] : table[0].length === 1 ? table.map(row => row[0]) : undefined;

/**
 * XLOOKUP(value, lookup_array, return_array, [if_not_found], [match_mode], [search_mode])
 * The arrays are tables, a list of rows. A result with several values is a table too
 */
export function xlookup(
    value: any, lookup: any[][], result: any[][], ifNotFound: any = NOT_FOUND, matchMode = 0, searchMode = 1
): any {
    const list = toList(lookup);
    if (!list || !isValidMode(matchMode, searchMode)) return INVALID;

    // One value can be looked up in a row or in a column, then the size of the result tells
    const isColumn = lookup.length > 1 || (list.length === 1 && result.length === 1);
    if ((isColumn ? result.length : result[0].length) !== list.length) return INVALID;

    const index = search(value, list, matchMode, searchMode);
    if (index < 0) return ifNotFound;

    const found = isColumn ? [result[index]] : result.map(row => [row[index]]);
    return found.length === 1 && found[0].length === 1 ? found[0][0] : found;
}

/**
 * XMATCH(value, lookup_array, [match_mode], [search_mode])
 */
export function xmatch(value: any, lookup: any[][], matchMode = 0, searchMode = 1): any {
    const list = toList(lookup);
    if (!list || !isValidMode(matchMode, searchMode)) return INVALID;

    const index = search(value, list, matchMode, searchMode);
    return index < 0 ? NOT_FOUND : index + 1;
}

/**
 * RANK.EQ(number, ref, [order]), also known as RANK. Largest first, unless order is set
 */
export function rank(value: any, ref: any[][], order: any = 0): any {
    if (typeof value !== 'number') return INVALID;

    const numbers = ref.reduce((all, row) => all.concat(row), []).filter(item => typeof item === 'number');
    if (!numbers.includes(value)) return NOT_FOUND;

    return numbers.filter(item => order ? item < value : item > value).length + 1;
}

/**
 * RANK.AVG(number, ref, [order]), equal numbers share the average of their ranks
 */
export function rankAverage(value: any, ref: any[][], order: any = 0): any {
    const first = rank(value, ref, order);
    if (typeof first !== 'number') return first;

    const equal = ref.reduce((count, row) => count + row.filter(item => item === value).length, 0);
    return first + (equal - 1) / 2;
}
