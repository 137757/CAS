// An offline interpreter for a bounded subset of Python. Source never executes as JavaScript.
const identifier = /^[A-Za-z_]\w*$/;
const keywords = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
const nameOk = name => typeof name === 'string' && identifier.test(name) && !keywords.has(name);
const priorities = new Map([
  ['or', 1], ['and', 2], ['==', 4], ['!=', 4], ['<', 4], ['<=', 4], ['>', 4], ['>=', 4],
  ['+', 5], ['-', 5], ['*', 6], ['/', 6], ['//', 6], ['%', 6], ['**', 8],
]);
const tokenPattern = /\s+|#.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z_]\w*|\*\*|\/\/|==|!=|<=|>=|\+=|-=|\*=|\/=|[+\-*/%=<>()[\],:.]/gy;

function tokens(text) {
  const result = [];
  let offset = 0;
  while (offset < text.length) {
    tokenPattern.lastIndex = offset;
    const match = tokenPattern.exec(text);
    if (!match) throw new SyntaxError('Unexpected character ' + text[offset]);
    offset = tokenPattern.lastIndex;
    if (match[0][0] === '#') break;
    if (match[0].trim()) result.push(match[0]);
    if (result.length > 256) throw new SyntaxError('Expression is too long');
  }
  return result;
}

function expression(parts) {
  let i = 0;
  function need(token) {
    if (parts[i++] !== token) throw new SyntaxError('Expected ' + token);
  }
  function series(end) {
    const args = [];
    while (parts[i] !== end) {
      args.push(read(0));
      if (parts[i] !== ',') break;
      i++;
    }
    need(end);
    return args;
  }
  function read(min) {
    const token = parts[i++];
    let node;
    if (['+', '-', 'not'].includes(token)) node = ['unary', token, read(token === 'not' ? 3 : 7)];
    else if (token === '(') { node = read(0); need(')'); }
    else if (token === '[') node = ['list', series(']')];
    else if (/^["']/.test(token ?? '')) node = ['value', token.slice(1, -1)
      .replace(/\\([nrt"'\\])/g, (_, key) => ({ n: '\n', r: '\r', t: '\t' })[key] ?? key)];
    else if (/^(?:\d|\.\d)/.test(token ?? '')) {
      if (/^0\d+$/.test(token) && Number(token)) throw new SyntaxError('Leading zeros in decimal integers');
      node = ['value', Number(token)];
    }
    else if (['True', 'False', 'None'].includes(token)) node = ['value', token === 'None' ? null : token === 'True'];
    else if (token && nameOk(token)) node = ['name', token];
    else throw new SyntaxError('Expected an expression');
    if (node[0] === 'name' && parts[i] === '.') {
      i++;
      const member = parts[i++];
      if (!math.has(member)) throw new SyntaxError('Unsupported math member');
      node = ['member', node[1], member];
    }
    if (['member', 'name'].includes(node[0]) && parts[i] === '(') { i++; node = ['call', node, series(')')]; }
    while (parts[i] === '[') {
      i++;
      node = ['index', node, read(0)];
      need(']');
    }
    while (priorities.has(parts[i]) && priorities.get(parts[i]) >= min) {
      const op = parts[i++], precedence = priorities.get(op);
      const right = read(op === '**' ? precedence : precedence + 1);
      if (precedence === 4 && node[0] === 'compare') node[1].push([op, right]);
      else if (precedence === 4) node = ['compare', [[op, right]], node];
      else node = ['binary', op, node, right];
    }
    return node;
  }
  const ast = read(0);
  if (i !== parts.length) throw new SyntaxError('Unexpected token ' + parts[i]);
  return ast;
}

export function compilePython(source) {
  if (typeof source !== 'string' || source.length > 16000) throw new SyntaxError('Program exceeds 16,000 characters');
  const lines = source.split(/\r?\n/).map((text, index) => ({
    text: text.trimEnd(), line: index + 1, indent: text.match(/^ */)[0].length,
  })).filter(({ text }) => text.trim() && !text.trimStart().startsWith('#'));
  if (lines.length > 400) throw new SyntaxError('Program exceeds 400 lines');
  let index = 0;
  function block(indent, depth = 0, context = {}) {
    const statements = [];
    while (index < lines.length && lines[index].indent >= indent) {
      const { text, line, indent: alignment } = lines[index++];
      try {
        if (alignment !== indent || /^\t/.test(text.slice(indent)) || depth > 24) throw new SyntaxError('Unexpected indentation');
        const p = tokens(text.slice(indent));
        const [first, second, third] = p;
        const body = child => {
          if (p.at(-1) !== ':') throw new SyntaxError('Expected :');
          if (!(lines[index]?.indent > indent)) throw new SyntaxError('Expected an indented block');
          return block(lines[index].indent, depth + 1, child);
        };
        let statement;
        if (first === 'if' || first === 'while') {
          const condition = expression(p.slice(1, -1));
          const yes = body(first === 'while' ? { ...context, loop: true } : context);
          const branches = [[condition, yes]];
          let no = [];
          if (first === 'if') while (lines[index]?.indent === indent && /^(?:else:|elif\s)/.test(lines[index].text.trimStart())) {
            const alternative = tokens(lines[index++].text.trimStart());
            if (alternative.at(-1) !== ':' || !(lines[index]?.indent > indent)) throw new SyntaxError('Expected an indented branch');
            if (alternative[0] === 'else') {
              if (alternative.length !== 2) throw new SyntaxError('Expected else:');
              no = block(lines[index].indent, depth + 1, context);
              break;
            }
            const test = expression(alternative.slice(1, -1));
            branches.push([test, block(lines[index].indent, depth + 1, context)]);
          }
          statement = first === 'if' ? ['if', branches, no] : ['while', condition, yes];
        } else if (first === 'for' && nameOk(second) && third === 'in') {
          statement = ['for', second, expression(p.slice(3, -1)), body({ ...context, loop: true })];
        } else if (first === 'def' && nameOk(second) && third === '(' && p.at(-2) === ')') {
          const args = p.slice(3, -2);
          if (args.some((arg, i) => i % 2 ? arg !== ',' : !nameOk(arg))) throw new SyntaxError('Expected parameter names');
          const params = args.filter((_, i) => i % 2 === 0);
          if (new Set(params).size !== params.length) throw new SyntaxError('Duplicate parameter name');
          statement = ['def', second, params, body({ fn: true })];
        } else if (first === 'return' && context.fn) statement = ['return', p.length > 1 ? expression(p.slice(1)) : ['value', null]];
        else if (first === 'pass' && p.length === 1) statement = ['pass'];
        else if (context.loop && ['break', 'continue'].includes(first) && p.length === 1) statement = [first];
        else if (first === 'import' && second === 'math' && p.length === 2) statement = ['module'];
        else if (first === 'from' && second === 'math' && third === 'import') {
          const imports = p.length === 4 && p[3] === '*' ? [...math.keys()].flatMap((name, i) => i ? [',', name] : [name]) : p.slice(3);
          if (!imports.length || imports.some((item, i) => i % 2 ? item !== ',' : !math.has(item)) || imports.length % 2 !== 1) {
            throw new SyntaxError('Select supported names from math');
          }
          statement = ['math', imports.filter((_, i) => i % 2 === 0)];
        } else if (nameOk(first) && ['=', '+=', '-=', '*=', '/='].includes(second)) {
          const value = expression(p.slice(2));
          statement = ['assign', first, second === '=' ? value : ['binary', second[0], ['name', first], value]];
        } else statement = ['expression', expression(p)];
        statements.push({ line, statement });
      } catch (error) {
        if (error.line) throw error;
        error.line = line;
        throw error;
      }
    }
    return statements;
  }
  return block(0);
}

const math = new Map(Object.entries({ pi: Math.PI, e: Math.E, sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos,
  tan: Math.tan, floor: Math.floor, ceil: Math.ceil, exp: Math.exp, log: Math.log }));
const truth = value => Array.isArray(value) ? value.length > 0 : Boolean(value);
const repr = value => Array.isArray(value) ? '[' + value.map(item => typeof item === 'string' ? JSON.stringify(item) : repr(item)).join(', ') + ']' :
  value === null ? 'None' : value === true ? 'True' : value === false ? 'False' : String(value);
const number = value => {
  if (typeof value !== 'number' && typeof value !== 'boolean') throw new TypeError('Expected a number');
  return Number(value);
};
const integer = value => {
  if (!Number.isSafeInteger(number(value))) throw new TypeError('Expected an integer');
  return Number(value);
};
function bounded(value) {
  if (typeof value === 'number' && !Number.isFinite(value)) throw new RangeError('Number is outside the supported range');
  if (typeof value === 'string' && value.length > 8192 || Array.isArray(value) && value.length > 2048) throw new RangeError('Value is too large');
  if (Array.isArray(value)) {
    let budget = 8192;
    function measure(item, depth) {
      budget -= typeof item === 'string' ? item.length + 1 : 1;
      if (budget < 0 || depth > 24) throw new RangeError('List is too large');
      if (Array.isArray(item)) for (const child of item) measure(child, depth + 1);
    }
    measure(value, 0);
  }
  return value;
}
function binary(op, a, b) {
  if (op === '+' && typeof a === 'string' && typeof b === 'string') return a + b;
  if (op === '+' && Array.isArray(a) && Array.isArray(b)) return a.concat(b);
  if (op === '*' && typeof a === 'string') {
    const n = Math.max(0, integer(b));
    if (a.length && n > 8192 / a.length) throw new RangeError('String is too long');
    return a ? a.repeat(n) : '';
  }
  if (op === '*' && typeof b === 'string') return binary(op, b, a);
  a = number(a); b = number(b);
  if (['/', '//', '%'].includes(op) && b === 0) throw new RangeError('division by zero');
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return a / b;
    case '//': return Math.floor(a / b);
    case '%': {
      const remainder = a % b;
      return remainder && (remainder < 0) !== (b < 0) ? remainder + b : remainder;
    }
    case '**': return a ** b;
  }
}
function equal(a, b, depth = 0) {
  if (depth > 24) throw new RangeError('Comparison nesting limit reached');
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => equal(v, b[i], depth + 1));
  if (typeof a === 'boolean') a = Number(a);
  if (typeof b === 'boolean') b = Number(b);
  return a === b;
}

export function createPythonSession() {
  let output = '';
  const globals = new Map();
  const builtins = new Map(Object.entries({
    print(...args) {
      output += args.map(repr).join(' ') + '\n';
      if (output.length > 32000) throw new RangeError('Output limit reached');
      return null;
    },
    range(...args) {
      if (!args.length || args.length > 3) throw new TypeError('range expects one to three arguments');
      const [start, stop, step = 1] = (args.length === 1 ? [0, ...args] : args).map(integer);
      if (!step) throw new RangeError('range step cannot be zero');
      const length = Math.max(0, Math.ceil((stop - start) / step));
      if (length > 2048) throw new RangeError('range exceeds 2048 items');
      return Array.from({ length }, (_, i) => start + i * step);
    },
    len(value) {
      if (!Array.isArray(value) && typeof value !== 'string') throw new TypeError('Expected a list or string');
      return value.length;
    },
    abs: value => Math.abs(number(value)),
    int: value => typeof value === 'string' && /^[+-]?\d+$/.test(value.trim()) ? Number(value) : Math.trunc(number(value)),
    float: value => typeof value === 'string' && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim()) ? Number(value) : number(value),
    str: repr,
    sum(values) {
      if (!Array.isArray(values)) throw new TypeError('Expected a list');
      return values.reduce((sum, value) => sum + number(value), 0);
    },
  }));
  let remaining, depth;
  function step() {
    if (--remaining < 0) throw new RangeError('Program exceeded the execution limit');
  }
  function find(scope, key) {
    if (scope.has(key)) return scope.get(key);
    if (globals.has(key)) return globals.get(key);
    if (builtins.has(key)) return builtins.get(key);
    throw new ReferenceError("name '" + key + "' is not defined");
  }
  function member(scope, key, attribute) {
    if (find(scope, key) !== math) throw new TypeError('Expected the math module');
    return math.get(attribute);
  }
  function value(node, scope) {
    step();
    const [kind, a, b, c] = node;
    switch (kind) {
      case 'value': return bounded(a);
      case 'name': {
        const result = find(scope, a);
        if (typeof result === 'function' || result === math) throw new TypeError('Expected a scalar or list value');
        return result;
      }
      case 'list': return bounded(a.map(item => value(item, scope)));
      case 'member': {
        const result = member(scope, a, b);
        if (typeof result === 'function') throw new TypeError('Function references require a call');
        return result;
      }
      case 'call': {
        const fn = a[0] === 'member' ? member(scope, a[1], a[2]) : find(scope, a[1]);
        if (typeof fn !== 'function') throw new TypeError(a[1] + ' is not callable');
        if (++depth > 40) throw new RangeError('Call depth limit reached');
        try { return bounded(fn(...b.map(node => value(node, scope)))); }
        finally { depth--; }
      }
      case 'index': {
        const target = value(a, scope);
        if (typeof target !== 'string' && !Array.isArray(target)) throw new TypeError('Expected a list or string');
        let index = integer(value(b, scope));
        if (index < 0) index += target.length;
        if (index < 0 || index >= target.length) throw new RangeError('Index out of range');
        return target[index];
      }
      case 'unary': {
        const input = value(b, scope);
        return a === 'not' ? !truth(input) : a === '-' ? -number(input) : number(input);
      }
      case 'binary': {
        const left = value(b, scope);
        if (a === 'and') return truth(left) ? value(c, scope) : left;
        if (a === 'or') return truth(left) ? left : value(c, scope);
        return bounded(binary(a, left, value(c, scope)));
      }
      case 'compare': {
        let left = value(b, scope);
        for (const [op, next] of a) {
          const right = value(next, scope);
          let match;
          if (op === '==' || op === '!=') match = equal(left, right) === (op === '==');
          else {
            const strings = typeof left === 'string' && typeof right === 'string';
            const l = strings ? left : number(left), r = strings ? right : number(right);
            match = op === '<' ? l < r : op === '>' ? l > r : op === '<=' ? l <= r : l >= r;
          }
          if (!match) return false;
          left = right;
        }
        return true;
      }
    }
  }
  function execute(program, scope, shell = false) {
    for (const { line, statement: [kind, a, b, c] } of program) {
      try {
        step();
        if (scope.size > 256) throw new RangeError('Variable limit reached');
        if (kind === 'assign') scope.set(a, value(b, scope));
        else if (kind === 'module') scope.set('math', math);
        else if (kind === 'math') for (const name of a) scope.set(name, math.get(name));
        else if (kind === 'def') scope.set(a, (...args) => {
          if (args.length !== b.length) throw new TypeError(a + ' expects ' + b.length + ' arguments');
          return execute(c, new Map(b.map((name, i) => [name, args[i]])))?.value ?? null;
        });
        else if (kind === 'expression') {
          const result = value(a, scope);
          if (shell && result !== null) builtins.get('print')(result);
        } else if (kind === 'if') {
          const branch = a.find(([condition]) => truth(value(condition, scope)));
          const result = execute(branch?.[1] ?? b, scope);
          if (result) return result;
        } else if (kind === 'while') {
          while (truth(value(a, scope))) {
            const result = execute(b, scope);
            if (result?.kind === 'break') break;
            if (result?.kind === 'return') return result;
          }
        } else if (kind === 'for') {
          const items = value(b, scope);
          if (!Array.isArray(items) && typeof items !== 'string') throw new TypeError('Expected an iterable');
          for (const item of items) {
            step();
            scope.set(a, item);
            const result = execute(c, scope);
            if (result?.kind === 'break') break;
            if (result?.kind === 'return') return result;
          }
        } else if (kind === 'return') return { kind, value: value(a, scope) };
        else if (['break', 'continue'].includes(kind)) return { kind };
      } catch (error) {
        error.line ??= line;
        throw error;
      }
    }
  }
  return {
    run(program, shell = false) {
      output = ''; remaining = 20000; depth = 0;
      try { execute(program, globals, shell); return { output }; }
      catch (error) { return { output: output.slice(0, 32000), error }; }
    },
  };
}
