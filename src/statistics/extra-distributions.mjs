import { logGamma, betaTails, gammaTails, intervalMass, positiveQuantile, shortIntervalMass } from './distribution-tails.mjs';

export const extraDistributionCommands = {
  tpdf: [2], tcdf: [3], invt: [2], chi2pdf: [2], chi2cdf: [3], invchi2: [2],
  fpdf: [3], fcdf: [4], invf: [3], geompdf: [2], geomcdf: [2, 3], poisspdf: [2], poisscdf: [2, 3],
};

const df = value => {
  if (!Number.isInteger(value) || value <= 0 || value > 100000) {
    throw new RangeError('Degrees of freedom must be an integer from 1 to 100000.');
  }
  return value;
};
const area = value => {
  if (!(value > 0 && value < 1)) throw new RangeError('Area must be between 0 and 1, exclusive.');
  return value;
};

function studentT(name, [a, b, c]) {
  const nu = name === 'tcdf' ? c : b;
  if (!(nu > 0 && nu <= 100000)) throw new RangeError('Degrees of freedom must be positive and at most 100000.');
  const h = nu / 2;
  const tails = x => {
    const ratio = Math.abs(x) / Math.sqrt(nu);
    const u = 1 / (1 + ratio ** 2), v = ratio === Infinity ? 1 : (ratio / Math.hypot(1, ratio)) ** 2;
    const small = u ? betaTails(h, 0.5, u, v)[0] / 2 : Math.exp(
      logGamma(h + 0.5) - logGamma(h) - logGamma(0.5) - 2 * h * Math.log(ratio) - Math.log(2 * h));
    return x < 0 ? [small, 1 - small] : [1 - small, small];
  };
  const density = x => {
    const ratio = Math.abs(x) / Math.sqrt(nu);
    const logSquare = ratio < 1 ? Math.log1p(ratio * ratio) :
      2 * Math.log(ratio) + Math.log1p((1 / ratio) ** 2);
    return Math.exp(logGamma(h + 0.5) - logGamma(h) - 0.5 * Math.log(nu * Math.PI) - (h + 0.5) * logSquare);
  };
  if (name === 'tpdf') return density(a);
  if (name === 'tcdf') return shortIntervalMass(a, b, density) ?? intervalMass(a, b, tails);
  area(a);
  if (a === 0.5) return 0;
  return Math.sign(a - 0.5) * positiveQuantile(Math.min(a, 1 - a), (x, p) => tails(x)[1] <= p);
}

function chiSquare(name, [a, b, c]) {
  const h = df(name === 'chi2cdf' ? c : b) / 2;
  const tails = x => gammaTails(h, x / 2);
  if (name === 'chi2cdf') return intervalMass(a, b, tails);
  if (name === 'invchi2') return invert(a, tails, h * 2);
  if (a < 0 || a === Infinity) return 0;
  if (a === 0) return h === 1 ? 0.5 : h > 1 ? 0 : Infinity;
  return Math.exp((h - 1) * (Math.log(a) - Math.LN2) - a / 2 - logGamma(h)) / 2;
}

function fDistribution(name, [x, y, z, w]) {
  const a = df(name === 'fcdf' ? z : y) / 2, b = df(name === 'fcdf' ? w : z) / 2;
  const fractions = value => {
    if (value <= 0) return [0, 1];
    const ratio = a / b * value;
    if (ratio >= 1) {
      const inverse = (b / a) / value;
      const right = inverse / (1 + inverse);
      return [1 - right, right];
    }
    const left = ratio / (1 + ratio);
    return [left, 1 - left];
  };
  const tails = value => betaTails(a, b, ...fractions(value));
  if (name === 'fcdf') return intervalMass(x, y, tails);
  if (name === 'invf') return invert(x, tails);
  if (x < 0 || x === Infinity) return 0;
  if (x === 0) return a === 1 ? 1 : a > 1 ? 0 : Infinity;
  const [left, right] = fractions(x);
  return Math.exp(a * (left > 0 ? Math.log(left) : Math.log(a / b) + Math.log(x)) + b * Math.log(right) -
    logGamma(a) - logGamma(b) + logGamma(a + b) - Math.log(x));
}

function invert(p, tails, start = 1) {
  area(p);
  return p <= 0.5 ? positiveQuantile(p, (x, target) => tails(x)[0] >= target, start) :
    positiveQuantile(1 - p, (x, target) => tails(x)[1] <= target, start);
}

function geometric(name, [p, x, upper]) {
  if (!(p > 0 && p <= 1)) throw new RangeError('Use a success probability greater than 0 and at most 1.');
  if (name === 'geompdf') {
    if (!Number.isInteger(x) || x < 1) return 0;
    return x === 1 ? p : p * Math.exp((x - 1) * Math.log1p(-p));
  }
  const low = upper === undefined ? 1 : Math.max(1, Math.ceil(x)), high = Math.floor(upper ?? x);
  if (high < low || low === Infinity) return 0;
  if (p === 1) return low === 1 ? 1 : 0;
  const rate = Math.log1p(-p);
  return Math.exp((low - 1) * rate) * -Math.expm1((high - low + 1) * rate);
}

function poisson(name, [mean, x, upper]) {
  if (!(mean >= 0 && mean <= 100000)) throw new RangeError('Use a Poisson mean between 0 and 100000.');
  if (name === 'poisspdf') {
    if (!Number.isInteger(x) || x < 0) return 0;
    if (mean === 0) return x === 0 ? 1 : 0;
    if (x > 10 * (mean + 1000)) return 0;
    return Math.exp(x * Math.log(mean) - mean - logGamma(x + 1));
  }
  const low = upper === undefined ? 0 : Math.max(0, Math.ceil(x)), high = Math.floor(upper ?? x);
  if (high < low || low === Infinity) return 0;
  const tails = k => k < 0 ? [0, 1] : k > 10 * (mean + 1000) ? [1, 0] : gammaTails(k + 1, mean).reverse();
  return intervalMass(low - 1, high, tails);
}

export function extraDistribution(name, args) {
  if (name.startsWith('geom')) return geometric(name, args);
  if (name.startsWith('poiss')) return poisson(name, args);
  if (name.startsWith('chi2') || name === 'invchi2') return chiSquare(name, args);
  if (name.startsWith('f') || name === 'invf') return fDistribution(name, args);
  return studentT(name, args);
}
