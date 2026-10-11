(function (global) {
  'use strict';
  var namespace = global.WebWindows = global.WebWindows || {};
  if (namespace.keyboard && namespace.keyboard.version === '1.1.3') return;
  // A same-origin child which also includes this script shares its host core.
  try {
    if (global.parent !== global && global.parent.WebWindows && global.parent.WebWindows.keyboard) {
      namespace.keyboard = global.parent.WebWindows.keyboard;
      namespace.keyboard.registerDocument(global.document);
      return;
    }
  } catch (_) { /* A cross-origin host cannot share its input targets. */ }

  var registry = global.WebWindowsKeyboardEngines;
  if (!registry) throw new Error('Load keyboard-engines.js before keyboard-core.js.');
  var documents = new Map();
  var frameListeners = new Map();
  var inputModes = new Map();
  var scrollSpacers = new Map();
  var nativeTargets = new WeakSet();
  var nativeHandoff = null;
  var uiInteraction = null;
  var listeners = new Set();
  var activeTarget = null;
  var bookmark = null;
  var committing = false;
  var hiddenForTarget = false;
  var notifyQueued = false;
  var coreScriptUrl = global.document.currentScript && global.document.currentScript.src;
  var assistantReady = null;
  var suggestionGeneration = 0;
  var suggestionController = null;
  var predictionTarget = null, predictionAnchor = null;
  var numericTarget = null, numericBaseValue = '';
  var segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  var state = {
    enabled: false, language: 'zh-CN', engine: 'pinyin', touch: false, visible: false,
    composing: false, compositionText: '', compositionDisplayText: '', compositionCursor: 0,
    candidates: [], selectedCandidateIndex: 0, candidatePage: 0, pageSize: 9,
    nativeComposing: false, targetType: null, inputType: null, sensitive: false,
    suggestionStatus: 'idle', suggestionError: '', candidateSource: 'offline', predictions: [], numericPending: ''
  };
  function snapshot() {
    var copy = Object.assign({}, state);
    copy.candidates = Object.freeze(state.candidates.slice());
    copy.predictions = Object.freeze(state.predictions.slice());
    // Attribute changes are observable asynchronously. Redact immediately even
    // when an application switches an already-focused input to password.
    if (isSensitive(activeTarget)) {
      copy.sensitive = true; copy.composing = false; copy.compositionText = '';
      copy.compositionDisplayText = ''; copy.compositionCursor = 0; copy.candidates = Object.freeze([]);
      copy.suggestionStatus = 'idle'; copy.suggestionError = '';
      copy.predictions = Object.freeze([]);
      copy.numericPending = '';
    }
    return Object.freeze(copy);
  }
  function notify() {
    var value = snapshot();
    listeners.forEach(function (listener) { try { listener(value); } catch (_) {} });
    global.dispatchEvent(new global.CustomEvent('webwindows:keyboard-state', { detail: value }));
  }
  function scheduleNotify() {
    if (notifyQueued) return;
    notifyQueued = true;
    Promise.resolve().then(function () { notifyQueued = false; notify(); });
  }
  function isUI(node) { return !!(node && node.closest && node.closest('[data-ww-keyboard-ui]')); }
  function editable(node) {
    if (!node || node.nodeType !== 1 || isUI(node)) return null;
    // Editors which own a separate document model need a dedicated adapter.
    // Yield their events to the system keyboard until such an adapter exists.
    if (node.closest('.monaco-editor,.cm-editor,.CodeMirror,.ProseMirror,[data-ww-keyboard-native]')) return null;
    if (node.tagName === 'INPUT') {
      if (node.disabled || node.readOnly || !/^(text|search|email|url|tel|password|number)$/.test(node.type)) return null;
      return node;
    }
    if (node.tagName === 'TEXTAREA') return node.disabled || node.readOnly ? null : node;
    if (!node.isContentEditable) return null;
    var result = node;
    while (result.parentElement && result.parentElement.isContentEditable) result = result.parentElement;
    return result;
  }
  function isSensitive(target) {
    return !!target && (target.type === 'password' || /(?:^|\s)(?:current-password|new-password|one-time-code)(?:\s|$)/.test(target.autocomplete || '') || target.hasAttribute('data-sensitive'));
  }
  function directOnly(target) {
    return isSensitive(target) || (target && target.tagName === 'INPUT' && /^(number|tel|email|url)$/.test(target.type));
  }
  function inputKind(target) { return target ? target.tagName === 'INPUT' ? 'input' : target.tagName === 'TEXTAREA' ? 'textarea' : 'contenteditable' : null; }
  function restoreInputMode(target) {
    var original = inputModes.get(target);
    if (!original) return;
    if (original.present) target.setAttribute('inputmode', original.value);
    else target.removeAttribute('inputmode');
    if (original.policyPresent) target.setAttribute('virtualkeyboardpolicy', original.policy);
    else target.removeAttribute('virtualkeyboardpolicy');
    inputModes.delete(target);
  }
  function manualKeyboardSupported(target) {
    var view = target && target.ownerDocument.defaultView;
    return !!(view && view.navigator.virtualKeyboard && typeof view.navigator.virtualKeyboard.hide === 'function' && 'virtualKeyboardPolicy' in target);
  }
  function suppressInputMode(target) {
    if (!state.enabled || !state.touch || !target || !target.isConnected) return;
    // The shell translator observes newly inserted text nodes. Older app
    // pages lack editor opt-outs; rewriting even an unchanged node resets the
    // caret in Android WebView. User text must stay protected after blur or
    // switching back to system input, so these content markers are retained.
    if (target.isContentEditable) {
      target.setAttribute('data-i18n-ignore', '');
      target.setAttribute('translate', 'no');
    }
    if (!inputModes.has(target)) inputModes.set(target, {
      present: target.hasAttribute('inputmode'), value: target.getAttribute('inputmode'),
      policyPresent: target.hasAttribute('virtualkeyboardpolicy'), policy: target.getAttribute('virtualkeyboardpolicy')
    });
    if (manualKeyboardSupported(target)) {
      // Chromium ignores hide() unless the focused editable uses manual policy.
      // inputmode=none also disables the API request, so preserve its normal
      // mode (or use text) while manual policy owns keyboard visibility.
      if (target.getAttribute('virtualkeyboardpolicy') !== 'manual') target.setAttribute('virtualkeyboardpolicy', 'manual');
      if (target.inputMode === 'none') target.setAttribute('inputmode', 'text');
    } else if (target.getAttribute('inputmode') !== 'none') target.setAttribute('inputmode', 'none');
  }
  function prepareInputs(node) {
    if (!state.enabled || !state.touch || !node) return;
    var target = editable(node);
    if (target) suppressInputMode(target);
    if (node.querySelectorAll) node.querySelectorAll('input,textarea,[contenteditable]').forEach(function (element) {
      var input = editable(element); if (input) suppressInputMode(input);
    });
  }
  function requestVirtualKeyboardHide(target) {
    try {
      var view = target && target.ownerDocument && target.ownerDocument.defaultView;
      var virtualKeyboard = view && view.navigator && view.navigator.virtualKeyboard;
      if ((!virtualKeyboard || typeof virtualKeyboard.hide !== 'function') && global.navigator) {
        virtualKeyboard = global.navigator.virtualKeyboard;
      }
      if (virtualKeyboard && typeof virtualKeyboard.hide === 'function') virtualKeyboard.hide();
    } catch (_) {}
  }
  function lifecycle(name, text) {
    if (!activeTarget || state.sensitive) return;
    activeTarget.dispatchEvent(new activeTarget.ownerDocument.defaultView.CustomEvent('webwindows:composition' + name, {
      bubbles: true, detail: { text: text || '', language: state.language }
    }));
  }
  function invalidateSuggestions() {
    suggestionGeneration++;
    if (suggestionController) suggestionController.abort();
    suggestionController = null;
    state.suggestionStatus = 'idle'; state.suggestionError = ''; state.candidateSource = 'offline';
  }
  function clearPredictions() { state.predictions = []; predictionTarget = null; predictionAnchor = null; }
  function clearNumericPending() { state.numericPending = ''; numericTarget = null; numericBaseValue = ''; }
  function sameSelection(first, second) {
    if (!first || !second) return false;
    if (first.range && second.range) return first.range.startContainer === second.range.startContainer && first.range.endContainer === second.range.endContainer && first.range.startOffset === second.range.startOffset && first.range.endOffset === second.range.endOffset;
    return !first.range && !second.range && first.start === second.start && first.end === second.end;
  }
  function updatePredictions(text) {
    clearPredictions();
    if (state.language !== 'zh-CN' || !activeTarget || directOnly(activeTarget) || typeof registry.predict !== 'function') return;
    state.predictions = registry.predict(text).filter(function (word) { return typeof word === 'string' && word.length <= 64; }).slice(0, 9);
    if (state.predictions.length) { predictionTarget = activeTarget; predictionAnchor = currentSelection(activeTarget); }
  }
  function clearComposition(reason, finalText) {
    invalidateSuggestions();
    clearPredictions();
    clearNumericPending();
    var wasComposing = state.composing;
    state.composing = false;
    state.compositionText = '';
    state.compositionDisplayText = '';
    state.compositionCursor = 0;
    state.candidates = [];
    state.selectedCandidateIndex = 0;
    state.candidatePage = 0;
    bookmark = null;
    if (wasComposing) lifecycle(reason || 'cancel', finalText || '');
  }
  function setTarget(target) {
    if (target && (!target.isConnected || !editable(target))) target = null;
    if (target && nativeHandoff && nativeHandoff.target !== target) nativeHandoff = null;
    if (activeTarget === target) {
      var nextType = target && target.tagName === 'INPUT' ? target.type : inputKind(target);
      var nextSensitive = isSensitive(target);
      if (nextType !== state.inputType || nextSensitive !== state.sensitive) {
        clearComposition('cancel');
        state.inputType = nextType; state.sensitive = nextSensitive; notify();
      }
      return;
    }
    clearComposition('cancel');
    clearSpacers();
    activeTarget = target;
    state.nativeComposing = !!(target && nativeTargets.has(target));
    state.targetType = inputKind(target);
    state.inputType = target && target.tagName === 'INPUT' ? target.type : state.targetType;
    state.sensitive = isSensitive(target);
    hiddenForTarget = false;
    state.visible = !!(state.enabled && state.touch && target && !state.nativeComposing);
    suppressInputMode(target);
    notify();
  }
  function currentSelection(target) {
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      return { start: typeof target.selectionStart === 'number' ? target.selectionStart : target.value.length,
        end: typeof target.selectionEnd === 'number' ? target.selectionEnd : target.value.length };
    }
    var selection = target.ownerDocument.getSelection();
    if (selection && selection.rangeCount && target.contains(selection.getRangeAt(0).commonAncestorContainer)) return { range: selection.getRangeAt(0).cloneRange() };
    var range = target.ownerDocument.createRange();
    range.selectNodeContents(target); range.collapse(false);
    return { range: range };
  }
  function restoreSelection(target, saved) {
    if (!saved) return;
    try {
      if (saved.range && target.contains(saved.range.commonAncestorContainer)) {
        var selection = target.ownerDocument.getSelection(); selection.removeAllRanges(); selection.addRange(saved.range.cloneRange());
      } else if (!saved.range && typeof target.setSelectionRange === 'function') target.setSelectionRange(saved.start, saved.end);
    } catch (_) { /* Number controls have no selection API. */ }
  }
  function focusTarget(saved) {
    if (!activeTarget || !activeTarget.isConnected || !editable(activeTarget)) { setTarget(null); return false; }
    try { activeTarget.focus({ preventScroll: true }); } catch (_) { activeTarget.focus(); }
    restoreSelection(activeTarget, saved);
    return true;
  }
  function eventFor(target, type, data, inputType, cancelable) {
    var view = target.ownerDocument.defaultView;
    try { return new view.InputEvent(type, { bubbles: true, composed: true, cancelable: cancelable, data: data, inputType: inputType, isComposing: false }); }
    catch (_) {
      var event = new view.Event(type, { bubbles: true, cancelable: cancelable });
      Object.defineProperties(event, { data: { value: data }, inputType: { value: inputType }, isComposing: { value: false } });
      return event;
    }
  }
  function emitInput(target, text, inputType) { target.dispatchEvent(eventFor(target, 'input', text, inputType, false)); }
  function beforeInput(target, text, inputType) { return target.dispatchEvent(eventFor(target, 'beforeinput', text, inputType, true)); }
  function valueSetter(target, value) {
    var view = target.ownerDocument.defaultView;
    var prototype = target.tagName === 'TEXTAREA' ? view.HTMLTextAreaElement.prototype : view.HTMLInputElement.prototype;
    var descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
    if (descriptor && descriptor.set) descriptor.set.call(target, value);
    else target.value = value;
  }
  function validNumeric(target, text) {
    return target.type !== 'number' || /^[-+\d.eE]*$/.test(text);
  }
  function protectedSelection(target, range) {
    if (!range || range.collapsed) return false;
    return Array.from(target.querySelectorAll('[contenteditable="false"]')).some(function (node) {
      try { return range.intersectsNode(node); } catch (_) { return true; }
    });
  }
  function replaceText(target, text, inputType, saved) {
    if (!target || !target.isConnected || !editable(target) || !validNumeric(target, text)) return false;
    if (!focusTarget(saved)) return false;
    if (target.isContentEditable && protectedSelection(target, currentSelection(target).range)) return false;
    if (!beforeInput(target, text, inputType)) return false;
    // beforeinput handlers may destroy or blur the editor.
    if (!target.isConnected || activeTarget !== target || editable(target) !== target || editable(deepActive(global.document)) !== target) return false;
    committing = true;
    try {
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        var selection = currentSelection(target);
        var original = target.value;
        var available = target.maxLength >= 0 ? Math.max(0, target.maxLength - original.length + selection.end - selection.start) : text.length;
        var insertion = text.slice(0, available);
        if (insertion.length < text.length) return false;
        var nextValue = original.slice(0, selection.start) + insertion + original.slice(selection.end);
        valueSetter(target, nextValue);
        if (target.type === 'number' && target.value !== nextValue) { valueSetter(target, original); return false; }
        try { target.setSelectionRange(selection.start + insertion.length, selection.start + insertion.length); } catch (_) {}
        emitInput(target, insertion, inputType);
      } else {
        var doc = target.ownerDocument;
        var savedRange = currentSelection(target).range;
        restoreSelection(target, { range: savedRange });
        // execCommand retains the browser's undo stack and editing semantics,
        // including rich text selection. It is optional and has a Range fallback.
        var inputFired = false;
        var trackInput = function () { inputFired = true; };
        target.addEventListener('input', trackInput);
        var inserted = false;
        try {
          if (doc.execCommand) inserted = !!doc.execCommand(text === '\n' ? 'insertLineBreak' : 'insertText', false, text === '\n' ? null : text);
        } catch (_) {}
        target.removeEventListener('input', trackInput);
        if (!inserted && !inputFired) {
          if (protectedSelection(target, savedRange)) return false;
          savedRange.deleteContents();
          var node = text === '\n' ? doc.createElement('br') : doc.createTextNode(text);
          savedRange.insertNode(node); savedRange.setStartAfter(node); savedRange.collapse(true);
          restoreSelection(target, { range: savedRange });
        }
        if (!inputFired) emitInput(target, text, inputType);
      }
      return true;
    } finally { committing = false; }
  }
  function previousBoundary(text, offset) {
    if (!offset) return 0;
    if (segmenter) {
      var previous = 0;
      for (var item of segmenter.segment(text)) { if (item.index >= offset) break; previous = item.index; }
      return previous;
    }
    var point = text.codePointAt(offset - 1);
    return offset - (point >= 0xdc00 && point <= 0xdfff && offset > 1 ? 2 : 1);
  }
  function nextBoundary(text, offset) {
    if (segmenter) {
      for (var item of segmenter.segment(text)) { if (item.index > offset) return item.index; }
      return text.length;
    }
    return Math.min(text.length, offset + (text.codePointAt(offset) > 0xffff ? 2 : 1));
  }
  function textOffset(target, container, offset) {
    var range = target.ownerDocument.createRange(); range.selectNodeContents(target); range.setEnd(container, offset);
    return range.toString().length;
  }
  function pointAt(target, offset) {
    var walker = target.ownerDocument.createTreeWalker(target, 4);
    var node = walker.nextNode(); var last = null;
    while (node) {
      if (offset <= node.data.length) return { node: node, offset: offset };
      offset -= node.data.length; last = node; node = walker.nextNode();
    }
    return last ? { node: last, offset: last.data.length } : { node: target, offset: 0 };
  }
  function deleteText(forward) {
    if (!focusTarget()) return false;
    var target = activeTarget;
    var selection = currentSelection(target);
    var inputType = forward ? 'deleteContentForward' : 'deleteContentBackward';
    if (selection.range && protectedSelection(target, selection.range)) return false;
    if (!beforeInput(target, null, inputType) || !target.isConnected || activeTarget !== target || editable(target) !== target || editable(deepActive(global.document)) !== target) return false;
    committing = true;
    try {
      if (!selection.range) {
        var start = selection.start; var end = selection.end;
        if (start === end) { if (forward) end = nextBoundary(target.value, end); else start = previousBoundary(target.value, start); }
        if (start === end) return true;
        valueSetter(target, target.value.slice(0, start) + target.value.slice(end));
        try { target.setSelectionRange(start, start); } catch (_) {}
        emitInput(target, null, inputType);
      } else {
        var doc = target.ownerDocument;
        var inputFired = false;
        var track = function () { inputFired = true; };
        target.addEventListener('input', track);
        var deleted = false;
        try { if (doc.execCommand) deleted = !!doc.execCommand(forward ? 'forwardDelete' : 'delete', false, null); } catch (_) {}
        target.removeEventListener('input', track);
        if (!deleted && !inputFired) {
          var range = selection.range;
          if (range.collapsed) {
            var text = target.textContent;
            var index = textOffset(target, range.startContainer, range.startOffset);
            var begin = pointAt(target, forward ? index : previousBoundary(text, index));
            var finish = pointAt(target, forward ? nextBoundary(text, index) : index);
            range.setStart(begin.node, begin.offset); range.setEnd(finish.node, finish.offset);
          }
          if (protectedSelection(target, range)) return false;
          range.deleteContents(); range.collapse(true); restoreSelection(target, { range: range });
        }
        if (!inputFired) emitInput(target, null, inputType);
      }
      return true;
    } finally { committing = false; }
  }
  function verticalOffset(text, offset, forward) {
    var lineStart = text.lastIndexOf('\n', Math.max(0, offset - 1)) + 1;
    if (!offset) lineStart = 0;
    var column = offset - lineStart;
    if (forward) {
      var lineEnd = text.indexOf('\n', offset);
      if (lineEnd < 0) return text.length;
      var nextEnd = text.indexOf('\n', lineEnd + 1);
      return Math.min(lineEnd + 1 + column, nextEnd < 0 ? text.length : nextEnd);
    }
    if (!lineStart) return 0;
    var previousStart = text.lastIndexOf('\n', lineStart - 2) + 1;
    return Math.min(previousStart + column, lineStart - 1);
  }
  function moveCaret(key) {
    clearPredictions();
    if (!focusTarget()) return false;
    var target = activeTarget; var saved = currentSelection(target);
    if (!saved.range) {
      var offset = saved.start;
      if (key === 'ArrowLeft') offset = saved.start !== saved.end ? saved.start : previousBoundary(target.value, offset);
      else if (key === 'ArrowRight') offset = saved.start !== saved.end ? saved.end : nextBoundary(target.value, saved.end);
      else if (key === 'ArrowUp' || key === 'ArrowDown') offset = target.tagName === 'TEXTAREA' ? verticalOffset(target.value, offset, key === 'ArrowDown') : offset;
      else offset = key === 'Home' ? 0 : target.value.length;
      try { target.setSelectionRange(offset, offset); } catch (_) { return false; }
    } else {
      var range = saved.range;
      var selection = target.ownerDocument.getSelection();
      if ((key === 'ArrowUp' || key === 'ArrowDown') && typeof selection.modify === 'function') {
        selection.modify('move', key === 'ArrowDown' ? 'forward' : 'backward', 'line');
        if (!selection.rangeCount || !target.contains(selection.getRangeAt(0).commonAncestorContainer)) restoreSelection(target, saved);
        scheduleNotify(); return true;
      }
      var position = textOffset(target, range.startContainer, range.startOffset);
      var text = target.textContent;
      if (key === 'ArrowLeft') position = range.collapsed ? previousBoundary(text, position) : position;
      else if (key === 'ArrowRight') position = range.collapsed ? nextBoundary(text, position) : textOffset(target, range.endContainer, range.endOffset);
      else if (key === 'ArrowUp' || key === 'ArrowDown') position = verticalOffset(text, position, key === 'ArrowDown');
      else position = key === 'Home' ? 0 : text.length;
      var point = pointAt(target, position); range.setStart(point.node, point.offset); range.collapse(true);
      restoreSelection(target, { range: range });
    }
    scheduleNotify(); return true;
  }
  var commandShortcuts = { rq: 'date', date: 'date', sj: 'time', time: 'time', xq: 'week', week: 'week', now: 'datetime' };
  function commandCandidates(name, value) {
    var now = value || new Date();
    var pad = function (part) { return String(part).padStart(2, '0'); };
    var date = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    var time = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    var locale = state.language || 'zh-CN';
    if (name === 'date') return Array.from(new Set([date, now.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })]));
    if (name === 'time') return [time, time.slice(0, 5)];
    if (name === 'week') return [now.toLocaleDateString(locale, { weekday: 'long' })];
    if (name === 'datetime') return [date + ' ' + time, now.toLocaleString(locale)];
    return [];
  }
  function refreshCandidates() {
    invalidateSuggestions();
    var engine = registry.get(state.engine);
    var result;
    try { result = engine && engine.lookup(state.compositionText); } catch (_) { result = null; }
    result = result || { displayText: state.compositionText, candidates: [] };
    state.compositionDisplayText = result.displayText || state.compositionText;
    state.candidates = (result.candidates || []).filter(function (item) { return typeof item === 'string'; }).slice(0, 90);
    var shortcut = state.language === 'zh-CN' && commandShortcuts[state.compositionText.toLowerCase()];
    if (shortcut) {
      state.candidates = Array.from(new Set(commandCandidates(shortcut).concat(state.candidates))).slice(0, 90);
      state.candidateSource = 'command';
    }
    state.selectedCandidateIndex = 0; state.candidatePage = 0;
  }
  function addComposition(text) {
    if (!activeTarget || state.sensitive || directOnly(activeTarget)) return false;
    if (!state.composing) {
      clearPredictions();
      bookmark = currentSelection(activeTarget);
      state.composing = true; lifecycle('start', '');
    }
    var remaining = Math.max(0, 128 - state.compositionText.length);
    if (!remaining) return true;
    text = text.slice(0, remaining);
    state.compositionText = state.compositionText.slice(0, state.compositionCursor) + text + state.compositionText.slice(state.compositionCursor);
    state.compositionCursor += text.length;
    refreshCandidates(); lifecycle('update', state.compositionText); notify(); return true;
  }
  function commit(text) {
    if (!state.enabled || state.nativeComposing || !activeTarget || !activeTarget.isConnected) return false;
    if (state.composing && directOnly(activeTarget)) { clearComposition('cancel'); notify(); return false; }
    if (text === undefined) text = state.candidates[state.selectedCandidateIndex] || state.compositionText;
    text = String(text);
    if (!text) return false;
    var saved = bookmark, target = activeTarget;
    if (!replaceText(target, text, 'insertText', saved)) { notify(); return false; }
    // Application input handlers may move focus after accepting the commit.
    // Never transfer the old preedit/predictions into that newly focused field.
    if (activeTarget !== target || !target.isConnected || editable(target) !== target || editable(deepActive(global.document)) !== target) {
      if (activeTarget === target) setTarget(editable(deepActive(global.document)));
      notify(); return true;
    }
    clearComposition('end', text); updatePredictions(text); notify(); return true;
  }
  function cancel() { clearComposition('cancel'); notify(); return true; }
  function numericValid(target, value) {
    var probe = target.ownerDocument.createElement('input'); probe.type = 'number'; probe.value = value;
    return probe.value === value;
  }
  function numericPrefix(value) { return /[eE]/.test(value) ? /^-?(?:\d+(?:\.\d+)?|\.\d+)[eE][+-]?\d*$/.test(value) : /^-?\d*(?:\.\d*)?$/.test(value); }
  function writeNumeric(target, value, inputType, data) {
    if (!focusTarget() || activeTarget !== target || !beforeInput(target, data, inputType)) return false;
    if (!target.isConnected || activeTarget !== target || editable(target) !== target || target.type !== 'number' || editable(deepActive(global.document)) !== target) return false;
    committing = true;
    try { valueSetter(target, value); emitInput(target, data, inputType); }
    finally { committing = false; }
    return true;
  }
  function insertNumeric(text) {
    var target = activeTarget;
    if (!target.isConnected || editable(target) !== target) return false;
    if (numericTarget !== target || numericBaseValue !== target.value) clearNumericPending();
    var insertion = state.numericPending + text, value = target.value + insertion;
    if (!validNumeric(target, text) || value.length > 128 || !numericPrefix(value)) return false;
    if (numericValid(target, value)) {
      if (!writeNumeric(target, value, 'insertText', insertion)) return false;
      clearNumericPending(); notify(); return true;
    }
    // number.value cannot represent transient '-', '.', or '1e'. Keep that
    // unconfirmed suffix outside the control, just as pinyin preedit is held.
    state.numericPending = insertion; numericTarget = target; numericBaseValue = target.value;
    notify(); return true;
  }
  function deleteNumeric(forward) {
    var target = activeTarget;
    if (numericTarget !== target || numericBaseValue !== target.value) clearNumericPending();
    if (forward) return true; // Number controls expose no text selection API.
    if (state.numericPending) {
      var suffix = state.numericPending.slice(0, -1), value = target.value + suffix;
      if (numericValid(target, value)) {
        if (value !== target.value && !writeNumeric(target, value, 'deleteContentBackward', null)) return false;
        clearNumericPending();
      } else state.numericPending = suffix;
      notify(); return true;
    }
    var next = target.value.slice(0, -1);
    if (numericValid(target, next)) return deleteText(false);
    if (!writeNumeric(target, '', 'deleteContentBackward', null)) return false;
    state.numericPending = next; numericTarget = target; numericBaseValue = '';
    notify(); return true;
  }
  function insertText(text) {
    if (typeof text !== 'string' || !text || text.length > 4096 || !state.enabled || state.nativeComposing || !activeTarget) return false;
    var target = activeTarget;
    if (state.composing && !commit()) return false;
    if (activeTarget !== target || !target.isConnected || editable(target) !== target) return false;
    clearPredictions();
    if (activeTarget.type === 'number') return insertNumeric(text);
    var inserted = replaceText(activeTarget, text, 'insertText');
    scheduleNotify(); return inserted;
  }
  function command(name) {
    if (!state.enabled || state.nativeComposing || !activeTarget) return false;
    if (name === 'selectAll') {
      if (state.composing && !commit()) return false;
      if (!focusTarget()) return false;
      clearPredictions();
      if (activeTarget.isContentEditable) {
        var range = activeTarget.ownerDocument.createRange(); range.selectNodeContents(activeTarget);
        restoreSelection(activeTarget, { range: range });
      } else {
        try { activeTarget.setSelectionRange(0, activeTarget.value.length); } catch (_) { return false; }
      }
      scheduleNotify(); return true;
    }
    if (isSensitive(activeTarget)) return false;
    var candidates = commandCandidates(name === 'now' ? 'datetime' : name);
    return candidates.length ? insertText(candidates[0]) : false;
  }
  function selectPrediction(index) {
    if (!Number.isInteger(index) || index < 0 || index >= state.predictions.length || state.composing || state.nativeComposing || !state.enabled || activeTarget !== predictionTarget || !activeTarget || !activeTarget.isConnected || directOnly(activeTarget) || editable(deepActive(global.document)) !== activeTarget || !sameSelection(predictionAnchor, currentSelection(activeTarget))) {
      clearPredictions(); notify(); return false;
    }
    var text = state.predictions[index], target = activeTarget;
    if (!insertText(text)) return false;
    if (activeTarget === target && target.isConnected && editable(deepActive(global.document)) === target) updatePredictions(text);
    notify(); return true;
  }
  function loadAssistant() {
    if (global.WebWindowsKeyboardAssistant) return Promise.resolve(global.WebWindowsKeyboardAssistant);
    if (assistantReady) return assistantReady;
    assistantReady = new Promise(function (resolve, reject) {
      var script = global.document.createElement('script');
      script.src = new URL('keyboard-assistant.js', coreScriptUrl || new URL('assets/js/keyboard-core.js', global.location.href)).href;
      script.async = true;
      var timer = global.setTimeout(function () { script.remove(); reject(new Error('Assistant load timed out')); }, 8000);
      script.onload = function () {
        global.clearTimeout(timer);
        if (global.WebWindowsKeyboardAssistant) resolve(global.WebWindowsKeyboardAssistant);
        else reject(new Error('Assistant is unavailable'));
      };
      script.onerror = function () { global.clearTimeout(timer); script.remove(); reject(new Error('Assistant is unavailable')); };
      global.document.head.appendChild(script);
    }).catch(function (error) { assistantReady = null; throw error; });
    return assistantReady;
  }
  async function requestSuggestions() {
    if (!state.enabled || !activeTarget || isSensitive(activeTarget) || directOnly(activeTarget) || editable(deepActive(global.document)) !== activeTarget || state.nativeComposing || !state.composing || state.language !== 'zh-CN' || !/^[a-z']{1,64}$/i.test(state.compositionText) || state.suggestionStatus === 'loading') return false;
    var target = activeTarget, spelling = state.compositionText, generation = ++suggestionGeneration;
    var controller = new global.AbortController(); suggestionController = controller;
    var valid = function () { return generation === suggestionGeneration && !controller.signal.aborted && state.enabled && state.composing && activeTarget === target && target.isConnected && editable(target) === target && editable(deepActive(global.document)) === target && !directOnly(target) && !state.nativeComposing && state.language === 'zh-CN' && state.compositionText === spelling; };
    state.suggestionStatus = 'loading'; state.suggestionError = ''; notify();
    try {
      var assistant = await loadAssistant();
      if (!valid()) return false;
      var result = await assistant.suggest({ spelling: spelling, language: state.language, sensitive: isSensitive(target), signal: controller.signal });
      if (!valid()) return false;
      var words = Array.isArray(result) ? result.filter(function (item) { return typeof item === 'string' && /^[\u3400-\u9fffA-Za-z0-9]{1,24}$/.test(item) && item.toLowerCase() !== spelling.toLowerCase(); }).slice(0, 12) : [];
      var offline = state.candidates;
      state.candidates = Array.from(new Set(offline.slice(0, 3).concat(words, offline.slice(3)))).slice(0, 90);
      state.candidateSource = words.length ? 'mixed' : state.candidateSource;
      state.suggestionStatus = 'ready'; state.selectedCandidateIndex = 0; state.candidatePage = 0;
      notify(); return true;
    } catch (_) {
      if (!valid()) return false;
      state.suggestionStatus = 'error';
      state.suggestionError = state.language === 'en-US' ? 'DeskTalk is unavailable. Offline input still works.' : state.language === 'ja-JP' ? 'DeskTalk に接続できません。オフライン入力を続けられます。' : '桌讯暂时不可用，可继续使用本地词库。';
      notify(); return false;
    } finally {
      if (generation === suggestionGeneration) suggestionController = null;
    }
  }
  function selectCandidate(index) {
    if (!Number.isInteger(index) || index < 0 || index >= state.candidates.length) return false;
    state.selectedCandidateIndex = index; state.candidatePage = Math.floor(index / state.pageSize);
    return commit(state.candidates[index]);
  }
  function pageCandidates(direction) {
    var total = Math.ceil(state.candidates.length / state.pageSize);
    if (!total) return true;
    state.candidatePage = (state.candidatePage + direction + total) % total;
    state.selectedCandidateIndex = state.candidatePage * state.pageSize; notify(); return true;
  }
  function nativeAction(key) {
    if (!focusTarget()) return false;
    var target = activeTarget; var view = target.ownerDocument.defaultView;
    var options = { key: key, code: key, bubbles: true, cancelable: true };
    var allowed = target.dispatchEvent(new view.KeyboardEvent('keydown', options));
    if (allowed && key === 'Enter') {
      if (target.tagName === 'TEXTAREA' || target.isContentEditable) replaceText(target, '\n', 'insertLineBreak');
      else if (target.form && typeof target.form.requestSubmit === 'function') target.form.requestSubmit();
    }
    if (allowed && key === 'Tab') {
      var nodes = Array.from(target.ownerDocument.querySelectorAll('input:not([disabled]),textarea:not([disabled]),select:not([disabled]),button:not([disabled]),[contenteditable="true"],[tabindex]'));
      nodes = nodes.filter(function (node) { return node.tabIndex >= 0 && node.getClientRects().length && !isUI(node); });
      var index = nodes.indexOf(target); if (nodes.length) nodes[(index + 1) % nodes.length].focus();
    }
    target.dispatchEvent(new view.KeyboardEvent('keyup', options)); return true;
  }
  // Normalized actions are shared by physical keys, the touch UI, and hosts.
  function handleKey(key, physical) {
    if (!state.enabled || state.nativeComposing || !activeTarget || !activeTarget.isConnected) return false;
    if (key === 'Space') key = ' ';
    if (key === 'Esc') key = 'Escape';
    if (state.composing) {
      if (/^[1-9]$/.test(key)) { selectCandidate(state.candidatePage * state.pageSize + Number(key) - 1); return true; }
      if (key === ' ') { commit(); return true; }
      if (key === 'Enter') { commit(state.compositionText); return true; }
      if (key === 'Escape') { cancel(); return true; }
      if (key === 'Backspace' || key === 'Delete') {
        var cursor = state.compositionCursor;
        if (key === 'Backspace' && cursor > 0) { state.compositionText = state.compositionText.slice(0, cursor - 1) + state.compositionText.slice(cursor); state.compositionCursor -= 1; }
        else if (key === 'Delete') state.compositionText = state.compositionText.slice(0, cursor) + state.compositionText.slice(cursor + 1);
        if (!state.compositionText) clearComposition('cancel'); else { refreshCandidates(); lifecycle('update', state.compositionText); }
        notify(); return true;
      }
      if (/^(ArrowLeft|ArrowRight|Home|End)$/.test(key)) {
        state.compositionCursor = key === 'Home' ? 0 : key === 'End' ? state.compositionText.length : Math.max(0, Math.min(state.compositionText.length, state.compositionCursor + (key === 'ArrowLeft' ? -1 : 1)));
        notify(); return true;
      }
      if (key === 'ArrowUp' || key === 'ArrowDown') {
        if (state.candidates.length) {
          state.selectedCandidateIndex = (state.selectedCandidateIndex + (key === 'ArrowUp' ? -1 : 1) + state.candidates.length) % state.candidates.length;
          state.candidatePage = Math.floor(state.selectedCandidateIndex / state.pageSize);
        }
        notify(); return true;
      }
      if (key === 'PageUp' || key === 'PageDown') return pageCandidates(key === 'PageUp' ? -1 : 1);
      if (key === 'Tab') { if (!commit()) return true; return physical ? false : nativeAction(key); }
    }
    if (state.language !== 'en-US' && !directOnly(activeTarget) && (/^[a-z']$/i.test(key) || (state.language === 'ja-JP' && key === '-'))) return addComposition(key.toLowerCase());
    if (state.composing && key.length === 1) { if (!commit()) return true; }
    if (state.language === 'ja-JP' && !directOnly(activeTarget)) {
      var japanesePunctuation = { ',': '、', '.': '。', '!': '！', '?': '？', '[': '「', ']': '」' };
      if (japanesePunctuation[key]) { replaceText(activeTarget, japanesePunctuation[key], 'insertText'); return true; }
    }
    if (physical && activeTarget.type === 'number' && state.numericPending) {
      // Finish a touch-created numeric preedit through the same adapter when
      // a hardware keyboard takes over. Native insertion would lose its suffix.
      if (/^[0-9eE.+-]$/.test(key)) { insertNumeric(key); return true; }
      if (key === 'Backspace' || key === 'Delete') { deleteNumeric(key === 'Delete'); return true; }
      if (key === 'Enter') return true;
      if (key === 'Escape') { cancel(); return true; }
      clearNumericPending(); notify();
    }
    if (physical) return false;
    if (key === 'Backspace' || key === 'Delete') { clearPredictions(); return activeTarget.type === 'number' ? deleteNumeric(key === 'Delete') : deleteText(key === 'Delete'); }
    if (/^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End)$/.test(key)) return moveCaret(key);
    if (key === 'Enter' && state.numericPending) return true;
    if (key === 'Enter' || key === 'Tab') return nativeAction(key);
    if (key === 'Escape') { cancel(); return true; }
    if (key.length === 1 || Array.from(key).length === 1) return insertText(key);
    return false;
  }
  function press(action) {
    if (typeof action === 'string') return handleKey(action, false);
    if (!action || typeof action !== 'object') return false;
    if (action.action === 'candidate') return selectCandidate(Number(action.index));
    if (action.action === 'text') {
      return insertText(String(action.text === undefined ? action.value || '' : action.text));
    }
    if (action.action === 'page') return pageCandidates(Number(action.direction) < 0 ? -1 : 1);
    return handleKey(String(action.key || action.value || action.action || ''), false);
  }
  function normalize(event) {
    return Object.freeze({ key: event.key, code: event.code, ctrl: event.ctrlKey, alt: event.altKey,
      shift: event.shiftKey, meta: event.metaKey, capsLock: !!(event.getModifierState && event.getModifierState('CapsLock')),
      repeat: event.repeat, composing: event.isComposing || event.keyCode === 229 });
  }
  function onKeyDown(event) {
    if (!state.enabled || isUI(event.target)) return;
    var target = editable(event.target);
    if (!target) return;
    setTarget(target);
    var key = normalize(event);
    if (key.composing || state.nativeComposing) {
      if (event.isComposing) { nativeTargets.add(target); state.nativeComposing = true; }
      if (state.composing) clearComposition('cancel');
      state.visible = false; hiddenForTarget = true; clearSpacers(); scheduleNotify(); return;
    }
    if (event.defaultPrevented) return;
    if (key.ctrl && key.shift && !key.alt && !key.meta && (key.code === 'Space' || key.key === ' ')) {
      if (!key.repeat) setLanguage(state.language === 'en-US' ? 'zh-CN' : 'en-US');
      event.preventDefault(); event.stopPropagation(); return;
    }
    if (key.ctrl || key.alt || key.meta) { if (state.composing) cancel(); return; }
    if (key.capsLock && /^[a-z]$/i.test(key.key)) {
      if (state.composing && !commit()) { event.preventDefault(); event.stopPropagation(); }
      return;
    }
    if (handleKey(key.key, true)) { event.preventDefault(); event.stopPropagation(); }
  }
  function onPointerDown(event) {
    if (isUI(event.target)) {
      // Android can blur the native editor between pointerup and click when
      // dismissing its IME. Retain this logical target until the UI action
      // completes, otherwise its recovery button disappears under the tap.
      uiInteraction = { target: activeTarget, pointerId: event.pointerId };
      return;
    }
    uiInteraction = null;
    nativeHandoff = null;
    var target = editable(event.target);
    // Toolbars can prevent the default focus change to retain the editor's
    // selection. Let actual focus events clear that editor, not pointerdown.
    if (!target) return;
    // Suppress the virtual keyboard before the browser's default focus action.
    // Do not reveal/scroll the panel until focus or the completed click: doing
    // so moves a low editor out from under the finger before Android touchend.
    suppressInputMode(target);
    if (state.enabled && state.touch && target && !state.nativeComposing) requestVirtualKeyboardHide(target);
  }
  function onTargetClick(event) {
    if (isUI(event.target)) return;
    uiInteraction = null;
    var target = editable(event.target);
    if (!target || editable(deepActive(global.document)) !== target) return;
    if (target !== activeTarget) setTarget(target);
    else {
      if (state.composing) cancel();
      if (state.enabled && state.touch && target && !state.nativeComposing) {
        hiddenForTarget = false;
        if (!state.visible) { state.visible = true; notify(); }
      }
    }
    if (state.enabled && state.touch && target && !state.nativeComposing) requestVirtualKeyboardHide(target);
  }
  function deepActive(doc) {
    var target = doc.activeElement;
    try { while (target && /^(IFRAME|FRAME)$/.test(target.tagName) && target.contentDocument) { doc = target.contentDocument; target = doc.activeElement; } } catch (_) {}
    return target;
  }
  function hasApplicationFocusElsewhere(target) {
    var focused = deepActive(global.document);
    // Body/documentElement are Android's transient blur destination. A real
    // application control may instead be a dialog button or another editor.
    return !!(focused && editable(focused) !== target && !isUI(focused) &&
      focused !== focused.ownerDocument.body && focused !== focused.ownerDocument.documentElement);
  }
  function onFocusIn(event) {
    if (isUI(event.target)) return;
    var target = editable(event.target);
    if (target) {
      setTarget(target);
      if (state.enabled && state.touch && !state.nativeComposing) {
        suppressInputMode(target);
        requestVirtualKeyboardHide(target);
      }
    }
    else if (!uiInteraction && !/^(IFRAME|FRAME)$/.test(event.target.tagName || '')) setTarget(null);
  }
  function onFocusOut() {
    Promise.resolve().then(function () {
      if (uiInteraction && uiInteraction.target === activeTarget) return;
      var target = deepActive(global.document);
      if (isUI(target)) return;
      var next = editable(target);
      if (next !== activeTarget) setTarget(next);
    });
  }
  function onPointerCancel(event) {
    if (uiInteraction && uiInteraction.pointerId === event.pointerId) { uiInteraction = null; onFocusOut(); }
  }
  function onUIClickComplete(event) {
    // Trusted events may run microtasks between capture and target listeners.
    // Release the logical editor only after the UI's click handler has run.
    if (isUI(event.target) || (typeof event.composedPath === 'function' && event.composedPath().some(isUI))) {
      if (uiInteraction && uiInteraction.target === activeTarget && state.enabled && state.touch &&
          !state.nativeComposing && !nativeHandoff && activeTarget && !hasApplicationFocusElsewhere(activeTarget) &&
          editable(deepActive(global.document)) !== activeTarget) refocusForTouch();
      uiInteraction = null; onFocusOut();
    }
  }
  function onNativeStart(event) {
    var target = editable(event.target); if (!target) return;
    nativeTargets.add(target);
    if (target !== activeTarget) return;
    clearComposition('cancel'); state.nativeComposing = true;
    state.visible = false; hiddenForTarget = true; clearSpacers(); notify();
  }
  function onNativeEnd(event) {
    var target = editable(event.target); if (target) nativeTargets.delete(target);
    if (nativeHandoff && nativeHandoff.target === target) {
      var handoff = nativeHandoff;
      // Let the browser finish its final input and selection updates before
      // restoring focus. Never replay or synthesize native composition text.
      Promise.resolve().then(function () { finishNativeHandoff(handoff); });
    }
    if (target !== activeTarget) return;
    state.nativeComposing = false; scheduleNotify();
  }
  function onBeforeInput(event) {
    if (committing || !state.enabled || editable(event.target) !== activeTarget) return;
    if (event.isComposing || /Composition/.test(event.inputType || '')) {
      if (event.isComposing || event.inputType === 'insertCompositionText') { nativeTargets.add(activeTarget); state.nativeComposing = true; }
      if (state.composing) clearComposition('cancel');
      state.visible = false; hiddenForTarget = true; clearSpacers(); scheduleNotify();
    }
  }
  function onInput(event) {
    if (committing || editable(event.target) !== activeTarget) return;
    if (state.composing) clearComposition('cancel');
    clearPredictions();
    clearNumericPending();
    scheduleNotify();
  }
  function onSelectionChange() {
    if (activeTarget && !committing) {
      if (state.predictions.length && (activeTarget !== predictionTarget || !sameSelection(predictionAnchor, currentSelection(activeTarget)))) clearPredictions();
      scheduleNotify();
    }
  }
  function attachFrame(frame) {
    if (frameListeners.has(frame)) return;
    var load = function () {
      Array.from(documents.entries()).forEach(function (entry) { if (entry[1].frame === frame) unregisterDocument(entry[0]); });
      try { if (frame.contentDocument) registerDocument(frame.contentDocument, frame); } catch (_) {}
    };
    frameListeners.set(frame, load); frame.addEventListener('load', load);
    try { if (frame.contentDocument) registerDocument(frame.contentDocument, frame); } catch (_) {}
  }
  function scanFrames(node) {
    if (!node || !node.querySelectorAll) return;
    if (node.matches && node.matches('iframe,frame')) attachFrame(node);
    node.querySelectorAll('iframe,frame').forEach(attachFrame);
  }
  function cleanupDisconnected() {
    if (activeTarget && !activeTarget.isConnected) setTarget(null);
    Array.from(frameListeners.entries()).forEach(function (entry) {
      if (!entry[0].isConnected) { entry[0].removeEventListener('load', entry[1]); frameListeners.delete(entry[0]); }
    });
    Array.from(documents.entries()).forEach(function (entry) { if (entry[1].frame && (!entry[1].frame.isConnected || !documents.has(entry[1].frame.ownerDocument))) unregisterDocument(entry[0]); });
    Array.from(inputModes.keys()).forEach(function (target) { if (!target.isConnected || editable(target) !== target) restoreInputMode(target); });
  }
  function unregisterDocument(doc) {
    var record = documents.get(doc); if (!record) return;
    if (nativeHandoff && nativeHandoff.target.ownerDocument === doc) nativeHandoff = null;
    if (uiInteraction && uiInteraction.target && uiInteraction.target.ownerDocument === doc) uiInteraction = null;
    if (activeTarget && activeTarget.ownerDocument === doc) setTarget(null);
    record.observer.disconnect();
    record.handlers.forEach(function (entry) { doc.removeEventListener(entry[0], entry[1], entry[2] !== false); });
    record.view.removeEventListener('pagehide', record.pagehide);
    if (record.virtualKeyboard && typeof record.virtualKeyboard.removeEventListener === 'function') record.virtualKeyboard.removeEventListener('geometrychange', record.keyboardGeometry);
    Array.from(inputModes.keys()).forEach(function (target) { if (target.ownerDocument === doc) restoreInputMode(target); });
    removeSpacer(doc);
    documents.delete(doc);
    Array.from(frameListeners.entries()).forEach(function (entry) {
      if (entry[0].ownerDocument === doc) { entry[0].removeEventListener('load', entry[1]); frameListeners.delete(entry[0]); }
    });
    Array.from(documents.entries()).forEach(function (entry) { if (entry[1].frame && entry[1].frame.ownerDocument === doc) unregisterDocument(entry[0]); });
  }
  function registerDocument(doc, suppliedFrame) {
    if (!doc || documents.has(doc)) return true;
    var view;
    try { view = doc.defaultView; if (!view || !doc.documentElement) return false; void view.location.href; } catch (_) { return false; }
    var handlers = [['keydown', onKeyDown], ['pointerdown', onPointerDown], ['pointercancel', onPointerCancel], ['click', onTargetClick], ['click', onUIClickComplete, false], ['focusin', onFocusIn], ['focusout', onFocusOut],
      ['compositionstart', onNativeStart], ['compositionend', onNativeEnd], ['beforeinput', onBeforeInput], ['input', onInput],
      ['selectionchange', onSelectionChange], ['scroll', onSelectionChange]];
    handlers.forEach(function (entry) { doc.addEventListener(entry[0], entry[1], entry[2] !== false); });
    var observer = new view.MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) { scanFrames(node); prepareInputs(node); });
        if (mutation.type === 'attributes') prepareInputs(mutation.target);
      });
      cleanupDisconnected();
      if (activeTarget && activeTarget.ownerDocument === doc) setTarget(editable(activeTarget));
    });
    observer.observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'readonly', 'contenteditable', 'type', 'autocomplete', 'data-sensitive'] });
    var pagehide = function () { if (doc !== global.document) unregisterDocument(doc); else { nativeHandoff = null; uiInteraction = null; clearComposition('cancel'); state.visible = false; clearSpacers(); notify(); } };
    var virtualKeyboard = view.navigator.virtualKeyboard;
    var keyboardGeometry = function () {
      if (state.enabled && state.touch && !state.nativeComposing && activeTarget && activeTarget.ownerDocument === doc && virtualKeyboard.boundingRect && virtualKeyboard.boundingRect.height > 0) {
        suppressInputMode(activeTarget); requestVirtualKeyboardHide(activeTarget);
      }
    };
    if (virtualKeyboard && typeof virtualKeyboard.addEventListener === 'function') virtualKeyboard.addEventListener('geometrychange', keyboardGeometry);
    documents.set(doc, { view: view, frame: suppliedFrame || (doc === global.document ? null : view.frameElement), handlers: handlers, observer: observer, pagehide: pagehide, virtualKeyboard: virtualKeyboard, keyboardGeometry: keyboardGeometry });
    view.addEventListener('pagehide', pagehide);
    prepareInputs(doc);
    scanFrames(doc);
    // An app may focus its editor before the iframe load listener attaches.
    // Adopt only the current focus chain; registering background apps must
    // never steal focus or show a keyboard over the foreground window.
    var focused = editable(deepActive(global.document));
    if (focused && focused.ownerDocument === doc && focused !== activeTarget) {
      setTarget(focused);
      if (state.enabled && state.touch) refocusForTouch();
    }
    return true;
  }
  function rectToHost(rect, doc) {
    var left = rect.left; var top = rect.top; var width = rect.width; var height = rect.height;
    var view = doc.defaultView;
    try {
      while (view && view !== global) {
        var frame = view.frameElement; if (!frame) return null;
        var outer = frame.getBoundingClientRect();
        var scaleX = frame.offsetWidth ? outer.width / frame.offsetWidth : 1;
        var scaleY = frame.offsetHeight ? outer.height / frame.offsetHeight : 1;
        left = outer.left + (frame.clientLeft + left) * scaleX;
        top = outer.top + (frame.clientTop + top) * scaleY;
        width *= scaleX; height *= scaleY;
        view = frame.ownerDocument.defaultView;
      }
    } catch (_) { return null; }
    return { left: left, top: top, right: left + width, bottom: top + height, width: width, height: height };
  }
  function localCaretRect(target) {
    var doc = target.ownerDocument;
    var bounding = target.getBoundingClientRect();
    if (target.isContentEditable) {
      var range = (bookmark && bookmark.range ? bookmark.range : currentSelection(target).range).cloneRange();
      range.collapse(false);
      var rectangles = range.getClientRects(); var rect = rectangles.length ? rectangles[rectangles.length - 1] : range.getBoundingClientRect();
      return rect && rect.height ? rect : { left: bounding.left + 8, top: bounding.top + 8, right: bounding.left + 9, bottom: bounding.top + 28, width: 1, height: 20 };
    }
    var style = doc.defaultView.getComputedStyle(target);
    var mirror = doc.createElement('div');
    var properties = ['boxSizing','width','height','paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth',
      'fontFamily','fontSize','fontWeight','fontStyle','letterSpacing','lineHeight','textAlign','textIndent','textTransform','wordSpacing','tabSize','direction'];
    properties.forEach(function (property) { mirror.style[property] = style[property]; });
    Object.assign(mirror.style, { position: 'fixed', left: bounding.left + 'px', top: bounding.top + 'px',
      visibility: 'hidden', pointerEvents: 'none', borderStyle: 'solid', overflow: 'hidden',
      whiteSpace: target.tagName === 'TEXTAREA' ? 'pre-wrap' : 'pre', overflowWrap: 'break-word' });
    var selection = bookmark && !bookmark.range ? bookmark : currentSelection(target);
    // Password values are never copied into a mirror or exposed to UI state.
    mirror.textContent = isSensitive(target) ? '•'.repeat(selection.start) : target.value.slice(0, selection.start);
    var marker = doc.createElement('span'); marker.textContent = '\u200b'; mirror.appendChild(marker);
    (doc.body || doc.documentElement).appendChild(mirror);
    var caret = marker.getBoundingClientRect();
    var lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;
    var left = Math.max(bounding.left + 2, Math.min(bounding.right - 2, caret.left - target.scrollLeft));
    var top = Math.max(bounding.top + 2, Math.min(bounding.bottom - lineHeight, caret.top - target.scrollTop));
    mirror.remove();
    return { left: left, top: top, right: left + 1, bottom: top + lineHeight, width: 1, height: lineHeight };
  }
  function getCaretRect() {
    if (!activeTarget || !activeTarget.isConnected) return null;
    return rectToHost(localCaretRect(activeTarget), activeTarget.ownerDocument);
  }
  function removeSpacer(doc) {
    var spacer = scrollSpacers.get(doc);
    if (spacer) spacer.remove();
    scrollSpacers.delete(doc);
  }
  function clearSpacers() { Array.from(scrollSpacers.keys()).forEach(removeSpacer); }
  function prepareSpacers(obstruction) {
    var doc = activeTarget.ownerDocument;
    var needed = new Set();
    while (doc) {
      needed.add(doc);
      var view = doc.defaultView;
      var body = doc.body;
      var root = doc.documentElement;
      if (body && root && !/hidden|clip/.test(view.getComputedStyle(root).overflowY) && !/hidden|clip/.test(view.getComputedStyle(body).overflowY)) {
        var mapped = rectToHost({ left: 0, top: 0, width: view.innerWidth, height: view.innerHeight }, doc);
        var scale = mapped && view.innerHeight ? mapped.height / view.innerHeight : 1;
        var height = Math.ceil((obstruction + 16) / scale);
        var spacer = scrollSpacers.get(doc);
        if (!spacer) {
          spacer = doc.createElement('div'); spacer.setAttribute('data-ww-keyboard-spacer', ''); spacer.setAttribute('aria-hidden', 'true');
          Object.assign(spacer.style, { display: 'block', width: '1px', minHeight: '0', flexShrink: '0', pointerEvents: 'none', visibility: 'hidden', clear: 'both' });
          scrollSpacers.set(doc, spacer); body.appendChild(spacer);
        }
        if (spacer.style.height !== height + 'px') spacer.style.height = height + 'px';
      } else removeSpacer(doc);
      var frame;
      try { frame = view.frameElement; } catch (_) { frame = null; }
      doc = frame ? frame.ownerDocument : null;
    }
    Array.from(scrollSpacers.keys()).forEach(function (candidate) { if (!needed.has(candidate)) removeSpacer(candidate); });
  }
  function ensureTargetVisible(bottomObstruction) {
    if (!activeTarget || !state.enabled || !state.visible || !state.touch || hiddenForTarget) return false;
    var viewport = global.visualViewport;
    var bottom = (viewport ? viewport.offsetTop + viewport.height : global.innerHeight) - Math.max(0, Number(bottomObstruction) || 0) - 12;
    var topLimit = viewport ? viewport.offsetTop : 0;
    if (bottom <= topLimit + 32) return false;
    prepareSpacers(Math.max(0, Number(bottomObstruction) || 0));
    var changed = false;
    var node = activeTarget.parentElement;
    var targetDoc = activeTarget.ownerDocument;
    // Scroll ordinary ancestors in the focused document, then the containing
    // iframe's ancestors. Root coordinates account for scaled nested frames.
    while (targetDoc) {
      while (node) {
        var rect = getCaretRect(); if (!rect) return changed;
        var view = targetDoc.defaultView;
        var style = view.getComputedStyle(node);
        var isRootScroller = node === targetDoc.scrollingElement;
        if (node.scrollHeight > node.clientHeight && (isRootScroller || /auto|scroll|overlay/.test(style.overflowY))) {
          var local = node.getBoundingClientRect();
          var mapped = rectToHost(local, targetDoc);
          var scale = mapped && local.height ? mapped.height / local.height : 1;
          // The caret can be above a scrolled editor as well as behind the
          // keyboard. Respect each scroll viewport (including editor ribbons),
          // rather than accepting an offscreen caret merely because it is high.
          var visibleTop = Math.max(topLimit + 8, isRootScroller || !mapped ? topLimit + 8 : mapped.top + 8);
          var visibleBottom = Math.min(bottom, mapped ? mapped.bottom - 8 : bottom);
          var delta = rect.top < visibleTop - 1 ? rect.top - visibleTop : rect.bottom > visibleBottom + 1 ? rect.bottom - visibleBottom : 0;
          var before = node.scrollTop;
          if (visibleBottom > visibleTop + 24 && delta) node.scrollTop += delta < 0 ? Math.floor(delta / scale) : Math.ceil(delta / scale);
          if (node.scrollTop !== before) changed = true;
        }
        node = node.parentElement;
      }
      var frame;
      try { frame = targetDoc.defaultView.frameElement; } catch (_) { frame = null; }
      if (!frame) break;
      node = frame.parentElement; targetDoc = frame.ownerDocument;
    }
    return changed;
  }
  function setLanguage(language) {
    var engine = registry.forLanguage(language);
    if (!engine) return false;
    clearComposition('cancel'); state.language = language; state.engine = engine.id; notify(); return true;
  }
  function setEngine(id) {
    var engine = registry.get(id); if (!engine) return false;
    clearComposition('cancel'); state.engine = id;
    if (engine.languages.indexOf(state.language) < 0) state.language = engine.languages[0];
    notify(); return true;
  }
  function finishNativeHandoff(handoff) {
    if (nativeHandoff !== handoff || nativeTargets.has(handoff.target)) return;
    nativeHandoff = null;
    var target = handoff.target;
    if (!state.enabled || !state.touch || !target.isConnected || !documents.has(target.ownerDocument) || editable(target) !== target) return;
    if (hasApplicationFocusElsewhere(target)) return;
    var saved = currentSelection(target);
    suppressInputMode(target);
    try { target.focus({ preventScroll: true }); } catch (_) { target.focus(); }
    restoreSelection(target, saved);
    setTarget(target);
    state.nativeComposing = false; hiddenForTarget = false; state.visible = true;
    requestVirtualKeyboardHide(target); notify();
  }
  function enable(options) {
    options = options || {};
    var previouslyTouch = state.enabled && state.touch;
    state.enabled = true;
    if (typeof options.touch === 'boolean') state.touch = options.touch;
    if (!state.touch) { clearSpacers(); Array.from(inputModes.keys()).forEach(restoreInputMode); }
    else documents.forEach(function (_, doc) { prepareInputs(doc); });
    if (options.language) setLanguage(options.language);
    var target = editable(deepActive(global.document));
    if (!target && options.handoffNative && uiInteraction && uiInteraction.target === activeTarget && activeTarget && activeTarget.isConnected) target = activeTarget;
    if (target !== activeTarget) setTarget(target);
    state.nativeComposing = !!(activeTarget && nativeTargets.has(activeTarget));
    if (options.handoffNative && state.touch && state.nativeComposing) {
      // Only an explicit switch to WebWindows ends a platform preedit. Blur
      // lets the browser commit/cancel it according to its own IME policy.
      var handoff = nativeHandoff = { target: activeTarget };
      activeTarget.blur();
      if (!nativeTargets.has(handoff.target)) Promise.resolve().then(function () { finishNativeHandoff(handoff); });
    }
    state.visible = !!(state.touch && activeTarget && !hiddenForTarget && !state.nativeComposing && !nativeHandoff);
    suppressInputMode(activeTarget);
    if (state.touch && !previouslyTouch && !nativeHandoff) refocusForTouch();
    notify(); return snapshot();
  }
  function disable(options) {
    var target = activeTarget;
    var activateSystem = !!(options && options.activateSystem && state.touch && target && target.isConnected && !state.nativeComposing);
    var saved = activateSystem ? currentSelection(target) : null;
    nativeHandoff = null;
    clearComposition('cancel'); state.enabled = false; state.visible = false; state.nativeComposing = !!(activeTarget && nativeTargets.has(activeTarget));
    clearSpacers();
    Array.from(inputModes.keys()).forEach(restoreInputMode);
    if (activateSystem) {
      // This is a user-requested switch, so restart focus with the editor's
      // original policy. Merely restoring attributes does not open Android's
      // keyboard for an already focused field.
      target.blur();
      if (target.isConnected && editable(target) === target) {
        try { target.focus({ preventScroll: true }); } catch (_) { target.focus(); }
        restoreSelection(target, saved);
      }
    }
    notify(); return snapshot();
  }
  function setVisible(visible) {
    var wasVisible = state.visible;
    state.visible = !!(visible && state.enabled && state.touch && !state.nativeComposing && !nativeHandoff);
    hiddenForTarget = !visible;
    if (!visible) {
      nativeHandoff = null;
      clearComposition('cancel'); clearSpacers();
      // Closing the WebWindows panel should also ask the browser to dismiss
      // any platform keyboard that ignored inputmode="none". Keep editor focus
      // intact so the caret and next WebWindows key press still target it.
      if (state.enabled && state.touch && activeTarget && !state.nativeComposing) {
        suppressInputMode(activeTarget);
        requestVirtualKeyboardHide(activeTarget);
      }
    }
    else if (state.visible && !wasVisible) refocusForTouch();
    notify(); return snapshot();
  }
  function refocusForTouch() {
    if (!state.enabled || !state.touch || state.nativeComposing || nativeHandoff || !activeTarget || !activeTarget.isConnected) return false;
    var target = activeTarget; var saved = currentSelection(target);
    suppressInputMode(target);
    requestVirtualKeyboardHide(target);
    // A focused manual-policy editor needs no focus restart. Android may
    // already have blurred it while closing a native IME for this UI tap.
    if (manualKeyboardSupported(target)) {
      if (editable(deepActive(global.document)) !== target) {
        try { target.focus({ preventScroll: true }); } catch (_) { target.focus(); }
        restoreSelection(target, saved); requestVirtualKeyboardHide(target);
      }
      return true;
    }
    // Attribute changes after focus are ignored by some mobile browsers. A
    // user-triggered re-focus requests the new mode; suppression remains best
    // effort because browsers retain authority over the platform keyboard.
    target.blur();
    if (!target.isConnected || editable(target) !== target) { setTarget(null); return false; }
    try { target.focus({ preventScroll: true }); } catch (_) { target.focus(); }
    restoreSelection(target, saved);
    return true;
  }
  var api = {
    version: '1.1.3', enable: enable, disable: disable, setLanguage: setLanguage, setEngine: setEngine,
    press: press, commit: commit, cancel: cancel, getState: snapshot, getCaretRect: getCaretRect,
    insertText: insertText, command: command, requestSuggestions: requestSuggestions,
    selectPrediction: selectPrediction,
    setVisible: setVisible, ensureTargetVisible: ensureTargetVisible, registerDocument: registerDocument,
    refocusForTouch: refocusForTouch,
    normalizeKeyEvent: normalize,
    subscribe: function (listener) {
      if (typeof listener !== 'function') throw new TypeError('Keyboard listener must be a function.');
      listeners.add(listener); listener(snapshot()); return function () { listeners.delete(listener); };
    }
  };
  Object.defineProperty(api, 'state', { enumerable: true, get: snapshot });
  namespace.keyboard = api;
  if (!namespace.ime) namespace.ime = api;
  registerDocument(global.document);
  global.addEventListener('blur', function () {
    Promise.resolve().then(function () {
      if (global.document.hasFocus()) return; // Focusing a same-origin iframe keeps host document focus.
      uiInteraction = null;
      nativeHandoff = null;
      if (state.composing) clearComposition('cancel'); state.visible = false; clearSpacers(); scheduleNotify();
    });
  });
  global.addEventListener('focus', function () {
    if (state.enabled && state.touch && activeTarget && !hiddenForTarget && !state.nativeComposing) { state.visible = true; scheduleNotify(); }
  });
  global.addEventListener('resize', scheduleNotify);
})(window);
