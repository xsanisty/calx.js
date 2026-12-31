/**
 * Excel-compatible XIRR backed by cashflow-math (bracketed Newton-Raphson + Brent fallback),
 * preventing @formulajs/formulajs divergence to Infinity or rates <= -100% on losing investments.
 */
export declare function xirr(valuesArg: any, datesArg: any, guessArg?: any): number | string;
/**
 * Excel-compatible IRR backed by cashflow-math, returning #NUM! when no real root exists
 * instead of silently returning the initial 10% guess.
 */
export declare function irr(valuesArg: any, guessArg?: any): number | string;
