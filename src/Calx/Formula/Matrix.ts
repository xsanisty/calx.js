const INVALID = '#VALUE!';
const SINGULAR = '#NUM!';

/** Text is not accepted. Blank cells in a range are passed as 0 */
const isNumeric = (matrix: any[][]) =>
    !!matrix && matrix.every(row => row.every(value => typeof value === 'number' && isFinite(value)));

const isSquare = (matrix: any[][]) => isNumeric(matrix) && matrix.length === matrix[0].length;

const isInteger = (matrix: number[][]) => matrix.every(row => row.every(value => Number.isInteger(value)));

/**
 * Gauss-Jordan elimination with partial pivoting
 *
 * @param extra columns that get the same row operations. The identity matrix turns into the inverse
 * @returns the determinant, 0 when the matrix has no inverse
 */
function eliminate(matrix: number[][], extra: number[][]): number {
    const size = matrix.length;
    const rows = matrix.map((row, index) => [...row, ...extra[index]]);
    // The largest number used to calculate each element, tells what is left over from rounding
    const scale = rows.map(row => row.map(Math.abs));
    const tolerance = 4 * size * Number.EPSILON;
    let determinant = 1;

    for (let col = 0; col < size; col++) {
        let pivot = col;
        for (let row = col + 1; row < size; row++) {
            if (Math.abs(rows[row][col]) > Math.abs(rows[pivot][col])) pivot = row;
        }

        const divisor = rows[pivot][col];
        if (divisor === 0) return 0;

        if (pivot !== col) {
            [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
            [scale[col], scale[pivot]] = [scale[pivot], scale[col]];
            determinant = -determinant;
        }
        determinant *= divisor;

        for (let row = 0; row < size; row++) {
            const factor = rows[row][col] / divisor;
            if (row === col || factor === 0) continue;

            for (let i = col; i < rows[row].length; i++) {
                const value = rows[row][i] - factor * rows[col][i];
                scale[row][i] = Math.max(scale[row][i], Math.abs(factor) * scale[col][i]);
                rows[row][i] = i === col || Math.abs(value) <= tolerance * scale[row][i] ? 0 : value;
            }
        }
    }

    rows.forEach((row, index) => {
        extra[index] = row.slice(size).map(value => value / row[index] || 0);
    });

    return determinant;
}

/**
 * MMULT(array1, array2), the matrix product
 */
export function multiply(a: any[][], b: any[][]): any {
    if (!isNumeric(a) || !isNumeric(b) || a[0].length !== b.length) return INVALID;

    return a.map(row => b[0].map((_, col) => row.reduce((sum, value, index) => sum + value * b[index][col], 0)));
}

/**
 * MDETERM(array), the determinant of a square matrix
 */
export function determinant(matrix: any[][]): any {
    if (!isSquare(matrix)) return INVALID;

    const result = eliminate(matrix, matrix.map((): number[] => []));
    // Whole numbers have a whole determinant, the rest is a rounding error
    return isInteger(matrix) && Math.abs(result) < Number.MAX_SAFE_INTEGER ? Math.round(result) || 0 : result;
}

/**
 * MINVERSE(array), the inverse of a square matrix
 */
export function inverse(matrix: any[][]): any {
    if (!isSquare(matrix)) return INVALID;

    const result = matrix.map((_, row) => matrix.map((_, col) => row === col ? 1 : 0));
    return eliminate(matrix, result) === 0 ? SINGULAR : result;
}
