import { approximate, exact, numeric, real } from '../core/numbers.mjs';
import { combine, constant, list, symbol, undefValue } from '../core/values.mjs';
import { dotProduct, leastSquares } from './least-squares.mjs';
import { distribution } from './distributions.mjs';

const finite = value => {
  if (!numeric(value) || !Number.isFinite(real(value))) throw new TypeError('Regression requires finite numeric observations.');
  return real(value);
};
const missing = value => value?.type === 'void' || value?.type === 'undef';
const numericValue = value => value === Infinity ? constant('infinity') :
  value === -Infinity ? combine('*', exact(-1n), constant('infinity')) :
  Number.isFinite(value) ? approximate(value) : undefValue();
const vector = values => list(values.map(numericValue));
const sumSquares = values => dotProduct(values, values);
const infinity = constant('infinity');
const tail = (x, df) => real(distribution('tcdf', [numericValue(Math.abs(x)), infinity, approximate(df)]));

export function multipleRegression(name, values) {
  const input = [...values];
  let point, confidence = 0.95;
  if (name === 'multregintervals') {
    if (input.at(-1)?.type !== 'list') confidence = finite(input.pop());
    if (!(confidence > 0 && confidence < 1)) throw new RangeError('Confidence level must be between 0 and 1.');
    point = input.pop();
  }
  if (input.length < 2 || input.length > 11 || input.some(item => item?.type !== 'list' ||
      item.items.length !== input[0].items.length)) {
    throw new TypeError('Use one response list and up to ten predictor lists of equal length.');
  }
  const rows = [];
  for (const [i, y] of input[0].items.entries()) {
    const x = input.slice(1).map(column => column.items[i]);
    if (!missing(y) && !x.some(missing)) rows.push({ y: finite(y), x: x.map(finite) });
  }
  const n = rows.length, predictors = input.length - 1, df = n - predictors - 1;
  if (df < 0 || (name !== 'multreg' && df < 1)) throw new RangeError('Too few complete rows for the requested regression.');
  const centers = Array.from({ length: predictors }, (_, i) => rows.reduce((sum, row) => sum + row.x[i] / n, 0));
  const scales = centers.map((center, i) => Math.max(...rows.map(row => Math.abs(row.x[i] - center))));
  if (scales.some(scale => !Number.isFinite(scale) || scale === 0)) throw new RangeError('Use nonconstant, independent predictors.');
  const design = x => [1, ...x.map((value, i) => (value - centers[i]) / scales[i])];
  const designRows = rows.map(({ x }) => design(x));
  const columns = designRows[0].map((_, i) => designRows.map(row => row[i]));
  const yScale = Math.max(...rows.map(row => Math.abs(row.y))) || 1;
  const observed = rows.map(row => row.y / yScale);
  const { coefficients, variance } = leastSquares(columns, observed);
  const predicted = designRows.map(row => dotProduct(coefficients, row));
  const residuals = observed.map((value, i) => value - predicted[i]);
  const ybar = observed.reduce((sum, value) => sum + value / n, 0);
  const errorSS = sumSquares(residuals), totalSS = sumSquares(observed.map(value => value - ybar));
  const regressionSS = Math.max(0, totalSS - errorSS);
  const slopes = coefficients.slice(1).map((value, i) => value * yScale / scales[i]);
  const b = [coefficients[0] * yScale - dotProduct(centers, slopes), ...slopes];
  if (!b.every(Number.isFinite)) throw new RangeError('Regression coefficients exceed the numeric range.');
  const r2 = totalSS > 0 ? regressionSS / totalSS : NaN;
  const regeqn = b.slice(1).reduce((sum, slope, i) => combine('+', sum,
    combine('*', approximate(slope), symbol('x' + (i + 1)))), approximate(b[0]));
  const common = { regeqn, r2, bList: vector(b), ylist: vector(predicted.map(value => value * yScale)),
    resid: vector(residuals.map(value => value * yScale)) };
  const scaledSS = value => {
    const magnitude = Math.sqrt(value) * yScale;
    return magnitude ** 2;
  };

  let outputs;
  if (name === 'multreg') {
    outputs = { ...common, ...Object.fromEntries(b.map((value, i) => ['b' + i, value])) };
  } else if (name === 'multregintervals') {
    if (point?.type !== 'list' || point.items.length !== predictors) throw new TypeError('Enter one prediction value for each predictor.');
    const row = design(point.items.map(finite));
    const y = dotProduct(row, coefficients) * yScale;
    const s = Math.sqrt(errorSS / df) * yScale, h = variance(row);
    const se = s * Math.sqrt(h), sepred = s * Math.sqrt(1 + h);
    const critical = -real(distribution('invt', [approximate((1 - confidence) / 2), approximate(df)]));
    const me = critical * se, mepred = critical * sepred;
    outputs = { y, dferror: df, clower: y - me, cupper: y + me, me, se, lowerpred: y - mepred, upperpred: y + mepred,
      mepred, sepred, ...common };
  } else {
    const ms = errorSS / df, s = Math.sqrt(ms) * yScale;
    const f = regressionSS / predictors / ms;
    const pval = Number.isNaN(f) ? NaN : f === Infinity ? 0 :
      real(distribution('fcdf', [approximate(f), infinity, approximate(predictors), approximate(df)]));
    const intercept = [1, ...centers.map((center, i) => -center / scales[i])];
    const selist = [s * Math.sqrt(variance(intercept)), ...scales.map((scale, i) => s *
      Math.sqrt(variance(b.map((_, j) => j === i + 1 ? 1 : 0))) / scale)];
    const tlist = b.map((value, i) => value / selist[i]);
    const leverage = designRows.map(variance);
    const standardized = residuals.map((value, i) => value / Math.sqrt(ms * Math.max(0, 1 - leverage[i])));
    const cookdist = standardized.map((value, i) => value ** 2 * leverage[i] / (input.length * (1 - leverage[i])));
    const dw = sumSquares(residuals.slice(1).map((value, i) => value - residuals[i])) / errorSS;
    outputs = { f, pval, ...common, adjr2: 1 - (1 - r2) * (n - 1) / df, s, dw, dfreg: predictors,
      ssreg: scaledSS(regressionSS), msreg: scaledSS(regressionSS / predictors), dferror: df,
      sserror: scaledSS(errorSS), mserror: scaledSS(ms), tlist: vector(tlist),
      plist: vector(tlist.map(value => Number.isNaN(value) ? NaN : 2 * tail(value, df))), selist: vector(selist),
      sresid: vector(standardized), cookdist: vector(cookdist), leverage: vector(leverage) };
  }
  return Object.fromEntries(Object.entries(outputs).map(([key, value]) =>
    ['stat.' + key.toLowerCase(), typeof value === 'number' ? numericValue(value) : value]));
}
