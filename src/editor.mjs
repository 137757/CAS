import { catalog, commands } from './engine.mjs';

const pairs = { '(': ')', '[': ']', '{': '}' };
const closers = Object.values(pairs);
const tokens = /"(?:[^"\\]|\\.)*(?:"|$)|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[\p{L}_][\p{L}\p{M}\d_.]*|[^]/giu;

const commandCase = new Map([...catalog, 'Define', 'DelVar', 'zInterval_1Prop'].map(name => [name.toLowerCase(), name]));

export function calculatorSpelling(source) {
  return source.replace(tokens, text => commandCase.get(text.toLowerCase()) ?? text);
}

const displayToken = text => text === '*' || text === '×' ? '·' : commandCase.get(text.toLowerCase()) ?? text;
export const calculatorDisplay = source => source.replace(tokens, displayToken);

export function expressionBefore(source, start, end, mode) {
  let boundary = start;
  const stack = [];
  const operators = new Set(mode === 'power'
    ? ['+', '-', '−', '*', '×', '·', '/', '÷', ',', ';', ':', '|', '=', '<', '>', '≤', '≥', '≠', '→']
    : [',', ';', ':', '|', '=', '<', '>', '≤', '≥', '≠', '→']);
  for (const match of source.slice(start, end).matchAll(tokens)) {
    const [text] = match;
    const position = start + match.index;
    if (Object.hasOwn(pairs, text)) stack.push({ close: pairs[text], position });
    else if (closers.includes(text)) {
      if (stack.pop()?.close !== text) boundary = position + text.length;
    } else if (stack.length === 0 && operators.has(text)) boundary = position + text.length;
    else if (stack.length === 0 && /^(?:and|or)$/i.test(text)) boundary = position + text.length;
  }
  if (stack.length) return expressionBefore(source, stack.at(-1).position + 1, end, mode);
  while (boundary < end && /\s/u.test(source[boundary])) boundary++;
  while (end > boundary && /\s/u.test(source[end - 1])) end--;
  if (end <= boundary || !/[\p{L}\dπ∞□)\]}⁰¹²³⁴⁵⁶⁷⁸⁹!]$/u.test(source.slice(boundary, end))) return null;
  return [boundary, end];
}

export function editText(input, start, end, text, offset = text.length) {
  const selected = input.slice(start, end);
  if (Object.hasOwn(pairs, text)) {
    const content = selected === '□' ? '' : selected;
    return { text: text + content + pairs[text], offset: 1 + content.length };
  }
  if (start === end && closers.includes(text) && input[start] === text) return { skip: true };
  return { text, offset };
}

export function isBoundSymbol(text, variables = {}) {
  const key = text.toLowerCase();
  return ['e', 'i', 'pi', 'π'].includes(key) || Object.hasOwn(variables, key);
}

export function expressionTokens(input, cursor, variables) {
  const parts = Array.from(input.matchAll(tokens), match => {
    const [text] = match;
    const command = '∫∑∏'.includes(text) || Object.hasOwn(commands, text.toLowerCase()) || /^(define|delvar|zinterval_1prop)$/i.test(text);
    return { text, display: displayToken(text), at: match.index, command,
      bound: !command && isBoundSymbol(text, variables) };
  });
  const stack = [], matches = [];
  for (const [i, part] of parts.entries()) {
    if (Object.hasOwn(pairs, part.text)) stack.push(i);
    else if (closers.includes(part.text)) {
      const open = stack.pop();
      if (pairs[parts[open]?.text] === part.text) matches.push([open, i]);
      else stack.length = 0;
    }
  }
  const pair = matches.find(([open, close]) => parts[open].at + 1 === cursor || parts[close].at === cursor) ??
    matches.find(([open, close]) => parts[open].at === cursor || parts[close].at + 1 === cursor) ??
    matches.find(([open, close]) => parts[open].at < cursor && parts[close].at >= cursor);
  if (pair) {
    const [open, close] = pair;
    parts[open].matched = parts[close].matched = true;
    let previous = open - 1;
    while (previous >= 0 && /^\s+$/.test(parts[previous].text)) previous--;
    if (parts[previous]?.command) parts[previous].active = true;
  }
  return parts;
}
