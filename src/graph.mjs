import { numericalIntegrate } from './calculus.mjs';
import { calculate } from './engine.mjs';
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
      const [body, ...extra] = parse(source);
      if (!body || extra.length || ['define', 'store', 'assign', 'defineCallable', 'statement'].includes(body.type)) continue;
      scope['f' + (i + 1)] = { type: 'callable', kind: 'func', params: ['x'], body };
    } catch { /* The plotting pass reports the invalid entry on its own row. */ }
  }
  return scope;
}

function graphExpression(source) {
  const [expression, ...extra] = parse(source);
  if (!expression || extra.length || ['define', 'store', 'assign', 'defineCallable', 'statement'].includes(expression.type)) {
    throw new TypeError('Enter one mathematical expression.');
  }
  return expression;
}

export function graphNumber(source, variables, settings) {
  const { result } = calculate({ source, variables, settings, forceApproximate: true }, [graphExpression(source)], true);
  if (!numeric(result) || !Number.isFinite(real(result))) throw new TypeError('Enter a finite real number for the graph.');
  return real(result);
}

export function validSlider(slider) {
  return slider && typeof slider.name === 'string' && /^[a-z][a-z0-9_]{0,23}$/.test(slider.name) &&
    !/^(x|e|i|pi|ans|f[1-8]|constructor|prototype|tostring|valueof|hasownproperty)$/.test(slider.name) &&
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
  const expression = graphExpression(source);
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
    const x = minimum + (maximum - minimum) * i / count;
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
    return left / 2 + right / 2;
  }
  const integrand = x => {
    const y = evaluateGraph(fn, x);
    return kind === 'area' ? Math.abs(y - evaluateGraph(other, x)) : y;
  };
  const result = numericalIntegrate(integrand, lower, upper);
  if (result.warning) throw new RangeError('Integral did not converge over these bounds.');
  return result.value;
}

export function analyzeGraph(kind, fn, other, lower, upper) {
  if (!['zero', 'intersection', 'minimum', 'maximum'].includes(kind) ||
      !Number.isFinite(lower) || !Number.isFinite(upper) || lower >= upper) {
    throw new RangeError('Use finite, increasing graph bounds and a supported analysis.');
  }
  if (kind === 'intersection' && !other) throw new TypeError('Select two functions.');
  const safe = f => x => evaluateGraph(f, x);
  const main = safe(fn);
  const comparison = other && safe(other);
  let x;
  if (kind === 'zero' || kind === 'intersection') {
    const residual = kind === 'zero' ? main : t => main(t) - comparison(t);
    const midpoint = (upper + lower) / 2;
    const values = [lower, midpoint, upper].map(residual);
    if (values.every(y => y === 0) && sampleGraph(residual, lower, upper, 17).every(point => point.y === 0)) {
      throw new RangeError('The functions coincide throughout the selected interval.');
    }
    x = numericalSolve(residual, { lower, upper, guess: midpoint });
    // Asymmetric samples can approach zero without evaluating it. A tangent
    // contact can also evade sign bracketing entirely.
    const roundoff = 4 * Number.EPSILON * Math.max(Math.abs(lower), Math.abs(upper));
    if (lower <= 0 && upper >= 0 &&
        (x === null || x !== 0 && Math.abs(x) <= roundoff && residual(x) !== 0) &&
        residual(0) === 0) x = 0;
  } else {
    const sign = kind === 'maximum' ? -1 : 1;
    const objective = t => sign * main(t);
    const samples = sampleGraph(objective, lower, upper, 256);
    const candidates = [];
    for (let i = 1; i < samples.length - 1; i++) {
      const [a, b, c] = samples.slice(i - 1, i + 2);
      if ([a.y, b.y, c.y].every(Number.isFinite) && b.y <= a.y && b.y <= c.y && (b.y < a.y || b.y < c.y)) {
        candidates.push([a, b, c]);
      }
    }
    candidates.sort((left, right) => left[1].y - right[1].y);
    const brackets = candidates.slice(0, 1);
    for (const [edge, neighbor] of [[samples[0], samples[1]], [samples.at(-1), samples.at(-2)]]) {
      if (edge.y < neighbor.y && Number.isFinite(edge.y) && Number.isFinite(neighbor.y)) {
        brackets.push([edge, edge, neighbor].toSorted((p, q) => p.x - q.x));
      }
    }
    for (const bracket of brackets) {
      let [a, , b] = bracket.map(point => point.x);
      for (let i = 0; i < 60; i++) {
        const c = a + (b - a) / 3, d = b - (b - a) / 3;
        if (objective(c) <= objective(d)) b = d;
        else a = c;
      }
      let point = a / 2 + b / 2;
      const sampled = bracket[1];
      if (sampled.x > lower && sampled.x < upper && sampled.y === objective(point)) point = sampled.x;
      const maxStep = (upper - lower) / 4096;
      // Floating-point evaluation can make a symmetric turning point look flat near zero.
      if (lower < 0 && upper > 0 && Math.abs(point) < maxStep / 10000 &&
          objective(0) <= objective(point) && objective(-maxStep) === objective(maxStep)) point = 0;
      const step = Math.min(maxStep, (point - lower) / 2, (upper - point) / 2);
      if (step <= 0 || point - step === point || point + step === point) continue;
      const center = objective(point);
      const sides = [point - step, point + step].map(objective);
      const neighborhoods = [point - 2 * step, point + 2 * step].map(objective);
      if (sides.every((y, i) => Number.isFinite(y) && y >= center &&
          neighborhoods[i] - y >= (y - center) / 8) && (x === undefined || center < objective(x))) x = point;
    }
  }
  const y = x == null ? NaN : main(x);
  if (!Number.isFinite(y)) {
    throw new RangeError('No ' + kind + ' found within these bounds.');
  }
  return { x: x === 0 ? 0 : x, y: kind === 'zero' || y === 0 ? 0 : y };
}

export function graphSnap(curves, point, w, xPerPixel, yPerPixel) {
  const left = Math.max(w.xMin, point.x - xPerPixel * 13), right = Math.min(w.xMax, point.x + xPerPixel * 13);
  if (left >= right) return null;
  const targets = [];
  const signsDiffer = (a, b) => Number.isFinite(a) && Number.isFinite(b) && (a === 0 || b === 0 || Math.sign(a) !== Math.sign(b));
  const contact = (curve, x) => evaluateGraph(curve.fn, x);
  const nearby = curves.filter(curve => [left, point.x, right].some(x => Math.abs(contact(curve, x) - point.y) < yPerPixel * 24));
  function find(kind, title, curve, other = null) {
    try { targets.push({ ...analyzeGraph(kind, curve.fn, other?.fn, left, right), title }); }
    catch { /* A sampling candidate can straddle a pole or fall just outside the viewport. */ }
  }
  for (const [index, curve] of nearby.entries()) {
    const a = contact(curve, left), b = contact(curve, point.x), c = contact(curve, right);
    if (signsDiffer(a, c)) find('zero', 'Zero', curve);
    if (Number.isFinite(b) && b <= a && b <= c) find('minimum', 'Minimum', curve);
    if (Number.isFinite(b) && b >= a && b >= c) find('maximum', 'Maximum', curve);
    for (const other of nearby.slice(index + 1)) {
      if (signsDiffer(a - contact(other, left), c - contact(other, right))) find('intersection', 'Intersection', curve, other);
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
