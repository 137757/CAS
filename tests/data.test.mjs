import test from 'node:test';
import assert from 'node:assert/strict';
import { dataModel, emptyData, emptySheet, evaluateSheets } from '../src/spreadsheet/data.mjs';
import { decodeDocument, encodeDocument } from '../src/core/documents.mjs';
import { createSession, pageOf, reduce } from '../src/core/session.mjs';
import { approximate, real } from '../src/core/numbers.mjs';

const numbers = (...items) => ({ type: 'list', items: items.map(value => value === null ? { type: 'undef' } : approximate(value)) });
const config = (type, options = {}) => ({ ...emptyData(), type, x: 'values', ...options });

test('spreadsheet evaluates cell and column formulas, links named lists, and reports cycles', () => {
  const sheet = { names: { a: 'distance', b: 'doubled' }, formulas: { b: '=2*distance' },
    cells: { a1: '3', a2: '=a1+2', c1: '=b2+offset', d1: '=d2', d2: '=d1' } };
  const problem = { pages: [{}, { sheet }], variables: { offset: approximate(4) } };
  const values = evaluateSheets(problem, {});
  assert.deepEqual(values.variables.distance.items.map(real), [3, 5]);
  assert.deepEqual(values.variables.doubled.items.map(real), [6, 10]);
  assert.equal(real(values.read(1, 'c1')), 14);
  assert.equal(values.read(1, 'd1').type, 'undef');
  assert.match(values.errors.get('1:d1'), /Circular reference/);
  assert.equal(evaluateSheets({ pages: [{}], variables: {} }, {}).variables.distance, undefined);
});

test('sheet and plot selections persist without duplicating calculated list values', () => {
  let state = reduce(createSession(), { type: 'addPage', sheet: true });
  const sheet = { ...emptySheet(), names: { a: 'distance' }, cells: { a1: '2', a3: '5' } };
  state = reduce(state, { type: 'sheet', sheet });
  state = reduce(state, { type: 'addPage', data: { x: 'distance', type: 'histogram' } });
  assert.equal(pageOf(state).data.x, 'distance');
  const doc = decodeDocument(encodeDocument(state.document));
  const problem = doc.problems[0];
  assert.deepEqual(problem.variables, {});
  assert.deepEqual(problem.pages[1].sheet, sheet);
  assert.equal(problem.pages[2].data.type, 'histogram');
  assert.equal(evaluateSheets(problem, {}).variables.distance.items[1].type, 'undef');
  problem.pages[1].sheet.cells.a257 = '1';
  assert.throws(() => decodeDocument(encodeDocument(doc)), /Invalid/);
});

test('paired plots preserve row alignment and report linear regression and residuals', () => {
  const scope = { values: numbers(0, null, 2, 3), outcome: numbers(1, 20, 5, 7) };
  for (const type of ['scatter', 'line', 'residual']) {
    const plot = dataModel(config(type, { y: 'outcome' }), scope);
    assert.deepEqual(plot.points.map(point => point.row), [1, 3, 4]);
    assert.ok(Math.abs(plot.fit.slope - 2) < 1e-12);
    assert.ok(Math.abs(plot.fit.intercept - 1) < 1e-12);
    if (type === 'residual') assert.ok(plot.points.every(point => Math.abs(point.y) < 1e-12));
  }
});

test('histogram endpoints, weighted counts, quartiles and outliers', () => {
  const scope = { values: numbers(0, 1, 2, 3, 4, 100), freq: numbers(1, 1, 1, 1, 1, 1) };
  const box = dataModel(config('modified'), scope);
  assert.deepEqual(box.box, [0, 1, 2.5, 4, 4]);
  assert.deepEqual(box.points.map(point => point.x), [100]);
  const histogram = dataModel(config('histogram', { frequency: 'freq', scale: 'percent', bins: 2 }),
    { values: numbers(0, 1, 2), freq: numbers(2, 1, 1) });
  assert.deepEqual(histogram.bins.map(bin => bin.y), [50, 50]);
  assert.deepEqual(dataModel(config('box'), scope).box, [0, 1, 2.5, 4, 100]);
});

test('normal quantiles are symmetric and categorical plots aggregate repeated values', () => {
  const plot = dataModel(config('normal'), { values: numbers(-1, 0, 1) });
  assert.equal(plot.points[1].y, 0);
  assert.ok(Math.abs(plot.points[0].y + plot.points[2].y) < 1e-12);
  const values = { type: 'list', items: ['A', 'B', 'A'].map(value => ({ type: 'string', value })) };
  for (const type of ['auto', 'dotchart', 'bar', 'pie']) {
    assert.deepEqual(dataModel(config(type), { values }).categories, [['A', 2], ['B', 1]]);
  }
});

test('X–Y line plots connect points in the stored row order', () => {
  const scope = { values: numbers(4, 1, 3), outcome: numbers(7, 2, 5) };
  assert.deepEqual(dataModel(config('line', { y: 'outcome' }), scope).points.map(point => point.x), [4, 1, 3]);
});

test('a single numeric Y variable starts a vertical dot plot', () => {
  const plot = dataModel({ ...emptyData(), y: 'values' }, { values: numbers(1, 1, 2) });
  assert.equal(plot.type, 'dot');
  assert.equal(plot.vertical, true);
  assert.deepEqual(plot.points.map(point => [point.x, point.y]), [[1, 1], [1, 2], [2, 1]]);
});

test('spreadsheet result columns calculate and recalculate from TI-style column references', () => {
  const sheet = { ...emptySheet(), cells: { a1: '1', a2: '2', a3: '5', a4: '8' },
    formulas: { b: '=2*a[]' }, statistics: { c: { kind: 'one', x: 'a[]', y: '', frequency: '' },
      e: { kind: 'linear-mx', x: 'a[]', y: 'b[]', frequency: '' } } };
  const state = reduce(reduce(createSession(), { type: 'addPage', sheet: true }), { type: 'sheet', sheet });
  const doc = decodeDocument(encodeDocument(state.document));
  const problem = doc.problems[0];
  let link = evaluateSheets(problem, {});
  assert.equal(real(link.read(1, 'd1')), 4);
  assert.equal(real(link.read(1, 'f1')), 2);
  problem.pages[1].sheet.cells.a4 = '12';
  link = evaluateSheets(problem, {});
  assert.equal(real(link.read(1, 'd1')), 5);
  assert.equal(real(link.read(1, 'f1')), 2);
});

test('paired statistics reject mismatched list lengths and use frequency weights', () => {
  const { analyze } = evaluateSheets({ pages: [{ sheet: emptySheet() }], variables: {
    input: numbers(1, 3, 7), outcome: numbers(3, 7, 15), frequency: numbers(1, 2, 1), short: numbers(9),
  } }, {});
  assert.equal(real(analyze(0, { kind: 'one', x: 'input', frequency: 'frequency' }).values.items[0]), 3.5);
  assert.equal(real(analyze(0, { kind: 'linear-mx', x: 'input', y: 'outcome' }).values.items[0]), 2);
  assert.throws(() => analyze(0, { kind: 'two', x: 'input', y: 'short' }), /same length/);
});
