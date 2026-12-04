export const dotProduct = (left, right) => left.reduce((sum, value, i) => sum + value * right[i], 0);

// Reorthogonalized QR avoids squaring the condition number. Callers scale their design columns.
export function leastSquares(columns, observed) {
  const size = columns.length;
  const q = [], r = Array.from({ length: size }, () => Array(size).fill(0));
  for (let j = 0; j < size; j++) {
    let vector = columns[j];
    const originalLength = Math.sqrt(dotProduct(vector, vector));
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < j; i++) {
        const projection = dotProduct(q[i], vector);
        r[i][j] += projection;
        vector = vector.map((value, k) => value - projection * q[i][k]);
      }
    }
    const length = Math.sqrt(dotProduct(vector, vector));
    if (!(length > 1e-12 * Math.max(1, originalLength))) {
      throw new RangeError('The predictors are not independent enough for a stable regression.');
    }
    r[j][j] = length;
    q.push(vector.map(value => value / length));
  }
  const coefficients = q.map(column => dotProduct(column, observed));
  for (let i = size - 1; i >= 0; i--) {
    for (let j = i + 1; j < size; j++) coefficients[i] -= r[i][j] * coefficients[j];
    coefficients[i] /= r[i][i];
  }
  // Variance multiplier for an arbitrary linear contrast: ||R^(-T) row||².
  const variance = row => {
    const solved = row.slice();
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < i; j++) solved[i] -= r[j][i] * solved[j];
      solved[i] /= r[i][i];
    }
    return dotProduct(solved, solved);
  };
  return { coefficients, variance };
}
