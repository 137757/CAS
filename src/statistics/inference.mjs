import { multipleRegression } from './multiple-regression.mjs';
import { approximate, exact, numeric, real } from '../core/numbers.mjs';
import { combine, constant, list, symbol } from '../core/values.mjs';
import { distribution } from './distributions.mjs';
import { matrix } from '../core/collections.mjs';

const field = label => [label];
const mean = field('Sample mean'), sx = field('Sample standard deviation'), size = field('Sample size');
const sigma = field('Population standard deviation'), nullMean = field('Hypothesized mean');
const level = ['Confidence level', '0.95'], alternative = ['Alternative (−1 less, 0 unequal, 1 greater)', '0'];
const pooled = ['Pooled (0 No, 1 Yes)', '0'];
const paired = label => [[label + ' 1'], [label + ' 2']];
const pairSummaries = [field('Sample mean 1'), field('Sample size 1'), field('Sample mean 2'), field('Sample size 2')];
const tPair = [field('Sample mean 1'), field('Sample standard deviation 1'), field('Sample size 1'),
  field('Sample mean 2'), field('Sample standard deviation 2'), field('Sample size 2')];
const successes = [field('Successes 1'), field('Sample size 1'), field('Successes 2'), field('Sample size 2')];

export function multipleRegressionFields(name, count = 2) {
  const predictors = Array.from({ length: count }, (_, index) => field('X' + (index + 1) + ' List'));
  return [field('Y List'), ...predictors, ...(name === 'MultRegIntervals' ? [field('X Value List'), level] : [])];
}

export const inferenceFields = {
  MultReg: multipleRegressionFields('MultReg'),
  MultRegTests: multipleRegressionFields('MultRegTests'),
  MultRegIntervals: multipleRegressionFields('MultRegIntervals'),
  zInterval: [sigma, mean, size, level], tInterval: [mean, sx, size, level],
  zInterval_2Samp: [...paired('Population standard deviation'), ...pairSummaries, level],
  tInterval_2Samp: [...tPair, level, pooled], zInterval_1Prop: [field('Successes'), size, level],
  zInterval_2Prop: [...successes, level],
  zTest: [nullMean, sigma, mean, size, alternative], tTest: [nullMean, mean, sx, size, alternative],
  zTest_2Samp: [...paired('Population standard deviation'), ...pairSummaries, alternative],
  tTest_2Samp: [...tPair, alternative, pooled],
  zTest_1Prop: [field('Hypothesized proportion'), field('Successes'), size, alternative],
  zTest_2Prop: [...successes, alternative],
  chi2GOF: [field('Observed List'), field('Expected List'), field('Degrees of freedom')],
  chi22way: [field('Observed Matrix')],
  FTest_2Samp: [field('Sample standard deviation 1'), field('Sample size 1'),
    field('Sample standard deviation 2'), field('Sample size 2'), alternative],
  ANOVA: [...paired('List'), ['List 3', ''], ['List 4', ''], ['List 5', ''], ['List 6', '']],
  ANOVA2way: [...paired('List'), ['List 3', ''], ['List 4', ''], ['List 5', ''], ['Row levels (0 Block)', '0']],
  LinRegtTest: [field('X List'), field('Y List'), ['Frequency', '1'], alternative],
  LinRegtIntervals: [field('X List'), field('Y List'), ['Frequency', '1'], ['Type', '0', true], level],

};

const dataList = field('List'), freq = ['Frequency', '1'];
const dataPair = [...paired('List'), ['Frequency 1', '1'], ['Frequency 2', '1']];
export const inferenceDataFields = {
  zInterval: [sigma, dataList, freq, level], tInterval: [dataList, freq, level],
  zInterval_2Samp: [...paired('Population standard deviation'), ...dataPair, level],
  tInterval_2Samp: [...dataPair, level, pooled],
  zTest: [nullMean, sigma, dataList, freq, alternative], tTest: [nullMean, dataList, freq, alternative],
  zTest_2Samp: [...paired('Population standard deviation'), ...dataPair, alternative],
  tTest_2Samp: [...dataPair, alternative, pooled], FTest_2Samp: [...dataPair, alternative],
  LinRegtIntervals: [field('X List'), field('Y List'), ['Frequency', '1'], ['Type', '1', true], field('X Value'), level],
};

const statementNames = new Set(Object.keys(inferenceFields).map(name => name.toLowerCase()));
const canonicalName = name => name.toLowerCase().replace(/^χ²/, 'chi2');
export const hasInference = name => statementNames.has(canonicalName(name));

const finite = value => {
  if (!numeric(value) || !Number.isFinite(real(value))) throw new TypeError('Expected a finite numeric argument.');
  return real(value);
};
const count = (value, minimum = 1) => {
  const n = finite(value);
  if (!Number.isSafeInteger(n) || n < minimum) throw new RangeError('Invalid count or sample size.');
  return n;
};
const dispersion = (value, positive) => {
  const result = finite(value);
  if (result < 0 || (positive && result === 0)) throw new RangeError('Invalid standard deviation.');
  return result;
};
const missing = value => value === undefined || value.type === 'undef' || value.type === 'void';

function fromList(list, frequency) {
  const items = list.items;
  if (frequency?.type === 'list' && frequency.items.length !== items.length) throw new RangeError('Frequency and data lists must have the same length.');
  const points = [];
  let n = 0;
  for (const [index, value] of items.entries()) {
    const weight = frequency?.type === 'list' ? frequency.items[index] : frequency;
    if (missing(value) || (frequency?.type === 'list' && missing(weight))) continue;
    const w = missing(weight) ? 1 : count(weight, 0);
    if (!w) continue;
    n += w;
    points.push({ x: finite(value), w });
  }
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError('The sample has no usable observations or exceeds the count limit.');
  const center = points.reduce((sum, { x, w }) => sum + x * (w / n), 0);
  const standardDeviation = n > 1 ?
    points.reduce((norm, { x, w }) => Math.hypot(norm, (x - center) * Math.sqrt(w / (n - 1))), 0) : undefined;
  return { center, n, sx: standardDeviation };
}

function sampleFromSummary(args, t) {
  const [center, standardDeviation, n] = args;
  return t ? { center: finite(center), n: count(n, 2), sx: dispersion(standardDeviation, false) } :
    { center: finite(center), n: count(standardDeviation) };
}

function twoMeans(first, second, standardErrors, t, pool) {
  let [a, b] = standardErrors;
  const error = Math.hypot(a, b);
  if (!t) return { error };
  if (pool) {
    const dof = first.n + second.n - 2;
    const sp = Math.hypot(first.sx * Math.sqrt((first.n - 1) / dof), second.sx * Math.sqrt((second.n - 1) / dof));
    return { error: sp * Math.sqrt(1 / first.n + 1 / second.n), dof, sp };
  }
  // Scale before squaring the Welch weights to avoid overflow or underflow.
  if (error === 0) return { error };
  a /= error;
  b /= error;
  return { error, dof: 1 / (a ** 4 / (first.n - 1) + b ** 4 / (second.n - 1)) };
}

function tails(dof) {
  const student = dof !== undefined && dof <= 100000;
  const parameter = student ? [approximate(dof)] : [];
  const value = n => n === Infinity ? constant('infinity') : n === -Infinity ?
    { type: 'operation', op: '*', left: exact(-1n), right: constant('infinity') } : approximate(n);
  return {
    mass: (low, high) => real(distribution(student ? 'tcdf' : 'normcdf', [value(low), value(high), ...parameter])),
    quantile: area => real(distribution(student ? 'invt' : 'invnorm', [approximate(area), ...parameter])),
  };
}

const successSample = ([successes, size]) => {
  const x = count(successes, 0), n = count(size);
  if (x > n) throw new RangeError('Successes cannot exceed the sample size.');
  return { x, n, center: x / n };
};

const total = values => values.reduce((sum, value) => sum + value, 0);
function distributionMass(name, low, high, degrees) {
  return real(distribution(name, [approximate(low), high === Infinity ? constant('infinity') : approximate(high),
    ...degrees.map(value => approximate(value))]));
}
const typedResult = record => Object.fromEntries(Object.entries(record).map(([key, value]) =>
  ['stat.' + key, typeof value === 'number' ? value === Infinity ? constant('infinity') : approximate(value) : value]));

function chiSquare(name, args) {
  let df, contributions, extra;
  const weight = (observed, expected) => {
    if (!(expected > 0)) throw new RangeError('Expected counts must be positive.');
    return ((observed - expected) / Math.sqrt(expected)) ** 2;
  };
  if (name === 'chi2gof') {
    const [observed, expected, degrees] = args;
    if (args.length !== 3 || observed?.type !== 'list' || expected?.type !== 'list' ||
        observed.items.length !== expected.items.length || observed.items.length < 2) {
      throw new TypeError('Enter observed and expected lists of equal length and degrees of freedom.');
    }
    df = count(degrees);
    contributions = observed.items.map((value, i) => weight(count(value, 0), finite(expected.items[i])));
    extra = { complist: list(contributions.map(approximate)) };
  } else {
    if (args.length !== 1 || args[0]?.type !== 'matrix' || args[0].rows.length < 2 || args[0].rows[0].length < 2) {
      throw new TypeError('Enter an observed matrix with at least two rows and columns.');
    }
    const observed = args[0].rows.map(row => row.map(value => count(value, 0)));
    const rowTotals = observed.map(total);
    const columnTotals = observed[0].map((_, j) => total(observed.map(row => row[j])));
    const grandTotal = total(rowTotals);
    if (!grandTotal) throw new RangeError('The observed table is empty.');
    const expected = rowTotals.map(row => columnTotals.map(column => row / grandTotal * column));
    const cells = observed.map((row, i) => row.map((value, j) => weight(value, expected[i][j])));
    contributions = cells.flat();
    df = (rowTotals.length - 1) * (columnTotals.length - 1);
    extra = { expmatrix: matrix(expected.map(row => row.map(approximate))),
      compmatrix: matrix(cells.map(row => row.map(approximate))) };
  }
  const chi = total(contributions);
  return typedResult({ chi2: chi, pval: distributionMass('chi2cdf', chi, Infinity, [df]), df, ...extra });
}

function fTest(args) {
  let first, second, hypothesis;
  if (args[0]?.type === 'list') {
    if (args[1]?.type !== 'list' || args.length > 5) throw new TypeError('Expected two sample lists.');
    first = fromList(args[0], args[2]);
    second = fromList(args[1], args[3]);
    hypothesis = args[4];
  } else {
    if (args.length < 4 || args.length > 5) throw new TypeError('Supply two standard deviations and sample sizes.');
    first = { sx: dispersion(args[0], true), n: count(args[1], 2) };
    second = { sx: dispersion(args[2], true), n: count(args[3], 2) };
    hypothesis = args[4];
  }
  if (first.n < 2 || second.n < 2 || !(first.sx > 0 && second.sx > 0)) {
    throw new RangeError('F tests require two samples with positive variance.');
  }
  const f = (first.sx / second.sx) ** 2, degrees = [first.n - 1, second.n - 1];
  const side = missing(hypothesis) ? 0 : finite(hypothesis);
  const lower = distributionMass('fcdf', 0, f, degrees), upper = distributionMass('fcdf', f, Infinity, degrees);
  return typedResult({ f, pval: side < 0 ? lower : side > 0 ? upper : 2 * Math.min(lower, upper),
    dfnumer: degrees[0], dfdenom: degrees[1], sx1: first.sx, sx2: second.sx, n1: first.n, n2: second.n });
}

function anova(args) {
  const lists = args.slice();
  const flag = lists.at(-1)?.type === 'list' ? undefined : lists.pop();
  if (lists.length < 2 || lists.length > 20 || lists.some(group => group.type !== 'list')) throw new TypeError('Enter two to twenty sample lists.');
  if (flag && ![0, 1].includes(finite(flag))) throw new RangeError('The ANOVA flag must be 0 or 1.');
  if (flag && finite(flag) === 1) throw new TypeError('ANOVA summary-statistics lists are outside the supported formats.');
  const groups = lists.map(group => fromList(group));
  const n = total(groups.map(group => group.n)), mean = total(groups.map(group => group.center * (group.n / n)));
  const df = groups.length - 1, dferror = n - groups.length;
  if (dferror <= 0) throw new RangeError('ANOVA needs replication within the groups.');
  const ss = total(groups.map(group => (group.center - mean) ** 2 * group.n));
  const sserror = total(groups.map(group => (group.sx ?? 0) ** 2 * (group.n - 1)));
  if (ss === 0 && sserror === 0) throw new RangeError('ANOVA is undefined for identical observations.');
  const ms = ss / df, mserror = sserror / dferror, f = ms / mserror;
  const sp = Math.sqrt(mserror), critical = -tails(dferror).quantile(0.025);
  const means = groups.map(group => group.center);
  const margins = groups.map(group => critical * sp / Math.sqrt(group.n));
  return typedResult({ f, pval: f === Infinity ? 0 : distributionMass('fcdf', f, Infinity, [df, dferror]),
    df, ss, ms, dferror, sserror, mserror, sp, xbarlist: list(means.map(approximate)),
    clowerlist: list(means.map((center, i) => approximate(center - margins[i]))),
    cupperlist: list(means.map((center, i) => approximate(center + margins[i]))) });
}

function twoWayAnova(input) {
  const lists = input.slice();
  const levels = lists.at(-1)?.type === 'list' ? 0 : count(lists.pop(), 0);
  if (lists.length < 2 || lists.length > 10 || lists.some(group => group.type !== 'list')) {
    throw new TypeError('Enter two to ten lists of column-factor observations.');
  }
  const length = lists[0].items.length, rows = levels || length, columns = lists.length;
  const replications = length / rows;
  if (rows < 2 || !Number.isInteger(replications) || (levels && replications < 2) ||
      lists.some(group => group.items.length !== length)) {
    throw new RangeError('Use equal list lengths with balanced replication for the specified row levels.');
  }
  const cells = lists.map(group => Array.from({ length: rows }, (_, row) =>
    group.items.slice(row * replications, (row + 1) * replications).map(finite)));
  const mean = values => total(values.map(value => value / values.length));
  const cellMeans = cells.map(column => column.map(mean));
  const colMeans = cellMeans.map(mean);
  const rowMeans = Array.from({ length: rows }, (_, row) => mean(cellMeans.map(col => col[row])));
  const grand = mean(colMeans);
  const ssCol = rows * replications * total(colMeans.map(value => (value - grand) ** 2));
  const ssRow = columns * replications * total(rowMeans.map(value => (value - grand) ** 2));
  const ssInteract = replications * total(cellMeans.flatMap((column, i) =>
    column.map((value, j) => (value - colMeans[i] - rowMeans[j] + grand) ** 2)));
  const dfInteract = (columns - 1) * (rows - 1);
  const ssError = levels ? total(cells.flatMap((column, i) =>
    column.map((cell, j) => total(cell.map(value => (value - cellMeans[i][j]) ** 2))))) : ssInteract;
  const dfError = levels ? columns * rows * (replications - 1) : dfInteract;
  const msError = ssError / dfError;
  if (!Number.isFinite(msError) || msError <= 0) throw new RangeError('The design has no positive finite error variance.');
  function effect(suffix, ss, df) {
    const ms = ss / df, f = ms / msError;
    return { ['f' + suffix]: f, ['pval' + suffix]: distributionMass('fcdf', f, Infinity, [df, dfError]),
      ['df' + suffix]: df, ['ss' + suffix]: ss, ['ms' + suffix]: ms };
  }
  return typedResult({
    ...effect(levels ? 'col' : '', ssCol, columns - 1),
    ...effect(levels ? 'row' : 'block', ssRow, rows - 1),
    ...(levels ? effect('interact', ssInteract, dfInteract) : {}),
    dferror: dfError, sserror: ssError, mserror: msError, s: Math.sqrt(msError),
  });
}

function regressionInference(name, args) {
  const [x, y, freq] = args;
  if (x?.type !== 'list' || y?.type !== 'list' || x.items.length !== y.items.length ||
      (freq?.type === 'list' && freq.items.length !== x.items.length)) throw new TypeError('Use X, Y, and frequency lists of the same length.');
  const points = [];
  let n = 0;
  for (const [i, item] of x.items.entries()) {
    const weight = freq?.type === 'list' ? freq.items[i] : freq;
    if (missing(item) || missing(y.items[i]) || (freq?.type === 'list' && missing(weight))) continue;
    const w = missing(weight) ? 1 : count(weight, 0);
    if (!w) continue;
    points.push({ x: finite(item), y: finite(y.items[i]), w });
    n += w;
  }
  if (!Number.isSafeInteger(n) || n < 3) throw new RangeError('Linear regression inference needs at least three observations.');
  const mean = key => total(points.map(point => point[key] * (point.w / n)));
  const xbar = mean('x'), ybar = mean('y');
  const xx = total(points.map(point => point.w * (point.x - xbar) ** 2));
  const xy = total(points.map(point => point.w * (point.x - xbar) * (point.y - ybar)));
  const yy = total(points.map(point => point.w * (point.y - ybar) ** 2));
  if (!(xx > 0) || ![xx, xy, yy].every(Number.isFinite)) throw new RangeError('Use distinct finite x-values.');
  const b = xy / xx, a = ybar - b * xbar, df = n - 2;
  const res = points.map(point => point.y - ybar - b * (point.x - xbar));
  const deviation = Math.sqrt(total(res.map((value, i) => points[i].w * value ** 2)) / df);
  const slopeSE = deviation / Math.sqrt(xx);
  const r = yy > 0 ? Math.max(-1, Math.min(1, xy / Math.sqrt(xx) / Math.sqrt(yy))) : 0;
  const outputs = { a, b, df, r, r2: r ** 2, s: deviation,
    regeqn: combine('+', approximate(a), combine('*', approximate(b), symbol('x'))),
    resid: list(res.map(approximate)) };
  if (name === 'linregttest') {
    if (args.length > 4) throw new TypeError('Use X,Y[,Frequency[,Hypothesis]].');
    const side = missing(args[3]) ? 0 : finite(args[3]);
    if (slopeSE === 0 && b === 0) throw new RangeError('The slope statistic is undefined with zero standard error.');
    const t = b / slopeSE, { mass } = tails(df);
    const pval = side < 0 ? mass(-Infinity, t) : side > 0 ? mass(t, Infinity) : 2 * mass(Math.abs(t), Infinity);
    return typedResult({ t: t === -Infinity ? combine('*', exact(-1n), constant('infinity')) : t, pval, ...outputs });
  }
  const type = missing(args[3]) ? 0 : finite(args[3]), response = type === 1;
  if (![0, 1].includes(type) || args.length > (response ? 6 : 5)) throw new TypeError('Use type 0 for slope or type 1 for response.');
  const level = args[response ? 5 : 4];
  const confidence = missing(level) ? 0.95 : finite(level);
  if (!(confidence > 0 && confidence < 1)) throw new RangeError('Confidence level must be between 0 and 1.');
  const critical = -tails(df).quantile((1 - confidence) / 2);
  if (!response) {
    const me = critical * slopeSE;
    return typedResult({ clower: b - me, cupper: b + me, me, seslope: slopeSE, ...outputs });
  }
  const offset = finite(args[4]) - xbar, yhat = ybar + b * offset;
  const h = 1 / n + (offset / Math.sqrt(xx)) ** 2;
  const se = deviation * Math.sqrt(h), sepred = deviation * Math.sqrt(1 + h);
  const me = critical * se, mepred = critical * sepred;
  return typedResult({ clower: yhat - me, cupper: yhat + me, me, se, lowerpred: yhat - mepred,
    upperpred: yhat + mepred, mepred, sepred, y: yhat, ...outputs });
}

export function infer(name, input) {
  name = canonicalName(name);
  if (name === 'chi2gof' || name === 'chi22way') return chiSquare(name, input);
  if (name === 'ftest_2samp') return fTest(input);
  if (name === 'anova') return anova(input);
  if (name === 'anova2way') return twoWayAnova(input);
  if (name.startsWith('multreg')) return multipleRegression(name, input);
  if (name === 'linregttest' || name === 'linregtintervals') return regressionInference(name, input);
  const args = [...input];
  const test = name.includes('test'), t = name.startsWith('t'), paired = name.endsWith('_2samp') || name.endsWith('_2prop');
  const prop = name.endsWith('prop');
  let hypothesized = 0, first, second, error, dof, sp, pooledProp;
  const extra = {};
  if (prop) {
    if (test && !paired) {
      hypothesized = finite(args.shift());
      if (!(hypothesized > 0 && hypothesized < 1)) throw new RangeError('Use a hypothesized proportion between 0 and 1.');
      extra.p0 = hypothesized;
    }
    first = successSample(args.splice(0, 2));
    if (paired) second = successSample(args.splice(0, 2));
    const standard = (sample, p) => Math.sqrt(p * (1 - p) / sample.n);
    if (test && second) {
      pooledProp = (first.x + second.x) / (first.n + second.n);
      error = Math.hypot(standard(first, pooledProp), standard(second, pooledProp));
    } else {
      error = test ? standard(first, hypothesized) : standard(first, first.center);
      if (second) error = Math.hypot(error, standard(second, second.center));
    }
  } else {
    if (test && !paired) hypothesized = finite(args.shift());
    const known = t ? [] : args.splice(0, paired ? 2 : 1).map(value => dispersion(value, true));
    if (args[0]?.type === 'list') {
      const lists = args.splice(0, paired ? 2 : 1);
      if (lists.some(list => list.type !== 'list')) throw new TypeError('Expected a sample list for each sample.');
      [first, second] = lists.map(list => fromList(list, args.shift()));
    } else {
      first = sampleFromSummary(args.splice(0, t ? 3 : 2), t);
      if (paired) second = sampleFromSummary(args.splice(0, t ? 3 : 2), t);
    }
    if (t && [first, second].some(sample => sample && (sample.n < 2 || !Number.isFinite(sample.sx)))) {
      throw new RangeError('Each t sample needs at least two observations and a finite standard deviation.');
    }
    const pool = t && paired && !missing(args[1]) ? finite(args[1]) : 0;
    if (pool !== 0 && pool !== 1) throw new RangeError('Pooled must be 0 or 1.');
    const standard = (sample, index) => (t ? sample.sx : known[index]) / Math.sqrt(sample.n);
    if (second) ({ error, dof, sp } = twoMeans(first, second, [standard(first, 0), standard(second, 1)], t, pool));
    else { error = standard(first, 0); if (t) dof = first.n - 1; }
  }
  if (args.length > (t && paired ? 2 : 1)) throw new TypeError('Too many statistical arguments.');
  if (!(error >= 0) || !Number.isFinite(error)) throw new RangeError('The standard error is outside the finite range.');
  const estimate = first.center - (second?.center ?? 0);
  let output;
  if (test) {
    if (error === 0) throw new RangeError('The test statistic is undefined with zero standard error.');
    const side = missing(args[0]) ? 0 : finite(args[0]), statistic = (estimate - hypothesized) / error;
    const tail = tails(dof).mass;
    const pValue = side < 0 ? tail(-Infinity, statistic) : side > 0 ? tail(statistic, Infinity) :
      2 * tail(Math.abs(statistic), Infinity);
    output = { [t ? 't' : 'z']: statistic, pval: pValue, ...extra };
  } else {
    const confidence = missing(args[0]) ? 0.95 : finite(args[0]);
    if (!(confidence > 0 && confidence < 1)) throw new RangeError('Confidence level must be between 0 and 1.');
    const margin = error === 0 ? 0 : -tails(dof).quantile((1 - confidence) / 2) * error;
    output = { clower: estimate - margin, cupper: estimate + margin,
      ...(!second && prop ? { phat: estimate } : {}), me: margin };
  }
  if (Number.isFinite(dof)) output.df = dof;
  if (sp !== undefined) output.sp = sp;
  if (second) {
    if (prop) {
      output.phat1 = first.center; output.phat2 = second.center;
      if (pooledProp !== undefined) output.phat = pooledProp;
    } else {
      output.x1 = first.center; output.x2 = second.center;
      if (first.sx !== undefined) output.sx1 = first.sx;
      if (second.sx !== undefined) output.sx2 = second.sx;
    }
    output.n1 = first.n; output.n2 = second.n;
  } else {
    output[prop ? 'phat' : 'x'] = first.center;
    if (first.sx !== undefined) output.sx = first.sx;
    output.n = first.n;
  }
  for (const key of ['n', 'n1', 'n2']) if (output[key] !== undefined) output[key] = exact(BigInt(output[key]));
  return typedResult(output);
}
