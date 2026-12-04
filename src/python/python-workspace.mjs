import { compilePython, createPythonSession } from './python.mjs';

export function createPythonWorkspace(root, update) {
  const editor = root.querySelector('textarea');
  const editorPane = root.querySelector('.python-editor');
  const shellPane = root.querySelector('.python-shell');
  const consoleOutput = shellPane.querySelector('pre');
  const command = shellPane.querySelector('input');
  const status = root.querySelector('[role="status"]');
  const editorButton = root.querySelector('[data-python="editor"]');
  const shellButton = root.querySelector('[data-python="shell"]');
  let active, runtime, showShell = false;

  function append(text) {
    consoleOutput.textContent = (consoleOutput.textContent + text).slice(-48000);
    consoleOutput.scrollTop = consoleOutput.scrollHeight;
  }

  function view(shell) {
    showShell = shell;
    editorPane.hidden = shell;
    shellPane.hidden = !shell;
    editorButton.setAttribute('aria-pressed', String(!shell));
    shellButton.setAttribute('aria-pressed', String(shell));
  }

  const focus = () => (showShell ? command : editor).focus();
  function location(error) {
    return (error.line ? 'Line ' + error.line + ' · ' : '') + error.message;
  }

  function writeResult(result) {
    append(result.output);
    if (result.error) append(result.error.name + ': ' + location(result.error) + '\n');
  }

  function action(name) {
    if (name === 'editor' || name === 'shell') { view(name === 'shell'); focus(); return; }
    if (name === 'clear') { consoleOutput.textContent = ''; return; }
    if (name === 'reset') { runtime = createPythonSession(); consoleOutput.textContent = ''; return; }
    if (!['run', 'check'].includes(name)) return;
    let program;
    status.textContent = '';
    try { program = compilePython(editor.value); }
    catch (error) {
      view(false);
      status.textContent = 'SyntaxError: ' + location(error);
      const start = editor.value.split('\n').slice(0, Math.max(0, (error.line ?? 1) - 1))
        .reduce((offset, line) => offset + line.length + 1, 0);
      editor.setSelectionRange(start, start + (editor.value.slice(start).split('\n')[0]?.length ?? 0));
      focus();
      return;
    }
    if (name === 'check') { status.textContent = 'Syntax checked. Program saved in the document.'; return; }
    runtime = createPythonSession();
    view(true);
    writeResult(runtime.run(program));
    focus();
  }

  function insert(text, offset = text.length) {
    const field = showShell ? command : editor;
    focus();
    const start = field.selectionStart, end = field.selectionEnd;
    if (field.value.length - (end - start) + text.length > field.maxLength) return;
    field.setRangeText(text, start, end, 'end');
    field.setSelectionRange(start + offset, start + offset);
    if (!showShell) update(editor.value);
  }

  function submit() {
    const source = command.value.trim();
    if (!source) return;
    command.value = '';
    append('>>> ' + source + '\n');
    try { writeResult(runtime.run(compilePython(source), true)); }
    catch (error) { append('SyntaxError: ' + location(error) + '\n'); }
  }

  function indent() {
    if (showShell) return;
    const before = editor.value.slice(0, editor.selectionStart).split('\n').at(-1);
    const spaces = before.match(/^ */)[0].length + (before.trimEnd().endsWith(':') ? 4 : 0);
    insert('\n' + ' '.repeat(spaces));
  }

  root.addEventListener('click', event => {
    const name = event.target.closest('button')?.dataset.python;
    if (name) action(name);
  });
  root.querySelector('form').addEventListener('submit', event => { event.preventDefault(); submit(); });
  editor.addEventListener('input', () => { status.textContent = ''; update(editor.value); });
  root.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && ['r', 'b'].includes(key)) {
      event.preventDefault();
      action(key === 'r' ? 'run' : 'check');
    } else if (event.target === editor && !event.altKey && !event.metaKey && !event.ctrlKey) {
      if (event.key === 'Enter') { event.preventDefault(); indent(); }
      if (event.key === 'Tab' && !event.shiftKey) { event.preventDefault(); insert('    '); }
    }
  });

  return {
    action, insert, focus,
    get shell() { return showShell; },
    edit(key) {
      const field = showShell ? command : editor;
      if (key === 'enter' || key === 'approximate') { if (showShell) submit(); else indent(); return true; }
      if (key === 'tab' && !showShell) { insert('    '); return true; }
      if (key.startsWith('move:') || key.startsWith('history:')) {
        const direction = key.endsWith('-1') ? -1 : 1;
        const start = field.selectionStart, end = field.selectionEnd;
        let next;
        if (key.startsWith('move:')) {
          next = direction < 0 ? start - (start === end ? 1 : 0) : end + (start === end ? 1 : 0);
        } else {
          const before = field.value.slice(0, start).split('\n');
          const row = before.length - 1 + direction, lines = field.value.split('\n');
          if (row < 0 || row >= lines.length) return true;
          next = lines.slice(0, row).reduce((sum, line) => sum + line.length + 1, 0) +
            Math.min(lines[row].length, before.at(-1).length);
        }
        field.setSelectionRange(Math.max(0, next), Math.max(0, next));
        focus();
        return true;
      }
      if (key !== 'delete' && key !== 'clear-entry') return false;
      if (key === 'clear-entry') field.value = '';
      else field.setRangeText('', Math.max(0, field.selectionStart - (field.selectionStart === field.selectionEnd ? 1 : 0)),
        field.selectionEnd, 'end');
      if (!showShell) update(editor.value);
      focus();
      return true;
    },
    render(program, id) {
      root.hidden = !program;
      if (!program) { active = undefined; return; }
      if (id !== active) {
        active = id;
        runtime = createPythonSession();
        consoleOutput.textContent = command.value = status.textContent = '';
        view(false);
      }
      if (editor.value !== program.source) editor.value = program.source;
    },
  };
}
