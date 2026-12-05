import { approximate, exact, integer, numeric, real } from '../core/numbers.mjs';
import { angleScale } from './numeric-functions.mjs';
import { combine, constant, list, one, operation, squareRoot, symbol, truth, undefValue, zero } from '../core/values.mjs';
import { matrix } from '../core/collections.mjs';
import { numericalSolve } from '../algebra/numerical-solver.mjs';

const zeroVal = exact(0n), oneVal = exact(1n), twoVal = exact(2n), minusOne = exact(-1n);
const neg = v => combine('*', minusOne, v);

export function containsSymbol(value, varName) {
  if (!value) return false;
  if (value.type === 'symbol') return value.name === varName;
  if (value.type === 'operation') return containsSymbol(value.left, varName) || containsSymbol(value.right, varName);
  if (value.type === 'function') return value.args.some(arg => containsSymbol(arg, varName));
  if (value.type === 'list') return value.items.some(item => containsSymbol(item, varName));
  if (value.type === 'matrix') return value.rows.some(row => row.some(cell => containsSymbol(cell, varName)));
  return false;
}

export function substituteValue(expr, varName, replacement) {
  if (!expr) return expr;
  if (expr.type === 'symbol') return expr.name === varName ? replacement : expr;
  if (expr.type === 'operation') {
    const left = expr.left === undefined ? undefined : substituteValue(expr.left, varName, replacement);
    const right = substituteValue(expr.right, varName, replacement);
    if (expr.op === 'not') return operation('not', undefined, right);
    return combine(expr.op, left, right);
  }
  if (expr.type === 'function') {
    return { ...expr, args: expr.args.map(a => substituteValue(a, varName, replacement)) };
  }
  if (expr.type === 'list') return list(expr.items.map(i => substituteValue(i, varName, replacement)));
  if (expr.type === 'matrix') return matrix(expr.rows.map(r => r.map(c => substituteValue(c, varName, replacement))));
  return expr;
}

export function simplifySymbolic(val) {
  if (!val || val.type !== 'operation') return val;
  const left = val.left === undefined ? undefined : simplifySymbolic(val.left);
  const right = simplifySymbolic(val.right);
  const { op } = val;
  if (op === '+' || op === '-' || op === '*' || op === '/' || op === '^') {
    if (op === '+' && left && right) {
      if (JSON.stringify(left) === JSON.stringify(right)) return combine('*', twoVal, left);
      if (right.type === 'operation' && right.op === '*' && numeric(right.left) && JSON.stringify(left) === JSON.stringify(right.right)) {
        return combine('*', combine('+', oneVal, right.left), left);
      }
      if (left.type === 'operation' && left.op === '*' && numeric(left.left) && JSON.stringify(left.right) === JSON.stringify(right)) {
        return combine('*', combine('+', left.left, oneVal), right);
      }
      if (left.type === 'operation' && left.op === '*' && right.type === 'operation' && right.op === '*' &&
          numeric(left.left) && numeric(right.left) && JSON.stringify(left.right) === JSON.stringify(right.right)) {
        return combine('*', combine('+', left.left, right.left), left.right);
      }
    }
    if (op === '-' && left && right) {
      if (JSON.stringify(left) === JSON.stringify(right)) return zeroVal;
    }
    if (op === '*' && left && right) {
      if (left.type === 'operation' && left.op === '/' && one(left.left)) return combine('/', right, left.right);
      if (right.type === 'operation' && right.op === '/' && one(right.left)) return combine('/', left, right.right);
      if (JSON.stringify(left) === JSON.stringify(right)) return combine('^', left, twoVal);
    }
    if (op === '/' && left && right) {
      if (JSON.stringify(left) === JSON.stringify(right)) return oneVal;
      if (left.type === 'operation' && left.op === '*' && numeric(left.left) && numeric(right)) {
        return combine('*', combine('/', left.left, right), left.right);
      }
    }
    if (op === '^' && left && right) {
      if (left.type === 'operation' && left.op === '^' && numeric(left.right) && numeric(right)) {
        return combine('^', left.left, combine('*', left.right, right));
      }
    }
    return combine(op, left, right);
  }
  return operation(op, left, right);
}

export function diffExpr(expr, varName, order = 1, settings = {}) {
  if (expr.type === 'list') return list(expr.items.map(item => diffExpr(item, varName, order, settings)));
  if (expr.type === 'matrix') return matrix(expr.rows.map(row => row.map(cell => diffExpr(cell, varName, order, settings))));

  const radScale = angleScale(settings.angle);
  const scaleFactor = settings.angle === 'degree' ? combine('/', constant('pi'), exact(180n))
    : settings.angle === 'gradian' ? combine('/', constant('pi'), exact(200n)) : oneVal;
  const invScaleFactor = settings.angle === 'degree' ? combine('/', exact(180n), constant('pi'))
    : settings.angle === 'gradian' ? combine('/', exact(200n), constant('pi')) : oneVal;

  function d1(node) {
    if (!containsSymbol(node, varName)) return zeroVal;
    if (node.type === 'symbol') return node.name === varName ? oneVal : zeroVal;
    if (node.type === 'operation') {
      const { op, left, right } = node;
      if (op === '+' || op === '-') return simplifySymbolic(combine(op, d1(left), d1(right)));
      if (op === '*') {
        return simplifySymbolic(combine('+', combine('*', d1(left), right), combine('*', left, d1(right))));
      }
      if (op === '/') {
        if (numeric(right) && !zero(right)) return simplifySymbolic(combine('/', d1(left), right));
        const num = combine('-', combine('*', d1(left), right), combine('*', left, d1(right)));
        return simplifySymbolic(combine('/', num, combine('^', right, twoVal)));
      }
      if (op === '^') {
        const hasBase = containsSymbol(left, varName);
        const hasExp = containsSymbol(right, varName);
        if (!hasExp) {
          const factor = combine('*', right, combine('^', left, combine('-', right, oneVal)));
          return simplifySymbolic(combine('*', factor, d1(left)));
        }
        if (!hasBase) {
          const lnBase = (left.type === 'constant' && left.name === 'e') ? oneVal : { type: 'function', name: 'ln', args: [left] };
          return simplifySymbolic(combine('*', combine('*', node, lnBase), d1(right)));
        }
        const term1 = combine('*', d1(right), { type: 'function', name: 'ln', args: [left] });
        const term2 = combine('/', combine('*', right, d1(left)), left);
        return simplifySymbolic(combine('*', node, combine('+', term1, term2)));
      }
      if (['=', '<', '>', '≤', '≥', '≠'].includes(op)) {
        return operation(op, d1(left), d1(right));
      }
      return { type: 'function', name: 'd', args: [node, symbol(varName)] };
    }
    if (node.type === 'function' && node.args.length >= 1) {
      const u = node.args[0];
      const du = d1(u);
      if (zero(du)) return zeroVal;
      const fn = node.name;
      const fnNode = (name, arg = u) => ({ type: 'function', name, args: [arg], ...(node.radians ? { radians: true } : {}) });
      let outer;
      switch (fn) {
        case 'sqrt': outer = combine('/', oneVal, combine('*', twoVal, node)); break;
        case 'ln':
          if (u.type === 'function' && u.name === 'abs' && u.args.length === 1) {
            return simplifySymbolic(combine('/', d1(u.args[0]), u.args[0]));
          }
          outer = combine('/', oneVal, u);
          break;
        case 'log': {
          const base = node.args[1] ?? exact(10n);
          outer = combine('/', oneVal, combine('*', u, fnNode('ln', base)));
          break;
        }
        case 'abs': outer = fnNode('sign'); break;
        case 'sign': return zeroVal;
        case 'sin': outer = combine('*', node.radians ? oneVal : scaleFactor, fnNode('cos')); break;
        case 'cos': outer = combine('*', node.radians ? minusOne : neg(scaleFactor), fnNode('sin')); break;
        case 'tan': outer = combine('*', scaleFactor, combine('/', oneVal, combine('^', fnNode('cos'), twoVal))); break;
        case 'csc': outer = combine('*', neg(scaleFactor), combine('*', fnNode('csc'), fnNode('cot'))); break;
        case 'sec': outer = combine('*', scaleFactor, combine('*', fnNode('sec'), fnNode('tan'))); break;
        case 'cot': outer = combine('*', neg(scaleFactor), combine('/', oneVal, combine('^', fnNode('sin'), twoVal))); break;
        case 'arcsin': outer = combine('*', invScaleFactor, combine('/', oneVal, squareRoot(combine('-', oneVal, combine('^', u, twoVal))))); break;
        case 'arccos': outer = combine('*', neg(invScaleFactor), combine('/', oneVal, squareRoot(combine('-', oneVal, combine('^', u, twoVal))))); break;
        case 'arctan': outer = combine('*', invScaleFactor, combine('/', oneVal, combine('+', oneVal, combine('^', u, twoVal)))); break;
        case 'arccsc': outer = combine('*', neg(invScaleFactor), combine('/', oneVal, combine('*', fnNode('abs'), squareRoot(combine('-', combine('^', u, twoVal), oneVal))))); break;
        case 'arcsec': outer = combine('*', invScaleFactor, combine('/', oneVal, combine('*', fnNode('abs'), squareRoot(combine('-', combine('^', u, twoVal), oneVal))))); break;
        case 'arccot': outer = combine('*', neg(invScaleFactor), combine('/', oneVal, combine('+', oneVal, combine('^', u, twoVal)))); break;
        case 'sinh': outer = fnNode('cosh'); break;
        case 'cosh': outer = fnNode('sinh'); break;
        case 'tanh': outer = combine('/', oneVal, combine('^', fnNode('cosh'), twoVal)); break;
        case 'csch': outer = neg(combine('*', fnNode('csch'), fnNode('coth'))); break;
        case 'sech': outer = neg(combine('*', fnNode('sech'), fnNode('tanh'))); break;
        case 'coth': outer = neg(combine('/', oneVal, combine('^', fnNode('sinh'), twoVal))); break;
        case 'arcsinh': outer = combine('/', oneVal, squareRoot(combine('+', combine('^', u, twoVal), oneVal))); break;
        case 'arccosh': outer = combine('/', oneVal, squareRoot(combine('-', combine('^', u, twoVal), oneVal))); break;
        case 'arctanh': outer = combine('/', oneVal, combine('-', oneVal, combine('^', u, twoVal))); break;
        case 'arccsch': outer = neg(combine('/', oneVal, combine('*', fnNode('abs'), squareRoot(combine('+', oneVal, combine('^', u, twoVal)))))); break;
        case 'arcsech': outer = neg(combine('/', oneVal, combine('*', u, squareRoot(combine('-', oneVal, combine('^', u, twoVal)))))); break;
        case 'arccoth': outer = combine('/', oneVal, combine('-', oneVal, combine('^', u, twoVal))); break;
        default: return { type: 'function', name: 'd', args: [node, symbol(varName)] };
      }
      return simplifySymbolic(combine('*', outer, du));
    }
    return { type: 'function', name: 'd', args: [node, symbol(varName)] };
  }

  let current = expr;
  for (let step = 0; step < order; step++) {
    current = d1(current);
  }
  return current;
}

function matchLinear(node, varName) {
  // Returns { a, b } for a*x + b where a, b don't depend on varName, or null.
  if (!containsSymbol(node, varName)) return { a: zeroVal, b: node };
  if (node.type === 'symbol' && node.name === varName) return { a: oneVal, b: zeroVal };
  if (node.type === 'operation') {
    const l = matchLinear(node.left, varName);
    const r = matchLinear(node.right, varName);
    if (node.op === '+' && l && r) return { a: combine('+', l.a, r.a), b: combine('+', l.b, r.b) };
    if (node.op === '-' && l && r) return { a: combine('-', l.a, r.a), b: combine('-', l.b, r.b) };
    if (node.op === '*') {
      if (!containsSymbol(node.left, varName) && r) return { a: combine('*', node.left, r.a), b: combine('*', node.left, r.b) };
      if (!containsSymbol(node.right, varName) && l) return { a: combine('*', node.right, l.a), b: combine('*', node.right, l.b) };
    }
    if (node.op === '/' && !containsSymbol(node.right, varName) && l) {
      return { a: combine('/', l.a, node.right), b: combine('/', l.b, node.right) };
    }
  }
  return null;
}

export function antiderivative(expr, varName, settings = {}) {
  const x = symbol(varName);
  const absX = u => ({ type: 'function', name: 'abs', args: [u] });
  const lnAbs = u => ({ type: 'function', name: 'ln', args: [absX(u)] });
  const radScale = angleScale(settings.angle);

  function anti(node) {
    if (!containsSymbol(node, varName)) return combine('*', node, x);
    if (node.type === 'symbol' && node.name === varName) {
      return combine('/', combine('^', x, twoVal), twoVal);
    }
    if (node.type === 'operation') {
      const { op, left, right } = node;
      if (op === '+' || op === '-') {
        const al = anti(left), ar = anti(right);
        return al && ar ? simplifySymbolic(combine(op, al, ar)) : null;
      }
      if (op === '*') {
        if (!containsSymbol(left, varName)) {
          const ar = anti(right);
          return ar ? simplifySymbolic(combine('*', left, ar)) : null;
        }
        if (!containsSymbol(right, varName)) {
          const al = anti(left);
          return al ? simplifySymbolic(combine('*', right, al)) : null;
        }
        // Check x^k * x^m -> x^(k+m)
        const extractPow = n => {
          if (n.type === 'symbol' && n.name === varName) return oneVal;
          if (n.type === 'operation' && n.op === '^' && n.left.type === 'symbol' && n.left.name === varName && !containsSymbol(n.right, varName)) return n.right;
          return null;
        };
        const p1 = extractPow(left), p2 = extractPow(right);
        if (p1 && p2) return anti(combine('^', x, combine('+', p1, p2)));
        // Simple x * e^(ax), x * sin(ax), x * cos(ax)
        if (left.type === 'symbol' && left.name === varName) {
          if (right.type === 'operation' && right.op === '^' && right.left.type === 'constant' && right.left.name === 'e') {
            const lin = matchLinear(right.right, varName);
            if (lin && !zero(lin.a)) {
              const factor = combine('/', combine('-', combine('*', lin.a, x), oneVal), combine('^', lin.a, twoVal));
              return simplifySymbolic(combine('*', factor, right));
            }
          }
          if (right.type === 'function' && right.args.length === 1 && settings.angle === 'radian') {
            const lin = matchLinear(right.args[0], varName);
            if (lin && !zero(lin.a)) {
              const u = right.args[0];
              if (right.name === 'sin') {
                const s = { type: 'function', name: 'sin', args: [u] };
                const c = { type: 'function', name: 'cos', args: [u] };
                return simplifySymbolic(combine('/', combine('-', s, combine('*', combine('*', lin.a, x), c)), combine('^', lin.a, twoVal)));
              }
              if (right.name === 'cos') {
                const s = { type: 'function', name: 'sin', args: [u] };
                const c = { type: 'function', name: 'cos', args: [u] };
                return simplifySymbolic(combine('/', combine('+', c, combine('*', combine('*', lin.a, x), s)), combine('^', lin.a, twoVal)));
              }
            }
          }
        }
        // General polynomial product fallback: distribute
        if (left.type === 'operation' && (left.op === '+' || left.op === '-')) {
          return anti(combine(left.op, combine('*', left.left, right), combine('*', left.right, right)));
        }
        if (right.type === 'operation' && (right.op === '+' || right.op === '-')) {
          return anti(combine(right.op, combine('*', left, right.left), combine('*', left, right.right)));
        }
        // Simple substitution f(g(x)) * g'(x)
        const checkSub = (partA, partB) => {
          if (partA.type === 'function' && partA.args.length === 1) {
            const g = partA.args[0];
            const dg = diffExpr(g, varName, 1, settings);
            if (!zero(dg)) {
              const ratio = simplifySymbolic(combine('/', partB, dg));
              if (!containsSymbol(ratio, varName)) {
                const outer = anti({ type: 'function', name: partA.name, args: [x] });
                if (outer) return simplifySymbolic(combine('*', ratio, substituteValue(outer, varName, g)));
              }
            }
          }
          return null;
        };
        return checkSub(left, right) ?? checkSub(right, left);
      }
      if (op === '/') {
        if (!containsSymbol(right, varName)) {
          const al = anti(left);
          return al ? simplifySymbolic(combine('/', al, right)) : null;
        }
        if (!containsSymbol(left, varName)) {
          // c / (a*x + b)
          const lin = matchLinear(right, varName);
          if (lin && !zero(lin.a)) {
            return simplifySymbolic(combine('*', combine('/', left, lin.a), lnAbs(right)));
          }
          // c / (x^2 + k)
          if (right.type === 'operation' && right.op === '+' &&
              right.left.type === 'operation' && right.left.op === '^' && right.left.left.type === 'symbol' &&
              right.left.left.name === varName && numeric(right.left.right) && real(right.left.right) === 2 &&
              !containsSymbol(right.right, varName) && numeric(right.right) && real(right.right) > 0) {
            const a = squareRoot(right.right);
            return simplifySymbolic(combine('*', combine('/', left, a), { type: 'function', name: 'arctan', args: [combine('/', x, a)] }));
          }
          // c / (a*x+b)^n
          if (right.type === 'operation' && right.op === '^' && !containsSymbol(right.right, varName)) {
            return anti(combine('*', left, combine('^', right.left, neg(right.right))));
          }
          // c / sqrt(a^2 - x^2)
          if (right.type === 'function' && right.name === 'sqrt' && right.args[0].type === 'operation' && right.args[0].op === '-' &&
              !containsSymbol(right.args[0].left, varName) && numeric(right.args[0].left) && real(right.args[0].left) > 0 &&
              right.args[0].right.type === 'operation' && right.args[0].right.op === '^' &&
              right.args[0].right.left.type === 'symbol' && right.args[0].right.left.name === varName &&
              numeric(right.args[0].right.right) && real(right.args[0].right.right) === 2) {
            const a = squareRoot(right.args[0].left);
            return simplifySymbolic(combine('*', left, { type: 'function', name: 'arcsin', args: [combine('/', x, a)] }));
          }
        }
        // u'/u -> ln|u|
        const du = diffExpr(right, varName, 1, settings);
        if (!zero(du)) {
          const ratio = simplifySymbolic(combine('/', left, du));
          if (!containsSymbol(ratio, varName)) return simplifySymbolic(combine('*', ratio, lnAbs(right)));
        }
      }
      if (op === '^') {
        if (!containsSymbol(right, varName)) {
          const lin = matchLinear(left, varName);
          if (lin && !zero(lin.a)) {
            if (numeric(right) && real(right) === -1) {
              return simplifySymbolic(combine('/', lnAbs(left), lin.a));
            }
            const nextPow = combine('+', right, oneVal);
            return simplifySymbolic(combine('/', combine('^', left, nextPow), combine('*', lin.a, nextPow)));
          }
          if (numeric(right) && right.type === 'exact' && BigInt(right.d) === 1n && BigInt(right.n) >= 2n && BigInt(right.n) <= 6n) {
            // Small power of sum: expand left^2 etc.
            if (left.type === 'operation' && (left.op === '+' || left.op === '-')) {
              let expanded = oneVal;
              for (let k = 0n; k < BigInt(right.n); k++) expanded = combine('*', expanded, left);
              return anti(expanded);
            }
          }
        }
        if (!containsSymbol(left, varName)) {
          const lin = matchLinear(right, varName);
          if (lin && !zero(lin.a)) {
            const lnB = (left.type === 'constant' && left.name === 'e') ? oneVal : { type: 'function', name: 'ln', args: [left] };
            return simplifySymbolic(combine('/', node, combine('*', lin.a, lnB)));
          }
        }
      }
    }
    if (node.type === 'function' && node.args.length === 1) {
      const arg = node.args[0];
      const lin = matchLinear(arg, varName);
      if (!lin || zero(lin.a)) return null;
      const invA = combine('/', oneVal, lin.a);
      const scaleInv = settings.angle === 'degree' || settings.angle === 'gradian'
        ? combine('/', invA, approximate(radScale)) : invA;
      switch (node.name) {
        case 'sin': return simplifySymbolic(combine('*', neg(scaleInv), { type: 'function', name: 'cos', args: [arg] }));
        case 'cos': return simplifySymbolic(combine('*', scaleInv, { type: 'function', name: 'sin', args: [arg] }));
        case 'tan': return simplifySymbolic(combine('*', neg(scaleInv), lnAbs({ type: 'function', name: 'cos', args: [arg] })));
        case 'cot': return simplifySymbolic(combine('*', scaleInv, lnAbs({ type: 'function', name: 'sin', args: [arg] })));
        case 'sinh': return simplifySymbolic(combine('*', invA, { type: 'function', name: 'cosh', args: [arg] }));
        case 'cosh': return simplifySymbolic(combine('*', invA, { type: 'function', name: 'sinh', args: [arg] }));
        case 'sqrt': {
          const p = combine('^', arg, exact(3n, 2n));
          return simplifySymbolic(combine('*', combine('*', exact(2n, 3n), invA), p));
        }
        case 'ln': {
          return simplifySymbolic(combine('*', invA, combine('-', combine('*', arg, node), arg)));
        }
      }
    }
    return null;
  }

  return anti(expr);
}

// Adaptive Gauss-Kronrod G7-K15 quadrature
const GK_X = [
  0,
  0.2077849550078985, 0.4058451513773972, 0.5860872354676911,
  0.7415311855993944, 0.8648644233597691, 0.9491079123427585, 0.9914553711208126,
];
const GK_W15 = [
  0.2094821410847278,
  0.2044329400752989, 0.1903505780647854, 0.1690047266392679,
  0.1406532597155259, 0.1047900103222502, 0.06309209262997855, 0.02293532201052922,
];
const GK_W7 = [
  0.4179591836734694,
  0, 0.3818300505051189, 0, 0.2797053914892767, 0, 0.1294849661688697, 0,
];

function gk15(fn, a, b) {
  const mid = a / 2 + b / 2, half = b / 2 - a / 2;
  const f0 = fn(mid);
  if (!Number.isFinite(f0)) return null;
  // Accumulate weighted means so a finite integrand near MAX_VALUE cannot
  // overflow just because we add two samples before applying their weights.
  let res7 = GK_W7[0] * (f0 / 2);
  let res15 = GK_W15[0] * (f0 / 2);
  for (let i = 1; i < GK_X.length; i++) {
    const dx = half * GK_X[i];
    const f1 = fn(mid - dx), f2 = fn(mid + dx);
    if (!Number.isFinite(f1) || !Number.isFinite(f2)) return null;
    const mean = f1 / 2 + f2 / 2;
    res15 += GK_W15[i] * mean;
    if (GK_W7[i] !== 0) res7 += GK_W7[i] * mean;
  }
  const result = res15 * half * 2;
  const err = Math.abs((res15 - res7) * half * 2);
  return { result, err };
}

export function numericalSlope(fn, point) {
  const h = Math.pow(Number.EPSILON, 1 / 3) * Math.max(1, Math.abs(point));
  const [a, b, c, d, e] = [-2, -1, 0, 1, 2].map(step => fn(point + step * h));
  const left = (4 * (c - b) - (c - a)) / (2 * h);
  const right = (4 * (d - c) - (e - c)) / (2 * h);
  if (![left, right].every(Number.isFinite) || Math.abs(left - right) > 1e-5 * Math.max(1, Math.abs(left), Math.abs(right))) {
    throw new RangeError('No finite derivative at this point.');
  }
  const centered = (8 * (d - b) - (e - a)) / (12 * h);
  return Number.isFinite(centered) ? centered : left / 2 + right / 2;
}

export function numericalIntegrate(fn, lower, upper, tol = 1e-8, maxDepth = 16, smoothEndpoints = true) {
  if (Number.isNaN(lower) || Number.isNaN(upper) || !Number.isFinite(tol) || tol <= 0) {
    throw new RangeError('Use valid integral bounds and a positive tolerance.');
  }
  if (lower === upper) return { value: 0, warning: false };
  if (lower > upper) {
    const rev = numericalIntegrate(fn, upper, lower, tol, maxDepth, smoothEndpoints);
    return { value: -rev.value, warning: rev.warning };
  }
  // Transform improper integrals onto [-1, 1] or [0, 1]
  let integrand = fn, a = lower, b = upper;
  if (!Number.isFinite(lower) && !Number.isFinite(upper)) {
    a = -1 + 1e-12; b = 1 - 1e-12;
    integrand = t => {
      const denom = 1 - t * t;
      return fn(t / denom) * (1 + t * t) / (denom * denom);
    };
  } else if (!Number.isFinite(upper)) {
    a = 0; b = 1 - 1e-12;
    integrand = t => {
      const denom = 1 - t;
      return fn(lower + t / denom) / (denom * denom);
    };
  } else if (!Number.isFinite(lower)) {
    a = 0; b = 1 - 1e-12;
    integrand = t => {
      const denom = 1 - t;
      return fn(upper - t / denom) / (denom * denom);
    };
  }
  const stack = [[a, b, 0]];
  let total = 0, totalErr = 0, warning = false, steps = 0;
  while (stack.length) {
    const [lo, hi, depth] = stack.pop();
    if (++steps > 512) { warning = true; break; }
    const quad = gk15(integrand, lo, hi);
    if (!quad) {
      if (depth < 14) {
        const mid = 0.5 * (lo + hi);
        stack.push([lo, mid, depth + 1], [mid, hi, depth + 1]);
      } else {
        throw new RangeError('Integrand is undefined or singular on the interval.');
      }
      continue;
    }
    const target = Math.max(tol * Math.abs(quad.result), 1e-12);
    if (quad.err <= target || depth >= maxDepth || Math.abs(hi - lo) <= 1e-13 * Math.max(1, Math.abs(lo))) {
      total += quad.result;
      totalErr += quad.err;
      if (quad.err > target) warning = true;
    } else {
      const mid = 0.5 * (lo + hi);
      stack.push([lo, mid, depth + 1], [mid, hi, depth + 1]);
    }
  }
  if (!Number.isFinite(total)) throw new RangeError('Integral diverges or exceeds numeric range.');
  warning ||= totalErr > 1e-4 * Math.max(1, Math.abs(total));
  const width = upper - lower;
  if (warning && smoothEndpoints && Number.isFinite(width)) {
    // A zero Jacobian at both endpoints smooths integrable root cusps.
    const retry = numericalIntegrate(t => {
      const offset = t <= 0.5 ? t : 1 - t;
      const displacement = width * offset * offset * (3 - 2 * offset);
      const x = t <= 0.5 ? lower + displacement : upper - displacement;
      return fn(x) * (6 * width * t * (1 - t));
    }, 0, 1, tol, maxDepth, false);
    if (!retry.warning) return retry;
  }
  return { value: total, warning };
}

export function limitExpr(expr, varName, point, dir = 0, evalFn, settings = {}) {
  const atInf = point.type === 'constant' && point.name === 'infinity';
  const atNegInf = point.type === 'operation' && point.op === '*' && numeric(point.left) && real(point.left) < 0 && point.right.type === 'constant' && point.right.name === 'infinity';
  if (!containsSymbol(expr, varName)) return expr;

  const evalAt = val => {
    try {
      return evalFn(substituteValue(expr, varName, val));
    } catch {
      return null;
    }
  };

  if (atInf || atNegInf) {
    const sign = atNegInf ? -1 : 1;
    // Try evaluating at large magnitude probes numerically and checking rational degrees
    if (expr.type === 'operation' && expr.op === '/') {
      const numProbe = [1e3, 1e4].map(m => {
        try { return real(evalFn(substituteValue(expr.left, varName, approximate(sign * m)))); } catch { return NaN; }
      });
      const denProbe = [1e3, 1e4].map(m => {
        try { return real(evalFn(substituteValue(expr.right, varName, approximate(sign * m)))); } catch { return NaN; }
      });
      if (numProbe.every(Number.isFinite) && denProbe.every(Number.isFinite) && denProbe[1] !== 0) {
        const r1 = numProbe[0] / denProbe[0], r2 = numProbe[1] / denProbe[1];
        if (Math.abs(r2) < 1e-9 && Math.abs(r2) < Math.abs(r1) * 0.2) return zeroVal;
        if (Math.abs(r2) > 1e6 && Math.abs(r2) > Math.abs(r1) * 5) {
          return r2 > 0 ? constant('infinity') : operation('*', minusOne, constant('infinity'));
        }
      }
    }
    // Check L'Hopital on quotient or direct probe at large x
    const samples = [1e4, 1e5, 1e6].map(m => {
      try {
        const v = evalFn(substituteValue(expr, varName, approximate(sign * m)));
        return numeric(v) ? real(v) : NaN;
      } catch { return NaN; }
    });
    if (samples.every(Number.isFinite)) {
      const [s1, s2, s3] = samples;
      if (Math.abs(s3 - s2) <= 1e-8 * Math.max(1, Math.abs(s3)) && Math.abs(s3 - s2) < Math.abs(s2 - s1) * 0.5 + 1e-13) {
        if (Math.abs(s3) < 1e-10) return zeroVal;
        if (Math.abs(s3 - Math.E) < 1e-5 && expr.type === 'operation' && expr.op === '^') return constant('e');
        if (Math.abs(s3 - Math.round(s3)) < 1e-9) return exact(BigInt(Math.round(s3)));
        return approximate(s3);
      }
      if (Math.abs(s3) > Math.abs(s2) * 2 && Math.abs(s2) > Math.abs(s1) * 2 && Math.abs(s3) > 100) {
        return s3 > 0 ? constant('infinity') : operation('*', minusOne, constant('infinity'));
      }
    }
    return { type: 'function', name: 'limit', args: [expr, symbol(varName), point] };
  }

  // Finite point
  const direct = evalAt(point);
  if (direct && direct.type !== 'undef') return direct;

  if (dir && settings.complex !== 'rectangular') {
    const valueAtPoint = term => {
      try { return evalFn(substituteValue(term, varName, point)); }
      catch { return null; }
    };
    const logDivergence = term => {
      if (term.type === 'operation' && ['+', '-'].includes(term.op)) {
        const left = valueAtPoint(term.left), right = valueAtPoint(term.right);
        if (numeric(left)) return (term.op === '-' ? -1 : 1) * logDivergence(term.right);
        if (numeric(right)) return logDivergence(term.left);
      }
      if (term.type !== 'function' || !['ln', 'log'].includes(term.name)) return 0;
      const [argument, base] = term.args;
      const argumentAt = valueAtPoint(argument);
      if (!numeric(argumentAt) || !zero(argumentAt)) return 0;
      const slope = valueAtPoint(diffExpr(argument, varName, 1, settings));
      if (!numeric(slope) || real(slope) * dir <= 0) return 0;
      if (!base) return -1;
      const baseAt = valueAtPoint(base);
      if (!numeric(baseAt) || real(baseAt) <= 0 || real(baseAt) === 1) return 0;
      return real(baseAt) > 1 ? -1 : 1;
    };
    const sign = logDivergence(expr);
    if (sign) return sign > 0 ? constant('infinity') : operation('*', minusOne, constant('infinity'));
  }

  // Indeterminate 0/0: try L'Hopital on rational / differentiable quotients
  let cur = expr;
  for (let step = 0; step < 5; step++) {
    if (cur.type === 'operation' && cur.op === '/') {
      const lAt = (() => { try { return evalFn(substituteValue(cur.left, varName, point)); } catch { return null; } })();
      const rAt = (() => { try { return evalFn(substituteValue(cur.right, varName, point)); } catch { return null; } })();
      if (lAt && rAt && zero(rAt)) {
        if (!zero(lAt) && numeric(lAt)) {
          // Nonzero / 0 -> check directional signs
          if (dir === 0) return undefValue();
          const p = real(point);
          const eps = 1e-6 * Math.max(1, Math.abs(p));
          const probe = evalAt(approximate(p + (dir > 0 ? eps : -eps)));
          if (probe && numeric(probe)) {
            return real(probe) > 0 ? constant('infinity') : operation('*', minusOne, constant('infinity'));
          }
          return undefValue();
        }
        const dl = diffExpr(cur.left, varName, 1, settings);
        const dr = diffExpr(cur.right, varName, 1, settings);
        if (zero(dr)) break;
        cur = combine('/', dl, dr);
        const next = (() => { try { return evalFn(substituteValue(cur, varName, point)); } catch { return null; } })();
        if (next && next.type !== 'undef') return next;
        continue;
      }
    }
    break;
  }

  // Numerical directional probe fallback
  if (numeric(point)) {
    const p = real(point);
    const sideLimit = s => {
      const hs = [1e-4, 1e-6, 1e-8];
      const vals = hs.map(h => {
        const v = evalAt(approximate(p + s * h * Math.max(1, Math.abs(p))));
        return v && numeric(v) ? real(v) : NaN;
      });
      if (!vals.every(Number.isFinite)) return null;
      if (Math.abs(vals[2] - vals[1]) <= 1e-5 * Math.max(1, Math.abs(vals[2]))) {
        if (Math.abs(vals[2]) < 1e-9) return zeroVal;
        if (Math.abs(vals[2] - Math.round(vals[2])) < 1e-6) return exact(BigInt(Math.round(vals[2])));
        return approximate(vals[2]);
      }
      if (Math.abs(vals[2]) > Math.abs(vals[1]) * 5 && Math.abs(vals[2]) > 1e5) {
        return vals[2] > 0 ? constant('infinity') : operation('*', minusOne, constant('infinity'));
      }
      return null;
    };
    if (dir < 0) return sideLimit(-1) ?? undefValue();
    if (dir > 0) return sideLimit(1) ?? undefValue();
    const L = sideLimit(-1), R = sideLimit(1);
    if (L && R && JSON.stringify(L) === JSON.stringify(R)) return L;
    if (L && R && numeric(L) && numeric(R) && Math.abs(real(L) - real(R)) < 1e-6) return L;
    if (L || R) return undefValue();
  }
  return { type: 'function', name: 'limit', args: [expr, symbol(varName), point] };
}

export function taylorExpr(expr, varName, order, point = zeroVal, evalFn, settings = {}) {
  const n = Number(integer(order));
  if (n < 0 || n > 32) throw new RangeError('Taylor order must be between 0 and 32.');
  if (expr.type === 'list') return list(expr.items.map(i => taylorExpr(i, varName, order, point, evalFn, settings)));
  if (expr.type === 'matrix') return matrix(expr.rows.map(r => r.map(c => taylorExpr(c, varName, order, point, evalFn, settings))));

  const x = symbol(varName);
  const shifted = zero(point) ? x : combine('-', x, point);
  let cur = expr;
  let fact = 1n;
  let poly = zeroVal;
  for (let k = 0; k <= n; k++) {
    if (k > 0) {
      cur = diffExpr(cur, varName, 1, settings);
      fact *= BigInt(k);
    }
    let val;
    try {
      val = evalFn(substituteValue(cur, varName, point));
    } catch {
      return { type: 'function', name: 'taylor', args: [expr, x, order, point] };
    }
    if (!zero(val)) {
      const coeff = combine('/', val, exact(fact));
      const term = k === 0 ? coeff : combine('*', coeff, k === 1 ? shifted : combine('^', shifted, exact(BigInt(k))));
      poly = zero(poly) ? term : combine('+', poly, term);
    }
  }
  return poly;
}

export function seriesExpr(expr, varName, order, point = zeroVal, evalFn, settings = {}) {
  if (expr.type === 'list') return list(expr.items.map(i => seriesExpr(i, varName, order, point, evalFn, settings)));
  if (expr.type === 'matrix') return matrix(expr.rows.map(r => r.map(c => seriesExpr(c, varName, order, point, evalFn, settings))));
  const atInf = point.type === 'constant' && point.name === 'infinity';
  if (atInf) {
    const u = symbol(varName);
    const invExpr = substituteValue(expr, varName, combine('/', oneVal, u));
    const t = taylorExpr(invExpr, varName, order, zeroVal, evalFn, settings);
    return substituteValue(t, varName, combine('/', oneVal, u));
  }
  const direct = (() => { try { return evalFn(substituteValue(expr, varName, point)); } catch { return null; } })();
  if (direct && direct.type !== 'undef') return taylorExpr(expr, varName, order, point, evalFn, settings);
  if (expr.type === 'operation' && expr.op === '/') {
    const denominator = expr.right;
    const power = denominator.type === 'operation' && denominator.op === '^';
    const base = power ? denominator.left : denominator;
    const exponent = power ? denominator.right : oneVal;
    const degree = Number(integer(order));
    const match = matchLinear(base, varName);
    if (match && !zero(match.a) && exponent.type === 'exact' && exponent.d === '1' &&
        zero(evalFn(substituteValue(base, varName, point)))) {
      const k = Number(integer(exponent));
      if (k > 0 && k <= 6 && degree + k <= 32) {
        const numerator = combine('/', expr.left, combine('^', match.a, exponent));
        const t = taylorExpr(numerator, varName, exact(BigInt(degree + k)), point, evalFn, settings);
        if (t.type !== 'function' || t.name !== 'taylor') {
          const shifted = zero(point) ? symbol(varName) : combine('-', symbol(varName), point);
          return simplifySymbolic(combine('/', t, combine('^', shifted, exponent)));
        }
      }
    }
  }
  return { type: 'function', name: 'series', args: [expr, symbol(varName), order, point] };
}

export function dominantTermExpr(expr, varName, point = zeroVal, evalFn, settings = {}) {
  if (expr.type === 'list') return list(expr.items.map(i => dominantTermExpr(i, varName, point, evalFn, settings)));
  if (expr.type === 'matrix') return matrix(expr.rows.map(r => r.map(c => dominantTermExpr(c, varName, point, evalFn, settings))));
  for (let deg = 0; deg <= 8; deg++) {
    const s = seriesExpr(expr, varName, exact(BigInt(deg)), point, evalFn, settings);
    if (!zero(s) && s.type !== 'function') {
      // Return first nonzero additive term
      const terms = [];
      const collect = node => {
        if (node.type === 'operation' && (node.op === '+' || node.op === '-')) {
          collect(node.left);
          terms.push(node.op === '-' ? neg(node.right) : node.right);
        } else terms.push(node);
      };
      if (s.type === 'operation' && s.op === '/') {
        collect(s.left);
        return combine('/', terms[0] ?? s.left, s.right);
      }
      collect(s);
      return terms[0] ?? s;
    }
  }
  return { type: 'function', name: 'dominantterm', args: [expr, symbol(varName), point] };
}

export function tangentOrNormal(isNormal, expr, varName, point, evalFn, settings = {}) {
  const f0 = evalFn(substituteValue(expr, varName, point));
  const df = diffExpr(expr, varName, 1, settings);
  const slope = evalFn(substituteValue(df, varName, point));
  const x = symbol(varName);
  if (isNormal) {
    if (zero(slope)) return operation('=', x, point);
    const m = combine('/', minusOne, slope);
    return simplifySymbolic(combine('+', combine('*', m, combine('-', x, point)), f0));
  }
  return simplifySymbolic(combine('+', combine('*', slope, combine('-', x, point)), f0));
}

export function impDifExpr(equation, indepVar, depVar, order = 1, settings = {}) {
  const F = equation.type === 'operation' && equation.op === '=' ? combine('-', equation.left, equation.right) : equation;
  const Fx = diffExpr(F, indepVar, 1, settings);
  const Fy = diffExpr(F, depVar, 1, settings);
  if (zero(Fy)) throw new RangeError('Implicit derivative is undefined when ∂F/∂' + depVar + ' = 0.');
  const dy = simplifySymbolic(combine('/', neg(Fx), Fy));
  if (order === 1) return dy;
  let current = dy;
  for (let step = 1; step < order; step++) {
    // Total derivative d/dx(current) + (d/dy(current)) * dy
    const px = diffExpr(current, indepVar, 1, settings);
    const py = diffExpr(current, depVar, 1, settings);
    current = simplifySymbolic(combine('+', px, combine('*', py, dy)));
  }
  return current;
}

export function numericalExtrema(findMax, fn, lower = -Infinity, upper = Infinity) {
  if (!(lower < upper)) throw new RangeError('Lower bound must precede upper bound.');
  const obj = x => {
    const y = fn(x);
    return Number.isFinite(y) ? (findMax ? -y : y) : Infinity;
  };
  const grid = [];
  if (Number.isFinite(lower) && Number.isFinite(upper)) {
    const N = 64;
    for (let i = 0; i <= N; i++) grid.push(lower + (upper - lower) * i / N);
  } else {
    const lo = Number.isFinite(lower) ? lower : -100;
    const hi = Number.isFinite(upper) ? upper : 100;
    for (let i = 0; i <= 120; i++) grid.push(lo + (hi - lo) * i / 120);
  }
  let bestX = grid[0], bestY = obj(bestX);
  const ys = grid.map(x => {
    const y = obj(x);
    if (y < bestY) { bestY = y; bestX = x; }
    return y;
  });
  const golden = (a, b) => {
    const phi = (Math.sqrt(5) - 1) / 2;
    let c = b - phi * (b - a), d = a + phi * (b - a);
    let fc = obj(c), fd = obj(d);
    for (let k = 0; k < 64; k++) {
      if (fc < fd) { b = d; d = c; fd = fc; c = b - phi * (b - a); fc = obj(c); }
      else { a = c; c = d; fc = fd; d = a + phi * (b - a); fd = obj(d); }
      if (Math.abs(b - a) <= 1e-12 * Math.max(1, Math.abs(a))) break;
    }
    const x = 0.5 * (a + b);
    return { x, y: obj(x) };
  };
  for (let i = 1; i < grid.length - 1; i++) {
    if (ys[i] <= ys[i - 1] && ys[i] <= ys[i + 1]) {
      const cand = golden(grid[i - 1], grid[i + 1]);
      if (cand.y < bestY) { bestY = cand.y; bestX = cand.x; }
    }
  }
  // A turning point can lie between an endpoint and the first interior sample
  // even when the endpoint wins the coarse scan.
  for (const [edge, inner] of [[0, 1], [grid.length - 1, grid.length - 2]]) {
    if (ys[edge] < ys[inner]) {
      const cand = golden(Math.min(grid[edge], grid[inner]), Math.max(grid[edge], grid[inner]));
      if (cand.y < bestY) { bestX = cand.x; bestY = cand.y; }
    }
  }
  if (!Number.isFinite(bestY)) throw new RangeError('No finite extremum found.');
  return bestX;
}

export function seqAggregate(isProduct, expr, varName, lowVal, highVal, evalFn) {
  if (numeric(lowVal) && numeric(highVal)) {
    const lo = integer(lowVal), hi = integer(highVal);
    if (hi === lo - 1n) return isProduct ? oneVal : zeroVal;
    const reversed = hi < lo - 1n;
    const start = reversed ? hi + 1n : lo;
    const end = reversed ? lo - 1n : hi;
    if (end - start > 10000n) throw new RangeError('Sequence bounds exceed 10000 terms.');
    let acc = isProduct ? oneVal : zeroVal;
    for (let k = start; k <= end; k++) {
      const term = evalFn(substituteValue(expr, varName, exact(k)));
      acc = combine(isProduct ? '*' : '+', acc, term);
    }
    return reversed ? (isProduct ? combine('/', oneVal, acc) : neg(acc)) : acc;
  }
  // Simple symbolic closed forms for constant or linear/quadratic summation
  if (!isProduct && !containsSymbol(expr, varName)) {
    return simplifySymbolic(combine('*', expr, combine('+', combine('-', highVal, lowVal), oneVal)));
  }
  if (!isProduct && expr.type === 'symbol' && expr.name === varName && one(lowVal)) {
    return simplifySymbolic(combine('/', combine('*', highVal, combine('+', highVal, oneVal)), twoVal));
  }
  // Infinite geometric sum sum(a*r^k, k, 0, infinity)
  if (!isProduct && highVal.type === 'constant' && highVal.name === 'infinity' && numeric(lowVal) && real(lowVal) === 0) {
    if (expr.type === 'operation' && expr.op === '^' && expr.right.type === 'symbol' && expr.right.name === varName && numeric(expr.left)) {
      const r = real(expr.left);
      if (Math.abs(r) < 1) return combine('/', oneVal, combine('-', oneVal, expr.left));
    }
  }
  return { type: 'function', name: isProduct ? 'prodseq' : 'sumseq', args: [expr, symbol(varName), lowVal, highVal] };
}

export function solveOdeSymbolic(odeNode, varName, depVar, evalFn, resolve, solveFn, settings = {}) {
  // Split conjunctions of ODE + initial/boundary conditions
  const clauses = [];
  const collectClauses = node => {
    if (node.type === 'binary' && node.op === 'and') {
      collectClauses(node.left);
      collectClauses(node.right);
    } else clauses.push(node);
  };
  collectClauses(odeNode);

  // Extract prime orders: y' -> __y1, y'' -> __y2
  let order = 0;
  function rewritePrimes(node) {
    if (!node) return node;
    if (node.type === 'postfix' && node.op === 'prime') {
      let count = 1;
      let inner = node.arg;
      while (inner.type === 'postfix' && inner.op === 'prime') { count++; inner = inner.arg; }
      if (inner.type === 'name' && inner.name === depVar) {
        order = Math.max(order, count);
        return { type: 'name', name: '__ode_d' + count, at: node.at };
      }
    }
    if (node.type === 'binary') return { ...node, left: rewritePrimes(node.left), right: rewritePrimes(node.right) };
    if (node.type === 'prefix') return { ...node, arg: rewritePrimes(node.arg) };
    if (node.type === 'call') return { ...node, args: node.args.map(rewritePrimes) };
    return node;
  }

  const odeClause = clauses[0];
  if (!odeClause || odeClause.type !== 'binary' || odeClause.op !== '=') {
    throw new TypeError('deSolve expects an equation.');
  }
  const rewritten = rewritePrimes(odeClause);
  const diffVal = resolve(combine('-', evalFn(rewritten.left, new Set([depVar, varName, '__ode_d1', '__ode_d2'])),
    evalFn(rewritten.right, new Set([depVar, varName, '__ode_d1', '__ode_d2']))));

  const c1 = symbol('c1'), c2 = symbol('c2');
  const x = symbol(varName), y = symbol(depVar);

  // Extract coefficients of __ode_d2, __ode_d1, depVar in diffVal
  const d1Sym = '__ode_d1', d2Sym = '__ode_d2';
  let general = null;

  if (order === 1 && !containsSymbol(diffVal, d2Sym)) {
    // Try direct y' = f(x) or linear y' + p*y = q
    const linD1 = matchLinear(diffVal, d1Sym);
    if (linD1 && !zero(linD1.a) && !containsSymbol(linD1.a, depVar)) {
      const rest = combine('/', linD1.b, linD1.a); // y' + rest = 0 => y' = -rest
      const rhs = neg(rest);
      if (!containsSymbol(rhs, depVar)) {
        const anti = antiderivative(rhs, varName, settings);
        if (anti) general = operation('=', y, simplifySymbolic(combine('+', anti, c1)));
      } else {
        const linY = matchLinear(rhs, depVar); // y' = a(x)*y + b(x)
        if (linY) {
          const integral = antiderivative(linY.a, varName, settings);
          if (integral) {
            const eAx = combine('^', constant('e'), integral);
            const eNegAx = combine('^', constant('e'), neg(integral));
            const part = zero(linY.b) ? zeroVal : antiderivative(combine('*', linY.b, eNegAx), varName, settings);
            if (part) {
              general = operation('=', y, simplifySymbolic(combine('*', eAx, combine('+', part, c1))));
            }
          }
        } else if (!containsSymbol(rhs, varName)) {
          // Separable autonomous y' = f(y) -> x = integral(1/f(y), y) + c1
          const antiY = antiderivative(combine('/', oneVal, rhs), depVar, settings);
          if (antiY) general = operation('=', simplifySymbolic(combine('+', antiY, c1)), x);
        }
      }
    }
  } else if (order === 2) {
    // Check constant-coefficient linear 2nd order: A*y'' + B*y' + C*y + D(x) = 0
    const l2 = matchLinear(diffVal, d2Sym);
    if (l2 && !zero(l2.a) && !containsSymbol(l2.a, varName) && !containsSymbol(l2.a, depVar)) {
      const l1 = matchLinear(l2.b, d1Sym);
      if (l1 && !containsSymbol(l1.a, varName) && !containsSymbol(l1.a, depVar)) {
        const l0 = matchLinear(l1.b, depVar);
        if (l0 && !containsSymbol(l0.a, varName)) {
          const A = l2.a, B = l1.a, C = l0.a, D = l0.b; // A y'' + B y' + C y = -D
          const forcing = neg(D);
          if (numeric(A) && numeric(B) && numeric(C)) {
            const a = real(A), b = real(B), c = real(C);
            const disc = b * b - 4 * a * c;
            let yh;
            if (!Number.isFinite(disc)) throw new RangeError('Differential-equation coefficients exceed the numeric range.');
            if (disc === 0) {
              const r = combine('/', neg(B), combine('*', twoVal, A));
              const erx = combine('^', constant('e'), combine('*', r, x));
              yh = combine('*', erx, combine('+', c1, combine('*', c2, x)));
            } else if (disc > 0) {
              const sd = squareRoot(combine('-', combine('*', B, B), combine('*', exact(4n), combine('*', A, C))));
              const r1 = simplifySymbolic(combine('/', combine('+', neg(B), sd), combine('*', twoVal, A)));
              const r2 = simplifySymbolic(combine('/', combine('-', neg(B), sd), combine('*', twoVal, A)));
              yh = combine('+', combine('*', c1, combine('^', constant('e'), combine('*', r1, x))),
                combine('*', c2, combine('^', constant('e'), combine('*', r2, x))));
            } else {
              const alpha = simplifySymbolic(combine('/', neg(B), combine('*', twoVal, A)));
              const beta = simplifySymbolic(combine('/', squareRoot(combine('-', combine('*', exact(4n), combine('*', A, C)), combine('*', B, B))), combine('*', twoVal, A)));
              const osc = combine('+', combine('*', c1, { type: 'function', name: 'cos', args: [combine('*', beta, x)] }),
                combine('*', c2, { type: 'function', name: 'sin', args: [combine('*', beta, x)] }));
              yh = zero(alpha) ? osc : combine('*', combine('^', constant('e'), combine('*', alpha, x)), osc);
            }
            let yp = zeroVal;
            if (!zero(forcing)) {
              if (containsSymbol(forcing, varName)) throw new TypeError('Variable forcing is not supported for this differential equation.');
              if (!zero(C)) yp = combine('/', forcing, C);
              else if (!zero(B)) yp = combine('*', combine('/', forcing, B), x);
              else yp = combine('*', combine('/', forcing, combine('*', twoVal, A)), combine('^', x, twoVal));
            }
            general = operation('=', y, simplifySymbolic(combine('+', yh, yp)));
          }
        }
      }
    }
  }

  if (!general) throw new TypeError('This differential equation is outside the supported symbolic forms.');

  if (clauses.length >= 2 && general.left.name !== depVar) {
    throw new TypeError('Conditions on an implicit solution are outside the supported symbolic forms.');
  }
  // Apply initial / boundary conditions if provided
  if (clauses.length >= 2 && general.op === '=' && general.left.name === depVar) {
    const rhsExpr = general.right;
    const dRhs = diffExpr(rhsExpr, varName, 1, settings);
    const condEqs = [];
    for (const cond of clauses.slice(1)) {
      if (cond.type !== 'binary' || cond.op !== '=') throw new TypeError('Expected an initial or boundary equation.');
      const lhs = cond.left;
      let isDeriv = false, atPoint;
      if (lhs.type === 'call' && lhs.name === depVar && lhs.args.length === 1) {
        atPoint = evalFn(lhs.args[0]);
      } else if (lhs.type === 'postfix' && lhs.op === 'prime' && lhs.arg.type === 'call' && lhs.arg.name === depVar) {
        isDeriv = true;
        atPoint = evalFn(lhs.arg.args[0]);
      } else if (lhs.type === 'call' && lhs.name === depVar + "'" && lhs.args.length === 1) {
        isDeriv = true;
        atPoint = evalFn(lhs.args[0]);
      }
      if (!atPoint) throw new TypeError('Specify conditions as y(x₀) = value or y′(x₀) = value.');
      const targetVal = evalFn(cond.right);
      const exprAt = resolve(substituteValue(isDeriv ? dRhs : rhsExpr, varName, atPoint));
      condEqs.push(operation('=', exprAt, targetVal));
    }
    if (condEqs.length) {
      const vars = order === 2 ? ['c1', 'c2'] : ['c1'];
      const sol = solveFn(condEqs, vars);
      if (sol) {
        let filled = rhsExpr;
        for (const [k, v] of Object.entries(sol)) filled = substituteValue(filled, k, v);
        return operation('=', y, simplifySymbolic(filled));
      }
    }
  }
  return general;
}

export function eulerSolve(rhsFns, [x0, xMax], y0s, step, eulerSteps = 1) {
  if (step === 0 || (xMax - x0) * step < 0) throw new RangeError('Invalid step direction for Euler integration.');
  if (eulerSteps < 1 || !Number.isInteger(eulerSteps)) throw new RangeError('eulerStep must be a positive integer.');
  const xRow = [approximate(x0)];
  const yRows = y0s.map(v => [approximate(v)]);
  let x = x0;
  let y = [...y0s];
  const h = step / eulerSteps;
  const maxOut = 500;
  for (let i = 1; i <= maxOut; i++) {
    const nextX = x0 + i * step;
    if ((step > 0 && nextX > xMax + 1e-12 * Math.abs(step)) || (step < 0 && nextX < xMax - 1e-12 * Math.abs(step))) break;
    for (let s = 0; s < eulerSteps; s++) {
      const slopes = rhsFns.map(f => f(x, y));
      y = y.map((yi, k) => yi + h * slopes[k]);
      x += h;
    }
    xRow.push(approximate(nextX));
    y.forEach((yi, k) => yRows[k].push(approximate(yi)));
  }
  return matrix([xRow, ...yRows]);
}

export function rk23Solve(rhsFns, [x0, xMax], y0s, step, tol = 0.001) {
  if (tol <= 0) throw new RangeError('Tolerance must be positive.');
  const dir = xMax >= x0 ? 1 : -1;
  if (step !== 0 && (xMax - x0) * step < 0) throw new RangeError('Invalid step direction for rk23.');
  const xRow = [approximate(x0)];
  const yRows = y0s.map(v => [approximate(v)]);
  let x = x0, y = [...y0s];
  let h = step !== 0 ? Math.min(Math.abs(step), Math.abs(xMax - x0)) * dir : (xMax - x0) / 20;
  const targets = [];
  if (step !== 0) {
    for (let i = 1; i <= 500; i++) {
      const nx = x0 + i * step;
      if ((dir > 0 && nx > xMax + 1e-12 * Math.abs(step)) || (dir < 0 && nx < xMax - 1e-12 * Math.abs(step))) break;
      targets.push(nx);
    }
  }
  let targetIdx = 0;
  const rkStep = (xc, yc, hc) => {
    const k1 = rhsFns.map(f => f(xc, yc));
    const y2 = yc.map((v, i) => v + 0.5 * hc * k1[i]);
    const k2 = rhsFns.map(f => f(xc + 0.5 * hc, y2));
    const y3 = yc.map((v, i) => v + 0.75 * hc * k2[i]);
    const k3 = rhsFns.map(f => f(xc + 0.75 * hc, y3));
    const yNext = yc.map((v, i) => v + hc * (2 * k1[i] + 3 * k2[i] + 4 * k3[i]) / 9);
    const k4 = rhsFns.map(f => f(xc + hc, yNext));
    const zNext = yc.map((v, i) => v + hc * (7 * k1[i] + 6 * k2[i] + 8 * k3[i] + 3 * k4[i]) / 24);
    const err = Math.max(...yNext.map((v, i) => Math.abs(v - zNext[i]) / Math.max(1, Math.abs(v))));
    return { yNext, err };
  };

  for (let iter = 0; iter < 5000; iter++) {
    const end = step === 0 ? xMax : targets[targetIdx];
    if (end === undefined) break;
    if ((dir > 0 && x >= end - 1e-12) || (dir < 0 && x <= end + 1e-12)) {
      if (step === 0) break;
      xRow.push(approximate(end));
      y.forEach((v, i) => yRows[i].push(approximate(v)));
      targetIdx++;
      continue;
    }
    const rem = end - x;
    if (Math.abs(h) > Math.abs(rem)) h = rem;
    const { yNext, err } = rkStep(x, y, h);
    if (err <= tol || Math.abs(h) <= 1e-10 * Math.max(1, Math.abs(xMax - x0))) {
      x += h;
      y = yNext;
      if (step === 0) {
        xRow.push(approximate(x));
        y.forEach((v, i) => yRows[i].push(approximate(v)));
        if (xRow.length >= 500) break;
      }
      if (err > 0) h = dir * Math.min(Math.abs(h) * Math.min(2, 0.9 * (tol / err) ** (1 / 3)), Math.abs(xMax - x0) / 4 || Math.abs(h));
    } else {
      h *= Math.max(0.2, 0.9 * (tol / err) ** (1 / 3));
    }
  }
  return matrix([xRow, ...yRows]);
}
