import { CellRegistry } from "../Sheet/CellRegistry";
import { DependencyTree } from "./DependencyTree";
import { Workbook } from "../Workbook";
export declare class DependencyBuilder {
    private patterns;
    private workbook?;
    constructor();
    setWorkbook(workbook: Workbook): void;
    build(cells: CellRegistry, sheet?: any): DependencyTree;
    parseRemoteReference(remoteRef: string): {
        sheetName: string;
        cellAddress: string;
    };
    /**
     * Find words that may be a name, with the sheet in front of it if there is one
     */
    private matchNames;
    /**
     * Get the cells a formula depends on
     *
     * @param formula the formula
     * @param sheetName sheet of the formula
     * @param visitedNames names that are being resolved, to stop at names that refer to each other
     */
    getFormulaDependencies(formula: string, sheetName?: string, visitedNames?: string[]): {
        localDeps: Record<string, boolean>;
        remoteDeps: Record<string, boolean>;
    };
    /**
     * Check if text is a function or keyword
     * Functions are detected by the pattern FUNCNAME(...)
     * Keywords are checked against a static list
     */
    private isFunctionOrKeyword;
    /**
     * Extract cell addresses from a cell range (e.g., "A1:B3")
     * Handles reverse ranges like "B2:A1" by normalizing them
     */
    private expandCellRange;
}
