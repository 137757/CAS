import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from '../src/core/engine.mjs';
import { numericalSolve } from '../src/algebra/numerical-solver.mjs';
import { complexParts, format } from '../src/core/values.mjs';
import { real } from '../src/core/numbers.mjs';

const result = (source, settings) => calculate({ source, settings }).result;
const text = (source, settings) => format(result(source, settings));

test('higher-degree rational roots and multiplicities stay exact', () => {
  assert.equal(text('solve((x-1)*(x+2)*(x-4)=0,x)'), 'x=-2 or x=1 or x=4');
  assert.equal(text('zeros((2*x-1)^2*(3*x+1)*(x-5),x)'), '{-1/3, 1/2, 5}');
  assert.equal(text('factor(x^4-5*x^2+4)'), '(x+2)*(x+1)*(x-1)*(x-2)');
  const factored = text('factor((x-2)^3*(x+1)^2)');
  assert.equal(factored, '(x+1)^2*(x-2)^3');
  assert.equal(text('solve(x^5=-32,x)'), 'x=-2');
  assert.equal(text('solve(x^5=2,x)', { mode: 'exact' }), 'x=2^(1/5)');
});

test('decimal polynomial coefficients produce approximate roots in Auto mode', () => {
  const approximate = result('solve(0.1*x^3=0.8,x)');
  assert.deepEqual(approximate.right, { type: 'approximate', value: 2 });
  const exact = result('solve(0.1*x^3=0.8,x)', { mode: 'exact' });
  assert.equal(exact.right.type, 'exact');
  assert.equal(exact.right.n, '2');
});

test('real root isolation reaches irrational repeated roots without false roots', () => {
  const root = result('solve((x^3-x-1)^2=0,x)').right.value;
  assert.ok(Math.abs(root ** 3 - root - 1) < 1e-13);
  const roots = result('zeros(x^4-5*x^2+5,x)').items.map(item => item.value);
  assert.equal(roots.length, 4);
  for (const x of roots) assert.ok(Math.abs(x ** 4 - 5 * x ** 2 + 5) < 1e-13);
  assert.deepEqual(roots, [...roots].sort((a, b) => a - b));
  assert.equal(text('solve(x^4+x^2+1=0,x)'), 'false');
  assert.equal(text('solve(x^3-x-1=0,x)', { mode: 'exact' }), 'x^3-x-1=0');
});

test('complex root calculation returns all four roots of x⁴+1', () => {
  function split(value) {
    return value.op === 'or' ? [...split(value.left), ...split(value.right)] : [value.right];
  }
  const roots = split(result('cSolve(x^4+1=0,x)'));
  assert.equal(roots.length, 4);
  const signs = new Set();
  for (const root of roots) {
    const re = root.left.value;
    const im = (root.op === '-' ? -1 : 1) * root.right.left.value;
    const squareReal = re ** 2 - im ** 2;
    const squareImaginary = 2 * re * im;
    assert.ok(Math.abs(squareReal ** 2 - squareImaginary ** 2 + 1) < 1e-12);
    assert.ok(Math.abs(2 * squareReal * squareImaginary) < 1e-12);
    signs.add(Math.sign(re) + ',' + Math.sign(im));
  }
  assert.equal(signs.size, 4);
});

test('rational equations reject canceled roots and preserve nested exclusions', () => {
  assert.equal(text('solve(1/x=2,x)'), 'x=1/2');
  assert.equal(text('solve((x^2-1)/(x-1)=2,x)'), 'false');
  assert.equal(text('solve((x^2-4)/(x-2)=0,x)'), 'x=-2');
  assert.equal(text('solve(x^2/x=x,x)'), 'x≠0');
  assert.equal(text('solve((1/x)/(1/x)=1,x)'), 'x≠0');
});

test('rational sign charts preserve open boundaries and denominator exclusions', () => {
  assert.equal(text('solve(3-2x>0,x)'), 'x<3/2');
  assert.equal(text('solve(x^2<4,x)'), 'x>-2 and x<2');
  assert.equal(text('solve(x^2<=0,x)'), 'x=0');
  assert.equal(text('solve(x^2>=0,x)'), 'true');
  assert.equal(text('solve(1/(1-x)>2,x)'), 'x>1/2 and x<1');
  assert.equal(text('solve((x^2-1)/(x-1)>=2,x)'), 'x>1');
  assert.equal(text('solve(1/(x^2+1)>0,x)'), 'true');
});

test('bounded numeric searches honor guesses, repeated roots, domains and poles', () => {
  const fixedPoint = numericalSolve(x => Math.cos(x) - x);
  assert.ok(Math.abs(Math.cos(fixedPoint) - fixedPoint) < 1e-14);
  assert.ok(Math.abs(numericalSolve(x => (x - 2) ** 2) - 2) < 1e-12);
  assert.ok(Math.abs(numericalSolve(Math.sin, { guess: 3 }) - Math.PI) < 1e-13);
  assert.equal(numericalSolve(x => Math.sqrt(x) - 2, { guess: -1 }), 4);
  assert.equal(numericalSolve(x => 1 / (x - 2), { lower: 1, upper: 4 }), null);
  assert.equal(numericalSolve(x => x < 0 ? -1e-100 : 1e100, { lower: -1, upper: 1 }), null);
  assert.equal(numericalSolve(x => x ** 2 - 1, { lower: 2, upper: 8 }), null);
  assert.throws(() => numericalSolve(Math.sin, { lower: 1, upper: 2, guess: 3 }), /bounds/);
});

test('real solving keeps holes and branch domains through simplification', () => {
  for (const [source, expected] of [
    ['solve(ln(x)=ln(x),x)', 'x>0'],
    ['solve(sqrt(x)=sqrt(x),x)', 'x≥0'],
    ['solve(0*ln(x)=0,x)', 'x>0'],
    ['solve((1/x)^0=1,x)', 'x≠0'],
    ['solve(1/(x-1)-1/(x-1)+x=1,x)', 'false'],
    ['solve(sqrt(x)-sqrt(x)+x=-1,x)', 'false'],
    ['solve(sqrt(x+2)=x+2,x)', 'x=-2 or x=-1'],
    ['solve(sqrt(x+2)=abs(x),x)', 'x=-1 or x=2'],
    ['solve(sqrt(x+3)<=x+1,x)', 'x≥1'],
    ['solve(sqrt(x)<-1,x)', 'false'],
    ['solve(sqrt(x)>-1,x)', 'x≥0'],
    ['solve(abs(2x-1)=abs(x+3),x)', 'x=-2/3 or x=4'],
    ['solve(x^(2/3)=4,x)', 'x=-8 or x=8'],
    ['define f(x)=x^2:solve(f(x-1)=0,x)', 'x=1'],
    ['define f(t)=sqrt(t):solve(f(x-1)=f(x-1),x)', 'x≥1'],
  ]) assert.equal(text(source), expected, source);
});

test('sign charts combine inequalities with exact surd endpoints and excluded poles', () => {
  assert.equal(text('solve(x^2<2,x)'), 'x>-sqrt(2) and x<sqrt(2)');
  assert.equal(text('solve(0<x^2<4,x)'), 'x>-2 and x<0 or x>0 and x<2');
  assert.equal(text('solve((x+1)/(x-2)≤0 and x>0,x)'), 'x>0 and x<2');
  assert.equal(text('solve((2x^2-4)/(x^2-2)>0,x)'), 'x<-sqrt(2) or x>-sqrt(2) and x<sqrt(2) or x>sqrt(2)');
  for (const [expression, expected] of [
    ['(x^2-2)*(x-3)>0', x => (x*x - 2)*(x - 3) > 0],
    ['(x^2-2)/(x^2-3)≤0 and x>0', x => (x*x - 2)/(x*x - 3) <= 0 && x > 0],
    ['(x^2-2)/(x-2)≥0', x => x !== 2 && (x*x - 2)/(x - 2) >= 0],
  ]) {
    const solved = text('solve(' + expression + ',x)').replace(/sqrt\((\d+)\)/g, 'sqrt($1.0)');
    for (let i = -80; i <= 80; i++) {
      const x = i / 16;
      assert.equal(result(solved.replaceAll('x', '(' + x + ')')).value, expected(x), expression + ' at ' + x);
    }
  }
});

test('numerical solving uses known branches before sampling and bounded trig enumerates preimages', () => {
  assert.equal(text('nSolve((x-2)^10=0,x=0)'), '2');
  assert.equal(text('nSolve(sqrt(x-1)=0,x)'), '1');
  assert.equal(text('nSolve(exp(x)=0,x=-1000)'), '"no solution found"');
  assert.equal(text('nSolve(x^2=4,x=3,3,5)'), '"no solution found"');
  assert.equal(text('solve(tan(x)=1,x)', { angle: 'gradian' }), 'x=50+200*n1');
  assert.equal(text('solve(cos(x^2)=0,x)|0≤x≤3'), 'x=sqrt((1/2)*pi) or x=sqrt((3/2)*pi) or x=sqrt((5/2)*pi)');
  assert.equal(text('solve(sin(x^2)=0,x)|-2≤x≤2'), 'x=-sqrt(pi) or x=0 or x=sqrt(pi)');
});

test('complex calculation handles Gaussian coefficients, principal values and extreme magnitudes', () => {
  const settings = { complex: 'rectangular' };
  assert.equal(text('cSolve((1+i)*z=3,z)'), 'z=3/2-(3/2)*i');
  assert.equal(text('cZeros(z^2-2i*z-1,z)'), '{i}');
  assert.equal(text('cPolyRoots({1,-i})'), '{i}');
  assert.equal(text('cSolve((z+i)*(z-i)=0,z)'), 'z=-i or z=i');
  assert.equal(text('sqrt(3+4i)', settings), '2+i');
  assert.equal(text('sqrt(-2)^2', settings), '-2');
  assert.equal(text('imag(sqrt(-2))', settings), 'sqrt(2)');
  assert.equal(text('abs(sqrt(-2))', settings), 'sqrt(2)');
  assert.equal(text('real(x+i)', settings), 'x');
  assert.equal(text('imag(pi*i)', settings), 'pi');
  assert.equal(text('imag(z_)', settings), 'imag(z_)');
  assert.equal(text('exp(i*pi)', settings), '-1');
  assert.equal(text('ln(-1)', settings), 'pi*i');
  assert.equal(text('(-8.0)^(2/3)'), '4');
  assert.equal(text('(1e200+1e200*i)/(1e200+1e200*i)', settings), '1');
  const scaled = complexParts(result('1/(1e-200+1e-200*i)', settings));
  assert.ok(Math.abs(real(scaled.re) / 5e199 - 1) < 1e-14);
  assert.ok(Math.abs(real(scaled.im) / -5e199 - 1) < 1e-14);
  const root = complexParts(result('sqrt(1e300+i)', settings));
  assert.ok(Math.abs(real(root.im) / 5e-151 - 1) < 1e-14);
  assert.ok(Math.abs(real(result('abs(1e200+1e200*i)', settings)) / 1e200 - Math.SQRT2) < 1e-14);
});
