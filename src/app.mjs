import { catalog } from './engine.mjs';
import { controls } from './controls.mjs';
import { createSession, pageOf, problemOf, reduce } from './session.mjs';
import { decodeDocument, encodeDocument, newDocument, storageKey } from './documents.mjs';
import { format } from './values.mjs';
import { mathDisplay } from './math-display.mjs';
import { calculatorMenu, documentMenu, displayMenu, trigMenu, inequalityMenu, templateMenu, symbolMenu } from './menus.mjs';

const $ = id => document.getElementById(id);
const entry = $('entry'), smallEntry = $('small-entry');
const histories = [$('history'), $('small-history')];
const palette = $('catalog-dialog');
const menuPanel = $('menu-panel');
const native = globalThis.studyCASNative;
const post = (action, data = {}) => globalThis.webkit.messageHandlers.studyCAS.postMessage({ action, ...data });
let state = createSession();
let storageError = '';
try {
  const stored = native ? native.restored : localStorage.getItem(storageKey);
  if (stored) state = createSession(decodeDocument(stored));
} catch (error) {
  storageError = 'Could not restore local document. ' + error.message;
}
let worker, timer, sequence = 0;
let visibleHistory, visibleDigits, shownTabs;
let paletteMode = 'catalog';
let menuName = '';
let menuStack = [];

function dispatch(action) {
  const previous = state;
  state = reduce(state, action);
  if (state.document !== previous.document) {
    try {
      const document = encodeDocument(state.document);
      if (native) post('autosave', { document });
      else localStorage.setItem(storageKey, document);
      storageError = '';
    } catch (error) {
      storageError = 'Autosave unavailable. ' + error.message;
    }
  }
  render();
}

function activeEntry() {
  return state.view === 'handheld' ? smallEntry : entry;
}

function focusEntry(input = activeEntry()) {
  if (input.getClientRects().length === 0 || input.disabled) input = activeEntry();
  input.focus({ preventScroll: true });
  input.setSelectionRange(state.start, state.end);
}

function drawHistory(rows, digits) {
  for (const history of histories) {
    history.replaceChildren();
    for (const [index, row] of rows.entries()) {
      const line = document.createElement('div');
      line.className = 'calculation';
      for (const [side, value] of [row.source, format(row.result, digits)].entries()) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.pick = index * 2 + side;
        button.title = side ? format(row.result, 17) : row.source;
        button.setAttribute('aria-label', (side ? 'Recall result ' : 'Recall expression ') + value);
        if (side && value.length <= 180) button.append(mathDisplay(row.result, digits));
        else button.textContent = value;
        line.append(button);
      }
      history.append(line);
    }
    history.scrollTop = history.scrollHeight;
  }
}

function drawTabs() {
  const tabs = $('pages');
  tabs.replaceChildren();
  for (const [problem, item] of state.document.problems.entries()) {
    for (const [page] of item.pages.entries()) {
      const button = document.createElement('button');
      button.dataset.page = problem + ',' + page;
      button.textContent = (problem + 1) + '.' + (page + 1) + ' Calculator';
      const selected = !state.inScratch && problem === state.problem && page === state.page;
      button.setAttribute('aria-pressed', String(selected));
      tabs.append(button);
    }
  }
  if (state.inScratch) {
    const button = document.createElement('button');
    button.dataset.action = 'scratch';
    button.setAttribute('aria-pressed', 'true');
    button.textContent = 'Scratchpad';
    tabs.append(button);
  }
}

function render() {
  const page = pageOf(state), settings = state.document.settings;
  $('workbench').dataset.view = state.view;
  $('device-display').classList.toggle('inactive', state.preview === 'computer');
  smallEntry.disabled = state.preview === 'computer';
  const title = state.inScratch ? 'Scratchpad · Calculate' : 'Calculator';
  $('page-title').textContent = title;
  $('display-title').textContent = state.inScratch ? 'Scratchpad' : (state.problem + 1) + '.' + (state.page + 1) + '  Calculator';
  $('settings-status').textContent = settings.mode + ' · ' + settings.angle;
  $('message').textContent = state.error || (state.pending ? 'Calculating… Esc cancels.' : storageError || state.notice);
  for (const input of [entry, smallEntry]) {
    if (input.value !== state.input) input.value = state.input;
    if (input.selectionStart !== state.start || input.selectionEnd !== state.end) input.setSelectionRange(state.start, state.end);
    input.setAttribute('aria-invalid', String(Boolean(state.error)));
  }
  if (visibleHistory !== page.history || visibleDigits !== settings.digits) {
    drawHistory(page.history, settings.digits);
    visibleHistory = page.history;
    visibleDigits = settings.digits;
  }
  for (const history of histories) {
    const selected = history.querySelector('[aria-pressed="true"]');
    const next = history.querySelector('[data-pick="' + state.picked + '"]');
    if (selected !== next) {
      selected?.setAttribute('aria-pressed', 'false');
      next?.setAttribute('aria-pressed', 'true');
      if (next) next.scrollIntoView({ block: 'nearest', container: 'nearest' });
    }
  }
  const tabs = state.document.problems.map(item => item.pages.length).join(',') +
    ';' + state.problem + '.' + state.page + ';' + state.inScratch;
  if (tabs !== shownTabs) {
    drawTabs();
    shownTabs = tabs;
  }
  for (const key of ['ctrl', 'shift']) $('key-' + key).setAttribute('aria-pressed', String(state.latch === key));
}

function stopWorker() {
  if (native && state.pending) post('cancel');
  worker?.terminate();
  worker = null;
  clearTimeout(timer);
}

function receiveResult(data) {
  if (state.pending?.id !== data.id) return;
  clearTimeout(timer);
  dispatch({ type: 'resolve', response: data });
}

function evaluate(forceApproximate = false) {
  if (state.picked >= 0) {
    const row = pageOf(state).history[Math.floor(state.picked / 2)];
    insert(state.picked % 2 ? format(row.result, 17, 0, true) : row.source);
    return;
  }
  if (!state.input.trim() || state.pending) return;
  if (state.input.includes('□')) {
    const slot = state.input.indexOf('□');
    dispatch({ type: 'cancel', message: 'Fill each template field before calculating.' });
    dispatch({ type: 'selection', start: slot, end: slot + 1 });
    focusEntry();
    return;
  }
  const pending = { id: ++sequence, source: state.input, forceApproximate };
  try {
    dispatch({ type: 'start', pending });
    const request = { ...pending, ans: pageOf(state).ans, variables: problemOf(state).variables, settings: state.document.settings };
    if (native) post('calculate', { payload: JSON.stringify(request) });
    else {
      worker ??= new Worker(new URL('./src/worker.mjs', document.baseURI), { type: 'module' });
      worker.onmessage = ({ data }) => receiveResult(data);
      worker.onerror = () => {
        stopWorker();
        dispatch({ type: 'cancel', message: 'Calculation worker failed.' });
      };
      worker.postMessage(request);
    }
    timer = setTimeout(() => {
      stopWorker();
      dispatch({ type: 'cancel', message: 'Calculation timed out.' });
    }, 3000);
  } catch (error) {
    stopWorker();
    dispatch({ type: 'cancel', message: 'Could not start calculation. ' + error.message });
  }
}

function insert(text, offset = text.length) {
  const focused = document.activeElement;
  dispatch({ type: 'insert', text, offset });
  focusEntry(focused === smallEntry ? smallEntry : activeEntry());
}

function browseHistory(direction) {
  const end = pageOf(state).history.length * 2 - 1;
  const index = state.picked < 0 ? (direction < 0 ? end : -1) : Math.max(0, state.picked + direction);
  dispatch({ type: 'pick', index: index > end ? -1 : index });
}

function catalogEntries() {
  const query = $('filter').value.toLowerCase();
  const commands = paletteMode === 'variables' ? Object.keys(problemOf(state).variables).sort() : catalog;
  $('commands').replaceChildren();
  for (const name of commands.filter(name => name.toLowerCase().includes(query))) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.command = name;
    button.textContent = name + (paletteMode === 'catalog' ? '( )' : '');
    $('commands').append(button);
  }
  if (!$('commands').firstElementChild) $('commands').textContent = 'No matching entries';
}

function showPalette(mode) {
  paletteMode = mode;
  palette.querySelector('h2').textContent = mode === 'variables' ? 'Variables' : 'Catalog';
  $('filter').value = '';
  catalogEntries();
  palette.showModal();
  $('filter').focus();
}

function replaceContext(type, fields = {}) {
  stopWorker();
  dispatch({ type, ...fields });
  focusEntry();
}

function closeMenu() {
  menuPanel.hidden = true;
  menuName = '';
  menuStack = [];
}

function drawMenu() {
  const { label, items } = menuStack.at(-1);
  menuPanel.replaceChildren();
  menuPanel.setAttribute('aria-label', label);
  const header = document.createElement('header');
  header.textContent = label;
  menuPanel.append(header);
  const list = document.createElement('div');
  list.className = 'menu-items';
  if (menuStack.length > 1) {
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = '‹  ' + menuStack.at(-2).label;
    back.dataset.action = 'menu-back';
    list.append(back);
  }
  for (const item of items) {
    const button = document.createElement('button');
    button.type = 'button';
    const label = (item.key ? item.key + ' ' : '') + item.label;
    button.textContent = label;
    button.setAttribute('aria-label', label);
    if (item.items) button.classList.add('submenu');
    button.disabled = (item.action === 'undo' && !state.undo) ||
      (item.action === 'preview:computer' && state.view === 'handheld');
    button.addEventListener('click', event => {
      event.stopPropagation();
      if (item.items) {
        menuStack.push(item);
        drawMenu();
      } else {
        closeMenu();
        if (item.command) insert(item.command + '()', item.command.length + 1);
        else named(item.action);
      }
    });
    if (item.key) button.dataset.shortcut = item.key;
    list.append(button);
  }
  menuPanel.append(list);
  const focus = list.querySelector('button:not([disabled]):not([data-action="menu-back"])') ?? list.querySelector('button');
  focus?.focus({ preventScroll: true });
}

function openMenu(name, label, items) {
  if (menuName === name) { closeMenu(); focusEntry(); return; }
  menuName = name;
  menuStack = [{ label, items }];
  const useSmall = state.view === 'handheld' || (state.view === 'dual' && state.preview === 'handheld' && document.activeElement === smallEntry);
  $(useSmall ? 'small-menu-host' : 'large-menu-host').append(menuPanel);
  menuPanel.hidden = false;
  drawMenu();
}

function useMenuKey(key) {
  if (!menuName) return false;
  if (key === 'Escape') { closeMenu(); focusEntry(); return true; }
  if (key === 'ArrowLeft') { named('menu-back'); return true; }
  if (/^[0-9]$/.test(key)) {
    menuPanel.querySelector(`[data-shortcut="${key}"]:not([disabled])`)?.click();

    return true;
  }
  if (key === 'Enter' || key === 'ArrowRight') {
    if (menuPanel.contains(document.activeElement)) document.activeElement.click();
    return true;
  }
  if (key === 'ArrowUp' || key === 'ArrowDown') {
    const buttons = Array.from(menuPanel.querySelectorAll('button:not([disabled])'));
    const current = buttons.indexOf(document.activeElement);
    buttons[(current + (key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length]?.focus();
    return true;
  }
  return false;
}

function templateField(backward) {
  const slot = backward ? (state.start > 0 ? state.input.lastIndexOf('□', state.start - 1) : -1)
    : state.input.indexOf('□', state.end);
  if (slot < 0) return false;
  dispatch({ type: 'selection', start: slot, end: slot + 1 });
  focusEntry();
  return true;
}

function escape() {
  if (menuName) { closeMenu(); focusEntry(); return; }
  if (state.pending) {
    stopWorker();
    dispatch({ type: 'cancel', message: 'Calculation cancelled.' });
  } else dispatch({ type: 'cancel' });
  focusEntry();
}

function named(action) {
  switch (action) {
    case 'escape': escape(); return;
    case 'tab': templateField(false); return;
    case 'clear-entry': dispatch({ type: 'input', input: '', start: 0, end: 0 }); focusEntry(); return;
    case 'convert-decimal': {
      if (!state.input && pageOf(state).ans) insert('ans');
      evaluate(true);
      return;
    }
    case 'catalog': case 'variables': showPalette(action); return;
    case 'enter': case 'approximate': evaluate(action === 'approximate' || state.latch === 'ctrl'); return;
    case 'delete': case 'clear': case 'undo': dispatch({ type: action }); focusEntry(); return;
    case 'scratch': case 'addPage': case 'addProblem': replaceContext(action); return;
    case 'file-menu': openMenu(action, 'Document', documentMenu); return;
    case 'calc-menu': openMenu(action, 'Calculator', calculatorMenu); return;
    case 'display-menu': openMenu(action, 'Display', displayMenu); return;
    case 'home-menu': openMenu(action, 'Home', [
      { label: 'Scratchpad Calculate', action: 'scratch' },
      { label: 'New Document', action: 'new' },
      { label: 'Open Document…', action: 'open' },
      { label: 'Document Settings…', action: 'settings' },
    ]); return;
    case 'trig-menu': openMenu(action, 'Trigonometry', trigMenu); return;
    case 'template-menu': openMenu(action, 'Templates', templateMenu); return;
    case 'symbol-menu': openMenu(action, 'Symbols', symbolMenu); return;
    case 'inequality-menu': openMenu(action, 'Relations', inequalityMenu); return;
    case 'logic-menu': openMenu(action, 'Logic', ['and', 'or', 'not'].map(label => ({ label, action: 'emit: ' + label + ' ' }))); return;
    case 'menu-back':
      if (menuStack.length > 1) { menuStack.pop(); drawMenu(); }
      else { closeMenu(); focusEntry(); }
      return;
    case 'new':
      if ((!state.document.problems.some(p => p.pages.some(page => page.history.length) || Object.keys(p.variables).length) && !state.input) ||
          window.confirm('Start a new document? Save a copy first to keep the current document.')) {
        replaceContext('document', { document: newDocument() });
      }
      return;
    case 'open': if (native) post('open'); else $('open-file').click(); return;
    case 'save': {
      try {
        const contents = encodeDocument(state.document);
        if (native) { post('save', { document: contents }); return; }
        const file = new Blob([contents], { type: 'application/json' });
        const url = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'calculator.studycas';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      } catch (error) {
        $('message').textContent = error.message;
      }
      return;
    }
    case 'settings': {
      const form = $('settings-form');
      for (const [key, value] of Object.entries(state.document.settings)) {
        if (form.elements.namedItem(key)) form.elements.namedItem(key).value = value;
      }
      $('settings-dialog').showModal();
      return;
    }
  }
  const [, kind, argument] = /^(move|history|latch|template|view|preview|emit|command):(.+)$/.exec(action) ?? [];
  switch (kind) {
    case 'move': dispatch({ type: 'move', direction: Number(argument) }); focusEntry(); break;
    case 'history': browseHistory(Number(argument)); focusEntry(); break;
    case 'latch': dispatch({ type: 'latch', key: argument }); focusEntry(); break;
    case 'view': dispatch({ type: 'view', view: argument }); focusEntry(); break;
    case 'preview': dispatch({ type: 'preview', preview: argument }); focusEntry(); break;
    case 'emit': insert(argument); break;
    case 'command': insert(argument + '()', argument.length + 1); break;
    case 'template': {
      const selection = state.input.slice(state.start, state.end);
      const content = selection && selection !== '□' ? selection : '□';
      const [text, offset] = {
        fraction: ['(' + content + ')/(□)', content === '□' ? 1 : content.length + 4],
        sqrt: ['sqrt(' + content + ')', content === '□' ? 5 : content.length + 6],
        list: ['{' + content + '}', content === '□' ? 1 : content.length + 2],
        matrix: ['[' + content + ',□;□,□]', content === '□' ? 1 : content.length + 2]
      }[argument];
      insert(text, offset);
      break;
    }
    default:
      if (action.length === 1 || action === 'ans') insert(state.latch === 'shift' ? action.toUpperCase() : action);
  }
}

for (const [zone, row] of controls) {
  const container = document.createElement('div');
  container.className = 'key-zone zone-' + zone;
  let touchpad;
  if (zone === 'navigation') {
    touchpad = document.createElement('div');
    touchpad.className = 'touchpad';
    container.append(touchpad);
  }
  for (const [id, label, action, secondary, secondaryAction] of row) {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'key-' + id;
    button.dataset.action = action;
    button.className = 'key';
    if (/^[0-9]$/.test(id) || ['point', 'negative'].includes(id)) button.classList.add('digit');
    if (secondaryAction) button.dataset.secondary = secondaryAction;
    button.setAttribute('aria-label', id.length === 1 ? label : id.replace('-', ' '));
    const top = document.createElement('span');
    top.className = 'secondary';
    top.textContent = secondary ?? '';
    button.append(top);
    if (label === 'book') {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 16');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute('d', 'M12 4C9 1 5 1 2 3v10c3-2 7-2 10 1 3-3 7-3 10-1V3c-3-2-7-2-10 1v10');
      svg.append(path);
      button.append(svg);
    } else button.append(label);
    (touchpad && ['up', 'left', 'center', 'right', 'down'].includes(id) ? touchpad : container).append(button);
  }
  $('keypad').append(container);
}

document.addEventListener('pointerdown', event => {
  if (event.target.closest('#keypad button') && (menuName || [entry, smallEntry].includes(document.activeElement))) {
    event.preventDefault();
  }
});
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) {
    if (menuName && !menuPanel.contains(event.target)) closeMenu();
    return;
  }
  const { action, secondary, pick, page, command } = button.dataset;
  if (action) {
    const menuKey = { 'history:-1': 'ArrowUp', 'history:1': 'ArrowDown', 'move:-1': 'ArrowLeft', 'move:1': 'ArrowRight', enter: 'Enter' };
    if (menuName && useMenuKey(menuKey[action] ?? action)) return;
    if (menuName && !action.endsWith('-menu') && action !== 'menu-back' && action !== 'escape') closeMenu();
    const alternate = state.latch === 'ctrl' && secondary;
    if (alternate) dispatch({ type: 'latch', key: 'ctrl' });
    named(alternate || action);
  }
  if (pick !== undefined) {
    dispatch({ type: 'pick', index: Number(pick) });
    evaluate();
  }
  if (page) {
    const [problem, index] = page.split(',').map(Number);
    replaceContext('page', { problem, page: index });
  }
  if (command) {
    palette.close();
    if (paletteMode === 'variables') insert(command);
    else insert(command + '()', command.length + 1);
  }
});

for (const input of [entry, smallEntry]) {
  input.addEventListener('input', () => dispatch({ type: 'input', input: input.value, start: input.selectionStart, end: input.selectionEnd }));
  input.addEventListener('pointerup', () => dispatch({ type: 'selection', start: input.selectionStart, end: input.selectionEnd }));
  input.addEventListener('keyup', event => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      dispatch({ type: 'selection', start: input.selectionStart, end: input.selectionEnd });
    }
  });
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey && templateField(event.shiftKey)) event.preventDefault();
    if (event.key === 'Enter' && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      const mac = /Mac|iPhone|iPad/.test(navigator.platform);
      evaluate(mac ? event.metaKey : event.ctrlKey);
    } else if (['ArrowUp', 'ArrowDown'].includes(event.key) && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      browseHistory(event.key === 'ArrowUp' ? -1 : 1);
    } else if (event.key === 'Delete' && state.picked >= 0) {
      event.preventDefault();
      dispatch({ type: 'delete' });
    }
  });
}

document.addEventListener('keydown', event => {
  if (!event.isComposing && useMenuKey(event.key)) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (event.key === 'Escape' && !document.querySelector('dialog[open]') && !event.isComposing) escape();
}, true);
document.querySelector('.paper').addEventListener('contextmenu', event => {
  event.preventDefault();
  named('calc-menu');
});

$('entry-form').addEventListener('submit', event => { event.preventDefault(); evaluate(); focusEntry(); });
$('filter').addEventListener('input', catalogEntries);
$('catalog-dialog').addEventListener('submit', event => {
  if (event.submitter?.value === 'close' && document.activeElement !== $('filter')) return;
  event.preventDefault();
  $('commands').querySelector('button')?.click();
});
$('settings-form').addEventListener('submit', event => {
  if (event.submitter?.value !== 'apply') return;
  const settings = Object.fromEntries(new FormData(event.target));
  settings.digits = Number(settings.digits);
  if (state.pending) {
    stopWorker();
    dispatch({ type: 'cancel' });
  }
  dispatch({ type: 'settings', settings });
});
function openDocument(contents) {
  try {
    const opened = decodeDocument(contents);
    const hasWork = state.document.problems.some(p => p.pages.some(page => page.history.length) || Object.keys(p.variables).length);
    if ((!hasWork && !state.input) || window.confirm('Replace the current document? Save a copy first to keep it.')) {
      replaceContext('document', { document: opened });
    }
  } catch (error) {
    $('message').textContent = 'Could not open document. ' + error.message;
  }
}
$('open-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 32_000_000) throw new RangeError('File exceeds the supported size.');
    openDocument(await file.text());
  } catch (error) { $('message').textContent = 'Could not open document. ' + error.message; }
});

render();
focusEntry();
if (native) {
  native.receive = response => receiveResult(JSON.parse(response));
  native.open = openDocument;
  native.report = message => { $('message').textContent = message; };
} else if ('serviceWorker' in navigator) {
  fetch('./offline.js', { method: 'HEAD' }).then(response => {
    if (response.ok) return navigator.serviceWorker.register('./offline.js');
  }).catch(() => {});
}
