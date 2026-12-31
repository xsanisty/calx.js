import { irr, xirr, xnpv, type DatedCashflow } from 'cashflow-math';
import { ErrorType } from '../Cell/ErrorType';

const EXCEL_EPOCH_UTC_MS = Date.UTC(1899, 11, 30, 0, 0, 0, 0);
const MS_PER_DAY = 86_400_000;

const ERROR_STRINGS = new Set<string>([
    ErrorType.DIV_BY_ZERO,
    ErrorType.INVALID_NAME,
    ErrorType.INVALID_REF,
    ErrorType.INVALID_VAL,
    ErrorType.INVALID_NUM,
    ErrorType.NA,
    '#N/A',
    ErrorType.NULL,
    ErrorType.SPILL,
    ErrorType.ERROR,
]);

function flattenArgs(input: any): any[] {
    if (!Array.isArray(input)) {
        return [input];
    }
    const out: any[] = [];
    for (const item of input) {
        if (Array.isArray(item)) {
            out.push(...flattenArgs(item));
        } else {
            out.push(item);
        }
    }
    return out;
}

function findCellError(values: any[]): string | null {
    for (const val of values) {
        if (typeof val === 'string' && ERROR_STRINGS.has(val)) {
            return val;
        }
        if (val instanceof Error) {
            return ERROR_STRINGS.has(val.message) ? val.message : ErrorType.ERROR;
        }
    }
    return null;
}

function parseExcelOrIsoDateMs(raw: any): number | null {
    if (raw instanceof Date) {
        const t = raw.getTime();
        return Number.isFinite(t)
            ? Date.UTC(raw.getUTCFullYear(), raw.getUTCMonth(), raw.getUTCDate())
            : null;
    }
    if (typeof raw === 'number' && Number.isFinite(raw)) {
        return EXCEL_EPOCH_UTC_MS + Math.trunc(raw) * MS_PER_DAY;
    }
    if (typeof raw === 'string') {
        const trimmed = raw.trim();
        const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
        if (iso) {
            return Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
        }
        const parsed = Date.parse(trimmed);
        if (Number.isFinite(parsed)) {
            const d = new Date(parsed);
            return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
        }
    }
    return null;
}

/**
 * Excel-compatible IRR backed by Brent-bracketed solver from cashflow-math.
 * Fixes negative-return divergence (Infinity) and returns '#NUM!' string on non-root.
 */
export function calxIrr(values: any, guess: any = 0.1): number | string {
    const flat = flattenArgs(values);
    const err = findCellError([...flat, guess]);
    if (err) return err;

    if (guess !== undefined && guess !== null && (typeof guess !== 'number' || !Number.isFinite(guess) || guess <= -1)) {
        return typeof guess === 'number' ? ErrorType.INVALID_NUM : ErrorType.INVALID_VAL;
    }

    // Per Excel IRR semantics, text, logical values, or empty cells in a range are ignored
    const nums = flat.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    if (nums.length < 2) {
        return ErrorType.INVALID_NUM;
    }

    try {
        const res = irr(nums, typeof guess === 'number' ? guess : 0.1);
        return Number.isFinite(res) ? res : ErrorType.INVALID_NUM;
    } catch {
        return ErrorType.INVALID_NUM;
    }
}

function buildDatedCashflows(values: any, dates: any): DatedCashflow[] | string {
    const flatValues = flattenArgs(values);
    const flatDates = flattenArgs(dates);

    const err = findCellError([...flatValues, ...flatDates]);
    if (err) return err;

    if (flatValues.length !== flatDates.length || flatValues.length === 0) {
        return ErrorType.INVALID_NUM;
    }

    const pairs: DatedCashflow[] = [];
    for (let i = 0; i < flatValues.length; i++) {
        const amt = flatValues[i];
        const dt = flatDates[i];
        if (typeof amt !== 'number' || !Number.isFinite(amt)) {
            return ErrorType.INVALID_VAL;
        }
        const ms = parseExcelOrIsoDateMs(dt);
        if (ms === null) {
            return ErrorType.INVALID_VAL;
        }
        pairs.push({ amount: amt, date: ms });
    }
    return pairs;
}

/**
 * Excel-compatible XIRR supporting Excel serial dates (DATE()), Date objects, and ISO date strings.
 * Prevents Newton-Raphson domain errors (NaN / Infinity) on negative returns via Brent bracketing.
 */
export function calxXirr(values: any, dates: any, guess: any = 0.1): number | string {
    const err = findCellError([guess]);
    if (err) return err;

    if (guess !== undefined && guess !== null && (typeof guess !== 'number' || !Number.isFinite(guess) || guess <= -1)) {
        return typeof guess === 'number' ? ErrorType.INVALID_NUM : ErrorType.INVALID_VAL;
    }

    const pairs = buildDatedCashflows(values, dates);
    if (typeof pairs === 'string') {
        return pairs;
    }
    if (pairs.length < 2) {
        return ErrorType.INVALID_NUM;
    }

    try {
        const res = xirr(pairs, { guess: typeof guess === 'number' ? guess : 0.1 });
        return Number.isFinite(res) ? res : ErrorType.INVALID_NUM;
    } catch {
        return ErrorType.INVALID_NUM;
    }
}

/**
 * Excel-compatible XNPV supporting Excel serial dates (DATE()), Date objects, and ISO date strings.
 */
export function calxXnpv(rate: any, values: any, dates: any): number | string {
    const err = findCellError([rate]);
    if (err) return err;

    if (typeof rate !== 'number' || !Number.isFinite(rate)) {
        return ErrorType.INVALID_VAL;
    }
    if (rate <= -1) {
        return ErrorType.INVALID_NUM;
    }

    const pairs = buildDatedCashflows(values, dates);
    if (typeof pairs === 'string') {
        return pairs;
    }

    try {
        const res = xnpv(rate, pairs);
        return Number.isFinite(res) ? res : ErrorType.INVALID_NUM;
    } catch {
        return ErrorType.INVALID_NUM;
    }
}
