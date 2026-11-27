// WebWindows Remote Center - host agent (phase 1).
//
// Runs in the top-level WebWindows desktop document, which is the only place
// where screen capture and input injection are meaningful. The Remote Center app
// runs inside an iframe and talks to this agent through window.WebWindows.remote.
//
// Rules kept here:
//   * nothing is captured or advertised until the owner switches remote on;
//   * every session shows a visible banner while it is live;
//   * a silent disconnect, an expiry, a revoke or a closed tab always tears the
//     transport down instead of leaving a stale window;
//   * only one browser tab per profile runs the loops (leader lease), so a device
//     never appears twice and duplicate connections are impossible.
(function installWebWindowsRemoteAgent(global) {
  "use strict";

  if (global.WebWindows?.remote?.version === 1) return;

  var ENABLED_KEY = "webwindows.remote.enabled";
  var LEADER_KEY = "webwindows.remote.leader";
  var LEADER_TTL_MS = 9000;
  var LEADER_RENEW_MS = 3000;
  var HEARTBEAT_MS = 15000;
  var SIGNAL_POLL_MS = 1000;
  var SESSION_POLL_ACTIVE_MS = 1200;
  var SESSION_POLL_IDLE_MS = 4000;
  var MAX_EVENT_LOG = 40;

  var listeners = new Map();
  var state = {
    started: false,
    ready: false,
    authRequired: false,
    enabled: false,
    leader: false,
    registering: false,
    userId: 0,
    deviceId: "",
    deviceName: "",
    deviceType: "webwindows",
    registered: false,
    ownDevices: [],
    grantedDevices: [],
    outgoingGrants: [],
    sessions: [],
    iceServers: [],
    serverTime: "",
    clockOffset: 0,
    lastError: null,
    lastSyncAt: 0,
    adapter: null,
    adapterState: null,
    events: []
  };
  var runtimes = new Map();
  var timers = { heartbeat: 0, sessions: 0, leader: 0, lease: 0 };
  var inviteSessionId = "";
  var hostUi = null;

  function sdk() {
    return global.WebWindows?.remoteSdk || null;
  }

  function storageGet(key) {
    try {
      return global.localStorage ? global.localStorage.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, value);
    } catch (_) {
      // ignore
    }
  }

  function storageRemove(key) {
    try {
      if (global.localStorage) global.localStorage.removeItem(key);
    } catch (_) {
      // ignore
    }
  }

  function emit(type, detail) {
    var handlers = listeners.get(type);
    if (handlers) {
      handlers.slice().forEach(function (handler) {
        try {
          handler(detail);
        } catch (error) {
          console.error("[RemoteAgent]", error);
        }
      });
    }
    if (type !== "status") emit("status", getStatus());
  }

  function logEvent(type, message) {
    state.events.unshift({ at: Date.now(), type: type, message: String(message || "") });
    if (state.events.length > MAX_EVENT_LOG) state.events.length = MAX_EVENT_LOG;
  }

  function ensureAdapter() {
    if (state.adapter) return state.adapter;
    var factory = global.WebWindows?.remoteAdapter;
    if (!factory) return null;
    state.adapter = factory.createForDeviceType("webwindows");
    state.adapterState = state.adapter.supported
      ? { supported: true, deviceType: "webwindows" }
      : state.adapter.unsupported;
    return state.adapter;
  }

  function tabId() {
    var key = "webwindows.remote.tab";
    try {
      var existing = global.sessionStorage?.getItem(key);
      if (existing) return existing;
      var created = "tab-" + Math.random().toString(36).slice(2, 10) + "-" + Date.now().toString(36);
      global.sessionStorage?.setItem(key, created);
      return created;
    } catch (_) {
      return "tab-fallback";
    }
  }

  var myTabId = tabId();

  function readLease() {
    var raw = storageGet(LEADER_KEY);
    if (!raw) return null;
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.at !== "number" || !parsed.tab) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function renewLease() {
    var lease = readLease();
    var now = Date.now();
    var mine = lease && lease.tab === myTabId;
    var stale = !lease || now - lease.at > LEADER_TTL_MS;
    if (mine || stale) {
      storageSet(LEADER_KEY, JSON.stringify({ tab: myTabId, at: now }));
      if (!state.leader) {
        state.leader = true;
        startLoops();
        emit("status");
      }
      return true;
    }
    if (state.leader) {
      state.leader = false;
      stopLoops();
      emit("status");
    }
    return false;
  }

  function releaseLease() {
    var lease = readLease();
    if (lease && lease.tab === myTabId) storageRemove(LEADER_KEY);
  }

  function startLoops() {
    if (!state.leader) return;
    if (!timers.sessions) timers.sessions = global.setInterval(function () { void syncNow(); }, SESSION_POLL_IDLE_MS);
    if (!timers.heartbeat) timers.heartbeat = global.setInterval(function () { void heartbeat(); }, HEARTBEAT_MS);
  }

  function stopLoops() {
    if (timers.sessions) global.clearInterval(timers.sessions);
    if (timers.heartbeat) global.clearInterval(timers.heartbeat);
    timers.sessions = 0;
    timers.heartbeat = 0;
  }

  function scheduleSessions(delay) {
    if (!state.leader) return;
    if (timers.sessions) global.clearInterval(timers.sessions);
    timers.sessions = global.setInterval(function () { void syncNow(); }, delay);
  }

  function applyServerTime(serverTime) {
    var parsed = Date.parse(String(serverTime || ""));
    if (Number.isFinite(parsed)) {
      state.serverTime = String(serverTime);
      state.clockOffset = parsed - Date.now();
      if (state.adapter && typeof state.adapter.syncServerTime === "function") {
        state.adapter.syncServerTime(state.serverTime);
      }
    }
  }

  function nowForServer() {
    return Date.now() + state.clockOffset;
  }

  async function register() {
    var api = sdk();
    if (!api) throw new Error("Remote SDK 未加载。");
    state.registering = true;
    emit("status");
    try {
      var capabilities = ensureAdapter()?.getCapabilities?.() || { view: true, control: false };
      var payload = await api.register({
        deviceType: "webwindows",
        deviceName: state.deviceName || api.detectPlatformName(),
        capabilities: capabilities,
        remoteEnabled: state.enabled
      });
      state.deviceId = payload.device?.deviceId || api.ensureDeviceId();
      state.deviceName = payload.device?.deviceName || state.deviceName;
      state.userId = Number(payload.device?.ownerId) || 0;
      state.registered = true;
      state.authRequired = false;
      state.lastError = null;
      applyServerTime(payload.serverTime);
      emit("status");
      return payload;
    } catch (error) {
      state.registered = false;
      state.lastError = { code: error.code || "REGISTER_FAILED", message: error.message };
      if (error.status === 401) state.authRequired = true;
      logEvent("error", error.message);
      emit("status");
      throw error;
    } finally {
      state.registering = false;
    }
  }

  async function heartbeat() {
    var api = sdk();
    if (!api || !state.registered) return;
    try {
      var payload = await api.heartbeat({ remoteEnabled: state.enabled });
      applyServerTime(payload.serverTime);
      state.lastError = null;
    } catch (error) {
      state.lastError = { code: error.code || "HEARTBEAT_FAILED", message: error.message };
      if (error.code === "DEVICE_NOT_REGISTERED" || error.code === "DEVICE_REVOKED") {
        state.registered = false;
        state.enabled = false;
        storageSet(ENABLED_KEY, "0");
      }
      logEvent("error", error.message);
    }
    emit("status");
  }

  function sessionRole(session) {
    return Number(session.requesterUserId) === state.userId ? "requester" : "target";
  }

  function openSessions() {
    return state.sessions.filter(function (session) {
      return session.state === "requested" || session.state === "authorized" || session.state === "active";
    });
  }

  async function syncNow(options) {
    var settings = options || {};
    var api = sdk();
    if (!api || !state.leader) return null;
    if (!state.ready && !settings.force) return null;
    try {
      var payload = await api.fetchSessions();
      applyServerTime(payload.serverTime);
      state.iceServers = Array.isArray(payload.iceServers) ? payload.iceServers : [];
      state.sessions = Array.isArray(payload.sessions) ? payload.sessions : [];
      state.lastSyncAt = Date.now();
      state.lastError = null;
      await reconcile();
      if (settings.withDevices) await refreshDevices();
      var hasWork = openSessions().length > 0;
      scheduleSessions(hasWork ? SESSION_POLL_ACTIVE_MS : SESSION_POLL_IDLE_MS);
      emit("status");
      return payload;
    } catch (error) {
      state.lastError = { code: error.code || "SYNC_FAILED", message: error.message };
      if (error.status === 401) state.authRequired = true;
      logEvent("error", error.message);
      emit("status");
      return null;
    }
  }

  async function refreshDevices() {
    var api = sdk();
    if (!api) return;
    try {
      var payload = await api.fetchDevices();
      state.ownDevices = Array.isArray(payload.ownDevices) ? payload.ownDevices : [];
      state.grantedDevices = Array.isArray(payload.grantedDevices) ? payload.grantedDevices : [];
      state.outgoingGrants = Array.isArray(payload.outgoingGrants) ? payload.outgoingGrants : [];
      applyServerTime(payload.serverTime);
    } catch (error) {
      state.lastError = { code: error.code || "DEVICES_FAILED", message: error.message };
    }
    emit("status");
  }

  /** Reacts to server state: start, stop and surface sessions. */
  async function reconcile() {
    var seen = new Set();
    for (var index = 0; index < state.sessions.length; index += 1) {
      var session = state.sessions[index];
      seen.add(session.sessionId);
      var role = sessionRole(session);
      if (role === "target") {
        if (session.state === "requested") {
          if (inviteSessionId !== session.sessionId) {
            inviteSessionId = session.sessionId;
            showInvite(session);
          }
          continue;
        }
        if (session.state === "authorized" || session.state === "active") {
          // The captured stream only exists in the tab that accepted. If this tab
          // has no runtime, the session cannot continue and must end explicitly.
          if (!runtimes.has(session.sessionId)) {
            void endSession(session.sessionId, "target-reload");
            continue;
          }
        }
      }
      if (role === "requester") {
        if (session.state === "authorized" && !runtimes.has(session.sessionId)) {
          void startControllerRuntime(session);
        }
        if (session.state === "active" && !runtimes.has(session.sessionId)) {
          void endSession(session.sessionId, "requester-reload");
          continue;
        }
      }
      if (session.state === "ended" || session.state === "expired" || session.state === "rejected") {
        teardownRuntime(session.sessionId, session.endReason || session.state);
      }
    }
    runtimes.forEach(function (runtime, sessionId) {
      if (!seen.has(sessionId)) teardownRuntime(sessionId, "session-removed");
    });
  }

  function teardownRuntime(sessionId, reason) {
    var runtime = runtimes.get(sessionId);
    if (!runtime) return;
    runtimes.delete(sessionId);
    if (runtime.signalTimer) global.clearInterval(runtime.signalTimer);
    if (runtime.transport) {
      try {
        runtime.transport.close(reason || "teardown");
      } catch (_) {
        // ignore
      }
    }
    if (runtime.viewer) {
      try {
        runtime.viewer.unmount();
      } catch (_) {
        // ignore
      }
    }
    if (runtime.closeWindowId) closeWindow(runtime.closeWindowId);
    if (runtime.role === "target") {
      try {
        state.adapter?.stopSession?.(reason || "teardown");
      } catch (_) {
        // ignore
      }
    }
    if (inviteSessionId === sessionId) {
      inviteSessionId = "";
      hideInvite();
    }
    updateBanner();
    emit("session", { sessionId: sessionId, state: "closed", reason: reason || "" });
  }

  function closeWindow(id) {
    var element = global.document?.getElementById("win-" + id);
    if (!element) return;
    var closeButton = element.querySelector(".window-header .buttons .button.close");
    if (closeButton) {
      closeButton.click();
    } else if (element.parentElement) {
      element.parentElement.removeChild(element);
    }
  }

  function signalSender(runtime) {
    return async function send(signal) {
      var api = sdk();
      if (!api) return;
      runtime.signalSeq = (runtime.signalSeq || 0) + 1;
      await api.postSignal({
        sessionId: runtime.sessionId,
        kind: signal.kind,
        seq: runtime.signalSeq,
        payload: signal.payload
      });
    };
  }

  function startSignalPolling(runtime) {
    if (runtime.signalTimer) return;
    var busy = false;
    async function tick() {
      if (busy || !runtimes.has(runtime.sessionId)) return;
      busy = true;
      try {
        var payload = await sdk().pollSignal({ sessionId: runtime.sessionId, since: runtime.cursor || 0 });
        applyServerTime(payload.serverTime);
        var messages = Array.isArray(payload.messages) ? payload.messages : [];
        if (typeof payload.cursor === "number") runtime.cursor = payload.cursor;
        for (var index = 0; index < messages.length; index += 1) {
          var message = messages[index];
          if (message.kind === "bye") {
            teardownRuntime(runtime.sessionId, "peer-bye");
            return;
          }
          if (runtime.transport) {
            try {
              await runtime.transport.handleSignal(message);
            } catch (error) {
              logEvent("error", "信令处理失败：" + error.message);
            }
          }
        }
        var sessionState = payload.session?.state || "";
        if (sessionState === "ended" || sessionState === "expired" || sessionState === "rejected") {
          teardownRuntime(runtime.sessionId, sessionState);
        }
      } catch (error) {
        if (error.code === "SESSION_NOT_OPEN" || error.code === "SESSION_NOT_FOUND" || error.status === 409 || error.status === 404) {
          teardownRuntime(runtime.sessionId, error.code);
        }
      } finally {
        busy = false;
      }
    }
    runtime.signalTimer = global.setInterval(function () { void tick(); }, SIGNAL_POLL_MS);
    void tick();
  }

  function startControllerRuntime(session) {
    ensureAdapter();
    return Promise.resolve().then(function () {
      if (runtimes.has(session.sessionId)) return null;
      var viewerSession = {
        sessionId: session.sessionId,
        role: "requester",
        session: session,
        cursor: 0,
        controlReady: false,
        controlToken: "",
        inputSeq: 0,
        activated: false,
        pendingStream: null
      };
      runtimes.set(session.sessionId, viewerSession);

      viewerSession.transport = global.WebWindows.remoteTransport.create({
        role: "requester",
        sessionId: session.sessionId,
        iceServers: state.iceServers,
        sendSignal: signalSender(viewerSession),
        onTrack: function (stream) {
          if (!stream) return;
          viewerSession.stream = stream;
          if (viewerSession.viewer) viewerSession.viewer.setStream(stream);
          else viewerSession.pendingStream = stream;
        },
        onState: function (info) {
          if (info.state === "closed") return;
          if (info.state === "failed") {
            logEvent("error", "远程连接中断。");
          }
          if (viewerSession.viewer) viewerSession.viewer.setConnectionState(info.state);
        },
        onDataOpen: function () {
          void beginControlHandshake(viewerSession);
        },
        onData: function (message) {
          handleControllerData(viewerSession, message);
        }
      });

      openViewerWindow(viewerSession);
      startSignalPolling(viewerSession);
      emit("session", { sessionId: session.sessionId, state: "connecting" });
      return viewerSession;
    });
  }

  async function beginControlHandshake(runtime) {
    var granted = String(runtime.session?.grantedScope || "") === "control";
    if (!granted) {
      runtime.controlReady = false;
      if (runtime.viewer) runtime.viewer.setControl(false);
      return;
    }
    try {
      var token = await sdk().issueControlToken(runtime.sessionId);
      runtime.controlToken = token.token || "";
      applyServerTime(token.serverTime);
      var sent = runtime.transport.sendData({
        t: "hello",
        sessionId: runtime.sessionId,
        token: runtime.controlToken,
        protocol: 1
      });
      if (!sent) {
        runtime.controlReady = false;
        if (runtime.viewer) runtime.viewer.setControl(false);
      }
    } catch (error) {
      runtime.controlReady = false;
      if (runtime.viewer) runtime.viewer.setControl(false);
      logEvent("error", "控制授权不可用：" + error.message);
    }
  }

  function handleControllerData(runtime, message) {
    if (!message || message.t !== "ready") return;
    runtime.controlReady = message.control === true;
    if (runtime.viewer) runtime.viewer.setControl(runtime.controlReady);
    if (runtime.controlReady) logEvent("session", "已获得控制权限。");
  }

  function openViewerWindow(runtime) {
    var windowId = "ww-remote-viewer-" + runtime.sessionId.slice(0, 8);
    runtime.closeWindowId = windowId;
    var title = (runtime.session.targetDeviceName || "远程设备") + " · 远程会话";
    if (typeof global.openWindow === "function") {
      try {
        global.openWindow(windowId, title, "", "assets/icons/remote-center.svg", false, "", "1060px", "660px");
      } catch (error) {
        logEvent("error", "无法打开远程窗口：" + error.message);
      }
    }
    var host = global.document?.getElementById("win-" + windowId)?.querySelector(".window-content");
    if (!host) {
      logEvent("error", "远程窗口不可用，已转为仅会话模式。");
      return;
    }
    var mount = global.WebWindows?.remoteViewer?.mount;
    if (typeof mount !== "function") {
      host.textContent = "远程查看组件未加载。";
      return;
    }
    runtime.viewer = mount(host, {
      sessionId: runtime.sessionId,
      deviceName: runtime.session.targetDeviceName || "",
      grantedScope: runtime.session.grantedScope || runtime.session.requestedScope || "view",
      onInput: function (input) {
        sendRemoteInput(runtime, input);
      },
      onDisconnect: function () {
        void endSession(runtime.sessionId, "ended-by-user");
      },
      onEscalate: function () {
        void escalate(runtime.sessionId);
      },
      onClose: function () {
        void endSession(runtime.sessionId, "viewer-closed");
      }
    });
    if (runtime.stream) runtime.viewer.setStream(runtime.stream);
    else if (runtime.pendingStream) runtime.viewer.setStream(runtime.pendingStream);
  }

  function sendRemoteInput(runtime, input) {
    if (!runtime || !runtime.transport || !runtime.controlReady) return false;
    runtime.inputSeq += 1;
    return runtime.transport.sendData(Object.assign({}, input, {
      seq: runtime.inputSeq,
      ts: nowForServer()
    }));
  }

  /** Target side: accepts, captures, then offers. Capture stays inside the click. */
  async function acceptIncoming(sessionId) {
    var api = sdk();
    if (!api) throw new Error("Remote SDK 未加载。");
    var session = state.sessions.find(function (item) { return item.sessionId === sessionId; });
    if (!session) throw new Error("会话不存在或已失效。");
    var adapter = ensureAdapter();
    if (!adapter || !adapter.supported) {
      throw new Error("当前浏览器无法共享屏幕，已拒绝该会话。");
    }
    if (runtimes.has(sessionId)) return { ok: true, existing: true };

    var capture = await adapter.acceptSession({ sessionId: sessionId });
    var runtime = {
      sessionId: sessionId,
      role: "target",
      session: session,
      cursor: 0,
      controlAllowed: capture.preciseControl === true,
      verification: "pending"
    };
    // Register before the server flips the session to authorized, otherwise the
    // next poll would see an authorized target session without a runtime and end it.
    runtimes.set(sessionId, runtime);

    var accepted;
    try {
      accepted = await api.respond({ sessionId: sessionId, decision: "accept", scope: session.requestedScope });
    } catch (error) {
      runtimes.delete(sessionId);
      adapter.stopSession("accept-failed");
      throw error;
    }
    hideInvite();
    inviteSessionId = "";
    runtime.session = accepted.session || session;
    runtime.runtimeLimitation = capture.limitation || "";

    if (typeof adapter.onCaptureEnded === "function") {
      adapter.onCaptureEnded(function () {
        void endSession(sessionId, "capture-stopped");
      });
    }

    runtime.transport = global.WebWindows.remoteTransport.create({
      role: "target",
      sessionId: sessionId,
      iceServers: state.iceServers,
      sendSignal: signalSender(runtime),
      onDataOpen: function () {
        logEvent("session", "数据通道已建立。");
      },
      onData: function (message) {
        void handleTargetData(runtime, message);
      },
      onState: function (info) {
        if (info.state === "closed") return;
        runtime.peerState = info.state;
        updateBanner();
      }
    });
    runtime.transport.setStream(capture.stream);
    adapter.startSession({
      sessionId: sessionId,
      control: capture.preciseControl === true,
      serverTime: state.serverTime
    });
    await runtime.transport.start();
    startSignalPolling(runtime);
    updateBanner();
    emit("session", { sessionId: sessionId, state: "sharing" });
    return { ok: true, preciseControl: capture.preciseControl === true, limitation: capture.limitation || "" };
  }

  async function handleTargetData(runtime, message) {
    if (!message) return;
    if (message.t === "hello") {
      if (String(message.sessionId || "") !== runtime.sessionId || typeof message.token !== "string") {
        runtime.transport.sendData({ t: "ready", control: false, reason: "invalid-handshake" });
        return;
      }
      try {
        var verification = await sdk().verifyControlToken({ sessionId: runtime.sessionId, token: message.token });
        applyServerTime(verification.serverTime);
        var allowed = verification.valid === true && runtime.controlAllowed === true;
        runtime.verification = verification.valid === true ? "valid" : "rejected";
        var effective = state.adapter?.setControlAllowed?.(allowed) === true;
        if (effective) {
          runtime.transport.sendData({ t: "ready", control: true });
          logEvent("session", "已授予远程控制。");
        } else {
          runtime.transport.sendData({
            t: "ready",
            control: false,
            reason: runtime.controlAllowed ? "token-rejected" : "view-only"
          });
        }
        updateBanner();
        emit("session", { sessionId: runtime.sessionId, state: effective ? "controlled" : "viewed" });
      } catch (error) {
        runtime.transport.sendData({ t: "ready", control: false, reason: "verify-failed" });
      }
      return;
    }

    if (message.t === "input") {
      var result = state.adapter?.sendInput?.(message) || { ok: false, reason: "adapter-unavailable" };
      if (!result.ok) {
        logEvent("input-rejected", result.reason);
        if (result.reason === "replay" || result.reason === "clock-skew") {
          emit("session", { sessionId: runtime.sessionId, state: "input-rejected", reason: result.reason });
        }
      }
      return;
    }
  }

  async function respondIncoming(sessionId, decision) {
    var api = sdk();
    if (!api) throw new Error("Remote SDK 未加载。");
    if (decision === "accept") return acceptIncoming(sessionId);
    await api.respond({ sessionId: sessionId, decision: "reject" });
    hideInvite();
    inviteSessionId = "";
    emit("status");
    return { ok: true };
  }

  async function endSession(sessionId, reason) {
    var api = sdk();
    teardownRuntime(sessionId, reason || "ended-by-user");
    if (!api) return;
    try {
      await api.endSession(sessionId, reason || "ended-by-user");
    } catch (_) {
      // The server may already have ended it; local teardown is what matters.
    }
    void syncNow({ force: true });
  }

  async function requestSession(options) {
    var api = sdk();
    if (!api) throw new Error("Remote SDK 未加载。");
    if (!state.enabled) throw new Error("请先在本设备开启远程控制。");
    var payload = await api.requestSession({
      targetDeviceId: options.targetDeviceId,
      scope: options.scope === "control" ? "control" : "view"
    });
    logEvent("session", "已发送远程请求。");
    await syncNow({ force: true });
    return payload;
  }

  async function escalate(sessionId) {
    var api = sdk();
    if (!api) throw new Error("Remote SDK 未加载。");
    await api.escalate(sessionId);
    if (runtimes.has(sessionId) && runtimes.get(sessionId).viewer) {
      runtimes.get(sessionId).viewer.setStatus("已申请控制权限，等待对方确认。");
    }
    await syncNow({ force: true });
    return { ok: true };
  }

  async function respondControl(sessionId, decision) {
    var api = sdk();
    if (!api) throw new Error("Remote SDK 未加载。");
    await api.respondControl({ sessionId: sessionId, decision: decision });
    var runtime = runtimes.get(sessionId);
    if (runtime && decision === "accept" && runtime.controlAllowed) {
      state.adapter?.setControlAllowed?.(true);
    }
    await syncNow({ force: true });
    return { ok: true };
  }

  async function setEnabled(enabled) {
    var next = !!enabled;
    storageSet(ENABLED_KEY, next ? "1" : "0");
    state.enabled = next;
    emit("status");
    if (!state.leader) {
      // Another tab owns the registration; it applies the change through the
      // storage event instead of registering the same device twice.
      return { ok: true, delegated: true, enabled: next };
    }
    if (!state.registered) {
      await register();
    } else {
      await heartbeat();
    }
    if (!next) {
      var open = openSessions();
      for (var index = 0; index < open.length; index += 1) {
        await endSession(open[index].sessionId, "remote-disabled");
      }
    }
    await refreshDevices();
    emit("status");
    return { ok: true, enabled: next };
  }

  async function revokeDevice() {
    var api = sdk();
    if (!api) throw new Error("Remote SDK 未加载。");
    await api.revokeDevice(api.ensureDeviceId());
    var open = openSessions();
    for (var index = 0; index < open.length; index += 1) {
      teardownRuntime(open[index].sessionId, "device-revoked");
    }
    state.enabled = false;
    state.registered = false;
    storageSet(ENABLED_KEY, "0");
    var created = api.resetDeviceId();
    state.deviceId = created;
    emit("status");
    return { ok: true };
  }

  function getStatus() {
    var adapterState = state.adapterState || (ensureAdapter(), state.adapterState);
    return {
      version: 1,
      ready: state.ready,
      authRequired: state.authRequired,
      enabled: state.enabled,
      leader: state.leader,
      userId: state.userId,
      deviceId: state.deviceId || sdk()?.ensureDeviceId?.() || "",
      deviceName: state.deviceName || "",
      deviceType: state.deviceType,
      registered: state.registered,
      adapter: adapterState || { supported: false, reason: "agent_not_available" },
      capabilities: state.adapter?.getCapabilities?.() || { view: false, control: false, preciseControl: false, displayList: false },
      connection: state.adapter?.getConnectionState?.() || { supported: false },
      devices: {
        own: state.ownDevices,
        granted: state.grantedDevices,
        outgoingGrants: state.outgoingGrants
      },
      sessions: state.sessions,
      openSessions: openSessions(),
      iceServers: state.iceServers,
      serverTime: state.serverTime,
      lastSyncAt: state.lastSyncAt,
      lastError: state.lastError,
      events: state.events.slice(0, 12)
    };
  }

  // ---- host UI: invite prompt + live banner -------------------------------

  function ensureHostUi() {
    if (hostUi || !global.document) return hostUi;
    var banner = global.document.createElement("div");
    banner.className = "ww-remote-banner";
    banner.id = "ww-remote-banner";
    banner.hidden = true;
    banner.innerHTML = '<span class="ww-remote-banner-dot" aria-hidden="true"></span>' +
      '<span class="ww-remote-banner-text" id="ww-remote-banner-text"></span>' +
      '<button type="button" class="ww-remote-banner-stop" id="ww-remote-banner-stop">停止</button>';
    global.document.body.appendChild(banner);

    var invite = global.document.createElement("div");
    invite.className = "ww-remote-invite";
    invite.id = "ww-remote-invite";
    invite.hidden = true;
    invite.innerHTML = '<div class="ww-remote-invite-card" role="dialog" aria-modal="true" aria-labelledby="ww-remote-invite-title">' +
      '<h2 id="ww-remote-invite-title">远程控制请求</h2>' +
      '<p class="ww-remote-invite-body" id="ww-remote-invite-body"></p>' +
      '<p class="ww-remote-invite-note">接受后浏览器会要求你选择共享内容。只有选择“此标签页”才能被精确控制。</p>' +
      '<div class="ww-remote-invite-actions">' +
      '<button type="button" class="ww-remote-btn" id="ww-remote-invite-reject">拒绝</button>' +
      '<button type="button" class="ww-remote-btn ww-remote-btn-primary" id="ww-remote-invite-accept">接受</button>' +
      '</div></div>';
    global.document.body.appendChild(invite);

    banner.querySelector("#ww-remote-banner-stop").addEventListener("click", function () {
      var active = openSessions().filter(function (session) { return sessionRole(session) === "target"; });
      active.forEach(function (session) { void endSession(session.sessionId, "stopped-by-owner"); });
    });

    invite.querySelector("#ww-remote-invite-reject").addEventListener("click", function () {
      if (!inviteSessionId) return;
      void respondIncoming(inviteSessionId, "reject");
    });

    invite.querySelector("#ww-remote-invite-accept").addEventListener("click", function () {
      if (!inviteSessionId) return;
      var button = invite.querySelector("#ww-remote-invite-accept");
      button.disabled = true;
      void respondIncoming(inviteSessionId, "accept").catch(function (error) {
        logEvent("error", error.message);
        showInviteMessage(error.message);
      }).finally(function () {
        button.disabled = false;
      });
    });

    hostUi = { banner: banner, invite: invite };
    return hostUi;
  }

  function showInvite(session) {
    var ui = ensureHostUi();
    if (!ui) return;
    var scope = session.requestedScope === "control" ? "查看并控制" : "查看";
    ui.invite.querySelector("#ww-remote-invite-body").textContent =
      (session.requesterName || "其他账号") + "（" + (session.requesterDeviceName || "未知设备") +
      "）请求" + scope + "本设备（" + (session.targetDeviceName || "当前设备") + "）。";
    ui.invite.hidden = false;
    emit("incoming", session);
  }

  function showInviteMessage(message) {
    var ui = hostUi;
    if (!ui) return;
    var body = ui.invite.querySelector("#ww-remote-invite-body");
    body.textContent = message;
    ui.invite.hidden = false;
  }

  function hideInvite() {
    if (hostUi) hostUi.invite.hidden = true;
  }

  function updateBanner() {
    var ui = ensureHostUi();
    if (!ui) return;
    var controlled = [];
    runtimes.forEach(function (runtime) {
      if (runtime.role === "target") controlled.push(runtime);
    });
    if (!controlled.length) {
      ui.banner.hidden = true;
      return;
    }
    var session = controlled[0];
    var controlling = session.verification === "valid" && state.adapter?.getConnectionState?.().controlAllowed;
    var label = controlling ? "正在被远程控制" : "正在被远程查看";
    var peer = session.session?.requesterName || "其他账号";
    ui.banner.querySelector("#ww-remote-banner-text").textContent =
      label + " · " + peer + (controlled.length > 1 ? " 等 " + controlled.length + " 个会话" : "");
    ui.banner.classList.toggle("is-control", !!controlling);
    ui.banner.hidden = false;
  }

  // ---- lifecycle ---------------------------------------------------------

  async function start() {
    if (state.started) return getStatus();
    state.started = true;
    state.enabled = storageGet(ENABLED_KEY) === "1";
    var api = sdk();
    state.deviceName = api ? api.detectPlatformName() : "";
    ensureAdapter();
    ensureHostUi();
    renewLease();
    if (timers.lease) global.clearInterval(timers.lease);
    timers.lease = global.setInterval(renewLease, LEADER_RENEW_MS);

    global.addEventListener("storage", function (event) {
      if (event.key === ENABLED_KEY && state.leader) {
        state.enabled = event.newValue === "1";
        if (state.registered) {
          void heartbeat();
        } else {
          register().then(function () { return syncNow({ force: true, withDevices: true }); }).catch(function () {});
        }
        emit("status");
      }
    });
    global.addEventListener("pagehide", releaseLease);

    if (!state.leader) {
      state.ready = true;
      emit("status");
      return getStatus();
    }

    try {
      await register();
      await refreshDevices();
      await syncNow({ force: true });
    } catch (_) {
      // Registration failures are surfaced through status, never faked.
    }
    state.ready = true;
    emit("status");
    return getStatus();
  }

  function on(type, handler) {
    if (typeof handler !== "function") return function () {};
    if (!listeners.has(type)) listeners.set(type, []);
    listeners.get(type).push(handler);
    return function () { off(type, handler); };
  }

  function off(type, handler) {
    var handlers = listeners.get(type);
    if (!handlers) return;
    var index = handlers.indexOf(handler);
    if (index !== -1) handlers.splice(index, 1);
  }

  var api = Object.freeze({
    version: 1,
    start: start,
    getStatus: getStatus,
    refresh: function refresh() { return syncNow({ force: true, withDevices: true }); },
    setEnabled: setEnabled,
    requestSession: requestSession,
    respondIncoming: respondIncoming,
    endSession: endSession,
    endAll: function endAll() {
      var open = openSessions();
      open.forEach(function (session) { void endSession(session.sessionId, "ended-by-user"); });
      return Promise.resolve({ ok: true, ended: open.length });
    },
    escalate: escalate,
    respondControl: respondControl,
    approveControl: function approveControl(sessionId) { return respondControl(sessionId, "accept"); },
    denyControl: function denyControl(sessionId) { return respondControl(sessionId, "reject"); },
    createPairingCode: function createPairingCode(deviceId, scopes) {
      return sdk().createPairingCode({ deviceId: deviceId, scopes: scopes });
    },
    redeemPairingCode: function redeemPairingCode(code) { return sdk().redeemPairingCode(code); },
    revokeGrant: function revokeGrant(grantId) { return sdk().revokeGrant(grantId); },
    revokeDevice: revokeDevice,
    disconnectAll: function disconnectAll() {
      var deviceId = sdk().ensureDeviceId();
      var open = openSessions();
      open.forEach(function (session) { teardownRuntime(session.sessionId, "owner-disconnect"); });
      return sdk().disconnectDevice(deviceId);
    },
    getDisplays: function getDisplays() {
      return ensureAdapter()?.getDisplays?.() || Promise.resolve([]);
    },
    on: on,
    off: off,
    __internals: Object.freeze({
      sessionRole: sessionRole,
      openSessions: openSessions,
      nowForServer: function () { return nowForServer(); },
      setClockOffset: function (offset) { state.clockOffset = offset; }
    })
  });

  global.WebWindows = global.WebWindows || {};
  global.WebWindows.remote = api;

  if (global.document) {
    if (global.document.readyState === "complete") {
      void start();
    } else {
      global.document.addEventListener("DOMContentLoaded", function () { void start(); });
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
