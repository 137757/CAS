import { parse } from './parser.mjs';
import { approximate, exact, gcd, integer, numeric, real } from './numbers.mjs';
import { approximateValue, combine, constant, list, operation, squareRoot, symbol, truth } from './values.mjs';
import { polynomialCommand } from './polynomial.mjs';
import { numericalSolve } from './numerical-solver.mjs';
import { numericalSystem } from './numerical-system.mjs';
import { linearSystem, splitEquations } from './linear-system.mjs';
import { trig, trigNames } from './numeric-functions.mjs';
import { isolateElementary } from './elementary-solver.mjs';
import { calculateCollection, collectionCommands, collectionLabels, matrix, transposeMatrix } from './collections.mjs';

const polynomial = {
  expand: [1, 2], factor: [1, 2], zeros: [2], czeros: [2], d: [2, 3], integral: [2, 4],
  polycoeffs: [1, 2], polydegree: [1, 2], polyroots: [1, 2], cpolyroots: [1, 2],
  polyquotient: [2, 3], polyremainder: [2, 3],
};
export const commands = {
  abs: [1], approx: [1], ceiling: [1], cos: [1], floor: [1], gcd: [2], lcm: [2],
  ln: [1], log: [1, 2], ncr: [2], npr: [2], polyeval: [2],
  round: [1, 2], sqrt: [1], not: [1], nsolve: [2, 3, 4],
  ...Object.fromEntries([...trigNames].map(name => [name, [1]])),
  ...polynomial, ...collectionCommands, solve: null, csolve: null, linsolve: null,
};
const constants = { e: constant('e'), i: constant('i'), pi: constant('pi'), true: truth(true), false: truth(false) };
const commandNames = {
  ncr: 'nCr', npr: 'nPr', csolve: 'cSolve', nsolve: 'nSolve', linsolve: 'linSolve', czeros: 'cZeros',
  polycoeffs: 'polyCoeffs', polydegree: 'polyDegree', polyeval: 'polyEval', polyroots: 'polyRoots', cpolyroots: 'cPolyRoots',
  polyquotient: 'polyQuotient', polyremainder: 'polyRemainder', ...collectionLabels,
};
export const catalog = Object.keys(commands).filter(name => name !== 'not').sort().map(name => commandNames[name] ?? name);

function numberLiteral(text, mode) {
  if (mode !== 'exact' && /[.e]/.test(text)) return approximate(Number(text));
  const [mantissa, exponent = 0] = text.split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  const places = fraction.length - Number(exponent);
  if (Math.abs(places) > 300) throw new RangeError('Exact literal exceeds the size limit.');
  const n = BigInt(whole + fraction);
  return places > 0 ? exact(n, 10n ** BigInt(places)) : exact(n * 10n ** BigInt(-places));
}

function factorial(n) {
  if (n < 0n || n > 160n) throw new RangeError('Factorial requires an integer from 0 to 160.');
  let result = 1n;
  for (let i = 2n; i <= n; i++) result *= i;
  return exact(result);
}

const ratioLcm = (a, b) => {
  if (!a || !b) return 0n;
  const result = a / gcd(a, b) * b;
  return result < 0n ? -result : result;
};

function mathFunction(name, args, settings) {
  const [a, b] = args;
  const toApproximate = item => approximateValue(item, (command, values) => mathFunction(command, values, settings));
  if (name === 'approx') return toApproximate(a);
  if (name === 'not') return a.type === 'boolean' ? truth(!a.value) : exact(BigInt.asIntN(64, ~integer(a)));
  const scalarFunction = trigNames.has(name) || ['abs', 'sqrt', 'ln', 'log'].includes(name);
  if (scalarFunction && a.type === 'list') return list(a.items.map(item => mathFunction(name, [item, ...args.slice(1)], settings)));
  if (name === 'sqrt') return squareRoot(a, settings.complex === 'rectangular');
  if (name === 'polyeval') {
    if (a.type !== 'list' || !a.items.length) throw new TypeError('Expected a nonempty coefficient list.');
    const evaluate = x => a.items.slice(1).reduce((polynomial, coefficient) =>
      combine('+', combine('*', polynomial, x), coefficient), a.items[0]);
    return b.type === 'list' ? list(b.items.map(evaluate)) : evaluate(b);
  }
  if (!args.every(numeric)) {
    if (!scalarFunction) throw new TypeError('Expected real numeric arguments.');
    return { type: 'function', name, args };
  }
  if (name === 'abs') return a.type === 'exact' ? exact(BigInt(a.n.startsWith('-') ? a.n.slice(1) : a.n), BigInt(a.d)) : approximate(Math.abs(a.value));
  if (name === 'floor' || name === 'ceiling') {
    if (a.type !== 'exact') return approximate(name === 'floor' ? Math.floor(a.value) : Math.ceil(a.value));
    const n = BigInt(a.n), d = BigInt(a.d);
    return exact(n / d + (n % d === 0n ? 0n : name === 'floor' && n < 0n ? -1n : name === 'ceiling' && n > 0n ? 1n : 0n));
  }
  if (name === 'gcd' || name === 'lcm') {
    if (args.some(item => item.type === 'approximate')) {
      const result = name === 'gcd' ? gcd(integer(a), integer(b)) : ratioLcm(integer(a), integer(b));
      return approximate(Number(result));
    }
    const [n, m, d, f] = [a.n, b.n, a.d, b.d].map(BigInt);
    return name === 'gcd' ? exact(gcd(n, m), ratioLcm(d, f)) : exact(ratioLcm(n, m), gcd(d, f));
  }
  if (name === 'ncr' || name === 'npr') {
    const n = integer(a), r = integer(b);
    if (r < 0n || r > n || r > 256n || n > 1000000n) throw new RangeError('Expected 0 ≤ r ≤ n within the calculation limits.');
    let count = 1n;
    for (let i = 1n; i <= r; i++) {
      count *= n - i + 1n;
      if (name === 'ncr') count /= i;
    }
    return exact(count);
  }
  const x = real(a);
  if (name === 'round') {
    const digits = Number(b ? integer(b) : 0n);
    if (digits < 0 || digits > 12) throw new RangeError('Rounding supports 0 through 12 places.');
    return approximate(Number(x.toFixed(digits)));
  }
  if (trigNames.has(name)) return trig(name, a, settings.angle);
  if (name === 'ln' || name === 'log') {
    if (x <= 0) throw new RangeError('Logarithm requires a positive argument.');
    if (name === 'ln') {
      if (a.type !== 'exact') return approximate(Math.log(x));
      return x === 1 ? exact(0n) : { type: 'function', name, args };
    }
  }
  if (name === 'log') {
    const base = b ? real(b) : 10;
    if (base <= 0 || base === 1) throw new RangeError('Invalid logarithm base.');
    if (args.every(arg => arg.type === 'exact')) return x === 1 ? exact(0n) : { type: 'function', name, args };
    return approximate(Math.log(x) / Math.log(base));
  }
  throw new TypeError('Unsupported command.');
}

function inferVariable(...values) {
  const names = new Set();
  function visit(item) {
    if (item.type === 'symbol') names.add(item.name);
    if (item.type === 'operation') [item.left, item.right].forEach(visit);
  }
  values.forEach(visit);
  if (names.size > 1) throw new TypeError('Supply the polynomial variable explicitly.');
  return symbol(names.values().next().value ?? 'x');
}

function logical(op, left, right) {
  if (left.type === 'boolean' && right.type === 'boolean') {
    return truth(op === 'and' ? left.value && right.value : left.value || right.value);
  }
  if (numeric(left) && numeric(right)) {
    const a = integer(left), b = integer(right);
    return exact(BigInt.asIntN(64, op === 'and' ? a & b : a | b));
  }
  if (numeric(left) || numeric(right) || [left, right].some(value => ['list', 'string', 'matrix'].includes(value.type))) {
    throw new TypeError('Expected two Boolean expressions or two integers.');
  }
  return operation(op, left, right);
}

export function calculate({ source, variables = {}, ans, settings = {}, forceApproximate = false }) {
  const ast = parse(source);
  const scope = Object.assign(Object.create(null), variables);
  const own = (map, key) => Object.hasOwn(map, key);
  const toApproximate = value => approximateValue(value, (name, values) => mathFunction(name, values, settings));
  const approximating = forceApproximate || settings.mode === 'approximate';
  const solverSettings = forceApproximate ? { ...settings, mode: 'approximate' } : settings;
  let steps = 0;
  let sample = null;
  let notice = '';
  const validVariable = node => node?.type === 'name' && !own(constants, node.name) && !own(commands, node.name) && node.name !== 'ans';
  const variableSpec = (node, withGuess) => {
    const hinted = withGuess && node?.type === 'binary' && node.op === '=';
    const variable = hinted ? node.left : node;
    if (!validVariable(variable)) throw new TypeError('Expected a variable name.');
    return { name: variable.name, guess: hinted ? node.right : undefined };
  };
  const realArgument = (node, ignored) => {
    if (!node) return undefined;
    if (node.type === 'name' && node.name === 'infinity') return Infinity;
    if (node.type === 'prefix' && node.arg.type === 'name' && node.arg.name === 'infinity') return node.op === '-' ? -Infinity : Infinity;
    const value = toApproximate(visit(node, ignored));
    if (!numeric(value)) throw new TypeError('A numerical search argument must be a real number.');
    return real(value);
  };
  function residualNode(equation) {
    if (equation.type === 'binary' && ['<', '>', '≤', '≥', '≠'].includes(equation.op)) {
      throw new TypeError('Numerical solving expects an equation.');
    }
    return equation.type === 'binary' && equation.op === '='
      ? { ...equation, op: '-' } : equation;
  }
  function sampleAt(names, point, residuals, ignored) {
    if (sample) throw new TypeError('Nested numerical searches are unsupported.');
    sample = new Map(names.map((name, i) => [name, approximate(point[i])]));
    const baseline = steps;
    try {
      return residuals.map(residual => {
        steps = baseline;
        const value = toApproximate(visit(residual, ignored));
        if (!numeric(value)) throw new TypeError('The equation must evaluate to a real number at each valid sample.');
        return real(value);
      });
    } catch (error) {
      if (error instanceof RangeError && !error.message.includes('operation limit')) return null;
      throw error;
    } finally {
      sample = null;
      steps = baseline;
    }
  }
  function findRoot(equation, { name, guess }, ignored, bounds = []) {
    const residual = residualNode(equation);
    const options = {
      guess: realArgument(guess, ignored),
      lower: realArgument(bounds[0], ignored),
      upper: realArgument(bounds[1], ignored)
    };
    return numericalSolve(x => sampleAt([name], [x], [residual], ignored)?.[0] ?? NaN, options);
  }

  function solveCall(name, args, ignored) {
    if (args.length < 2) throw new TypeError('Supply an equation and a variable.');
    const equations = splitEquations(args[0]);
    const rawVariables = args.length === 2 && args[1].type === 'list' ? args[1].items : args.slice(1);
    const specs = rawVariables.map(node => variableSpec(node, name !== 'linsolve'));
    const names = new Set(specs.map(spec => spec.name));
    if (names.size !== specs.length || !names.size) throw new TypeError('Use distinct solution variables.');
    if (name === 'solve' && specs.length > 1 && specs.some(spec => spec.guess)) {
      if (specs.length > 8 || equations.length !== specs.length) {
        throw new RangeError('Numerical systems require equally many equations and variables, up to eight.');
      }
      const residuals = equations.map(residualNode);
      const point = specs.map(spec => realArgument(spec.guess, ignored) ?? 0);
      const found = numericalSystem(x => sampleAt([...names], x, residuals, ignored), point);
      if (!found) return { type: 'string', value: 'no solution found' };
      return specs.map((spec, i) => operation('=', symbol(spec.name), approximate(found[i])))
        .reduce((left, right) => logical('and', left, right));
    }
    const free = new Set([...ignored, ...names]);
    const values = equations.map(equation => visit(equation, free));
    if (name === 'linsolve' || values.length > 1 || specs.length > 1 || args[0].type === 'list') {
      if (specs.some(spec => spec.guess)) throw new TypeError('Initial guesses for systems are unsupported.');
      return linearSystem(values, [...names], name === 'linsolve');
    }
    const variable = symbol(specs[0].name);
    if (name === 'solve') {
      let suffix = 1;
      while (own(scope, 'n' + suffix) || new RegExp('\\bn' + suffix + '\\b', 'i').test(source)) suffix++;
      const elementary = isolateElementary(values[0], variable, settings, symbol('n' + suffix));
      if (elementary) return elementary;
    }
    let result;
    try {
      result = polynomialCommand(name, values[0], variable, [], solverSettings);
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
      if (!specs[0].guess && settings.mode === 'exact' && values[0].type === 'operation') return values[0];
      if (name !== 'solve' || values[0].type !== 'operation' || values[0].op !== '=') throw error;
      let root;
      try {
        root = findRoot(equations[0], specs[0], ignored);
      } catch (failure) {
        if (!(failure instanceof TypeError) || specs[0].guess) throw failure;
        root = null;
      }
      if (root !== null) {
        notice = 'Numerical search found one candidate. Other solutions may exist.';
        return operation('=', variable, approximate(root));
      }
      if (specs[0].guess) return { type: 'string', value: 'no solution found' };
      notice = 'No solution was resolved. The original equation is shown.';
      return values[0];
    }
    return result.type === 'list' ? result.items.reduce((left, right) => logical('or', left, right)) : result;
  }
  function visit(node, ignored = new Set()) {
    if (++steps > 512) throw new RangeError('Calculation exceeds the operation limit.');
    switch (node.type) {
      case 'number': return numberLiteral(node.value, settings.mode);
      case 'string': return { type: 'string', value: node.value };
      case 'name': {
        if (sample?.has(node.name)) return sample.get(node.name);
        if (ignored.has(node.name)) return symbol(node.name);
        if (node.name === 'ans' && ans) return ans;
        if (own(constants, node.name)) return constants[node.name];
        return scope[node.name] ?? symbol(node.name);
      }
      case 'list': return list(node.items.map(item => visit(item, ignored)));
      case 'matrix': return matrix(node.rows.map(row => row.map(item => visit(item, ignored))));
      case 'prefix': return node.op === '-' ? combine('*', exact(-1n), visit(node.arg, ignored)) : visit(node.arg, ignored);
      case 'postfix': {
        const value = visit(node.arg, ignored);
        return node.op === 'transpose' ? transposeMatrix(value) : factorial(integer(value));
      }
      case 'binary': {
        if (node.op === '|') {
          const { left, right } = node;
          if (left.type !== 'call' || left.name !== 'nsolve' || left.args.length !== 2 ||
              right.type !== 'binary' || right.op !== '≤' || right.left.type !== 'binary' || right.left.op !== '≤') {
            throw new TypeError('Use nSolve(equation, variable) | lower≤variable≤upper for an interval constraint.');
          }
          const variable = variableSpec(left.args[1], true);
          if (right.left.right.type !== 'name' || right.left.right.name !== variable.name) {
            throw new TypeError('The constraint must refer to the solution variable.');
          }
          return visit({ ...left, args: [...left.args, right.left.left, right.right] }, ignored);
        }
        const left = visit(node.left, ignored), right = visit(node.right, ignored);
        return ['and', 'or'].includes(node.op) ? logical(node.op, left, right) : combine(node.op, left, right);
      }
      case 'call': {
        const { name, args } = node;
        if (!own(commands, name)) throw new TypeError('Unknown command: ' + name + '.');
        if (commands[name] && !commands[name].includes(args.length)) throw new TypeError('Wrong number of arguments for ' + name + '.');
        if (['solve', 'csolve', 'linsolve'].includes(name)) return solveCall(name, args, ignored);
        if (name === 'nsolve') {
          const root = findRoot(args[0], variableSpec(args[1], true), ignored, args.slice(2));
          return root === null ? { type: 'string', value: 'no solution found' } : approximate(root);
        }
        if (own(polynomial, name)) {
          if (name === 'polyquotient' || name === 'polyremainder') {
            if (args[2] && !validVariable(args[2])) throw new TypeError('Expected a variable name.');
            const variable = args[2]?.name;
            const free = variable ? new Set([...ignored, variable]) : ignored;
            const [dividend, divisor] = args.slice(0, 2).map(arg => visit(arg, free));
            return polynomialCommand(name, dividend, variable ? symbol(variable) : inferVariable(dividend, divisor), [divisor], solverSettings);
          }
          if (args[1] && !validVariable(args[1])) throw new TypeError('Expected a variable name.');
          const ignore = args[1]?.name;
          const value = visit(args[0], ignore ? new Set([...ignored, ignore]) : ignored);
          if (['polyroots', 'cpolyroots'].includes(name) && !ignore && value.type !== 'list') {
            throw new TypeError('A polynomial expression requires a variable.');
          }
          return polynomialCommand(name, value, ignore ? symbol(ignore) : inferVariable(value), args.slice(2).map(item => visit(item, ignored)), solverSettings);
        }
        const values = args.map(item => visit(item, ignored));
        if (own(collectionCommands, name)) return calculateCollection(name, values, { approximate: approximating || Boolean(sample) });
        const resolved = (trigNames.has(name) || ['ln', 'log'].includes(name)) && (approximating || sample || values.some(item => item.type === 'approximate'))
          ? values.map(toApproximate) : values;
        return mathFunction(name, resolved, settings);
      }
      default: throw new TypeError('Storage is only supported at the top level.');
    }
  }
  const coerce = value => forceApproximate || settings.mode === 'approximate' ? toApproximate(value) : value;
  let result;
  for (const node of ast) {
    if (node.type === 'store') {
      if (own(constants, node.name) || own(commands, node.name) || node.name === 'ans') throw new TypeError('Reserved variable name.');
      if (Object.keys(scope).length >= 128 && !own(scope, node.name)) throw new RangeError('Variable limit reached.');
      result = coerce(visit(node.value));
      scope[node.name] = result;
    } else result = coerce(visit(node));
    if (JSON.stringify(result).length > 32768) throw new RangeError('Result exceeds the stored size limit.');
    const limitDepth = (value, depth) => {
      if (depth > 120) throw new RangeError('Result exceeds the nesting limit.');
      if (value.type === 'operation') {
        limitDepth(value.left, depth + 1);
        limitDepth(value.right, depth + 1);
      }
      for (const item of value.items ?? value.args ?? []) limitDepth(item, depth + 1);
      for (const row of value.rows ?? []) for (const item of row) limitDepth(item, depth + 1);
    };
    limitDepth(result, 0);
  }
  return { ast, result, variables: scope, notice };
}
