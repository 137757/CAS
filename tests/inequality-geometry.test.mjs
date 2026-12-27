import test from 'node:test';
import assert from 'node:assert/strict';
import { graphEntry, graphWindow, sampleInequalityRegion } from '../src/graphs/graph.mjs';

test('graphEntry parses strict and inclusive inequalities', () => {
  const strict = graphEntry('y < x^2');
  assert.equal(strict.kind, 'inequality');
  assert.equal(strict.op, '<');
  assert.equal(strict.strict, true);

  const incl = graphEntry('x^2 + y^2 ≤ 9');
  assert.equal(incl.kind, 'inequality');
  assert.equal(incl.op, '<=');
  assert.equal(incl.strict, false);
});

test('graphEntry keeps domain conditions out of inequality and relation classification', () => {
  for (const [source, boundary] of [
    ['x^2|x>0', 'x^2|x>0'],
    ['1-1/(x+1)^2|x>-1', '1-1/(x+1)^2|x>-1'],
    ['x^2|0<x<3', 'x^2|0<x<3'],
    ['y=x^2|x>0', 'x^2|x>0'],
    ['f(x)=x^2|x>0', 'x^2|x>0'],
  ]) {
    const entry = graphEntry(source);
    assert.equal(entry.kind, 'function', source);
    assert.equal(entry.boundary, boundary, source);
  }
  const bounded = graphEntry('y<x|x>0');
  assert.deepEqual([bounded.kind, bounded.lhs, bounded.rhs, bounded.op], ['inequality', 'y', 'x|x>0', '<']);
  const circle = graphEntry('x^2+y^2=9|x>0');
  assert.deepEqual([circle.kind, circle.lhs, circle.rhs], ['relation', 'x^2+y^2', '9|x>0']);
  const { cells } = sampleInequalityRegion(bounded.lhs, bounded.rhs, bounded.op, {}, { angle: 'radian' }, { ...graphWindow, xMin: -4, xMax: 4, yMin: -4, yMax: 4 }, 16, 16);
  assert.ok(cells.length > 0 && cells.every(cell => cell.x >= 0), 'domain condition restricts shaded cells');
});

test('sampleInequalityRegion returns shaded cells and boundary segments', () => {
  const { cells, segments } = sampleInequalityRegion('x^2 + y^2', '9', '<=', {}, { digits: 6, angle: 'radian' }, graphWindow, 20, 20);
  assert.ok(cells.length > 0 && cells.length < 400);
  assert.ok(segments.length > 0);
});
