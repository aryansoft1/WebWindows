// WebWindows Remote Center - viewer surface (phase 1).
//
// Renders the remote video, forwards validated pointer/wheel/key/text input over
// the session data channel and states the control state honestly. It never
// renders remote HTML, never evaluates remote code and never blocks the local
// user from stopping the session.
(function installWebWindowsRemoteViewer(global) {
  "use strict";

  if (global.WebWindows?.remoteViewer?.version === 1) return;

  var MOVE_INTERVAL_MS = 40;

  function clamp01(value) {
    if (!Number.isFinite(value)) return 0;
    return Math.min(1, Math.max(0, value));
  }

  function contentBox(video) {
    var rect = video.getBoundingClientRect();
    var naturalWidth = video.videoWidth || 16;
    var naturalHeight = video.videoHeight || 9;
    var scale = Math.min(rect.width / naturalWidth, rect.height / naturalHeight);
    var width = naturalWidth * scale;
    var height = naturalHeight * scale;
    return {
      left: rect.left + (rect.width - width) / 2,
      top: rect.top + (rect.height - height) / 2,
      width: width || rect.width || 1,
      height: height || rect.height || 1
    };
  }

  function mount(container, options) {
    var settings = options || {};
    if (!container) throw new Error("远程查看容器不可用。");

    var state = {
      control: false,
      connection: "connecting",
      status: "",
      stream: null,
      destroyed: false,
      lastMoveAt: 0,
      pendingMove: null
    };

    container.classList.add("ww-remote-viewer");
    container.innerHTML =
      '<div class="ww-remote-viewer-toolbar">' +
      '<span class="ww-remote-viewer-title" data-remote-title></span>' +
      '<span class="ww-remote-viewer-badge" data-remote-badge>连接中</span>' +
      '<span class="ww-remote-viewer-spacer"></span>' +
      '<input class="ww-remote-viewer-ime" data-remote-ime type="text" inputmode="text" autocomplete="off" ' +
      'spellcheck="false" placeholder="远程输入" aria-label="发送到远程设备的文字">' +
      '<button type="button" class="ww-remote-viewer-btn" data-remote-escalate hidden>申请控制</button>' +
      '<button type="button" class="ww-remote-viewer-btn ww-remote-viewer-btn-danger" data-remote-disconnect>断开</button>' +
      '</div>' +
      '<div class="ww-remote-viewer-stage">' +
      '<video class="ww-remote-viewer-video" data-remote-video autoplay muted playsinline></video>' +
      '<div class="ww-remote-viewer-overlay" data-remote-overlay>正在建立远程连接…</div>' +
      '</div>';

    var elements = {
      toolbar: container.querySelector(".ww-remote-viewer-toolbar"),
      title: container.querySelector("[data-remote-title]"),
      badge: container.querySelector("[data-remote-badge]"),
      ime: container.querySelector("[data-remote-ime]"),
      escalate: container.querySelector("[data-remote-escalate]"),
      disconnect: container.querySelector("[data-remote-disconnect]"),
      stage: container.querySelector(".ww-remote-viewer-stage"),
      video: container.querySelector("[data-remote-video]"),
      overlay: container.querySelector("[data-remote-overlay]")
    };

    var title = settings.deviceName || "远程设备";
    elements.title.textContent = title;
    elements.video.tabIndex = 0;

    function emitInput(input) {
      if (state.destroyed || !state.control) return false;
      if (typeof settings.onInput !== "function") return false;
      return settings.onInput(Object.assign({ t: "input" }, input));
    }

    function setBadge(text, tone) {
      elements.badge.textContent = text;
      elements.badge.dataset.tone = tone || "";
    }

    function render() {
      var control = state.control;
      elements.ime.disabled = !control;
      elements.video.classList.toggle("is-controllable", control);
      elements.escalate.hidden = control || settings.grantedScope === "control";
      if (state.status) {
        elements.overlay.textContent = state.status;
        elements.overlay.hidden = !state.status;
      } else if (state.connection === "connecting") {
        elements.overlay.textContent = "正在建立远程连接…";
        elements.overlay.hidden = false;
      } else if (!state.control) {
        elements.overlay.textContent = "仅查看模式：输入不会发送到远程设备。";
        elements.overlay.hidden = false;
      } else {
        elements.overlay.hidden = true;
      }
      setBadge(control ? "可控" : "仅查看", control ? "control" : "view");
    }

    function pointerCoords(event) {
      var box = contentBox(elements.video);
      return {
        x: clamp01((event.clientX - box.left) / box.width),
        y: clamp01((event.clientY - box.top) / box.height)
      };
    }

    function onPointerDown(event) {
      if (!state.control) return;
      if (event.button === 2) return;
      var point = pointerCoords(event);
      elements.video.setPointerCapture?.(event.pointerId);
      emitInput({ kind: "pointer", action: "down", x: point.x, y: point.y, button: event.button });
      event.preventDefault();
    }

    function onPointerUp(event) {
      if (!state.control) return;
      var point = pointerCoords(event);
      emitInput({ kind: "pointer", action: "up", x: point.x, y: point.y, button: event.button });
      try {
        elements.video.releasePointerCapture?.(event.pointerId);
      } catch (_) {
        // ignore
      }
      event.preventDefault();
    }

    function onPointerMove(event) {
      if (!state.control) return;
      var now = Date.now();
      if (now - state.lastMoveAt < MOVE_INTERVAL_MS) {
        state.pendingMove = event;
        return;
      }
      state.lastMoveAt = now;
      state.pendingMove = null;
      var point = pointerCoords(event);
      emitInput({ kind: "pointer", action: "move", x: point.x, y: point.y });
    }

    function onWheel(event) {
      if (!state.control) return;
      var point = pointerCoords(event);
      emitInput({ kind: "wheel", x: point.x, y: point.y, deltaX: event.deltaX, deltaY: event.deltaY });
      event.preventDefault();
    }

    function forwardKey(event, allowText) {
      if (!state.control) return;
      var handled = ["Enter", "Tab", "Backspace", "Delete", "Escape", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"].indexOf(event.key) !== -1;
      if (handled) {
        emitInput({
          kind: "key",
          action: event.type === "keyup" ? "up" : "down",
          key: event.key,
          code: event.code,
          shiftKey: event.shiftKey,
          ctrlKey: event.ctrlKey,
          altKey: event.altKey,
          metaKey: event.metaKey
        });
        event.preventDefault();
        return;
      }
      if (allowText && event.key && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        emitInput({ kind: "text", text: event.key });
        event.preventDefault();
      }
    }

    function onImeInput(event) {
      if (!state.control) return;
      var text = String(event.target.value || "");
      if (!text) return;
      emitInput({ kind: "text", text: text });
      event.target.value = "";
    }

    var moveTimer = global.setInterval(function () {
      if (!state.pendingMove) return;
      var event = state.pendingMove;
      state.pendingMove = null;
      state.lastMoveAt = Date.now();
      var point = pointerCoords(event);
      emitInput({ kind: "pointer", action: "move", x: point.x, y: point.y });
    }, MOVE_INTERVAL_MS);

    elements.video.addEventListener("pointerdown", onPointerDown);
    elements.video.addEventListener("pointerup", onPointerUp);
    elements.video.addEventListener("pointermove", onPointerMove);
    elements.video.addEventListener("wheel", onWheel, { passive: false });
    elements.video.addEventListener("keydown", function (event) { forwardKey(event, true); });
    elements.video.addEventListener("keyup", function (event) { forwardKey(event, false); });
    elements.video.addEventListener("contextmenu", function (event) { if (state.control) event.preventDefault(); });
    elements.ime.addEventListener("keydown", function (event) { forwardKey(event, false); });
    elements.ime.addEventListener("input", onImeInput);
    elements.disconnect?.addEventListener("click", function () {
      if (typeof settings.onDisconnect === "function") settings.onDisconnect();
    });
    elements.escalate?.addEventListener("click", function () {
      if (typeof settings.onEscalate === "function") settings.onEscalate();
      state.status = "已申请控制权限，等待对方确认。";
      render();
    });

    render();

    return Object.freeze({
      setStream: function setStream(stream) {
        if (state.destroyed || !stream) return;
        state.stream = stream;
        elements.video.srcObject = stream;
        var play = elements.video.play?.();
        if (play && typeof play.catch === "function") play.catch(function () {});
        state.connection = "connected";
        state.status = "";
        render();
      },
      setControl: function setControl(enabled) {
        state.control = !!enabled;
        render();
      },
      setStatus: function setStatus(message) {
        state.status = String(message || "");
        render();
      },
      setConnectionState: function setConnectionState(connectionState) {
        state.connection = String(connectionState || "");
        if (connectionState === "connecting" || connectionState === "new") {
          state.status = "正在建立远程连接…";
        } else if (connectionState === "failed" || connectionState === "disconnected") {
          state.status = "远程连接中断，正在等待恢复或结束。";
        } else if (connectionState === "connected") {
          state.status = "";
        }
        render();
      },
      unmount: function unmount() {
        if (state.destroyed) return;
        state.destroyed = true;
        global.clearInterval(moveTimer);
        elements.video.removeEventListener("pointerdown", onPointerDown);
        elements.video.removeEventListener("pointerup", onPointerUp);
        elements.video.removeEventListener("pointermove", onPointerMove);
        elements.video.removeEventListener("wheel", onWheel);
        try {
          elements.video.srcObject = null;
        } catch (_) {
          // ignore
        }
        container.classList.remove("ww-remote-viewer");
        container.innerHTML = '<div class="ww-remote-viewer-ended">远程会话已结束。</div>';
      }
    });
  }

  global.WebWindows = global.WebWindows || {};
  global.WebWindows.remoteViewer = Object.freeze({ version: 1, mount: mount });
})(typeof window !== "undefined" ? window : globalThis);
