import nativeAssert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

// This fixture isolates the new keyboard and its browser input interfaces.
// Synthetic composition events verify our handoff contract, not a real OS IME.
const port = 4198;
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['tools/static-server.mjs', String(port)], { stdio: ['ignore', 'pipe', 'pipe'] });
let browser;
let page;
let artifactDirectory;
const errors = [];
let assertionCount = 0;
const assert = new Proxy(nativeAssert, { get(target, key) {
  const value = target[key];
  return typeof value === 'function' ? (...args) => { value(...args); assertionCount++; } : value;
} });

try {
  // Screenshots belong to this run and are removed even when an assertion fails.
  artifactDirectory = await mkdtemp(join(tmpdir(), 'webwindows-keyboard-browser-'));
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Keyboard fixture server did not start')), 10000);
    server.stdout.on('data', data => {
      if (String(data).includes('[static-server]')) { clearTimeout(timeout); resolve(); }
    });
    server.once('error', error => { clearTimeout(timeout); reject(error); });
    server.once('exit', code => { clearTimeout(timeout); reject(new Error(`Keyboard server exited: ${code}`)); });
  });
  browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' });
  page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  page.setDefaultTimeout(10000);
  // This suite covers the inputmode fallback; the tablet suite exercises the
  // supported VirtualKeyboard/manual-policy path separately.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'virtualKeyboard', { configurable: true, value: undefined });
  });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${origin}/tests/fixtures/keyboard-harness.html`);
  await page.waitForFunction(() => Boolean(window.WebWindows?.keyboard));
  const state = () => page.evaluate(() => window.WebWindows.keyboard.getState());
  const apiKey = key => page.evaluate(key => window.WebWindows.keyboard.press(key), key);
  const language = code => page.evaluate(code => {
    window.WebWindows.keyboard.cancel();
    window.WebWindows.keyboard.setLanguage(code);
  }, code);
  const inputEvents = async id => page.evaluate(id => window.keyboardEvents.filter(event => event.id === id && event.type === 'input').length, id);
  const clear = async locator => {
    await page.evaluate(() => window.WebWindows.keyboard.cancel());
    await locator.evaluate(node => {
      if (node.isContentEditable) node.textContent = '';
      else node.value = '';
      node.focus();
      if (node.setSelectionRange && !['number', 'email'].includes(node.type)) node.setSelectionRange(0, 0);
    });
  };
  const read = locator => locator.evaluate(node => node.isContentEditable ? node.textContent : node.value);
  const plain = page.locator('#plain');

  // Disabled is a functional native-input fallback and must not consume keys.
  await clear(plain);
  await page.keyboard.type('native');
  assert.equal(await read(plain), 'native', 'disabled keyboard preserves native typing');
  await page.evaluate(() => window.WebWindows.keyboard.enable({ touch: false }));
  await language('zh-CN');
  await clear(plain);
  const initialInputs = await inputEvents('plain');
  await page.keyboard.type('nihao');
  assert.equal(await read(plain), '', 'preedit never leaks raw letters into the target');
  assert.equal((await state()).compositionText, 'nihao');
  assert.equal((await state()).candidates[0], '你好', 'offline dictionary ranks the expected phrase first');
  assert.equal(await inputEvents('plain'), initialInputs, 'preedit does not dispatch text input');
  assert.equal(await page.locator('#ww-keyboard-candidates').isVisible(), true, 'physical keyboard has a visible candidate window');
  await page.keyboard.press('Space');
  assert.equal(await read(plain), '你好');
  assert.equal(await inputEvents('plain'), initialInputs + 1, 'candidate commits exactly once');
  assert.equal((await state()).compositionText, '');
  console.log('PASS physical preedit, candidate window and single Chinese commit');

  for (const [key, expected] of [['2', '尼'], ['3', '呢']]) {
    await clear(plain);
    await page.keyboard.type('ni');
    await page.keyboard.press(key);
    assert.equal(await read(plain), expected, 'number selects the corresponding candidate');
  }
  await clear(plain);
  await page.keyboard.type('ni');
  await page.keyboard.press('PageDown');
  assert.equal((await state()).candidatePage, 1, 'candidate paging reaches remaining entries');
  await page.keyboard.press('1');
  assert.equal(await read(plain), '霓', 'candidate number is relative to the visible page');
  await clear(plain);
  await page.keyboard.type('nihao');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Backspace');
  assert.equal((await state()).compositionText, 'niho', 'Backspace edits at the preedit cursor');
  await page.keyboard.type('a');
  await page.keyboard.press('ArrowRight');
  assert.equal((await state()).compositionText, 'nihao');
  await page.keyboard.press('Enter');
  assert.equal(await read(plain), 'nihao', 'Enter commits the raw spelling once');
  await clear(plain);
  await page.keyboard.type('nihao');
  await page.keyboard.press('Escape');
  assert.equal(await read(plain), '');
  assert.equal((await state()).composing, false, 'Escape clears preedit');
  await page.keyboard.press('Control+Shift+Space');
  assert.equal((await state()).language, 'en-US');
  await page.keyboard.type('Hello 123');
  assert.equal(await read(plain), 'Hello 123', 'English mode allows native physical typing');
  await page.keyboard.press('Control+Shift+Space');
  assert.equal((await state()).language, 'zh-CN');
  await clear(plain);
  await plain.evaluate(node => node.addEventListener('beforeinput', event => event.preventDefault(), { once: true }));
  await page.keyboard.type('nihao'); await page.keyboard.press('Space');
  assert.equal(await read(plain), '', 'an editor can reject commit through beforeinput');
  assert.equal((await state()).compositionText, 'nihao', 'rejected commit preserves the pending spelling');
  await page.keyboard.press('Space');
  assert.equal(await read(plain), '你好', 'a subsequent accepted commit is not duplicated');
  await clear(plain);
  await plain.evaluate(node => node.addEventListener('beforeinput', () => node.blur(), { once: true }));
  await page.keyboard.type('nihao'); await page.keyboard.press('Space');
  assert.equal(await read(plain), '', 'beforeinput focus loss prevents writing into a stale target');
  await page.waitForFunction(() => !window.WebWindows.keyboard.getState().composing);
  await clear(plain);
  await plain.evaluate(node => node.addEventListener('beforeinput', () => { node.readOnly = true; }, { once: true }));
  await page.keyboard.type('nihao'); await page.keyboard.press('Space');
  assert.equal(await read(plain), '', 'beforeinput changing a target to readonly prevents commit');
  await plain.evaluate(node => { node.readOnly = false; });
  console.log('PASS numeric selection, paging, cursor edits, Escape, Enter and language shortcut');

  // All three standard editing surfaces receive only the confirmed text.
  for (const selector of ['#plain', '#multiline', '#rich']) {
    const control = page.locator(selector);
    await clear(control);
    await page.keyboard.type('nihao');
    assert.equal(await read(control), '');
    await page.keyboard.press('Space');
    assert.equal(await read(control), '你好', `${selector} receives one commit`);
  }
  await clear(plain);
  await plain.evaluate(node => { node.value = 'AoldZ'; node.setSelectionRange(1, 4); });
  await page.keyboard.type('nihao');
  await page.keyboard.press('Space');
  assert.equal(await read(plain), 'A你好Z', 'input selection is replaced by the commit');
  const rich = page.locator('#rich');
  await clear(rich);
  await rich.evaluate(node => {
    node.innerHTML = '<b>Aold</b><i>textZ</i>';
    const range = document.createRange();
    range.setStart(node.firstChild.firstChild, 1);
    range.setEnd(node.lastChild.firstChild, 4);
    const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
  });
  await page.keyboard.type('nihao');
  await page.keyboard.press('Space');
  assert.equal(await read(rich), 'A你好Z', 'rich text selection across nodes is replaced');
  assert.ok(await rich.locator('b').count(), 'rich text formatting outside the selection survives');
  await language('en-US');
  for (const control of [plain, rich]) {
    await clear(control);
    await control.evaluate(node => {
      const text = 'A👨‍👩‍👧‍👦';
      if (node.isContentEditable) {
        node.textContent = text;
        const range = document.createRange(); range.selectNodeContents(node); range.collapse(false);
        const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
      } else { node.value = text; node.setSelectionRange(text.length, text.length); }
    });
    await apiKey('Backspace');
    assert.equal(await read(control), 'A', 'soft Backspace deletes a complete emoji grapheme');
  }
  await clear(page.locator('#multiline'));
  await apiKey('a'); await apiKey('Enter'); await apiKey('b');
  assert.equal(await read(page.locator('#multiline')), 'a\nb', 'soft Enter inserts a textarea newline');
  await language('ja-JP');
  await clear(plain); await page.keyboard.type('nihon');
  assert.equal((await state()).candidates[0], '日本', 'romaji engine offers its basic Japanese conversion');
  await page.keyboard.press('Space');
  assert.equal(await read(plain), '日本');
  await clear(plain); await page.keyboard.type('gakkou'); await page.keyboard.press('Space');
  assert.equal(await read(plain), 'がっこう', 'romaji handles doubled consonants without a dictionary entry');
  console.log('PASS input, textarea, rich text, selection replacement and Unicode editing');

  // Standard Android/WebView input connections ultimately target these frames.
  await language('zh-CN');
  const child = page.frameLocator('#app-frame');
  for (const selector of ['#frame-input', '#frame-textarea', '#frame-rich']) {
    const control = child.locator(selector);
    await clear(control); await page.keyboard.type('nihao'); await page.keyboard.press('Space');
    assert.equal(await read(control), '你好', `same-origin iframe ${selector}`);
  }
  const nested = child.frameLocator('#nested-frame').locator('#frame-input');
  await clear(nested); await page.keyboard.type('nihao'); await page.keyboard.press('Space');
  assert.equal(await read(nested), '你好', 'nested same-origin frame participates recursively');
  await page.evaluate(() => {
    const frame = document.createElement('iframe'); frame.id = 'dynamic-frame';
    frame.src = '/tests/fixtures/keyboard-child.html?dynamic=1'; document.querySelector('#frame-host').appendChild(frame);
  });
  const dynamic = page.frameLocator('#dynamic-frame').locator('#frame-input');
  await clear(dynamic); await page.keyboard.type('nihao'); await page.keyboard.press('Space');
  assert.equal(await read(dynamic), '你好', 'newly created iframe is attached');
  const navigation = page.waitForEvent('framenavigated', { predicate: frame => frame.url().includes('navigation=1') });
  await page.locator('#dynamic-frame').evaluate(node => { node.src = '/tests/fixtures/keyboard-child.html?navigation=1'; });
  await navigation;
  await clear(dynamic); await page.keyboard.type('nihao'); await page.keyboard.press('Space');
  assert.equal(await read(dynamic), '你好', 'frame navigation attaches its replacement document');
  const foreground = page.locator('#multiline');
  await clear(foreground); await page.keyboard.type('nihao');
  const foregroundCandidates = (await state()).candidates;
  await page.evaluate(() => new Promise(resolve => {
    const frame = document.createElement('iframe'); frame.id = 'background-keyboard-frame'; frame.title = 'Background app';
    frame.addEventListener('load', () => resolve(), { once: true });
    frame.src = '/tests/fixtures/keyboard-child.html?background=1';
    document.querySelector('#frame-host').appendChild(frame);
  }));
  assert.equal(await foreground.evaluate(node => node.ownerDocument.activeElement === node), true, 'registering a background frame preserves foreground focus');
  assert.equal((await state()).compositionText, 'nihao', 'background frame registration preserves current composition');
  assert.deepEqual((await state()).candidates, foregroundCandidates, 'background frame registration preserves current candidates');
  assert.equal(await read(foreground), '', 'background registration does not commit pending text');
  assert.equal(await read(page.frameLocator('#background-keyboard-frame').locator('#frame-input')), '', 'background registration never inserts into an inactive editor');
  await page.locator('#background-keyboard-frame').evaluate(node => node.remove());
  assert.equal((await state()).compositionText, 'nihao', 'removing the inactive frame leaves foreground composition intact');
  await clear(plain); await page.keyboard.type('nihao');
  await page.locator('#other-window').click();
  assert.equal((await state()).composing, false, 'switching to a non-editable window cancels preedit');
  await clear(dynamic); await page.keyboard.type('nihao');
  await page.locator('#dynamic-frame').evaluate(node => node.remove());
  await page.waitForFunction(() => !window.WebWindows.keyboard.getState().composing);
  assert.equal(await read(plain), '', 'destroyed frame never commits into the previous input');
  await plain.evaluate(node => { node.focus(); });
  await page.keyboard.type('nihao');
  await plain.evaluate(node => node.remove());
  await page.waitForFunction(() => !window.WebWindows.keyboard.getState().composing);
  console.log('PASS same-origin/nested/dynamic/navigated frames and focus/destruction cleanup');

  // Exercise the actual editor from the reported tablet screenshot. Its DOCX
  // import/export libraries are intentionally offline; a new text document
  // does not require them and keeps this test deterministic and local.
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  // Production's older editor lacks the local template's translation guards.
  // Simulate that exact gap so the core must protect newly inserted user text.
  const writeHtml = await readFile(new URL('../worker_WriteEditor.html', import.meta.url), 'utf8');
  const legacyWriteHtml = writeHtml.replace(/<article\b[^>]*\bid="editor"[^>]*>/, tag => tag
    .replace(/\sdata-i18n-ignore\b(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/gi, '')
    .replace(/\stranslate\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, ''));
  const legacyEditorTag = legacyWriteHtml.match(/<article\b[^>]*\bid="editor"[^>]*>/)?.[0];
  assert.ok(legacyEditorTag, 'legacy Write Editor fixture contains the real article');
  assert.doesNotMatch(legacyEditorTag, /data-i18n-ignore|\btranslate=/, 'legacy fixture starts without user-text translation guards');
  await page.route('**/worker_WriteEditor.html', route => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: legacyWriteHtml }));
  await page.evaluate(() => window.WebWindows.keyboard.enable({ touch: true }));
  await page.evaluate(() => {
    const frame = document.createElement('iframe'); frame.id = 'write-editor-frame'; frame.title = 'Write Editor';
    frame.src = '/worker_WriteEditor.html'; frame.style.height = '460px'; document.querySelector('#frame-host').appendChild(frame);
  });
  const writeFrame = page.frameLocator('#write-editor-frame');
  const writeEditor = writeFrame.locator('#editor');
  await writeEditor.waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const frame = document.querySelector('#write-editor-frame');
    const editor = frame?.contentDocument?.getElementById('editor');
    const state = window.WebWindows.keyboard.getState();
    return editor && document.activeElement === frame && frame.contentDocument.activeElement === editor
      && editor.getAttribute('inputmode') === 'none' && state.targetType === 'contenteditable' && state.touch && state.visible;
  });
  assert.equal(await writeEditor.evaluate(node => node.ownerDocument.activeElement === node), true, 'real Write Editor initializes its own focus without test focus calls');
  assert.equal(await writeEditor.getAttribute('inputmode'), 'none', 'already-focused iframe editor is adopted and requests native soft-keyboard suppression');
  assert.equal(await writeEditor.evaluate(node => node.hasAttribute('data-i18n-ignore')), true, 'core protects legacy editable user text from shared DOM translation');
  assert.equal(await writeEditor.getAttribute('translate'), 'no', 'core adds the native translation opt-out to the legacy editor');
  assert.equal((await state()).targetType, 'contenteditable', 'keyboard core adopts the initial iframe editing target');
  assert.equal(await page.locator('#ww-keyboard-panel').isVisible(), true, 'initial iframe editor focus opens the touch keyboard without manual show');
  await writeEditor.evaluate(node => {
    node.ownerDocument.defaultView.__keyboardInputCount = 0;
    node.addEventListener('input', () => node.ownerDocument.defaultView.__keyboardInputCount++);
  });
  const cleanStatus = await writeFrame.locator('#save-status').textContent();
  for (const key of 'nihao') await page.locator(`#ww-keyboard-panel button[data-key="${key}"]`).click();
  assert.equal(await read(writeEditor), '', 'real Write Editor retains pending preedit outside its document');
  await page.locator('#ww-keyboard-panel button[data-action="candidate"][data-index="0"]').click();
  assert.equal(await read(writeEditor), '你好', 'real Write Editor receives the confirmed Chinese text');
  assert.equal(await writeEditor.evaluate(node => node.ownerDocument.defaultView.__keyboardInputCount), 1, 'real editor receives exactly one input event');
  assert.equal(await writeEditor.evaluate(node => node.ownerDocument.activeElement === node), true, 'real editor focus survives commit');
  assert.notEqual(await writeFrame.locator('#save-status').textContent(), cleanStatus, 'real editor markDirty observes the text input');
  await page.locator('#ww-keyboard-panel .ww-keyboard-number-row button[data-text="7"]').click();
  assert.equal(await read(writeEditor), '你好7', 'translation observer does not move the caret before a following digit');
  await page.locator('#ww-keyboard-panel button[data-key="Backspace"]').click();
  assert.equal(await read(writeEditor), '你好', 'Backspace removes the trailing digit at the preserved caret');
  assert.equal(await writeEditor.evaluate(node => node.ownerDocument.defaultView.__keyboardInputCount), 3, 'Chinese commit, digit and Backspace each emit one input');
  await writeEditor.evaluate(node => node.ownerDocument.defaultView.setLanguage('jp'));
  await page.keyboard.type('shuru'); await page.keyboard.press('Space');
  await writeEditor.evaluate(node => new Promise(resolve => node.ownerDocument.defaultView.requestAnimationFrame(resolve)));
  assert.equal(await read(writeEditor), '你好输入', 'Japanese shell translation never rewrites user Chinese text');
  assert.equal(await writeEditor.evaluate(node => node.ownerDocument.defaultView.__keyboardInputCount), 4, 'each real editor commit and numeric edit emits one input');
  await page.locator('#write-editor-frame').evaluate(node => node.remove());
  await page.evaluate(() => window.WebWindows.keyboard.enable({ touch: false }));
  console.log('PASS real Write Editor iframe text input and dirty tracking (DOCX CDN features not exercised)');

  // Passwords and number inputs bypass candidate engines; native composition wins.
  const password = page.locator('#password');
  await password.evaluate(node => { node.type = 'text'; });
  await clear(password); await page.keyboard.type('nihao');
  const sensitiveSnapshot = await password.evaluate(node => { node.type = 'password'; return window.WebWindows.keyboard.getState(); });
  assert.equal(sensitiveSnapshot.sensitive, true, 'dynamic password switch redacts synchronously');
  assert.equal(sensitiveSnapshot.compositionText, '');
  assert.deepEqual(sensitiveSnapshot.candidates, []);
  await page.waitForFunction(() => !window.WebWindows.keyboard.getState().composing);
  await clear(password); await page.keyboard.type('secret');
  assert.equal(await read(password), 'secret');
  assert.equal((await state()).sensitive, true);
  assert.equal((await state()).compositionText, '');
  assert.deepEqual((await state()).candidates, []);
  const number = page.locator('#number');
  await clear(number); await apiKey('1'); await apiKey('2');
  assert.equal(await read(number), '12');
  assert.equal((await state()).composing, false, 'number fields do not enter pinyin preedit');
  const multiline = page.locator('#multiline');
  await clear(multiline);
  await page.keyboard.type('ni');
  await multiline.evaluate(node => {
    node.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '' }));
    const key = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Process', code: 'KeyN', isComposing: true, keyCode: 229 });
    node.dispatchEvent(key);
    window.nativeKeyWasPrevented = key.defaultPrevented;
    node.value = '原生';
    node.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: '原生', isComposing: true }));
  });
  assert.equal(await page.evaluate(() => window.nativeKeyWasPrevented), false, 'native composing key is not intercepted');
  assert.equal((await state()).compositionText, '', 'native composition cancels independent WebWindows preedit');
  await multiline.evaluate(node => node.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '原生' })));
  assert.equal(await read(multiline), '原生', 'native text is not duplicated by WebWindows');
  await page.keyboard.type('nihao'); await page.keyboard.press('Space');
  assert.equal(await read(multiline), '原生你好', 'custom composition resumes after native composition ends');
  console.log('PASS sensitive/numeric fields and synthetic native composition handoff');

  // Real clicks exercise pointer focus preservation, not just API text injection.
  await page.evaluate(() => { window.WebWindows.keyboard.enable({ touch: true }); window.WebWindows.keyboard.show(); });
  const panel = page.locator('#ww-keyboard-panel');
  const softKey = key => panel.locator(`button[data-key="${key}"]`);
  await clear(multiline); await language('zh-CN');
  await panel.locator('.ww-keyboard-modes button[data-layout="letters"]').click();
  for (const key of 'nihao') await softKey(key).click();
  assert.equal(await multiline.evaluate(node => node.ownerDocument.activeElement === node), true, 'soft keys preserve target focus');
  assert.equal((await state()).compositionText, 'nihao');
  await panel.locator('button[data-action="candidate"][data-index="0"]').click();
  assert.equal(await read(multiline), '你好');
  await clear(multiline);
  for (const key of 'ni') await softKey(key).click();
  await panel.locator('button[data-action="page"][data-direction="1"]').click();
  assert.equal((await state()).candidatePage, 1, 'touch candidate paging exposes the second page');
  await panel.locator('button[data-action="candidate"][data-index="9"]').click();
  assert.equal(await read(multiline), '霓', 'touch candidate selection uses the visible page index');
  await clear(multiline);
  for (const key of 'nihao') await softKey(key).click();
  await panel.locator('button[data-action="candidate"][data-index="0"]').click();
  await language('en-US');
  await softKey('a').click();
  assert.equal(await read(multiline), '你好a');
  await panel.locator('button[data-action="shift"]').click();
  await softKey('B').click();
  assert.equal(await read(multiline), '你好aB', 'soft Shift applies to the next letter');
  await panel.locator('button[data-action="symbols"]').first().click();
  await panel.locator('.ww-keyboard-numpad button[data-key="1"]').click(); await softKey('?').click();
  assert.equal(await read(multiline), '你好aB1?', 'number and punctuation layouts insert their actual text');
  await panel.locator('button[data-action="symbols"]').first().click();
  console.log('PASS soft key and candidate clicks retain the target and commit once');

  for (const size of [
    { width: 390, height: 844 }, { width: 320, height: 568 },
    { width: 844, height: 390 }, { width: 1280, height: 800 }, { width: 768, height: 1024 }
  ]) {
    await page.setViewportSize(size);
    await page.evaluate(() => window.WebWindows.keyboard.show());
    await page.locator('#bottom').focus();
    await page.waitForFunction(() => {
      const panel = document.querySelector('#ww-keyboard-panel');
      const caret = window.WebWindows.keyboard.getCaretRect();
      return panel && caret && caret.bottom <= panel.getBoundingClientRect().top + 2;
    });
    const box = await panel.boundingBox();
    assert.ok(box.x >= -1 && box.x + box.width <= size.width + 1, 'keyboard fits viewport width');
    assert.ok(box.y >= -1 && box.y + box.height <= size.height + 1, 'keyboard fits viewport height');
    assert.ok(box.height <= size.height * 0.7, 'compact keyboard leaves a usable editor area');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'keyboard does not cause horizontal overflow');
    const hiddenKeys = await panel.locator('button[data-key]').evaluateAll(nodes => nodes.filter(node => {
      const b = node.getBoundingClientRect(); const p = node.closest('#ww-keyboard-panel').getBoundingClientRect();
      return b.width < 1 || b.height < 1 || b.left < p.left - 1 || b.right > p.right + 1 || b.bottom > p.bottom + 1;
    }).map(node => node.dataset.key));
    assert.deepEqual(hiddenKeys, [], 'all soft keys remain within the panel');
    assert.equal(await page.locator('#bottom').getAttribute('inputmode'), 'none', 'touch mode requests that native virtual keyboard stay hidden');
    if (size.width === 390 || size.width === 1280) await page.screenshot({ path: join(artifactDirectory, `keyboard-${size.width}.png`) });
  }
  await page.evaluate(() => window.WebWindows.keyboard.disable());
  assert.equal(await page.locator('#bottom').getAttribute('inputmode'), 'text', 'disable restores the original native input mode');
  assert.equal(await panel.isVisible(), false, 'disable hides the soft keyboard');
  assert.deepEqual(errors, [], 'keyboard modules produce no browser runtime errors');
  console.log('PASS phone, landscape and tablet geometry, editor visibility and disable restoration');

  // Only inspect the real shell's new entry point; backend/login responses are
  // intentionally outside this keyboard fixture and are not an auth test.
  const shell = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  shell.setDefaultTimeout(10000);
  await shell.addInitScript(() => sessionStorage.setItem('booted', 'yes'));
  await shell.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.origin !== origin || /\.asp$/i.test(url.pathname) ? route.abort() : route.continue();
  });
  await shell.goto(`${origin}/index.html`, { waitUntil: 'domcontentloaded' });
  await shell.waitForFunction(() => Boolean(window.WebWindows?.keyboard));
  await shell.waitForFunction(() => !document.documentElement.classList.contains('ww-boot-pending'));
  assert.equal(await shell.locator('html').evaluate(node => node.classList.contains('ww-boot-pending')), false, 'real shell has completed its normal boot visibility gate');
  const scaleSnapshot = () => shell.evaluate(() => ({
    mode: localStorage.getItem('ui-scale-mode'),
    applied: Number(document.body.style.zoom),
    expected: Math.round(Math.min(1.5, Math.max(0.75, window.innerWidth / 1440)) * 20) / 20
  }));
  const afterResizeFrame = () => shell.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  let scale = await scaleSnapshot();
  assert.equal(scale.mode, 'auto', 'real desktop starts with automatic scaling when no preference exists');
  assert.equal(scale.applied, scale.expected, 'real desktop scale is calculated from its CSS viewport width');
  await shell.setViewportSize({ width: 1000, height: 800 });
  await afterResizeFrame();
  scale = await scaleSnapshot();
  assert.equal(scale.applied, scale.expected, 'automatic scale recalculates when the viewport changes');
  await shell.evaluate(() => window.setDesktopScale('1'));
  await shell.setViewportSize({ width: 1920, height: 1080 });
  await afterResizeFrame();
  scale = await scaleSnapshot();
  assert.equal(scale.mode, 'manual', 'manual 100% is persisted distinctly from the old implicit default');
  assert.equal(scale.applied, 1, 'manual scale remains fixed through resizing');
  const legacyDefaults = await shell.evaluate(() => {
    localStorage.setItem('ui-scale', '1');
    localStorage.removeItem('ui-scale-mode');
    const implicitDefault = window.getDesktopScalePreference();
    localStorage.setItem('ui-scale', '1.25');
    const explicitLegacyChoice = window.getDesktopScalePreference();
    window.setDesktopScale('auto');
    return { implicitDefault, explicitLegacyChoice };
  });
  assert.deepEqual(legacyDefaults, { implicitDefault: 'auto', explicitLegacyChoice: '1.25' }, 'legacy implicit 100% migrates to auto while other saved scales remain manual');
  await shell.setViewportSize({ width: 1280, height: 800 });
  await afterResizeFrame();
  assert.equal(await shell.locator('.taskbar-right #ww-keyboard-toggle').isVisible(), true, 'real desktop taskbar exposes the keyboard launcher');
  await shell.locator('#ww-keyboard-toggle').click();
  assert.equal(await shell.locator('#ww-keyboard-panel').isVisible(), true, 'real desktop launcher opens the keyboard');
  const zoomedKeyboard = await shell.locator('#ww-keyboard-panel').boundingBox();
  assert.ok(zoomedKeyboard && Math.abs(zoomedKeyboard.width - 900) <= 2 && Math.abs(zoomedKeyboard.x - 190) <= 2,
    'desktop keyboard geometry stays centered and unscaled while automatic desktop scale is active');
  await shell.close();
  console.log('PASS real desktop taskbar keyboard entry (login/backend not exercised)');

  const preview = await browser.newPage();
  preview.setDefaultTimeout(10000);
  await preview.goto(`${origin}/keyboard.html`);
  await preview.waitForFunction(() => Boolean(window.WebWindows?.keyboard));
  for (const [size, name] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1280, height: 800 }, 'tablet']]) {
    await preview.setViewportSize(size);
    await preview.evaluate(() => { window.WebWindows.keyboard.cancel(); window.WebWindows.keyboard.setLanguage('zh-CN'); window.WebWindows.keyboard.show(); });
    await preview.locator('#keyboard-input').focus();
    await preview.keyboard.type('nihao');
    await preview.waitForFunction(() => document.querySelector('#ww-keyboard-panel button[data-action="candidate"]'));
    await preview.screenshot({ path: join(artifactDirectory, `keyboard-${name}.png`) });
  }
  await preview.close();
  console.log(`PASS ${assertionCount} keyboard assertions; temporary screenshots cleaned after run`);
  console.log('PASS WebWindows keyboard browser integration (synthetic native composition only; no OS IME/device claim)');
} catch (error) {
  if (page) console.error(await page.evaluate(() => ({
    keyboard: window.WebWindows?.keyboard?.getState?.(),
    active: document.activeElement?.id,
    panel: document.querySelector('#ww-keyboard-panel')?.getBoundingClientRect().toJSON(),
    errors: window.keyboardEvents?.slice(-4)
  })).catch(() => ({})));
  throw error;
} finally {
  try { await browser?.close(); }
  finally {
    server.kill();
    if (artifactDirectory) await rm(artifactDirectory, { recursive: true, force: true });
  }
}
