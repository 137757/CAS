import { approximate, exact, real } from '../core/numbers.mjs';

const inverse = { arcsin: 'asin', arccos: 'acos', arctan: 'atan' };
const inverseHyperbolic = { arcsinh: 'asinh', arccosh: 'acosh', arctanh: 'atanh' };
const reciprocalCircular = ['csc', 'sec', 'cot'];
const reciprocalInverse = ['arccsc', 'arcsec', 'arccot'];
const reciprocalHyperbolic = ['csch', 'sech', 'coth'];
const reciprocalInverseHyperbolic = ['arccsch', 'arcsech', 'arccoth'];
const direct = ['sinh', 'cosh', 'tanh'];
const circular = ['sin', 'cos', 'tan'];
export const trigNames = new Set([
  ...direct, ...Object.keys(inverseHyperbolic),
  ...circular, ...Object.keys(inverse),
  ...reciprocalCircular, ...reciprocalInverse,
  ...reciprocalHyperbolic, ...reciprocalInverseHyperbolic,
]);

export function angleScale(angle) {
  if (angle === 'degree') return Math.PI / 180;
  if (angle === 'gradian') return Math.PI / 200;
  return 1;
}

export function trig(name, arg, angle) {
  const x = real(arg);
  const factor = angleScale(angle);
  if ((['arcsin', 'arccos'].includes(name) && Math.abs(x) > 1) ||
      (['arccsc', 'arcsec'].includes(name) && Math.abs(x) < 1) ||
      (name === 'arccosh' && x < 1) ||
      (name === 'arctanh' && Math.abs(x) >= 1) ||
      (name === 'arccoth' && Math.abs(x) <= 1) ||
      (name === 'arccsch' && x === 0)) {
    throw new RangeError(name + ' is outside its real domain.');
  }
  if (arg.type === 'exact') {
    if (x === 0 && ['sin', 'tan', 'arcsin', 'arctan', 'sinh', 'tanh', 'arcsinh', 'arctanh'].includes(name)) {
      return exact(0n);
    }
    if (x === 0 && ['cos', 'sec', 'cosh', 'sech'].includes(name)) return exact(1n);
    if (x === 0 && ['csc', 'cot', 'csch', 'coth'].includes(name)) throw new RangeError(name + ' is undefined at 0.');
    if (x === 0 && name === 'arccot') {
      if (angle === 'degree') return exact(90n);
      if (angle === 'gradian') return exact(100n);
    }
    if (angle === 'degree' && ['arcsin', 'arccos', 'arccsc', 'arcsec', 'arctan', 'arccot'].includes(name)) {
      if (name === 'arcsin' && [-1, 0, 1].includes(x)) return exact(BigInt(x * 90));
      if (name === 'arccos' && [-1, 0, 1].includes(x)) return exact(BigInt((1 - x) * 90));
      if (name === 'arctan' && [-1, 0, 1].includes(x)) return exact(BigInt(x * 45));
      if (name === 'arccot' && [-1, 0, 1].includes(x)) return exact(BigInt(90 - x * 45));
      if (name === 'arccsc' && [-1, 1].includes(x)) return exact(BigInt(x * 90));
      if (name === 'arcsec' && [-1, 1].includes(x)) return exact(x === 1 ? 0n : 180n);
    }
    if (angle === 'gradian' && ['arcsin', 'arccos'].includes(name) && [-1, 0, 1].includes(x)) {
      return exact(BigInt(name === 'arcsin' ? x * 100 : (1 - x) * 100));
    }
    if ((name === 'arccos' || name === 'arccosh' || name === 'arcsec') && x === 1) return exact(0n);
    if (angle === 'degree' && (circular.includes(name) || reciprocalCircular.includes(name))) {
      // Exact integer degrees that yield rational trig values.
      const n = BigInt(arg.n), d = BigInt(arg.d);
      if (d === 1n) {
        const deg = ((n % 360n) + 360n) % 360n;
        if (name === 'sin') {
          if (deg === 0n || deg === 180n) return exact(0n);
          if (deg === 30n || deg === 150n) return exact(1n, 2n);
          if (deg === 90n) return exact(1n);
          if (deg === 210n || deg === 330n) return exact(-1n, 2n);
          if (deg === 270n) return exact(-1n);
        }
        if (name === 'cos') {
          if (deg === 90n || deg === 270n) return exact(0n);
          if (deg === 0n) return exact(1n);
          if (deg === 60n || deg === 300n) return exact(1n, 2n);
          if (deg === 120n || deg === 240n) return exact(-1n, 2n);
          if (deg === 180n) return exact(-1n);
        }
        if (name === 'tan') {
          if (deg === 0n || deg === 180n) return exact(0n);
          if (deg === 45n || deg === 225n) return exact(1n);
          if (deg === 135n || deg === 315n) return exact(-1n);
          if (deg === 90n || deg === 270n) throw new RangeError('Tangent is undefined at this angle.');
        }
        if (name === 'csc') {
          if (deg === 0n || deg === 180n) throw new RangeError('Cosecant is undefined at this angle.');
          if (deg === 30n || deg === 150n) return exact(2n);
          if (deg === 90n) return exact(1n);
          if (deg === 210n || deg === 330n) return exact(-2n);
          if (deg === 270n) return exact(-1n);
        }
        if (name === 'sec') {
          if (deg === 90n || deg === 270n) throw new RangeError('Secant is undefined at this angle.');
          if (deg === 0n) return exact(1n);
          if (deg === 60n || deg === 300n) return exact(2n);
          if (deg === 120n || deg === 240n) return exact(-2n);
          if (deg === 180n) return exact(-1n);
        }
        if (name === 'cot') {
          if (deg === 0n || deg === 180n) throw new RangeError('Cotangent is undefined at this angle.');
          if (deg === 90n || deg === 270n) return exact(0n);
          if (deg === 45n || deg === 225n) return exact(1n);
          if (deg === 135n || deg === 315n) return exact(-1n);
        }
      }
    }
  }
  const isCirc = circular.includes(name) || reciprocalCircular.includes(name);
  const argument = isCirc ? x * factor : x;
  if ((name === 'tan' || name === 'sec') && Math.abs(Math.cos(argument)) < Number.EPSILON) {
    throw new RangeError(name + ' is undefined at this angle.');
  }
  if ((name === 'cot' || name === 'csc') && Math.abs(Math.sin(argument)) < Number.EPSILON) {
    throw new RangeError(name + ' is undefined at this angle.');
  }
  if (name === 'csch' && argument === 0) throw new RangeError('csch is undefined at 0.');
  if (name === 'coth' && argument === 0) throw new RangeError('coth is undefined at 0.');
  if (arg.type === 'exact') return { type: 'function', name, args: [arg] };

  if (name === 'csc') return approximate(1 / Math.sin(argument));
  if (name === 'sec') return approximate(1 / Math.cos(argument));
  if (name === 'cot') return approximate(1 / Math.tan(argument));
  if (name === 'csch') return approximate(1 / Math.sinh(argument));
  if (name === 'sech') return approximate(1 / Math.cosh(argument));
  if (name === 'coth') return approximate(1 / Math.tanh(argument));
  if (name === 'arccsc') return approximate(Math.asin(1 / x) / factor);
  if (name === 'arcsec') return approximate(Math.acos(1 / x) / factor);
  if (name === 'arccot') {
    const raw = x >= 0 ? Math.atan(1 / x) : Math.PI + Math.atan(1 / x);
    return approximate(raw / factor);
  }
  if (name === 'arccsch') return approximate(Math.asinh(1 / x));
  if (name === 'arcsech') return approximate(Math.acosh(1 / x));
  if (name === 'arccoth') return approximate(Math.atanh(1 / x));

  const raw = Math[inverse[name] ?? inverseHyperbolic[name] ?? name](argument);
  return approximate(inverse[name] ? raw / factor : raw);
}
