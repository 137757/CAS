import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from '../src/core/engine.mjs';
import { decodeDocument, encodeDocument } from '../src/core/documents.mjs';
import { createSession, pageOf, reduce } from '../src/core/session.mjs';
import { format } from '../src/core/values.mjs';

const evaluate = (source, options = {}) => calculate({ source, ...options }).result;
const text = (source, options) => format(evaluate(source, options));

test('matrix arithmetic distinguishes diagonal updates, products and elementwise operators', () => {
  assert.equal(text('[1,2;3,4]*[5,6;7,8]'), '[19, 22; 43, 50]');
  assert.equal(text('[1,2;3,4].*[5,6;7,8]'), '[5, 12; 21, 32]');
  assert.equal(text('[1,2;3,4].^2'), '[1, 4; 9, 16]');
  assert.equal(text('[1,2;3,4]+2'), '[3, 2; 3, 6]');
  assert.equal(text('2-[1,2;3,4]'), '[1, -2; -3, -2]');
  assert.equal(text('1./[2,4]'), '[1/2, 1/4]');
  assert.equal(text('[1,2;3,4]=[1,3;2,4]'), '[true, false; false, true]');
  assert.throws(() => evaluate('[1,2;3]'), /equally sized/);
  assert.throws(() => evaluate('[1,2]*[3,4]'), /dimensions/);
  assert.throws(() => evaluate('[1,2]+2'), /square/);
});

test('integer matrix powers include inversion and reject singular matrices', () => {
  assert.equal(text('[2,1;1,1]^(-1)'), '[1, -1; -1, 2]');
  assert.equal(text('[2,1;1,1]^(-2)'), '[2, -3; -3, 5]');
  assert.equal(text('[1,2;3,4]^0'), '[1, 0; 0, 1]');
  assert.equal(text('[2,1;1,1]*[2,1;1,1]^(-1)'), '[1, 0; 0, 1]');
  assert.throws(() => evaluate('[1,2;2,4]^(-1)'), /singular/);
});

test('matrix transpose accepts documented keyboard form and conjugates i', () => {
  assert.equal(text('[1,2,3;4,5,6]@t'), '[1, 4; 2, 5; 3, 6]');
  assert.equal(text('[1,i;2,3]ᵀ'), '[1, 2; -i, 3]');
  assert.equal(text('([1,i;2,3]ᵀ)ᵀ'), '[1, i; 2, 3]');
});

test('determinant and echelon forms preserve rational pivots', () => {
  assert.equal(text('det([0,3,1;2,0,4;1,5,2])'), '10');
  assert.equal(text('det([1/3,1/5;1/7,1/11],1000)'), '2/1155');
  assert.equal(text('det([a,b;c,d])'), 'a*d-b*c');
  assert.equal(text('ref([1,2,3;2,5,8])'), '[1, 2, 3; 0, 1, 2]');
  assert.equal(text('rref([2,1,5;3,-1,0])'), '[1, 0, 1; 0, 1, 3]');
  assert.equal(text('rref([1,2,3;2,4,6])'), '[1, 2, 3; 0, 0, 0]');
  assert.equal(text('rref([0,1,2;0,3,6])'), '[0, 1, 2; 0, 0, 0]');
  assert.equal(text('rref([1e20,1e20;0,1e20])'), '[1, 0; 0, 1]');
  assert.equal(text('rref([1,1;1,1.00000001],1e-6)'), '[1, 1; 0, 0]');
  assert.equal(evaluate('det([1/2,0;0,1])', { forceApproximate: true }).type, 'approximate');
  assert.throws(() => evaluate('det([1,2,3;4,5,6])'), /square/);
});

test('dimensions, norms, constructors and vector operations follow collection shape', () => {
  assert.equal(text('dim([1,2,3;4,5,6])'), '{2, 3}');
  assert.equal(text('dim({1,2})'), '2');
  assert.equal(text('dim("table")'), '5');
  assert.equal(text('rowDim([1,2,3;4,5,6])+colDim([1,2,3;4,5,6])'), '5');
  assert.equal(text('rowNorm([-1,2,3;4,5,-6])'), '15');
  assert.equal(text('colNorm([-1,2,3;4,5,-6])'), '9');
  assert.equal(text('newList(3)'), '{0, 0, 0}');
  assert.equal(text('newMat(2,3)'), '[0, 0, 0; 0, 0, 0]');
  assert.equal(text('identity(2)'), '[1, 0; 0, 1]');
  assert.equal(text('dotP([1,2,3],[4,5,6])'), '32');
  assert.equal(text('crossP({2,3},{5,7})'), '{0, 0, -1}');
  assert.equal(text('crossP([1;0;0],[0;1;0])'), '[0; 0; 1]');
  assert.throws(() => evaluate('dotP([1,2],[3;4])'), /orientation/);
  assert.throws(() => evaluate('identity(64)'), /size limit/);
});

test('collection builders, row operations and aggregates preserve order', () => {
  assert.equal(text('augment({1,2},{3})'), '{1, 2, 3}');
  assert.equal(text('augment([1;2],[3;4])'), '[1, 3; 2, 4]');
  assert.equal(text('colAugment([1,2],[3,4])'), '[1, 2; 3, 4]');
  assert.equal(text('rowAdd([1,2;3,4],1,2)'), '[1, 2; 4, 6]');
  assert.equal(text('rowSwap([1,2;3,4],1,2)'), '[3, 4; 1, 2]');
  assert.equal(text('mRow(3,[1,2;3,4],2)'), '[1, 2; 9, 12]');
  assert.equal(text('mRowAdd(-2,[1,2;3,4],1,2)'), '[1, 2; 1, 0]');
  assert.equal(text('diag({1,2})'), '[1, 0; 0, 2]');
  assert.equal(text('diag([1,2;3,4])'), '[1, 4]');
  assert.equal(text('subMat([1,2,3;4,5,6;7,8,9],2,2,3,3)'), '[5, 6; 8, 9]');
  assert.equal(text('sum({2,3,5,7},2,3)'), '8');
  assert.equal(text('sum([1,2,3;4,5,6;7,8,9],2)'), '[11, 13, 15]');
  assert.equal(text('product([1,2,3;4,5,6;7,8,9],2)'), '[28, 40, 54]');
  assert.equal(text('cumulativeSum({1,3,2})'), '{1, 4, 6}');
  assert.equal(text('cumulativeSum([1,2;3,4;5,6])'), '[1, 2; 4, 6; 9, 12]');
  assert.equal(text('mat@>list(list@>mat({1,2,3},2))'), '{1, 2, 3, 0}');
  assert.equal(text('mat►list([1,2;3,4])'), '{1, 2, 3, 4}');
  assert.throws(() => evaluate('subMat([1,2;3,4],2,1,1,2)'), /End index/);
});

test('formatted and persisted matrices remain typed and reusable', () => {
  const source = '[1/2,2;3,4.]→m';
  const result = calculate({ source });
  assert.equal(evaluate(format(result.result, 17, 0, true)).rows[1][1].type, 'approximate');
  const initial = createSession();
  const pending = reduce(initial, { type: 'start', pending: { id: 1, source, forceApproximate: false } });
  const state = reduce(pending, { type: 'resolve', response: { id: 1, ...result } });
  const reopened = decodeDocument(encodeDocument(state.document));
  assert.deepEqual(pageOf(createSession(reopened)).ans, result.result);
  assert.equal(format(calculate({ source: 'det(m)', variables: reopened.problems[0].variables }).result), '-4');
  const tampered = JSON.parse(encodeDocument(state.document));
  tampered.problems[0].variables.m.rows[1].pop();
  assert.throws(() => decodeDocument(JSON.stringify(tampered)), /Invalid or unsupported/);
});

test('weighted descriptive statistics keep sample and population definitions distinct', () => {
  assert.equal(text('mean({1,5},{2,6})'), '4');
  assert.equal(text('median({100,3,7},{0,2,2})'), '5');
  assert.equal(text('median({1,9},{1000000000,1})'), '1');
  assert.equal(text('mean([1,2;3,8],[1,3;3,1])'), '[5/2, 7/2]');
  assert.equal(text('median([1,2;3,8;8,0])'), '[3, 2]');
  assert.equal(text('varPop({1,2,3})'), '2/3');
  assert.equal(text('varSamp({1,2,3})'), '1');
  assert.equal(text('varSamp([0,1;2,3])'), '[2, 2]');
  assert.equal(text('stDevPop([0,1;2,5])'), '[1, 2]');
  assert.equal(text('stDevSamp({1,2,3})'), '1');
  assert.equal(text('stDevPop({1e200,-1e200})'), '1e+200');
  assert.equal(text('stDevPop({1e16,10000000000000002.})'), '1');
  assert.throws(() => evaluate('mean({1,2},{1})'), /Frequencies must match/);
  assert.throws(() => evaluate('mean({1,2},{-1,2})'), /nonnegative/);
  assert.throws(() => evaluate('median({1,2},{0,0})'), /Insufficient/);
  assert.throws(() => evaluate('varSamp({1})'), /Insufficient/);
  assert.throws(() => evaluate('varPop([1;2])'), /requires a list/);
});

test('Frobenius length and unit vectors remain exact when possible', () => {
  assert.equal(text('norm([1,2;2,4])'), '5');
  assert.equal(text('norm([3;4])'), '5');
  assert.equal(text('norm([1e200,1e200])'), '1.41421356237e+200');
  assert.equal(text('unitV([3;4])'), '[3/5; 4/5]');
  assert.equal(text('unitV([-3,4])'), '[-3/5, 4/5]');
  assert.equal(text('unitV([1.79e308,1.79e308])'), '[0.707106781187, 0.707106781187]');
  assert.equal(text('[sqrt(2),3]@t'), '[sqrt(2); 3]');
  assert.throws(() => evaluate('unitV([0;0])'), /zero vector/);
  assert.throws(() => evaluate('unitV([1,2;3,4])'), /row or column vector/);
});

test('simult solves multiple right-hand sides without mutating the inputs', () => {
  const source = 'simult([1,2;3,4],[1,2;-1,-3])';
  const result = calculate({ source }).result;
  assert.equal(format(result), '[-3, -7; 2, 9/2]');
  assert.throws(() => calculate({ source: 'simult([1,2;2,4],[1;2])' }), /singular/i);
});
