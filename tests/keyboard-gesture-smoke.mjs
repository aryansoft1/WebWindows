import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

// Disposable browser context only: no screenshots, persisted identities or
// network requests. Closing the browser clears the fixture text/preferences.
const port = 4202;
const server = spawn(process.execPath, ['tools/static-server.mjs', String(port)], { stdio: ['ignore', 'pipe', 'pipe'] });
let browser;
try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Gesture fixture server did not start')), 10000);
    server.stdout.on('data', data => { if (String(data).includes('[static-server]')) { clearTimeout(timeout); resolve(); } });
    server.once('error', error => { clearTimeout(timeout); reject(error); });
    server.once('exit', code => { clearTimeout(timeout); reject(new Error(`Gesture fixture server exited: ${code}`)); });
  });
  browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => Object.defineProperty(navigator, 'virtualKeyboard', { configurable: true, value: undefined }));
  await page.route('**/cloud/desktalk/**', route => route.abort());
  await page.goto(`http://127.0.0.1:${port}/tests/fixtures/keyboard-harness.html`);
  await page.waitForFunction(() => Boolean(window.WebWindows?.keyboard?.show));
  const plain = page.locator('#plain'), panel = page.locator('#ww-keyboard-panel');
  await plain.focus();
  await page.evaluate(() => {
    window.WebWindows.keyboard.show(); window.WebWindows.keyboard.setLanguage('zh-CN');
    window.keyboardGestureEvents = [];
    window.keyboardGestureState = () => ({
      enabled: window.WebWindows.keyboard.getState().enabled,
      composition: window.WebWindows.keyboard.getState().compositionText,
      layout: document.getElementById('ww-keyboard-panel').dataset.layout,
      hidden: document.getElementById('ww-keyboard-panel').hidden,
      value: document.getElementById('plain').value, active: document.activeElement?.id
    });
    for (const capture of [true, false]) for (const type of ['pointerup', 'click']) {
      document.addEventListener(type, event => {
        const action = event.target.closest('button')?.dataset.action;
        if (action) window.keyboardGestureEvents.push({ type, phase: capture ? 'capture' : 'bubble', action, ...window.keyboardGestureState() });
      }, capture);
    }
  });
  const snapshot = () => page.evaluate(() => window.keyboardGestureState());
  const clearEvents = () => page.evaluate(() => { window.keyboardGestureEvents = []; });
  const eventAt = (type, phase) => page.evaluate(({ type, phase }) => window.keyboardGestureEvents.find(event => event.type === type && event.phase === phase), { type, phase });
  const down = async locator => {
    const box = await locator.boundingBox(); assert.ok(box, 'gesture target is visible');
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await page.mouse.move(point.x, point.y); await page.mouse.down(); return point;
  };

  // The original node/layout stays alive until the completed click, so the
  // compatibility click cannot fall through into the editor underneath it.
  await clearEvents();
  await down(panel.locator('[data-action="layout"][data-layout="numbers"]'));
  assert.equal((await snapshot()).layout, 'letters', 'layout does not change on pointerdown');
  await page.mouse.up();
  assert.equal((await eventAt('pointerup', 'capture')).layout, 'letters', 'layout does not change on pointerup');
  assert.equal((await eventAt('click', 'capture')).layout, 'letters', 'click starts on the original layout');
  assert.equal((await eventAt('click', 'bubble')).layout, 'numbers', 'completed click changes the layout');
  assert.equal((await snapshot()).active, 'plain', 'layout switch preserves editor focus');
  await panel.locator('[data-action="layout"][data-layout="letters"]').click();

  await page.keyboard.type('nihao');
  const candidate = panel.locator('[data-action="candidate"][data-index="0"]');
  await clearEvents();
  const point = await down(candidate);
  assert.equal((await snapshot()).composition, 'nihao', 'candidate pointerdown does not commit');
  await page.mouse.move(point.x + 56, point.y, { steps: 4 });
  await page.mouse.up();
  assert.equal((await eventAt('pointerup', 'capture')).composition, 'nihao', 'drag pointerup does not commit');
  assert.equal((await eventAt('click', 'bubble')).composition, 'nihao', 'drag compatibility click is ignored');
  assert.equal(await plain.inputValue(), '', 'dragging candidates inserts no text');
  await clearEvents();
  await candidate.click();
  assert.equal((await eventAt('pointerup', 'capture')).composition, 'nihao', 'fresh tap waits beyond pointerup');
  assert.equal((await eventAt('click', 'capture')).composition, 'nihao', 'fresh click starts before committing');
  assert.equal((await eventAt('click', 'bubble')).value, '你好', 'fresh tap after drag commits at click');
  assert.equal(await plain.inputValue(), '你好');
  assert.equal(await page.evaluate(() => window.keyboardEvents.filter(event => event.id === 'plain' && event.type === 'input').length), 1, 'candidate commits one input event');
  assert.equal((await snapshot()).active, 'plain', 'candidate activation preserves editor focus');

  for (const action of ['hide', 'system']) {
    await page.evaluate(() => window.WebWindows.keyboard.show());
    await clearEvents();
    await down(panel.locator(`[data-action="${action}"]`));
    assert.equal((await snapshot()).hidden, false, `${action} leaves the panel until the gesture completes`);
    await page.mouse.up();
    assert.equal((await eventAt('pointerup', 'capture')).hidden, false, `${action} does not hide at pointerup`);
    assert.equal((await eventAt('click', 'capture')).hidden, false, `${action} click remains on the original panel`);
    assert.equal((await eventAt('click', 'bubble')).hidden, true, `${action} closes at completed click`);
    assert.equal((await snapshot()).enabled, action === 'hide', `${action} applies its intended enabled state once`);
    assert.equal((await snapshot()).active, 'plain', `${action} does not focus content underneath the button`);
  }
  const toggle = page.locator('#ww-keyboard-toggle');
  await toggle.click();
  assert.equal((await snapshot()).enabled, true, 'one launcher gesture enables once');
  await clearEvents();
  await down(toggle);
  assert.equal((await snapshot()).enabled, true, 'launcher does not disable on pointerdown');
  await page.mouse.up();
  assert.equal((await eventAt('pointerup', 'capture')).enabled, true, 'launcher waits beyond pointerup');
  assert.equal((await snapshot()).enabled, false, 'one completed launcher gesture disables once');

  // A caret above a nested editor's scroll viewport must scroll back down into
  // view, even though it is already geometrically above the keyboard itself.
  const scrollCases = await page.evaluate(() => {
    const container = document.createElement('div');
    container.id = 'keyboard-scroll-fixture';
    container.style.cssText = 'position:fixed;top:80px;left:20px;width:500px;height:180px;overflow:auto;';
    const editor = document.createElement('div'); editor.contentEditable = 'true';
    editor.style.cssText = 'padding:0;border:0;margin:0;';
    for (let index = 0; index < 24; index++) {
      const line = document.createElement('p'); line.style.cssText = 'margin:0;line-height:32px;';
      line.textContent = `Disposable editor line ${index + 1}`; editor.appendChild(line);
    }
    container.appendChild(editor); document.body.appendChild(container);
    try {
      editor.focus({ preventScroll: true }); window.WebWindows.keyboard.show();
      const select = line => {
        const range = document.createRange(); range.setStart(line.firstChild, 0); range.collapse(true);
        const selection = document.getSelection(); selection.removeAllRanges(); selection.addRange(range);
      };
      const results = [];
      for (const direction of ['above', 'below']) {
        select(direction === 'above' ? editor.firstElementChild : editor.lastElementChild);
        // Do this after native focus/selection, which may automatically scroll.
        container.scrollTop = direction === 'above' ? 200 : 0;
        const before = window.WebWindows.keyboard.getCaretRect();
        const keyboardTop = document.getElementById('ww-keyboard-panel').getBoundingClientRect().top;
        const changed = window.WebWindows.keyboard.ensureTargetVisible(innerHeight - keyboardTop);
        results.push({ direction, before, after: window.WebWindows.keyboard.getCaretRect(), changed,
          scrollTop: container.scrollTop, container: container.getBoundingClientRect().toJSON(), keyboardTop });
      }
      return results;
    } finally { container.remove(); }
  });
  for (const result of scrollCases) {
    assert.ok(result.before && result.after, `${result.direction} case has a measurable caret`);
    assert.equal(result.changed, true, `${result.direction} caret triggers scrolling`);
    // At the first/last line scrollTop clamps to its bounds; the caret must be
    // inside the viewport even when the requested 8px comfort margin cannot fit.
    assert.ok(result.after.top >= result.container.top - 1, `${result.direction} caret fits beneath the editor viewport top: ${JSON.stringify(result)}`);
    assert.ok(result.after.bottom <= Math.min(result.container.bottom + 1, result.keyboardTop - 11), `${result.direction} caret fits above the viewport bottom and keyboard: ${JSON.stringify(result)}`);
    if (result.direction === 'above') {
      assert.ok(result.before.top < result.container.top, 'upper case begins with the caret scrolled out above the editor');
      assert.ok(result.scrollTop < 200, 'upper case scrolls toward the first paragraph');
    } else {
      assert.ok(result.before.bottom > result.container.bottom, 'lower case begins with the caret below the editor viewport');
      assert.ok(result.scrollTop > 0, 'lower case scrolls toward the last paragraph');
    }
  }
  assert.deepEqual(errors, [], 'gesture paths have no browser errors');
  console.log('PASS stable UI clicks, candidate drag/next-tap recovery, and bidirectional nested-editor caret visibility');
} finally {
  try { await browser?.close(); } finally { server.kill(); }
}
