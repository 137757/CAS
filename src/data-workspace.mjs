import { numeric, real } from './numbers.mjs';
import { columnLetter, sheetWidth, sheetHeight, validListName, plotTypes, dataModel, statsColumn } from './data.mjs';
import { format } from './values.mjs';
import { graphDisplay } from './graph.mjs';

function element(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createSheet(root, update, quickGraph) {
  const note = element('output', { role: 'status' });
  const scroller = element('div', { class: 'sheet-scroll' });
  const table = element('table', { 'aria-label': 'Lists & Spreadsheet' });
  scroller.append(table);
  const dialog = element('dialog');
  const form = element('form');
  dialog.append(form);
  root.append(scroller, note, dialog);
  let sheet, values, settings, page, active, anchor, selected = [], selectedRow = 0, count = 24;

  function field(kind, key, label, value) {
    const input = element('input', { 'data-kind': kind, 'data-key': key, 'aria-label': label,
      autocomplete: 'off', spellcheck: 'false', maxlength: kind === 'names' ? 24 : 2048 });
    input.value = value ?? '';
    return input;
  }

  function showSelection() {
    for (const column of table.querySelectorAll('[data-column]')) {
      const chosen = selected.includes(column.dataset.column);
      column.classList.toggle('sheet-column-selected', chosen);
      const button = column.querySelector('button');
      if (button) button.setAttribute('aria-pressed', String(chosen));
    }
    for (const row of table.tBodies[0]?.rows ?? []) {
      row.classList.toggle('sheet-row-selected', Number(row.dataset.row) === selectedRow);
    }
  }

  function selectColumns(column, extend) {
    selectedRow = 0;
    if (!extend || !anchor) anchor = column;
    const low = Math.min(anchor.charCodeAt(0), column.charCodeAt(0));
    const high = Math.max(anchor.charCodeAt(0), column.charCodeAt(0));
    selected = Array.from({ length: high - low + 1 }, (_, i) => String.fromCharCode(low + i));
    showSelection();
  }

  function draw() {
    const focus = active?.dataset;
    const refocus = root.contains(document.activeElement) && document.activeElement === active;
    table.replaceChildren();
    const header = table.createTHead();
    const names = header.insertRow(), formulas = header.insertRow();
    names.append(element('th', { scope: 'col' }));
    formulas.append(element('th', { scope: 'row' }, '='));
    for (let col = 0; col < sheetWidth; col++) {
      const letter = columnLetter(col), key = letter.toLowerCase();
      const heading = element('th', { scope: 'col', 'data-column': key });
      const selector = element('button', { type: 'button', 'aria-label': 'Select column ' + letter }, letter);
      selector.onclick = event => selectColumns(key, event.shiftKey);
      selector.onkeydown = event => {
        if (!event.shiftKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        const next = col + (event.key === 'ArrowLeft' ? -1 : 1);
        if (next < 0 || next >= sheetWidth) return;
        event.preventDefault();
        const nextKey = columnLetter(next).toLowerCase();
        selectColumns(nextKey, true);
        table.querySelector('th[data-column="' + nextKey + '"] button').focus();
      };
      heading.append(selector);
      heading.append(field('names', key, 'Column ' + letter + ' name', sheet.names[key]));
      names.append(heading);
      const formula = field('formulas', key, 'Column ' + letter + ' formula', sheet.formulas[key]);
      formula.readOnly = Boolean(statsColumn(sheet, key));
      formula.title = values.errors.get(page + ':' + key) ?? '';
      const formulaCell = formulas.insertCell();
      formulaCell.dataset.column = key;
      formulaCell.append(formula);
    }
    table.createTBody();
    appendRows(1);
    active = focus && table.querySelector('[data-kind="' + focus.kind + '"][data-key="' + focus.key + '"]');
    if (refocus) active?.focus();
    extendViewport();
  }

  function appendRows(start) {
    const body = table.tBodies[0];
    for (let row = start; row <= count; row++) {
      const line = body.insertRow();
      line.dataset.row = row;
      line.append(element('th', { scope: 'row' }, row));
      for (let col = 0; col < sheetWidth; col++) {
        const letter = columnLetter(col), key = letter.toLowerCase() + row;
        const value = values.read(page, key);
        const error = values.errors.get(page + ':' + key);
        const display = error ? 'Error' : value.type !== 'undef' ?
          (value.type === 'string' ? value.value : format(value, settings.digits)) : sheet.cells[key] === '_' ? '_' : '';
        const input = field('cells', key, letter + row, display);
        input.title = error ?? '';
        input.readOnly = Boolean(sheet.formulas[key[0]] || statsColumn(sheet, key[0]));
        const cell = line.insertCell();
        cell.dataset.column = key[0];
        cell.append(input);
      }
    }
    showSelection();
  }

  function grow() {
    if (!sheet || root.hidden || count >= sheetHeight) return;
    const start = count + 1;
    count = Math.min(count + 24, sheetHeight);
    appendRows(start);
  }
  function extendViewport() {
    if (!sheet || root.hidden || !scroller.clientHeight || !table.tBodies.length) return;
    while (count < sheetHeight && scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 120) grow();
  }
  scroller.addEventListener('scroll', extendViewport);
  new ResizeObserver(extendViewport).observe(scroller);

  function commit(input, source = input.value) {
    const { kind, key } = input.dataset;
    if (input.readOnly) return;
    const text = source.trim();
    const next = kind === 'names' ? text.toLowerCase() : text;
    if (next && kind === 'names' && (!validListName(next) ||
        (values.owners.has(next) && sheet.names[key] !== next))) {
      note.textContent = 'Use a unique list name, such as time or distance.';
      input.value = sheet.names[key] ?? '';
      return;
    }
    if ((sheet[kind][key] ?? '') === next) return;
    const updated = { ...sheet[kind] };
    if (next) updated[key] = next;
    else delete updated[key];
    note.textContent = '';
    update({ ...sheet, [kind]: updated });
  }

  function focusCell(kind, key) {
    table.querySelector('[data-kind="' + kind + '"][data-key="' + key + '"]')?.focus();
  }
  root.addEventListener('focusin', event => {
    if (!event.target.dataset.kind) return;
    if (event.target !== active) { selected = []; selectedRow = 0; anchor = undefined; showSelection(); }
    active = event.target;
    const { kind, key } = active.dataset;
    if (!active.readOnly) active.value = sheet[kind][key] ?? '';
    active.select();
  });
  root.addEventListener('focusout', event => {
    if (!event.target.dataset.kind || !sheet || !table.contains(event.target)) return;
    const origin = page;
    const input = event.target, source = input.value;
    queueMicrotask(() => {
      if (page === origin && sheet && table.contains(input)) commit(input, source);
    });
    // Restore the calculated value even when the source was unchanged.
    if (table.contains(event.target) && event.target.dataset.kind === 'cells') {
      const value = values.read(page, event.target.dataset.key);
      event.target.value = event.target.title ? 'Error' : value.type === 'undef' ?
        (event.target.value === '_' ? '_' : '') : value.type === 'string' ? value.value : format(value, settings.digits);
    }
  });
  table.addEventListener('keydown', event => {
    const input = event.target;
    if (!input.dataset.kind) return;
    if (event.key === 'Escape') {
      input.value = sheet[input.dataset.kind][input.dataset.key] ?? '';
      input.blur();
    }
    if (['Enter', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      move(event.key === 'ArrowUp' ? -1 : 1);
    }
  });
  function move(step) {
    if (!active) return;
    const { kind, key } = active.dataset;
    const row = kind === 'names' ? -1 : kind === 'formulas' ? 0 : Number(key.slice(1));
    const next = Math.max(-1, Math.min(sheetHeight, row + step));
    commit(active);
    if (next >= count - 4) grow();
    focusCell(next < 0 ? 'names' : next === 0 ? 'formulas' : 'cells', key[0] + (next > 0 ? next : ''));
  }

  table.addEventListener('paste', event => {
    if (event.target.dataset.kind !== 'cells' || event.target.readOnly) return;
    const text = event.clipboardData.getData('text/plain');
    if (!/[\t\r\n]/.test(text)) return;
    event.preventDefault();
    const start = event.target.dataset.key;
    const col = start.charCodeAt(0) - 97, row = Number(start.slice(1));
    const cells = { ...sheet.cells };
    for (const [dy, line] of text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n').slice(0, sheetHeight - row + 1).entries()) {
      for (const [dx, value] of line.split('\t').slice(0, sheetWidth - col).entries()) {
        const column = columnLetter(col + dx).toLowerCase();
        if (sheet.formulas[column] || statsColumn(sheet, column)) continue;
        const key = column + (row + dy);
        if (value.trim()) cells[key] = value.trim().slice(0, 2048);
        else delete cells[key];
      }
      count = Math.max(count, row + dy);
    }
    update({ ...sheet, cells });
  });
  function graphSelection() {
    const columns = selected.length ? selected : active ? [active.dataset.key[0]] : [];
    if (!columns.length || columns.length > 2 || columns.some(column => !sheet.names[column])) {
      note.textContent = 'Select one or two adjacent named columns.';
      return;
    }
    quickGraph({ x: sheet.names[columns[0]], y: sheet.names[columns[1]] ?? '' });
  };

  function wizard(title, fields, submit) {
    const heading = element('h2', {}, title);
    const error = element('output', { role: 'status' });
    form.replaceChildren(heading);
    for (const [key, label, value = '', required = true] of fields) {
      const row = element('label', {}, label + ' ');
      const input = element('input', { name: key, spellcheck: 'false', autocomplete: 'off', maxlength: '48' });
      input.required = required;
      input.value = value;
      row.append(input);
      form.append(row);
    }
    const buttons = element('div', { class: 'dialog-actions' });
    const ok = element('button', { type: 'submit' }, 'OK');
    const cancel = element('button', { type: 'button' }, 'Cancel');
    cancel.onclick = () => dialog.close();
    buttons.append(ok, cancel);
    form.append(error, buttons);
    form.onsubmit = event => {
      event.preventDefault();
      try {
        const afterClose = submit(Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim().toLowerCase()])));
        dialog.close();
        afterClose?.();
      } catch (failure) { error.textContent = failure.message; }
    };
    dialog.showModal();
    form.querySelector('input')?.select();
  }

  const currentColumn = () => selected[0] ?? active?.dataset.key[0] ?? 'a';
  function busy(column) {
    return Boolean(sheet.names[column] || sheet.formulas[column] || statsColumn(sheet, column) ||
      Object.keys(sheet.cells).some(key => key[0] === column));
  }

  function statistics(kind) {
    const title = { one: 'One-Variable Statistics', two: 'Two-Variable Statistics',
      'linear-mx': 'Linear Regression (mx+b)', 'linear-ab': 'Linear Regression (a+bx)' }[kind];
    const first = currentColumn(), next = String.fromCharCode(Math.min(112, first.charCodeAt(0) + 1));
    const free = Array.from({ length: sheetWidth - 1 }, (_, i) => columnLetter(i).toLowerCase())
      .find((column, i) => !busy(column) && !busy(columnLetter(i + 1).toLowerCase()));
    wizard(title, [
      ['x', kind === 'one' ? 'X1 List' : 'X List', first + '[]'],
      ...(kind === 'one' ? [] : [['y', 'Y List', (selected[1] ?? next) + '[]']]),
      ['frequency', 'Frequency List', '', false], ['destination', '1st Result', free ? free + '[]' : ''],
    ], ({ x, y = '', frequency, destination }) => {
      const first = destination.replace(/\[\]$/, '');
      if (!/^[a-o]$/.test(first)) throw new Error('Choose two adjacent result columns, starting at a[] through o[].');
      const second = String.fromCharCode(first.charCodeAt(0) + 1);
      const existing = sheet.statistics?.[first];
      if (!existing && (busy(first) || busy(second))) throw new Error('Choose two empty columns for the results.');
      if ([x, y, frequency].some(source => source === first + '[]' || source === second + '[]')) {
        throw new Error('The input and result columns must differ.');
      }
      const request = { kind, x, y, frequency };
      values.analyze(page, request);
      update({ ...sheet, statistics: { ...sheet.statistics, [first]: request } });
      return () => focusCell('cells', first + '1');
    });
  }

  function goTo(address) {
    const key = address.toLowerCase();
    if (!/^[a-p][1-9]\d{0,2}$/.test(key) || Number(key.slice(1)) > sheetHeight) {
      throw new Error('Enter a cell address from A1 to P' + sheetHeight + '.');
    }
    while (Number(key.slice(1)) > count) grow();
    return () => focusCell('cells', key);
  }

  function fill() {
    const key = active?.dataset.kind === 'cells' ? active.dataset.key : '';
    const source = sheet.cells[key];
    if (!source) { note.textContent = 'Select a cell containing the value or formula to fill.'; return; }
    const row = Number(key.slice(1));
    wizard('Fill', [['end', 'Last Cell', key[0] + Math.min(row + 1, sheetHeight)]], ({ end }) => {
      const last = Number(end.slice(1));
      if (!/^[a-p][1-9]\d{0,2}$/.test(end) || end[0] !== key[0] || last <= row || last > sheetHeight) {
        throw new Error('Choose a cell below the source in the same column.');
      }
      const cells = { ...sheet.cells };
      for (let target = row + 1; target <= last; target++) {
        cells[key[0] + target] = !source.startsWith('=') ? source : source.replace(
          /"(?:[^"\\]|\\.)*"|\b([a-p])([1-9]\d{0,2})\b/gi,
          (match, column, reference) => column ? column + (Number(reference) + target - row) : match);
      }
      update({ ...sheet, cells });
    });
  }

  function sortColumns() {
    const columns = selected.length ? selected : [currentColumn()];
    if (columns.some(column => sheet.formulas[column] || statsColumn(sheet, column))) {
      note.textContent = 'Select columns with manually entered values to sort.';
      return;
    }
    wizard('Sort', [['key', 'Sort By', columns[0]], ['order', 'Order', 'Ascending']], ({ key, order }) => {
      if (!columns.includes(key) || !['ascending', 'descending'].includes(order)) {
        throw new Error('Choose a selected column and Ascending or Descending.');
      }
      const cells = { ...sheet.cells };
      const last = Math.max(0, ...Object.keys(cells).filter(key => columns.includes(key[0])).map(key => Number(key.slice(1))));
      const rows = Array.from({ length: last }, (_, i) => {
        const row = i + 1;
        const value = values.read(page, key + row);
        if (value.type !== 'undef' && (!numeric(value) || !Number.isFinite(real(value)))) {
          throw new Error('The sort column must contain numbers.');
        }
        return { row, number: value.type === 'undef' ? null : real(value) };
      });
      const sign = order === 'ascending' ? 1 : -1;
      rows.sort((a, b) => a.number === null ? (b.number === null ? 0 : 1) :
        b.number === null ? -1 : sign * (a.number - b.number));
      for (const [index, { row }] of rows.entries()) for (const column of columns) {
        const value = sheet.cells[column + row];
        const destination = column + (index + 1);
        if (value === undefined) delete cells[destination];
        else cells[destination] = value;
      }
      update({ ...sheet, cells });
    });
  }

  function tool(action) {
    if (action === 'sheet-quick') graphSelection();
    if (action === 'sheet-recalculate') update({ ...sheet });
    if (action === 'sheet-select-column') selectColumns(currentColumn(), false);
    if (action === 'sheet-select-row' && active?.dataset.kind === 'cells') {
      selected = []; anchor = undefined; selectedRow = Number(active.dataset.key.slice(1)); showSelection();
    }
    if (action === 'sheet-goto') wizard('Go To', [['address', 'Cell', active?.dataset.key ?? 'a1']], ({ address }) => goTo(address));
    if (action === 'sheet-fill') fill();
    if (action === 'sheet-sort') sortColumns();
    if (action === 'sheet-clear') {
      const column = currentColumn();
      const stats = statsColumn(sheet, column);
      const formulas = { ...sheet.formulas }, statistics = { ...sheet.statistics };
      delete formulas[column];
      if (stats) delete statistics[stats[0]];
      const cells = Object.fromEntries(Object.entries(sheet.cells).filter(([key]) => key[0] !== column));
      update({ ...sheet, cells, formulas, statistics });
    }
    if (action.startsWith('sheet-stat:')) statistics(action.slice(11));
    if (action === 'sheet-summary') wizard('Summary Plot', [
      ['x', 'X List', sheet.names[currentColumn()] ?? ''], ['y', 'Summary List'],
    ], ({ x, y }) => {
      if ([x, y].some(name => values.variables[name]?.type !== 'list')) throw new Error('Choose two named lists.');
      quickGraph({ x, y, type: 'bar' });
    });
  }

  return {
    tool,
    render(next, result, prefs, index) {
      root.hidden = !next;
      if (!next) { sheet = undefined; active = undefined; return; }
      if (sheet === next && values === result && settings === prefs && page === index) return;
      if (!sheet || page !== index) { active = anchor = undefined; selected = []; selectedRow = 0; count = 24; note.textContent = ''; }
      sheet = next; values = result; settings = prefs; page = index;
      count = Math.max(count, ...Object.keys(sheet.cells).map(key => Number(key.slice(1))),
        ...Object.keys(sheet.formulas).map(key => values.read(page, key).items?.length ?? 0));
      draw();
    },
    focus() { (active ?? table.querySelector('[data-key="a1"]'))?.focus(); },
    edit(action) {
      if (action === 'enter' || action === 'approximate' || action.startsWith('history:')) {
        move(action === 'history:-1' ? -1 : 1);
        return true;
      }
      if (!active) return false;
      if (action === 'delete' || action === 'clear-entry') {
        if (!active.readOnly) {
          if (action === 'clear-entry') active.value = '';
          else {
            const start = active.selectionStart, end = active.selectionEnd;
            active.setRangeText('', start === end ? Math.max(0, start - 1) : start, end, 'end');
          }
        }
        return true;
      }
      if (['tab', 'move:-1', 'move:1'].includes(action)) {
        const { key, kind } = active.dataset;
        const col = key.charCodeAt(0) - 97 + (action === 'move:-1' ? -1 : 1);
        if (col >= 0 && col < sheetWidth) focusCell(kind, columnLetter(col).toLowerCase() + key.slice(1));
        return true;
      }
      return false;
    },
    insert(text, offset) {
      this.focus();
      if (!active || active.readOnly) return;
      const start = active.selectionStart, end = active.selectionEnd;
      if (active.value.length - (end - start) + text.length > active.maxLength) return;
      active.setRangeText(text, start, end, 'end');
      active.setSelectionRange(start + offset, start + offset);
    },
  };
}

const svgNS = 'http://www.w3.org/2000/svg';
const palette = ['#395aa0', '#a04a39', '#497756', '#735797', '#a47939', '#397983'];
function drawChart(svg, model, config, decimals) {
  const width = Math.max(240, svg.clientWidth), height = Math.max(200, svg.clientHeight);
  const left = 58, right = width - 24, top = 22, bottom = height - 56;
  const display = value => graphDisplay(value, decimals);
  svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  svg.replaceChildren();
  function add(tag, attrs, title) {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (title !== undefined) {
      const label = document.createElementNS(svgNS, 'title');
      label.textContent = title;
      node.append(label);
    }
    svg.append(node);
    return node;
  }
  const line = (x1, y1, x2, y2, stroke = '#4c5560') => add('line', { x1, y1, x2, y2, stroke });
  const label = (x, y, text, anchor = 'middle') => {
    add('text', { x, y, 'text-anchor': anchor }).textContent = text;
  };
  const circle = (x, y, title, color = palette[0]) => {
    const dot = add('circle', { cx: x, cy: y, r: 4, fill: color, tabindex: 0, 'aria-label': title }, title);
    dot.addEventListener('click', () => dot.classList.toggle('picked'));
  };
  const categories = model.categories ?? [];
  if (model.type === 'pie' && categories.length) {
    const total = categories.reduce((sum, [, value]) => sum + value, 0);
    if (!total || !Number.isFinite(total)) return;
    const radius = Math.max(20, Math.min((right - left) / 3.4, (bottom - top) / 2));
    const cx = left + radius, cy = (top + bottom) / 2;
    let angle = -Math.PI / 2;
    categories.forEach(([name, value], index) => {
      const next = angle + value / total * Math.PI * 2;
      const color = palette[index % palette.length], text = name + ' · ' + display(100 * value / total) + '%';
      if (value === total) add('circle', { cx, cy, r: radius, fill: color }, text);
      else if (value) add('path', { d: `M${cx} ${cy} L${cx + radius * Math.cos(angle)} ${cy + radius * Math.sin(angle)}
        A${radius} ${radius} 0 ${next - angle > Math.PI ? 1 : 0} 1 ${cx + radius * Math.cos(next)} ${cy + radius * Math.sin(next)} Z`,
        fill: color, stroke: '#fff' }, text);
      const y = top + 16 * (index + 1);
      if (y < height - 8) {
        add('rect', { x: cx + radius + 12, y: y - 10, width: 9, height: 9, fill: color });
        label(cx + radius + 26, y, text, 'start');
      }
      angle = next;
    });
    return;
  }
  const points = model.points ?? [], bins = model.bins ?? [], box = model.box ?? [];
  if (!points.length && !bins.length && !box.length && !categories.length) {
    line(left, bottom, right, bottom);
    line(left, top, left, bottom);
    return;
  }
  if (model.vertical) {
    const values = points.map(point => point.x);
    const lo = Math.min(...values), hi = Math.max(...values);
    const pad = lo === hi ? Math.abs(lo) * 0.1 || 1 : (hi - lo) * 0.06;
    const span = hi - lo + 2 * pad;
    if (!Number.isFinite(span)) throw new Error('Plot range is outside numeric precision');
    const y = value => bottom - (bottom - top) * ((value - lo + pad) / span);
    const maxCount = Math.max(...points.map(point => point.y));
    const step = Math.max(1, Math.ceil(maxCount / 160));
    const spacing = Math.min(12, (right - left - 12) / maxCount);
    line(left, bottom, right, bottom);
    line(left, top, left, bottom);
    for (let i = 0; i <= 4; i++) {
      const value = lo - pad + span * i / 4;
      line(left - 4, y(value), left + 4, y(value));
      label(left - 8, y(value) + 4, display(value), 'end');
    }
    for (const point of points) for (let i = point.y - point.count + 1; i <= point.y; i += step) {
      circle(left + i * spacing, y(point.x), 'Row ' + point.row + ' · ' + display(point.x));
    }
    return;
  }
  const xs = [...points.map(point => point.x), ...bins.flatMap(bin => [bin.x, bin.x + model.width]), ...box];
  const ys = [...points.map(point => point.y).filter(Number.isFinite), ...bins.map(bin => bin.y), ...categories.map(([, n]) => n)];
  if (config.density && model.sd > 0) ys.push(model.densityScale / (model.sd * Math.sqrt(2 * Math.PI)));
  const span = (values, flat) => {
    const lo = Math.min(...values), hi = Math.max(...values);
    if (lo === hi) {
      const pad = Math.abs(lo) * 0.1 || 1;
      return [lo - pad, hi + pad];
    }
    const pad = flat ? 0 : hi * 0.06 - lo * 0.06;
    return [lo - pad, hi + pad];
  };
  const [loX, hiX] = categories.length ? [0, categories.length] : span(xs, bins.length > 0);
  const counts = bins.length || categories.length || model.type === 'dot';
  const [loY, hiY] = counts ? [0, Math.max(1, ...ys) * 1.09] : span(ys.length ? [...ys, ...(model.type === 'residual' ? [0] : [])] : [0, 1]);
  if (![loX, hiX, loY, hiY, hiX - loX, hiY - loY].every(Number.isFinite)) throw new Error('Plot range is outside numeric precision');
  const x = value => left + (right - left) * ((value - loX) / (hiX - loX));
  const y = value => bottom - (bottom - top) * ((value - loY) / (hiY - loY));
  line(left, bottom, right, bottom);
  if (!box.length) line(left, top, left, bottom);
  if (!categories.length) for (let i = 0; i <= 5; i++) {
    const value = loX + (hiX - loX) * i / 5;
    line(x(value), bottom - 4, x(value), bottom + 4);
    label(x(value), bottom + 18, display(value));
  }
  if (!box.length && model.type !== 'dot') for (let i = 0; i <= 4; i++) {
    const value = loY + (hiY - loY) * i / 4;
    line(left - 4, y(value), left + 4, y(value));
    label(left - 8, y(value) + 4, display(value), 'end');
  }
  if (model.type === 'residual') line(left, y(0), right, y(0), '#adb6bf');
  const yName = model.type === 'normal' ? 'Normal quantile' : model.type === 'histogram' ?
    { count: 'Frequency', percent: 'Percent', density: 'Density' }[config.scale] : model.type === 'residual' ? 'Residual' : '';
  if (!box.length && yName && model.type !== 'dot') {
    const node = add('text', { transform: `translate(14 ${(top + bottom) / 2}) rotate(-90)`, 'text-anchor': 'middle' });
    node.textContent = yName;
  }
  const plotLine = (values, stroke) => add('polyline', {
    points: values.map(point => x(point.x) + ',' + y(point.y)).join(' '),
    stroke, fill: 'none', 'stroke-width': 1.5,
  });
  if (model.type === 'line') plotLine(points, palette[0]);
  if (config.fit && model.fit && model.type !== 'residual') {
    const ends = [loX, hiX].map(value => ({ x: value, y: model.fit.intercept + model.fit.slope * value }));
    const [a, b] = ends;
    if (a.y !== b.y) for (const [p, other] of [[a, b], [b, a]]) {
      const bound = Math.min(hiY, Math.max(loY, p.y));
      if (bound !== p.y) { p.x += (other.x - p.x) * (bound - p.y) / (other.y - p.y); p.y = bound; }
    }
    if (ends.every(p => p.y >= loY && p.y <= hiY)) plotLine(ends, palette[1]);
  }
  if (box.length) {
    const [min, q1, med, q3, max] = box.map(x), center = (top + bottom) / 2, band = 18;
    line(min, center, max, center);
    for (const px of [min, max]) line(px, center - band / 2, px, center + band / 2);
    add('rect', { x: q1, width: q3 - q1, y: center - band, height: band * 2, fill: '#dae4f6', stroke: palette[0] },
      box.map(display).join(', '));
    line(med, center - band, med, center + band);
    for (const point of points) circle(x(point.x), center, display(point.x));
  } else {
    const stack = model.type === 'dot', step = stack ? Math.max(1, Math.ceil(hiY / 160)) : 1;
    for (const point of points) {
      const title = 'Row ' + point.row + ' · ' + display(point.x) + (stack ? '' : ', ' + display(point.y));
      if (!stack) circle(x(point.x), y(point.y), title);
      else for (let i = point.y - point.count + 1; i <= point.y; i += step) circle(x(point.x), y(i), title);
    }
  }
  for (const bin of bins) add('rect', { x: x(bin.x), y: y(bin.y), width: x(bin.x + model.width) - x(bin.x),
    height: bottom - y(bin.y), fill: '#a5badf', stroke: palette[0] },
    display(bin.x) + ' to ' + display(bin.x + model.width) + ' · ' + display(bin.y));
  if (bins.length && config.density && model.sd > 0) {
    plotLine(Array.from({ length: 161 }, (_, index) => {
      const value = loX + (hiX - loX) * index / 160;
      return { x: value, y: model.densityScale * Math.exp(-0.5 * ((value - model.mean) / model.sd) ** 2) /
        (model.sd * Math.sqrt(2 * Math.PI)) };
    }), palette[1]);
  }
  categories.forEach(([name, value], index) => {
    const px = x(index + 0.5), title = name + ' · ' + display(value);
    if (categories.length <= 16 || index % Math.ceil(categories.length / 16) === 0) label(px, bottom + 18, name);
    if (model.type === 'dotchart') {
      const step = Math.max(1, Math.ceil(hiY / 140));
      for (let i = 1; i <= value; i += step) circle(px, y(i), title);
    } else {
      add('rect', { x: x(index + 0.15), width: x(index + 0.85) - x(index + 0.15), y: y(value),
        height: bottom - y(value), fill: palette[index % palette.length] }, title);
    }
  });
}

export function createDataWorkspace(root, update) {
  const tools = element('div', { class: 'data-tools' });
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('aria-label', 'Statistical plot');
  const surface = element('div', { class: 'data-surface' });
  const axes = element('div', { class: 'data-axes' });
  surface.append(svg, axes);
  const status = element('output', { role: 'status' });
  root.append(tools, surface, status);
  let page, variables, settings, model;
  function paint() {
    if (!page || !model) { svg.replaceChildren(); return; }
    try { drawChart(svg, model, page, settings.graphDecimals); }
    catch (error) { svg.replaceChildren(); status.textContent = error.message; }
  }
  new ResizeObserver(paint).observe(svg);
  function select(parent, key, title, options, initial) {
    const field = element('select', { 'aria-label': title });
    if (initial) field.append(element('option', { value: '' }, initial));
    for (const [value, label] of Object.entries(options)) field.append(element('option', { value }, label));
    if (page[key] && ![...field.options].some(option => option.value === page[key])) {
      field.append(element('option', { value: page[key] }, page[key] + ' (unavailable)'));
    }
    field.value = page[key];
    field.onchange = () => update({ ...page, [key]: field.value });
    const axis = key === 'x' || key === 'y';
    const wrapper = axis ? element('label', { class: 'data-axis data-axis-' + key }) :
      element('label', {}, title + ' ');
    wrapper.append(field);
    parent.append(wrapper);
  }
  return {
    focus(axis = 'x') {
      const select = axes.querySelector('.data-axis-' + axis + ' select');
      select?.focus();
    },
    render(data, lists, prefs) {
      root.hidden = !data;
      if (!data) { page = undefined; return; }
      if (data === page && lists === variables && prefs === settings) return;
      const previous = document.activeElement.getAttribute('aria-label');
      const focused = root.contains(document.activeElement);
      page = data; variables = lists; settings = prefs;
      tools.replaceChildren(); axes.replaceChildren(); model = undefined;
      const options = Object.fromEntries(Object.keys(variables).filter(name => variables[name].type === 'list').sort().map(name => [name, name]));
      select(axes, 'x', 'X variable', options, 'Click to add variable');
      select(axes, 'y', 'Y variable', options, 'Click to add variable');
      select(tools, 'frequency', 'Frequency list', options, 'None');
      select(tools, 'type', 'Plot Type', plotTypes);
      status.textContent = '';
      try {
        model = dataModel(page, variables);
        if (model.type === 'histogram') {
          const bins = element('input', { type: 'number', min: 1, max: 40, value: data.bins, 'aria-label': 'Bins' });
          const label = element('label', {}, 'Bins ');
          label.append(bins); tools.append(label);
          bins.onchange = () => { if (bins.value && bins.checkValidity()) update({ ...page, bins: +bins.value }); };
          select(tools, 'scale', 'Scale', { count: 'Frequency', percent: 'Percent', density: 'Density' });
        }
        const toggle = (key, text) => {
          const label = element('label', {}, text + ' ');
          const field = element('input', { type: 'checkbox', 'aria-label': text });
          field.checked = page[key];
          field.onchange = () => update({ ...page, [key]: field.checked });
          label.append(field); tools.append(label);
        };
        if (model.type === 'histogram') toggle('density', 'Normal PDF');
        if (['scatter', 'line'].includes(model.type)) toggle('fit', 'Linear Fit');
        if (!page.x && !model.vertical) status.textContent = 'Choose a named list on the x-axis.';
        else if (!model.points?.length && !model.categories?.length && !model.bins?.length && !model.box) status.textContent = 'No plottable data for these variables.';
        else if (page.fit && model.fit && model.type !== 'residual') status.textContent =
          'y = ' + graphDisplay(model.fit.slope, prefs.graphDecimals) + 'x ' +
          (model.fit.intercept < 0 ? '− ' : '+ ') + graphDisplay(Math.abs(model.fit.intercept), prefs.graphDecimals);
      } catch (error) { status.textContent = error.message; }
      paint();
      if (focused) [...root.querySelectorAll('select, input')].find(field => field.getAttribute('aria-label') === previous)?.focus();
    },
  };
}
