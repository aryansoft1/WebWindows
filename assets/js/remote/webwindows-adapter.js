// WebWindows Remote Center - WebWindows adapter (phase 1).
//
// This is the only place in the product that touches screen capture or injects
// input into the local desktop document.
//
// Honest limits, stated in the product UI as well:
//   * capture goes through getDisplayMedia, so the user always confirms what is
//     shared; nothing is captured in the background;
//   * precise control is only possible when the shared surface is the WebWindows
//     browser tab (displaySurface === "browser"). Full-screen or window capture
//     falls back to view-only instead of guessing coordinates;
//   * synthetic DOM events are not trusted events. Pages that ignore synthetic
//     input cannot be controlled, and this adapter never tries to bypass that;
//   * password fields, file pickers and anything marked data-remote-input="off"
//     ignore remote input by design;
//   * cross-origin frames are never reached.
(function installWebWindowsRemoteWebWindowsAdapter(global) {
  "use strict";

  if (global.WebWindows?.remoteWebWindowsAdapter?.version === 1) return;

  var MAX_INPUT_RATE_PER_SECOND = 60;
  var MAX_CLOCK_SKEW_MS = 5000;
  var MAX_FRAME_DEPTH = 6;
  var BLOCKED_INPUT_TYPES = ["password", "file"];

  var ALLOWED_KEYS = [
    "Enter", "Tab", "Backspace", "Delete", "Escape", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
    "Home", "End", "PageUp", "PageDown", "Insert", " ",
    "Shift", "Control", "Alt", "Meta", "CapsLock"
  ];

  function textOf(value, maxLength) {
    var text = typeof value === "string" ? value : "";
    if (maxLength && text.length > maxLength) text = text.slice(0, maxLength);
    return text;
  }

  function blockedElement(element) {
    if (!element || !element.tagName) return true;
    var tag = element.tagName;
    if (tag === "INPUT") {
      var type = String(element.type || "text").toLowerCase();
      if (BLOCKED_INPUT_TYPES.indexOf(type) !== -1) return true;
    }
    var probe = element;
    for (var depth = 0; probe && depth < 8; depth += 1) {
      if (probe.dataset && probe.dataset.remoteInput === "off") return true;
      probe = probe.parentElement;
    }
    return false;
  }

  /**
   * Creates the input executor used on the controlled side. Sequence, clock and
   * rate are enforced here, locally, so a captured or replayed message is
   * dropped before it can touch the DOM.
   */
  function createInputExecutor() {
    var lastSequence = 0;
    var clockOffset = 0;
    var windowStartedAt = 0;
    var windowCount = 0;
    var rejects = 0;
    var accepts = 0;

    function syncServerTime(serverTimeIso) {
      var parsed = Date.parse(String(serverTimeIso || ""));
      if (!Number.isFinite(parsed)) return;
      clockOffset = parsed - Date.now();
    }

    function serverNow() {
      return Date.now() + clockOffset;
    }

    function deny(reason) {
      rejects += 1;
      return { ok: false, reason: reason };
    }

    function admit(message) {
      if (!message || typeof message !== "object") return deny("malformed");
      var sequence = Number(message.seq);
      if (!Number.isFinite(sequence) || sequence <= lastSequence) return deny("replay");
      var timestamp = Number(message.ts);
      if (Number.isFinite(timestamp) && Math.abs(serverNow() - timestamp) > MAX_CLOCK_SKEW_MS) {
        return deny("clock-skew");
      }
      var now = Date.now();
      if (now - windowStartedAt >= 1000) {
        windowStartedAt = now;
        windowCount = 0;
      }
      windowCount += 1;
      if (windowCount > MAX_INPUT_RATE_PER_SECOND) return deny("rate");
      lastSequence = sequence;
      accepts += 1;
      return { ok: true };
    }

    function ownerDocument(element) {
      return element?.ownerDocument || global.document;
    }

    function elementAt(x, y) {
      var doc = global.document;
      if (!doc) return null;
      var element = doc.elementFromPoint(x, y);
      var depth = 0;
      while (element && element.tagName === "IFRAME" && depth < MAX_FRAME_DEPTH) {
        try {
          var inner = element.contentDocument;
          if (!inner) break;
          var rect = element.getBoundingClientRect();
          element = inner.elementFromPoint(x - rect.left, y - rect.top);
          doc = inner;
          depth += 1;
        } catch (_) {
          break;
        }
      }
      return element;
    }

    function pointer(message) {
      var doc = global.document;
      if (!doc) return deny("no-document");
      var width = Math.max(1, global.innerWidth || doc.documentElement.clientWidth || 1);
      var height = Math.max(1, global.innerHeight || doc.documentElement.clientHeight || 1);
      var x = Math.round(Math.min(1, Math.max(0, Number(message.x))) * width);
      var y = Math.round(Math.min(1, Math.max(0, Number(message.y))) * height);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return deny("bad-coordinates");
      var target = elementAt(x, y);
      if (!target || blockedElement(target)) return deny("blocked-target");
      var doc2 = ownerDocument(target);
      var view = doc2.defaultView || global;
      var action = textOf(message.action, 16) || "move";
      var eventName = action === "down" ? "mousedown" : action === "up" ? "mouseup" : "mousemove";
      var options = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: view,
        clientX: x,
        clientY: y,
        button: Number(message.button) === 2 ? 2 : 0,
        buttons: action === "down" ? 1 : 0
      };
      var event;
      try {
        event = typeof view.PointerEvent === "function"
          ? new view.PointerEvent(eventName.replace("mouse", "pointer"), Object.assign({ pointerId: 1, pointerType: "mouse", isPrimary: true }, options))
          : new view.MouseEvent(eventName, options);
      } catch (_) {
        event = new view.MouseEvent(eventName, options);
      }
      // A synthetic press does not move focus by itself, so a remote click would
      // never reach a text field. Focus the resolved control first, then dispatch.
      if (action === "down" && typeof target.focus === "function") {
        try {
          target.focus({ preventScroll: true });
        } catch (_) {
          // ignore
        }
      }
      target.dispatchEvent(event);
      return { ok: true, target: target.tagName };
    }

    function wheel(message) {
      var doc = global.document;
      if (!doc) return deny("no-document");
      var width = Math.max(1, global.innerWidth || 1);
      var height = Math.max(1, global.innerHeight || 1);
      var x = Math.round(Math.min(1, Math.max(0, Number(message.x))) * width);
      var y = Math.round(Math.min(1, Math.max(0, Number(message.y))) * height);
      var target = elementAt(x, y);
      if (!target || blockedElement(target)) return deny("blocked-target");
      var view = ownerDocument(target).defaultView || global;
      var deltaY = Math.max(-2000, Math.min(2000, Number(message.deltaY) || 0));
      var deltaX = Math.max(-2000, Math.min(2000, Number(message.deltaX) || 0));
      target.dispatchEvent(new view.WheelEvent("wheel", {
        bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, deltaX: deltaX, deltaY: deltaY
      }));
      return { ok: true };
    }

    function key(message) {
      var doc = global.document;
      if (!doc) return deny("no-document");
      var hotkey = message.key;
      // Browser and OS shortcuts are never forwarded: a remote peer must not be
      // able to close tabs, reload, open menus or reach extension shortcuts.
      if (message.ctrlKey || message.metaKey || message.altKey) return deny("shortcut-blocked");
      if (ALLOWED_KEYS.indexOf(hotkey) === -1) return deny("key-not-allowed");
      var target = doc.activeElement || doc.body;
      if (!target || blockedElement(target)) return deny("blocked-target");
      var action = message.action === "up" ? "keyup" : "keydown";
      var view = ownerDocument(target).defaultView || global;
      target.dispatchEvent(new view.KeyboardEvent(action, {
        key: hotkey,
        code: textOf(message.code, 32) || undefined,
        bubbles: true,
        cancelable: true,
        composed: true,
        shiftKey: !!message.shiftKey
      }));
      return { ok: true };
    }

    function text(message) {
      var doc = global.document;
      if (!doc) return deny("no-document");
      var value = textOf(message.text, 512);
      if (!value) return deny("empty-text");
      var target = doc.activeElement;
      if (!target || blockedElement(target)) return deny("blocked-target");
      var view = ownerDocument(target).defaultView || global;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
        try {
          var start = Number.isFinite(target.selectionStart) ? target.selectionStart : target.value.length;
          var end = Number.isFinite(target.selectionEnd) ? target.selectionEnd : start;
          target.setRangeText(value, start, end, "end");
        } catch (_) {
          target.value = String(target.value || "") + value;
        }
      } else if (target.isContentEditable) {
        if (typeof doc.execCommand === "function") {
          doc.execCommand("insertText", false, value);
        } else {
          return deny("text-insert-unsupported");
        }
      } else {
        return deny("not-editable");
      }
      target.dispatchEvent(new view.InputEvent("input", { bubbles: true, data: value, inputType: "insertText" }));
      return { ok: true };
    }

    return Object.freeze({
      syncServerTime: syncServerTime,
      /** Validates and executes one message. Returns {ok, reason}. */
      apply: function apply(message) {
        var admitted = admit(message);
        if (!admitted.ok) return admitted;
        var kind = textOf(message.kind, 16);
        if (kind === "pointer") return pointer(message);
        if (kind === "wheel") return wheel(message);
        if (kind === "key") return key(message);
        if (kind === "text") return text(message);
        return deny("unknown-kind");
      },
      stats: function stats() {
        return { lastSequence: lastSequence, accepts: accepts, rejects: rejects };
      },
      reset: function reset() {
        lastSequence = 0;
        windowCount = 0;
        windowStartedAt = 0;
      }
    });
  }

  function create() {
    var stream = null;
    var track = null;
    var displaySurface = "";
    var sessionId = "";
    var controlAllowed = false;
    var executor = createInputExecutor();
    var lastReason = "";
    var captureListeners = [];

    function stopCapture() {
      if (track) {
        try {
          track.stop();
        } catch (_) {
          // ignore
        }
      }
      if (stream) {
        try {
          stream.getTracks().forEach(function (item) { item.stop(); });
        } catch (_) {
          // ignore
        }
      }
      captureListeners.forEach(function (listener) { listener(); });
      captureListeners = [];
      stream = null;
      track = null;
      displaySurface = "";
      sessionId = "";
      controlAllowed = false;
      executor.reset();
    }

    function preciseControl() {
      return displaySurface === "browser";
    }

    var adapter = {
      contractVersion: 1,
      deviceType: "webwindows",
      supported: true,

      getCapabilities: function getCapabilities() {
        return {
          view: true,
          control: true,
          preciseControl: preciseControl(),
          displayList: true
        };
      },

      getDisplays: function getDisplays() {
        // getDisplayMedia decides the surface; this list only describes the two
        // honest outcomes so the UI never claims it can capture silently.
        return Promise.resolve([
          { id: "browser-tab", label: "当前 WebWindows 标签页", kind: "browser", precise: true },
          { id: "user-choice", label: "屏幕或窗口（由你在系统对话框中选择）", kind: "system", precise: false }
        ]);
      },

      /** Capture requires a user gesture; the agent calls this from the Accept click. */
      acceptSession: async function acceptSession(options) {
        var settings = options || {};
        if (!(global.isSecureContext === true)) {
          var insecure = new Error("浏览器仅允许在 HTTPS 或 localhost 下共享屏幕。");
          insecure.code = "INSECURE_CONTEXT";
          throw insecure;
        }
        if (!global.navigator?.mediaDevices?.getDisplayMedia) {
          var missing = new Error("当前浏览器不支持屏幕共享接口。");
          missing.code = "CAPTURE_UNSUPPORTED";
          throw missing;
        }
        stopCapture();
        var media;
        try {
          media = await global.navigator.mediaDevices.getDisplayMedia({
            video: { frameRate: { ideal: 15, max: 30 }, width: { max: 1920 }, height: { max: 1080 } },
            audio: false,
            preferCurrentTab: true,
            selfBrowserSurface: "include",
            surfaceSwitching: "exclude",
            monitorTypeSurfaces: "exclude"
          });
        } catch (error) {
          var denied = new Error(error?.name === "NotAllowedError"
            ? "已取消屏幕共享，远程会话未建立。"
            : "无法开始屏幕共享。");
          denied.code = error?.name === "NotAllowedError" ? "PERMISSION_DENIED" : "CAPTURE_FAILED";
          throw denied;
        }
        stream = media;
        track = media.getVideoTracks()[0] || null;
        sessionId = textOf(settings.sessionId, 64);
        var settingsInfo = track && typeof track.getSettings === "function" ? track.getSettings() : {};
        displaySurface = String(settingsInfo.displaySurface || "");
        controlAllowed = preciseControl();
        if (track) {
          track.addEventListener("ended", function () {
            lastReason = "capture-stopped";
            stopCapture();
          });
        }
        return {
          stream: stream,
          displaySurface: displaySurface || "unknown",
          preciseControl: preciseControl(),
          limitation: preciseControl()
            ? ""
            : "共享的不是 WebWindows 标签页，本次会话只能查看，无法精确控制。"
        };
      },

      rejectSession: function rejectSession() {
        return Promise.resolve({ ok: true });
      },

      requestSession: function requestSession() {
        var error = new Error("远程请求由 Remote Center 通过信令服务发起。");
        error.code = "USE_SIGNALING";
        return Promise.reject(error);
      },

      startSession: function startSession(options) {
        var settings = options || {};
        sessionId = textOf(settings.sessionId, 64) || sessionId;
        controlAllowed = !!settings.control && preciseControl();
        if (typeof settings.serverTime === "string") executor.syncServerTime(settings.serverTime);
        return { ok: true, sessionId: sessionId, controlAllowed: controlAllowed };
      },

      stopSession: function stopSession(reason) {
        lastReason = reason || "stopped";
        stopCapture();
        return { ok: true };
      },

      onCaptureEnded: function onCaptureEnded(listener) {
        if (typeof listener === "function") captureListeners.push(listener);
      },

      setControlAllowed: function setControlAllowed(value) {
        controlAllowed = !!value && preciseControl();
        return controlAllowed;
      },

      syncServerTime: function syncServerTime(iso) {
        executor.syncServerTime(iso);
      },

      /** Executes one remote input message after local replay/rate checks. */
      sendInput: function sendInput(message) {
        if (!controlAllowed) return { ok: false, reason: "control-not-granted" };
        if (!stream) return { ok: false, reason: "not-capturing" };
        return executor.apply(message);
      },

      getConnectionState: function getConnectionState() {
        return {
          supported: true,
          capturing: !!stream,
          sessionId: sessionId,
          displaySurface: displaySurface || "",
          preciseControl: preciseControl(),
          controlAllowed: controlAllowed,
          lastReason: lastReason,
          input: executor.stats()
        };
      }
    };

    return Object.freeze(adapter);
  }

  global.WebWindows = global.WebWindows || {};
  global.WebWindows.remoteWebWindowsAdapter = Object.freeze({
    version: 1,
    create: create,
    createInputExecutor: createInputExecutor,
    allowedKeys: Object.freeze(ALLOWED_KEYS.slice()),
    maxInputRatePerSecond: MAX_INPUT_RATE_PER_SECOND,
    maxClockSkewMs: MAX_CLOCK_SKEW_MS
  });
})(typeof window !== "undefined" ? window : globalThis);
