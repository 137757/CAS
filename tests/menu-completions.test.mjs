import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from '../src/core/engine.mjs';
import { sheetStatistics } from '../src/spreadsheet/sheet-stats.mjs';
import { approximate, real } from '../src/core/numbers.mjs';
import { calculatorMenu, sheetMenu, distributionFields } from '../src/ui/menus.mjs';

const result = source => calculate({ source }).result;
function near(source, expected, tolerance = 5e-12) {
  const actual = real(result(source));
  assert.ok(Math.abs(actual / expected - 1) <= tolerance, source + ' = ' + actual);
}

test('Student t, chi-square and F use their documented scalar argument order', () => {
  near('tPdf(0,1)', 1 / Math.PI);
  near('tCdf(-1,1,1)', 0.5);
  near('invT(.75,1)', 1);
  near('chi2Pdf(4,2)', Math.exp(-2) / 2);
  near('chi2Cdf(0,4,2)', 1 - Math.exp(-2));
  near('invChi2(.95,2)', -2 * Math.log(0.05));
  near('fPdf(3,2,2)', 1 / 16);
  near('fCdf(2,3,2,2)', 1 / 12);
  near('invF(.75,2,2)', 3);
  near('tCdf(1e160,∞,1)', 1 / Math.PI * 1e-160);
  near('fCdf(1e308,∞,4,1)', 0.75e-154);
  assert.equal(real(result('chi2Cdf(0,0,2)')), 0);
  assert.throws(() => result('invT(1,10)'), /exclusive/);
  assert.throws(() => result('fCdf(3,2,2,2)'), /upper bound/);
});

test('geometric and Poisson distributions include the discrete endpoints and vectorize', () => {
  near('geomPdf(.25,3)', 0.25 * 0.75 ** 2);
  near('geomCdf(.25,2,4)', 0.75 - 0.75 ** 4);
  near('poissPdf(4,3)', Math.exp(-4) * 4 ** 3 / 6);
  near('poissCdf(4,3)', Math.exp(-4) * (1 + 4 + 8 + 64 / 6));
  near('poissCdf(4,3,3)', Math.exp(-4) * 4 ** 3 / 6);
  assert.deepEqual(result('poissPdf(0,{0,1,2})').items.map(real), [1, 0, 0]);
  const geometric = result('geomCdf(.25,{1,2})').items.map(real);
  assert.ok(Math.abs(geometric[0] - 0.25) < 1e-15);
  assert.ok(Math.abs(geometric[1] - 0.4375) < 1e-15);
  assert.throws(() => result('geomPdf(0,2)'), /success probability/);
});

test('all distribution entries expose callable wizard routes in Calculator and Spreadsheet', () => {
  const walk = items => items.flatMap(item => item.items ? walk(item.items) : [item]);
  const group = items => items.find(item => item.label === 'Distributions').items;
  for (const branch of [group(calculatorMenu.find(item => item.label === 'Probability').items),
    group(sheetMenu.find(item => item.label === 'Statistics').items)]) {
    for (const item of walk(branch)) {
      assert.equal(item.unavailable, undefined);
      assert.ok(distributionFields[item.action.split(':')[1]], item.label);
    }
  }
});

test('fraction conversion and remainder preserve exact numeric, list and matrix values', () => {
  assert.deepEqual(result('4.2►approxFraction()'), { type: 'exact', n: '21', d: '5' });
  assert.deepEqual(result('approxRational({.2,.33})').items.map(value => [value.n, value.d]), [['1', '5'], ['33', '100']]);
  assert.deepEqual(result('remain({-7,7,4},{3,-3,0})').items.map(real), [-1, 1, 4]);
  assert.deepEqual(result('remain([-7,7;8,-8],[3,3;5,5])').rows[0].map(real), [-1, 1]);
  assert.throws(() => result('remain({1,2},{3})'), /matching size/);
  assert.throws(() => result('1.54►approxFraction(-1)'), /Tolerance/);
});

test('spreadsheet polynomial regressions recover coefficients from weighted data', () => {
  const x = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  const frequency = [1, 1, 4, 2, 7, 3, 1, 2, 1].map(approximate);
  for (const [kind, coefficients] of [['quadratic', [2, -3, 4]], ['cubic', [4, -1, 2, -5]],
    ['quartic', [-3, 2, 1, -5, 6]]]) {
    const y = x.map(value => approximate(coefficients.reduce((sum, coefficient) => sum * value + coefficient, 0)));
    const actual = sheetStatistics(kind, x.map(approximate), y, frequency).values.items.map(real);
    [...coefficients, 1].forEach((expected, i) => assert.ok(Math.abs(actual[i] - expected) < 1e-10, kind));
  }
  assert.throws(() => sheetStatistics('quartic', x.slice(0, 4).map(approximate), x.slice(0, 4).map(approximate)), /distinct/);
});

test('spreadsheet transformed and resistant fits use the documented model equations', () => {
  const x = [1, 2, 3, 4, 5, 6];
  for (const [kind, predict, expected] of [['power', value => 3 * value ** 2, [3, 2]],
    ['exponential', value => 3 * 2 ** value, [3, 2]], ['logarithmic', value => 3 + 2 * Math.log(value), [3, 2]],
    ['medmed', value => 2 * value + 3, [2, 3]]]) {
    const y = x.map(value => approximate(predict(value)));
    const actual = sheetStatistics(kind, x.map(approximate), y).values.items.map(real);
    expected.forEach((value, i) => assert.ok(Math.abs(actual[i] - value) < 1e-12, kind));
  }
  assert.throws(() => sheetStatistics('logarithmic', [-1, 1, 2].map(approximate), [1, 2, 3].map(approximate)), /positive/);
});

test('Median-Median Line retains a center group when the observation count is one above a multiple of three', () => {
  const x = [15, 25, 50, 50, 75, 80, 95].map(approximate);
  const y = [4, 9, 20, 31, 55, 42, 73].map(approximate);
  const [m, b] = sheetStatistics('medmed', x, y).values.items.map(real);
  assert.ok(Math.abs(m - 51 / 67.5) < 1e-12);
  assert.ok(Math.abs(b - (6.5 + 31 + 57.5 - m * (20 + 50 + 87.5)) / 3) < 1e-12);
});
