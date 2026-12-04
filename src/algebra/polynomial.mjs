import { approximate, exact, gcd, integer } from '../core/numbers.mjs';
import { approximateComplexRoots } from './complex-polynomial.mjs';
import { clearDenominators, evaluateIntegerPolynomial, isolateRealRoots, polynomialGcd, polynomialQuotient, rationalRoot } from './integer-polynomial.mjs';
import { approximateValue, combine, constant, list, operation, squareRoot, truth, zero } from '../core/values.mjs';

const z = exact(0n), unit = exact(1n), minus = value => combine('*', exact(-1n), value);
const trim = coefficients => {
  while (coefficients.length > 1 && zero(coefficients.at(-1))) coefficients.pop();
  return coefficients;
};
function multiply(left, right) {
  if (left.every(zero) || right.every(zero)) return [z];
  if (left.length + right.length > 66) throw new RangeError('Polynomial degree exceeds 64.');
  const result = Array(left.length + right.length - 1).fill(z);
  for (const [i, a] of left.entries()) {
    for (const [j, b] of right.entries()) result[i+j] = combine('+', result[i+j], combine('*', a, b));
  }
  return trim(result);
}

function coefficients(value, variable) {
  if (value.type === 'exact') return [value];
  if (value.type === 'symbol' && value.name === variable.name) return [z, unit];
  if (value.type !== 'operation') throw new TypeError('Expected a polynomial with exact rational coefficients.');
  const { op } = value;
  const a = coefficients(value.left, variable);
  const b = coefficients(value.right, variable);
  if (op === '+' || op === '-') return add(op, a, b);
  if (op === '*') return multiply(a, b);
  if (op === '/' && b.length === 1) return a.map(c => combine('/', c, b[0]));
  if (op === '^' && b.length === 1) return power(a, integer(b[0]));
  throw new TypeError('Expected a polynomial with exact rational coefficients.');
}

function add(op, left, right) {
  return trim(Array.from({ length: Math.max(left.length, right.length) },
    (_, i) => combine(op, left[i] ?? z, right[i] ?? z)));
}

function power(base, exponent) {
  if (exponent < 0n || exponent > 64n) throw new RangeError('Polynomial exponent must be between 0 and 64.');
  let result = [unit];
  for (let e = exponent; e > 0n; e /= 2n) {
    if (e % 2n) result = multiply(result, base);
    if (e > 1n) base = multiply(base, base);
  }
  return result;
}

// A simplified rational expression still has its original domain. Carry the
// zero sets of divisors separately, including divisors inverted by division.
function rationalCoefficients(value, variable) {
  if (value.type === 'exact' || value.type === 'symbol') {
    return { n: coefficients(value, variable), d: [unit], excluded: [] };
  }
  if (value.type !== 'operation' || !['+', '-', '*', '/', '^'].includes(value.op)) {
    throw new TypeError('Expected a rational polynomial expression.');
  }
  const a = rationalCoefficients(value.left, variable);
  const b = rationalCoefficients(value.right, variable);
  const excluded = [...a.excluded, ...b.excluded];
  switch (value.op) {
    case '+': case '-': return {
      n: add(value.op, multiply(a.n, b.d), multiply(b.n, a.d)), d: multiply(a.d, b.d), excluded,
    };
    case '*': return { n: multiply(a.n, b.n), d: multiply(a.d, b.d), excluded };
    case '/':
      if (b.n.every(zero)) throw new RangeError('Division by zero.');
      if (b.n.length > 1) excluded.push(b.n);
      return { n: multiply(a.n, b.d), d: multiply(a.d, b.n), excluded };
    case '^': {
      if (b.n.length !== 1 || b.d.length !== 1) throw new TypeError('Expected a constant integer exponent.');
      const exponent = integer(combine('/', b.n[0], b.d[0]));
      if (exponent < 0n) {
        if (a.n.every(zero)) throw new RangeError('Division by zero.');
        if (a.n.length > 1) excluded.push(a.n);
        return { n: power(a.d, -exponent), d: power(a.n, -exponent), excluded };
      }
      if (exponent === 0n && a.n.length > 1) excluded.push(a.n);
      return { n: power(a.n, exponent), d: power(a.d, exponent), excluded };
    }
  }
}

function divideCoefficients(dividend, divisor) {
  if (divisor.every(zero)) throw new RangeError('Division by zero polynomial.');
  const remainder = [...dividend];
  const quotient = Array(Math.max(1, dividend.length - divisor.length + 1)).fill(z);
  for (let i = dividend.length - divisor.length; i >= 0; i--) {
    const factor = combine('/', remainder[i + divisor.length - 1], divisor.at(-1));
    quotient[i] = factor;
    for (const [j, coefficient] of divisor.entries()) {
      remainder[i + j] = combine('-', remainder[i + j], combine('*', factor, coefficient));
    }
  }
  return { quotient: trim(quotient), remainder: trim(remainder) };
}

export function rationalForm(name, value, variable) {
  let { n, d } = rationalCoefficients(value, variable);
  if (n.every(zero)) return name === 'getdenom' ? unit : z;
  const common = polynomialGcd(clearDenominators(n), clearDenominators(d));
  if (common.length > 1) {
    const divisor = common.map(value => exact(value));
    n = divideCoefficients(n, divisor).quotient;
    d = divideCoefficients(d, divisor).quotient;
  }
  // Produce a primitive integer pair and keep the denominator leading coefficient positive.
  const scale = [...n, ...d].reduce((total, item) => {
    const denominator = BigInt(item.d);
    return total / gcd(total, denominator) * denominator;
  }, 1n);
  const whole = item => BigInt(item.n) * (scale / BigInt(item.d));
  const divisor = [...n, ...d].reduce((total, item) => gcd(total, whole(item)), 0n);
  const normal = item => exact(whole(item) / (d.at(-1).n.startsWith('-') ? -divisor : divisor));
  n = n.map(normal);
  d = d.map(normal);
  const denominator = fromCoefficients(d, variable);
  if (name === 'getdenom') return denominator;
  if (name === 'getnum') return fromCoefficients(n, variable);
  if (name === 'propfrac') {
    const { quotient, remainder } = divideCoefficients(n, d);
    return combine('+', fromCoefficients(quotient, variable),
      combine('/', fromCoefficients(remainder, variable), denominator));
  }
  return combine('/', fromCoefficients(n, variable), denominator);
}

function fromCoefficients(p, variable) {
  let result = z;
  for (let i = p.length - 1; i >= 0; i--) {
    if (zero(p[i])) continue;
    const base = i === 0 ? unit : i === 1 ? variable : combine('^', variable, exact(BigInt(i)));
    const negative = p[i].n.startsWith('-');
    const term = i === 0 ? (negative ? minus(p[i]) : p[i]) : combine('*', negative ? minus(p[i]) : p[i], base);
    result = zero(result) && negative ? minus(term) : combine(negative ? '-' : '+', result, term);
  }
  return result;
}

function smallDegreeRoots(p, complex) {
  if (p.length === 2) return [combine('/', minus(p[0]), p[1])];
  const [c, b, a] = p;
  const discriminant = combine('-', combine('*', b, b), combine('*', exact(4n), combine('*', a, c)));
  if (!complex && discriminant.n.startsWith('-')) return [];
  const denominator = combine('*', exact(2n), a);
  if (zero(discriminant)) return [combine('/', minus(b), denominator)];
  const root = squareRoot(discriminant, complex);
  const signs = a.n.startsWith('-') ? ['+', '-'] : ['-', '+'];
  return signs.map(op => combine('/', combine(op, minus(b), root), denominator));
}

function getRationalRoots(input) {
  const roots = [];
  let remainder = input;
  while (remainder.length > 1) {
    const root = rationalRoot(remainder);
    if (!root) break;
    const last = roots.find(item => item.root.n === root.n && item.root.d === root.d);
    if (last) last.multiplicity++;
    else roots.push({ root, multiplicity: 1 });
    remainder = polynomialQuotient(remainder, [-BigInt(root.n), BigInt(root.d)]);
  }
  return { roots, remainder };
}

function compareRational(a, b) {
  const difference = BigInt(a.n) * BigInt(b.d) - BigInt(b.n) * BigInt(a.d);
  return difference < 0n ? -1 : Number(difference > 0n);
}

function evaluateReal(value) {
  const approximateResult = approximateValue(value, (name, [arg]) => squareRoot(arg));
  return approximateResult.type === 'approximate' ? approximateResult.value : NaN;
}

function binomialRealRoots(p) {
  const degree = p.length - 1;
  if (p.slice(1, -1).some(Boolean)) return null;
  const ratio = exact(-p[0], p.at(-1));
  const negative = ratio.n.startsWith('-');
  const magnitude = negative ? minus(ratio) : ratio;
  const positiveRoot = combine('^', magnitude, exact(1n, BigInt(degree)));
  if (degree % 2) return [negative ? minus(positiveRoot) : positiveRoot];
  return negative ? [] : [minus(positiveRoot), positiveRoot];
}

function rootsOf(input, complex, mode) {
  if (input.length <= 1) return { roots: [], unresolved: null };
  if (input.length <= 3) return { roots: smallDegreeRoots(input.map(n => exact(n)), complex), unresolved: null };
  const { roots: rational, remainder } = getRationalRoots(input);
  const roots = rational.map(({ root }) => root);
  if (remainder.length <= 1) return { roots, unresolved: null };
  if (remainder.length <= 3) {
    roots.push(...smallDegreeRoots(remainder.map(n => exact(n)), complex));
    return { roots, unresolved: null };
  }
  if (!complex) {
    const binomial = binomialRealRoots(remainder);
    if (binomial) return { roots: [...roots, ...binomial], unresolved: null };
    const realRoots = isolateRealRoots(remainder);
    if (mode === 'exact' && realRoots.length) return { roots, unresolved: remainder };
    roots.push(...realRoots.map(approximate));
    return { roots, unresolved: null };
  }
  if (mode !== 'exact') {
    const complexRoots = approximateComplexRoots(remainder);
    if (complexRoots) {
      complexRoots.sort(([ar, ai], [br, bi]) => ar - br || ai - bi);
      for (const [re, im] of complexRoots) {
        const realPart = approximate(re);
        if (im === 0) roots.push(realPart);
        else {
          const imaginaryPart = combine('*', approximate(Math.abs(im)), constant('i'));
          roots.push(combine(im < 0 ? '-' : '+', realPart, imaginaryPart));
        }
      }
      return { roots, unresolved: null };
    }
  }
  return { roots, unresolved: remainder };
}

function factorPolynomial(p, variable) {
  if (p.length <= 2) return fromCoefficients(p, variable);
  const { roots, remainder } = getRationalRoots(clearDenominators(p));
  if (!roots.length) return fromCoefficients(p, variable);
  roots.sort((a, b) => compareRational(a.root, b.root));
  let result = p.at(-1);
  for (const { root, multiplicity } of roots) {
    const factor = combine(root.n.startsWith('-') ? '+' : '-', variable, root.n.startsWith('-') ? minus(root) : root);
    const powered = multiplicity === 1 ? factor : operation('^', factor, exact(BigInt(multiplicity)));
    result = combine('*', result, powered);
  }
  if (remainder.length > 1) {
    const monic = remainder.map(n => exact(n, remainder.at(-1)));
    result = combine('*', result, fromCoefficients(monic, variable));
  }
  return result;
}

function satisfies(op, sign) {
  switch (op) {
    case '<': return sign < 0n;
    case '>': return sign > 0n;
    case '≤': return sign <= 0n;
    case '≥': return sign >= 0n;
    case '≠': return sign !== 0n;
  }
}

function signChart(op, n, d, excluded, variable) {
  const critical = new Map();
  for (const polynomial of [n, d, ...excluded].filter(poly => poly.length > 1)) {
    const { roots, remainder } = getRationalRoots(polynomial);
    if (remainder.length > 1 && isolateRealRoots(remainder).length) return null;
    for (const { root } of roots) critical.set(root.n + '/' + root.d, root);
  }
  const points = [...critical.values()].sort(compareRational);
  const evaluate = (polynomial, at) => evaluateIntegerPolynomial(polynomial, BigInt(at.n), BigInt(at.d));
  const included = points.map(point => {
    if (excluded.some(polynomial => evaluate(polynomial, point) === 0n)) return false;
    return satisfies(op, evaluate(n, point) * evaluate(d, point));
  });
  const spans = Array.from({ length: points.length + 1 }, (_, index) => {
    const left = points[index - 1];
    const right = points[index];
    const sample = left && right
      ? exact(BigInt(left.n) + BigInt(right.n), BigInt(left.d) + BigInt(right.d))
      : left ? combine('+', left, unit) : right ? combine('-', right, unit) : z;
    return satisfies(op, evaluate(n, sample) * evaluate(d, sample));
  });
  // Walk alternating open spans and isolated boundary points. Adjacent true
  // entries form a single interval, so x²≥0 reduces to true.
  const cells = spans.flatMap((span, index) => index < points.length ? [span, included[index]] : [span]);
  const intervals = [];
  for (let start = 0; start < cells.length; start++) {
    if (!cells[start]) continue;
    let end = start;
    while (cells[end + 1]) end++;
    const left = points[Math.floor((start - 1) / 2)];
    const right = points[Math.floor(end / 2)];
    if (!left && !right) return truth(true);
    if (left === right) intervals.push(operation('=', variable, left));
    else {
      const lower = left && operation(start % 2 ? '≥' : '>', variable, left);
      const upper = right && operation(end % 2 ? '≤' : '<', variable, right);
      intervals.push(lower && upper ? operation('and', lower, upper) : lower ?? upper);
    }
    start = end;
  }
  if (!intervals.length) return truth(false);
  return intervals.reduce((left, right) => operation('or', left, right));
}

function solveRational(name, value, variable, mode) {
  const complex = name === 'csolve' || name === 'czeros';
  const zeros = name === 'zeros' || name === 'czeros';
  const relation = value.type === 'operation' && ['=', '<', '>', '≤', '≥', '≠'].includes(value.op);
  const op = relation ? value.op : '=';
  const candidate = relation ? combine('-', value.left, value.right) : value;
  const { n, d, excluded } = rationalCoefficients(candidate, variable);
  let numerator = clearDenominators(n);
  if (op !== '=') {
    if (complex) return value;
    const denominator = clearDenominators(d);
    if (denominator.length === 1 && !excluded.length) {
      if (numerator.length === 0) return combine(op, z, z);
      if (numerator.length === 1) return truth(satisfies(op, numerator[0] * denominator[0]));
      if (numerator.length === 2) {
        const sides = { '<': '>', '>': '<', '≤': '≥', '≥': '≤', '≠': '≠' };
        const direction = numerator[1] * denominator[0] < 0n ? sides[op] : op;
        return operation(direction, variable, exact(-numerator[0], numerator[1]));
      }
    }
    return signChart(op, numerator, denominator, excluded.map(clearDenominators), variable) ?? value;
  }
  if (!numerator.length) {
    if (zeros) throw new RangeError('Every value in the domain is a zero.');
    let domain = truth(true);
    const used = new Set();
    for (const factor of excluded) {
      const { roots, unresolved } = rootsOf(clearDenominators(factor), complex, 'exact');
      if (unresolved) return value;
      for (const root of roots) {
        const key = JSON.stringify(root);
        if (used.has(key)) continue;
        used.add(key);
        const condition = operation('≠', variable, root);
        domain = domain.type === 'boolean' ? condition : operation('and', domain, condition);
      }
    }
    return domain;
  }
  for (const factor of excluded) {
    const denominator = clearDenominators(factor);
    let common = polynomialGcd(numerator, denominator);
    while (common.length > 1) {
      numerator = polynomialQuotient(numerator, common);
      common = polynomialGcd(numerator, common);
    }
  }
  const { roots, unresolved } = rootsOf(numerator, complex, mode);
  roots.sort((a, b) => {
    if (a.type === 'exact' && b.type === 'exact') return compareRational(a, b);
    const x = evaluateReal(a), y = evaluateReal(b);
    return Number.isNaN(x) ? Number(!Number.isNaN(y)) : Number.isNaN(y) ? -1 : x - y;
  });
  if (zeros) {
    if (unresolved) throw new RangeError('Cannot express all zeros in the requested mode.');
    return list(roots);
  }
  const equations = roots.map(root => operation('=', variable, root));
  if (unresolved) equations.push(operation('=', fromCoefficients(unresolved.map(n => exact(n)), variable), z));
  if (!equations.length) return truth(false);
  return equations.length === 1 ? equations[0] : list(equations);
}

function exactDecimal(value) {
  const [mantissa, exponent = '0'] = String(value).split('e');
  const [whole, fractional = ''] = mantissa.split('.');
  const places = fractional.length - Number(exponent);
  const numerator = BigInt(whole + fractional);
  return places > 0 ? exact(numerator, 10n ** BigInt(places)) : exact(numerator * 10n ** BigInt(-places));
}

export function polynomialCommand(name, value, variable, bounds = [], { mode } = {}) {
  if (variable.type !== 'symbol') throw new TypeError('Expected a variable name.');
  if (['polyroots', 'cpolyroots'].includes(name)) {
    let polynomial = value;
    if (value.type === 'list') {
      if (!value.items.length || value.items.some(item => !['exact', 'approximate'].includes(item.type))) {
        throw new TypeError('Expected a nonempty list of numeric coefficients.');
      }
      polynomial = value.items.reduce((result, coefficient) => combine('+', combine('*', result, variable), coefficient), z);
    } else {
      coefficients(value, variable);
    }
    return polynomialCommand(name === 'polyroots' ? 'zeros' : 'czeros', polynomial, variable, [], { mode });
  }
  if (['solve', 'csolve', 'zeros', 'czeros'].includes(name)) {
    if (value.type === 'boolean') {
      if (!['zeros', 'czeros'].includes(name)) return value;
      if (value.value) throw new RangeError('Every value in the domain is a zero.');
      return list([]);
    }
    let decimal = false;
    function rationalize(node) {
      if (node.type === 'operation') return operation(node.op, rationalize(node.left), rationalize(node.right));
      if (node.type !== 'approximate') return node;
      decimal = true;
      return exactDecimal(node.value);
    }
    const rational = rationalize(value);
    const solution = solveRational(name, rational, variable, decimal ? 'approximate' : mode);
    return decimal ? approximateValue(solution, (name, [arg]) => squareRoot(arg)) : solution;
  }
  if (name === 'completesquare') {
    const equation = value.type === 'operation' && value.op === '=';
    const p = coefficients(equation ? value.left : value, variable);
    if (p.length !== 3) throw new TypeError('Expected a quadratic in the specified variable.');
    const [c, b, a] = p;
    const half = combine('/', b, combine('*', exact(2n), a));
    const square = combine('*', a, combine('^', combine('+', variable, half), exact(2n)));
    const offset = combine('-', c, combine('*', a, combine('^', half, exact(2n))));
    return equation ? operation('=', square, combine('-', value.right, offset)) : combine('+', square, offset);
  }
  const p = coefficients(value, variable);
  if (name === 'expand') return fromCoefficients(p, variable);
  if (name === 'polycoeffs') return list([...p].reverse());
  if (name === 'polydegree') return exact(BigInt(p.length - 1));
  if (name === 'polyquotient' || name === 'polyremainder') {
    const { quotient, remainder } = divideCoefficients(p, coefficients(bounds[0], variable));
    return fromCoefficients(name === 'polyquotient' ? quotient : remainder, variable);
  }
  if (name === 'd') {
    const order = bounds.length ? integer(bounds[0]) : 1n;
    if (order < 1n || order > 64n) throw new RangeError('Derivative order must be between 1 and 64.');
    let result = p;
    for (let step = 0n; step < order && result.length > 0; step++) {
      result = result.slice(1).map((c, i) => combine('*', c, exact(BigInt(i + 1))));
    }
    return fromCoefficients(result, variable);
  }
  if (name === 'integral') {
    const integrated = [z, ...p.map((c, i) => combine('/', c, exact(BigInt(i + 1))))];
    if (!bounds.length) return fromCoefficients(integrated, variable);
    const evaluateAt = x => integrated.reduceRight((acc, c) => combine('+', combine('*', acc, x), c), z);
    return combine('-', evaluateAt(bounds[1]), evaluateAt(bounds[0]));
  }
  if (name === 'factor') return factorPolynomial(p, variable);
  throw new TypeError('Unknown polynomial command.');
}
