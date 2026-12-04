import { numericalIntegrate } from './calculus.mjs';
import { calculate, commands } from './engine.mjs';
import { numericalSolve } from './numerical-solver.mjs';
import { approximate, numeric, real } from './numbers.mjs';
import { parse } from './parser.mjs';

export const graphWindow = { xMin: -10, xMax: 10, yMin: -6, yMax: 6 };
export const emptyGraph = () => ({ expressions: ['', ''], window: { ...graphWindow } });
export const defaultGraphDecimals = 3;
const graphFormats = new Map();

export function graphDisplay(number, decimals = defaultGraphDecimals) {
  if (!Number.isFinite(number)) return 'undef';
  if (!graphFormats.has(decimals)) {
    graphFormats.set(decimals, new Intl.NumberFormat('en-US', {
      useGrouping: false, maximumFractionDigits: decimals,
    }));
  }
  const text = graphFormats.get(decimals).format(number);
  return text === '-0' ? '0' : text;
}

// Bounds are evaluated from text. Preserve all digits even when labels round them.
export function graphInput(number) {
  const source = String(number);
  if (!source.includes('e')) return source;
  const [mantissa, exponent] = source.split('e');
  const sign = mantissa.startsWith('-') ? '-' : '';
  const [whole, fraction = ''] = mantissa.slice(sign.length).split('.');
  const digits = whole + fraction, decimal = whole.length + Number(exponent);
  if (decimal <= 0) return sign + '0.' + '0'.repeat(-decimal) + digits;
  if (decimal >= digits.length) return sign + digits + '0'.repeat(decimal - digits.length);
  return sign + digits.slice(0, decimal) + '.' + digits.slice(decimal);
}

export function validWindow(window) {
  return Object.keys(graphWindow).every(key => Number.isFinite(window?.[key]) && Math.abs(window[key]) <= 1e12) &&
    window.xMax - window.xMin >= 1e-9 && window.yMax - window.yMin >= 1e-9;
}

export function graphScope(expressions, variables) {
  const scope = { ...variables };
  for (const [i, source] of expressions.entries()) {
    if (!source.trim()) continue;
    try {
      const body = graphExpression(source, variables);
      scope['f' + (i + 1)] = { type: 'callable', kind: 'func', params: ['x'], body };
    } catch { /* The plotting pass reports the invalid entry on its own row. */ }
  }
  return scope;
}

function graphExpression(source, variables) {
  const expanded = variables === undefined ? source : source.replace(
    /"(?:[^"\\]|\\.)*(?:"|$)|[\p{L}_][\p{L}\p{M}\d_.]*/gu,
    (word, offset) => {
      const name = word.toLowerCase();
      const grouping = /^\s*\(/.test(source.slice(offset + word.length));
      if (!grouping && /^[a-wyz]x$/.test(name) && !Object.hasOwn(variables, name)) return word[0] + '*' + word[1];
      if (grouping && /^[a-z]$/.test(name) && !Object.hasOwn(commands, name) &&
          variables[name]?.type !== 'callable') return word + '*';
      return word;
    },
  );
  const [expression, ...extra] = parse(expanded);
  if (!expression || extra.length || ['define', 'store', 'assign', 'defineCallable', 'statement'].includes(expression.type)) {
    throw new TypeError('Enter one mathematical expression.');
  }
  return expression;
}

export function graphParameters(source, variables, settings) {
  const scope = { ...variables };
  delete scope.x;
  const expression = graphExpression(source, scope);
  const names = new Set();
  const visited = new Set();
  function collect(value, local) {
    if (!value || typeof value !== 'object') return;
    const { type, name } = value;
    if (['symbol', 'name'].includes(type) && validSliderName(name) &&
        !Object.hasOwn(scope, name) && !local.has(name)) names.add(name);
    if (type === 'call' && scope[name]?.type === 'callable' && !visited.has(name)) {
      visited.add(name);
      collect(scope[name].body, new Set(scope[name].params));
    }
    for (const child of Object.values(value)) collect(child, local);
  }
  try {
    const { result } = calculate({ source, variables: scope, settings }, [expression], true);
    collect(result, new Set());
  } catch (error) {
    // Functions such as floor and normPdf only evaluate with numeric arguments.
    if (!(error instanceof TypeError) || !/numeric.*argument/i.test(error.message)) throw error;
    collect(expression, new Set());
  }
  return [...names];
}

export function graphNumber(source, variables, settings) {
  const { result } = calculate({ source, variables, settings, forceApproximate: true }, [graphExpression(source)], true);
  if (!numeric(result) || !Number.isFinite(real(result))) throw new TypeError('Enter a finite real number for the graph.');
  return real(result);
}

const validSliderName = name => typeof name === 'string' && /^[a-z][a-z0-9_]{0,23}$/.test(name) &&
  !/^(x|e|i|pi|infinity|true|false|ans|f[1-8]|constructor|prototype|tostring|valueof|hasownproperty)$/.test(name);

export function validSlider(slider) {
  return slider && validSliderName(slider.name) &&
    ['minimum', 'maximum', 'step', 'value'].every(key => Number.isFinite(slider[key])) &&
    slider.minimum < slider.maximum && slider.step > 0 && slider.step <= slider.maximum - slider.minimum &&
    slider.value >= slider.minimum && slider.value <= slider.maximum;
}

export function zoomWindow(window, u, v, factor, horizontal = false) {
  const anchorX = window.xMin + u * (window.xMax - window.xMin);
  const anchorY = window.yMax - v * (window.yMax - window.yMin);
  const yScale = horizontal ? 1 : factor;
  return {
    xMin: anchorX + (window.xMin - anchorX) * factor,
    xMax: anchorX + (window.xMax - anchorX) * factor,
    yMin: anchorY + (window.yMin - anchorY) * yScale,
    yMax: anchorY + (window.yMax - anchorY) * yScale,
  };
}

export function graphFunction(source, variables, settings) {
  const expression = graphExpression(source, variables);
  const args = { source, forceApproximate: true, settings, variables: { ...variables } };
  return x => {
    args.variables.x = approximate(x);
    const { result } = calculate(args, [expression], true);
    if (!numeric(result) && result.type !== 'undef') throw new TypeError('The graph must evaluate to a real number in x.');
    return numeric(result) ? real(result) : NaN;
  };
}

export function sampleGraph(fn, minimum, maximum, count) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const fraction = i / count;
    const x = minimum * (1 - fraction) + maximum * fraction;
    return { x, y: evaluateGraph(fn, x) };
  });
}

export function evaluateGraph(fn, x) {
  try { return fn(x); }
  catch (error) {
    if (error instanceof RangeError && !error.message.includes('operation limit')) return NaN;
    throw error;
  }
}

export function graphMeasurement(kind, fn, other, lower, upper = lower) {
  if (!['slope', 'integral', 'area'].includes(kind)) throw new TypeError('Unsupported graph measurement.');
  if (kind === 'area' && !other) throw new TypeError('Select two functions.');
  if (!Number.isFinite(lower) || !Number.isFinite(upper) || upper < lower) throw new RangeError('Use finite, increasing graph bounds.');
  if (kind === 'slope') {
    const h = Math.pow(Number.EPSILON, 1 / 3) * Math.max(1, Math.abs(lower));
    const [a, b, c, d, e] = [-2, -1, 0, 1, 2].map(step => evaluateGraph(fn, lower + step * h));
    const left = (4 * (c - b) - (c - a)) / (2 * h);
    const right = (4 * (d - c) - (e - c)) / (2 * h);
    if (![left, right].every(Number.isFinite) || Math.abs(left - right) > 1e-5 * Math.max(1, Math.abs(left), Math.abs(right))) {
      throw new RangeError('No finite derivative at this point.');
    }
    return (8 * (d - b) - (e - a)) / (12 * h);
  }
  const integrand = x => {
    const y = evaluateGraph(fn, x);
    return kind === 'area' ? Math.abs(y - evaluateGraph(other, x)) : y;
  };
  const result = numericalIntegrate(integrand, lower, upper, 1e-8, kind === 'area' ? 24 : 16);
  if (result.warning) throw new RangeError('Integral did not converge over these bounds.');
  return result.value;
}

function graphRoot(residual, lower, upper) {
  const midpoint = lower / 2 + upper / 2;
  const tolerance = 8 * Number.EPSILON * Math.max(Math.abs(lower), Math.abs(upper), upper - lower);
  const origin = lower <= 0 && 0 <= upper ? residual(0) : null;
  const solve = (a, b) => numericalSolve(residual, { lower: a, upper: b, guess: a / 2 + b / 2 });
  const holeNear = x => {
    if (x === null) return null;
    const nearby = Math.abs(x) <= tolerance && origin !== null ? 0 : Number(x.toPrecision(15));
    if (nearby < lower || nearby > upper || Number.isFinite(residual(nearby))) return null;
    // A rounded plateau next to a hole can compare equal at several adjacent inputs.
    const step = 16 * Number.EPSILON * Math.abs(x);
    return residual(x) !== 0 || residual(x - step) === 0 && residual(x + step) === 0 ? nearby : null;
  };
  let x = solve(lower, upper);
  if (origin === 0 && (x === null || Math.abs(x) <= tolerance && residual(x) !== 0)) return 0;
  const hole = holeNear(x);
  if (hole !== null) {
    // Remove the undefined point and its numerical uncertainty from the search.
    const intervals = [[lower, hole - tolerance], [hole + tolerance, upper]];
    const roots = intervals.filter(([a, b]) => a < b).map(([a, b]) => solve(a, b))
      .filter(root => root !== null && holeNear(root) === null);
    x = roots.sort((a, b) => Math.abs(a - midpoint) - Math.abs(b - midpoint))[0] ?? null;
  }
  if (x === null) {
    // A repeated root can touch zero too flatly for sign bracketing or Newton updates.
    const tangent = graphExtremum(t => Math.abs(residual(t)), lower, upper);
    if (tangent !== null && residual(tangent) === 0 && holeNear(tangent) === null) return tangent;
  }
  return x;
}

function graphExtremum(objective, lower, upper) {
  const samples = sampleGraph(objective, lower, upper, 256);
  const candidates = [];
  for (const [i, sample] of samples.entries()) {
    const previous = samples[i - 1], next = samples[i + 1];
    const neighbors = [previous, next].filter(Boolean);
    if (Number.isFinite(sample.y) && neighbors.every(point => Number.isFinite(point.y) && sample.y <= point.y)
        && neighbors.some(point => sample.y < point.y)) {
      candidates.push({ left: previous?.x ?? lower, right: next?.x ?? upper, sample });
    }
  }
  candidates.sort((a, b) => a.sample.y - b.sample.y);
  const probe = (upper - lower) / 4096;
  const precision = 8 * Number.EPSILON * (upper - lower);
  for (const { left, right, sample } of candidates.slice(0, 24)) {
    let a = left, b = right;
    for (let i = 0; i < 80; i++) {
      const c = a + (b - a) / 3, d = b - (b - a) / 3;
      if (c === a || d === b || c >= d) break;
      const first = objective(c), second = objective(d);
      if (!Number.isFinite(first) || !Number.isFinite(second)) break;
      if (first <= second) b = d;
      if (second <= first) a = c;
    }
    let x = a / 2 + b / 2;
    if (left <= 0 && 0 <= right && Math.abs(x) <= probe / 10000 && objective(0) <= objective(x) &&
        objective(-probe) === objective(probe)) x = 0;
    else if (sample.x >= a && sample.x <= b && sample.y <= objective(x)) x = sample.x;
    for (const digits of [8, 12, 15]) {
      const rounded = Number(x.toPrecision(digits));
      if (lower < rounded && rounded < upper && Math.abs(rounded - x) <= precision &&
          objective(rounded) < objective(x)) x = rounded;
    }
    const step = Math.min(probe, (x - lower) / 2, (upper - x) / 2);
    if (!(step > 0)) continue;
    const center = objective(x);
    const sides = [x - step, x + step].map(objective);
    const outside = [x - 2 * step, x + 2 * step].map(objective);
    if (sides.every((y, i) => Number.isFinite(y) && Number.isFinite(outside[i]) &&
        y >= center && outside[i] >= y && outside[i] > center)) return x;
  }
  return null;
}

function graphInflection(fn, lower, upper) {
  const span = upper - lower;
  const step = Math.min(span / 128, Math.max(span / 4096, Math.sqrt(Number.EPSILON) * Math.max(Math.abs(lower), Math.abs(upper))));
  const bend = x => {
    const [a, b, c] = [x - step, x, x + step].map(fn);
    if (![a, b, c].every(Number.isFinite)) return NaN;
    const change = (a - b) + (c - b);
    const roundoff = 16 * Number.EPSILON * Math.max(Math.abs(a), Math.abs(b), Math.abs(c));
    return Math.abs(change) <= roundoff ? 0 : change;
  };
  const brackets = [];
  let previous;
  for (const point of sampleGraph(bend, lower, upper, 160)) {
    if (!Number.isFinite(point.y)) { previous = undefined; continue; }
    if (!point.y) continue;
    if (previous && Math.sign(previous.y) !== Math.sign(point.y)) brackets.push([previous.x, point.x]);
    previous = point;
  }
  const center = lower / 2 + upper / 2;
  const distance = ([a, b]) => Math.abs(a / 2 + b / 2 - center);
  for (const [a, b] of brackets.sort((left, right) => distance(left) - distance(right))) {
    let x = graphRoot(bend, a, b);
    if (x === null || !(x > lower && x < upper)) continue;
    if (a <= 0 && b >= 0 && Math.abs(x) <= 128 * Number.EPSILON * span && bend(0) === 0) x = 0;
    const y = fn(x);
    const spread = radius => Math.max(Math.abs(fn(x - radius) - y), Math.abs(fn(x + radius) - y));
    const close = spread(step / 2), wide = spread(2 * step);
    // Across a jump or a pole the nearby values fail to close in on a single point.
    if (Number.isFinite(wide) && close < wide * 0.8) return x;
  }
  return null;
}

export function analyzeGraph(kind, fn, other, lower, upper) {
  if (!['zero', 'intersection', 'minimum', 'maximum', 'inflection'].includes(kind) ||
      !Number.isFinite(lower) || !Number.isFinite(upper - lower) || lower >= upper) {
    throw new RangeError('Use finite, increasing graph bounds and a supported analysis.');
  }
  if (kind === 'intersection' && !other) throw new TypeError('Select two functions.');
  const safe = f => x => evaluateGraph(f, x);
  const main = safe(fn);
  const comparison = other && safe(other);
  let x;
  if (kind === 'zero' || kind === 'intersection') {
    const residual = kind === 'zero' ? main : t => main(t) - comparison(t);
    const midpoint = lower / 2 + upper / 2;
    const values = [lower, midpoint, upper].map(residual);
    if (values.every(y => y === 0 || !Number.isFinite(y))) {
      const finite = sampleGraph(residual, lower, upper, 17).filter(point => Number.isFinite(point.y));
      if (finite.length > 1 && finite.every(point => point.y === 0)) {
        throw new RangeError('The functions coincide throughout the selected interval.');
      }
    }
    x = graphRoot(residual, lower, upper);
  } else if (kind === 'inflection') {
    x = graphInflection(main, lower, upper);
  } else {
    const sign = kind === 'maximum' ? -1 : 1;
    x = graphExtremum(t => sign * main(t), lower, upper);
  }
  if (Object.is(x, -0)) x = 0;
  const y = x === null ? NaN : main(x);
  const otherY = kind === 'intersection' && x !== null ? comparison(x) : y;
  if (!Number.isFinite(y) || !Number.isFinite(otherY)) {
    throw new RangeError('No ' + kind + ' found within these bounds.');
  }
  if (kind === 'zero' || y === 0 || otherY === 0) return { x, y: 0 };
  return { x, y: kind === 'intersection' && y !== otherY ? y / 2 + otherY / 2 : y };
}

export function graphSnap(curves, point, w, xPerPixel, yPerPixel) {
  const left = Math.max(w.xMin, point.x - xPerPixel * 13), right = Math.min(w.xMax, point.x + xPerPixel * 13);
  if (left >= right) return null;
  const targets = [];
  const signsDiffer = (a, b) => Number.isFinite(a) && Number.isFinite(b) && (a === 0 || b === 0 || Math.sign(a) !== Math.sign(b));
  const nearRoot = (a, b, c) => signsDiffer(a, c) || Math.abs(b) < Math.min(Math.abs(a), Math.abs(c));
  const contact = (curve, x) => evaluateGraph(curve.fn, x);
  const nearby = curves.filter(curve => [left, point.x, right].some(x => Math.abs(contact(curve, x) - point.y) < yPerPixel * 24));
  function find(kind, title, curve, other = null) {
    try { targets.push({ ...analyzeGraph(kind, curve.fn, other?.fn, left, right), title }); }
    catch { /* A sampling candidate can straddle a pole or fall just outside the viewport. */ }
  }
  for (const [index, curve] of nearby.entries()) {
    const a = contact(curve, left), b = contact(curve, point.x), c = contact(curve, right);
    if (nearRoot(a, b, c)) find('zero', 'Zero', curve);
    if (Number.isFinite(b) && b <= a && b <= c) find('minimum', 'Minimum', curve);
    if (Number.isFinite(b) && b >= a && b >= c) find('maximum', 'Maximum', curve);
    for (const other of nearby.slice(index + 1)) {
      if (nearRoot(a - contact(other, left), b - contact(other, point.x), c - contact(other, right))) {
        find('intersection', 'Intersection', curve, other);
      }
    }
    for (let i = 1; i < curve.samples.length; i++) {
      const p = curve.samples[i - 1], q = curve.samples[i];
      if (q.x < left) continue;
      if (p.x > right) break;
      if (Number.isFinite(p.y) === Number.isFinite(q.y)) continue;
      let inside = Number.isFinite(p.y) ? p.x : q.x;
      let outside = Number.isFinite(p.y) ? q.x : p.x;
      for (let step = 0; step < 20; step++) {
        const middle = (inside + outside) / 2;
        if (Number.isFinite(contact(curve, middle))) inside = middle;
        else outside = middle;
      }
      targets.push({ x: inside, y: contact(curve, inside), title: 'Endpoint' });
    }
  }
  const distance = target => Math.hypot((target.x - point.x) / xPerPixel, (target.y - point.y) / yPerPixel);
  return targets.filter(target => distance(target) <= 13)
    .sort((a, b) => {
      const gap = distance(a) - distance(b);
      if (Math.abs(gap) > 1) return gap;
      return Number(b.title === 'Intersection') - Number(a.title === 'Intersection') || gap;
    })[0] ?? null;
}
