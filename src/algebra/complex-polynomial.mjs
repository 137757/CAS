import { derivative, polynomialGcd, polynomialQuotient } from './integer-polynomial.mjs';

const add = ([ar, ai], [br, bi]) => [ar + br, ai + bi];
const subtract = ([ar, ai], [br, bi]) => [ar - br, ai - bi];
const multiply = ([ar, ai], [br, bi]) => [ar * br - ai * bi, ar * bi + ai * br];
const magnitude = ([r, i]) => Math.hypot(r, i);
function divide([ar, ai], [br, bi]) {
  const scale = Math.hypot(br, bi);
  const r = br / scale;
  const i = bi / scale;
  return [(ar * r + ai * i) / scale, (ai * r - ar * i) / scale];
}
function logAbs(n) {
  const positive = n < 0n ? -n : n;
  if (!positive) return -Infinity;
  const bits = positive.toString(2).length;
  const shift = Math.max(0, bits - 53);
  return Math.log(Number(positive >> BigInt(shift))) + shift * Math.LN2;
}
function evaluate(coefficients, at) {
  let p = [1, 0], slope = [0, 0], scale = 1;
  const radius = magnitude(at);
  for (let index = coefficients.length - 2; index >= 0; index--) {
    const coefficient = coefficients[index];
    slope = add(multiply(slope, at), p);
    p = add(multiply(p, at), [coefficient, 0]);
    scale = radius * scale + Math.abs(coefficient);
  }
  return { p, slope, scale };
}

export function approximateComplexRoots(input) {
  const squareFree = polynomialQuotient(input, polynomialGcd(input, derivative(input)));
  const degree = squareFree.length - 1;
  const lead = squareFree.at(-1);
  const leadingLog = logAbs(lead);
  const logs = squareFree.map(n => logAbs(n) - leadingLog);
  // Normalize x = scale · z so the largest monic coefficient, measured
  // in units of z's degree, is one.
  const scaleLog = Math.max(...logs.slice(0, degree).map((log, index) => log / (degree - index)));
  const scale = Math.exp(scaleLog);
  if (!Number.isFinite(scale) || scale === 0) throw new RangeError('Complex roots are outside the finite number range.');
  const coefficients = logs.map((log, index) => {
    const sign = (squareFree[index] < 0n) === (lead < 0n) ? 1 : -1;
    return sign * Math.exp(log - (degree - index) * scaleLog);
  });
  const target = 3e-13;
  let roots = Array.from({ length: degree }, (_, index) => {
    const angle = 2 * Math.PI * (index + 0.217) / degree;
    return [1.1 * Math.cos(angle), 1.1 * Math.sin(angle)];
  });
  let converged = false;
  for (let iteration = 0; iteration < 256; iteration++) {
    converged = true;
    roots = roots.map((root, index) => {
      const { p, slope, scale: residualScale } = evaluate(coefficients, root);
      if (magnitude(p) === 0) return root;
      const newton = divide(p, slope);
      let interaction = [0, 0];
      for (const [otherIndex, other] of roots.entries()) {
        if (index === otherIndex) continue;
        interaction = add(interaction, divide([1, 0], subtract(root, other)));
      }
      const step = divide(newton, subtract([1, 0], multiply(newton, interaction)));
      if (magnitude(step) > target * Math.max(magnitude(root), Number.MIN_VALUE) ||
          magnitude(p) > target * residualScale) converged = false;
      return subtract(root, step);
    });
    if (roots.some(root => root.some(component => !Number.isFinite(component)))) return null;
    if (converged) break;
  }
  if (!converged) return null;
  if (roots.some((root, index) => roots.slice(index + 1).some(other => (
    magnitude(subtract(root, other)) <= target * Math.max(magnitude(root), magnitude(other), Number.MIN_VALUE)
  )))) return null;
  return roots.map(([re, im]) => {
    const projected = evaluate(coefficients, [re, 0]);
    if (Math.abs(im) <= target * Math.abs(re) &&
        magnitude(projected.p) <= target * projected.scale) im = 0;
    return [re * scale, im * scale];
  });
}
