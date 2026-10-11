import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

// Disposable browser context only: no screenshots, persisted identities or
// network requests. Closing the browser clears the fixture text/preferences.
const port = 4202;
const preferenceKey = 'webwindows.keyboard.preferences.v1';
async function exerciseBlurredRecovery(page, control, mode) {
  await page.evaluate(() => window.WebWindows.keyboard.disable());
  await control.evaluate(node => {
    const host = node.ownerDocument.defaultView.top;
    if (node.isContentEditable) node.textContent = '保留这段文本'; else node.value = '保留这段文本';
    node.focus({ preventScroll: true });
    if (node.isContentEditable) {
      const range = node.ownerDocument.createRange(); range.setStart(node.firstChild, 1); range.setEnd(node.firstChild, 3);
      const selection = node.ownerDocument.getSelection(); selection.removeAllRanges(); selection.addRange(range);
    } else node.setSelectionRange(1, 3);
    host.keyboardRecoveryBlurState = null; host.keyboardRecoveryClickTarget = null;
    const recover = host.document.getElementById('ww-keyboard-recover');
    recover.addEventListener('pointerup', () => {
      node.blur();
      // Run after the core's focusout microtask, before the compatibility click.
      host.queueMicrotask(() => {
        host.keyboardRecoveryBlurState = { targetType: host.WebWindows.keyboard.getState().targetType,
          visible: Boolean(recover.getClientRects().length), focused: node.ownerDocument.activeElement === node };
      });
    }, { once: true });
    recover.addEventListener('click', event => { host.keyboardRecoveryClickTarget = event.target.id; }, { once: true, capture: true });
  });
  const recover = page.locator('#ww-keyboard-recover');
  assert.equal(await recover.isVisible(), true, `${mode}: focused system editor offers recovery`);
  await recover.click();
  const during = await page.evaluate(() => ({ state: window.keyboardRecoveryBlurState, clickTarget: window.keyboardRecoveryClickTarget,
    keyboard: window.WebWindows.keyboard.getState(), choice: JSON.parse(localStorage.getItem('webwindows.keyboard.preferences.v1')).choice }));
  assert.equal(during.state.focused, false, `${mode}: forced focus loss occurred between pointerup and click`);
  assert.ok(during.state.targetType, `${mode}: the gesture retains its logical input target through focusout`);
  assert.equal(during.state.visible, true, `${mode}: focusout does not remove the recovery button before click`);
  assert.equal(during.clickTarget, 'ww-keyboard-recover', `${mode}: compatibility click stays on the recovery entry`);
  assert.equal(during.keyboard.enabled, true, `${mode}: completed recovery click enables web input`);
  assert.equal(during.keyboard.visible, true, `${mode}: completed recovery click opens the web panel`);
  assert.equal(during.choice, 'web');
  const restored = await control.evaluate(node => {
    const range = node.ownerDocument.getSelection()?.rangeCount ? node.ownerDocument.getSelection().getRangeAt(0) : null;
    return { focused: node.ownerDocument.activeElement === node, text: node.isContentEditable ? node.textContent : node.value,
      selection: node.isContentEditable ? [range?.startOffset, range?.endOffset] : [node.selectionStart, node.selectionEnd] };
  });
  assert.equal(restored.focused, true, `${mode}: recovery restores the original editor focus`);
  assert.equal(restored.text, '保留这段文本', `${mode}: recovery preserves editor text`);
  assert.deepEqual(restored.selection, [1, 3], `${mode}: recovery preserves the selected range`);
}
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
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: false });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const desktop = { platform: 'Win32', maxTouchPoints: 0, userAgentData: { platform: 'Windows', mobile: false }, virtualKeyboard: undefined };
    for (const [name, value] of Object.entries(desktop)) Object.defineProperty(navigator, name, { configurable: true, value });
  });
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
      value: document.getElementById('plain').value, active: document.activeElement?.id,
      choice: JSON.parse(localStorage.getItem('webwindows.keyboard.preferences.v1') || 'null')?.choice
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

  // Android WebView can emit a touch compatibility click with detail=0, just
  // like AT activation. Reproduce its complete pointer sequence explicitly.
  const touchZeroClick = (selector, drag = false) => page.evaluate(({ selector, drag }) => {
    const node = document.querySelector(selector), rect = node.getBoundingClientRect();
    const options = { bubbles: true, cancelable: true, pointerId: 73, pointerType: 'touch',
      isPrimary: true, button: 0, detail: 0, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
    node.dispatchEvent(new PointerEvent('pointerdown', { ...options, buttons: 1 }));
    const down = window.keyboardGestureState();
    if (drag) node.dispatchEvent(new PointerEvent('pointermove', { ...options, buttons: 1, clientX: options.clientX + 36 }));
    node.dispatchEvent(new PointerEvent('pointerup', { ...options, buttons: 0 }));
    const up = window.keyboardGestureState();
    node.dispatchEvent(new PointerEvent('click', { ...options, buttons: 0 }));
    return { down, up, click: window.keyboardGestureState() };
  }, { selector, drag });
  for (const [index, letter] of [...'nihao'].entries()) {
    const result = await touchZeroClick(`#ww-keyboard-panel [data-action="key"][data-key="${letter}"]`);
    const expected = 'nihao'.slice(0, index + 1);
    assert.equal(result.down.composition, expected, 'touch letter responds once on pointerdown');
    assert.equal(result.up.composition, expected, 'touch pointerup does not repeat the letter');
    assert.equal(result.click.composition, expected, 'touch click detail=0 does not repeat the letter');
    assert.equal(result.click.value, '', 'touch spelling remains preedit');
  }
  const touchCandidate = '#ww-keyboard-panel [data-action="candidate"][data-index="0"]';
  const draggedZero = await touchZeroClick(touchCandidate, true);
  assert.equal(draggedZero.click.composition, 'nihao', 'dragged candidate ignores even a touch click detail=0');
  assert.equal(draggedZero.click.value, '', 'touch candidate drag never commits');
  const selectedZero = await touchZeroClick(touchCandidate);
  assert.equal(selectedZero.up.composition, 'nihao', 'touch candidate remains stable through pointerup');
  assert.equal(selectedZero.click.value, '你好', 'fresh touch click detail=0 commits one candidate after a drag');
  const deletedZero = await touchZeroClick('#ww-keyboard-panel [data-key="Backspace"]');
  assert.equal(deletedZero.down.value, '你', 'touch backspace deletes once on pointerdown');
  assert.equal(deletedZero.click.value, '你', 'touch click detail=0 does not delete a second character');
  await panel.locator('[data-key="Backspace"]').dispatchEvent('click', { detail: 0 });
  assert.equal(await plain.inputValue(), '', 'standalone AT click detail=0 still deletes normally');
  await panel.locator('[data-action="key"][data-key="n"]').dispatchEvent('click', { detail: 0 });
  assert.equal((await snapshot()).composition, 'n', 'standalone AT click detail=0 still types normally');
  await page.evaluate(() => window.WebWindows.keyboard.cancel());
  const numberZero = await touchZeroClick('#ww-keyboard-panel .ww-keyboard-number-row [data-text="7"]');
  assert.equal(numberZero.click.value, '7', 'literal touch insertion is not duplicated by click detail=0');
  await panel.locator('.ww-keyboard-number-row [data-text="7"]').dispatchEvent('click', { detail: 0 });
  assert.equal(await plain.inputValue(), '77', 'standalone AT literal insertion remains available after a touch');
  const layoutZero = await touchZeroClick('#ww-keyboard-panel [data-action="layout"][data-layout="numbers"]');
  assert.equal(layoutZero.down.layout, 'letters', 'touch layout waits through pointerdown');
  assert.equal(layoutZero.up.layout, 'letters', 'touch layout waits through pointerup');
  assert.equal(layoutZero.click.layout, 'numbers', 'touch layout applies once at click detail=0');
  await touchZeroClick('#ww-keyboard-panel [data-action="layout"][data-layout="letters"]');

  // Exercise repeat callbacks with local fake timers, then ensure the trailing
  // detail=0 click adds no extra deletion. Restore every patched timer in finally.
  const repeatedZero = await page.evaluate(() => {
    const input = document.getElementById('plain'); input.value = 'abcdef'; input.setSelectionRange(6, 6);
    const node = document.querySelector('#ww-keyboard-panel [data-key="Backspace"]');
    const original = { setTimeout, setInterval, clearTimeout, clearInterval };
    let beginRepeat, repeat;
    window.setTimeout = (callback, delay, ...args) => delay === 420 ? (beginRepeat = callback, -73001) : original.setTimeout.call(window, callback, delay, ...args);
    window.setInterval = (callback, delay, ...args) => delay === 65 ? (repeat = callback, -73002) : original.setInterval.call(window, callback, delay, ...args);
    window.clearTimeout = id => { if (id !== -73001) original.clearTimeout.call(window, id); };
    window.clearInterval = id => { if (id !== -73002) original.clearInterval.call(window, id); };
    const options = { bubbles: true, cancelable: true, pointerId: 74, pointerType: 'touch', isPrimary: true, button: 0, detail: 0 };
    try {
      node.dispatchEvent(new PointerEvent('pointerdown', { ...options, buttons: 1 }));
      const down = input.value;
      beginRepeat(); repeat(); repeat();
      const held = input.value;
      node.dispatchEvent(new PointerEvent('pointerup', { ...options, buttons: 0 }));
      node.dispatchEvent(new PointerEvent('click', { ...options, buttons: 0 }));
      return { down, held, click: input.value };
    } finally {
      Object.assign(window, original);
    }
  });
  assert.deepEqual(repeatedZero, { down: 'abcde', held: 'abc', click: 'abc' }, 'held backspace repeats, while its trailing click detail=0 does not delete again');
  await page.evaluate(() => {
    window.WebWindows.keyboard.cancel();
    const input = document.getElementById('plain'); input.value = ''; input.setSelectionRange(0, 0);
    window.keyboardEvents = []; window.keyboardGestureEvents = [];
  });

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
    const actionButton = action === 'system'
      ? panel.locator('.ww-keyboard-toolbar > [data-action="system"]')
      : panel.locator(`[data-action="${action}"]`);
    await down(actionButton);
    assert.equal((await snapshot()).hidden, false, `${action} leaves the panel until the gesture completes`);
    await page.mouse.up();
    assert.equal((await eventAt('pointerup', 'capture')).hidden, false, `${action} does not hide at pointerup`);
    assert.equal((await eventAt('click', 'capture')).hidden, false, `${action} click remains on the original panel`);
    assert.equal((await eventAt('click', 'bubble')).hidden, true, `${action} closes at completed click`);
    assert.equal((await snapshot()).enabled, action === 'hide', `${action} applies its intended enabled state once`);
    assert.equal((await snapshot()).choice, action === 'hide' ? 'web' : 'system', `${action} preserves or explicitly changes the input choice`);
    assert.equal((await snapshot()).active, 'plain', `${action} does not focus content underneath the button`);
  }
  assert.equal(await page.locator('#ww-keyboard-recover').isVisible(), false, 'desktop system input does not show an Android tablet recovery entry');
  assert.equal(await panel.locator('.ww-keyboard-toolbar > [data-action="system"]').evaluate(node => !node.hidden), true, 'desktop keeps its direct system input action');
  assert.equal(await panel.locator('.ww-keyboard-system-menu').evaluate(node => !node.hidden), false, 'desktop does not get the tablet compatibility menu');
  const toggle = page.locator('#ww-keyboard-toggle');
  await toggle.click();
  assert.equal((await snapshot()).enabled, true, 'one launcher gesture enables once');
  assert.equal((await snapshot()).choice, 'web', 'opening the launcher selects web input');
  await clearEvents();
  await down(toggle);
  assert.equal((await snapshot()).hidden, false, 'launcher does not hide on pointerdown');
  await page.mouse.up();
  assert.equal((await eventAt('pointerup', 'capture')).hidden, false, 'launcher waits beyond pointerup');
  assert.equal((await snapshot()).hidden, true, 'one completed launcher gesture hides once');
  assert.equal((await snapshot()).enabled, true, 'launcher hide keeps the web input core enabled');
  assert.equal((await snapshot()).choice, 'web', 'launcher hide never selects system input');
  await toggle.click();
  assert.equal((await snapshot()).hidden, false, 'a second launcher gesture restores the web panel');
  assert.equal((await snapshot()).active, 'plain', 'launcher hide/reopen keeps the original editor focus');

  const beforeApplicationFocus = await page.evaluate(() => window.keyboardEvents.filter(event => event.id === 'plain' && event.type === 'input').length);
  await plain.evaluate(node => node.addEventListener('input', () => node.ownerDocument.getElementById('other-window').focus(), { once: true }));
  await panel.locator('.ww-keyboard-number-row [data-text="7"]').click();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'other-window', 'keyboard click completion respects an application input callback focusing its own button');
  assert.equal((await snapshot()).hidden, true, 'application button focus dismisses the previous editor panel');
  assert.equal(await plain.inputValue(), '你好7', 'application focus change keeps the key commit on its original editor');
  assert.equal(await page.evaluate(() => window.keyboardEvents.filter(event => event.id === 'plain' && event.type === 'input').length), beforeApplicationFocus + 1, 'application focus change does not replay the committed key');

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

  // This is an Android browser-profile simulation, not an assertion that a
  // web page can hide every system IME. Native UI coverage belongs to the device run.
  const androidContext = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 800 }, screen: { width: 1280, height: 800 } });
  try {
    await androidContext.addInitScript(key => {
      const values = {
        userAgent: 'Mozilla/5.0 (Linux; Android 15; T30A) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36',
        platform: 'Linux aarch64', maxTouchPoints: 5, userAgentData: { platform: 'Android', mobile: false }, virtualKeyboard: undefined
      };
      for (const [name, value] of Object.entries(values)) Object.defineProperty(navigator, name, { configurable: true, value });
      const originalMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = query => /\((?:any-)?pointer:\s*coarse\)/.test(query)
        ? { matches: true, media: query, addEventListener() {}, removeEventListener() {} }
        : originalMatchMedia(query);
      localStorage.setItem(key, JSON.stringify({ choice: 'system', enabled: false, touch: true, language: 'zh-CN' }));
    }, preferenceKey);
    const android = await androidContext.newPage();
    android.on('pageerror', error => errors.push(error.message));
    await android.route('**/cloud/desktalk/**', route => route.abort());
    await android.goto(`http://127.0.0.1:${port}/tests/fixtures/keyboard-harness.html`);
    await android.waitForFunction(() => Boolean(window.WebWindows?.keyboard?.show));
    const androidPlain = android.locator('#plain'), androidPanel = android.locator('#ww-keyboard-panel');
    const recover = android.locator('#ww-keyboard-recover');
    const androidState = () => android.evaluate(() => window.WebWindows.keyboard.getState());
    const androidChoice = () => android.evaluate(key => JSON.parse(localStorage.getItem(key)).choice, preferenceKey);
    const focusUiOnRelease = control => control.evaluate(node => {
      window.keyboardForcedUiFocus = null;
      node.addEventListener('pointerup', () => {
        node.focus({ preventScroll: true });
        window.keyboardForcedUiFocus = { action: node.dataset.action, focused: node.ownerDocument.activeElement === node };
      }, { once: true });
    });
    const forcedUiFocus = () => android.evaluate(() => window.keyboardForcedUiFocus);
    assert.equal(await recover.isVisible(), false, 'recovery entry is hidden without an editing target');
    await androidPlain.focus();
    assert.equal((await androidState()).enabled, false, 'saved system choice remains selected on a tablet');
    assert.equal(await recover.isVisible(), true, 'focused Android tablet system editor has a recovery entry');
    const recoveryBox = await recover.boundingBox(); assert.ok(recoveryBox);
    await android.mouse.move(recoveryBox.x + recoveryBox.width / 2, recoveryBox.y + recoveryBox.height / 2);
    await android.mouse.down();
    assert.equal((await androidState()).enabled, false, 'recovery pointerdown waits for the completed click');
    assert.equal(await recover.isVisible(), true, 'recovery button survives its own pointerdown');
    assert.equal(await androidPlain.evaluate(node => node.ownerDocument.activeElement === node), true, 'recovery pointerdown retains editor focus');
    await android.mouse.up();
    assert.equal((await androidState()).enabled, true, 'completed recovery click enables web input');
    assert.equal(await androidChoice(), 'web');
    assert.equal(await androidPanel.isVisible(), true, 'completed recovery click opens the web panel');
    assert.equal(await recover.isVisible(), false, 'recovery entry disappears while the web panel is visible');
    const tabletCompatibility = androidPanel.locator('.ww-keyboard-system-menu');
    assert.equal(await androidPanel.locator('.ww-keyboard-toolbar > [data-action="system"]').isVisible(), false, 'tablet moves system input out of the main toolbar');
    assert.equal(await tabletCompatibility.isVisible(), true, 'tablet keeps system input in compatibility options');
    assert.equal(await androidPlain.evaluate(node => node.ownerDocument.activeElement === node), true, 'recovery activation retains editor focus');
    // Android may focus the touched UI button after pointerup despite the
    // pointerdown preventDefault. Restore the logical editor after activation.
    const literalKey = androidPanel.locator('.ww-keyboard-number-row [data-text="7"]');
    const beforeForcedKey = await android.evaluate(() => window.keyboardEvents.filter(event => event.id === 'plain' && event.type === 'input').length);
    await focusUiOnRelease(literalKey); await literalKey.click();
    assert.deepEqual(await forcedUiFocus(), { action: 'insert', focused: true }, 'the key case actually simulates Android button focus');
    assert.equal(await androidPlain.inputValue(), '7', 'forced key focus still inserts its character once');
    assert.equal(await android.evaluate(() => window.keyboardEvents.filter(event => event.id === 'plain' && event.type === 'input').length), beforeForcedKey + 1, 'forced key focus emits one committed input');
    assert.equal(await androidPlain.evaluate(node => node.ownerDocument.activeElement === node), true, 'key click restores the editor after Android focuses the key');
    const androidNumbers = androidPanel.locator('[data-action="layout"][data-layout="numbers"]');
    await focusUiOnRelease(androidNumbers); await androidNumbers.click();
    assert.deepEqual(await forcedUiFocus(), { action: 'layout', focused: true }, 'the layout case actually simulates Android button focus');
    assert.equal(await androidPanel.getAttribute('data-layout'), 'numbers', 'layout activation replaces its touched tab content');
    assert.equal(await androidPlain.evaluate(node => node.ownerDocument.activeElement === node), true, 'layout replacement restores the editor using the original event path');
    assert.equal(await androidPlain.inputValue(), '7', 'layout replacement preserves editor text');
    await androidPanel.locator('[data-action="layout"][data-layout="letters"]').click();
    const androidHide = androidPanel.locator('[data-action="hide"]');
    await focusUiOnRelease(androidHide); await androidHide.click();
    assert.deepEqual(await forcedUiFocus(), { action: 'hide', focused: true }, 'the hide case actually simulates Android button focus');
    assert.equal((await androidState()).enabled, true, 'normal web hide preserves the input core');
    assert.equal((await androidState()).nativeComposing, false);
    assert.equal((await androidState()).visible, false, 'restoring focus after hide does not reopen the panel');
    assert.equal((await androidState()).targetType, 'input', 'hide retains the logical editing target');
    assert.equal(await androidPlain.evaluate(node => node.ownerDocument.activeElement === node), true, 'hide restores the editor after Android focuses the hide button');
    assert.equal(await recover.isVisible(), false, 'normal web hide does not masquerade as native-input recovery');
    const androidToggle = android.locator('#ww-keyboard-toggle');
    await focusUiOnRelease(androidToggle); await androidToggle.click();
    assert.deepEqual(await forcedUiFocus(), { action: 'toggle', focused: true }, 'the taskbar case actually simulates Android button focus');
    assert.equal(await androidPanel.isVisible(), true, 'normal hidden web keyboard reopens through its taskbar launcher');
    assert.equal(await androidPlain.evaluate(node => node.ownerDocument.activeElement === node), true, 'taskbar reopens the same editor after Android focuses the launcher');
    assert.equal(await androidPlain.inputValue(), '7', 'taskbar recovery preserves the editor text');
    assert.equal(await androidChoice(), 'web');
    await tabletCompatibility.locator('summary').click();
    const androidSystem = tabletCompatibility.locator('[data-action="system"]');
    assert.equal(await androidSystem.isVisible(), true, 'system keyboard action appears after opening compatibility');
    await focusUiOnRelease(androidSystem); await androidSystem.click();
    assert.deepEqual(await forcedUiFocus(), { action: 'system', focused: true }, 'the system case actually simulates Android button focus');
    assert.equal(await androidChoice(), 'system', 'only explicit system input selects the system choice');
    assert.equal((await androidState()).enabled, false, 'system switch stays disabled after restoring editor focus');
    assert.equal((await androidState()).targetType, 'input');
    assert.equal(await androidPlain.evaluate(node => node.ownerDocument.activeElement === node), true, 'system switch restores the editor with its native input mode');
    assert.equal(await recover.isVisible(), true);
    await recover.click();
    assert.equal(await androidChoice(), 'web', 'recovery entry reopens WebWindows before compatibility options are tested');
    await tabletCompatibility.locator('summary').click();
    await androidSystem.click();
    assert.equal(await androidChoice(), 'system', 'compatibility menu can select system input');
    await recover.click();
    assert.equal(await androidChoice(), 'web', 'recovery entry returns to WebWindows input');
    await tabletCompatibility.locator('summary').click();
    await androidSystem.click();
    assert.equal(await androidChoice(), 'system', 'system mode is restored before lifecycle checks');
    await android.evaluate(() => document.documentElement.classList.add('ww-boot-pending'));
    assert.equal(await recover.isVisible(), false, 'startup gate hides the recovery entry');
    await android.evaluate(() => { document.documentElement.classList.remove('ww-boot-pending'); window.dispatchEvent(new Event('webwindows:session-ready')); });
    assert.equal(await recover.isVisible(), true, 'ready shell restores the system-mode recovery entry');
    await android.evaluate(() => document.body.setAttribute('data-webwindows-session-state', 'lock'));
    assert.equal(await recover.isVisible(), false, 'session gate hides the recovery entry');
    await android.evaluate(() => document.body.removeAttribute('data-webwindows-session-state'));
    assert.equal(await recover.isVisible(), true, 'unlock restores recovery without changing input choice');

    const ordinaryEnable = await android.evaluate(() => {
      const input = document.getElementById('plain'); input.value = '前缀'; input.setSelectionRange(2, 2);
      window.keyboardNativeBlurCount = 0;
      window.keyboardNativeInputBaseline = window.keyboardEvents.filter(event => event.id === 'plain' && event.type === 'input').length;
      input.addEventListener('blur', () => { window.keyboardNativeBlurCount++; });
      input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: 'nihao' }));
      const state = window.WebWindows.keyboard.enable({ touch: true });
      return { state, blurs: window.keyboardNativeBlurCount, value: input.value };
    });
    assert.equal(ordinaryEnable.state.nativeComposing, true, 'ordinary enable leaves an active native composition in control');
    assert.equal(ordinaryEnable.blurs, 0, 'ordinary enable never forces a native composition to end');
    assert.equal(ordinaryEnable.value, '前缀', 'ordinary enable does not invent or duplicate native preedit text');
    await android.evaluate(() => {
      window.WebWindows.keyboard.disable();
      const input = document.getElementById('plain');
      input.addEventListener('blur', () => {
        // Model the browser's one native commit when an explicit handoff ends
        // composition. The core must wait for its final input and selection.
        input.value += '你好'; input.setSelectionRange(input.value.length, input.value.length);
        input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '你好' }));
        input.dispatchEvent(new InputEvent('input', { bubbles: true, data: '你好', inputType: 'insertText' }));
      }, { once: true });
    });
    assert.equal(await recover.isVisible(), true, 'ongoing native composition retains the explicit recovery action');
    await recover.click();
    await android.evaluate(async () => { await Promise.resolve(); });
    const handoff = await android.evaluate(() => {
      const input = document.getElementById('plain');
      return { state: window.WebWindows.keyboard.getState(), value: input.value, selection: [input.selectionStart, input.selectionEnd],
        active: document.activeElement === input, blurs: window.keyboardNativeBlurCount,
        inputEvents: window.keyboardEvents.filter(event => event.id === 'plain' && event.type === 'input').length - window.keyboardNativeInputBaseline };
    });
    assert.equal(handoff.state.nativeComposing, false, 'explicit recovery hands control over after native composition ends');
    assert.equal(handoff.state.enabled, true);
    assert.equal(handoff.value, '前缀你好', 'handoff preserves the native committed text exactly once');
    assert.deepEqual(handoff.selection, [4, 4], 'handoff preserves the post-commit caret rather than the old preedit caret');
    assert.equal(handoff.active, true, 'handoff restores its original input target');
    assert.equal(handoff.blurs, 1, 'explicit native handoff rebuilds focus only once');
    assert.equal(handoff.inputEvents, 1, 'handoff does not synthesize a duplicate committed input');
    assert.equal(await androidChoice(), 'web');
    await android.evaluate(() => { window.WebWindows.keyboard.press('n'); window.WebWindows.keyboard.press('i'); window.WebWindows.keyboard.press('Space'); });
    assert.equal(await androidPlain.inputValue(), '前缀你好你', 'web pinyin continues after native handoff without appending raw spelling');
    await tabletCompatibility.locator('summary').click();
    await androidSystem.click();
    await android.locator('#other-window').focus();
    assert.equal(await recover.isVisible(), false, 'leaving the editor removes its recovery entry');

    // A browser may deliver compositionend after blur has already returned.
    // Closing/disable during that gap must cancel the eventual focus restoration.
    for (const cancel of ['hide', 'disable']) {
      const pending = await android.evaluate(() => {
        const input = document.getElementById('plain'); input.focus();
        window.WebWindows.keyboard.show(); input.value = '异步'; input.setSelectionRange(2, 2);
        window.keyboardAsyncFocusCount = 0;
        window.keyboardAsyncFocusListener = () => { window.keyboardAsyncFocusCount++; };
        input.addEventListener('focus', window.keyboardAsyncFocusListener);
        input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: 'nihao' }));
        window.WebWindows.keyboard.enable({ touch: true, handoffNative: true });
        return { active: document.activeElement === input, composing: window.WebWindows.keyboard.getState().nativeComposing };
      });
      assert.equal(pending.active, false, `${cancel} case starts after an explicit native handoff blur`);
      assert.equal(pending.composing, true, `${cancel} case keeps the asynchronous native composition pending`);
      await android.evaluate(cancel => window.WebWindows.keyboard[cancel](), cancel);
      const canceled = await android.evaluate(async () => {
        const input = document.getElementById('plain');
        input.value += '你好'; input.setSelectionRange(4, 4);
        input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '你好' }));
        input.dispatchEvent(new InputEvent('input', { bubbles: true, data: '你好', inputType: 'insertText' }));
        await Promise.resolve();
        input.removeEventListener('focus', window.keyboardAsyncFocusListener); delete window.keyboardAsyncFocusListener;
        return { state: window.WebWindows.keyboard.getState(), active: document.activeElement === input,
          value: input.value, focuses: window.keyboardAsyncFocusCount };
      });
      assert.equal(canceled.active, false, `${cancel} prevents late compositionend from restoring focus`);
      assert.equal(canceled.focuses, 0, `${cancel} canceled handoff produces no late focus event`);
      assert.equal(canceled.state.visible, false, `${cancel} prevents late compositionend from reopening the panel`);
      assert.equal(canceled.state.enabled, cancel === 'hide', `${cancel} preserves the requested enabled state`);
      assert.equal(canceled.value, '异步你好', `${cancel} preserves the browser's eventual native commit once`);
    }
    const applicationHandoff = await android.evaluate(async () => {
      const input = document.getElementById('plain'), button = document.getElementById('other-window');
      input.focus(); window.WebWindows.keyboard.show(); input.value = '应用'; input.setSelectionRange(2, 2);
      input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: 'nihao' }));
      window.WebWindows.keyboard.enable({ touch: true, handoffNative: true });
      const pending = document.activeElement !== input && window.WebWindows.keyboard.getState().nativeComposing;
      // A dialog/application can move focus without a pointerdown to cancel the
      // pending handoff. Its explicit control focus still takes precedence.
      button.focus();
      input.value += '你好'; input.setSelectionRange(4, 4);
      input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '你好' }));
      input.dispatchEvent(new InputEvent('input', { bubbles: true, data: '你好', inputType: 'insertText' }));
      await Promise.resolve();
      return { pending, active: document.activeElement.id, state: window.WebWindows.keyboard.getState(), value: input.value };
    });
    assert.equal(applicationHandoff.pending, true, 'application focus case begins while native handoff awaits compositionend');
    assert.equal(applicationHandoff.active, 'other-window', 'late native handoff respects the application button focus');
    assert.equal(applicationHandoff.state.visible, false, 'late native handoff does not reopen an editor after the application leaves it');
    assert.equal(applicationHandoff.state.targetType, null);
    assert.equal(applicationHandoff.value, '应用你好', 'respecting application focus preserves the eventual native commit once');
    await exerciseBlurredRecovery(android, androidPlain, 'fallback input');
    await exerciseBlurredRecovery(android, android.frameLocator('#app-frame').locator('#frame-rich'), 'fallback same-origin iframe contenteditable');
  } finally { await androidContext.close(); }

  const geometryContext = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 800 }, screen: { width: 1280, height: 800 } });
  try {
    await geometryContext.addInitScript(key => {
      const values = {
        userAgent: 'Mozilla/5.0 (Linux; Android 15; T30A) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36',
        platform: 'Linux aarch64', maxTouchPoints: 5, userAgentData: { platform: 'Android', mobile: false }
      };
      for (const [name, value] of Object.entries(values)) Object.defineProperty(navigator, name, { configurable: true, value });
      const originalMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = query => /\((?:any-)?pointer:\s*coarse\)/.test(query)
        ? { matches: true, media: query, addEventListener() {}, removeEventListener() {} }
        : originalMatchMedia(query);
      localStorage.setItem(key, JSON.stringify({ choice: 'system', enabled: false, touch: true, language: 'zh-CN' }));
      const keyboard = new EventTarget(); keyboard.boundingRect = { height: 0 };
      window.keyboardGeometryHideCalls = 0;
      keyboard.hide = () => {
        window.keyboardGeometryHideCalls++;
        keyboard.boundingRect.height = 0;
        // The hide completion may itself notify geometrychange. A zero-height
        // update must terminate that chain rather than request hide recursively.
        keyboard.dispatchEvent(new Event('geometrychange'));
      };
      Object.defineProperty(navigator, 'virtualKeyboard', { configurable: true, value: keyboard });
    }, preferenceKey);
    const geometry = await geometryContext.newPage();
    geometry.on('pageerror', error => errors.push(error.message));
    await geometry.route('**/cloud/desktalk/**', route => route.abort());
    await geometry.goto(`http://127.0.0.1:${port}/tests/fixtures/keyboard-harness.html`);
    await geometry.waitForFunction(() => Boolean(window.WebWindows?.keyboard));
    await geometry.locator('#plain').focus();
    const geometryResult = await geometry.evaluate(() => {
      window.WebWindows.keyboard.enable({ touch: true });
      const input = document.getElementById('plain'), keyboard = navigator.virtualKeyboard;
      const policy = input.virtualKeyboardPolicy, inputMode = input.inputMode;
      window.keyboardGeometryHideCalls = 0;
      keyboard.boundingRect.height = 280; keyboard.dispatchEvent(new Event('geometrychange'));
      const afterShow = window.keyboardGeometryHideCalls;
      keyboard.dispatchEvent(new Event('geometrychange'));
      const afterZero = window.keyboardGeometryHideCalls;
      window.WebWindows.keyboard.disable();
      keyboard.boundingRect.height = 280; keyboard.dispatchEvent(new Event('geometrychange'));
      return { policy, inputMode, afterShow, afterZero, afterDisabled: window.keyboardGeometryHideCalls };
    });
    assert.equal(geometryResult.policy, 'manual', 'geometry control uses a supported editable manual policy');
    assert.notEqual(geometryResult.inputMode, 'none', 'geometry hide request preserves its browser input-mode prerequisite');
    assert.equal(geometryResult.afterShow, 1, 'late nonzero geometry asks manual-policy control to hide once');
    assert.equal(geometryResult.afterZero, 1, 'zero-height hide completion does not recursively hide');
    assert.equal(geometryResult.afterDisabled, 1, 'system mode ignores a late nonzero geometry notification');
    await exerciseBlurredRecovery(geometry, geometry.locator('#plain'), 'manual policy input');
    await exerciseBlurredRecovery(geometry, geometry.frameLocator('#app-frame').locator('#frame-rich'), 'manual policy same-origin iframe contenteditable');
  } finally { await geometryContext.close(); }
  assert.deepEqual(errors, [], 'gesture paths have no browser errors');
  console.log('PASS stable UI clicks, candidate drag recovery, caret scrolling, tablet input recovery and explicit native-composition handoff');
} finally {
  try { await browser?.close(); } finally { server.kill(); }
}
