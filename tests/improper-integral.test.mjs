import assert from 'node:assert/strict';
import test from 'node:test';
import { calculate } from '../src/core/engine.mjs';

test('improper integral requires separate convergence of both tails', () => {
  for (const expr of ['x', 'x/(1+x^2)', 'x+1']) {
    for (const bounds of ['-∞,∞', '∞,-∞']) {
      assert.throws(() => calculate({ source: 'nInt(' + expr + ',x,' + bounds + ')' }), /converge|singular|limit/i);
    }
  }
});

test('convergent improper integrals preserve sign, normalization and orientation', () => {
  for (const [expr, bounds, expected] of [
    ['1/(1+x^2)', '-∞,∞', Math.PI],
    ['exp(-x^2)', '∞,-∞', -Math.sqrt(Math.PI)],
    ['x*exp(-x^2)', '-∞,∞', 0],
    ['exp(x)', '-∞,0', 1],
  ]) {
    const { result } = calculate({ source: 'nInt(' + expr + ',x,' + bounds + ')' });
    assert.ok(Math.abs(result.value - expected) < 1e-9, expr);
  }
});
