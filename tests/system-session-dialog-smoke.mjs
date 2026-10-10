import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../assets/js/system-session.js", import.meta.url), "utf8");
const dialogSource = fs.readFileSync(new URL("../assets/js/webwindows-message.js", import.meta.url), "utf8");
const index = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const dialogScript = index.indexOf("assets/js/webwindows-message.js?v=20261007-webwindows-logo-1");
const powerScript = index.indexOf("assets/js/system-session.js?v=20261010-session-update-1");
assert.ok(dialogScript >= 0 && powerScript > dialogScript, "WebWindows dialog API must load before the power menu flow");
assert.match(dialogSource, /<img class="ww-system-dialog__mark" src="\/assets\/icons\/logo\.png"/);
assert.equal(fs.existsSync(new URL("../assets/icons/logo.png", import.meta.url)), true, "the WebWindows dialog logo asset must exist");
assert.match(source, /<img class="webwindows-session-cover__logo" src="\/assets\/icons\/logo\.png"/);
assert.match(index, /context_menu\.css\?v=20261007-power-menu-brand-icons-1/);
assert.equal((index.match(/<svg class="emoji power-item__icon"/g) || []).length, 5, "all five power-menu icons must be vector assets, not missing-font glyphs");
assert.equal((index.match(/data-device-operation="reloadSession"/g) || []).length, 1, "the update menu action must be unique");
assert.match(index, /<button\b(?=[^>]*\btype="button")(?=[^>]*\bdata-device-operation="reloadSession")[^>]*>/, "update must be a real menu button");
assert.doesNotMatch(index, /data-device-operation="(?:lock|sleep|shutdown|restart|reloadSession)">\s*<span class="emoji">/);
assert.doesNotMatch(source, /\bwindow\.confirm\s*\(/, "power actions must not use the browser-origin confirmation dialog");

function createRuntime({ native = false, confirmResult = true, language = "zh", bindReloadButton = false } = {}) {
  const calls = { confirmations: [], nativeRequests: [], events: [], reloads: 0, alerts: [], removedSessionKeys: [] };
  const activation = { isActive: true };
  const dialog = {
    confirm(message, options) {
      calls.confirmations.push({ message, options });
      // A custom modal can outlive transient user activation; the gesture is
      // captured before the confirmation is shown.
      activation.isActive = false;
      return Promise.resolve(confirmResult);
    },
    alert(message, options) {
      calls.alerts.push({ message, options });
      return Promise.resolve();
    }
  };
  const window = {
    WebWindows: { dialog },
    WebWindowsI18n: { getLanguage: () => language, translate: (text) => text },
    dispatchEvent(event) { calls.events.push(event); },
    confirm() { throw new Error("browser confirm must not be used"); },
    alert(message) { calls.alerts.push({ message }); }
  };
  window.top = window;
  window.self = window;
  if (native) {
    window.WebWindowsNativeDeviceOperations = {
      version: 1,
      // A bridge cannot turn a page update into a host operation, even if it
      // incorrectly advertises an extra reloadSession capability.
      getCapabilities: () => ({ restart: true, lock: true, reloadSession: true }),
      async requestOperation(payload) {
        calls.nativeRequests.push(JSON.parse(payload));
        return { status: "accepted" };
      }
    };
  }
  const buttonAttributes = new Map([["data-device-operation", "reloadSession"]]);
  const buttonListeners = new Map();
  const buttonLabel = { textContent: "更新 WebWindows" };
  const reloadButton = {
    getAttribute(name) { return buttonAttributes.get(name) ?? null; },
    setAttribute(name, value) { buttonAttributes.set(name, value); },
    querySelector(selector) { return selector === "span:last-child" ? buttonLabel : null; },
    addEventListener(name, handler) {
      assert.equal(buttonListeners.has(name), false, "menu action must bind each handler once");
      buttonListeners.set(name, handler);
    },
    click() {
      const handler = buttonListeners.get("click");
      assert.equal(typeof handler, "function", "update menu action must bind a click handler");
      handler();
    },
    label: buttonLabel
  };
  const document = {
    readyState: "complete",
    body: { setAttribute() {}, removeAttribute() {}, appendChild() {} },
    getElementById() { return null; },
    querySelectorAll(selector) { return bindReloadButton && selector === "[data-device-operation]" ? [reloadButton] : []; }
  };
  const location = {
    protocol: "https:", hostname: "www.y0.hk",
    reload() { calls.reloads += 1; }
  };
  const context = {
    window, document, location,
    navigator: { userActivation: activation },
    sessionStorage: { removeItem(key) { calls.removedSessionKeys.push(key); } },
    CustomEvent: class CustomEvent { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    console
  };
  vm.runInNewContext(source, context, { filename: "system-session.js" });
  return { api: window.WebWindowsDeviceOperations, calls, reloadButton: bindReloadButton ? reloadButton : null };
}

const nativeRuntime = createRuntime({ native: true });
const nativeResult = await nativeRuntime.api.restart();
assert.equal(nativeResult.status, "accepted");
assert.equal(nativeRuntime.calls.confirmations.length, 1);
assert.match(nativeRuntime.calls.confirmations[0].message, /重新启动宿主设备/);
assert.doesNotMatch(nativeRuntime.calls.confirmations[0].message, /原生外壳/);
assert.equal(nativeRuntime.calls.confirmations[0].options.title, "确认设备操作");
assert.equal(nativeRuntime.calls.nativeRequests.length, 1, "native restart should run after the WebWindows confirmation");
assert.equal(nativeRuntime.calls.events.at(-1).detail.status, "accepted");

const cancelledRuntime = createRuntime({ native: true, confirmResult: false });
const cancelledResult = await cancelledRuntime.api.restart();
assert.equal(cancelledResult.status, "cancelled");
assert.equal(cancelledRuntime.calls.nativeRequests.length, 0, "cancel must never reach the native bridge");

const browserRuntime = createRuntime();
const browserResult = await browserRuntime.api.restart();
assert.equal(browserResult.status, "accepted");
assert.equal(browserRuntime.calls.confirmations.length, 1);
assert.equal(browserRuntime.calls.confirmations[0].options.title, "确认 WebWindows 操作");
assert.equal(browserRuntime.calls.reloads, 1, "browser restart remains a WebWindows session reload");
assert.deepEqual(browserRuntime.calls.removedSessionKeys, ["booted"], "session restart retains its existing boot-marker behavior");

for (const native of [false, true]) {
  const updateRuntime = createRuntime({ native });
  assert.equal(updateRuntime.api.getCapabilities().reloadSession.level, "session", "update remains a page operation even with a native bridge");
  const result = await updateRuntime.api.reloadSession();
  assert.equal(result.status, "accepted");
  assert.equal(result.level, "session");
  assert.equal(updateRuntime.calls.reloads, 1, "update API reloads the page exactly once");
  assert.equal(updateRuntime.calls.confirmations.length, 0, "page update does not ask for a device-operation confirmation");
  assert.equal(updateRuntime.calls.nativeRequests.length, 0, "page update must never reach the native bridge");
  assert.deepEqual(updateRuntime.calls.removedSessionKeys, [], "page update preserves the boot marker");
  assert.equal(updateRuntime.calls.events.length, 1);
  assert.equal(updateRuntime.calls.events[0].detail.action, "reloadSession");
  assert.equal(updateRuntime.calls.events[0].detail.level, "session");
}

for (const [language, label] of [["zh", "更新 WebWindows"], ["tw", "更新 WebWindows"], ["en", "Update WebWindows"], ["jp", "WebWindows を更新"]]) {
  const menuRuntime = createRuntime({ native: true, language, bindReloadButton: true });
  assert.equal(menuRuntime.api.getCapabilities().reloadSession.label, label, `${language} update capability label`);
  assert.equal(menuRuntime.reloadButton.label.textContent, label, `${language} actual bound menu label`);
  assert.equal(menuRuntime.reloadButton.getAttribute("data-operation-level"), "session");
  menuRuntime.reloadButton.click();
  // The binding invokes async perform(); drain its resolved confirmation
  // boundary without a real timer or a browser/navigation dependency.
  await Promise.resolve();
  assert.equal(menuRuntime.calls.reloads, 1, "bound update click reloads once");
  assert.equal(menuRuntime.calls.confirmations.length, 0);
  assert.equal(menuRuntime.calls.nativeRequests.length, 0, "bound update click ignores claimed native reload capability");
  assert.deepEqual(menuRuntime.calls.removedSessionKeys, [], "bound update click does not clear booted");
}

const localizedCases = [
  { language: "en", title: "Confirm WebWindows action", sessionMessage: "Reload WebWindows? The host device will not restart.", deviceTitle: "Confirm device action", deviceMessage: "Restart the host device? Other work on the device will be interrupted." },
  { language: "tw", title: "確認 WebWindows 操作", sessionMessage: "要重新載入 WebWindows 嗎？主機裝置不會重新啟動。", deviceTitle: "確認裝置操作", deviceMessage: "要重新啟動主機裝置嗎？裝置上的其他工作也會中斷。" },
  { language: "jp", title: "WebWindows 操作の確認", sessionMessage: "WebWindows を再読み込みしますか？ホストデバイスは再起動されません。", deviceTitle: "デバイス操作の確認", deviceMessage: "ホストデバイスを再起動しますか？デバイス上の他の作業も中断されます。" }
];
for (const item of localizedCases) {
  const sessionRuntime = createRuntime({ language: item.language });
  await sessionRuntime.api.restart();
  assert.equal(sessionRuntime.calls.confirmations[0].options.title, item.title, `${item.language} session title`);
  assert.equal(sessionRuntime.calls.confirmations[0].message, item.sessionMessage, `${item.language} session message`);

  const deviceRuntime = createRuntime({ native: true, language: item.language });
  await deviceRuntime.api.restart();
  assert.equal(deviceRuntime.calls.confirmations[0].options.title, item.deviceTitle, `${item.language} device title`);
  assert.equal(deviceRuntime.calls.confirmations[0].message, item.deviceMessage, `${item.language} device message`);
}

console.log("system session WebWindows dialog smoke test passed");
