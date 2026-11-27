// WebWindows Remote Center - adapter contract (phase 1).
//
// A RemoteAdapter is the only surface the agent is allowed to talk to when it
// needs to touch a device. Phase 1 ships one adapter (webwindows). Windows,
// Android, macOS and Linux adapters are intentionally absent and must be created
// with createUnsupportedAdapter so the UI can state the limitation instead of
// pretending the device can be controlled.
(function installWebWindowsRemoteAdapter(global) {
  "use strict";

  if (global.WebWindows?.remoteAdapter?.version === 1) return;

  var REQUIRED_METHODS = [
    "getCapabilities",
    "requestSession",
    "acceptSession",
    "rejectSession",
    "startSession",
    "stopSession",
    "sendInput",
    "getDisplays",
    "getConnectionState"
  ];

  var UNSUPPORTED_REASONS = {
    agent_not_available: "该设备类型需要安装原生代理，当前版本尚未提供。",
    insecure_context: "浏览器仅允许在 HTTPS 或 localhost 下共享屏幕。",
    capture_unsupported: "当前浏览器不支持屏幕共享接口。",
    extension_missing: "该设备类型需要浏览器扩展或原生运行时。"
  };

  function unsupportedState(deviceType, reason) {
    var code = UNSUPPORTED_REASONS[reason] ? reason : "agent_not_available";
    return Object.freeze({
      supported: false,
      deviceType: deviceType,
      reason: code,
      message: UNSUPPORTED_REASONS[code],
      capabilities: Object.freeze({ view: false, control: false, preciseControl: false, displayList: false })
    });
  }

  /**
   * Builds an adapter that only reports its limitation. Every call rejects with
   * the same explicit reason so no caller can silently degrade into a fake
   * "connected" device.
   */
  function createUnsupportedAdapter(deviceType, reason) {
    var state = unsupportedState(deviceType, reason);
    function reject() {
      var error = new Error(state.message);
      error.name = "RemoteAdapterUnsupported";
      error.code = "ADAPTER_UNSUPPORTED";
      error.reason = state.reason;
      error.deviceType = state.deviceType;
      return Promise.reject(error);
    }
    return Object.freeze({
      contractVersion: 1,
      deviceType: state.deviceType,
      supported: false,
      unsupported: state,
      getCapabilities: function getCapabilities() { return state.capabilities; },
      getDisplays: function getDisplays() { return Promise.resolve([]); },
      requestSession: reject,
      acceptSession: reject,
      rejectSession: reject,
      startSession: reject,
      stopSession: function stopSession() { return Promise.resolve({ ok: true, supported: false }); },
      sendInput: reject,
      getConnectionState: function getConnectionState() { return { supported: false, reason: state.reason }; }
    });
  }

  function missingMethods(adapter) {
    if (!adapter || typeof adapter !== "object") return REQUIRED_METHODS.slice();
    return REQUIRED_METHODS.filter(function (name) {
      return typeof adapter[name] !== "function";
    });
  }

  function assertAdapter(adapter) {
    var missing = missingMethods(adapter);
    if (missing.length) {
      var error = new Error("RemoteAdapter 缺少方法：" + missing.join(", "));
      error.name = "RemoteAdapterInvalid";
      error.code = "ADAPTER_INVALID";
      error.missing = missing;
      throw error;
    }
    return adapter;
  }

  function canCapture() {
    return !!(global.navigator?.mediaDevices?.getDisplayMedia);
  }

  function isSecure() {
    return global.isSecureContext === true;
  }

  global.WebWindows = global.WebWindows || {};
  global.WebWindows.remoteAdapter = Object.freeze({
    version: 1,
    contract: Object.freeze({ version: 1, methods: Object.freeze(REQUIRED_METHODS.slice()) }),
    unsupportedReasons: Object.freeze(Object.assign({}, UNSUPPORTED_REASONS)),
    unsupportedState: unsupportedState,
    createUnsupportedAdapter: createUnsupportedAdapter,
    assertAdapter: assertAdapter,
    missingMethods: missingMethods,
    canCapture: canCapture,
    isSecure: isSecure,
    /** Picks the adapter for a device type, or an explicit unsupported one. */
    createForDeviceType: function createForDeviceType(deviceType) {
      var type = String(deviceType || "webwindows").toLowerCase();
      if (type !== "webwindows") return createUnsupportedAdapter(type, "agent_not_available");
      if (!isSecure()) return createUnsupportedAdapter(type, "insecure_context");
      if (!canCapture()) return createUnsupportedAdapter(type, "capture_unsupported");
      if (global.WebWindows?.remoteWebWindowsAdapter) return global.WebWindows.remoteWebWindowsAdapter.create();
      return createUnsupportedAdapter(type, "capture_unsupported");
    }
  });
})(typeof window !== "undefined" ? window : globalThis);
