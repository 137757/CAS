import { readFile, realpath } from 'node:fs/promises';
import assert from 'node:assert/strict';

const { chromium } = await import(process.env.STUDY_CAS_PLAYWRIGHT ?? 'playwright');
const browser = await chromium.launch({
  executablePath: process.env.STUDY_CAS_CHROMIUM,
  args: process.env.STUDY_CAS_SINGLE_PROCESS ? ['--single-process'] : [],
});
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [];
  const root = await realpath('dist');
  await page.route('http://study-cas.test/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/offline.js') {
      await route.fulfill({ status: 404 });
      return;
    }
    const file = path === '/' ? '/index.html' : path;
    assert.match(file, /^\/(index\.html|workbench\.css|src\/[a-z-]+\.mjs)$/);
    const contentType = { html: 'text/html', mjs: 'text/javascript', css: 'text/css' }[file.split('.').pop()];
    await route.fulfill({ body: await readFile(root + file), contentType });
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => dialog.accept());
  await page.goto('http://study-cas.test/');
  const entry = page.locator('#entry');
  const keypad = id => page.locator('#key-' + id).click();
  const result = (label, selector = '#history') => page.locator(selector).getByRole('button', { name: 'Recall result ' + label, exact: true }).last();
  const menu = page.locator('#menu-panel');
  const select = label => menu.getByRole('button', { name: label, exact: true }).click();
  const options = async (name, option) => {
    if (name === 'Document') await keypad('file');
    else if (name === 'Display') await page.getByRole('button', { name: 'Display options' }).click();
    else if (name === 'Home') await keypad('home');
    else {
      await keypad('menu');
      await select('1 Actions');
    }
    await select(option);
  };

  await entry.fill('1');
  await keypad('divide');
  await keypad('3');
  await keypad('enter');
  await result('1/3').waitFor();
  await result('1/3', '#small-history').waitFor();
  await entry.press('ArrowUp');
  await entry.press('Enter');
  assert.equal(await entry.inputValue(), '1/3');
  await keypad('ctrl');
  await keypad('enter');
  await result('0.333333333333').waitFor();

  await keypad('ctrl');
  await keypad('divide');
  assert.equal(await entry.inputValue(), '(□)/(□)');
  await entry.press('2');
  await entry.press('Tab');
  await keypad('5');
  await keypad('enter');
  await result('2/5').waitFor();

  await keypad('catalog');
  await page.locator('#filter').fill('factor');
  await page.locator('#filter').press('Enter');
  assert.equal(await entry.inputValue(), 'factor()');
  await entry.press('x');
  await entry.press('^');
  await entry.press('2');
  await entry.press('-');
  await entry.press('1');
  await entry.press('Enter');
  await result('(x+1)*(x-1)').waitFor();

  await entry.fill('5→a');
  await entry.press('Enter');
  await result('5').waitFor();
  await keypad('file');
  await select('Insert');
  await select('Calculator');
  await entry.fill('a+2');
  await entry.press('Enter');
  await result('7').waitFor();
  await keypad('file');
  await select('Insert');
  await select('Problem');
  await entry.fill('a+2');
  await entry.press('Enter');
  await result('a+2').waitFor();
  await keypad('scratch');
  await entry.fill('8→a');
  await entry.press('Enter');
  await result('8').waitFor();
  await keypad('scratch');
  await result('a+2').waitFor();

  await options('Display', 'Computer preview');
  assert.match(await page.locator('#device-display').getAttribute('class'), /inactive/);
  await options('Display', 'Keypad + workspace');
  assert.equal(await page.locator('#device-display').isVisible(), false);
  await options('Display', 'Handheld only');
  assert.equal(await entry.isVisible(), false);
  assert.equal(await page.locator('#device-display').isVisible(), true);
  await keypad('menu');
  assert.equal(await page.locator('#small-menu-host #menu-panel').isVisible(), true);
  await keypad('down');
  await keypad('right');
  await select('1 Convert to Decimal');
  await keypad('menu');
  await page.keyboard.press('Escape');
  await options('Display', 'Handheld + workspace');

  await options('Document', 'Document Settings…');
  await page.locator('select[name=angle]').selectOption('degree');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await page.getByRole('button', { name: '1.1 Calculator', exact: true }).click();
  await entry.fill('cos(180.)');
  await entry.press('Enter');
  await result('-1').waitFor();
  await keypad('menu');
  await keypad('3');
  await page.keyboard.press('1');
  assert.equal(await entry.inputValue(), 'solve()');
  await entry.fill('solve(x^3-6x^2+11x-6=0,x)');
  await entry.press('Enter');
  await result('x=1 or x=2 or x=3').waitFor();
  await result('x=1 or x=2 or x=3', '#small-history').waitFor();
  await entry.fill('nSolve(cos(x)=x,x=1,0,2)');
  await options('Document', 'Document Settings…');
  await page.locator('select[name=angle]').selectOption('radian');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await entry.press('Enter');
  await result('0.739085133215').waitFor();

  await keypad('ctrl');
  await keypad('left-paren');
  assert.equal(await entry.inputValue(), '[□,□;□,□]');
  for (const digit of ['1', '2', '3', '4']) {
    await entry.press(digit);
    if (digit !== '4') await entry.press('Tab');
  }
  await keypad('enter');
  const renderedMatrix = result('[1, 2; 3, 4]').locator('math mtable');
  await renderedMatrix.waitFor();
  assert.equal(await renderedMatrix.locator('mtd').count(), 4);

  const download = page.waitForEvent('download');
  await options('Document', 'Save Document…');
  const file = await download;
  const payload = await readFile(await file.path());
  assert.equal(JSON.parse(payload).problems.length, 2);
  await options('Document', 'New Document');
  assert.equal(await page.locator('#history button').count(), 0);
  await page.locator('#open-file').setInputFiles({ name: file.suggestedFilename(), mimeType: 'application/json', buffer: payload });
  await result('-1').waitFor();
  await page.reload();
  await result('-1').waitFor();
  await result('-1', '#small-history').waitFor();
  await result('[1, 2; 3, 4]').locator('math mtable').waitFor();

  await options('Calculator', 'Clear History');
  assert.equal(await page.locator('#history button').count(), 0);
  await options('Calculator', 'Undo Clear History');
  await result('-1').waitFor();
  if (process.env.STUDY_CAS_SCREENSHOT) await page.screenshot({ path: process.env.STUDY_CAS_SCREENSHOT });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(errors, []);
  console.log('Browser workflow checks passed.');
} finally {
  await browser.close();
}
