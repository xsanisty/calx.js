import { Cell } from "../Cell";
import { CellRegistry } from "../Sheet/CellRegistry";
import { EventDispatcher } from "../Utility/EventDispatcher";
import { DependencyTree } from "./DependencyTree";
import { Workbook } from "../Workbook";

export class DependencyBuilder {
    private patterns : Record<string, RegExp> = {
        remoteColumnRange   : /\#?[A-Za-z_][A-Za-z0-9_-]*\s*!\s*[A-Za-z]+\s*:\s*[A-Za-z]+/g,
        remoteRowRange      : /\#?[A-Za-z_][A-Za-z0-9_-]*\s*!\s*[0-9]+\s*:\s*[0-9]+/g,
        remoteCellRange     : /\#?[A-Za-z_][A-Za-z0-9_-]*\s*!\s*[A-Za-z]+[0-9]+\s*:\s*[A-Za-z]+[0-9]+/g,
        remoteCell          : /\#?[A-Za-z_][A-Za-z0-9_-]*\s*!\s*[A-Za-z]+[0-9]+/g,
        columnRange         : /[A-Za-z]+\s*:\s*[A-Za-z]+/g,
        rowRange            : /[0-9]+\s*:\s*[0-9]+/g,
        cellRange           : /[A-Za-z]+[0-9]+\s*:\s*[A-Za-z]+[0-9]+/g,
        cell                : /[A-Z]+[0-9]+/g,
        namedRange          : /[A-Za-z_][A-Za-z0-9_\.]*/g
    };

    private workbook?: Workbook;

    constructor() {

    }

    setWorkbook(workbook: Workbook) {
        this.workbook = workbook;
    }

    build(cells : CellRegistry, sheet?: any) : DependencyTree {
        // Build dependencies for each cell
        cells.each((cell : Cell) => {
            if (cell.formula) {
                const { localDeps, remoteDeps } = this.getFormulaDependencies(cell.formula, sheet?.name);

                // Resolve local addresses to actual Cell objects
                const dependencies: Record<string, Cell> = {};
                for (const address in localDeps) {
                    const precedentCell = cells.get(address);
                    if (precedentCell) {
                        dependencies[address] = precedentCell;
                    }
                }

                // Set precedents for this cell
                cell.setPrecedents(dependencies);

                // Set this cell as dependent for each local precedent
                for (const address in dependencies) {
                    const precedentCell = dependencies[address];
                    if (precedentCell) {
                        precedentCell.addDependent(cell);
                    }
                }

                // Handle remote (cross-sheet) dependencies
                if (this.workbook) {
                    for (const remoteRef in remoteDeps) {
                        const { sheetName, cellAddress } = this.parseRemoteReference(remoteRef);
                        try {
                            const remoteSheet = this.workbook.getSheet(sheetName);
                            if (remoteSheet) {
                                const remoteCellObj = remoteSheet.getCellDirect(cellAddress);
                                if (remoteCellObj) {
                                    // Add remote precedent to this cell
                                    cell.addRemotePrecedent(remoteCellObj);
                                    // Add this cell as a remote dependent of the precedent cell
                                    remoteCellObj.addRemoteDependent(cell);
                                }
                            }
                        } catch (e) {
                            // Sheet might not exist yet
                        }
                    }
                }
            }
        });

        return new DependencyTree(cells, new EventDispatcher, this);
    }

    public parseRemoteReference(remoteRef: string): { sheetName: string, cellAddress: string } {
        // Remove # prefix if present
        const cleanRef = remoteRef.replace(/^#/, '').trim();
        const separator = cleanRef.lastIndexOf('!');
        return {
            sheetName: cleanRef.slice(0, separator).trim(),
            cellAddress: cleanRef.slice(separator + 1).trim()
        };
    }

    /**
     * Find words that may be a name, with the sheet in front of it if there is one
     */
    private matchNames(formula: string): RegExpExecArray[] {
        const pattern = /(?:([A-Za-z_][A-Za-z0-9_-]*)!)?([A-Za-z_][A-Za-z0-9_\.]*)/g;
        const matches: RegExpExecArray[] = [];
        let match: RegExpExecArray | null;

        while ((match = pattern.exec(formula))) {
            matches.push(match);
        }

        return matches;
    }

    /**
     * Get the cells a formula depends on
     *
     * @param formula the formula
     * @param sheetName sheet of the formula
     * @param visitedNames names that are being resolved, to stop at names that refer to each other
     */
    public getFormulaDependencies(formula : string, sheetName?: string, visitedNames: string[] = []) : { localDeps: Record<string, boolean>, remoteDeps: Record<string, boolean> } {
        const localDeps: Record<string, boolean> = {};
        const remoteDeps: Record<string, boolean> = {};

        // Remove leading '=' if present
        // and $ markers, absolute references depend on the same cells as relative ones
        let cleanFormula = (formula.startsWith('=') ? formula.substring(1) : formula).replace(/\$/g, '');
        const originalFormula = cleanFormula; // Keep original for function detection

        // Process patterns in order, replacing matched portions to prevent overlapping matches
        // Order matters: match more specific patterns first (e.g., ranges before individual cells)

        // 1. Remote column ranges: #Sheet1!A:C
        const remoteColumnMatches = cleanFormula.match(this.patterns.remoteColumnRange);
        if (remoteColumnMatches) {
            remoteColumnMatches.forEach(match => {
                remoteDeps[match.trim()] = true;
            });
            cleanFormula = cleanFormula.replace(this.patterns.remoteColumnRange, '');
        }

        // 2. Remote row ranges: #Sheet1!1:3
        const remoteRowMatches = cleanFormula.match(this.patterns.remoteRowRange);
        if (remoteRowMatches) {
            remoteRowMatches.forEach(match => {
                remoteDeps[match.trim()] = true;
            });
            cleanFormula = cleanFormula.replace(this.patterns.remoteRowRange, '');
        }

        // 3. Remote cell ranges: #Sheet1!A1:B3
        const remoteCellRangeMatches = cleanFormula.match(this.patterns.remoteCellRange);
        if (remoteCellRangeMatches) {
            remoteCellRangeMatches.forEach(match => {
                const [sheetPart, rangePart] = match.split('!');
                // Expand range into individual cells and add with sheet name
                const addresses = this.expandCellRange(rangePart.trim());
                addresses.forEach(addr => {
                    remoteDeps[sheetPart + '!' + addr] = true;
                });
            });
            cleanFormula = cleanFormula.replace(this.patterns.remoteCellRange, '');
        }

        // 4. Remote cells: #Sheet1!A1
        const remoteCellMatches = cleanFormula.match(this.patterns.remoteCell);
        if (remoteCellMatches) {
            remoteCellMatches.forEach(match => {
                remoteDeps[match.trim()] = true;
            });
            cleanFormula = cleanFormula.replace(this.patterns.remoteCell, '');
        }

        // 5. Cell ranges: A1:B3
        const cellRangeMatches = cleanFormula.match(this.patterns.cellRange);
        if (cellRangeMatches) {
            cellRangeMatches.forEach(match => {
                // Expand range into individual cells
                const addresses = this.expandCellRange(match);
                addresses.forEach(addr => {
                    localDeps[addr] = true;
                });
            });
            cleanFormula = cleanFormula.replace(this.patterns.cellRange, '');
        }

        // 6. Individual cells: A1, B2, etc.
        const cellMatches = cleanFormula.match(this.patterns.cell);
        if (cellMatches) {
            cellMatches.forEach(match => {
                // Filter out function names and keywords
                if (!this.isFunctionOrKeyword(match, originalFormula)) {
                    localDeps[match] = true;
                }
            });
        }

        // 7. Named ranges: Resolve named ranges to their underlying cell references
        // After removing all other patterns, check remaining identifiers against named ranges
        if (this.workbook) {
            // Extract potential named range identifiers (words that aren't functions)
            for (const [, namedSheet, identifier] of this.matchNames(cleanFormula)) {
                // Skip if it's a function or keyword
                if (visitedNames.includes(identifier) || this.isFunctionOrKeyword(identifier, originalFormula)) {
                    continue;
                }

                const definition = this.workbook.nameManager.get(identifier, namedSheet || sheetName);
                if (!definition) continue;

                // A name depends on everything its reference depends on
                const targetSheet = definition.sheetName || sheetName;
                const dependencies = this.getFormulaDependencies(
                    definition.reference, targetSheet, [...visitedNames, identifier]
                );

                Object.assign(remoteDeps, dependencies.remoteDeps);
                for (const address in dependencies.localDeps) {
                    if (targetSheet === sheetName) {
                        localDeps[address] = true;
                    } else {
                        remoteDeps[targetSheet + '!' + address] = true;
                    }
                }
            }
        }

        // Note: Column ranges (A:A) and row ranges (1:1) are dynamic dependencies
        // and should be handled separately as they don't have fixed precedents

        return { localDeps, remoteDeps };
    }

    /**
     * Check if text is a function or keyword
     * Functions are detected by the pattern FUNCNAME(...)
     * Keywords are checked against a static list
     */
    private isFunctionOrKeyword(text: string, formula: string): boolean {
        // Static keywords that are not functions
        const keywords = ['TRUE', 'FALSE', 'NULL'];

        if (keywords.includes(text.toUpperCase())) {
            return true;
        }

        // Check if this text appears followed by an opening parenthesis in the formula
        // This indicates it's a function call
        const funcPattern = new RegExp(`\\b${text}\\s*\\(`, 'i');
        return funcPattern.test(formula);
    }

    /**
     * Extract cell addresses from a cell range (e.g., "A1:B3")
     * Handles reverse ranges like "B2:A1" by normalizing them
     */
    private expandCellRange(range: string): string[] {
        const [start, end] = range.split(':');
        const addresses: string[] = [];

        const startColMatch = start.match(/[A-Z]+/);
        const startRowMatch = start.match(/\d+/);
        const endColMatch = end.match(/[A-Z]+/);
        const endRowMatch = end.match(/\d+/);

        if (!startColMatch || !startRowMatch || !endColMatch || !endRowMatch) {
            return [];
        }

        const startCol = startColMatch[0];
        const startRow = parseInt(startRowMatch[0]);
        const endCol = endColMatch[0];
        const endRow = parseInt(endRowMatch[0]);

        const colToNum = (col: string) => {
            let num = 0;
            for (let i = 0; i < col.length; i++) {
                num = num * 26 + (col.charCodeAt(i) - 64);
            }
            return num;
        };

        const numToCol = (num: number) => {
            let col = '';
            while (num > 0) {
                const remainder = (num - 1) % 26;
                col = String.fromCharCode(65 + remainder) + col;
                num = Math.floor((num - 1) / 26);
            }
            return col;
        };

        const startColNum = colToNum(startCol);
        const endColNum = colToNum(endCol);

        // Normalize range to handle reverse ranges (B2:A1 -> A1:B2)
        const minRow = Math.min(startRow, endRow);
        const maxRow = Math.max(startRow, endRow);
        const minCol = Math.min(startColNum, endColNum);
        const maxCol = Math.max(startColNum, endColNum);

        for (let row = minRow; row <= maxRow; row++) {
            for (let col = minCol; col <= maxCol; col++) {
                addresses.push(numToCol(col) + row);
            }
        }

        return addresses;
    }
}