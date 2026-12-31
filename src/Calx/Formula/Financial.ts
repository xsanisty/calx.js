import { irr as solveIrr, xirr as solveXirr } from 'cashflow-math';

const EXCEL_EPOCH_UTC_MS = Date.UTC(1899, 11, 30, 0, 0, 0, 0);
const MS_PER_DAY = 86_400_000;

function flattenNumeric(input: any): number[] | null {
    const out: number[] = [];
    const visit = (val: any): boolean => {
        if (Array.isArray(val)) {
            for (const item of val) {
                if (!visit(item)) return false;
            }
            return true;
        }
        if (val == null || val === '') return true;
        if (typeof val === 'boolean') return false;
        const num = typeof val === 'number' ? val : Number(val);
        if (!Number.isFinite(num)) return false;
        out.push(num);
        return true;
    };
    return visit(input) ? out : null;
}

function toUtcDate(raw: any): Date | null {
    if (raw instanceof Date) {
        return Number.isNaN(raw.getTime()) ? null : raw;
    }
    if (typeof raw === 'number' && Number.isFinite(raw)) {
        // Excel serial date (>= 0)
        if (raw < 0) return null;
        return new Date(EXCEL_EPOCH_UTC_MS + Math.trunc(raw) * MS_PER_DAY);
    }
    if (typeof raw === 'string') {
        const trimmed = raw.trim();
        const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (iso) {
            return new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
        }
        const parsed = new Date(trimmed);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    return null;
}

function flattenDates(input: any): Date[] | null {
    const out: Date[] = [];
    const visit = (val: any): boolean => {
        if (Array.isArray(val)) {
            for (const item of val) {
                if (!visit(item)) return false;
            }
            return true;
        }
        if (val == null || val === '') return true;
        const d = toUtcDate(val);
        if (!d) return false;
        out.push(d);
        return true;
    };
    return visit(input) ? out : null;
}

/**
 * Excel-compatible XIRR backed by cashflow-math (bracketed Newton-Raphson + Brent fallback),
 * preventing @formulajs/formulajs divergence to Infinity or rates <= -100% on losing investments.
 */
export function xirr(valuesArg: any, datesArg: any, guessArg: any = 0.1): number | string {
    const values = flattenNumeric(valuesArg);
    const dates = flattenDates(datesArg);
    if (!values || !dates) return '#VALUE!';
    if (values.length !== dates.length || values.length < 2) return '#NUM!';
    const guess = guessArg === undefined ? 0.1 : Number(guessArg);
    if (!Number.isFinite(guess) || guess <= -1) return '#VALUE!';

    try {
        const flows = values.map((amount, idx) => ({ amount, date: dates[idx] }));
        const rate = solveXirr(flows, { guess });
        return Number.isFinite(rate) && rate > -1 ? rate : '#NUM!';
    } catch {
        return '#NUM!';
    }
}

/**
 * Excel-compatible IRR backed by cashflow-math, returning #NUM! when no real root exists
 * instead of silently returning the initial 10% guess.
 */
export function irr(valuesArg: any, guessArg: any = 0.1): number | string {
    const values = flattenNumeric(valuesArg);
    if (!values) return '#VALUE!';
    if (values.length < 2) return '#NUM!';
    const guess = guessArg === undefined ? 0.1 : Number(guessArg);
    if (!Number.isFinite(guess) || guess <= -1) return '#VALUE!';

    try {
        const rate = solveIrr(values, guess);
        // Verify residual NPV is genuinely near zero (guards polynomials with no real root like [-100, 200, -110])
        let npv = 0;
        for (let t = 0; t < values.length; t++) {
            npv += values[t] / Math.pow(1 + rate, t);
        }
        if (!Number.isFinite(rate) || rate <= -1 || Math.abs(npv) > 1e-4) {
            return '#NUM!';
        }
        return rate;
    } catch {
        return '#NUM!';
    }
}
