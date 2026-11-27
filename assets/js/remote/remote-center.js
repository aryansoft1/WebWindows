// WebWindows Remote Center application (phase 1).
//
// The window runs inside an iframe. It owns no transport, no capture and no
// input handling: everything goes through window.WebWindows.remote, which lives
// in the top-level desktop document. If that host API is missing the app says so
// instead of pretending remote control is available.
(function installRemoteCenterApp(global) {
  "use strict";

  var STATE_LABELS = {
    requested: "等待授权",
    authorized: "已授权",
    active: "已连接",
    ended: "已结束",
    expired: "已过期",
    rejected: "已拒绝"
  };

  var STATUS_TONES = {
    ready: "ready",
    disabled: "idle",
    offline: "warn",
    auth: "warn",
    follower: "warn",
    error: "error"
  };

  function esc(value) {
    return String(value === undefined || value === null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function resolveAgent() {
    try {
      var parentApi = global.parent && global.parent !== global ? global.parent.WebWindows?.remote : null;
      if (parentApi && parentApi.version === 1) return parentApi;
    } catch (_) {
      // Cross-origin host: fall through to the explicit unsupported state.
    }
    var ownApi = global.WebWindows?.remote;
    if (ownApi && ownApi.version === 1) return ownApi;
    return null;
  }

  function formatTime(iso) {
    if (!iso) return "";
    var parsed = Date.parse(iso);
    if (!Number.isFinite(parsed)) return "";
    var delta = Math.round((Date.now() - parsed) / 1000);
    if (delta < 60) return "刚刚";
    if (delta < 3600) return Math.round(delta / 60) + " 分钟前";
    if (delta < 86400) return Math.round(delta / 3600) + " 小时前";
    return Math.round(delta / 86400) + " 天前";
  }

  function scopeLabel(scope) {
    return String(scope || "").indexOf("control") !== -1 ? "查看并控制" : "仅查看";
  }

  var agent = resolveAgent();
  var dom = {};
  var signatures = {};
  var lastPairingCode = "";
  var busy = false;

  function $(id) {
    return global.document.getElementById(id);
  }

  function cacheDom() {
    ["rc-status-pill", "rc-notice", "rc-device-dot", "rc-device-name", "rc-device-meta",
      "rc-enable-toggle", "rc-device-hint", "rc-disconnect-all", "rc-revoke-device",
      "rc-devices-list", "rc-devices-count", "rc-devices-empty", "rc-sessions-list",
      "rc-sessions-count", "rc-sessions-empty", "rc-pairing-create", "rc-pairing-code",
      "rc-pairing-input", "rc-pairing-redeem", "rc-pairing-scope", "rc-grants-list",
      "rc-refresh", "rc-capability-line", "rc-subtitle"].forEach(function (id) {
      dom[id] = $(id);
    });
  }

  function renderOnce(key, signature, render) {
    if (signatures[key] === signature) return;
    signatures[key] = signature;
    render();
  }

  function showNotice(tone, message) {
    if (!dom["rc-notice"]) return;
    if (!message) {
      dom["rc-notice"].hidden = true;
      dom["rc-notice"].textContent = "";
      return;
    }
    dom["rc-notice"].hidden = false;
    dom["rc-notice"].dataset.tone = tone || "info";
    dom["rc-notice"].textContent = message;
  }

  function unavailable(reason) {
    showNotice("error", reason);
    ["rc-enable-toggle", "rc-disconnect-all", "rc-revoke-device", "rc-pairing-create",
      "rc-pairing-redeem", "rc-refresh"].forEach(function (id) {
      if (dom[id]) dom[id].disabled = true;
    });
    if (dom["rc-status-pill"]) {
      dom["rc-status-pill"].textContent = "不可用";
      dom["rc-status-pill"].dataset.tone = "error";
    }
    if (dom["rc-device-name"]) dom["rc-device-name"].textContent = "远程服务不可用";
    if (dom["rc-device-meta"]) dom["rc-device-meta"].textContent = "无法连接宿主桌面";
    if (dom["rc-devices-empty"]) {
      dom["rc-devices-empty"].hidden = false;
      dom["rc-devices-empty"].textContent = reason;
    }
  }

  function statusPill(status) {
    var text = "检查中";
    var tone = "idle";
    if (status.authRequired) {
      text = "请先登录";
      tone = STATUS_TONES.auth;
    } else if (!status.adapter?.supported) {
      text = "本机不支持共享";
      tone = "error";
    } else if (!status.leader) {
      text = "由其他标签页运行";
      tone = STATUS_TONES.follower;
    } else if (!status.enabled) {
      text = "远程已关闭";
      tone = STATUS_TONES.disabled;
    } else if (status.registered) {
      text = status.connection?.capturing ? "正在共享" : "远程已开启";
      tone = "ready";
    } else {
      text = "注册中";
      tone = "idle";
    }
    return { text: text, tone: tone };
  }

  function renderStatus(status) {
    var pill = statusPill(status);
    renderOnce("pill", pill.text + "|" + pill.tone, function () {
      dom["rc-status-pill"].textContent = pill.text;
      dom["rc-status-pill"].dataset.tone = pill.tone;
    });

    var meta = [];
    if (status.deviceName) meta.push(status.deviceName);
    if (status.deviceId) meta.push("#" + String(status.deviceId).slice(-6));
    if (status.connection?.displaySurface) meta.push("共享：" + status.connection.displaySurface);
    var metaText = meta.length ? meta.join(" · ") : "尚未注册";

    renderOnce("device", [status.deviceName, status.deviceId, status.registered,
      status.connection?.displaySurface, status.enabled].join("|"), function () {
      dom["rc-device-name"].textContent = status.deviceName || "未注册设备";
      dom["rc-device-meta"].textContent = metaText;
      dom["rc-device-dot"].dataset.online = status.registered && status.enabled ? "1" : "0";
      dom["rc-enable-toggle"].checked = !!status.enabled;
      dom["rc-enable-toggle"].disabled = !status.adapter?.supported;
      dom["rc-device-hint"].textContent = status.adapter?.supported === false
        ? (status.adapter.message || "当前浏览器无法共享屏幕。")
        : (status.enabled
          ? "远程已开启：其他会话仍需你逐次确认共享内容，随时可以在这里或状态条上停止。"
          : "默认关闭。开启后本设备才会被其他会话请求，屏幕内容仍需你逐次确认。");
    });

    var notice = "";
    var tone = "info";
    if (status.lastError && status.lastError.message) {
      notice = status.lastError.message;
      tone = "error";
    } else if (!status.leader) {
      notice = "这台设备上的远程服务正由另一个标签页运行；在这里修改开关会同步到那个标签页。";
      tone = "warn";
    } else if (status.authRequired) {
      notice = "请先在 WebWindows 中登录，远程控制中心才能注册本设备。";
      tone = "warn";
    }
    renderOnce("notice", notice + "|" + tone, function () { showNotice(tone, notice); });

    var capabilityText = status.adapter?.supported
      ? "共享方式：浏览器屏幕共享（getDisplayMedia）。仅当共享当前标签页时可精确控制。"
      : (status.adapter?.message || "本机当前无法作为被控设备。");
    renderOnce("capability", capabilityText, function () {
      dom["rc-capability-line"].textContent = capabilityText;
    });
  }

  function deviceRow(device, options) {
    var settings = options || {};
    var capabilities = Array.isArray(device.capabilities) ? device.capabilities : [];
    var canControl = capabilities.indexOf("control") !== -1 && (!settings.scopes || settings.scopes.indexOf("control") !== -1);
    var capabilityBadges = capabilities.map(function (item) {
      return '<span class="rc-tag">' + esc(item) + "</span>";
    }).join("");
    var metaParts = [device.online ? "在线" : "离线"];
    if (device.lastSeen) metaParts.push(formatTime(device.lastSeen));
    if (settings.sharedBy) metaParts.push("共享自账号 " + settings.sharedBy);
    return '<div class="rc-row" data-device="' + esc(device.deviceId) + '">' +
      '<span class="rc-dot" data-online="' + (device.online ? "1" : "0") + '" aria-hidden="true"></span>' +
      '<div class="rc-row-main">' +
      '<span class="rc-row-title">' + esc(device.deviceName || device.deviceId) + "</span>" +
      '<span class="rc-row-meta">' + esc(metaParts.join(" · ")) + "</span>" +
      '<span class="rc-row-tags">' + capabilityBadges + "</span>" +
      "</div>" +
      '<div class="rc-row-actions">' +
      '<button type="button" class="rc-btn rc-btn-small" data-action="view" data-device="' + esc(device.deviceId) + '"' +
      (device.online && device.remoteEnabled ? "" : " disabled") + ">远程查看</button>" +
      (canControl
        ? '<button type="button" class="rc-btn rc-btn-small rc-btn-primary" data-action="control" data-device="' +
          esc(device.deviceId) + '"' + (device.online && device.remoteEnabled ? "" : " disabled") + ">远程控制</button>"
        : "") +
      "</div></div>";
  }

  function renderDevices(status) {
    var own = (status.devices?.own || []).filter(function (device) {
      return device.deviceId !== status.deviceId;
    });
    var granted = status.devices?.granted || [];
    var signature = JSON.stringify([own, granted]);
    renderOnce("devices", signature, function () {
      var html = own.map(function (device) { return deviceRow(device, {}); }).join("") +
        granted.map(function (device) {
          return deviceRow(device, { sharedBy: device.sharedBy, scopes: device.scopes });
        }).join("");
      dom["rc-devices-list"].innerHTML = html;
      var total = own.length + granted.length;
      dom["rc-devices-count"].textContent = String(total);
      dom["rc-devices-empty"].hidden = total > 0;
    });
  }

  function sessionRow(session, myUserId) {
    var isRequester = Number(session.requesterUserId) === myUserId;
    var peer = isRequester
      ? (session.targetDeviceName || session.targetDeviceId)
      : (session.requesterName || "其他账号") + " · " + (session.requesterDeviceName || "");
    var direction = isRequester ? "我发起" : "请求本设备";
    var actions = "";
    if (!isRequester && session.state === "requested") {
      actions = '<button type="button" class="rc-btn rc-btn-small rc-btn-primary" data-action="accept" data-session="' +
        esc(session.sessionId) + '">接受</button>' +
        '<button type="button" class="rc-btn rc-btn-small" data-action="reject" data-session="' +
        esc(session.sessionId) + '">拒绝</button>';
    } else if (!isRequester && session.controlRequested) {
      actions = '<button type="button" class="rc-btn rc-btn-small rc-btn-primary" data-action="approve-control" data-session="' +
        esc(session.sessionId) + '">允许控制</button>' +
        '<button type="button" class="rc-btn rc-btn-small" data-action="deny-control" data-session="' +
        esc(session.sessionId) + '">保持仅查看</button>';
    } else if (isRequester && session.state === "active" && session.grantedScope !== "control") {
      actions = '<button type="button" class="rc-btn rc-btn-small" data-action="escalate" data-session="' +
        esc(session.sessionId) + '">申请控制</button>';
    }
    actions += '<button type="button" class="rc-btn rc-btn-small rc-btn-danger" data-action="end" data-session="' +
      esc(session.sessionId) + '">结束</button>';
    return '<div class="rc-row">' +
      '<span class="rc-dot" data-online="1" aria-hidden="true"></span>' +
      '<div class="rc-row-main">' +
      '<span class="rc-row-title">' + esc(peer) + "</span>" +
      '<span class="rc-row-meta">' + esc(direction) + " · " + esc(STATE_LABELS[session.state] || session.state) +
      " · " + esc(scopeLabel(session.grantedScope || session.requestedScope)) + "</span>" +
      "</div>" +
      '<div class="rc-row-actions">' + actions + "</div></div>";
  }

  function renderSessions(status) {
    var open = (status.sessions || []).filter(function (session) {
      return session.state === "requested" || session.state === "authorized" || session.state === "active";
    });
    var signature = JSON.stringify([open, status.userId]);
    renderOnce("sessions", signature, function () {
      dom["rc-sessions-list"].innerHTML = open.map(function (session) {
        return sessionRow(session, Number(status.userId) || 0);
      }).join("");
      dom["rc-sessions-count"].textContent = String(open.length);
      dom["rc-sessions-empty"].hidden = open.length > 0;
    });
  }

  function renderGrants(status) {
    var grants = status.devices?.outgoingGrants || [];
    renderOnce("grants", JSON.stringify(grants), function () {
      dom["rc-grants-list"].innerHTML = grants.map(function (grant) {
        return '<div class="rc-row rc-row-compact">' +
          '<div class="rc-row-main"><span class="rc-row-title">账号 ' + esc(grant.granteeUserId) + "</span>" +
          '<span class="rc-row-meta">' + esc(grant.deviceId) + " · " + esc(scopeLabel(grant.scopes)) +
          " · 到期 " + esc(formatTime(grant.expiresAt) || grant.expiresAt) + "</span></div>" +
          '<div class="rc-row-actions"><button type="button" class="rc-btn rc-btn-small rc-btn-danger" ' +
          'data-action="revoke-grant" data-grant="' + esc(grant.grantId) + '">撤销</button></div></div>';
      }).join("");
    });
  }

  function render(status) {
    if (!status) return;
    renderStatus(status);
    renderDevices(status);
    renderSessions(status);
    renderGrants(status);
  }

  function withBusy(task) {
    if (busy) return Promise.resolve(null);
    busy = true;
    return Promise.resolve()
      .then(task)
      .catch(function (error) {
        showNotice("error", error?.message || "操作失败。");
        return null;
      })
      .finally(function () {
        busy = false;
        refresh();
      });
  }

  function refresh() {
    if (!agent) return Promise.resolve(null);
    return Promise.resolve(agent.getStatus()).then(render).catch(function () { return null; });
  }

  function bindEvents() {
    dom["rc-refresh"]?.addEventListener("click", function () { void agent.refresh().then(refresh); });

    dom["rc-enable-toggle"]?.addEventListener("change", function (event) {
      var next = !!event.target.checked;
      void withBusy(function () { return agent.setEnabled(next); });
    });

    dom["rc-disconnect-all"]?.addEventListener("click", function () {
      void withBusy(function () { return agent.disconnectAll(); });
    });

    dom["rc-revoke-device"]?.addEventListener("click", function () {
      var confirmed = global.confirm("撤销本设备后，需要重新开启远程控制才能再次被访问。确定继续？");
      if (!confirmed) return;
      void withBusy(function () { return agent.revokeDevice(); });
    });

    dom["rc-pairing-create"]?.addEventListener("click", function () {
      var scopes = dom["rc-pairing-scope"]?.value === "control" ? "view,control" : "view";
      void withBusy(function () {
        return agent.createPairingCode(undefined, scopes).then(function (payload) {
          lastPairingCode = payload.code || "";
          dom["rc-pairing-code"].hidden = !lastPairingCode;
          dom["rc-pairing-code"].textContent = lastPairingCode;
        });
      });
    });

    dom["rc-pairing-redeem"]?.addEventListener("click", function () {
      var code = String(dom["rc-pairing-input"]?.value || "").trim();
      if (!code) {
        showNotice("warn", "请先输入配对码。");
        return;
      }
      void withBusy(function () {
        return agent.redeemPairingCode(code).then(function () {
          dom["rc-pairing-input"].value = "";
          showNotice("info", "配对成功，已获得 1 天有效期的访问授权。");
        });
      });
    });

    dom["rc-devices-list"]?.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-action]");
      if (!button) return;
      var deviceId = button.dataset.device;
      var scope = button.dataset.action === "control" ? "control" : "view";
      void withBusy(function () {
        return agent.requestSession({ targetDeviceId: deviceId, scope: scope }).then(function () {
          showNotice("info", "远程请求已发送，等待对方在本机确认。");
        });
      });
    });

    dom["rc-sessions-list"]?.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-action]");
      if (!button) return;
      var sessionId = button.dataset.session;
      var action = button.dataset.action;
      if (action === "accept") {
        button.disabled = true;
        void withBusy(function () { return agent.respondIncoming(sessionId, "accept"); });
      } else if (action === "reject") {
        void withBusy(function () { return agent.respondIncoming(sessionId, "reject"); });
      } else if (action === "approve-control") {
        void withBusy(function () { return agent.approveControl(sessionId); });
      } else if (action === "deny-control") {
        void withBusy(function () { return agent.denyControl(sessionId); });
      } else if (action === "escalate") {
        void withBusy(function () { return agent.escalate(sessionId); });
      } else if (action === "end") {
        void withBusy(function () { return agent.endSession(sessionId, "ended-by-user"); });
      }
    });

    dom["rc-grants-list"]?.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-action='revoke-grant']");
      if (!button) return;
      void withBusy(function () { return agent.revokeGrant(Number(button.dataset.grant)); });
    });
  }

  function init() {
    cacheDom();
    if (!agent) {
      unavailable("远程控制中心需要从 WebWindows 桌面打开。独立页面无法访问本机屏幕共享与输入接口。");
      return;
    }
    bindEvents();
    agent.on("status", render);
    agent.on("incoming", function () { void refresh(); });
    void refresh();
    void agent.refresh().then(refresh).catch(function () { return null; });
  }

  if (global.document.readyState === "loading") {
    global.document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
