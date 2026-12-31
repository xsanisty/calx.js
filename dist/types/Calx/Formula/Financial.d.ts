/**
 * Excel-compatible IRR backed by Brent-bracketed solver from cashflow-math.
 * Fixes negative-return divergence (Infinity) and returns '#NUM!' string on non-root.
 */
export declare function calxIrr(values: any, guess?: any): number | string;
/**
 * Excel-compatible XIRR supporting Excel serial dates (DATE()), Date objects, and ISO date strings.
 * Prevents Newton-Raphson domain errors (NaN / Infinity) on negative returns via Brent bracketing.
 */
export declare function calxXirr(values: any, dates: any, guess?: any): number | string;
/**
 * Excel-compatible XNPV supporting Excel serial dates (DATE()), Date objects, and ISO date strings.
 */
export declare function calxXnpv(rate: any, values: any, dates: any): number | string;
