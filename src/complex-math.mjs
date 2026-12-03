import { approximate, exact, numeric, real } from './numbers.mjs';
import { angleScale, trig } from './numeric-functions.mjs';
import { complexParts, constant, list, makeComplex, operation, polarValue, squareRoot, zero } from './values.mjs';
import { matrix } from './collections.mjs';

const zeroVal = exact(0n), oneVal = exact(1n), minusOne = exact(-1n);

export function cAdd([ar, ai], [br, bi]) { return [ar + br, ai + bi]; }
export function cSub([ar, ai], [br, bi]) { return [ar - br, ai - bi]; }
export function cMul([ar, ai], [br, bi]) { return [ar * br - ai * bi, ar * bi + ai * br]; }
export function cDiv([ar, ai], [br, bi]) {
  const denom = br * br + bi * bi;
  if (denom === 0) throw new RangeError('Division by zero.');
  return [(ar * br + ai * bi) / denom, (ai * br - ar * bi) / denom];
}

export function cSqrt([a, b]) {
  const r = Math.hypot(a, b);
  const re = Math.sqrt((r + a) / 2);
  const im = (b < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (r - a) / 2));
  return [re, im];
}

export function cExp([a, b]) {
  const ea = Math.exp(a);
  return [ea * Math.cos(b), ea * Math.sin(b)];
}

export function cLn([a, b]) {
  if (a === 0 && b === 0) throw new RangeError('Logarithm is undefined at 0.');
  return [Math.log(Math.hypot(a, b)), Math.atan2(b, a)];
}

export function cPow([a, b], [c, d]) {
  if (a === 0 && b === 0) {
    if (d === 0 && c > 0) return [0, 0];
    if (d === 0 && c === 0) return [1, 0];
    throw new RangeError('Undefined operation.');
  }
  return cExp(cMul(cLn([a, b]), [c, d]));
}

export function cSin([a, b]) { return [Math.sin(a) * Math.cosh(b), Math.cos(a) * Math.sinh(b)]; }
export function cCos([a, b]) { return [Math.cos(a) * Math.cosh(b), -Math.sin(a) * Math.sinh(b)]; }
export function cTan(z) { return cDiv(cSin(z), cCos(z)); }
export function cSinh([a, b]) { return [Math.sinh(a) * Math.cos(b), Math.cosh(a) * Math.sin(b)]; }
export function cCosh([a, b]) { return [Math.cosh(a) * Math.cos(b), Math.sinh(a) * Math.sin(b)]; }
export function cTanh(z) { return cDiv(cSinh(z), cCosh(z)); }

export function cAsin(z) {
  const iz = cMul([0, 1], z);
  const root = cSqrt(cSub([1, 0], cMul(z, z)));
  const ln = cLn(cAdd(iz, root));
  return cMul([0, -1], ln);
}

export function cAcos(z) {
  const a = cAsin(z);
  return [Math.PI / 2 - a[0], -a[1]];
}

export function cAtan(z) {
  const num = cAdd([1, 0], cMul([0, 1], z));
  const den = cSub([1, 0], cMul([0, 1], z));
  return cMul([0, -0.5], cLn(cDiv(num, den)));
}

export function cAsinh(z) {
  return cLn(cAdd(z, cSqrt(cAdd(cMul(z, z), [1, 0]))));
}

export function cAcosh(z) {
  const r1 = cSqrt(cAdd(z, [1, 0]));
  const r2 = cSqrt(cSub(z, [1, 0]));
  return cLn(cAdd(z, cMul(r1, r2)));
}

export function cAtanh(z) {
  return cMul([0.5, 0], cLn(cDiv(cAdd([1, 0], z), cSub([1, 0], z))));
}

export function evalComplexTrig(name, z, angle) {
  const scale = angleScale(angle);
  const scaled = ['sin', 'cos', 'tan', 'csc', 'sec', 'cot'].includes(name) ? [z[0] * scale, z[1] * scale] : z;
  let out;
  switch (name) {
    case 'sin': out = cSin(scaled); break;
    case 'cos': out = cCos(scaled); break;
    case 'tan': out = cTan(scaled); break;
    case 'csc': out = cDiv([1, 0], cSin(scaled)); break;
    case 'sec': out = cDiv([1, 0], cCos(scaled)); break;
    case 'cot': out = cDiv(cCos(scaled), cSin(scaled)); break;
    case 'sinh': out = cSinh(z); break;
    case 'cosh': out = cCosh(z); break;
    case 'tanh': out = cTanh(z); break;
    case 'csch': out = cDiv([1, 0], cSinh(z)); break;
    case 'sech': out = cDiv([1, 0], cCosh(z)); break;
    case 'coth': out = cDiv(cCosh(z), cSinh(z)); break;
    case 'arcsin': out = cAsin(z); break;
    case 'arccos': out = cAcos(z); break;
    case 'arctan': out = cAtan(z); break;
    case 'arccsc': out = cAsin(cDiv([1, 0], z)); break;
    case 'arcsec': out = cAcos(cDiv([1, 0], z)); break;
    case 'arccot': out = cAtan(cDiv([1, 0], z)); break;
    case 'arcsinh': out = cAsinh(z); break;
    case 'arccosh': out = cAcosh(z); break;
    case 'arctanh': out = cAtanh(z); break;
    case 'arccsch': out = cAsinh(cDiv([1, 0], z)); break;
    case 'arcsech': out = cAcosh(cDiv([1, 0], z)); break;
    case 'arccoth': out = cAtanh(cDiv([1, 0], z)); break;
    default: return null;
  }
  if (['arcsin', 'arccos', 'arctan', 'arccsc', 'arcsec', 'arccot'].includes(name)) {
    out = [out[0] / scale, out[1] / scale];
  }
  return out;
}

export function complexFromPair([re, im]) {
  const cleanIm = Math.abs(im) <= 1e-15 * Math.max(1, Math.abs(re)) ? 0 : im;
  const cleanRe = Math.abs(re) <= 1e-15 * Math.max(1, Math.abs(im)) ? 0 : re;
  return makeComplex(approximate(cleanRe), approximate(cleanIm));
}

// Match rational multiples of pi: k * pi / m
function rationalPiMultiple(val) {
  if (val.type === 'constant' && val.name === 'pi') return exact(1n);
  if (val.type === 'operation') {
    if (val.op === '*' && numeric(val.left) && val.left.type === 'exact' && val.right.type === 'constant' && val.right.name === 'pi') {
      return val.left;
    }
    if (val.op === '*' && val.left.type === 'constant' && val.left.name === 'pi' && numeric(val.right) && val.right.type === 'exact') {
      return val.right;
    }
    if (val.op === '/' && val.right.type === 'exact') {
      const top = rationalPiMultiple(val.left);
      if (top) return exact(BigInt(top.n) * BigInt(val.right.d), BigInt(top.d) * BigInt(val.right.n));
    }
  }
  return null;
}

function exactTrigOnPiMultiple(name, k) {
  // Normalize k in rational multiples of pi: compute (n mod 2d) / d
  const d = BigInt(k.d);
  if (d > 12n || !['sin', 'cos', 'tan', 'csc', 'sec', 'cot'].includes(name)) return null;
  const twoD = 2n * d;
  const n = ((BigInt(k.n) % twoD) + twoD) % twoD;
  // Express angle in twelfths of pi when possible (d divides 6 -> denominator 1, 2, 3, 4, 6)
  if (12n % d !== 0n) return null;
  const idx = Number(n * (12n / d)); // 0..23 representing idx * pi / 12
  // Exact values at multiples of pi/6 and pi/4 (idx even or idx % 3 === 0)
  if (idx % 2 !== 0 && idx % 3 !== 0) return null;
  const s2 = squareRoot(exact(2n)), s3 = squareRoot(exact(3n));
  const half = exact(1n, 2n);
  const sinTable = {
    0: zeroVal, 2: half, 3: operation('/', s2, exact(2n)), 4: operation('/', s3, exact(2n)), 6: oneVal,
    8: operation('/', s3, exact(2n)), 9: operation('/', s2, exact(2n)), 10: half, 12: zeroVal,
    14: exact(-1n, 2n), 15: operation('/', operation('*', minusOne, s2), exact(2n)),
    16: operation('/', operation('*', minusOne, s3), exact(2n)), 18: minusOne,
    20: operation('/', operation('*', minusOne, s3), exact(2n)),
    21: operation('/', operation('*', minusOne, s2), exact(2n)), 22: exact(-1n, 2n),
  };
  const cosIdx = (idx + 6) % 24;
  const sinV = sinTable[idx];
  const cosV = sinTable[cosIdx];
  if (!sinV || !cosV) return null;
  if (name === 'sin') return sinV;
  if (name === 'cos') return cosV;
  if (name === 'tan') {
    if (zero(cosV)) throw new RangeError('Tangent is undefined at this angle.');
    if (zero(sinV)) return zeroVal;
    if (idx % 6 === 3) return (idx === 3 || idx === 15) ? oneVal : minusOne;
    if (idx % 12 === 2 || idx % 12 === 10) return idx === 2 || idx === 14 ? operation('/', oneVal, s3) : operation('*', minusOne, operation('/', oneVal, s3));
    return idx === 4 || idx === 16 ? s3 : operation('*', minusOne, s3);
  }
  if (name === 'cot') {
    if (zero(sinV)) throw new RangeError('Cotangent is undefined at this angle.');
    if (zero(cosV)) return zeroVal;
    if (idx % 6 === 3) return (idx === 3 || idx === 15) ? oneVal : minusOne;
    if (idx % 12 === 4 || idx % 12 === 8) return idx === 4 || idx === 16 ? operation('/', oneVal, s3) : operation('*', minusOne, operation('/', oneVal, s3));
    return idx === 2 || idx === 14 ? s3 : operation('*', minusOne, s3);
  }
  if (name === 'csc') {
    if (zero(sinV)) throw new RangeError('Cosecant is undefined at this angle.');
    if (one(sinV)) return oneVal;
    if (sinV.type === 'exact' && sinV.n === '-1' && sinV.d === '1') return minusOne;
    if (sinV.type === 'exact') return exact(BigInt(sinV.d), BigInt(sinV.n));
    return null;
  }
  if (name === 'sec') {
    if (zero(cosV)) throw new RangeError('Secant is undefined at this angle.');
    if (one(cosV)) return oneVal;
    if (cosV.type === 'exact' && cosV.n === '-1' && cosV.d === '1') return minusOne;
    if (cosV.type === 'exact') return exact(BigInt(cosV.d), BigInt(cosV.n));
    return null;
  }
  return null;
}

export function tryExactSymbolicTrig(name, arg, settings) {
  if (settings.angle === 'radian') {
    const k = rationalPiMultiple(arg);
    if (k) {
      const exactVal = exactTrigOnPiMultiple(name, k);
      if (exactVal) return exactVal;
    }
  }
  // Exact inverse trig on pi-related values? Check 0, +-1, +-1/2 handled in numeric-functions.
  return null;
}

export function mapListOrMatrix(value, fn) {
  if (value.type === 'list') return list(value.items.map(item => mapListOrMatrix(item, fn)));
  if (value.type === 'matrix') return matrix(value.rows.map(row => row.map(cell => mapListOrMatrix(cell, fn))));
  return fn(value);
}

function isComplexMarkedSymbol(node) {
  return node?.type === 'symbol' && node.name.endsWith('_');
}

export function realPart(value) {
  return mapListOrMatrix(value, item => {
    const c = complexParts(item);
    if (c) return c.re;
    if (item.type === 'symbol' && !isComplexMarkedSymbol(item)) return item;
    if (item.type === 'constant') return item.name === 'i' ? zeroVal : item;
    if (item.type === 'operation' && item.op === '+') return operation('+', realPart(item.left), realPart(item.right));
    if (item.type === 'operation' && item.op === '-') return operation('-', realPart(item.left), realPart(item.right));
    return { type: 'function', name: 'real', args: [item] };
  });
}

export function imagPart(value) {
  return mapListOrMatrix(value, item => {
    const c = complexParts(item);
    if (c) return c.im;
    if (item.type === 'symbol' && !isComplexMarkedSymbol(item)) return zeroVal;
    if (item.type === 'constant') return item.name === 'i' ? oneVal : zeroVal;
    if (item.type === 'operation' && item.op === '+') return operation('+', imagPart(item.left), imagPart(item.right));
    if (item.type === 'operation' && item.op === '-') return operation('-', imagPart(item.left), imagPart(item.right));
    return { type: 'function', name: 'imag', args: [item] };
  });
}

export function conjugateValue(value) {
  return mapListOrMatrix(value, item => {
    const c = complexParts(item);
    if (c) return makeComplex(c.re, operation('*', minusOne, c.im));
    if (item.type === 'symbol' && !isComplexMarkedSymbol(item)) return item;
    if (item.type === 'constant') return item.name === 'i' ? operation('*', minusOne, constant('i')) : item;
    if (item.type === 'operation' && ['+', '-', '*', '/'].includes(item.op)) {
      return operation(item.op, conjugateValue(item.left), conjugateValue(item.right));
    }
    return { type: 'function', name: 'conj', args: [item] };
  });
}

export function complexAngle(value, settings) {
  return mapListOrMatrix(value, item => {
    const c = complexParts(item);
    if (c) {
      const re = real(c.re), im = real(c.im);
      if (re === 0 && im === 0) return zeroVal;
      const scale = angleScale(settings.angle);
      if (im === 0 && re > 0) return zeroVal;
      if (im === 0 && re < 0 && item.type === 'exact') {
        if (settings.angle === 'degree') return exact(180n);
        if (settings.angle === 'gradian') return exact(200n);
        return constant('pi');
      }
      if (re === 0 && item.type === 'operation' || (re === 0 && item.type === 'constant' && item.name === 'i')) {
        if (c.im.type === 'exact') {
          const sign = BigInt(c.im.n) > 0n ? 1n : -1n;
          if (settings.angle === 'degree') return exact(90n * sign);
          if (settings.angle === 'gradian') return exact(100n * sign);
          return operation('*', exact(sign, 2n), constant('pi'));
        }
      }
      return approximate(Math.atan2(im, re) / scale);
    }
    if (item.type === 'symbol' && !isComplexMarkedSymbol(item)) {
      return { type: 'function', name: 'angle', args: [item] };
    }
    return { type: 'function', name: 'angle', args: [item] };
  });
}

export function complexAbs(value) {
  return mapListOrMatrix(value, item => {
    const c = complexParts(item);
    if (c) {
      if (zero(c.im)) return numeric(c.re) ? (c.re.type === 'exact' ? exact(BigInt(c.re.n) < 0n ? -BigInt(c.re.n) : BigInt(c.re.n), BigInt(c.re.d)) : approximate(Math.abs(c.re.value))) : item;
      const re2 = operation('*', c.re, c.re);
      const im2 = operation('*', c.im, c.im);
      if (c.re.type === 'exact' && c.im.type === 'exact') {
        const an = BigInt(c.re.n), ad = BigInt(c.re.d), bn = BigInt(c.im.n), bd = BigInt(c.im.d);
        const num = an * an * bd * bd + bn * bn * ad * ad;
        const den = ad * ad * bd * bd;
        return squareRoot(exact(num, den), false);
      }
      return approximate(Math.hypot(real(c.re), real(c.im)));
    }
    return { type: 'function', name: 'abs', args: [item] };
  });
}

export function polarToRectX(r, theta, angle) {
  if (r.type === 'list' || theta.type === 'list') {
    const len = r.type === 'list' ? r.items.length : theta.items.length;
    return list(Array.from({ length: len }, (_, i) => polarToRectX(r.items?.[i] ?? r, theta.items?.[i] ?? theta, angle)));
  }
  if (r.type === 'matrix' || theta.type === 'matrix') {
    const base = r.type === 'matrix' ? r.rows : theta.rows;
    return matrix(base.map((row, i) => row.map((_, j) => polarToRectX(r.rows?.[i]?.[j] ?? r, theta.rows?.[i]?.[j] ?? theta, angle))));
  }
  const cosVal = numeric(theta) && theta.type === 'exact' && real(theta) === 0 ? oneVal
    : approximate(Math.cos(real(theta) * angleScale(angle)));
  if (numeric(r) && numeric(cosVal)) {
    return r.type === 'exact' && cosVal.type === 'exact' ? exact(BigInt(r.n) * BigInt(cosVal.n), BigInt(r.d) * BigInt(cosVal.d))
      : approximate(real(r) * real(cosVal));
  }
  return operation('*', r, cosVal);
}

export function polarToRectY(r, theta, angle) {
  if (r.type === 'list' || theta.type === 'list') {
    const len = r.type === 'list' ? r.items.length : theta.items.length;
    return list(Array.from({ length: len }, (_, i) => polarToRectY(r.items?.[i] ?? r, theta.items?.[i] ?? theta, angle)));
  }
  if (r.type === 'matrix' || theta.type === 'matrix') {
    const base = r.type === 'matrix' ? r.rows : theta.rows;
    return matrix(base.map((row, i) => row.map((_, j) => polarToRectY(r.rows?.[i]?.[j] ?? r, theta.rows?.[i]?.[j] ?? theta, angle))));
  }
  const sinVal = numeric(theta) && theta.type === 'exact' && real(theta) === 0 ? zeroVal
    : approximate(Math.sin(real(theta) * angleScale(angle)));
  if (numeric(r) && numeric(sinVal)) {
    return r.type === 'exact' && sinVal.type === 'exact' ? exact(BigInt(r.n) * BigInt(sinVal.n), BigInt(r.d) * BigInt(sinVal.d))
      : approximate(real(r) * real(sinVal));
  }
  return operation('*', r, sinVal);
}

export function rectToPolarR(x, y) {
  if (x.type === 'list' || y.type === 'list') {
    const len = x.type === 'list' ? x.items.length : y.items.length;
    return list(Array.from({ length: len }, (_, i) => rectToPolarR(x.items?.[i] ?? x, y.items?.[i] ?? y)));
  }
  if (x.type === 'matrix' || y.type === 'matrix') {
    const base = x.type === 'matrix' ? x.rows : y.rows;
    return matrix(base.map((row, i) => row.map((_, j) => rectToPolarR(x.rows?.[i]?.[j] ?? x, y.rows?.[i]?.[j] ?? y))));
  }
  if (x.type === 'exact' && y.type === 'exact') {
    const an = BigInt(x.n), ad = BigInt(x.d), bn = BigInt(y.n), bd = BigInt(y.d);
    return squareRoot(exact(an * an * bd * bd + bn * bn * ad * ad, ad * ad * bd * bd));
  }
  return approximate(Math.hypot(real(x), real(y)));
}

export function rectToPolarTheta(x, y, angle) {
  if (x.type === 'list' || y.type === 'list') {
    const len = x.type === 'list' ? x.items.length : y.items.length;
    return list(Array.from({ length: len }, (_, i) => rectToPolarTheta(x.items?.[i] ?? x, y.items?.[i] ?? y, angle)));
  }
  if (x.type === 'matrix' || y.type === 'matrix') {
    const base = x.type === 'matrix' ? x.rows : y.rows;
    return matrix(base.map((row, i) => row.map((_, j) => rectToPolarTheta(x.rows?.[i]?.[j] ?? x, y.rows?.[i]?.[j] ?? y, angle))));
  }
  return approximate(Math.atan2(real(y), real(x)) / angleScale(angle));
}

export function resolvePolarComplex(rVal, thetaVal, angleMode) {
  const r = real(rVal), theta = real(thetaVal) * angleScale(angleMode);
  const re = r * Math.cos(theta), im = r * Math.sin(theta);
  return complexFromPair([re, im]);
}

export function formatComplexDisplay(value, mode, angleMode) {
  const c = complexParts(value);
  if (!c) return null;
  const re = real(c.re), im = real(c.im);
  const mag = Math.hypot(re, im);
  const ang = Math.atan2(im, re) / angleScale(angleMode);
  if (mode === 'polar') {
    if (angleMode === 'radian') {
      return operation('*', approximate(mag), operation('^', constant('e'), operation('*', approximate(ang), constant('i'))));
    }
    return polarValue(approximate(mag), approximate(ang));
  }
  return complexFromPair([re, im]);
}
