import { leastSquares } from '../statistics/least-squares.mjs';

const degrees = { quadratic: 2, cubic: 3, quartic: 4 };
const sumWeights = rows => rows.reduce((sum, row) => sum + row.weight, 0);

function polynomial(rows, degree) {
  const low = Math.min(...rows.map(row => row.x)), high = Math.max(...rows.map(row => row.x));
  const center = low / 2 + high / 2, xScale = Math.max(high - center, center - low);
  if (!(xScale > 0) || new Set(rows.map(row => row.x)).size <= degree) {
    throw new RangeError('This regression requires at least ' + (degree + 1) + ' distinct x-values.');
  }
  const yScale = Math.max(...rows.map(row => Math.abs(row.y))) || 1;
  const data = rows.map(row => ({ x: (row.x - center) / xScale, y: row.y / yScale, weight: row.weight }));
  const count = sumWeights(rows);
  const weights = data.map(row => Math.sqrt(row.weight / count));
  const y = data.map((row, i) => weights[i] * row.y);
  const columns = Array.from({ length: degree + 1 }, (_, j) => data.map((row, i) => weights[i] * row.x ** j));
  const { coefficients: scaled } = leastSquares(columns, y);
  const fit = x => scaled.reduceRight((total, coefficient) => total * x + coefficient, 0);
  const mean = data.reduce((sum, row, i) => sum + weights[i] ** 2 * row.y, 0);
  const deviation = data.reduce((sum, row, i) => sum + weights[i] ** 2 * (row.y - mean) ** 2, 0);
  const residual = data.reduce((sum, row, i) => sum + weights[i] ** 2 * (row.y - fit(row.x)) ** 2, 0);

  // Expand the normalized polynomial with Horner's rule in the original unit.
  let coefficients = [scaled[degree]];
  const offset = -center / xScale;
  for (let i = degree - 1; i >= 0; i--) {
    const next = Array(coefficients.length + 1).fill(0);
    next[0] = scaled[i];
    for (const [j, value] of coefficients.entries()) {
      next[j] += offset * value;
      next[j + 1] += value / xScale;
    }
    coefficients = next;
  }
  coefficients = coefficients.reverse().map(coefficient => coefficient * yScale);
  if (!coefficients.every(Number.isFinite)) throw new RangeError('The polynomial coefficients exceed the numeric range.');
  return [...coefficients.map((value, i) => [String.fromCharCode(97 + i), value]),
    ['R²', deviation > 0 ? Math.max(0, 1 - residual / deviation) : NaN]];
}

function transformed(kind, rows) {
  const logX = kind !== 'exponential', logY = kind !== 'logarithmic';
  if (rows.some(row => (logX && row.x <= 0) || (logY && row.y <= 0))) {
    throw new RangeError('The lists used in the logarithm must contain positive values.');
  }
  const data = rows.map(row => ({ x: logX ? Math.log(row.x) : row.x, y: logY ? Math.log(row.y) : row.y, weight: row.weight }));
  const n = sumWeights(data);
  const mean = axis => data.reduce((sum, row) => sum + row[axis] * (row.weight / n), 0);
  const x = mean('x'), y = mean('y');
  const xx = data.reduce((sum, row) => sum + row.weight * (row.x - x) ** 2, 0);
  const yy = data.reduce((sum, row) => sum + row.weight * (row.y - y) ** 2, 0);
  const xy = data.reduce((sum, row) => sum + row.weight * (row.x - x) * (row.y - y), 0);
  const slope = xy / xx, intercept = y - slope * x;
  const a = logY ? Math.exp(intercept) : intercept, b = kind === 'exponential' ? Math.exp(slope) : slope;
  if (!(xx > 0) || !Number.isFinite(a) || !Number.isFinite(b)) {
    throw new RangeError('The data do not determine finite model coefficients.');
  }
  const correlation = yy > 0 ? Math.max(-1, Math.min(1, xy / Math.sqrt(xx) / Math.sqrt(yy))) : NaN;
  return [['a', a], ['b', b], ['r²', correlation ** 2], ['r', correlation]];
}

function medianMedian(rows) {
  const sorted = rows.slice().sort((a, b) => a.x - b.x);
  // A remainder of one belongs to the center group. A remainder of two
  // adds one observation to each outside group before accounting for ties.
  const target = Math.floor((sumWeights(rows) + 1) / 3);
  if (!target) throw new RangeError('Median-Median Line requires at least three observations.');
  function endOfGroup(data) {
    let j = 0, weight = 0;
    while (j < data.length && (weight < target || data[j].x === data[j - 1]?.x)) weight += data[j++].weight;
    return j;
  }
  const first = endOfGroup(sorted), last = sorted.length - endOfGroup(sorted.slice().reverse());
  if (first >= last) throw new RangeError('Median-Median Line requires three groups of distinct x-values.');
  const median = (group, key) => {
    const ordered = group.slice().sort((a, b) => a[key] - b[key]);
    const size = sumWeights(ordered);
    const at = rank => {
      let soFar = 0;
      return ordered.find(row => (soFar += row.weight) > rank)[key];
    };
    return at(Math.floor((size - 1) / 2)) / 2 + at(Math.floor(size / 2)) / 2;
  };
  const points = [sorted.slice(0, first), sorted.slice(first, last), sorted.slice(last)]
    .map(group => ({ x: median(group, 'x'), y: median(group, 'y') }));
  const [left, , right] = points;
  const m = (right.y - left.y) / (right.x - left.x);
  return [['m', m], ['b', points.reduce((sum, point) => sum + (point.y - m * point.x) / 3, 0)]];
}

export function sheetRegression(kind, rows) {
  if (kind === 'medmed') return medianMedian(rows);
  if (Object.hasOwn(degrees, kind)) return polynomial(rows, degrees[kind]);
  return transformed(kind, rows);
}
