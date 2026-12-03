import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, commands } from '../src/engine.mjs';
import { graphFunction, graphMeasurement, analyzeGraph } from '../src/graph.mjs';
import { calculatorDisplay, expressionTokens } from '../src/editor.mjs';
import { numeric, real } from '../src/numbers.mjs';
import { format } from '../src/values.mjs';
import { graphAnalysis } from '../src/menus.mjs';

import { calculatorCases, graphCases } from './fixtures/command-cases.mjs';

function compare(value, expected, source) {
  if (typeof expected === 'function') assert.ok(expected(value), source);
  else if (typeof expected === 'number') {
    assert.ok(numeric(value), source + ' must return a real number');
    assert.ok(Math.abs(real(value) - expected) <= 1e-7 * Math.max(1, Math.abs(expected)), source + ' gave ' + format(value, 16));
  } else assert.equal(format(value, 12), expected, source);
}

test('Calculator audit covers every registered command with a valid signature and checked result', async t => {
  assert.deepEqual(Object.keys(calculatorCases).sort(), Object.keys(commands).sort());
  for (const [name, [source, expected]] of Object.entries(calculatorCases)) {
    await t.test(name, () => compare(calculate({ source, forceApproximate: typeof expected === 'number' }).result, expected, source));
  }
});

test('Graphs audit evaluates every plottable command and checks the other commands are classified', async t => {
  assert.equal(Object.keys(graphCases).length, 42);
  for (const [name, [source, x, expected]] of Object.entries(graphCases)) {
    await t.test(name, () => {
      const actual = graphFunction(source, {}, {})(x);
      assert.ok(Math.abs(actual - expected) <= 1e-7 * Math.max(1, Math.abs(expected)), source + ' gave ' + actual);
    });
  }
  for (const [name, [source]] of Object.entries(calculatorCases)) {
    if (Object.hasOwn(graphCases, name) || ['listtomat', 'mattolist'].includes(name)) continue;
    assert.throws(() => graphFunction(source, {}, {})(2), /unavailable in a graph expression/, name);
  }
});

test('the graph analysis tools agree with independently calculated points and measurements', () => {
  const square = x => x * x, straight = x => x;
  assert.deepEqual(graphAnalysis.map(item => [item.key, item.label]), [
    ['1', 'Zero'], ['2', 'Minimum'], ['3', 'Maximum'], ['4', 'Intersection'], ['5', 'Inflection'],
    ['6', 'dy/dx'], ['7', 'Integral'], ['8', 'Bounded Area'], ['9', 'Analyze Conics'],
  ]);
  assert.deepEqual(analyzeGraph('zero', x => x - 2, null, 1, 3), { x: 2, y: 0 });
  assert.deepEqual(analyzeGraph('intersection', square, straight, 0.5, 1.5), { x: 1, y: 1 });
  for (const [kind, sign] of [['minimum', 1], ['maximum', -1]]) {
    const extremum = analyzeGraph(kind, x => sign * (x - 3) ** 2 + 2, null, 2, 4);
    assert.ok(Math.abs(extremum.x - 3) < 1e-7);
    assert.equal(extremum.y, 2);
  }
  assert.ok(Math.abs(graphMeasurement('slope', square, null, 2) - 4) < 1e-8);
  assert.ok(Math.abs(graphMeasurement('integral', square, null, 0, 2) - 8 / 3) < 1e-8);
  assert.ok(Math.abs(graphMeasurement('area', square, straight, 0, 1) - 1 / 6) < 1e-8);
  assert.deepEqual(analyzeGraph('inflection', x => x ** 3 + x, null, -0.4, 1.4), { x: 0, y: 0 });
  const shifted = analyzeGraph('inflection', x => (x - 1) ** 3 + 4, null, 0.1, 2);
  assert.ok(Math.abs(shifted.x - 1) < 2e-8);
  assert.equal(shifted.y, 4);
  const sine = analyzeGraph('inflection', Math.sin, null, 2, 4);
  assert.ok(Math.abs(sine.x - Math.PI) < 1e-8);
  for (const fn of [square, Math.abs, Math.floor, x => 1 / x]) {
    assert.throws(() => analyzeGraph('inflection', fn, null, -0.5, 1.5), /No inflection/);
  }
});

test('audit examples preserve operator glyphs, command case and quoted text', () => {
  assert.equal(calculatorDisplay('ncr(6,2)*sqrt(49)+"keep * inside text"'), 'nCr(6,2)·sqrt(49)+"keep * inside text"');
  for (const name of Object.keys(commands)) {
    assert.equal(expressionTokens(name + '(a)', 0)[0].command, true, name);
  }
});
