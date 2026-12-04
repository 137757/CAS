import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from '../src/core/engine.mjs';
import { format } from '../src/core/values.mjs';

const value = (source, options = {}) => calculate({ source, ...options }).result;
const text = (source, options) => format(value(source, options));

test('arithmetic preserves exact values and distinguishes forced approximation', () => {
  assert.deepEqual(value('1/3'), { type: 'exact', n: '1', d: '3' });
  assert.equal(text('2^8*43/12'), '2752/3');
  assert.equal(text('2^8*43./12'), '917.333333333');
  assert.equal(value('1/3', { forceApproximate: true }).value, 1 / 3);
  assert.equal(text('0.1+0.2', { settings: { mode: 'exact' } }), '3/10');
  assert.equal(text('0.1+0.2'), '0.3');
  assert.equal(value('sqrt(2)', { forceApproximate: true }).value, Math.SQRT2);
});

test('calculator parser handles signs, precedence, operators and implicit multiplication', () => {
  assert.equal(text('-2^2'), '-4');
  assert.equal(text('(-2)^2'), '4');
  assert.equal(text('2^3^2'), '512');
  assert.equal(text('2^-3'), '1/8');
  assert.equal(text('4(7−2) ÷ 2'), '10');
  assert.equal(text('2+3!'), '8');
  assert.equal(text('2/8 ≤ 1/4'), 'true');
  assert.equal(text('9007199254740993 > 9007199254740992'), 'true');
  assert.equal(text('2(1+2)(3-1)'), '12');
});

test('polynomial identities and roots match independent small-case expectations', () => {
  assert.equal(text('factor(x²−5x+6)'), '(x-2)*(x-3)');
  assert.equal(text('factor(x^2-2x+1)'), '(x-1)^2');
  assert.equal(text('expand((x-1)(x+1))'), 'x^2-1');
  assert.equal(text('solve(x²=9,x)'), 'x=-3 or x=3');
  assert.equal(text('solve(x²+1=0,x)'), 'false');
  assert.equal(text('solve(2x+1=0,x)'), 'x=-1/2');
  assert.equal(text('cSolve(x²+1=0,x)'), 'x=-i or x=i');
  assert.equal(text('zeros(x²-4,x)'), '{-2, 2}');
  assert.equal(text('d(x³,x)'), '3*x^2');
  assert.equal(text('d(3*x³+2*x,x,2)'), '18*x');
  assert.equal(text('d(x,x,2)'), '0');
  assert.equal(text('integral(x²,x,0,2)'), '8/3');
  assert.equal(text('integral(x²,x,2,0)'), '-8/3');
  assert.equal(text('solve(1/x=2,x)'), 'x=1/2');
});

test('list and scalar commands handle exact values and real domains', () => {
  assert.equal(text('gcd(3/10,9/14)'), '3/70');
  assert.equal(text('lcm(3/10,9/14)'), '9/2');
  assert.equal(text('ceiling(-3/2)'), '-1');
  assert.equal(text('floor(-3/2)'), '-2');
  assert.equal(text('abs({-3,2/5,0})'), '{3, 2/5, 0}');
  assert.equal(text('mean({1,2,5})'), '8/3');
  assert.equal(text('median({9,1,2,4})'), '3');
  assert.equal(text('sum({1,2,5})'), '8');
  assert.equal(text('nCr(5,2)'), '10');
  assert.equal(text('nPr(5,2)'), '20');
  assert.equal(text('sqrt(4/9)'), '2/3');
  assert.equal(text('approx(sin(pi/2))'), '1');
  assert.equal(text('ln(1)'), '0');
  assert.equal(text('log(1,2)'), '0');
  assert.equal(text('round(3.14159,2)'), '3.14');
  assert.equal(text('cos(180.)', { settings: { angle: 'degree' } }), '-1');
  assert.equal(Math.abs(value('tan(45.)', { settings: { angle: 'degree' } }).value - 1) < 1e-14, true);
  assert.throws(() => text('sqrt(-2)'), /real number domain/);
  assert.throws(() => text('ln(-2)'), /positive argument/);
  assert.throws(() => text('log(2,1)'), /Invalid logarithm base/);
});

test('calculation is transactional, bounded and never looks up object prototypes', () => {
  const variables = { x: value('7') };
  assert.throws(() => calculate({ source: '3→x:1/0', variables }), /Division by zero/);
  assert.equal(variables.x.n, '7');
  assert.equal(text('3→x:x+1', { variables }), '4');
  assert.equal(text('ans+1', { ans: value('3/4') }), '7/4');
  assert.equal(text('constructor'), 'constructor');
  assert.throws(() => text('constructor(1)'), /Unknown command/);
  assert.throws(() => text('7→sin'), /Reserved variable/);
  assert.throws(() => text('1000!'), /Factorial/);
  assert.throws(() => text('2^9999999999'), /exponent/);
  assert.throws(() => text('('.repeat(1000) + '2' + ')'.repeat(1000)), /tokens/);
  assert.throws(() => text('1'.repeat(2049)), /characters/);
});

test('binary and hexadecimal literals evaluate with their signed 64-bit ranges', () => {
  assert.equal(text('0b1010'), '0b1010');
  assert.equal(text('0hFF'), '0hFF');
  assert.equal(text('0hFF + 1'), '256');
  assert.equal(text('0b1111111111111111111111111111111111111111111111111111111111111111'),
    '0b1111111111111111111111111111111111111111111111111111111111111111');
  assert.equal(text('0h7FFFFFFFFFFFFFFF'), '0h7FFFFFFFFFFFFFFF');
});

test('postfix operators and exact rational powers use their mathematical values', () => {
  assert.equal(text('5%'), '1/20');
  assert.equal(text('50%'), '1/2');
  assert.equal(text('30°'), '30°');
  assert.equal(text('1.5°'), '1.5°');
  assert.equal(text('1°30′0″'), '1°30′0″');
  assert.equal(text('-1°30′'), '-1°30′0″');
  assert.equal(text('sin(30°)'), '1/2');
  assert.equal(text('cos(90°)'), '0');
  assert.equal(text('csc(30°)'), '2');
  assert.equal(text('sin(30)', { settings: { angle: 'degree' } }), '1/2');
  assert.ok(Math.abs(value('sin(1.5°)').value - Math.sin(1.5 * Math.PI / 180)) < 1e-14);
  assert.equal(text('(-8)^(1/3)'), '-2');
  assert.equal(text('(-8)^(2/3)'), '4');
  assert.equal(text('(-32)^(2/5)'), '4');
  assert.equal(format({ type: 'exact', n: '599999999', d: '600000000', display: 'dms' }, 6), '1°0′0″');
  assert.throws(() => text("f'(x)"), /Prime notation/);
  assert.throws(() => text('1°60′'), /less than 60/);
});

test('recalled integer approximations keep their numerical type', () => {
  const result = value('round(2.4)');
  const recalled = format(result, 17, 0, true);
  assert.equal(recalled, '2.');
  assert.deepEqual(value(recalled), result);
});

test('antiderivatives keep exact coefficients and combine like terms', () => {
  assert.equal(text('integral(cos(x),x)'), 'sin(x)');
  assert.equal(text('integral(2*cos(x),x)'), '2*sin(x)');
  assert.equal(text('integral(sin(2x),x)'), '(-1/2)*cos(2*x)');
  assert.equal(text('integral(3x^2,x)'), 'x^3');
  assert.equal(text('pi-pi/6'), '(5/6)*pi');
  assert.equal(text('x+x'), '2*x');
  assert.equal(text('x-x'), '0');
  assert.equal(text('3*(x/3)'), 'x');
});

test('coefficients and bare like terms combine into one coefficient', () => {
  assert.equal(text('3*x/2+2*x/2'), '(5/2)*x');
  assert.equal(text('pi/2-pi/3'), '(1/6)*pi');
  assert.equal(text('x/2-x/3'), '(1/6)*x');
});
