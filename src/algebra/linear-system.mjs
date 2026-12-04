import { exact } from '../core/numbers.mjs';
import { combine, list, operation, symbol, truth, zero } from '../core/values.mjs';

const zeroValue = exact(0n);
const unit = exact(1n);
const negative = value => combine('-', zeroValue, value);

function linearTerms(value, variables) {
  const fieldCount = variables.length + 1;
  const constant = value => [value, ...Array(variables.length).fill(zeroValue)];
  const fixed = terms => terms.slice(1).every(zero);
  if (value.type === 'exact') return constant(value);
  if (value.type === 'symbol') {
    const index = variables.indexOf(value.name);
    if (index >= 0) return Array.from({ length: fieldCount }, (_, i) => i === index + 1 ? unit : zeroValue);
  }
  if (value.type === 'operation') {
    const { op } = value;
    const a = linearTerms(value.left, variables);
    const b = linearTerms(value.right, variables);
    if (op === '+' || op === '-') return a.map((item, i) => combine(op, item, b[i]));
    if (op === '*' && fixed(a)) return b.map(item => combine('*', item, a[0]));
    if (op === '*' && fixed(b)) return a.map(item => combine('*', item, b[0]));
    if (op === '/' && fixed(b)) return a.map(item => combine('/', item, b[0]));
  }
  throw new TypeError('Expected a linear equation with exact rational coefficients.');
}

export function linearSystem(equations, variables, asList) {
  const size = variables.length;
  if (size === 0 || size > 12 || equations.length === 0 || equations.length > 12) {
    throw new RangeError('Linear systems support up to 12 equations and 12 variables.');
  }
  if (!asList && size !== equations.length) throw new TypeError('Supply one variable for each equation.');
  const rows = equations.map(equation => {
    if (equation.type === 'boolean') return [...Array(size).fill(zeroValue), equation.value ? zeroValue : unit];
    if (equation.type !== 'operation' || equation.op !== '=') throw new TypeError('Expected a system of equations.');
    const residual = combine('-', equation.left, equation.right);
    const [constant, ...coefficients] = linearTerms(residual, variables);
    return [...coefficients, negative(constant)];
  });

  const pivots = [];
  for (let column = 0; column < size && pivots.length < rows.length; column++) {
    const rank = pivots.length;
    const pivot = rows.findIndex((row, index) => index >= rank && !zero(row[column]));
    if (pivot < 0) continue;
    [rows[pivot], rows[rank]] = [rows[rank], rows[pivot]];
    const scale = rows[rank][column];
    rows[rank] = rows[rank].map(item => combine('/', item, scale));
    for (const [i, row] of rows.entries()) {
      if (i === rank || zero(row[column])) continue;
      rows[i] = row.map((item, j) => combine('-', item, combine('*', row[column], rows[rank][j])));
    }
    pivots.push(column);
  }
  if (rows.some(row => row.slice(0, size).every(zero) && !zero(row[size]))) {
    if (asList) throw new TypeError('The system has no solution.');
    return truth(false);
  }
  if (asList && pivots.length !== size) throw new TypeError('The system has no unique solution.');
  if (asList) return list(rows.slice(0, size).map(row => row[size]));
  const solution = pivots.map((column, index) => {
    const row = rows[index];
    let result = row[size];
    for (const [i, name] of variables.entries()) {
      if (!pivots.includes(i) && !zero(row[i])) result = combine('-', result, combine('*', row[i], symbol(name)));
    }
    return operation('=', symbol(variables[column]), result);
  });
  return solution.reduce((previous, next) => previous ? operation('and', previous, next) : next, null) ?? truth(true);
}

export function splitEquations(node) {
  if (node.type === 'list') return node.items;
  if (node.type === 'call' && node.name === 'system') return node.args;
  if (node.type === 'binary' && node.op === 'and') {
    const ordered = [];
    const collect = entry => {
      if (entry.type === 'binary' && entry.op === 'and') {
        collect(entry.left);
        collect(entry.right);
      } else ordered.push(entry);
    };
    collect(node);
    return ordered;
  }
  return [node];
}
