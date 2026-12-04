import assert from 'node:assert/strict';
import test from 'node:test';
import { compilePython, createPythonSession } from '../src/python/python.mjs';
import { createSession, pageOf, reduce } from '../src/core/session.mjs';
import { decodeDocument, encodeDocument } from '../src/core/documents.mjs';

test('programs run Python loops, functions, math, and list expressions', () => {
  const source = `import math
from math import sin
def sum_squares(n):
    total = 0
    for i in range(n):
        if i == 1:
            continue
        total += i ** 2
    return total
print(sum_squares(4))
print(math.sqrt(25), sin(0), [1, 2, 3][-1])
print(-2**2, -5//2, -5%2, 1 < 2 < 3)`;
  assert.deepEqual(createPythonSession().run(compilePython(source)), { output: '13\n5 0 3\n-4 -3 1 True\n' });
});

test('shell reuses program variables and function definitions', () => {
  const session = createPythonSession();
  assert.equal(session.run(compilePython('def twice(x):\n    return 2*x\na = 3')).output, '');
  assert.equal(session.run(compilePython('twice(a)'), true).output, '6\n');
  assert.equal(session.run(compilePython('print(a)'), true).output, '3\n');
});

test('source errors identify the line and execution is bounded', () => {
  assert.throws(() => compilePython('if True:\nprint(1)'), { line: 1 });
  assert.throws(() => compilePython('import os'), SyntaxError);
  assert.match(createPythonSession().run(compilePython('open("test")')).error.message, /not defined/);
  assert.match(createPythonSession().run(compilePython('while True:\n    pass')).error.message, /execution limit/);
  assert.match(createPythonSession().run(compilePython('a=[]\nfor i in range(50):\n    a=[a,a]')).error.message, /List is too large/);
});

test('Python program source survives document serialization', () => {
  let session = reduce(createSession(), { type: 'addPage', python: true });
  session = reduce(session, { type: 'python', source: 'print("hello")' });
  const restored = decodeDocument(encodeDocument(session.document));
  assert.deepEqual(restored.problems[0].pages[1].python, pageOf(session).python);
});
