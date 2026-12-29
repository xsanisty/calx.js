import type { Cell } from "../Cell";

/** Progress of a circular reference that is being repeated */
export interface CircularReferenceProgress {
    /** Number of rounds done in this calculation, 1 after the first one */
    iteration: number;
    /** Largest change of any cell in the last round, Infinity when text or errors changed */
    change: number;
    /** Cells that depend on each other */
    cells: Cell[];
}

export interface CircularReferenceConfig {
    /** Enable iterative calculation for circular references */
    enabled: boolean;
    /** Maximum number of iterations to perform, also when stopWhen is used */
    maxIterations: number;
    /** Maximum change threshold - stop when no change is larger than this value */
    maxChange: number;
    /** Called after each round, return true to stop. Replaces maxChange */
    stopWhen?: (progress: CircularReferenceProgress) => boolean;
}
