const max = values => Math.max(...values.map(Math.abs));

function elimination(matrix, rhs) {
  const rows = matrix.map((row, i) => [...row, rhs[i]]);
  const size = rhs.length;
  for (let column = 0; column < size; column++) {
    let pivot = column;
    for (let row = column + 1; row < size; row++) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row;
    }
    const value = rows[pivot][column];
    if (!Number.isFinite(value) || value === 0) return null;
    [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
    for (let j = column; j <= size; j++) rows[column][j] /= value;
    for (let row = 0; row < size; row++) {
      if (row === column) continue;
      const factor = rows[row][column];
      for (let j = column; j <= size; j++) rows[row][j] -= factor * rows[column][j];
    }
  }
  const result = rows.map(row => row[size]);
  return result.every(Number.isFinite) ? result : null;
}

export function numericalSystem(evaluate, start) {
  let point = start;
  let residual = evaluate(point);
  if (!residual) return null;
  const scales = residual.map(value => Math.max(1, Math.abs(value)));
  const norm = residual => max(residual.map((value, row) => value / scales[row]));
  for (let n = 0; n < 75; n++) {
    if (residual.every(value => value === 0)) return point;
    const size = point.length;
    const columns = [];
    for (let j = 0; j < size; j++) {
      const h = Math.cbrt(Number.EPSILON) * Math.max(1, Math.abs(point[j]));
      const a = [...point], b = [...point];
      a[j] -= h;
      b[j] += h;
      const lo = evaluate(a), hi = evaluate(b);
      if (!lo && !hi) return null;
      const lower = lo ?? residual, upper = hi ?? residual;
      const delta = (hi ? b[j] : point[j]) - (lo ? a[j] : point[j]);
      columns.push(lower.map((value, row) => ((upper[row] - value) / scales[row]) / delta));
    }
    const change = elimination(Array.from({ length: size }, (_, row) => columns.map(column => column[row])),
      residual.map((value, row) => -value / scales[row]));
    if (!change) return null;
    const score = norm(residual);
    if (score <= 1e-13 && max(change.map((step, i) => step / Math.max(1, Math.abs(point[i])))) <= 1e-12) return point;
    let improved = false;
    for (let damping = 1; damping >= 1 / 1024; damping /= 2) {
      const next = point.map((value, i) => value + damping * change[i]);
      if (!next.every(Number.isFinite)) continue;
      const candidate = evaluate(next);
      if (candidate && norm(candidate) < score) {
        point = next;
        residual = candidate;
        improved = true;
        break;
      }
    }
    if (!improved) return null;
  }
  return null;
}
