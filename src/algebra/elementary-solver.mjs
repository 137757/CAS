import { exact, numeric, real } from '../core/numbers.mjs';
import { approximateValue, combine, constant, operation, squareRoot, truth, zero } from '../core/values.mjs';

const one = exact(1n), minusOne = exact(-1n);
const negate = value => combine('*', minusOne, value);
const disjoin = (left, right) => {
  const branches = value => value.type === 'operation' && value.op === 'or'
    ? [...branches(value.left), ...branches(value.right)] : [value];
  const all = [...branches(left), ...branches(right)];
  if (all.some(value => value.type === 'boolean' && value.value)) return truth(true);
  const real = all.filter(value => !(value.type === 'boolean' && !value.value));
  if (!real.length) return truth(false);
  return real.reduce((a, b) => operation('or', a, b));
};
function contains(value, variable) {
  if (value.type === 'symbol') return value.name === variable.name;
  if (value.type === 'operation') return contains(value.left, variable) || contains(value.right, variable);
  if (value.type === 'function') return value.args.some(arg => contains(arg, variable));
  return false;
}

function logarithm(target, base) {
  if (target.type === 'exact' && (base.type === 'exact' || base.name === 'e')) {
    if (target.n === target.d) return exact(0n);
    if (base.type === 'exact') {
      const growth = real(base) > 1;
      const inverse = (real(target) > 1) !== growth;
      const ratio = inverse ? combine('/', one, base) : base;
      let power = one;
      for (let exponent = 1n; exponent <= 64n; exponent++) {
        try { power = combine('*', power, ratio); } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          break;
        }
        if (power.n === target.n && power.d === target.d) return exact(inverse ? -exponent : exponent);
        if ((real(power) > real(target)) === (real(target) > 1)) break;
      }
    }
  }
  return base.name === 'e'
    ? { type: 'function', name: 'ln', args: [target] }
    : { type: 'function', name: 'log', args: [target, base] };
}

// Invert only single-branch operations with enough information to check their real domain.
export function isolateElementary(equation, variable, settings, integerParameter) {
  if (equation.type !== 'operation' || equation.op !== '=') return null;
  function isolate(value, target, transformed = false) {
    if (value.type === 'symbol' && value.name === variable.name) {
      const exactSymbolicTarget = target.type === 'symbol' ||
        (target.type === 'constant' && ['pi', 'e'].includes(target.name)) ||
        (target.type === 'operation' && ['+', '-', '*', '/', '^'].includes(target.op));
      return transformed || exactSymbolicTarget ? operation('=', variable, target) : null;
    }
    if (value.type === 'operation' && value.op === '^' && contains(value.left, variable) &&
        !contains(value.right, variable) && numeric(value.right) &&
        Number.isInteger(real(value.right)) && real(value.right) >= 2 && real(value.right) <= 8) {
      const exponent = real(value.right);
      const evaluated = approximateValue(target, (name, args) =>
        name === 'sqrt' ? squareRoot(args[0]) : { type: 'function', name, args });
      if (!numeric(evaluated)) return null;
      const y = real(evaluated);
      if (y < 0) {
        if (exponent % 2 === 0) return truth(false);
        const root = combine('*', minusOne, combine('^', negate(target), exact(1n, BigInt(exponent))));
        return isolate(value.left, root, true);
      }
      const root = exponent === 2 ? squareRoot(target) : combine('^', target, exact(1n, BigInt(exponent)));
      const positive = isolate(value.left, root, true);
      if (exponent % 2 === 1 || zero(root)) return positive;
      const negative = isolate(value.left, negate(root), true);
      return positive && negative ? disjoin(negative, positive) : null;
    }
    if (value.type === 'function' && value.args.length >= 1 && numeric(target)) {
      const arg = value.args[0];
      if (!contains(arg, variable)) return null;
      if (value.name === 'ln' || value.name === 'log') {
        const base = value.name === 'ln' ? constant('e') : value.args[1] ?? exact(10n);
        if (base.name !== 'e' && (!numeric(base) || real(base) <= 0 || real(base) === 1)) return null;
        return isolate(arg, zero(target) ? one : combine('^', base, target), true);
      }
      if (value.name === 'sqrt') {
        if (real(target) < 0) return truth(false);
        return isolate(arg, combine('^', target, exact(2n)), true);
      }
      if (value.name === 'abs') {
        if (real(target) < 0) return truth(false);
        const positive = isolate(arg, target, true);
        if (zero(target)) return positive;
        const negative = isolate(arg, negate(target), true);
        return positive && negative ? operation('or', negative, positive) : null;
      }
      if (['sin', 'cos', 'tan'].includes(value.name)) {
        const y = real(target);
        if (value.name !== 'tan' && Math.abs(y) > 1) return truth(false);
        const halfTurn = settings.angle === 'degree' ? exact(180n) : settings.angle === 'gradian' ? exact(200n) : constant('pi');
        const quarterTurn = settings.angle === 'degree' ? exact(90n) : combine('/', halfTurn, exact(2n));
        const offset = combine('*', value.name === 'tan' ? halfTurn : combine('*', exact(2n), halfTurn), integerParameter);
        let principal = { type: 'function', name: 'arc' + value.name, args: [target] };
        if (zero(target)) principal = value.name === 'cos' ? quarterTurn : exact(0n);
        else if (value.name === 'cos' && y === 1) principal = exact(0n);
        else if (value.name === 'cos' && y === -1) principal = halfTurn;
        else if (value.name === 'sin' && Math.abs(y) === 1) principal = y > 0 ? quarterTurn : negate(quarterTurn);
        const base = isolate(arg, combine('+', principal, offset), true);
        if (value.name === 'tan' || Math.abs(y) === 1) return base;
        const mirror = value.name === 'sin' ? combine('-', halfTurn, principal) : negate(principal);
        const other = isolate(arg, combine('+', mirror, offset), true);
        return base && other ? operation('or', base, other) : null;
      }
    }
    if (value.type !== 'operation') return null;
    const { op, left, right } = value;
    const leftHas = contains(left, variable), rightHas = contains(right, variable);
    if (leftHas === rightHas) return null;
    if (op === '^' && rightHas && (left.name === 'e' || numeric(left)) && numeric(target)) {
      if (numeric(left) && (real(left) <= 0 || real(left) === 1)) return null;
      if (real(target) <= 0) return truth(false);
      return isolate(right, logarithm(target, left), true);
    }
    const fixed = leftHas ? right : left;
    const variableSide = leftHas ? left : right;
    if (op === '+') return isolate(variableSide, combine('-', target, fixed), transformed);
    if (op === '-') return isolate(variableSide, leftHas ? combine('+', target, fixed) : combine('-', fixed, target), transformed);
    if (!numeric(fixed)) return null;
    if (op === '*' && !zero(fixed)) return isolate(variableSide, combine('/', target, fixed), transformed);
    if (op === '/' && leftHas && !zero(fixed)) return isolate(variableSide, combine('*', target, fixed), transformed);
    return null;
  }
  if (contains(equation.left, variable) && !contains(equation.right, variable)) return isolate(equation.left, equation.right);
  if (contains(equation.right, variable) && !contains(equation.left, variable)) return isolate(equation.right, equation.left);
  return null;
}
