(function (global) {
  'use strict';
  const keyboard = global.WebWindows?.keyboard;
  if (!keyboard || global.document.getElementById('ww-keyboard-panel')) return;
  const doc = global.document;
  const preferenceKey = 'webwindows.keyboard.preferences.v1';
  const strings = {
    'zh-CN': {
      title: 'WebWindows 键盘', recover: 'WebWindows 键盘', hide: '收起键盘', system: '系统输入', compatibility: '兼容', restoreSystem: '恢复系统键盘', language: '切换语言',
      letters: '字母', numbers: '数字', symbols: '符号', emoji: '表情', functions: '功能', shift: 'Shift · 下一字大写', caps: 'Caps · 连续大写',
      space: '空格', enter: '回车', backspace: '退格', hint: '点击文本框开始输入',
      native: '系统输入法正在输入，可点击 WebWindows 键盘切回。', numericPending: '数字待完成：', open: '打开 WebWindows 键盘', close: '收起 WebWindows 键盘',
      suggestions: '桌讯联想', suggesting: '联想中…', suggestionFailed: '联想暂不可用，请稍后重试', privacy: '点击联想仅发送当前拼音，不发送正文',
      emojiGroups: ['常用', '心情', '手势', '生活', '自然', '符号'],
      home: '文首', end: '文末', delete: '删除', tab: '制表 / 下一项', selectAll: '全选', escape: '取消拼音',
      date: '日期', time: '时间', week: '星期', datetime: '日期时间', previous: '上一页候选', next: '下一页候选',
      shortcuts: '输入 rq / sj / xq / now，也可选择日期、时间候选'
    },
    'en-US': {
      title: 'WebWindows Keyboard', recover: 'WebWindows Keyboard', hide: 'Hide keyboard', system: 'System input', compatibility: 'Compatibility', restoreSystem: 'Use system keyboard', language: 'Switch language',
      letters: 'Letters', numbers: 'Numbers', symbols: 'Symbols', emoji: 'Emoji', functions: 'Tools', shift: 'Shift · Next letter uppercase', caps: 'Caps · Uppercase lock',
      space: 'Space', enter: 'Enter', backspace: 'Backspace', hint: 'Select a text field to type',
      native: 'The system IME is composing. Select WebWindows Keyboard to switch back.', numericPending: 'Finish number: ', open: 'Open WebWindows Keyboard', close: 'Hide WebWindows Keyboard',
      suggestions: 'DeskTalk', suggesting: 'Thinking…', suggestionFailed: 'Suggestions unavailable. Try again later.', privacy: 'Suggestions send only the current pinyin, never editor text',
      emojiGroups: ['Frequent', 'Faces', 'Hands', 'Life', 'Nature', 'Symbols'],
      home: 'Start', end: 'End', delete: 'Delete', tab: 'Tab / Next', selectAll: 'Select all', escape: 'Cancel spelling',
      date: 'Date', time: 'Time', week: 'Weekday', datetime: 'Date + time', previous: 'Previous candidates', next: 'Next candidates',
      shortcuts: 'In Chinese mode, rq / sj / xq / now offer date and time candidates'
    },
    'ja-JP': {
      title: 'WebWindows キーボード', recover: 'WebWindows キーボード', hide: 'キーボードを閉じる', system: 'システム入力', compatibility: '互換', restoreSystem: 'システムキーボードに戻す', language: '言語切替',
      letters: '英字', numbers: '数字', symbols: '記号', emoji: '絵文字', functions: '機能', shift: 'Shift · 次の文字を大文字に', caps: 'Caps · 大文字固定',
      space: '空白', enter: '改行', backspace: '削除', hint: '入力欄を選択してください',
      native: 'システム IME が入力中です。WebWindows キーボードで切り替えられます。', numericPending: '数値を完成してください：', open: 'WebWindows キーボードを開く', close: 'WebWindows キーボードを閉じる',
      suggestions: 'DeskTalk', suggesting: '候補を取得中…', suggestionFailed: '候補を取得できません。後でもう一度お試しください。', privacy: '候補取得では現在のピンインのみを送信し、本文は送信しません',
      emojiGroups: ['よく使う', '表情', 'ジェスチャー', '生活', '自然', '記号'],
      home: '文頭', end: '文末', delete: '前方削除', tab: 'タブ / 次へ', selectAll: 'すべて選択', escape: '入力取消',
      date: '日付', time: '時刻', week: '曜日', datetime: '日付と時刻', previous: '前の候補', next: '次の候補',
      shortcuts: '中国語モードで rq / sj / xq / now を入力すると日時の候補を表示'
    }
  };
  // Unicode emoji remain text, including multi-codepoint sequences.
  const emojiGroups = [
    ['😀', '😊', '😂', '🥰', '😍', '😎', '🤔', '😭', '👍', '👏', '🙏', '❤️', '🔥', '✨', '🎉', '✅', '👋', '💪', '👌', '🌹', '☕', '🍀', '🌈', '🎂'],
    ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '🙂', '🙃', '😉', '😊', '🥰', '😍', '😘', '😋', '😎', '🤓', '🤔', '🫡', '😴', '🥱', '😢', '😭', '😤', '😡', '😱', '🥹', '😇', '🤗', '🤭', '😷'],
    ['👍', '👎', '👏', '🙌', '👐', '🤝', '🙏', '✌️', '👌', '🤌', '🤏', '🤞', '🤟', '🤘', '🤙', '💪', '👋', '🤚', '✋', '🖖', '👆', '👇', '👉', '👈', '👍🏽', '👨‍👩‍👧‍👦'],
    ['☕', '🍵', '🥛', '🧋', '🍎', '🍉', '🍓', '🍊', '🍔', '🍟', '🍕', '🍜', '🍚', '🍰', '🎂', '🎁', '🎉', '🎈', '⚽', '🏀', '🎮', '🎵', '📱', '💻', '📚', '✏️', '🏠', '🚗', '🚲', '✈️', '🛍️', '💰'],
    ['🌹', '🌸', '🌻', '🌷', '🌿', '🍀', '🌳', '🌴', '☀️', '🌙', '⭐', '✨', '🌈', '☁️', '🌧️', '❄️', '🔥', '🌊', '🐱', '🐶', '🐼', '🐰', '🦊', '🐻', '🐸', '🦋', '🐝', '🐬', '🕊️', '🌏', '⛰️', '🏖️'],
    ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '💕', '💖', '💔', '💯', '✅', '❌', '⚠️', '❓', '❗', '💡', '🔔', '🔒', '📌', '🔗', '♻️', '©️', '®️', '™️', '🔴', '🟠', '🟡', '🟢', '🔵', '🟣']
  ];
  const symbolPages = [
    [['，', '。', '？', '！', '：', '；', '、', '…', '—', '·'], ['“', '”', '‘', '’', '（', '）', '《', '》', '【', '】'], ['〈', '〉', '「', '」', '『', '』', '〔', '〕', '～', '／']],
    [['+', '−', '×', '÷', '=', '≠', '≈', '≤', '≥', '±'], ['%', '‰', '°', '℃', '℉', '²', '³', '√', '∞', 'π'], ['¥', '$', '€', '£', '₩', '¢', '©', '®', '™', '§']],
    [['[', ']', '{', '}', '<', '>', '\\', '|', '^', '~'], ['_', String.fromCharCode(96), '•', '○', '●', '□', '■', '△', '▲', '◆'], ['←', '→', '↑', '↓', '↔', '✓', '✕', '★', '☆', '♥']],
    [['!', '"', '#', '$', '%', '&', "'", '(', ')', '*'], ['+', ',', '-', '.', '/', ':', ';', '<', '=', '>'], ['?', '@', '[', '\\', ']', '^', '_', '{', '|', '}']]
  ];
  function button(action, label, accessible) {
    const node = doc.createElement('button'); node.type = 'button'; node.dataset.action = action; node.textContent = label;
    if (accessible) { node.setAttribute('aria-label', accessible); node.title = accessible; }
    return node;
  }
  const panel = doc.createElement('section');
  panel.id = 'ww-keyboard-panel'; panel.dataset.wwKeyboardUi = ''; panel.dataset.i18nIgnore = '';
  panel.setAttribute('translate', 'no'); panel.setAttribute('aria-label', 'WebWindows Keyboard'); panel.hidden = true;
  const toolbar = doc.createElement('div'); toolbar.className = 'ww-keyboard-toolbar';
  const title = doc.createElement('strong'); title.textContent = 'WebWindows';
  const language = button('language', '中文', '切换语言');
  const suggestions = button('suggestions', '桌讯联想', '桌讯联想'); suggestions.className = 'ww-keyboard-suggest';
  const system = button('system', '系统输入', '系统输入');
  const systemMenu = doc.createElement('details'); systemMenu.className = 'ww-keyboard-system-menu'; systemMenu.dataset.wwKeyboardUi = '';
  const systemMenuLabel = doc.createElement('summary'); systemMenuLabel.textContent = '兼容';
  const systemMenuAction = button('system', '恢复系统键盘', '恢复系统键盘');
  systemMenu.append(systemMenuLabel, systemMenuAction);
  const hide = button('hide', '⌄', '收起键盘'); hide.className = 'ww-keyboard-hide';
  toolbar.append(title, language, suggestions, system, systemMenu, hide);
  const privacy = doc.createElement('span'); privacy.className = 'ww-keyboard-privacy';
  const notice = doc.createElement('div'); notice.className = 'ww-keyboard-notice'; notice.setAttribute('role', 'status'); notice.setAttribute('aria-live', 'polite');
  const embeddedCandidates = doc.createElement('div'); embeddedCandidates.className = 'ww-keyboard-candidate-row'; embeddedCandidates.setAttribute('aria-label', '输入候选');
  const modes = doc.createElement('div'); modes.className = 'ww-keyboard-modes'; modes.setAttribute('aria-label', '键盘面板');
  const keys = doc.createElement('div'); keys.className = 'ww-keyboard-keys';
  panel.append(toolbar, privacy, notice, embeddedCandidates, modes, keys);
  const popup = doc.createElement('div'); popup.id = 'ww-keyboard-candidates'; popup.dataset.wwKeyboardUi = ''; popup.dataset.i18nIgnore = '';
  popup.setAttribute('translate', 'no'); popup.hidden = true; popup.setAttribute('aria-label', 'Input candidates');
  const toggle = button('toggle', '⌨', '打开 WebWindows 键盘'); toggle.id = 'ww-keyboard-toggle'; toggle.dataset.wwKeyboardUi = ''; toggle.dataset.i18nIgnore = ''; toggle.setAttribute('aria-pressed', 'false');
  (doc.querySelector('.taskbar-right') || doc.body).appendChild(toggle);
  const recover = button('recover', 'WebWindows 键盘', '打开 WebWindows 键盘'); recover.id = 'ww-keyboard-recover'; recover.dataset.wwKeyboardUi = ''; recover.dataset.i18nIgnore = ''; recover.setAttribute('translate', 'no'); recover.hidden = true;
  // The desktop is zoomed through body.style.zoom. Keep the viewport-fixed
  // keyboard outside body so its width and touch targets remain screen-sized.
  (doc.documentElement || doc.body).append(panel, popup, recover);
  let mode = 'letters', shifted = false, caps = false, symbolPage = 0, emojiGroup = 0;
  let lastLayout = '', lastState, lastInputType = null, visibilityFrame = 0, repeatDelay = 0, repeatTimer = 0, pendingPointer = null;
  function labels(state) { return strings[state.language] || strings['en-US']; }
  function nativeDeviceInfo() {
    try {
      // DeviceAPI already validates the bridge announcement, origin and runtime
      // contract. Do not infer Android from a bridge object or event payload.
      const info = global.WebWindows?.device?.runtime?.getInfo?.();
      return info?.native === true && info.trusted === true &&
        ((info.platform === 'android' && info.engine === 'android-webview') ||
         (info.platform === 'windows' && info.engine === 'webview2')) ? info : null;
    } catch (_) { return null; }
  }
  function detectDeviceProfile(runtime) {
    const nav = global.navigator;
    const userAgent = nav.userAgent || '';
    const platform = nav.platform || '';
    const clientPlatform = nav.userAgentData?.platform || '';
    const touchPoints = Number(nav.maxTouchPoints) || 0;
    let coarse = false;
    try { coarse = !!global.matchMedia?.('(any-pointer: coarse)').matches; } catch (_) {}
    const touch = touchPoints > 0 && coarse;
    // Classify the device once from screen CSS dimensions. The application
    // viewport can become narrow in split screen without becoming a phone.
    const screenWidth = Number(global.screen?.width) || 0;
    const screenHeight = Number(global.screen?.height) || 0;
    const screenShortSide = Math.max(0, Math.min(screenWidth, screenHeight));
    const desktopPlatform = /windows|cros/i.test(userAgent) || /^(?:win32|win64|windows|cros|chrome os)$/i.test(platform) || /^(?:windows|chrome os)$/i.test(clientPlatform);
    let kind = 'unknown', devicePlatform = 'unknown';
    if (runtime?.platform === 'windows') {
      kind = 'desktop'; devicePlatform = 'desktop';
    } else if (runtime?.platform === 'android') {
      devicePlatform = 'android';
      if (runtime.deviceClass === 'phone') kind = 'phone';
      else if (runtime.deviceClass === 'tablet' && touch) kind = 'tablet';
      else if (runtime.deviceClass === 'desktop' || runtime.deviceClass === 'laptop') kind = 'desktop';
      else if (touch && screenShortSide >= 600) kind = 'tablet';
    } else if (/^android$/i.test(clientPlatform) || (!clientPlatform && /android/i.test(userAgent)) || (!desktopPlatform && /android/i.test(userAgent))) {
      devicePlatform = 'android';
      // WebWindowsMobile is an app token, not the browser's Mobile flag.
      const mobile = /\bMobile\b/i.test(userAgent) || nav.userAgentData?.mobile === true;
      if (mobile || (screenShortSide > 0 && screenShortSide < 600)) kind = 'phone';
      else if (touch && screenShortSide >= 600) kind = 'tablet';
    } else if (desktopPlatform) {
      kind = 'desktop'; devicePlatform = 'desktop';
    } else if (/ipad/i.test(userAgent + ' ' + platform) || (/^macintel$/i.test(platform) && touchPoints > 1)) {
      devicePlatform = 'ipad';
      if (touch && screenShortSide >= 600) kind = 'tablet';
    } else if (/iphone|ipod/i.test(userAgent + ' ' + platform)) {
      kind = 'phone';
    } else if (/macintosh|x11|linux/i.test(userAgent) || /mac|linux/i.test(platform + ' ' + clientPlatform)) {
      kind = 'desktop'; devicePlatform = 'desktop';
    }
    return Object.freeze({ kind: kind, platform: devicePlatform, touch: touch, screenShortSide: screenShortSide, autoEnable: kind === 'tablet' });
  }
  const initialRuntime = nativeDeviceInfo();
  let runtimeClassified = !!initialRuntime;
  let deviceProfile = detectDeviceProfile(initialRuntime);
  function syncTabletAppearance() {
    doc.documentElement.classList.toggle('ww-keyboard-tablet-device', deviceProfile.kind === 'tablet');
  }
  syncTabletAppearance();
  keyboard.getDeviceProfile = function () { return deviceProfile; };
  let preference = null;
  try { preference = JSON.parse(global.localStorage.getItem(preferenceKey) || 'null'); } catch (_) {}
  let keyboardChoice = preference?.choice === 'web' || preference?.choice === 'system' ? preference.choice :
    preference?.enabled === false ? 'system' : preference?.enabled === true && preference.touch === true ? 'web' : null;
  let sessionOperationPending = false;
  function surfaceAvailable() {
    return !doc.documentElement.classList.contains('ww-boot-pending') &&
      !doc.body.hasAttribute('data-webwindows-session-state') && !doc.hidden && !sessionOperationPending;
  }
  let lastSurfaceAvailable = surfaceAvailable();
  function persist(state) {
    // Text keys and Hide may update language/state, but never overwrite the
    // explicit choice made with Open keyboard or System input.
    try { global.localStorage.setItem(preferenceKey, JSON.stringify({ choice: keyboardChoice, enabled: state.enabled, touch: state.touch, language: state.language })); } catch (_) {}
  }
  function execute(node) {
    if (node.disabled || !lastState) return;
    const action = node.dataset.action;
    if (action === 'toggle') {
      if (!panel.hidden) keyboard.hide(); else keyboard.show();
    } else if (action === 'recover') keyboard.show();
    else if (action === 'hide') keyboard.hide();
    else if (action === 'system') { keyboard.disable({ activateSystem: true }); systemMenu.open = false; }
    else if (action === 'language') {
      const languages = ['zh-CN', 'en-US', 'ja-JP'];
      keyboard.setLanguage(languages[(languages.indexOf(lastState.language) + 1) % languages.length]);
    } else if (action === 'page') keyboard.press({ action: 'page', direction: Number(node.dataset.direction) });
    else if (action === 'symbols') { mode = mode === 'numbers' ? 'letters' : 'numbers'; renderLayout(lastState, true); }
    else if (action === 'layout') { mode = node.dataset.layout; renderLayout(lastState, true); }
    else if (action === 'shift') { shifted = !shifted; renderLayout(lastState, true); }
    else if (action === 'caps') { caps = !caps; shifted = false; renderLayout(lastState, true); }
    else if (action === 'symbol-page') { symbolPage = (symbolPage + 1) % symbolPages.length; renderLayout(lastState, true); }
    else if (action === 'emoji-group') { emojiGroup = Number(node.dataset.group); renderLayout(lastState, true); }
    else if (action === 'insert') keyboard.insertText(node.dataset.text || '');
    else if (action === 'command') keyboard.command(node.dataset.command);
    else if (action === 'suggestions') keyboard.requestSuggestions?.();
    else if (action === 'prediction') keyboard.selectPrediction?.(Number(node.dataset.index));
    else if (action === 'candidate') keyboard.press({ action: 'candidate', index: Number(node.dataset.index) });
    else if (node.dataset.key) {
      if (/^[A-Z]$/.test(node.dataset.key)) keyboard.insertText(node.dataset.key);
      else keyboard.press(node.dataset.key);
      if (shifted && /^[A-Za-z]$/.test(node.dataset.key)) { shifted = false; renderLayout(lastState, true); }
    }
    persist(keyboard.getState());
  }
  function stopRepeat() { global.clearTimeout(repeatDelay); global.clearInterval(repeatTimer); repeatDelay = 0; repeatTimer = 0; }
  function cancelPointer() { stopRepeat(); pendingPointer = null; }
  function waitsForClick(node) { return !['key', 'insert', 'command'].includes(node.dataset.action); }
  for (const surface of [panel, popup, toggle, recover]) {
    surface.addEventListener('pointerdown', event => {
      const node = event.target.closest('button');
      if (!node || node.disabled || event.button > 0) return;
      event.preventDefault(); // Keep editor selection/focus while touching keys.
      cancelPointer();
      const candidateRow = node.closest('.ww-keyboard-candidate-row');
      if (candidateRow) {
        // Candidate strips scroll instead of committing a touched candidate.
        pendingPointer = { id: event.pointerId, node: node, row: candidateRow, x: event.clientX, y: event.clientY, scroll: candidateRow.scrollLeft, moved: false, released: false };
        try { node.setPointerCapture(event.pointerId); } catch (_) {}
        return;
      }
      // Layout and candidate changes must keep the touched node alive through
      // click; Android otherwise focuses content behind the changed keyboard.
      if (waitsForClick(node)) return;
      pendingPointer = { id: event.pointerId, node: node, handled: true, released: false };
      execute(node);
      if (/^(Backspace|Delete|ArrowLeft|ArrowRight|ArrowUp|ArrowDown)$/.test(node.dataset.key || '')) {
        repeatDelay = global.setTimeout(() => { repeatTimer = global.setInterval(() => execute(node), 65); }, 420);
      }
    });
    surface.addEventListener('click', event => {
      const node = event.target.closest('button'); if (!node) return;
      event.preventDefault();
      const pending = pendingPointer; pendingPointer = null;
      const sameGesture = pending && (pending.node === node ||
        (event.pointerType && event.pointerId === pending.id));
      // Android also sends trusted touch clicks with detail=0. Consume the
      // gesture already handled on pointerdown, and every dragged-strip click.
      if (sameGesture && (pending.handled || pending.moved)) return;
      // Text keys run on pointerdown; UI changes wait for the completed click.
      // A standalone detail=0 click still supports keyboard/AT activation.
      if (event.detail === 0 || waitsForClick(node)) execute(node);
    });
  }
  panel.addEventListener('click', event => { if (!systemMenu.contains(event.target)) systemMenu.open = false; });
  global.addEventListener('pointermove', event => {
    if (!pendingPointer || !pendingPointer.row || pendingPointer.released || pendingPointer.id !== event.pointerId) return;
    const delta = event.clientX - pendingPointer.x;
    if (Math.abs(delta) > 8 || Math.abs(event.clientY - pendingPointer.y) > 8) pendingPointer.moved = true;
    if (pendingPointer.moved) pendingPointer.row.scrollLeft = pendingPointer.scroll - delta;
  }, true);
  global.addEventListener('pointerup', event => {
    if (pendingPointer?.id === event.pointerId) {
      pendingPointer.released = true;
    }
    stopRepeat();
  }, true);
  global.addEventListener('pointercancel', cancelPointer, true);
  global.addEventListener('blur', cancelPointer);
  function keyButton(key, label, className, accessible) {
    const node = button('key', label ?? key, accessible); node.dataset.key = key;
    if (className) node.className = className; return node;
  }
  function insertButton(text, label, className) {
    const node = button('insert', label ?? text); node.dataset.text = text; node.dataset.key = text;
    if (className) node.className = className; return node;
  }
  function row(className) {
    const node = doc.createElement('div'); node.className = 'ww-keyboard-row' + (className ? ' ' + className : '');
    keys.appendChild(node); return node;
  }
  function commandButton(name, label) { const node = button('command', label); node.dataset.command = name; return node; }
  function renderLayout(state, force) {
    if (!state) return;
    const signature = [state.language, mode, shifted, caps, symbolPage, emojiGroup].join(':');
    if (!force && signature === lastLayout) return;
    lastLayout = signature; panel.dataset.layout = mode;
    const text = labels(state); modes.replaceChildren(); keys.replaceChildren();
    [['letters', 'ABC', text.letters], ['numbers', '123', text.numbers], ['symbols', '#+=', text.symbols], ['emoji', '☺', text.emoji], ['functions', '⌘', text.functions]].forEach(([name, label, accessible]) => {
      const tab = button('layout', label, accessible); tab.dataset.layout = name;
      tab.classList.toggle('active', name === mode); tab.setAttribute('aria-pressed', String(name === mode)); modes.appendChild(tab);
    });
    const numberRow = row('ww-keyboard-number-row');
    for (const digit of '1234567890') numberRow.appendChild(insertButton(digit));
    if (mode === 'letters') {
      ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].forEach((letters, index) => {
        const lettersRow = row(index === 1 ? 'ww-keyboard-home-row' : '');
        if (index === 2) {
          const shift = button('shift', caps ? '⇪' : '⇧', text.shift); shift.className = 'ww-keyboard-special';
          shift.classList.toggle('active', shifted || caps); shift.setAttribute('aria-pressed', String(shifted || caps)); lettersRow.appendChild(shift);
        }
        for (const letter of letters) lettersRow.appendChild(keyButton(shifted !== caps ? letter.toUpperCase() : letter));
        if (index === 2) lettersRow.appendChild(keyButton('Backspace', '⌫', 'ww-keyboard-special', text.backspace));
      });
    } else if (mode === 'numbers') {
      const numberPad = doc.createElement('div'); numberPad.className = 'ww-keyboard-numpad';
      for (const value of ['7', '8', '9', '+', '-', '4', '5', '6', '*', '/', '1', '2', '3', '!', '?', '.', '0', ',', ':', '⌫']) {
        numberPad.appendChild(value === '⌫' ? keyButton('Backspace', '⌫', 'ww-keyboard-special', text.backspace) : insertButton(value));
      }
      keys.appendChild(numberPad);
    } else if (mode === 'symbols') {
      for (const values of symbolPages[symbolPage]) { const symbolsRow = row(); for (const value of values) symbolsRow.appendChild(insertButton(value)); }
      const symbolTools = row('ww-keyboard-symbol-tools');
      symbolTools.append(button('symbol-page', String(symbolPage + 1) + '/' + symbolPages.length + ' ↔', text.symbols), insertButton('@'), insertButton('#'), insertButton('&'), insertButton('%'), keyButton('Backspace', '⌫', 'ww-keyboard-special', text.backspace));
    } else if (mode === 'emoji') {
      const categories = doc.createElement('div'); categories.className = 'ww-keyboard-emoji-categories';
      text.emojiGroups.forEach((name, index) => {
        const category = button('emoji-group', name); category.dataset.group = String(index); category.setAttribute('aria-pressed', String(index === emojiGroup));
        category.classList.toggle('active', index === emojiGroup); categories.appendChild(category);
      });
      const grid = doc.createElement('div'); grid.className = 'ww-keyboard-emoji-grid';
      for (const emoji of emojiGroups[emojiGroup]) grid.appendChild(insertButton(emoji));
      keys.append(categories, grid);
    } else if (mode === 'functions') {
      const functions = doc.createElement('div'); functions.className = 'ww-keyboard-function-grid';
      functions.append(keyButton('Home', text.home), keyButton('ArrowUp', '↑'), keyButton('End', text.end), commandButton('selectAll', text.selectAll),
        keyButton('ArrowLeft', '←'), keyButton('ArrowDown', '↓'), keyButton('ArrowRight', '→'), keyButton('Delete', text.delete),
        keyButton('Tab', 'Tab', '', text.tab), keyButton('Escape', 'Esc', '', text.escape));
      const capsButton = button('caps', 'Caps', text.caps); capsButton.classList.toggle('active', caps); capsButton.setAttribute('aria-pressed', String(caps));
      functions.append(capsButton, keyButton('Backspace', '⌫', 'ww-keyboard-special', text.backspace));
      const shortcuts = doc.createElement('div'); shortcuts.className = 'ww-keyboard-shortcuts';
      for (const name of ['date', 'time', 'week', 'datetime']) shortcuts.appendChild(commandButton(name, text[name]));
      const hint = doc.createElement('div'); hint.className = 'ww-keyboard-function-hint'; hint.textContent = text.shortcuts;
      keys.append(functions, shortcuts, hint);
    }
    const bottom = row('ww-keyboard-bottom-row');
    const modeKey = button('symbols', mode === 'letters' ? '123' : 'ABC', mode === 'letters' ? text.numbers : text.letters); modeKey.className = 'ww-keyboard-special';
    if (mode !== 'letters' && mode !== 'numbers') { modeKey.dataset.action = 'layout'; modeKey.dataset.layout = 'letters'; }
    const spaceLabel = state.language === 'zh-CN' ? '中文 · 空格' : state.language === 'ja-JP' ? '日本語 · 空白' : 'English · Space';
    bottom.append(modeKey, insertButton(state.language === 'zh-CN' ? '，' : ',', ',', 'ww-keyboard-punctuation'),
      keyButton('Space', spaceLabel, 'ww-keyboard-space', text.space), insertButton(state.language === 'zh-CN' ? '。' : '.', '.', 'ww-keyboard-punctuation'),
      keyButton('Enter', '↵', 'ww-keyboard-enter', text.enter));
    if (mode === 'emoji') bottom.insertBefore(keyButton('Backspace', '⌫', 'ww-keyboard-special', text.backspace), bottom.lastChild);
  }
  function renderCandidates(container, state) {
    container.replaceChildren(); if (state.sensitive) return;
    if (!state.composing) {
      const predictions = state.predictions || [];
      if (!predictions.length) return;
      const heading = doc.createElement('span'); heading.className = 'ww-keyboard-composition';
      heading.textContent = state.language === 'zh-CN' ? '联想' : state.language === 'ja-JP' ? '予測' : 'Next'; container.appendChild(heading);
      predictions.forEach((word, index) => {
        const item = button('prediction', typeof word === 'string' ? word : word.text);
        item.dataset.index = String(index); item.className = 'ww-keyboard-candidate ww-keyboard-prediction'; container.appendChild(item);
      });
      return;
    }
    const composition = doc.createElement('span'); composition.className = 'ww-keyboard-composition';
    const cursor = Number.isInteger(state.compositionCursor) ? state.compositionCursor : state.compositionText.length;
    const spelling = cursor < state.compositionText.length ? state.compositionText : state.compositionDisplayText || state.compositionText;
    const position = cursor < state.compositionText.length ? cursor : spelling.length;
    const caret = doc.createElement('span'); caret.className = 'ww-keyboard-composition-caret'; caret.setAttribute('aria-hidden', 'true');
    composition.append(doc.createTextNode(spelling.slice(0, position)), caret, doc.createTextNode(spelling.slice(position))); composition.title = state.compositionText;
    container.appendChild(composition);
    const offset = (state.candidatePage || 0) * (state.pageSize || 9);
    state.candidates.slice(offset, offset + (state.pageSize || 9)).forEach((word, index) => {
      const item = button('candidate', String(index + 1) + ' ' + (typeof word === 'string' ? word : word.text));
      item.dataset.index = String(index + offset); item.className = 'ww-keyboard-candidate';
      item.classList.toggle('selected', index + offset === state.selectedCandidateIndex);
      item.setAttribute('aria-pressed', String(index + offset === state.selectedCandidateIndex)); container.appendChild(item);
    });
    if (state.candidates.length > (state.pageSize || 9)) {
      const pageCount = Math.ceil(state.candidates.length / (state.pageSize || 9));
      for (const direction of [-1, 1]) {
        const page = button('page', direction < 0 ? '‹' : '›', direction < 0 ? labels(state).previous : labels(state).next);
        page.dataset.direction = String(direction); page.className = 'ww-keyboard-candidate';
        page.disabled = direction < 0 ? offset === 0 : state.candidatePage >= pageCount - 1;
        page.title += ' (' + String((state.candidatePage || 0) + 1) + '/' + pageCount + ')'; container.appendChild(page);
      }
    }
  }
  function render(state) {
    if (state.inputType !== lastInputType) {
      lastInputType = state.inputType;
      if (/^(number|tel)$/.test(state.inputType || '')) mode = 'numbers';
    }
    lastState = state; const text = labels(state);
    const available = surfaceAvailable();
    panel.hidden = !(available && state.enabled && state.visible && state.touch);
    toggle.hidden = !available;
    const showing = !panel.hidden;
    toggle.setAttribute('aria-label', showing ? text.close : text.open); toggle.title = showing ? text.close : text.open; toggle.setAttribute('aria-pressed', String(showing));
    toggle.classList.toggle('active', showing); panel.setAttribute('aria-label', text.title);
    // Some Android IMEs leave an invisible touch strip over the taskbar even
    // when their reported bounds are empty. Keep recovery at the top edge so
    // a full system keyboard cannot cover this switch back to WebWindows.
    recover.hidden = !(available && deviceProfile.kind === 'tablet' && deviceProfile.platform === 'android' &&
      panel.hidden && (!state.enabled || state.nativeComposing) && (state.targetType || state.nativeComposing));
    recover.textContent = text.recover; recover.setAttribute('aria-label', text.open); recover.title = text.open;
    const tabletProfile = deviceProfile.kind === 'tablet';
    system.hidden = tabletProfile; system.setAttribute('aria-label', text.system); system.title = text.system;
    systemMenu.hidden = !tabletProfile; systemMenuLabel.textContent = text.compatibility;
    systemMenuLabel.setAttribute('aria-label', text.compatibility); systemMenuLabel.title = text.compatibility;
    systemMenuAction.textContent = text.restoreSystem; systemMenuAction.setAttribute('aria-label', text.restoreSystem); systemMenuAction.title = text.restoreSystem;
    language.textContent = state.language === 'zh-CN' ? '中文' : state.language === 'ja-JP' ? '日本語' : 'EN'; language.setAttribute('aria-label', text.language);
    system.textContent = text.system; hide.setAttribute('aria-label', text.hide);
    const suggesting = ['loading', 'pending'].includes(state.suggestionStatus);
    suggestions.textContent = suggesting ? text.suggesting : text.suggestions; suggestions.setAttribute('aria-label', text.suggestions);
    suggestions.disabled = suggesting || state.sensitive || /^(number|tel|email|url)$/.test(state.inputType || '') || state.language !== 'zh-CN' || !state.compositionText || !state.targetType || state.nativeComposing || typeof keyboard.requestSuggestions !== 'function';
    suggestions.setAttribute('aria-busy', String(suggesting));
    privacy.textContent = text.privacy; privacy.hidden = state.language !== 'zh-CN' || !!state.sensitive;
    suggestions.title = text.privacy;
    notice.textContent = state.nativeComposing ? text.native : state.numericPending && !state.sensitive ? text.numericPending + state.numericPending : state.suggestionError ? text.suggestionFailed : state.targetType ? '' : text.hint;
    notice.hidden = !notice.textContent;
    renderLayout(state); renderCandidates(embeddedCandidates, state);
    const hasChoices = state.composing || !!state.predictions?.length;
    embeddedCandidates.hidden = !hasChoices || !!state.sensitive;
    popup.hidden = !(available && state.enabled && hasChoices && !state.sensitive && panel.hidden);
    if (!popup.hidden) { renderCandidates(popup, state); positionPopup(); }
    doc.documentElement.style.setProperty('--ww-keyboard-height', panel.hidden ? '0px' : panel.getBoundingClientRect().height + 'px');
    if (!panel.hidden && !visibilityFrame) visibilityFrame = global.requestAnimationFrame(() => {
      visibilityFrame = 0; if (!panel.hidden) keyboard.ensureTargetVisible?.(global.innerHeight - panel.getBoundingClientRect().top);
    });
    if (panel.hidden) cancelPointer();
  }
  function positionPopup() {
    const rect = keyboard.getCaretRect(); if (!rect) { popup.hidden = true; return; }
    popup.style.left = Math.max(6, Math.min(rect.left, global.innerWidth - popup.offsetWidth - 6)) + 'px';
    popup.style.top = (rect.bottom + popup.offsetHeight + 8 > global.innerHeight ? Math.max(6, rect.top - popup.offsetHeight - 6) : rect.bottom + 6) + 'px';
  }
  keyboard.show = function () {
    if (!surfaceAvailable()) return keyboard.getState();
    keyboardChoice = 'web'; keyboard.enable({ touch: true, handoffNative: true }); keyboard.setVisible(true); persist(keyboard.getState());
  };
  keyboard.hide = function () { keyboard.setVisible(false); };
  const disableCore = keyboard.disable;
  keyboard.disable = function () {
    keyboardChoice = 'system';
    const result = disableCore.apply(keyboard, arguments); persist(keyboard.getState()); return result;
  };
  keyboard.subscribe(render);
  if (preference && ['en-US', 'zh-CN', 'ja-JP'].includes(preference.language)) keyboard.setLanguage(preference.language);
  // Only tablets start or restore the web keyboard automatically. Explicit
  // System input wins over the tablet default; phones and touch PCs opt in.
  function enableTabletDefault() {
    if (surfaceAvailable() && deviceProfile.autoEnable && keyboardChoice !== 'system' && !keyboard.getState().enabled) {
      keyboardChoice = 'web'; keyboard.enable({ touch: true });
      // Restored application autofocus is not a request to open the keyboard.
      // The first text-field touch or explicit launcher action will open it.
      keyboard.setVisible(false); persist(keyboard.getState());
    }
  }
  function syncLifecycle() {
    const available = surfaceAvailable();
    const changed = available !== lastSurfaceAvailable;
    lastSurfaceAvailable = available;
    // Suspend preedit and editor scrolling with the shell. Resuming never
    // reopens a previously focused editor until the user requests input.
    if (changed) keyboard.setVisible(false);
    if (available) enableTabletDefault();
    render(keyboard.getState());
  }
  global.addEventListener('webwindows:session-ready', syncLifecycle);
  global.addEventListener('webwindows:device-operation', event => {
    const operation = event.detail || {};
    if (!['lock', 'sleep', 'shutdown', 'restart', 'reloadSession'].includes(operation.action)) return;
    if (operation.status === 'resumed') {
      sessionOperationPending = false;
    } else if (['accepted', 'completed'].includes(operation.status)) {
      sessionOperationPending = operation.level === 'session' && ['restart', 'reloadSession'].includes(operation.action);
      keyboard.setVisible(false);
    } else return;
    syncLifecycle();
  });
  // Watch only the two shell lifecycle attributes, never application content.
  const lifecycleObserver = new global.MutationObserver(syncLifecycle);
  lifecycleObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ['class'] });
  lifecycleObserver.observe(doc.body, { attributes: true, attributeFilter: ['data-webwindows-session-state'] });
  doc.addEventListener('visibilitychange', syncLifecycle);
  enableTabletDefault();
  // The native bridge is validated asynchronously and may arrive after a
  // desktop-looking startup UA. Refine once from DeviceAPI, never on resize.
  global.addEventListener('webwindows:device-ready', () => {
    if (runtimeClassified) return;
    const runtime = nativeDeviceInfo();
    if (!runtime) return;
    runtimeClassified = true;
    deviceProfile = detectDeviceProfile(runtime);
    syncTabletAppearance();
    enableTabletDefault();
    render(keyboard.getState());
  });
  render(keyboard.getState());
  global.addEventListener('resize', () => render(keyboard.getState()));
  global.visualViewport?.addEventListener('resize', () => render(keyboard.getState()));
  doc.addEventListener('scroll', () => { if (!popup.hidden) positionPopup(); }, true);
})(window);
