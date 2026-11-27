// WebWindows Remote Center SDK (phase 1).
//
// This module owns the signaling contract only: device identity, registration,
// presence, authorization calls, SDP/ICE relay, control tokens and sharing.
// It never touches screen capture, input execution or the window manager.
//
// Security invariants kept here:
//   * a device id is an identifier, never a credential: every call is authorized
//     by the ASP session cookie, and the server re-checks ownership;
//   * every request carries the X-WebWindows-Request header so a cross-site form
//     cannot reach the API without a CORS preflight this API never grants;
//   * responses are treated as untrusted: only known fields are read.
(function installWebWindowsRemoteSdk(global) {
  "use strict";

  if (global.WebWindows?.remoteSdk?.version === 1) return;

  var API_ROOT = "/api/remote/";
  var REQUEST_HEADER = "remote-signaling";
  var STORAGE_DEVICE_ID = "webwindows.remote.deviceId";
  var DEVICE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{7,63}$/;
  var DEFAULT_TIMEOUT_MS = 15000;
  var PROTOCOL_VERSION = "1";
  var AGENT_VERSION = "2026.10.27-1";
  var DEVICE_TYPES = ["webwindows", "windows", "android", "macos", "linux"];
  var SCOPES = ["view", "control"];

  function storage() {
    try {
      return global.localStorage || null;
    } catch (_) {
      return null;
    }
  }

  function randomHex(byteLength) {
    var bytes = new Uint8Array(byteLength);
    var crypto = global.crypto || global.msCrypto;
    if (crypto && typeof crypto.getRandomValues === "function") {
      crypto.getRandomValues(bytes);
    } else {
      // Older WebViews: still unpredictable enough for a device label, and the
      // value is only an identifier. Nothing is authorized by it.
      for (var index = 0; index < bytes.length; index += 1) {
        bytes[index] = Math.floor(Math.random() * 256);
      }
    }
    var text = "";
    for (var position = 0; position < bytes.length; position += 1) {
      text += bytes[position].toString(16).padStart(2, "0");
    }
    return text;
  }

  function remoteError(code, message, status) {
    var error = new Error(message || "远程控制请求失败。");
    error.name = "RemoteError";
    error.code = code || "REQUEST_FAILED";
    error.status = status || 0;
    return error;
  }

  function ensureDeviceId() {
    var store = storage();
    var existing = store ? store.getItem(STORAGE_DEVICE_ID) : "";
    if (existing && DEVICE_ID_PATTERN.test(existing)) return existing;
    var created = "ww" + randomHex(16);
    if (store) {
      try {
        store.setItem(STORAGE_DEVICE_ID, created);
      } catch (_) {
        // Private mode: the id lives for this page only, which is still safe.
      }
    }
    return created;
  }

  function resetDeviceId() {
    var store = storage();
    if (store) {
      try {
        store.removeItem(STORAGE_DEVICE_ID);
      } catch (_) {
        // ignore
      }
    }
    return ensureDeviceId();
  }

  function detectPlatformName() {
    var nav = global.navigator || {};
    var ua = String(nav.userAgent || "");
    var platform = String(nav.userAgentData?.platform || nav.platform || "");
    var system = /windows/i.test(platform) ? "Windows"
      : /mac/i.test(platform) ? "macOS"
        : /android/i.test(ua) ? "Android"
          : /iphone|ipad|ipod/i.test(ua) ? "iOS"
            : /linux/i.test(platform) ? "Linux" : "Web";
    var browser = /edg\//i.test(ua) ? "Edge"
      : /chrome\//i.test(ua) && !/edg\//i.test(ua) ? "Chrome"
        : /firefox\//i.test(ua) ? "Firefox"
          : /safari\//i.test(ua) ? "Safari" : "Browser";
    return system + " · " + browser;
  }

  function capabilitiesToParam(capabilities) {
    var tokens = [];
    if (!capabilities || typeof capabilities !== "object") return "view";
    if (capabilities.view) tokens.push("view");
    if (capabilities.control) tokens.push("control");
    if (capabilities.preciseControl) tokens.push("precise-control");
    if (capabilities.displayList) tokens.push("display-list");
    return tokens.length ? tokens.join(",") : "view";
  }

  function capabilitiesFromArray(values) {
    var list = Array.isArray(values) ? values : [];
    return Object.freeze({
      view: list.indexOf("view") !== -1,
      control: list.indexOf("control") !== -1,
      preciseControl: list.indexOf("precise-control") !== -1,
      displayList: list.indexOf("display-list") !== -1
    });
  }

  async function callApi(path, options) {
    var settings = options || {};
    var method = String(settings.method || "GET").toUpperCase();
    var url = API_ROOT + path;
    var headers = {
      "Accept": "application/json",
      "X-WebWindows-Request": REQUEST_HEADER
    };
    var init = { method: method, credentials: "same-origin", cache: "no-store", headers: headers };

    if (settings.params) {
      headers["Content-Type"] = "application/x-www-form-urlencoded;charset=UTF-8";
      var search = new URLSearchParams();
      Object.keys(settings.params).forEach(function (key) {
        var value = settings.params[key];
        if (value === undefined || value === null) return;
        search.set(key, String(value));
      });
      if (method === "GET") {
        url += (url.indexOf("?") === -1 ? "?" : "&") + search.toString();
      } else {
        init.body = search.toString();
      }
    }

    var controller = typeof global.AbortController === "function" ? new global.AbortController() : null;
    var timeoutId = 0;
    if (controller) {
      init.signal = controller.signal;
      timeoutId = global.setTimeout(function () {
        controller.abort();
      }, settings.timeoutMs || DEFAULT_TIMEOUT_MS);
    }

    var response;
    try {
      response = await global.fetch(url, init);
    } catch (error) {
      throw remoteError(error?.name === "AbortError" ? "TIMEOUT" : "NETWORK_UNAVAILABLE",
        error?.name === "AbortError" ? "远程控制服务响应超时。" : "无法连接远程控制服务。", 0);
    } finally {
      if (timeoutId) global.clearTimeout(timeoutId);
    }

    var payload = null;
    try {
      payload = await response.json();
    } catch (_) {
      payload = null;
    }

    if (!response.ok || !payload || payload.ok !== true) {
      throw remoteError(payload?.code || "REQUEST_FAILED",
        payload?.message || ("远程控制服务返回错误（HTTP " + response.status + "）。"),
        response.status);
    }
    return payload;
  }

  function isOpenSession(session) {
    return !!session && (session.state === "requested" || session.state === "authorized" || session.state === "active");
  }

  function nextPollDelay(hasWork, hidden) {
    if (hidden) return 8000;
    return hasWork ? 1200 : 4000;
  }

  var sdk = {
    version: 1,
    protocolVersion: PROTOCOL_VERSION,
    agentVersion: AGENT_VERSION,
    apiRoot: API_ROOT,
    ensureDeviceId: ensureDeviceId,
    resetDeviceId: resetDeviceId,
    detectPlatformName: detectPlatformName,
    capabilitiesToParam: capabilitiesToParam,
    capabilitiesFromArray: capabilitiesFromArray,
    isOpenSession: isOpenSession,
    nextPollDelay: nextPollDelay,
    deviceTypes: DEVICE_TYPES,
    scopes: SCOPES,

    /** Registers or refreshes this browser profile as a remote device. */
    register: function register(options) {
      var settings = options || {};
      return callApi("register.asp", {
        method: "POST",
        params: {
          deviceId: ensureDeviceId(),
          deviceType: settings.deviceType || "webwindows",
          deviceName: settings.deviceName || detectPlatformName(),
          capabilities: capabilitiesToParam(settings.capabilities || { view: true, control: true }),
          agentVersion: AGENT_VERSION,
          protocolVersion: PROTOCOL_VERSION,
          remoteEnabled: settings.remoteEnabled ? "1" : "0"
        }
      });
    },

    heartbeat: function heartbeat(options) {
      var settings = options || {};
      return callApi("heartbeat.asp", {
        method: "POST",
        params: {
          deviceId: ensureDeviceId(),
          remoteEnabled: settings.remoteEnabled ? "1" : "0"
        }
      });
    },

    fetchDevices: function fetchDevices() {
      return callApi("devices.asp", { method: "GET" });
    },

    fetchSessions: function fetchSessions() {
      return callApi("sessions.asp", { method: "GET" });
    },

    requestSession: function requestSession(options) {
      var settings = options || {};
      return callApi("sessions.asp", {
        method: "POST",
        params: {
          action: "request",
          targetDeviceId: settings.targetDeviceId,
          requesterDeviceId: ensureDeviceId(),
          scope: settings.scope === "control" ? "control" : "view"
        }
      });
    },

    respond: function respond(options) {
      var settings = options || {};
      return callApi("sessions.asp", {
        method: "POST",
        params: {
          action: "respond",
          sessionId: settings.sessionId,
          decision: settings.decision === "accept" ? "accept" : "reject",
          scope: settings.scope || ""
        }
      });
    },

    escalate: function escalate(sessionId) {
      return callApi("sessions.asp", { method: "POST", params: { action: "escalate", sessionId: sessionId } });
    },

    respondControl: function respondControl(options) {
      var settings = options || {};
      return callApi("sessions.asp", {
        method: "POST",
        params: {
          action: "respond-control",
          sessionId: settings.sessionId,
          decision: settings.decision === "accept" ? "accept" : "reject"
        }
      });
    },

    activate: function activate(sessionId) {
      return callApi("sessions.asp", { method: "POST", params: { action: "activate", sessionId: sessionId } });
    },

    endSession: function endSession(sessionId, reason) {
      return callApi("sessions.asp", {
        method: "POST",
        params: { action: "end", sessionId: sessionId, reason: reason || "ended-by-user" }
      });
    },

    pollSignal: function pollSignal(options) {
      var settings = options || {};
      return callApi("signal.asp", {
        method: "GET",
        params: { sessionId: settings.sessionId, since: settings.since || 0 }
      });
    },

    postSignal: function postSignal(options) {
      var settings = options || {};
      return callApi("signal.asp", {
        method: "POST",
        params: {
          sessionId: settings.sessionId,
          kind: settings.kind,
          seq: settings.seq || 0,
          payload: typeof settings.payload === "string" ? settings.payload : JSON.stringify(settings.payload)
        }
      });
    },

    issueControlToken: function issueControlToken(sessionId) {
      return callApi("control-token.asp", { method: "POST", params: { action: "issue", sessionId: sessionId } });
    },

    verifyControlToken: function verifyControlToken(options) {
      var settings = options || {};
      return callApi("control-token.asp", {
        method: "POST",
        params: { action: "verify", sessionId: settings.sessionId, token: settings.token }
      });
    },

    createPairingCode: function createPairingCode(options) {
      var settings = options || {};
      return callApi("pairing.asp", {
        method: "POST",
        params: {
          action: "create",
          deviceId: settings.deviceId || ensureDeviceId(),
          scopes: settings.scopes || "view"
        }
      });
    },

    redeemPairingCode: function redeemPairingCode(code) {
      return callApi("pairing.asp", { method: "POST", params: { action: "redeem", code: code } });
    },

    revokeGrant: function revokeGrant(grantId) {
      return callApi("pairing.asp", { method: "POST", params: { action: "revoke-grant", grantId: grantId } });
    },

    disconnectDevice: function disconnectDevice(deviceId) {
      return callApi("revoke.asp", {
        method: "POST",
        params: { action: "disconnect", deviceId: deviceId || ensureDeviceId() }
      });
    },

    revokeDevice: function revokeDevice(deviceId) {
      return callApi("revoke.asp", {
        method: "POST",
        params: { action: "revoke", deviceId: deviceId || ensureDeviceId() }
      });
    }
  };

  global.WebWindows = global.WebWindows || {};
  global.WebWindows.remoteSdk = Object.freeze(sdk);
})(typeof window !== "undefined" ? window : globalThis);
