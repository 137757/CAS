import { leastSquares } from './least-squares.mjs';
import { approximate, numeric, real } from '../core/numbers.mjs';
import { combine, list, symbol } from '../core/values.mjs';

export const nonlinearRegressionFields = {
  SinReg: { title: 'Sinusoidal Regression', fields: [['Iterations', '8'], ['Period', '']] },
  Logistic: { title: 'Logistic Regression (d=0)', fields: [['Frequency List', '']] },
  LogisticD: { title: 'Logistic Regression (d≠0)', fields: [['Iterations', ''], ['Frequency List', '']] },
};
const names = new Set(Object.keys(nonlinearRegressionFields).map(name => name.toLowerCase()));
export const hasNonlinearRegression = name => names.has(name.toLowerCase());
const finite = value => {
  if (!numeric(value) || !Number.isFinite(real(value))) throw new TypeError('Expected finite numeric data.');
  return real(value);
};
const missing = value => !value || ['void', 'undef'].includes(value.type);

function observations(x, y, frequency, category, include) {
  if (x?.type !== 'list' || y?.type !== 'list' ||
      [y, frequency, category].some(value => !missing(value) && (value.type !== 'list' || value.items.length !== x.items.length))) {
    throw new TypeError('Use equal-length lists for X, Y, frequencies and categories.');
  }
  if (missing(category) !== missing(include) || (!missing(include) && include.type !== 'list')) {
    throw new TypeError('Supply both a category list and a list of categories to include.');
  }
  const code = value => numeric(value) ? real(value) : ['string', 'symbol'].includes(value?.type) ? value.value ?? value.name : undefined;
  const included = new Set(include?.items?.filter(value => !missing(value)).map(code));
  const rows = [];
  for (const [i, value] of x.items.entries()) {
    const observed = y.items[i], weight = frequency?.items?.[i];
    if (missing(value) || missing(observed) || (frequency?.items && missing(weight))) continue;
    if (category?.items && (missing(category.items[i]) || !included.has(code(category.items[i])))) continue;
    const w = missing(weight) ? 1 : finite(weight);
    if (!Number.isSafeInteger(w) || w < 0) throw new RangeError('Frequencies must be nonnegative integers.');
    if (w) rows.push({ x: finite(value), y: finite(observed), w });
  }
  return rows;
}

// For fixed nonlinear parameters the remaining coefficients are linear. Fit
// them directly so the search only needs to adjust one or two parameters.
function profile(rows, basis, withConstant, response, weights) {
  const columns = basis.map(fn => rows.map(({ x }, i) => fn(x) * weights[i]));
  if (withConstant) columns.push(weights);
  try {
    const { coefficients } = leastSquares(columns, response);
    const error = response.reduce((total, observed, j) => {
      const fitted = columns.reduce((sum, column, i) => sum + column[j] * coefficients[i], 0);
      return total + (observed - fitted) ** 2;
    }, 0);
    return { coefficients, error };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { error: Infinity };
  }
}

function sinusoidal(rows, fit, period, center, scale, iterations) {
  let interval;
  if (period === undefined) {
    const step = rows[1].x - rows[0].x;
    if (step === 0 || rows.slice(1).some((row, i) => Math.abs(row.x - rows[i].x - step) > Math.abs(step) * 1e-8)) {
      throw new RangeError('Supply an estimated period for X values that are not equally spaced in order.');
    }
    interval = [Math.PI / rows.length, Math.PI / Math.abs(step)];
  } else {
    if (!(period > 0)) throw new RangeError('The period must be positive.');
    const estimate = 2 * Math.PI * scale / period;
    interval = [estimate / 2, estimate * 2];
  }
  const [low, high] = interval;
  const at = b => ({ b, ...fit([x => Math.sin(b * x), x => Math.cos(b * x)], true) });
  const steps = Math.min(1024, Math.max(48, Math.ceil((high - low) * 6)));
  const step = (high - low) / steps;
  let best = { error: Infinity };
  for (let i = 0; i <= steps; i++) {
    const candidate = at(low + i * step);
    if (candidate.error < best.error) best = candidate;
  }
  if (!best.coefficients) throw new RangeError('The data do not determine a sinusoidal model.');
  let left = Math.max(low, best.b - step), right = Math.min(high, best.b + step);
  for (let i = 0; i < iterations * 6; i++) {
    const a = at(left + (right - left) / 3), b = at(right - (right - left) / 3);
    if (a.error < best.error) best = a;
    if (b.error < best.error) best = b;
    if (a.error < b.error) right = b.b;
    else left = a.b;
  }
  const [sine, cosine, d] = best.coefficients;
  const radians = Math.atan2(cosine, sine) - best.b * (center / scale);
  return [Math.hypot(sine, cosine), best.b / scale, Math.atan2(Math.sin(radians), Math.cos(radians)), d];
}

const sigmoid = value => value >= 0 ? 1 / (1 + Math.exp(-value)) : Math.exp(value) / (1 + Math.exp(value));

function logistic(fit, center, scale, iterations, withConstant) {
  function at(rate, middle, sign) {
    const slope = sign * Math.exp(rate);
    return { rate, middle, slope, sign, ...fit([x => sigmoid(slope * (x - middle))], withConstant) };
  }
  let best = { error: Infinity };
  for (const sign of withConstant ? [1] : [1, -1]) {
    for (const rate of [-2, -1, 0, 1, 2, 3]) {
      for (const middle of [-3, -1, 0, 1, 3]) {
        const candidate = at(rate, middle, sign);
        if (candidate.error < best.error) best = candidate;
      }
    }
  }
  if (!best.coefficients) throw new RangeError('The data do not determine a logistic model.');
  // Explore adjacent points on both parameter axes and along their diagonals.
  // Shrink the search step after a sweep that does not lower the residual.
  let step = 0.5;
  for (let i = 0; i < iterations * 8 && step > 1e-9; i++) {
    const previous = best;
    for (const dr of [-1, 0, 1]) {
      for (const dm of [-1, 0, 1]) {
        if (!dr && !dm) continue;
        const rate = previous.rate + dr * step, middle = previous.middle + dm * step;
        if (Math.abs(rate) > 8 || Math.abs(middle) > 16) continue;
        const candidate = at(rate, middle, previous.sign);
        if (candidate.error < best.error) best = candidate;
      }
    }
    if (previous === best) step /= 2;
  }
  const [c, d] = best.coefficients;
  const a = Math.exp(best.slope * (center / scale + best.middle));
  if (!(a > 0) || !Number.isFinite(a)) throw new RangeError('The logistic coefficients exceed the numeric range.');
  return [a, best.slope / scale, c, ...(withConstant ? [d] : [])];
}

const fn = (name, arg) => ({ type: 'function', name, args: [arg] });

export function nonlinearRegression(name, args) {
  const sinusoid = name === 'sinreg', offset = name === 'logisticd';
  if (args.length > (sinusoid || offset ? 6 : 5)) throw new TypeError('Too many regression arguments.');
  const [x, y] = args;
  const [iterationArg, periodArg] = sinusoid ? args.slice(2, 4) : [offset ? args[2] : undefined];
  const rows = sinusoid ? observations(x, y, undefined, args[4], args[5]) :
    observations(x, y, ...args.slice(offset ? 3 : 2));
  const iterations = missing(iterationArg) ? (sinusoid ? 8 : 24) : finite(iterationArg);
  if (!Number.isInteger(iterations) || iterations < 1 || iterations > (sinusoid ? 16 : 100)) {
    throw new RangeError(sinusoid ? 'Iterations must be an integer from 1 to 16.' : 'Iterations must be an integer from 1 to 100.');
  }
  if (new Set(rows.map(row => row.x)).size < (sinusoid || offset ? 4 : 3) || new Set(rows.map(row => row.y)).size < 2) {
    throw new RangeError('Regression requires more distinct observations.');
  }
  const low = Math.min(...rows.map(row => row.x)), high = Math.max(...rows.map(row => row.x));
  const center = low / 2 + high / 2, scale = Math.max(high - center, center - low);
  const responseScale = Math.max(...rows.map(row => Math.abs(row.y)));
  const weightSum = rows.reduce((sum, row) => sum + row.w, 0);
  if (!Number.isSafeInteger(weightSum)) throw new RangeError('The total frequency exceeds the numeric count limit.');
  const weights = rows.map(row => Math.sqrt(row.w / weightSum));
  const response = rows.map((row, i) => row.y / responseScale * weights[i]);
  const scaled = rows.map(row => ({ x: (row.x - center) / scale }));
  const fit = (basis, constant) => profile(scaled, basis, constant, response, weights);
  const coefficients = sinusoid ? sinusoidal(scaled, fit, missing(periodArg) ? undefined : finite(periodArg), center, scale, iterations) :
    logistic(fit, center, scale, iterations, offset);
  for (const i of sinusoid ? [0, 3] : offset ? [2, 3] : [2]) coefficients[i] *= responseScale;
  if (!coefficients.every(Number.isFinite)) throw new RangeError('The regression coefficients exceed the numeric range.');
  const [a, b, c, d = 0] = coefficients;
  const A = approximate(a), B = approximate(b), C = approximate(c), D = approximate(d);
  const bx = combine('*', B, symbol('x'));
  const equation = sinusoid ? combine('+', combine('*', A, { ...fn('sin', combine('+', bx, C)), radians: true }), D) :
    combine('+', combine('/', C, combine('+', approximate(1), combine('*', A, fn('exp', combine('*', approximate(-1), bx))))), D);
  const fitted = x => sinusoid ? a * Math.sin(b * x + c) + d : c * sigmoid(b * x - Math.log(a)) + d;
  const result = Object.fromEntries(coefficients.map((value, index) => ['stat.' + 'abcd'[index], approximate(value)]));
  return { ...result, 'stat.regeqn': equation,
    'stat.resid': list(rows.map(row => approximate(row.y - fitted(row.x)))),
    'stat.xreg': list(rows.map(row => approximate(row.x))), 'stat.yreg': list(rows.map(row => approximate(row.y))),
    'stat.freqreg': list(rows.map(row => approximate(row.w))) };
}
