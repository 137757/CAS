import { exact, integer, numeric } from '../core/numbers.mjs';
import { combine, operation, zero } from '../core/values.mjs';

const one = exact(1n), half = exact(1n, 2n), negativeHalf = exact(-1n, 2n);
const sincos = node => node.type === 'function' && ['sin', 'cos'].includes(node.name) && node.args.length === 1;
const term = (name, angle) => zero(angle) ? name === 'cos' ? one : angle : { type: 'function', name, args: [angle] };

export function trigTransform(name, value) {
  const sizes = new WeakMap();
  function size(node) {
    if (sizes.has(node)) return sizes.get(node);
    const children = node.type === 'operation' ? [node.left, node.right].filter(Boolean) : node.args ?? [];
    const result = 1 + children.reduce((total, child) => total + size(child), 0);
    sizes.set(node, result);
    return result;
  }
  function bounded(op, left, right) {
    if (size(left) + size(right) > 640) throw new RangeError('Trigonometric transformation exceeds the result limit.');
    return combine(op, left, right);
  }
  const multiply = (a, b) => bounded('*', a, b);
  const add = (a, b) => bounded('+', a, b);
  const subtract = (a, b) => bounded('-', a, b);
  let budget = 800;
  const step = () => { if (--budget < 0) throw new RangeError('Trigonometric transformation exceeds the operation limit.'); };

  function pair(angle) {
    step();
    if (angle.type === 'operation' && ['+', '-'].includes(angle.op)) {
      const [sa, ca] = pair(angle.left), [sb, cb] = pair(angle.right);
      return [bounded(angle.op, multiply(sa, cb), multiply(ca, sb)),
        bounded(angle.op === '+' ? '-' : '+', multiply(ca, cb), multiply(sa, sb))];
    }
    if (angle.type === 'operation' && angle.op === '*' && angle.left.type === 'exact' && angle.left.d === '1') {
      const count = integer(angle.left);
      if (count >= -8n && count <= 8n && count !== 0n) {
        const [s, c] = pair(angle.right);
        let [ss, cc] = [s, c];
        for (let i = 1n; i < (count < 0n ? -count : count); i++) {
          [ss, cc] = [add(multiply(ss, c), multiply(cc, s)), subtract(multiply(cc, c), multiply(ss, s))];
        }
        return [count < 0n ? multiply(exact(-1n), ss) : ss, cc];
      }
    }
    return [term('sin', angle), term('cos', angle)];
  }

  function product(first, second) {
    const [a, b] = [first.coefficient, second.coefficient], coefficient = multiply(a, b);
    const x = first.angle, y = second.angle;
    if (!first.func || !second.func) {
      const harmonic = first.func ? first : second;
      return [{ ...harmonic, coefficient }];
    }
    const result = (func, angle, scale) => ({ func, angle, coefficient: multiply(coefficient, scale) });
    if (first.func === second.func) {
      return [result('cos', subtract(x, y), half), result('cos', add(x, y), first.func === 'sin' ? negativeHalf : half)];
    }
    const sinFirst = first.func === 'sin';
    return [result('sin', add(x, y), half), result('sin', sinFirst ? subtract(x, y) : subtract(y, x), half)];
  }

  function merge(terms) {
    const combined = new Map();
    for (const item of terms) {
      step();
      if (item.func === 'sin' && zero(item.angle)) continue;
      const normalized = item.func && zero(item.angle) ? { coefficient: item.coefficient } : item;
      const key = normalized.func ? normalized.func + JSON.stringify(normalized.angle) : '';
      const previous = combined.get(key);
      combined.set(key, previous ? { ...normalized, coefficient: add(previous.coefficient, normalized.coefficient) } : normalized);
    }
    return [...combined.values()].filter(item => !zero(item.coefficient));
  }

  function polynomials(node) {
    step();
    if (sincos(node)) return [{ func: node.name, angle: node.args[0], coefficient: one }];
    if (node.type !== 'operation' || !['+', '-', '*', '/', '^'].includes(node.op)) return [{ coefficient: node }];
    if (node.op === '^') {
      if (node.right.type !== 'exact' || node.right.d !== '1') return [{ coefficient: node }];
      const n = integer(node.right);
      if (n < 1n || n > 8n || !sincos(node.left)) return [{ coefficient: node }];
      const factors = polynomials(node.left);
      let terms = factors;
      for (let i = 1n; i < n; i++) terms = merge(terms.flatMap(a => factors.flatMap(b => product(a, b))));
      return terms;
    }
    if (node.op === '/' && !numeric(node.right)) return [{ coefficient: node }];
    const left = polynomials(node.left);
    if (node.op === '/') return left.map(item => ({ ...item, coefficient: combine('/', item.coefficient, node.right) }));
    const right = polynomials(node.right);
    if (node.op === '*') return merge(left.flatMap(a => right.flatMap(b => { step(); return product(a, b); })));
    if (node.op === '+') return merge([...left, ...right]);
    return merge([...left, ...right.map(item => ({ ...item, coefficient: multiply(exact(-1n), item.coefficient) }))]);
  }

  function expand(node) {
    step();
    if (sincos(node)) return pair(node.args[0])[node.name === 'sin' ? 0 : 1];
    if (node.type === 'operation' && node.left) return operation(node.op, expand(node.left), expand(node.right));
    if (node.type === 'function') return { ...node, args: node.args.map(expand) };
    return node;
  }
  return name === 'texpand' ? expand(value) : polynomials(value).reduce((sum, item) =>
    add(sum, item.func ? multiply(item.coefficient, term(item.func, item.angle)) : item.coefficient), exact(0n));
}
