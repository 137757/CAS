import { integer } from '../core/numbers.mjs';
import { list } from '../core/values.mjs';
import { sheetStatistics, sheetAnalysisTitles } from '../spreadsheet/sheet-stats.mjs';
import { hasNonlinearRegression, nonlinearRegression, nonlinearRegressionFields } from './nonlinear-regression.mjs';

export const statCalculationNames = {
  OneVar: 'one', TwoVar: 'two', LinRegMx: 'linear-mx', LinRegBx: 'linear-ab',
  MedMed: 'medmed', QuadReg: 'quadratic', CubicReg: 'cubic', QuartReg: 'quartic',
  PowerReg: 'power', ExpReg: 'exponential', LnReg: 'logarithmic',
};
const names = new Map(Object.entries(statCalculationNames).map(([name, kind]) => [name.toLowerCase(), kind]));
export const hasStatCalculation = name => names.has(name.toLowerCase()) || hasNonlinearRegression(name);
export const statCalculationFields = Object.fromEntries([...Object.entries(statCalculationNames).map(([name, kind]) => [
  name, {
    title: sheetAnalysisTitles[kind],
    fields: [['X List'], ...(kind === 'one' ? [] : [['Y List']]), ['Frequency List', '']],
  },
]), ...Object.entries(nonlinearRegressionFields).map(([name, { title, fields }]) => [name, {
  title, fields: [['X List'], ['Y List'], ...fields, ['Category List', ''], ['Include Categories', '']],
}])]);

const statKeys = new Map([
  ['x̄', 'x'], ['ȳ', 'y'], ['Σx', 'sumx'], ['Σy', 'sumy'], ['Σx²', 'sumx2'], ['Σy²', 'sumy2'],
  ['σx', 'sigmax'], ['σy', 'sigmay'], ['Σxy', 'sumxy'], ['Q₁x', 'q1x'], ['Q₃x', 'q3x'], ['Q₁y', 'q1y'], ['Q₃y', 'q3y'],
  ['Median x', 'medx'], ['Median y', 'medy'], ['r²', 'r2'], ['R²', 'r2'],
]);

export function statCalculation(name, input) {
  if (hasNonlinearRegression(name)) {
    const result = nonlinearRegression(name, input);
    return { ...result, 'stat.results': list(Object.values(result)) };
  }
  const kind = names.get(name);
  let args = input;
  if (kind === 'one' && args[0]?.type === 'exact') {
    if (integer(args[0]) !== 1n) throw new TypeError('OneVar currently accepts one data list.');
    args = args.slice(1);
  }
  const [x, y, frequency] = kind === 'one' ? [args[0], null, args[1]] : args;
  if (args.length > (kind === 'one' ? 2 : 3) || x?.type !== 'list' || (kind !== 'one' && y?.type !== 'list')) {
    throw new TypeError('Use the data list or lists followed by an optional frequency list.');
  }
  if (frequency && frequency.type !== 'list') throw new TypeError('The frequency argument must be a list.');
  const model = sheetStatistics(kind, x.items, y?.items, frequency?.items);
  const output = Object.fromEntries(model.labels.items.map(({ value }, i) =>
    ['stat.' + (statKeys.get(value) ?? value.toLowerCase()), model.values.items[i]]));
  if (kind === 'one') {
    output['stat.q1'] = output['stat.q1x'];
    output['stat.q3'] = output['stat.q3x'];
    output['stat.med'] = output['stat.medx'];
  }
  return { ...output, 'stat.results': list(model.values.items) };
}
