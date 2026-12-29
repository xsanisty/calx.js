import type { SharedContext } from './SharedContext';
/** Turns a formula into a syntax tree */
export interface FormulaParser {
    parse(formula: string): any;
}
/** Calculates formulas, with the cells and functions of a context */
export interface FormulaInterpreter {
    /** Calculate a formula */
    parse(formula: string): any;
    /** Calculate a syntax tree */
    visit(tree: any): any;
    setContext(context: SharedContext): void;
    getContext(): SharedContext | undefined;
}
