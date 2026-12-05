const opposite = (a, b) => (a < 0) !== (b < 0);
const midpoint = (a, b) => a / 2 + b / 2;

function bisect(fn, left, right) {
  const scale = Math.max(Math.abs(left.y), Math.abs(right.y));
  for (let step = 0; step < 180; step++) {
    const x = midpoint(left.x, right.x);
    if (x === left.x || x === right.x) break;
    const y = fn(x);
    if (!Number.isFinite(y)) return null;
    if (y === 0) return x;
    if (opposite(left.y, y)) right = { x, y };
    else left = { x, y };
  }
  const best = Math.abs(left.y) <= Math.abs(right.y) ? left : right;
  // Both sides must converge. A one-sided limit at a jump is not a root.
  return Math.max(Math.abs(left.y), Math.abs(right.y)) <= scale * 1e-8 ? best.x : null;
}

function improve(fn, start, lower, upper) {
  let current = start;
  for (let step = 0; step < 84; step++) {
    if (current.y === 0) return current.x;
    const h = Math.cbrt(Number.EPSILON) * Math.max(Math.abs(current.x), 1e-8);
    const a = Math.max(lower, current.x - h);
    const b = Math.min(upper, current.x + h);
    const fa = fn(a), fb = fn(b);
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) return null;
    const derivative = (fb / 2 - fa / 2) / (b / 2 - a / 2);
    if (!Number.isFinite(derivative) || derivative === 0) return null;
    const x = current.x - current.y / derivative;
    if (!Number.isFinite(x) || x < lower || x > upper) return null;
    const y = fn(x);
    if (!Number.isFinite(y)) return null;
    if (y === 0) return x;
    if (opposite(y, current.y)) {
      const next = { x, y };
      return x < current.x ? bisect(fn, next, current) : bisect(fn, current, next);
    }
    const distance = Math.abs(x - current.x);
    if (distance <= Number.EPSILON * 4 * Math.max(Math.abs(x), Number.MIN_VALUE)) {
      // Require an actual residual reduction even when the iterate stalls.
      return Math.abs(y) <= Math.abs(start.y) * 1e-12 ? x : null;
    }
    if (Math.abs(y) >= Math.abs(current.y)) return null;
    current = { x, y };
  }
  return null;
}

export function numericalSolve(residualAt, { guess, lower = -Infinity, upper = Infinity } = {}) {
  if (!(lower < upper) || (guess !== undefined && (!Number.isFinite(guess) || guess < lower || guess > upper))) {
    throw new RangeError('nSolve requires ordered bounds and a finite guess within the search interval.');
  }
  const start = guess ?? Math.max(lower, Math.min(0, upper));
  const points = new Map();
  const searchPoints = new Map();
  const sample = x => {
    if (!Number.isFinite(x) || x < lower || x > upper) return NaN;
    if (!points.has(x)) points.set(x, residualAt(x));
    return points.get(x);
  };
  const initial = sample(start);
  searchPoints.set(start, initial);
  if (Number.isFinite(initial)) {
    const nearGuess = improve(sample, { x: start, y: initial }, lower, upper);
    if (nearGuess !== null) return nearGuess;
  }
  const scan = x => {
    if (Number.isFinite(x) && x >= lower && x <= upper) searchPoints.set(x, sample(x));
  };
  for (const bound of [lower, upper]) scan(bound);
  if (Number.isFinite(lower) && Number.isFinite(upper)) {
    for (let i = 1; i < 128; i++) {
      const weight = i / 128;
      scan(lower * (1 - weight) + upper * weight);
    }
  } else {
    const base = Math.max(1, Math.abs(start)) / 32;
    for (let step = 0; step < 120; step++) {
      const delta = base * 1.6 ** (step - 24);
      scan(start - delta);
      scan(start + delta);
    }
  }
  // Newton's derivative probes are memoized, but must not replace the
  // wider search brackets that establish convergence at machine precision.
  const ordered = Array.from(searchPoints, ([x, y]) => ({ x, y })).sort((a, b) => a.x - b.x);
  const brackets = [];
  const refinements = [];
  for (const [index, point] of ordered.entries()) {
    const next = ordered[index + 1];
    if (!Number.isFinite(point.y)) continue;
    if (next && Number.isFinite(next.y) && opposite(point.y, next.y)) {
      brackets.push({ distance: Math.abs(midpoint(point.x, next.x) - start), run: () => bisect(sample, point, next) });
    }
    refinements.push({ distance: Math.abs(point.x - start), run: () => improve(sample, point, lower, upper) });
  }
  // Reserve trials for sign brackets even when the search samples densely around a flat starting point.
  const distance = (a, b) => a.distance - b.distance;
  const attempts = [...brackets.sort(distance).slice(0, 24), ...refinements.sort(distance).slice(0, 24)].sort(distance);
  for (const { run } of attempts) {
    const solution = run();
    if (solution !== null) return solution;
  }
  return null;
}
