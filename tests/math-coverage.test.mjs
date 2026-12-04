import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from '../src/core/engine.mjs';
import { format } from '../src/core/values.mjs';
import { real } from '../src/core/numbers.mjs';
import { graphFunction, graphRelation, graphParameters, graphScope } from '../src/graphs/graph.mjs';
import { newDocument, encodeDocument, decodeDocument } from '../src/core/documents.mjs';
import { emptySheet, evaluateSheets } from '../src/spreadsheet/data.mjs';

const result = source => calculate({ source }).result;
const value = source => format(result(source));
function close(source, expected, tolerance = 1e-10) {
  const actual = real(result(source));
  assert.ok(Math.abs(actual - expected) <= tolerance, source + ' gave ' + actual);
}

test('rational forms cancel common factors and separate improper fractions', () => {
  assert.equal(value('getNum((x^2-1)/(x-1))'), 'x+1');
  assert.equal(value('getDenom((x^2-1)/(x-1))'), '1');
  assert.equal(value('getDenom(x/2+1/3)'), '6');
  assert.equal(value('propFrac((x^2+1)/(x-1),x)'), 'x+1+2/(x-1)');
  assert.equal(value('left(2*x≤3)'), '2*x');
  assert.equal(value('right(x+2=3)'), '3');
});

test('symbolic negative products, series, implicit derivatives and initial value problems', () => {
  assert.equal(value('(-3)*(-2*x)'), '6*x');
  assert.equal(value('taylor(sin(x),x,5)'), 'x+(-1/6)*x^3+(1/120)*x^5');
  assert.equal(value('series(exp(x)/x,x,2)'), '(1+x+(1/2)*x^2+(1/6)*x^3)/x');
  assert.equal(value('impDif(x^2+y^2=1,x,y)'), '-2*x/(2*y)');
  assert.equal(value("deSolve(y''+y=0 and y(0)=3 and y'(0)=1,x,y)"), 'y=3*cos(x)+sin(x)');
  assert.throws(() => result("deSolve(y''+y=sin(x^2),x,y)"), /forcing|supported/i);
  assert.throws(() => result('nDerivative(abs(x),x=0)'), /No finite derivative/);
  close('approx(arcLen(3*x,x,2,0))', 2 * Math.sqrt(10));
  assert.equal(value('arcLen({0,3*x},x,0,2)'), '{2, 2*sqrt(10)}');
});

test('trigonometric transforms retain numerical equivalence, and complex and base conversions work', () => {
  for (const [original, transformed] of [['sin(x+y)', 'tExpand(sin(x+y))'], ['cos(3*x)', 'tExpand(cos(3*x))'],
    ['sin(x)^5*cos(y)', 'tCollect(sin(x)^5*cos(y))']]) {
    const evaluated = '\\(' + value(transformed) + ')|x=.32 and y=.65';
    const expected = real(calculate({ source: original, forceApproximate: true,
      variables: { x: result('.32'), y: result('.65') } }).result);
    const actual = real(calculate({ source: value(transformed), forceApproximate: true,
      variables: { x: result('.32'), y: result('.65') } }).result);
    assert.ok(Math.abs(actual - expected) < 1e-12, transformed);
  }
  const polar = result('(3+4i)►Polar');
  assert.equal(real(polar.r), 5);
  assert.ok(Math.abs(real(polar.theta) - Math.atan2(4, 3)) < 1e-12);
  assert.equal(value('(2∠(pi/2))►Rect'), '2*i');
  assert.equal(value('16►Base16'), '0h10');
});

test('probability of narrow central intervals and heavy tails remains representable', () => {
  const width = 2e-20;
  const normal = real(result('normCdf(-1e-20,1e-20)'));
  const student = real(result('tCdf(-1e-20,1e-20,1)'));
  assert.ok(Math.abs(normal / (width / Math.sqrt(2 * Math.PI)) - 1) < 1e-13);
  assert.ok(Math.abs(student / (width / Math.PI) - 1) < 1e-13);
  const cauchyDensity = real(result('tPdf(1e155,1)'));
  assert.ok(Math.abs(cauchyDensity / (1e-310 / Math.PI) - 1) < 1e-10);
});

test('inference uses summary and frequency-weighted data with documented tail alternatives', () => {
  close('zInterval 2,10,100:stat.clower', 10 - 1.95996398454005 / 5);
  close('zInterval_2Samp 2,3,10,100,8,100:stat.me', 1.95996398454005 * Math.sqrt(13) / 10);
  close('tInterval {2,3,4,5,6}:stat.cupper', 5.96324316148);
  close('tInterval_2Samp {2,3,4},{1,2,4}:stat.df', 100 / 29);
  close('tInterval_2Samp 3,1,3,7/3,sqrt(7/3),3,.95,1:stat.df', 4);
  close('zInterval_2Prop 30,50,22,50:stat.clower', -0.0333124709058);
  close('zTest 4,2,4.5,100:stat.pval', 0.0124193306516);
  close('zTest 4,2,4.5,100,1:stat.pval', 0.0062096653258);
  close('zTest_2Samp 2,2,{1,3},{2,4},{1,3},{1,1}:stat.z', -0.5 / Math.sqrt(3));
  close('tTest 0,2,1,10:stat.pval', 0.000136936559265);
  close('tTest_2Samp 2,1,8,2,2,8:stat.pval', 1);
  close('zTest_1Prop .5,60,100:stat.pval', 0.0455002638964);
  close('zTest_2Prop 30,50,22,50:stat.pval', 0.109314576209);
  assert.throws(() => result('tTest 0,1,0,10'), /zero standard error/);
  close('OneVar 1,{1,2,3}:stat.x̄', 2);
  close('OneVar 1,{1,2,3}:stat.Σx²', 14);
  close('TwoVar {1,2,3},{3,4,5}:stat.ȳ', 4);
  close('zInterval_1Prop 8,10:stat.p̂', 0.8);
  close('QuadReg {1,2,3},{1,4,9}:stat.a', 1);
});

test('spreadsheet inference recalculates based on source cells and round-trips', () => {
  const doc = newDocument();
  const sheet = { ...emptySheet(), cells: { a1: '10' }, statistics: {
    b: { kind: 'inference', statement: 'zInterval', args: ['2', 'a1', '100'] },
  } };
  doc.problems[0].pages[0].sheet = sheet;
  const problem = decodeDocument(encodeDocument(doc)).problems[0];
  const first = real(evaluateSheets(problem, {}).read(0, 'c1'));
  problem.pages[0].sheet.cells.a1 = '12';
  const second = real(evaluateSheets(problem, {}).read(0, 'c1'));
  assert.ok(Math.abs(second - first - 2) < 1e-12);
});

test('graph inequalities use a real boundary without registering a function alias', () => {
  const relation = graphRelation('y <= ax+1');
  assert.deepEqual(relation, { boundary: 'ax+1', relation: '≤' });
  const variables = { a: result('3') };
  assert.equal(graphFunction(relation.boundary, variables, {})(2), 7);
  assert.deepEqual(graphParameters('y > ax+1', {}, {}), ['a']);
  assert.equal(graphScope(['y < x'], {}).f1, undefined);
  assert.ok(Math.abs(graphFunction('tPdf(x,1)', {}, {})(0) - 1 / Math.PI) < 1e-14);
});

test('chi-square, F, ANOVA and regression inference match independent examples', () => {
  close('chi2GOF {12,8},{10,10},1:stat.χ²', 0.8);
  close('chi2GOF {12,8},{10,10},1:stat.pval', 0.371093369523);
  close('chi22way [10,20;20,10]:stat.χ²', 20 / 3);
  close('FTest_2Samp 2,3,1,3,1:stat.pval', 0.2);
  close('ANOVA {1,2,3},{3,4,5}:stat.f', 6);
  close('ANOVA {1,2,3},{3,4,5}:stat.pval', 0.0704839969102);
  close('LinRegtTest {1,2,3,4},{1,2,4,3}:stat.pval', 0.2);
  close('LinRegtIntervals {1,2,3,4},{1,2,4,3}:stat.b', 0.8);
  close('LinRegtIntervals {1,2,3,4},{1,2,4,3},1,1,2.5:stat.y', 2.5);
  assert.throws(() => result('chi2GOF {12,8},{10,0},1'), /positive/);
  assert.throws(() => result('ANOVA {1,2,3},{3,4,5},1'), /summary-statistics/);
});

test('ANOVA2way handles blocked and balanced replicated data', () => {
  // Two column means differ by 2. Each cell has residuals ±1, so MSE=2.
  const replicated = 'ANOVA2way {1,3,5,7},{3,5,7,9},2';
  close(replicated + ':stat.fcol', 4);
  close(replicated + ':stat.frow', 16);
  close(replicated + ':stat.finteract', 0);
  close(replicated + ':stat.dferror', 4);
  const blocked = 'ANOVA2way {1,2,4},{2,4,7},0';
  close(blocked + ':stat.dfblock', 2);
  close(blocked + ':stat.dferror', 2);
  close(blocked + ':stat.mserror', 0.5);
  assert.throws(() => result('ANOVA2way {1,2,3},{4,5,6},2'), /balanced/);
});

test('multiple regression predicts responses, quantifies leverage, and rejects a singular design', () => {
  const data = '{2,6,4,8,7,10},{0,0,1,1,2,2},{0,1,0,1,0,1}';
  close('MultReg ' + data + ':stat.b0', 25 / 12);
  close('MultReg ' + data + ':stat.b1', 9 / 4);
  close('MultReg ' + data + ':stat.b2', 11 / 3);
  close('MultRegIntervals ' + data + ',{1,1}:stat.y', 8);
  const intervals = calculate({ source: 'MultRegIntervals ' + data + ',{1,1}' }).variables;
  const summary = calculate({ source: 'MultRegTests ' + data }).variables;
  assert.ok(real(intervals['stat.lowerpred']) < real(intervals['stat.clower']));
  assert.ok(real(intervals['stat.upperpred']) > real(intervals['stat.cupper']));
  assert.equal(real(summary['stat.dferror']), 3);
  const leverage = summary['stat.leverage'].items.map(real);
  assert.ok(Math.abs(leverage.reduce((sum, item) => sum + item, 0) - 3) < 1e-12);
  close('MultRegTests ' + data + ':stat.pval', (3 / (3 + 291)) ** 1.5, 1e-12);
  assert.throws(() => result('MultReg {1,2,3,4},{1,2,3,4},{2,4,6,8}'), /independent/);
});

test('hidden graph rows round-trip and disallow invalid indices', () => {
  const doc = newDocument();
  doc.problems[0].pages[0].graph = { expressions: ['x', 'sin(x)'],
    window: { xMin: -10, xMax: 10, yMin: -6, yMax: 6 }, hiddenCurves: [1] };
  assert.deepEqual(decodeDocument(encodeDocument(doc)).problems[0].pages[0].graph.hiddenCurves, [1]);
  doc.problems[0].pages[0].graph.hiddenCurves.push(3);
  assert.throws(() => decodeDocument(encodeDocument(doc)), /Invalid/);
});

test('modulo keeps the divisor sign and supports list, matrix and zero divisors', () => {
  assert.deepEqual(result('mod({-7,7,4},{3,-3,0})').items.map(real), [2, -2, 4]);
  assert.deepEqual(result('mod([-7,7;8,-8],[3,3;5,5])').rows[0].map(real), [2, 1]);
  close('mod(-5.5,3)', 0.5);
});

test('sinusoidal regression supports estimated periods, categories and radian equations', () => {
  const x = [-8, -6.5, -5, -4, -2, -0.5, 0, 1, 2.5, 4, 6, 8];
  const f = t => 4 * Math.sin(0.9 * t + 0.5) + 2;
  const data = `{${x.join(',')}},{${x.map((t, i) => i ? f(t) : 100).join(',')}}`;
  const source = 'SinReg ' + data + ',,7,{0,1,1,1,1,1,1,1,1,1,1,1},{1}';
  const { variables } = calculate({ source, settings: { angle: 'degree' } });
  for (const [coefficient, expected] of Object.entries({ a: 4, b: 0.9, c: 0.5, d: 2 })) {
    assert.ok(Math.abs(real(variables['stat.' + coefficient]) - expected) < 1e-7);
  }
  assert.deepEqual(variables['stat.xreg'].items.map(real), x.slice(1));
  const doc = newDocument();
  doc.problems[0].variables = variables;
  const saved = decodeDocument(encodeDocument(doc)).problems[0].variables;
  const value = real(calculate({ source: 'stat.regeqn|x=1', variables: saved, settings: { angle: 'degree' } }).result);
  assert.ok(Math.abs(value - f(1)) < 1e-7);
  assert.throws(() => result('SinReg ' + data), /estimated period/);
});

test('logistic regressions recover the coefficients of independently sampled curves', () => {
  const x = Array.from({ length: 15 }, (_, i) => i - 7);
  const literals = values => '{' + values.join(',') + '}';
  for (const [name, a, b, c, d] of [['Logistic', 1.5, 0.55, 6, 0], ['Logistic', 2, -0.47, -4, 0], ['LogisticD', 2, 0.6, 7, -3]]) {
    const y = x.map(t => c / (1 + a * Math.exp(-b * t)) + d);
    y[0] = 100;
    const { variables } = calculate({ source: `${name} ${literals(x)},${literals(y)},${name === 'LogisticD' ? ',' : ''}{${x.map((_, i) => i ? 1 : 0)}}` });
    for (const [key, expected] of Object.entries(name === 'LogisticD' ? { a, b, c, d } : { a, b, c })) {
      assert.ok(Math.abs(real(variables['stat.' + key]) - expected) < 1e-6, `${name} ${key}`);
    }
    assert.equal(variables['stat.resid'].items.length, x.length - 1);
    assert.ok(variables['stat.resid'].items.every(item => Math.abs(real(item)) < 1e-6));
  }
  assert.throws(() => result('Logistic {1,2,3,4},{1,1,1,1}'), /distinct/);
});
