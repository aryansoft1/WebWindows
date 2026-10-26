import { createBatterySdkBootstrap } from "../../shared/battery-sdk-bootstrap.js";
import { PREVIEW_SDK_INIT_PROTOCOL } from "./preview-protocol.js";

export function createPreviewSdkBootstrap({ sessionId, snapshotId }, launch) {
  if (launch?.facadeEnabled && launch.services) {
    const config = JSON.stringify({ ...launch, sessionId, snapshotId, initProtocol: PREVIEW_SDK_INIT_PROTOCOL }).replace(/</g, "\\u003c");
    return ";(" + functionServicesBootstrap.toString() + ")(" + config + ");";
  }
  return createBatterySdkBootstrap({ sessionId, snapshotId }, launch, PREVIEW_SDK_INIT_PROTOCOL);
}

function functionServicesBootstrap(config) {
  "use strict";
  let port = null, sequence = 0;
  let batteryState = config.handshake?.ok ? config.handshake.result : null;
  const pending = new Map(), queue = [];
  const error = (definition) => Object.assign(new Error(definition?.message || "WebWindows 功能服务不可用。"), {
    name: "WebWindowsCapabilityError", code: definition?.code || "broker-unavailable", retryable: definition?.retryable === true
  });
  function send(message) { if (port) port.postMessage(message); else queue.push(message); }
  function request(method, params) {
    const random = new Uint8Array(16); crypto.getRandomValues(random);
    const requestId = "service-" + sequence++ + "-" + Array.from(random, (byte) => byte.toString(16).padStart(2, "0")).join("");
    const envelope = { protocol: config.protocol, version: 1, type: "request", sessionId: config.sessionId,
      snapshotId: config.snapshotId, channelId: config.channelId, requestId, method, params };
    return new Promise((resolve, reject) => {
      const timeout = method === "device.battery.refresh" ? config.refreshTimeoutMs : config.services.methods[method]?.timeoutMs || 5000;
      const timer = setTimeout(() => {
        if (!pending.delete(requestId)) return;
        const { params: _params, ...cancel } = envelope;
        send({ ...cancel, type: "cancel" });
        reject(error({ code: "request-timeout", message: "WebWindows 请求超时。", retryable: true }));
      }, timeout);
      pending.set(requestId, { method, resolve, reject, timer });
      send(envelope);
    });
  }
  function receive(message) {
    if (!message || message.protocol !== config.protocol || message.version !== 1 || message.type !== "response"
        || message.sessionId !== config.sessionId || message.snapshotId !== config.snapshotId || message.channelId !== config.channelId) return;
    const entry = pending.get(message.requestId);
    if (!entry || entry.method !== message.method) return;
    pending.delete(message.requestId); clearTimeout(entry.timer);
    if (message.ok === true) entry.resolve(message.result);
    else entry.reject(error(message.error));
  }
  function encode(bytes) { let text = ""; for (const byte of bytes) text += String.fromCharCode(byte); return btoa(text); }
  function decode(text) { return Uint8Array.from(atob(text), (char) => char.charCodeAt(0)); }
  const fileDialog = Object.freeze({
    open: (options = {}) => request("filedialog.open", { options }),
    save: (options = {}) => request("filedialog.save", { options }),
    async readWithRevision(resource) {
      const info = await request("filedialog.read", { resource });
      if (!Number.isSafeInteger(info.size) || info.size < 0 || info.size > config.services.maximumResourceBytes) throw error({ code: "resource-too-large" });
      const chunks = [];
      for (let offset = 0; offset < info.size; offset += config.services.chunkBytes) {
        const chunk = await request("filedialog.readChunk", { resource, offset });
        const bytes = decode(chunk.data);
        if (bytes.length !== Math.min(config.services.chunkBytes, info.size - offset)) throw error({ code: "invalid-response" });
        chunks.push(bytes);
      }
      return { blob: new Blob(chunks, { type: info.mimeType }), revision: info.revision };
    },
    async read(resource) { return (await fileDialog.readWithRevision(resource)).blob; },
    async write(resource, content, options = {}) {
      const blob = content instanceof Blob ? content : new Blob([content]);
      if (blob.size > config.services.maximumResourceBytes) throw error({ code: "resource-too-large" });
      const start = await request("filedialog.writeStart", { resource, size: blob.size, mimeType: blob.type, options: {
        overwrite: options.overwrite === true, expectedRevision: options.expectedRevision ?? resource.revision ?? undefined
      } });
      for (let offset = 0; offset < blob.size; offset += config.services.chunkBytes) {
        const data = encode(new Uint8Array(await blob.slice(offset, offset + config.services.chunkBytes).arrayBuffer()));
        await request("filedialog.writeChunk", { uploadId: start.uploadId, offset, data });
      }
      return request("filedialog.writeCommit", { uploadId: start.uploadId });
    },
    async saveBlob(options, content) {
      const resource = await fileDialog.save(options);
      return resource ? fileDialog.write(resource, content, { overwrite: resource.overwrite === true, expectedRevision: resource.revision ?? undefined }) : null;
    }
  });
  const battery = Object.freeze({
    isSupported: () => batteryState?.supported === true,
    getCapabilities: () => ({ status: { supported: batteryState?.supported === true } }),
    getState() { if (!batteryState) throw error(config.handshake?.error); return { ...batteryState }; },
    async refresh() { batteryState = await request("device.battery.refresh", {}); return { ...batteryState }; }
  });
  const dialog = Object.freeze({
    async alert(message, options = {}) { await request("dialog.alert", { message, options }); },
    confirm: (message, options = {}) => request("dialog.confirm", { message, options }),
    prompt: (message, options = {}) => request("dialog.prompt", { message, options })
  });
  const appData = Object.freeze({
    get: (key) => request("appdata.get", { key }),
    keys: () => request("appdata.keys", {}),
    async set(key, value) { await request("appdata.set", { key, value }); },
    async remove(key) { await request("appdata.remove", { key }); },
    async clear() { await request("appdata.clear", {}); }
  });
  Object.defineProperty(globalThis, "WebWindows", {
    value: Object.freeze({ device: Object.freeze({ battery }), dialog, fileDialog, appData }),
    configurable: false, enumerable: true, writable: false
  });
  addEventListener("message", (event) => {
    const message = event.data;
    if (port || !message || message.protocol !== config.initProtocol || message.version !== 1
        || message.sessionId !== config.sessionId || message.snapshotId !== config.snapshotId
        || message.channelId !== config.channelId || event.ports.length !== 1) return;
    port = event.ports[0]; port.onmessage = (entry) => receive(entry.data); port.start?.();
    while (queue.length) port.postMessage(queue.shift());
  });
}
