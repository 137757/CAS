import { exact, gcd, integerSquareRoot } from '../core/numbers.mjs';

const abs = n => n < 0n ? -n : n;
const lcm = (left, right) => left / gcd(left, right) * right;

function trim(polynomial) {
  while (polynomial.length && polynomial.at(-1) === 0n) polynomial.pop();
  return polynomial;
}

function primitive(polynomial) {
  const divisor = polynomial.reduce(gcd, 0n);
  return divisor > 1n ? polynomial.map(n => n / divisor) : polynomial;
}

export function clearDenominators(polynomial) {
  const denominator = polynomial.reduce((d, coefficient) => lcm(d, BigInt(coefficient.d)), 1n);
  return primitive(trim(polynomial.map(coefficient => BigInt(coefficient.n) * (denominator / BigInt(coefficient.d)))));
}

// Evaluate at n/d without fractions. The sign is preserved for d > 0.
export function evaluateIntegerPolynomial(polynomial, n, d) {
  let result = polynomial.at(-1) ?? 0n;
  let power = 1n;
  for (let i = polynomial.length - 2; i >= 0; i--) {
    power *= d;
    result = result * n + polynomial[i] * power;
  }
  return result;
}

export const derivative = polynomial => polynomial.slice(1).map((value, index) => value * BigInt(index + 1));

function remainder(left, right) {
  if (right.length === 0) throw new RangeError('Cannot divide by the zero polynomial.');
  let result = left.slice();
  const lead = right.at(-1);
  const sign = lead < 0n ? -1n : 1n;
  while (result.length >= right.length) {
    const offset = result.length - right.length;
    const top = result.at(-1) * sign;
    result = result.map((value, i) => abs(lead) * value - top * (right[i - offset] ?? 0n));
    result = primitive(trim(result));
  }
  return result;
}

export function polynomialGcd(left, right) {
  while (right.length) [left, right] = [right, remainder(left, right)];
  left = primitive(left);
  return left.at(-1) < 0n ? left.map(value => -value) : left;
}

export function polynomialQuotient(left, right) {
  if (right.length === 0 || left.length < right.length) throw new RangeError('Expected an exact polynomial quotient.');
  const result = Array(left.length - right.length + 1).fill(0n);
  const rest = left.slice();
  for (let i = result.length - 1; i >= 0; i--) {
    const lead = rest[i + right.length - 1];
    if (lead % right.at(-1) !== 0n) throw new RangeError('Expected an exact polynomial quotient.');
    const quotient = lead / right.at(-1);
    result[i] = quotient;
    for (const [j, value] of right.entries()) rest[i+j] -= value * quotient;
  }
  if (rest.some(Boolean)) throw new RangeError('Expected an exact polynomial quotient.');
  return trim(result);
}

function divisors(value) {
  const result = [];
  const squareRoot = integerSquareRoot(value);
  for (let n = 1n; n <= squareRoot && n <= 1024n; n++) {
    if (value % n === 0n) {
      result.push(n);
      if (n !== value / n) result.push(value / n);
    }
  }
  return result;
}

export function rationalRoot(polynomial) {
  if (polynomial[0] === 0n) return exact(0n);
  const numerators = divisors(abs(polynomial[0]));
  const denominators = divisors(abs(polynomial.at(-1)));
  if (numerators.length * denominators.length > 16000) return null;
  for (const denominator of denominators) {
    for (const numerator of numerators) {
      if (gcd(numerator, denominator) !== 1n) continue;
      for (const n of [numerator, -numerator]) {
        if (evaluateIntegerPolynomial(polynomial, n, denominator) === 0n) return exact(n, denominator);
      }
    }
  }
  return null;
}

function variation(chain, numerator, denominator) {
  let count = 0;
  let last = 0;
  for (const polynomial of chain) {
    const value = evaluateIntegerPolynomial(polynomial, numerator, denominator);
    if (value === 0n) continue;
    const sign = value < 0n ? -1 : 1;
    if (last && last !== sign) count++;
    last = sign;
  }
  return count;
}

function dyadicFloat(numerator, shift) {
  const magnitude = abs(numerator);
  const excess = Math.max(0, magnitude.toString(2).length - 55);
  const value = Number(magnitude >> BigInt(excess)) * 2 ** (excess - shift);
  return numerator < 0n ? -value : value;
}

export function isolateRealRoots(input) {
  const common = polynomialGcd(input, derivative(input));
  const squareFree = polynomialQuotient(input, common);
  const chain = [squareFree, derivative(squareFree)];
  while (chain.at(-1).length) {
    const next = remainder(chain.at(-2), chain.at(-1)).map(n => -n);
    if (!next.length) break;
    chain.push(next);
  }
  const lead = abs(squareFree.at(-1));
  const max = squareFree.slice(0, -1).reduce((m, value) => abs(value) > m ? abs(value) : m, 0n);
  const bound = max / lead + 2n;
  const intervals = [{
    lo: -bound, hi: bound, shift: 0,
    left: variation(chain, -bound, 1n), right: variation(chain, bound, 1n),
  }];
  const roots = [];
  while (intervals.length) {
    const { lo, hi, shift, left, right } = intervals.pop();
    const count = left - right;
    if (count === 0) continue;
    if (shift > 850) throw new RangeError('Real roots are too close or too small to isolate within the calculation limit.');
    const a = dyadicFloat(lo, shift), b = dyadicFloat(hi, shift);
    if (count === 1 && Number.isFinite(a) && Number.isFinite(b) &&
        b - a <= 4 * Number.EPSILON * Math.max(Math.abs(a), Math.abs(b), Number.MIN_VALUE)) {
      roots.push(a / 2 + b / 2);
      continue;
    }
    const center = lo + hi;
    const denominator = 1n << BigInt(shift + 1);
    const middle = variation(chain, center, denominator);
    intervals.push({ lo: center, hi: hi * 2n, shift: shift + 1, left: middle, right });
    intervals.push({ lo: lo * 2n, hi: center, shift: shift + 1, left, right: middle });
  }
  return roots;
}
