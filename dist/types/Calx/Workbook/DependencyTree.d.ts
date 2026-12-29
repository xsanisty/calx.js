import { Cell } from "../Cell";
import { EventDispatcher } from "../Utility/EventDispatcher";
import { DependencyBuilder } from "./DependencyBuilder";
import { CellRegistry } from "../Sheet/CellRegistry";
export declare class DependencyTree {
    private dispatcher;
    private builder;
    protected depTree: Record<string, Cell>;
    protected cellRegistry: CellRegistry;
    constructor(cellRegistry: CellRegistry, dispatcher: EventDispatcher, builder: DependencyBuilder);
    private buildTree;
    private _updateGraph;
    markAsDirty(cell: Cell): void;
    /**
     * Topologically sort object tree into array based on depth level
     *
     * a -
     *    |- c -
     * b -      | - e -
     *       d -        | - g
     *                  |
     *              f -
     *
     * to
     *
     * a | c | e | g
     * b | d | f |
     */
    topologicalSort(): Array<Array<Cell>>;
    /**
     * Flatten dependency graph into a flat array in topological order
     * Returns cells in the order they should be calculated
     * @returns Array of cells in topological order
     */
    flattenToTopology(): Cell[];
    /**
     * Get the depth level of the tree
     */
    getDepth(): number;
    /**
     * This will check for circular references in the dependency tree
     * @returns true if circular reference found, false otherwise
     */
    checkCircularReference(): boolean;
    /**
     * Get cells involved in circular references
     * @returns Array of cells that are part of circular reference chains
     */
    getCircularCells(): Cell[];
    private _getDepth;
}
