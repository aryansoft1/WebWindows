import nativeAssert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

// Local-only browser integration. The DeskTalk provider below is deliberately
// fake: no cloud request, Android installation, or OS keyboard claim is made.
const port = 4199;
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['tools/static-server.mjs', String(port)], { stdio: ['ignore', 'pipe', 'pipe'] });
const errors = [];
let browser, page, assertionCount = 0;
const assert = new Proxy(nativeAssert, { get(target, key) {
  const value = target[key];
  return typeof value === 'function' ? (...args) => { value(...args); assertionCount++; } : value;
} });
const fixture = `${origin}/tests/fixtures/keyboard-harness.html`;
const preferenceKey = 'webwindows.keyboard.preferences.v1';
// Screenshots belong only to this run and are removed even on an assertion failure.
const artifactDirectory = await mkdtemp(join(tmpdir(), 'webwindows-keyboard-tablet-'));

try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Tablet keyboard fixture server did not start')), 10000);
    server.stdout.on('data', data => { if (String(data).includes('[static-server]')) { clearTimeout(timeout); resolve(); } });
    server.once('error', error => { clearTimeout(timeout); reject(error); });
    server.once('exit', code => { clearTimeout(timeout); reject(new Error(`Tablet keyboard fixture exited: ${code}`)); });
  });
  browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' });
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/cloud/desktalk/**', route => route.abort());
  await page.addInitScript(() => {
    // This first suite exercises browsers without VirtualKeyboard support.
    Object.defineProperty(navigator, 'virtualKeyboard', { configurable: true, value: undefined });
    const OriginalDate = Date;
    const instant = new OriginalDate(2026, 9, 10, 6, 7, 8).getTime();
    window.Date = class extends OriginalDate {
      constructor(...args) { super(...(args.length ? args : [instant])); }
      static now() { return instant; }
    };
  });
  await page.goto(fixture);
  await page.waitForFunction(() => Boolean(window.WebWindows?.keyboard));
  const state = () => page.evaluate(() => window.WebWindows.keyboard.getState());
  const press = key => page.evaluate(key => window.WebWindows.keyboard.press(key), key);
  const insert = text => page.evaluate(text => window.WebWindows.keyboard.insertText(text), text);
  const command = name => page.evaluate(name => window.WebWindows.keyboard.command(name), name);
  const read = control => control.evaluate(node => node.isContentEditable ? node.textContent : node.value);
  const clear = async control => {
    await page.evaluate(() => window.WebWindows.keyboard.cancel());
    await control.evaluate(node => {
      if (node.isContentEditable) {
        node.textContent = '';
        node.focus();
        const range = node.ownerDocument.createRange(); range.selectNodeContents(node); range.collapse(false);
        const selection = node.ownerDocument.getSelection(); selection.removeAllRanges(); selection.addRange(range);
      } else {
        node.value = ''; node.focus();
        try { node.setSelectionRange(0, 0); } catch (_) {}
      }
    });
  };
  const language = value => page.evaluate(value => { window.WebWindows.keyboard.cancel(); window.WebWindows.keyboard.setLanguage(value); }, value);
  const plain = page.locator('#plain'), multiline = page.locator('#multiline'), rich = page.locator('#rich');
  await page.evaluate(() => window.WebWindows.keyboard.enable({ touch: true }));
  await language('zh-CN');

  // Date commands use a fixed local clock, with no real waiting or wall-clock race.
  for (const [name, expected] of [['date', '2026-10-10'], ['time', '06:07:08'], ['week', '星期六'], ['datetime', '2026-10-10 06:07:08'], ['now', '2026-10-10 06:07:08']]) {
    await clear(plain);
    assert.equal(await command(name), true, `${name} command succeeds`);
    assert.equal(await read(plain), expected, `${name} command inserts current local text`);
  }
  for (const [shortcut, expected] of [['rq', '2026-10-10'], ['sj', '06:07:08'], ['xq', '星期六'], ['now', '2026-10-10 06:07:08']]) {
    await clear(plain); await page.keyboard.type(shortcut);
    assert.equal((await state()).candidates[0], expected, `${shortcut} exposes command as first candidate`);
    assert.equal(await read(plain), '', 'command candidate remains preedit until confirmed');
    await press('Space');
    assert.equal(await read(plain), expected);
  }
  console.log('PASS local date/time/week commands and rq/sj/xq/now preedit');

  // Literal panels commit the selected pinyin candidate before their own text.
  await clear(plain); await page.keyboard.type('nihao');
  const firstCandidate = (await state()).candidates[0];
  assert.equal(await insert('123'), true);
  assert.equal(await read(plain), firstCandidate + '123', 'literal digits never select numbered pinyin candidates');
  assert.equal((await state()).composing, false);
  const number = page.locator('#number');
  await clear(number);
  assert.equal(await insert('-12'), true);
  assert.equal(await read(number), '-12', 'atomic negative numeric text is accepted by a number field');
  const numberInputs = () => page.evaluate(() => window.keyboardEvents.filter(event => event.id === 'number' && event.type === 'input'));
  await clear(number);
  const stagedStart = (await numberInputs()).length;
  assert.equal(await insert('-'), true);
  assert.equal((await state()).numericPending, '-', 'incomplete numeric sign stays outside the number control');
  assert.equal(await page.locator('.ww-keyboard-notice').isVisible(), true, 'pending numeric input has visible keyboard feedback');
  assert.ok((await page.locator('.ww-keyboard-notice').innerText()).includes('-'));
  assert.equal(await read(number), '');
  assert.equal((await numberInputs()).length, stagedStart, 'pending sign emits no text input');
  assert.equal(await insert('-'), false, 'duplicate numeric sign is rejected');
  assert.equal((await state()).numericPending, '-');
  assert.equal((await numberInputs()).length, stagedStart);
  assert.equal(await insert('1'), true);
  assert.equal(await read(number), '-1');
  assert.equal((await state()).numericPending, '', 'a complete number clears staged sign');
  assert.equal((await numberInputs()).length, stagedStart + 1);
  assert.equal((await numberInputs()).at(-1).data, '-1', 'sign and first digit produce one combined input');
  assert.equal(await insert('.'), true);
  assert.equal((await state()).numericPending, '.');
  assert.equal(await read(number), '-1', 'incomplete decimal does not clear the last valid value');
  assert.equal((await numberInputs()).length, stagedStart + 1);
  assert.equal(await insert('2'), true);
  assert.equal(await read(number), '-1.2');
  assert.equal((await state()).numericPending, '');
  assert.equal((await numberInputs()).length, stagedStart + 2);
  assert.equal((await numberInputs()).at(-1).data, '.2', 'decimal suffix flushes in one input');
  await clear(number);
  const escapedStart = (await numberInputs()).length;
  await insert('-'); await press('Escape');
  assert.equal((await state()).numericPending, '', 'Escape cancels the unfinished number');
  assert.equal(await read(number), '');
  assert.equal((await numberInputs()).length, escapedStart);
  await insert('.'); await plain.focus();
  assert.equal((await state()).numericPending, '', 'blur drops the unfinished numeric suffix');
  assert.equal(await read(number), '');
  assert.equal((await numberInputs()).length, escapedStart);
  await clear(number);
  const exponentStart = (await numberInputs()).length;
  await insert('1e2'); await press('Backspace');
  assert.equal(await read(number), '', 'invalid exponent prefix is removed from the native number value');
  assert.equal((await state()).numericPending, '1e', 'Backspace preserves the editable exponent prefix outside the control');
  assert.equal((await numberInputs()).length, exponentStart + 2, 'exponent insertion and deletion each emit exactly one event');
  assert.equal((await numberInputs()).at(-1).inputType, 'deleteContentBackward');
  await insert('3');
  assert.equal(await read(number), '1e3');
  assert.equal((await state()).numericPending, '');
  assert.equal((await numberInputs()).length, exponentStart + 3, 'completing staged exponent emits one input');
  await clear(number);
  const cancelledSignStart = (await numberInputs()).length;
  await insert('-'); await press('Backspace');
  assert.equal((await state()).numericPending, '', 'Backspace cancels an uncommitted sign');
  assert.equal(await read(number), '');
  assert.equal((await numberInputs()).length, cancelledSignStart, 'cancelling a staged sign does not dispatch duplicate input');
  await clear(number);
  const mixedNumberStart = (await numberInputs()).length;
  await insert('1'); await insert('e');
  assert.equal(await read(number), '1');
  assert.equal((await state()).numericPending, 'e');
  await page.keyboard.press('2');
  assert.equal(await read(number), '1e2', 'physical digit completes a soft-key exponent prefix');
  assert.equal((await state()).numericPending, '');
  assert.equal((await numberInputs()).length, mixedNumberStart + 2, 'mixed soft/physical exponent commits each valid value once');
  await press('Backspace');
  assert.equal(await read(number), '');
  assert.equal((await state()).numericPending, '1e', 'soft Backspace stages an invalid exponent prefix before physical editing');
  await page.keyboard.press('Backspace');
  assert.equal(await read(number), '1', 'physical Backspace turns staged exponent into a valid number');
  assert.equal((await state()).numericPending, '');
  assert.equal((await numberInputs()).length, mixedNumberStart + 4, 'mixed Backspace emits one event for each changed native value');
  for (const control of [plain, multiline, rich]) {
    for (const emoji of ['👨‍👩‍👧‍👦', '👍🏽', '🇨🇳']) {
      await clear(control);
      assert.equal(await insert('A' + emoji), true);
      assert.equal(await read(control), 'A' + emoji, 'multi-codepoint emoji inserts as text');
      await press('Backspace');
      assert.equal(await read(control), 'A', 'Backspace removes one complete emoji grapheme');
    }
    await clear(control); await insert('replace this'); await command('selectAll'); await insert('new');
    assert.equal(await read(control), 'new', 'Select all replaces existing text on standard editors');
  }
  await clear(multiline); await insert('abc\ndefgh\nxy');
  await multiline.evaluate(node => node.setSelectionRange(5, 5));
  await press('ArrowUp');
  assert.equal(await multiline.evaluate(node => node.selectionStart), 1, 'Up retains logical column in textarea');
  await press('ArrowDown');
  assert.equal(await multiline.evaluate(node => node.selectionStart), 5, 'Down moves back to the same column');
  await press('ArrowDown');
  assert.equal(await multiline.evaluate(node => node.selectionStart), 11, 'Down clamps a column to a shorter line');
  const child = page.frameLocator('#app-frame');
  for (const selector of ['#frame-input', '#frame-textarea', '#frame-rich']) {
    const control = child.locator(selector);
    await clear(control); await insert('👨‍👩‍👧‍👦'); await command('date');
    assert.equal(await read(control), '👨‍👩‍👧‍👦2026-10-10', `iframe ${selector} receives emoji and command text`);
  }
  console.log('PASS literal numbers, emoji graphemes, selection, vertical movement and iframe insertion');

  // Offline predictions are suffixes of the last committed phrase, with no
  // editor-history read. They remain valid only at that exact target and caret.
  const commitGreeting = async () => {
    await clear(plain);
    await page.evaluate(() => window.WebWindows.keyboard.commit('祝你'));
    assert.equal((await state()).predictions[0], '生日快乐', 'offline phrase predicts a useful continuation');
  };
  await commitGreeting();
  const beforePredictionInputs = await page.evaluate(() => window.keyboardEvents.filter(event => event.id === 'plain' && event.type === 'input').length);
  assert.equal(await page.evaluate(() => window.WebWindows.keyboard.selectPrediction(0)), true);
  assert.equal(await read(plain), '祝你生日快乐', 'prediction appends only its suffix once');
  assert.equal(await page.evaluate(() => window.keyboardEvents.filter(event => event.id === 'plain' && event.type === 'input').length), beforePredictionInputs + 1, 'prediction commits one input event');
  await commitGreeting(); await press('ArrowLeft');
  assert.deepEqual((await state()).predictions, [], 'moving caret clears predictions');
  assert.equal(await page.evaluate(() => window.WebWindows.keyboard.selectPrediction(0)), false);
  await commitGreeting(); await multiline.focus();
  assert.deepEqual((await state()).predictions, [], 'switching target clears predictions');
  await commitGreeting();
  const sensitivePrediction = await plain.evaluate(node => {
    node.type = 'password';
    const snapshot = window.WebWindows.keyboard.getState();
    return { snapshot, accepted: window.WebWindows.keyboard.selectPrediction(0) };
  });
  assert.deepEqual(sensitivePrediction.snapshot.predictions, [], 'sensitive snapshot immediately redacts predictions');
  assert.equal(sensitivePrediction.accepted, false, 'dynamic password cannot accept stale prediction');
  await plain.evaluate(node => { node.type = 'text'; });

  // Applications may move focus synchronously from an input event. Follow-up
  // keyboard actions must remain bound to the original committing target.
  const focusNextOnInput = () => plain.evaluate(node => node.addEventListener('input', () => node.ownerDocument.getElementById('multiline').focus(), { once: true }));
  await clear(multiline); await clear(plain); await focusNextOnInput();
  await page.evaluate(() => window.WebWindows.keyboard.commit('祝你'));
  assert.equal(await read(plain), '祝你', 'commit completes on its original target before an app focus change');
  assert.equal(await read(multiline), '');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'multiline');
  assert.deepEqual((await state()).predictions, [], 'commit input handler cannot attach predictions to the next field');
  for (const suffix of ['123', '!']) {
    await clear(multiline); await clear(plain); await page.keyboard.type('nihao');
    const candidate = (await state()).candidates[0];
    await focusNextOnInput();
    await insert(suffix);
    assert.equal(await read(plain), candidate, 'pinyin commit stays on original target during synchronous focus change');
    assert.equal(await read(multiline), '', `literal suffix ${suffix} cannot leak into the field focused by input handler`);
    assert.equal((await state()).composing, false);
    assert.deepEqual((await state()).predictions, []);
  }
  await clear(multiline); await commitGreeting(); await focusNextOnInput();
  await page.evaluate(() => window.WebWindows.keyboard.selectPrediction(0));
  assert.equal(await read(plain), '祝你生日快乐', 'prediction suffix finishes on the original target');
  assert.equal(await read(multiline), '');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'multiline');
  assert.deepEqual((await state()).predictions, [], 'prediction input handler cannot attach follow-up predictions to another field');
  console.log('PASS offline predictions, one suffix commit and target/caret/sensitive invalidation');

  // Fake cloud responses may arrive after any focus/composition transition.
  await page.evaluate(() => {
    window.keyboardAssistantRequests = [];
    window.WebWindowsKeyboardAssistant = { suggest(options) {
      return new Promise((resolve, reject) => window.keyboardAssistantRequests.push({ spelling: options.spelling, sensitive: options.sensitive, signal: options.signal, resolve, reject }));
    } };
  });
  async function startSuggestions() {
    const index = await page.evaluate(() => window.keyboardAssistantRequests.length);
    await page.evaluate(() => { window.keyboardSuggestionPromise = window.WebWindows.keyboard.requestSuggestions(); });
    await page.waitForFunction(index => window.keyboardAssistantRequests.length === index + 1, index);
    return index;
  }
  const finishSuggestions = async (index, words) => {
    await page.evaluate(({ index, words }) => window.keyboardAssistantRequests[index].resolve(words), { index, words });
    return page.evaluate(() => window.keyboardSuggestionPromise);
  };
  const isAborted = index => page.evaluate(index => window.keyboardAssistantRequests[index].signal.aborted, index);
  await clear(plain); await page.keyboard.type('nihao');
  assert.equal(await page.evaluate(() => window.keyboardAssistantRequests.length), 0, 'typing never automatically requests cloud suggestions');
  const current = await startSuggestions();
  assert.equal(await finishSuggestions(current, ['你号', '<img>', 'nihao', '你好']), true);
  assert.ok((await state()).candidates.includes('你号'), 'current cloud result is merged with offline candidates');
  assert.ok(!(await state()).candidates.includes('<img>'), 'untrusted provider output is filtered again by core');
  assert.equal((await state()).candidateSource, 'mixed');
  assert.equal(await read(plain), '', 'cloud response never inserts editor text itself');

  await clear(plain); await page.keyboard.type('ni');
  const changed = await startSuggestions();
  await press('a');
  const changedCandidates = (await state()).candidates;
  assert.equal(await isAborted(changed), true, 'typing changes abort pending cloud request');
  assert.equal(await finishSuggestions(changed, ['迟到词']), false);
  assert.deepEqual((await state()).candidates, changedCandidates, 'late response cannot replace candidates for newer spelling');

  await clear(plain); await page.keyboard.type('ni');
  const switched = await startSuggestions();
  await multiline.focus();
  assert.equal(await isAborted(switched), true, 'target switch aborts cloud request');
  assert.equal(await finishSuggestions(switched, ['迟到词']), false);
  assert.equal((await state()).composing, false);
  assert.equal(await read(plain), '');

  await clear(plain); await page.keyboard.type('ni');
  const disabled = await startSuggestions();
  await page.evaluate(() => window.WebWindows.keyboard.disable());
  assert.equal(await isAborted(disabled), true, 'disable aborts cloud request');
  assert.equal(await finishSuggestions(disabled, ['迟到词']), false);
  assert.deepEqual((await state()).candidates, []);
  await page.evaluate(() => window.WebWindows.keyboard.enable({ touch: true }));

  await clear(plain); await page.keyboard.type('ni');
  const beforeSensitive = await page.evaluate(() => window.keyboardAssistantRequests.length);
  const sensitiveResult = await plain.evaluate(node => {
    node.type = 'password';
    // Both calls happen before MutationObserver delivery.
    const hidden = window.WebWindows.keyboard.getState();
    return window.WebWindows.keyboard.requestSuggestions().then(result => ({ result, hidden }));
  });
  assert.equal(sensitiveResult.result, false, 'dynamic password type blocks request synchronously');
  assert.equal(sensitiveResult.hidden.sensitive, true);
  assert.equal(sensitiveResult.hidden.compositionText, '', 'dynamic password snapshot redacts preedit immediately');
  assert.equal(await page.evaluate(() => window.keyboardAssistantRequests.length), beforeSensitive);
  await plain.evaluate(node => { node.type = 'text'; });

  await clear(plain); await page.keyboard.type('ni');
  const offline = (await state()).candidates;
  const failed = await startSuggestions();
  await page.evaluate(index => window.keyboardAssistantRequests[index].reject(new Error('fixture offline')), failed);
  assert.equal(await page.evaluate(() => window.keyboardSuggestionPromise), false);
  assert.equal((await state()).suggestionStatus, 'error');
  assert.deepEqual((await state()).candidates, offline, 'failure preserves offline candidates');
  assert.equal((await state()).compositionText, 'ni');
  assert.equal(await read(plain), '', 'failure never changes editor text');
  console.log('PASS explicit suggestions, stale response cancellation, sensitive fields and offline fallback');

  // Real panel clicks prove switching and literal insertion retain editor focus.
  const panel = page.locator('#ww-keyboard-panel');
  const layout = async name => {
    await panel.locator(`.ww-keyboard-modes button[data-action="layout"][data-layout="${name}"]`).click();
    await page.waitForFunction(name => document.querySelector('#ww-keyboard-panel').dataset.layout === name, name);
  };
  await clear(plain); await layout('letters');
  await panel.locator('button[data-action="shift"]').click();
  await panel.locator('button[data-key="N"]').click();
  assert.equal(await read(plain), 'N', 'Shift uppercase inserts literal English in Chinese mode');
  assert.equal((await state()).composing, false);
  await panel.locator('button[data-key="n"]').click();
  assert.equal((await state()).compositionText, 'n', 'one-shot Shift resets for the following lowercase pinyin letter');
  await clear(plain); await page.keyboard.type('nihao');
  const rowCandidate = (await state()).candidates[0];
  await panel.locator('.ww-keyboard-number-row button[data-text="7"]').click();
  assert.equal(await read(plain), rowCandidate + '7', 'visible number row commits pending pinyin then inserts one literal digit');
  await commitGreeting();
  await panel.locator('button[data-action="prediction"][data-index="0"]').click();
  assert.equal(await read(plain), '祝你生日快乐', 'prediction button click appends one continuation');
  await clear(plain); await page.keyboard.type('nihao');
  const selected = (await state()).candidates[0];
  await layout('numbers');
  await panel.locator('.ww-keyboard-numpad button[data-action="insert"][data-text="7"]').click();
  assert.equal(await read(plain), selected + '7', 'number panel inserts a digit after confirmed pinyin');
  assert.equal(await plain.evaluate(node => node.ownerDocument.activeElement === node), true);
  await clear(plain);
  await panel.locator('.ww-keyboard-numpad button[data-action="insert"][data-text="-"]').click();
  assert.equal(await read(plain), '-', 'number panel exposes a literal ASCII minus for numeric text');
  await clear(plain); await layout('symbols');
  const symbol = panel.locator('.ww-keyboard-keys button[data-action="insert"]').first();
  const symbolText = await symbol.getAttribute('data-text');
  await symbol.click();
  assert.equal(await read(plain), symbolText, 'symbol panel inserts its displayed character');
  const oldSymbols = await panel.locator('.ww-keyboard-keys').innerText();
  await panel.locator('button[data-action="symbol-page"]').click();
  assert.notEqual(await panel.locator('.ww-keyboard-keys').innerText(), oldSymbols, 'symbol pages expose additional characters');
  const punctuation = new Set(Array.from("!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~"));
  const testedPunctuation = new Set();
  const seenSymbolPages = new Set();
  for (let index = 0; index < 8; index++) {
    const signature = await panel.locator('.ww-keyboard-keys button[data-action="insert"]').evaluateAll(nodes => nodes.map(node => node.dataset.text).join('\u0001'));
    if (seenSymbolPages.has(signature)) break;
    seenSymbolPages.add(signature);
    for (const key of await panel.locator('.ww-keyboard-keys button[data-action="insert"]').all()) {
      const text = await key.getAttribute('data-text');
      if (!punctuation.has(text) || testedPunctuation.has(text)) continue;
      await clear(plain);
      await key.click();
      assert.equal(await read(plain), text, `ASCII punctuation ${text} inserts exactly once`);
      testedPunctuation.add(text);
    }
    await panel.locator('button[data-action="symbol-page"]').click();
  }
  assert.deepEqual(Array.from(punctuation).filter(text => !testedPunctuation.has(text)), [], 'symbol pages expose every standard ASCII punctuation character');
  assert.ok(seenSymbolPages.size > 1, 'ASCII punctuation is accessible across selectable symbol pages');
  await clear(plain); await layout('emoji');
  const emojiButton = panel.locator('.ww-keyboard-emoji-grid button[data-action="insert"]').first();
  const emojiText = await emojiButton.getAttribute('data-text');
  await emojiButton.click();
  assert.equal(await read(plain), emojiText, 'emoji panel inserts Unicode text');
  await panel.locator('button[data-action="emoji-group"][data-group="1"]').click();
  assert.ok(await panel.locator('.ww-keyboard-emoji-grid button[data-action="insert"]').count(), 'emoji groups contain selectable text');
  await clear(plain); await layout('functions');
  await panel.locator('button[data-action="command"][data-command="date"]').click();
  assert.equal(await read(plain), '2026-10-10', 'function panel invokes date command');
  await panel.locator('button[data-action="command"][data-command="selectAll"]').click();
  await insert('replaced');
  assert.equal(await read(plain), 'replaced', 'function select-all preserves editing target');
  console.log('PASS actual number, symbol paging, emoji groups and function controls');

  for (const size of [
    { width: 390, height: 844, tablet: false },
    { width: 768, height: 1024, tablet: true },
    { width: 1280, height: 800, tablet: true },
    { width: 1920, height: 1080, tablet: true },
    { width: 844, height: 390, tablet: true }
  ]) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.evaluate(isTablet => document.documentElement.classList.toggle('ww-keyboard-tablet-device', isTablet), size.tablet);
    await page.locator('#bottom').focus();
    await page.evaluate(() => window.WebWindows.keyboard.show());
    for (const mode of ['letters', 'numbers', 'symbols', 'emoji', 'functions']) {
      await layout(mode);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const box = await panel.boundingBox();
      assert.ok(box && box.x >= -1 && box.x + box.width <= size.width + 1, `${mode} fits ${size.width}px width`);
      assert.ok(box.y >= -1 && box.y + box.height <= size.height + 1, `${mode} fits ${size.height}px height`);
      if (size.tablet) {
        assert.ok(Math.abs(box.x) <= 1 && Math.abs(box.width - size.width) <= 2, `${mode} tablet panel spans the full ${size.width}px viewport`);
        const keyAreaWidth = await panel.locator('.ww-keyboard-keys').evaluate(node => node.getBoundingClientRect().width);
        assert.ok(keyAreaWidth >= size.width - 64, `${mode} tablet key area uses the available ${size.width}px width`);
      }
      if (size.width === 1280 && size.height === 800 && mode === 'letters') {
        await page.evaluate(() => { document.body.style.zoom = '0.75'; });
        const zoomedDesktopPanel = await panel.boundingBox();
        assert.ok(zoomedDesktopPanel && Math.abs(zoomedDesktopPanel.x) <= 1 && Math.abs(zoomedDesktopPanel.width - size.width) <= 2,
          'tablet keyboard stays full viewport width when desktop UI scale is applied to body');
        await page.evaluate(() => { document.body.style.zoom = ''; });
      }
      assert.ok(box.height <= size.height * 0.72, `${mode} leaves a usable editor area`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${mode} does not cause document overflow`);
      const inaccessible = await panel.locator('.ww-keyboard-keys button').evaluateAll(nodes => nodes.filter(node => {
        if (!node.getClientRects().length) return false;
        const box = node.getBoundingClientRect(), panel = node.closest('#ww-keyboard-panel').getBoundingClientRect();
        if (box.width < 1 || box.height < 1 || box.left < panel.left - 1 || box.right > panel.right + 1) return true;
        if (box.top >= panel.top - 1 && box.bottom <= panel.bottom + 1) return false;
        // Long emoji lists may scroll inside their bounded grid.
        for (let parent = node.parentElement; parent && parent.id !== 'ww-keyboard-panel'; parent = parent.parentElement) {
          if (/(auto|scroll)/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight) return false;
        }
        return true;
      }).map(node => node.dataset.text || node.dataset.key || node.textContent));
      assert.deepEqual(inaccessible, [], `${mode} keys are visible or accessible through an internal scroll area`);
      if (size.tablet && size.width === 1280 && size.height === 800 && mode === 'letters') {
        const letterRows = await panel.locator('.ww-keyboard-keys').evaluate(node => ({
          scrollHeight: node.scrollHeight,
          clientHeight: node.clientHeight,
          bottomRowBottom: node.querySelector('.ww-keyboard-bottom-row')?.getBoundingClientRect().bottom,
          viewportBottom: node.getBoundingClientRect().bottom
        }));
        assert.ok(letterRows.scrollHeight <= letterRows.clientHeight + 2, `landscape tablet letter rows fit without scrolling at ${size.width}x${size.height}`);
        assert.ok(letterRows.bottomRowBottom <= letterRows.viewportBottom + 1, `landscape tablet bottom action row stays visible at ${size.width}x${size.height}`);
      }
      assert.equal(await page.locator('#bottom').getAttribute('inputmode'), 'none');
      if ((size.width === 390 || size.width === 1280) && ['emoji', 'symbols'].includes(mode)) {
        await page.screenshot({ path: join(artifactDirectory, `keyboard-${mode}-${size.width}.png`) });
      }
    }
  }
  console.log('PASS all five panels at phone, portrait tablet and landscape sizes');

  // Device policy depends on physical screen dimensions and tablet identity,
  // not a desktop viewport resized to look like a tablet or split-screen pane.
  const webPreference = { choice: 'web', enabled: true, touch: true, language: 'zh-CN' };
  const androidTablet = {
    userAgent: 'Mozilla/5.0 (Linux; Android 13; T30A) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    platform: 'Linux armv8l', userAgentData: { platform: 'Android', mobile: false },
    maxTouchPoints: 5, coarse: true, screen: { width: 1100, height: 800 },
    expectedKind: 'tablet', expectedPlatform: 'android', autoEnable: true, enabled: true
  };
  const androidPhone = {
    ...androidTablet,
    userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    userAgentData: { platform: 'Android', mobile: true }, screen: { width: 390, height: 844 },
    viewport: { width: 390, height: 844 }, expectedKind: 'phone', autoEnable: false, enabled: false
  };
  const iPad = {
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    platform: 'iPad', maxTouchPoints: 5, coarse: true, screen: { width: 1024, height: 1366 },
    expectedKind: 'tablet', expectedPlatform: 'ipad', autoEnable: true, enabled: true
  };
  const iPhone = {
    ...iPad,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    platform: 'iPhone', screen: { width: 390, height: 844 }, viewport: { width: 390, height: 844 },
    expectedKind: 'phone', expectedPlatform: 'unknown', autoEnable: false, enabled: false
  };
  const desktop = {
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    platform: 'Win32', userAgentData: { platform: 'Windows', mobile: false },
    maxTouchPoints: 0, coarse: false, screen: { width: 1920, height: 1080 },
    expectedKind: 'desktop', expectedPlatform: 'desktop', autoEnable: false, enabled: false
  };
  const t30a = {
    ...androidTablet,
    userAgent: 'Mozilla/5.0 (Linux; Android 15; T30A Build/AP3A.241105.008; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/153.0.0.0 Safari/537.36 WebWindowsMobile/1.0',
    platform: 'Linux aarch64', screen: { width: 1138, height: 712 }, exerciseResize: true
  };
  // These represent the already validated Device API surface, not an arbitrary
  // raw bridge object. The keyboard must also handle its asynchronous arrival.
  const trustedAndroidRuntime = {
    runtimeName: 'Dreama Runtime', runtimeVersion: '1.0.0', bridgeVersion: '1.0',
    platform: 'android', platformVersion: '15', engine: 'android-webview', engineVersion: '153',
    deviceClass: 'tablet', native: true, trusted: true,
    capabilities: { battery: true, network: true, display: true, audio: true, storage: true, power: false, updater: true }
  };
  const trustedWindowsRuntime = {
    ...trustedAndroidRuntime, platform: 'windows', platformVersion: '11', engine: 'webview2', deviceClass: 'desktop'
  };
  const desktopUaTablet = {
    ...desktop, maxTouchPoints: 5, coarse: true, screen: { width: 1138, height: 712 }
  };
  const deviceMatrix = [
    { ...androidTablet, name: 'Android tablet defaults to WebWindows input' },
    { ...t30a, name: 'T30A WebWindowsMobile suffix is not a standalone phone Mobile token' },
    { ...t30a, name: 'T30A WebWindowsMobile suffix works without client hints', userAgentData: undefined },
    { ...t30a, name: 'Android client-hint platform identifies a tablet despite a desktop user agent', userAgent: desktop.userAgent },
    { ...androidTablet, name: 'Android tablet defaults with a language-only legacy preference', preference: { language: 'zh-CN' } },
    { ...androidTablet, name: 'Android tablet restores explicit WebWindows choice with manual keyboard policy', preference: webPreference, virtualKeyboard: true, exerciseTap: true },
    { ...androidTablet, name: 'Android tablet falls back to inputmode none without the VirtualKeyboard API', preference: webPreference, exerciseTap: true },
    { ...androidTablet, name: 'Tablet startup waits for the shell before enabling its keyboard', preference: webPreference, enabled: false, bootPending: true, exerciseLifecycle: true },
    { ...androidTablet, name: 'Android tablet respects system choice', preference: { ...webPreference, choice: 'system', enabled: false }, enabled: false },
    { ...androidTablet, name: 'Android tablet respects legacy disabled preference', preference: { enabled: false, touch: true, language: 'zh-CN' }, enabled: false },
    { ...iPad, name: 'Original iPad user agent defaults to WebWindows input' },
    { ...iPad, name: 'Desktop iPad user agent is recognized with touch', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15', platform: 'MacIntel' },
    { ...androidPhone, name: 'Android phone retains native input' },
    { ...androidPhone, name: 'Android phone never automatically restores WebWindows input', preference: webPreference },
    { ...iPhone, name: 'iPhone retains native input' },
    { ...iPhone, name: 'iPhone never automatically restores WebWindows input', preference: webPreference },
    { ...desktop, name: 'Touchscreen Windows retains native input despite saved WebWindows choice', maxTouchPoints: 10, coarse: true, preference: webPreference },
    { ...desktopUaTablet, name: 'Trusted Windows runtime keeps a touchscreen PC on system input', runtimeInfo: trustedWindowsRuntime, preference: webPreference },
    { ...t30a, name: 'Trusted Windows host runtime cannot be overridden by Android-looking browser metadata', runtimeInfo: trustedWindowsRuntime, expectedKind: 'desktop', expectedPlatform: 'desktop', autoEnable: false, enabled: false },
    { ...desktopUaTablet, name: 'Trusted Android runtime available before keyboard startup identifies its tablet', runtimeInfo: trustedAndroidRuntime, expectedKind: 'tablet', expectedPlatform: 'android', autoEnable: true, enabled: true, exerciseResize: true },
    { ...desktopUaTablet, name: 'Trusted tablet runtime supplies device class despite a small reported CSS screen', screen: { width: 560, height: 900 }, runtimeInfo: trustedAndroidRuntime, expectedKind: 'tablet', expectedPlatform: 'android', autoEnable: true, enabled: true },
    { ...t30a, name: 'Trusted Android phone runtime excludes a large-screen phone despite tablet browser metadata', runtimeInfo: { ...trustedAndroidRuntime, deviceClass: 'phone' }, expectedKind: 'phone', autoEnable: false, enabled: false },
    { ...desktopUaTablet, name: 'Early trusted Android runtime respects the saved system choice', runtimeInfo: trustedAndroidRuntime, expectedKind: 'tablet', expectedPlatform: 'android', autoEnable: true, enabled: false, preference: { ...webPreference, choice: 'system', enabled: false } },
    { ...desktopUaTablet, name: 'Untrusted Android-looking runtime cannot override touchscreen Windows metadata', runtimeInfo: { ...trustedAndroidRuntime, trusted: false } },
    { ...desktopUaTablet, name: 'Late trusted Android runtime refines the initial desktop profile once', lateRuntimeInfo: trustedAndroidRuntime, lateExpectedKind: 'tablet', lateExpectedPlatform: 'android', lateAutoEnable: true, lateEnabled: true, exerciseResize: true },
    { ...desktopUaTablet, name: 'A user system choice made before late trusted runtime remains selected', lateRuntimeInfo: trustedAndroidRuntime, lateExpectedKind: 'tablet', lateExpectedPlatform: 'android', lateAutoEnable: true, lateEnabled: false, chooseSystemBeforeRuntime: true, exerciseResize: true },
    { ...desktopUaTablet, name: 'Late trusted Android runtime respects a previously saved system choice', lateRuntimeInfo: trustedAndroidRuntime, lateExpectedKind: 'tablet', lateExpectedPlatform: 'android', lateAutoEnable: true, lateEnabled: false, preference: { ...webPreference, choice: 'system', enabled: false } },
    { ...desktopUaTablet, name: 'Late untrusted Android-looking runtime never enables the keyboard', lateRuntimeInfo: { ...trustedAndroidRuntime, trusted: false }, lateExpectedKind: 'desktop', lateExpectedPlatform: 'desktop', lateAutoEnable: false, lateEnabled: false, expectRuntimeReplacement: false },
    { ...desktop, name: 'Desktop retains native input despite a legacy enabled preference', preference: { enabled: true, touch: true, language: 'zh-CN' } },
    { ...androidPhone, name: 'Android Mobile flag remains conservative on a large screen', screen: { width: 1280, height: 800 }, viewport: { width: 1100, height: 800 } },
    { ...androidTablet, name: 'Android Mobile user-agent flag alone prevents takeover', userAgent: androidPhone.userAgent, expectedKind: 'phone', autoEnable: false, enabled: false },
    { ...androidTablet, name: 'Android client-hint mobile flag alone prevents takeover', userAgentData: { platform: 'Android', mobile: true }, expectedKind: 'phone', autoEnable: false, enabled: false },
    { ...androidTablet, name: 'Missing coarse pointer prevents automatic takeover', coarse: false, expectedKind: undefined, autoEnable: false, enabled: false },
    { ...androidTablet, name: 'Missing touch capability prevents automatic takeover', maxTouchPoints: 0, expectedKind: undefined, autoEnable: false, enabled: false },
    { ...androidTablet, name: 'Small physical screen prevents automatic takeover', screen: { width: 599, height: 800 }, expectedKind: undefined, autoEnable: false, enabled: false },
    { ...androidTablet, name: 'Tablet split-screen viewport still uses tablet policy', screen: { width: 1280, height: 800 }, viewport: { width: 390, height: 800 } },
    { ...androidTablet, name: 'Rotated tablet screen uses identical policy', screen: { width: 800, height: 1280 }, viewport: { width: 800, height: 1100 } }
  ];
  for (const device of deviceMatrix) {
    const context = await browser.newContext({ hasTouch: device.maxTouchPoints > 0, viewport: device.viewport || { width: 1100, height: 800 } });
    await context.addInitScript(({ preferenceKey, device }) => {
      window.keyboardVirtualKeyboardHideCalls = 0;
      window.keyboardVirtualKeyboardHideAttempts = [];
      try {
        Object.defineProperty(navigator, 'virtualKeyboard', {
          configurable: true,
          value: device.virtualKeyboard ? { hide() {
            const target = document.activeElement;
            const effective = Boolean(target?.matches('input,textarea,[contenteditable]') &&
              target.getAttribute('virtualkeyboardpolicy') === 'manual' && target.getAttribute('inputmode') !== 'none');
            // Chromium ignores hide() without these editable/focus prerequisites.
            // Counting only effective requests catches the previous inputmode=none bug.
            window.keyboardVirtualKeyboardHideAttempts.push({ id: target?.id, effective,
              policy: target?.getAttribute('virtualkeyboardpolicy'), inputMode: target?.getAttribute('inputmode') });
            if (effective) window.keyboardVirtualKeyboardHideCalls++;
          } } : undefined
        });
      } catch (_) {}
      for (const name of ['userAgent', 'platform', 'maxTouchPoints', 'userAgentData']) {
        Object.defineProperty(navigator, name, { configurable: true, get: () => device[name] });
      }
      for (const [name, value] of Object.entries({ width: device.screen.width, height: device.screen.height, availWidth: device.screen.width, availHeight: device.screen.height })) {
        Object.defineProperty(screen, name, { configurable: true, get: () => value });
      }
      const match = window.matchMedia.bind(window);
      window.matchMedia = query => /\((?:any-)?pointer:\s*coarse\)/.test(query)
        ? { matches: device.coarse, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return true; } }
        : match(query);
      // Seed once so reload can verify a choice changed by the real controls.
      if (device.preference && localStorage.getItem(preferenceKey) === null) localStorage.setItem(preferenceKey, JSON.stringify(device.preference));
      if (device.runtimeInfo || device.lateRuntimeInfo) {
        window.keyboardRuntimeInfo = Object.freeze(device.runtimeInfo || { platform: 'browser', native: false, trusted: false, engine: 'browser', deviceClass: 'unknown' });
        window.WebWindows = window.WebWindows || {};
        window.WebWindows.device = Object.freeze({
          runtime: Object.freeze({ getInfo: () => window.keyboardRuntimeInfo }),
          ready: () => Promise.resolve(window.WebWindows.device)
        });
        window.publishKeyboardRuntime = info => {
          window.keyboardRuntimeInfo = Object.freeze(info);
          window.dispatchEvent(new CustomEvent('webwindows:device-ready', { detail: { adapter: info.platform, runtime: window.keyboardRuntimeInfo } }));
        };
      }
    }, { preferenceKey, device });
    const preference = await context.newPage();
    preference.on('pageerror', error => errors.push(error.message));
    if (device.bootPending) {
      await preference.route(fixture, async route => {
        const response = await route.fetch();
        await route.fulfill({ response, body: (await response.text()).replace('<html lang="en">', '<html lang="en" class="ww-boot-pending">') });
      });
    }
    await preference.goto(fixture);
    await preference.waitForFunction(() => Boolean(window.WebWindows?.keyboard));
    const settlePreference = () => preference.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const profileResult = await preference.evaluate(() => {
      const profile = window.WebWindows.keyboard.getDeviceProfile();
      window.keyboardInitialDeviceProfile = profile;
      return { profile, frozen: Object.isFrozen(profile), keys: Object.keys(profile).sort(), enabled: window.WebWindows.keyboard.getState().enabled, tabletAppearance: document.documentElement.classList.contains('ww-keyboard-tablet-device') };
    });
    assert.equal(profileResult.enabled, device.enabled, device.name);
    assert.equal(profileResult.frozen, true, 'device profile is immutable');
    assert.deepEqual(profileResult.keys, ['autoEnable', 'kind', 'platform', 'screenShortSide', 'touch']);
    assert.equal(profileResult.profile.autoEnable, device.autoEnable, `${device.name}: auto-enable policy`);
    assert.equal(profileResult.profile.screenShortSide, Math.min(device.screen.width, device.screen.height), `${device.name}: physical screen dimensions`);
    assert.equal(profileResult.profile.touch, device.maxTouchPoints > 0 && device.coarse, `${device.name}: qualified touch capability`);
    assert.equal(profileResult.tabletAppearance, profileResult.profile.kind === 'tablet', `${device.name}: tablet layout follows the detected device profile`);
    if (device.expectedKind) assert.equal(profileResult.profile.kind, device.expectedKind, `${device.name}: device kind`);
    if (device.expectedPlatform) assert.equal(profileResult.profile.platform, device.expectedPlatform, `${device.name}: platform`);
    if (device.lateRuntimeInfo) {
      if (device.chooseSystemBeforeRuntime) {
        await preference.evaluate(() => window.WebWindows.keyboard.show());
        await preference.locator('#ww-keyboard-panel button[data-action="system"]').click();
        assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getState().enabled), false, 'user may choose system input while runtime identification is pending');
        assert.equal(await preference.evaluate(key => JSON.parse(localStorage.getItem(key)).choice, preferenceKey), 'system', 'pending runtime cannot erase the explicit system choice');
      }
      await preference.evaluate(info => window.publishKeyboardRuntime(info), device.lateRuntimeInfo);
      await preference.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const refined = await preference.evaluate(() => {
        const profile = window.WebWindows.keyboard.getDeviceProfile();
        return { profile, frozen: Object.isFrozen(profile), keys: Object.keys(profile).sort(), replaced: profile !== window.keyboardInitialDeviceProfile, enabled: window.WebWindows.keyboard.getState().enabled, tabletAppearance: document.documentElement.classList.contains('ww-keyboard-tablet-device') };
      });
      assert.equal(refined.profile.kind, device.lateExpectedKind, `${device.name}: refined device kind`);
      assert.equal(refined.profile.platform, device.lateExpectedPlatform, `${device.name}: refined host platform`);
      assert.equal(refined.profile.autoEnable, device.lateAutoEnable, `${device.name}: runtime determines tablet eligibility independently of user choice`);
      assert.equal(refined.enabled, device.lateEnabled, `${device.name}: keyboard state after runtime arrival`);
      assert.equal(refined.tabletAppearance, refined.profile.kind === 'tablet', `${device.name}: late runtime updates the tablet layout class`);
      assert.equal(refined.frozen, true, 'refined device profile is immutable');
      assert.deepEqual(refined.keys, ['autoEnable', 'kind', 'platform', 'screenShortSide', 'touch']);
      assert.equal(refined.profile.screenShortSide, Math.min(device.screen.width, device.screen.height), 'runtime refinement retains the physical screen snapshot');
      assert.equal(refined.replaced, device.expectRuntimeReplacement !== false, 'only trusted runtime may replace the initial browser profile');
      await preference.evaluate(() => { window.keyboardFinalDeviceProfile = window.WebWindows.keyboard.getDeviceProfile(); });
      // Runtime initialization may announce readiness more than once. It must
      // not repeatedly replace the profile or reset a user's input choice.
      await preference.evaluate(info => window.publishKeyboardRuntime(info), device.lateRuntimeInfo);
      await preference.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getDeviceProfile() === window.keyboardFinalDeviceProfile), true, 'repeated runtime announcement preserves the finalized profile object');
      assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getState().enabled), device.lateEnabled, 'repeated runtime announcement preserves the selected keyboard');
      if (device.chooseSystemBeforeRuntime || device.preference?.choice === 'system') {
        assert.equal(await preference.evaluate(key => JSON.parse(localStorage.getItem(key)).choice, preferenceKey), 'system', 'late trusted runtime never changes persisted system preference');
      }
    }
    if (device.exerciseResize) {
      await preference.evaluate(() => { window.keyboardBeforeResizeProfile = window.WebWindows.keyboard.getDeviceProfile(); });
      await preference.setViewportSize({ width: 390, height: 800 });
      assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getDeviceProfile() === window.keyboardBeforeResizeProfile), true, 'viewport resize cannot replace either browser or trusted runtime profile');
      assert.equal(await preference.evaluate(() => Object.isFrozen(window.WebWindows.keyboard.getDeviceProfile())), true, 'device profile remains frozen after split-screen viewport resize');
    }
    if (device.exerciseLifecycle) {
      const lifecyclePlain = preference.locator('#plain');
      const surfaces = preference.locator('#ww-keyboard-panel,#ww-keyboard-candidates,#ww-keyboard-toggle');
      const hiddenSurfaces = () => surfaces.evaluateAll(nodes => nodes.every(node => !node.getClientRects().length));
      assert.equal(await surfaces.count(), 3, 'lifecycle checks cover every keyboard surface');
      await lifecyclePlain.focus();
      await preference.evaluate(() => window.WebWindows.keyboard.show());
      assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getState().enabled), false, 'startup focus and show cannot enable the keyboard ahead of the shell');
      assert.equal(await hiddenSurfaces(), true, 'startup hides the panel, candidate popup and launcher');
      await preference.evaluate(() => {
        document.documentElement.classList.remove('ww-boot-pending');
        window.dispatchEvent(new Event('webwindows:session-ready'));
      });
      await settlePreference();
      const readyState = await preference.evaluate(() => window.WebWindows.keyboard.getState());
      assert.equal(readyState.enabled, true, 'shell readiness enables the tablet input core');
      assert.equal(readyState.visible, false, 'restored autofocus does not open the panel on startup');
      assert.equal(await preference.locator('#ww-keyboard-panel').isVisible(), false);
      assert.equal(await preference.locator('#ww-keyboard-toggle').isVisible(), true, 'ready shell shows its keyboard launcher');
      await lifecyclePlain.tap();
      await preference.evaluate(() => { window.WebWindows.keyboard.press('n'); window.WebWindows.keyboard.press('i'); });
      assert.equal(await preference.locator('#ww-keyboard-panel').isVisible(), true, 'an intentional editor touch opens the keyboard after startup');
      await preference.evaluate(() => {
        document.body.setAttribute('data-webwindows-session-state', 'lock');
        window.dispatchEvent(new CustomEvent('webwindows:device-operation', { detail: { action: 'lock', level: 'session', status: 'completed' } }));
      });
      await settlePreference();
      assert.equal(await hiddenSurfaces(), true, 'lock screen hides all keyboard surfaces');
      assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getState().compositionText), '', 'lock cancels the previous editor composition');
      assert.equal(await preference.evaluate(() => document.documentElement.style.getPropertyValue('--ww-keyboard-height')), '0px', 'lock releases keyboard layout space');
      await preference.evaluate(() => window.WebWindows.keyboard.show());
      assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getState().visible), false, 'show remains blocked while locked');
      await preference.evaluate(() => {
        document.body.removeAttribute('data-webwindows-session-state');
        window.dispatchEvent(new CustomEvent('webwindows:device-operation', { detail: { action: 'lock', level: 'session', status: 'resumed' } }));
      });
      await settlePreference();
      assert.equal(await preference.locator('#ww-keyboard-panel').isVisible(), false, 'unlock does not reopen the stale editor keyboard');
      await lifecyclePlain.tap();
      assert.equal(await preference.locator('#ww-keyboard-panel').isVisible(), true, 'fresh editor touch works after unlock');
      await preference.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await settlePreference();
      assert.equal(await hiddenSurfaces(), true, 'backgrounding hides the keyboard surfaces');
      await preference.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: false });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await settlePreference();
      assert.equal(await preference.locator('#ww-keyboard-panel').isVisible(), false, 'foregrounding does not reopen the keyboard automatically');
      for (const action of ['restart', 'reloadSession']) {
        await lifecyclePlain.tap();
        await preference.evaluate(action => window.dispatchEvent(new CustomEvent('webwindows:device-operation', {
          detail: { action, level: 'session', status: 'accepted' }
        })), action);
        await settlePreference();
        assert.equal(await hiddenSurfaces(), true, `${action} hides the keyboard while the shell transitions`);
        await preference.evaluate(() => window.WebWindows.keyboard.show());
        assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getState().visible), false, `${action} blocks opening before completion`);
        await preference.evaluate(action => window.dispatchEvent(new CustomEvent('webwindows:device-operation', {
          detail: { action, level: 'session', status: 'resumed' }
        })), action);
        await settlePreference();
        assert.equal(await preference.locator('#ww-keyboard-panel').isVisible(), false, `${action} resume keeps the keyboard closed`);
      }
      console.log('PASS startup focus, lock/resume, visibility and session transition keyboard lifecycle');
    }
    if (device.exerciseTap) {
      const touchPlain = preference.locator('#plain');
      const touchPanel = preference.locator('#ww-keyboard-panel');
      const touchInputs = () => preference.evaluate(() => window.keyboardEvents.filter(event => event.id === 'plain' && event.type === 'input').length);
      for (const selector of ['#multiline', '#rich']) {
        assert.equal(await preference.locator(selector).getAttribute('inputmode'), device.virtualKeyboard ? null : 'none', 'other editors are prepared before the first touch can open a system keyboard');
        assert.equal(await preference.locator(selector).getAttribute('virtualkeyboardpolicy'), device.virtualKeyboard ? 'manual' : null, 'preparation covers textarea and contenteditable');
      }
      const hideCallsBeforeFocus = await preference.evaluate(() => window.keyboardVirtualKeyboardHideCalls);
      await touchPlain.tap();
      assert.equal(await touchPlain.getAttribute('inputmode'), device.virtualKeyboard ? null : 'none', 'manual policy preserves the original input mode; unsupported browsers receive the none hint');
      assert.equal(await touchPlain.getAttribute('virtualkeyboardpolicy'), device.virtualKeyboard ? 'manual' : null, 'only supported browsers use manual virtual keyboard control');
      if (device.virtualKeyboard) {
        assert.ok(await preference.evaluate(() => window.keyboardVirtualKeyboardHideCalls) > hideCallsBeforeFocus, 'touch focus satisfies the editable/manual/non-none prerequisites for platform keyboard dismissal');
      } else {
        assert.equal(await preference.evaluate(() => window.keyboardVirtualKeyboardHideCalls), 0, 'fallback does not claim a nonexistent platform keyboard API hid anything');
      }
      const touchStart = await touchInputs();
      for (const letter of 'nihao') await touchPanel.locator(`button[data-key="${letter}"]`).tap();
      assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getState().compositionText), 'nihao', 'five touch taps build one pinyin composition');
      assert.equal(await touchPlain.inputValue(), '', 'touch preedit stays outside the target');
      assert.equal(await touchInputs(), touchStart, 'touch preedit emits no committed input');
      const toolbar = preference.locator('#other-window');
      await toolbar.evaluate(node => {
        node.style.cssText = 'position:fixed;top:4px;right:4px;z-index:100';
        node.addEventListener('pointerdown', event => event.preventDefault(), { once: true });
      });
      await toolbar.tap();
      assert.equal(await touchPlain.evaluate(node => node.ownerDocument.activeElement === node), true, 'an editor toolbar may intentionally retain its input focus');
      assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getState().compositionText), 'nihao', 'retained-focus toolbar touch does not discard preedit');
      assert.equal(await touchPanel.isVisible(), true, 'retained-focus toolbar touch does not flash the keyboard closed');
      await toolbar.evaluate(node => node.removeAttribute('style'));
      await touchPanel.locator('button[data-action="candidate"][data-index="0"]').tap();
      assert.equal(await touchPlain.inputValue(), '你好', 'touch candidate selection commits Chinese text');
      assert.equal(await touchInputs(), touchStart + 1, 'touch candidate commits exactly once');
      assert.equal(await touchPlain.evaluate(node => node.ownerDocument.activeElement === node), true, 'touch candidate preserves editor focus');
      await touchPanel.locator('.ww-keyboard-number-row button[data-text="7"]').tap();
      assert.equal(await touchPlain.inputValue(), '你好7', 'touch number row inserts a literal digit');
      assert.equal(await touchInputs(), touchStart + 2);
      await touchPanel.locator('.ww-keyboard-modes button[data-action="layout"][data-layout="emoji"]').tap();
      const touchEmoji = touchPanel.locator('.ww-keyboard-emoji-grid button[data-action="insert"]').first();
      const touchEmojiText = await touchEmoji.getAttribute('data-text');
      await touchEmoji.tap();
      assert.equal(await touchPlain.inputValue(), '你好7' + touchEmojiText, 'touch emoji inserts its Unicode text');
      assert.equal(await touchInputs(), touchStart + 3, 'touch emoji commits exactly once');
      assert.equal(await touchPlain.evaluate(node => node.ownerDocument.activeElement === node), true, 'touch mode switch and emoji retain editor focus');
      const hideCallsBeforeSystem = await preference.evaluate(() => window.keyboardVirtualKeyboardHideCalls);
      await touchPanel.locator('button[data-action="system"]').tap();
      assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getState().enabled), false, 'real system-input control disables the keyboard');
      assert.equal(await preference.evaluate(() => window.keyboardVirtualKeyboardHideCalls), hideCallsBeforeSystem, 'choosing system input does not issue a hide request');
      assert.equal(await preference.evaluate(key => JSON.parse(localStorage.getItem(key)).choice, preferenceKey), 'system', 'system input choice is persisted');
      for (const selector of ['#plain', '#multiline', '#rich']) {
        assert.equal(await preference.locator(selector).getAttribute('inputmode'), null, 'system input restores absence of the original inputmode attribute');
        assert.equal(await preference.locator(selector).getAttribute('virtualkeyboardpolicy'), null, 'system input restores absence of the original policy attribute');
      }
      if (device.virtualKeyboard) {
        // Enabling an already-focused native editor must not create a blur/focus
        // cycle or move its selection. Preserve application-supplied attributes.
        await preference.evaluate(() => {
          const plain = document.getElementById('plain'), multiline = document.getElementById('multiline');
          plain.setAttribute('inputmode', 'none'); plain.setAttribute('virtualkeyboardpolicy', 'auto');
          multiline.setAttribute('inputmode', 'decimal'); multiline.setAttribute('virtualkeyboardpolicy', 'auto');
          plain.focus(); plain.setSelectionRange(1, 2);
          window.keyboardManualFocusEvents = [];
          for (const type of ['focus', 'blur']) plain.addEventListener(type, () => window.keyboardManualFocusEvents.push(type));
          window.WebWindows.keyboard.show();
        });
        assert.equal(await touchPlain.getAttribute('inputmode'), 'text', 'an original none mode becomes text so manual hide is eligible');
        assert.equal(await touchPlain.getAttribute('virtualkeyboardpolicy'), 'manual');
        assert.equal(await preference.locator('#multiline').getAttribute('inputmode'), 'decimal', 'manual control preserves an existing non-none application input mode');
        assert.equal(await preference.locator('#multiline').getAttribute('virtualkeyboardpolicy'), 'manual', 'inactive textarea is prepared before a focus switch');
        assert.deepEqual(await touchPlain.evaluate(node => [node.selectionStart, node.selectionEnd]), [1, 2], 'enable keeps the selected text range');
        assert.deepEqual(await preference.evaluate(() => window.keyboardManualFocusEvents), [], 'supported manual control enables without blur/refocus');
        await touchPanel.locator('button[data-action="hide"]').tap();
        await preference.evaluate(() => window.WebWindows.keyboard.show());
        assert.deepEqual(await preference.evaluate(() => window.keyboardManualFocusEvents), [], 'hide and reopen preserve a continuous editor focus');
        assert.deepEqual(await touchPlain.evaluate(node => [node.selectionStart, node.selectionEnd]), [1, 2], 'hide and reopen preserve selection');
        await preference.locator('#multiline').focus();
        assert.equal(await touchPlain.getAttribute('virtualkeyboardpolicy'), 'manual', 'moving focus retains prepared manual control on the previous field');
        assert.equal(await touchPlain.getAttribute('inputmode'), 'text', 'moving focus does not re-enable the previous field native keyboard');
        const touchRich = preference.locator('#rich');
        await touchRich.focus();
        await preference.evaluate(() => window.WebWindows.keyboard.insertText('网页输入'));
        assert.equal(await touchRich.textContent(), '网页输入', 'manual control supports contenteditable insertion');
        assert.equal(await touchRich.getAttribute('virtualkeyboardpolicy'), 'manual');
        const frameInput = preference.frameLocator('#app-frame').locator('#frame-input');
        const ownerCallsBefore = await frameInput.evaluate(node => node.ownerDocument.defaultView.keyboardVirtualKeyboardHideCalls);
        await frameInput.focus();
        await preference.evaluate(() => window.WebWindows.keyboard.hide());
        assert.ok(await frameInput.evaluate(node => node.ownerDocument.defaultView.keyboardVirtualKeyboardHideCalls) > ownerCallsBefore, 'iframe hide uses its focused owner document VirtualKeyboard API');
        assert.equal(await frameInput.getAttribute('virtualkeyboardpolicy'), 'manual', 'iframe editors are prepared with manual policy');
        await preference.evaluate(() => {
          const input = document.createElement('input'); input.id = 'keyboard-disposable';
          input.setAttribute('inputmode', 'numeric'); input.setAttribute('virtualkeyboardpolicy', 'auto');
          document.querySelector('main').appendChild(input); window.keyboardDisposableTarget = input;
        });
        await preference.waitForFunction(() => window.keyboardDisposableTarget.getAttribute('virtualkeyboardpolicy') === 'manual');
        await preference.evaluate(() => { window.keyboardDisposableTarget.focus(); window.keyboardDisposableTarget.remove(); });
        await preference.waitForFunction(() => window.WebWindows.keyboard.getState().targetType === null);
        assert.deepEqual(await preference.evaluate(() => ({ mode: window.keyboardDisposableTarget.getAttribute('inputmode'), policy: window.keyboardDisposableTarget.getAttribute('virtualkeyboardpolicy') })),
          { mode: 'numeric', policy: 'auto' }, 'destroyed editor immediately restores its original keyboard attributes');
        await preference.evaluate(() => { delete window.keyboardDisposableTarget; window.WebWindows.keyboard.disable(); });
        assert.equal(await touchPlain.getAttribute('inputmode'), 'none', 'disable restores a preexisting none value exactly');
        assert.equal(await touchPlain.getAttribute('virtualkeyboardpolicy'), 'auto', 'disable restores a preexisting automatic policy');
        assert.equal(await preference.locator('#multiline').getAttribute('inputmode'), 'decimal', 'disable preserves the textarea application input mode');
        assert.equal(await preference.locator('#multiline').getAttribute('virtualkeyboardpolicy'), 'auto');
        assert.equal(await touchRich.getAttribute('virtualkeyboardpolicy'), null, 'disable restores originally absent contenteditable policy');
        assert.equal(await frameInput.getAttribute('virtualkeyboardpolicy'), null, 'disable restores originally absent iframe policy');
      }
      await preference.reload();
      await preference.waitForFunction(() => Boolean(window.WebWindows?.keyboard));
      assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getState().enabled), false, 'system input remains selected after reload on a recognized tablet');
      await preference.locator('#ww-keyboard-toggle').tap();
      await touchPlain.tap();
      const hideCallsBefore = await preference.evaluate(() => window.keyboardVirtualKeyboardHideCalls);
      await touchPanel.locator('button[data-action="hide"]').tap();
      assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getState().enabled), true, 'hiding the panel keeps WebWindows input enabled');
      assert.equal(await preference.evaluate(key => JSON.parse(localStorage.getItem(key)).choice, preferenceKey), 'web', 'hide preserves the WebWindows input choice');
      assert.equal(await preference.evaluate(() => window.keyboardVirtualKeyboardHideCalls), hideCallsBefore + (device.virtualKeyboard ? 1 : 0), 'hide requests platform dismissal only through a supported, eligible API');
      assert.equal(await touchPlain.evaluate(node => node.ownerDocument.activeElement === node), true, 'hiding the panel retains editor focus');
      assert.equal(await touchPlain.getAttribute('inputmode'), device.virtualKeyboard ? null : 'none', 'hiding retains the appropriate platform suppression strategy');
      assert.equal(await touchPlain.getAttribute('virtualkeyboardpolicy'), device.virtualKeyboard ? 'manual' : null);
      await preference.reload();
      await preference.waitForFunction(() => Boolean(window.WebWindows?.keyboard));
      assert.equal(await preference.evaluate(() => window.WebWindows.keyboard.getState().enabled), true, 'WebWindows input stays enabled after hide and reload');
    }
    await context.close();
  }
  console.log('PASS independent tablet identity, T30A suffix/client hints, early/late trusted runtime, conservative phone/desktop policy and persistent system/hide choices');
  assert.deepEqual(errors, [], 'new keyboard paths produce no browser runtime errors');
  console.log(`PASS ${assertionCount} tablet keyboard assertions (browser simulation; real tablet/system keyboard not asserted)`);
} catch (error) {
  if (page) console.error(await page.evaluate(() => ({ state: window.WebWindows?.keyboard?.getState?.(), active: document.activeElement?.id, panel: document.querySelector('#ww-keyboard-panel')?.getBoundingClientRect().toJSON() })).catch(() => ({})));
  throw error;
} finally {
  try { await browser?.close(); } finally {
    server.kill();
    await rm(artifactDirectory, { recursive: true, force: true });
  }
}
