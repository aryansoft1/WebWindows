import { validateEnvelope } from "../developer-studio/broker/generated-broker-validator.js";
import { createOpaqueIdentity, isPlainObject } from "../developer-studio/preview/preview-protocol.js";

export class FunctionServicesBroker {
  constructor({ session, manifest, contract, publicApi, appData, channelId, platformPolicyPermits = true, now = Date.now, onDiagnostic }) {
    Object.assign(this, { session, manifest, contract, publicApi, appData, channelId, platformPolicyPermits, now, onDiagnostic });
    this.methods = new Map(contract.methods.map((method) => [method.id, method]));
    this.resources = new Map();
    this.uploads = new Map();
    this.pending = new Map();
    this.seen = new Set();
    this.times = [];
    this.diagnostics = [];
    this.closed = false;
  }

  descriptor() {
    return {
      contract: this.contract.contract,
      chunkBytes: this.contract.limits.chunkBytes,
      maximumResourceBytes: this.contract.limits.maximumResourceBytes,
      methods: Object.fromEntries(this.contract.methods.map((method) => [method.id, { timeoutMs: method.timeoutMs }]))
    };
  }

  async handleEnvelope(message) {
    const method = this.methods.get(message?.method);
    let failure = null;
    if (!this.alive() || message?.sessionId !== this.session.sessionId || message?.snapshotId !== this.session.snapshotId
        || message?.channelId !== this.channelId) failure = "session-invalid";
    else if (message?.protocol !== this.contract.protocol || message?.version !== 1) failure = "protocol-unsupported";
    else if (message.type === "cancel") {
      if (validateEnvelope(message)) {
        const pending = this.pending.get(message.requestId);
        if (pending?.message.method === message.method) pending.finish("request-cancelled");
      }
      return null;
    } else if (!validateEnvelope(message) || message.type !== "request") failure = "invalid-params";
    else if (this.seen.has(message.requestId)) failure = "duplicate-request-id";
    else if (this.seen.size >= 8192 || bytes(message) > this.contract.limits.maximumRequestBytes) failure = "request-too-large";
    else if (!method) failure = "method-not-allowed";
    else if (this.manifest.manifestVersion !== 2 || this.manifest.sdk?.apiVersion !== "1"
        || !this.manifest.permissions?.includes(method.permission)) failure = "permission-not-declared";
    else if ((typeof this.platformPolicyPermits === "function"
      ? this.platformPolicyPermits(method, this.manifest, this.session) : this.platformPolicyPermits) !== true) failure = "policy-denied";
    if (failure) return this.response(message, method, failure);
    this.seen.add(message.requestId);
    this.times = this.times.filter((time) => time > this.now() - 60000);
    if (this.pending.size >= this.contract.limits.maximumConcurrentRequests
        || this.times.length >= this.contract.limits.maximumRequestsPerMinute) return this.response(message, method, "rate-limited");
    this.times.push(this.now());
    return new Promise((resolve) => {
      const pending = { message, settled: false, timer: null, finish: (code, result) => {
        if (pending.settled) return;
        pending.settled = true;
        clearTimeout(pending.timer);
        this.pending.delete(message.requestId);
        resolve(this.response(message, method, code, result));
      } };
      this.pending.set(message.requestId, pending);
      pending.timer = setTimeout(() => pending.finish("request-timeout"), Math.min(method.timeoutMs, Math.max(1, Date.parse(this.session.expiresAt) - this.now())));
      const active = () => {
        if (pending.settled || !this.alive()) throw fail("request-cancelled");
      };
      Promise.resolve().then(() => this.dispatch(method.id, message.params, active)).then(
        (result) => { if (!pending.settled) pending.finish(null, result); },
        (error) => pending.finish(SAFE_ERRORS.has(error?.code) ? error.code : "internal-error")
      );
    });
  }

  alive() { return !this.closed && this.now() < Date.parse(this.session.expiresAt); }

  async dispatch(id, params, active) {
    active();
    if (id.startsWith("appdata.")) {
      const action = id.slice(8);
      exact(params, action === "set" ? ["key", "value"] : ["get", "remove"].includes(action) ? ["key"] : []);
      if (!this.appData) throw fail("capability-unsupported");
      return this.appData.execute(action, params);
    }
    if (id.startsWith("dialog.")) {
      exact(params, ["message", "options"]);
      if (typeof params.message !== "string" || params.message.length > 4096) throw fail("invalid-params");
      const options = dialogOptions(params.options);
      const name = id.slice(7);
      const api = this.publicApi?.dialog;
      if (typeof api?.[name] !== "function") throw fail("capability-unsupported");
      const result = await api[name](params.message, { ...options, title: this.title(options.title) });
      active();
      if (name === "confirm" && typeof result !== "boolean") throw fail("internal-error");
      if (name === "prompt" && result !== null && (typeof result !== "string" || result.length > 8192)) throw fail("internal-error");
      return name === "alert" ? null : result;
    }
    const fileApi = this.publicApi?.fileDialog;
    if (!fileApi) throw fail("capability-unsupported");
    if (id === "filedialog.open" || id === "filedialog.save") {
      exact(params, ["options"]);
      const options = pickerOptions(params.options);
      const action = id.endsWith("open") ? "open" : "save";
      if (typeof fileApi[action] !== "function" || typeof this.publicApi?.dialog?.confirm !== "function") throw fail("capability-unsupported");
      const accepted = await this.publicApi.dialog.confirm(
        "此开发项目请求" + (action === "open" ? "选择云端文件。仅所选文件会授权给当前运行会话。" : "选择云端保存位置。"),
        { title: this.title("云文件授权"), confirmLabel: "选择文件", cancelLabel: "取消" }
      );
      active();
      if (accepted !== true) return null;
      const raw = await fileApi[action]({ ...options, title: this.title(options.title) });
      active();
      if (raw === null || raw === undefined) return null;
      if (Array.isArray(raw)) {
        if (action !== "open" || options.multiple !== true) throw fail("internal-error");
        if (raw.length + this.resources.size > this.contract.limits.maximumResourceHandles) throw fail("quota-exceeded");
        return raw.map((resource) => this.register(resource));
      }
      return this.register(raw);
    }
    if (id === "filedialog.read") {
      exact(params, ["resource"]);
      const record = this.resource(params.resource);
      if (typeof fileApi.readWithRevision !== "function") throw fail("capability-unsupported");
      if (Number.isFinite(record.host.size) && record.host.size > this.contract.limits.maximumResourceBytes) throw fail("resource-too-large");
      const result = await fileApi.readWithRevision(record.host);
      active();
      // Blob.prototype performs a brand check across trusted host/Studio realms.
      let blob;
      try { blob = Blob.prototype.slice.call(result.blob, 0, result.blob.size, result.blob.type); }
      catch { throw fail("internal-error"); }
      if (result.revision !== null && result.revision !== undefined
          && (typeof result.revision !== "string" || result.revision.length > 512)) throw fail("internal-error");
      if (blob.size > this.contract.limits.maximumResourceBytes) throw fail("resource-too-large");
      if (this.memoryBytes() - (record.blob?.size || 0) + blob.size > this.contract.limits.maximumSessionResourceBytes) throw fail("quota-exceeded");
      record.blob = blob;
      record.host = { ...record.host, revision: result.revision ?? null };
      return { size: blob.size, mimeType: blob.type, revision: result.revision ?? null };
    }
    if (id === "filedialog.readChunk") {
      exact(params, ["resource", "offset"]);
      const record = this.resource(params.resource);
      if (!record.blob || !Number.isSafeInteger(params.offset) || params.offset < 0 || params.offset > record.blob.size) throw fail("invalid-params");
      const data = new Uint8Array(await record.blob.slice(params.offset, params.offset + this.contract.limits.chunkBytes).arrayBuffer());
      active();
      return { data: encode(data) };
    }
    if (id === "filedialog.writeStart") {
      exact(params, ["resource", "size", "mimeType", "options"]);
      const record = this.resource(params.resource);
      if (record.host.scope !== "private" || !record.host.writeUrl) throw fail("permission-denied");
      if (!Number.isSafeInteger(params.size) || params.size < 0 || params.size > this.contract.limits.maximumResourceBytes) throw fail("resource-too-large");
      if (typeof params.mimeType !== "string" || params.mimeType.length > 160 || /[\r\n]/.test(params.mimeType)) throw fail("invalid-params");
      exact(params.options, ["overwrite", "expectedRevision"], false);
      const revision = params.options?.expectedRevision;
      if ((params.options.overwrite !== undefined && typeof params.options.overwrite !== "boolean")
          || (revision !== undefined && (typeof revision !== "string" || !revision || revision.length > 160 || /[\u0000-\u001f]/.test(revision)))) throw fail("invalid-params");
      if (record.host.revision && revision !== record.host.revision) throw fail("revision-conflict");
      if (this.uploads.size + this.resources.size >= this.contract.limits.maximumResourceHandles
          || this.memoryBytes() + params.size > this.contract.limits.maximumSessionResourceBytes) throw fail("quota-exceeded");
      const uploadId = createOpaqueIdentity("upload");
      this.uploads.set(uploadId, { record, size: params.size, type: params.mimeType, options: {
        overwrite: params.options?.overwrite === true, expectedRevision: revision
      }, chunks: [], offset: 0 });
      return { uploadId };
    }
    if (id === "filedialog.writeChunk") {
      exact(params, ["uploadId", "offset", "data"]);
      const upload = this.uploads.get(params.uploadId);
      if (!upload || params.offset !== upload.offset || typeof params.data !== "string"
          || params.data.length > Math.ceil(this.contract.limits.chunkBytes / 3) * 4 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(params.data)) throw fail("invalid-params");
      const data = decode(params.data);
      if (!data.length || data.length > this.contract.limits.chunkBytes || upload.offset + data.length > upload.size) throw fail("invalid-params");
      upload.chunks.push(data);
      upload.offset += data.length;
      return null;
    }
    if (id === "filedialog.writeCommit") {
      exact(params, ["uploadId"]);
      const upload = this.uploads.get(params.uploadId);
      if (!upload || upload.offset !== upload.size) throw fail("invalid-params");
      this.uploads.delete(params.uploadId);
      active();
      if (typeof fileApi.write !== "function") throw fail("capability-unsupported");
      const result = await fileApi.write(upload.record.host, new Blob(upload.chunks, { type: upload.type }), upload.options);
      active();
      upload.record.host = result;
      upload.record.blob = null;
      return this.publicResource(upload.record);
    }
    throw fail("method-not-allowed");
  }

  register(host) {
    if (!isPlainObject(host) || typeof host.name !== "string" || !["public", "private"].includes(host.scope)) throw fail("internal-error");
    if (this.resources.size >= this.contract.limits.maximumResourceHandles) throw fail("quota-exceeded");
    const record = { id: createOpaqueIdentity("resource"), host, blob: null };
    this.resources.set(record.id, record);
    return this.publicResource(record);
  }

  publicResource(record) {
    return { nodeId: record.id, name: String(record.host.name).slice(0, 255), scope: record.host.scope, path: "",
      revision: typeof record.host.revision === "string" ? record.host.revision : null,
      overwrite: record.host.overwrite === true,
      size: Number.isSafeInteger(record.host.size) ? record.host.size : record.blob?.size,
      mimeType: typeof record.host.mimeType === "string" ? record.host.mimeType.slice(0, 160) : "",
      writable: record.host.scope === "private" && Boolean(record.host.writeUrl) };
  }
  resource(value) {
    if (!isPlainObject(value) || !this.resources.has(value.nodeId)) throw fail("resource-not-granted");
    return this.resources.get(value.nodeId);
  }
  memoryBytes() {
    return [...this.resources.values()].reduce((sum, record) => sum + (record.blob?.size || 0), 0)
      + [...this.uploads.values()].reduce((sum, upload) => sum + upload.size, 0);
  }
  title(value) { return "开发项目：" + String(this.manifest.name || "未命名").slice(0, 80) + " · " + String(value || "WebWindows").slice(0, 80); }
  response(message, method, code, result = null) {
    const fileMethod = method?.id.startsWith("filedialog.");
    const consentMode = fileMethod ? "resource-scoped-grant" : method?.id.startsWith("dialog.") ? "host-owned-user-action" : "no-consent";
    const policyEvaluated = Boolean(method && !["session-invalid", "protocol-unsupported", "invalid-params", "permission-not-declared", "method-not-allowed"].includes(code));
    const diagnostic = Object.freeze({ timestamp: new Date(this.now()).toISOString(), sessionId: this.session.sessionId,
      snapshotId: this.session.snapshotId, projectIdentity: this.session.projectUuid, appIdentity: this.manifest.id,
      requestId: typeof message?.requestId === "string" ? message.requestId.slice(0, 128) : null,
      method: String(method?.id || message?.method || "").slice(0, 160), permission: method?.permission,
      declared: Boolean(method && this.manifest.permissions?.includes(method.permission)),
      finalDecision: code ? "deny" : "allow", resultCategory: code || "success", denialReason: code || null,
      policyDecision: code === "policy-denied" ? "denied" : policyEvaluated ? "allowed" : "not-evaluated",
      consentMode, grantState: code ? "not-evaluated" : consentMode === "no-consent" ? "not-required"
        : fileMethod && result === null && ["filedialog.open", "filedialog.save"].includes(method.id) ? "denied" : consentMode,
      capabilityState: code === "capability-unsupported" ? "unsupported" : code ? "not-evaluated" : "supported",
      methodPolicy: method ? "enabled" : "disabled", policyVersion: 1 });
    this.diagnostics.push(diagnostic);
    if (this.diagnostics.length > 500) this.diagnostics.shift();
    try { this.onDiagnostic?.(diagnostic); } catch { /* diagnostics cannot change authorization */ }
    return { protocol: this.contract.protocol, version: 1, type: "response", sessionId: this.session.sessionId,
      snapshotId: this.session.snapshotId, channelId: this.channelId, requestId: diagnostic.requestId || "invalid-request",
      method: diagnostic.method || "invalid.method", ok: !code,
      ...(code ? { error: { code, message: "WebWindows 功能服务：" + code, retryable: ["request-timeout", "storage-unavailable"].includes(code) } } : { result }) };
  }
  getDiagnostics() { return this.diagnostics.slice(); }
  clearDiagnostics() { this.diagnostics.length = 0; }
  getAudit() { return this.getDiagnostics(); }
  close(code = "request-cancelled") {
    this.closed = true;
    for (const pending of [...this.pending.values()]) pending.finish(code);
    this.resources.clear();
    this.uploads.clear();
    this.appData?.close().catch(() => {});
  }
}

const SAFE_ERRORS = new Set(["invalid-params", "request-cancelled", "capability-unsupported", "permission-denied",
  "quota-exceeded", "storage-unavailable", "resource-too-large", "resource-not-granted", "revision-conflict", "method-not-allowed"]);
function fail(code) { return Object.assign(new Error(code), { code }); }
function bytes(value) { try { return new TextEncoder().encode(JSON.stringify(value)).byteLength; } catch { return Infinity; } }
function exact(value, allowed, required = true) {
  if (!isPlainObject(value) || Object.keys(value).some((key) => !allowed.includes(key))
      || (required && allowed.some((key) => !Object.hasOwn(value, key)))) throw fail("invalid-params");
}
function dialogOptions(value) {
  value ??= {};
  exact(value, ["title", "confirmLabel", "cancelLabel", "placeholder", "defaultValue", "inputType"], false);
  if (Object.values(value).some((item) => typeof item !== "string" || item.length > 1024)
      || (value.inputType && !["text", "password", "url", "email", "number"].includes(value.inputType))) throw fail("invalid-params");
  return value;
}
function pickerOptions(value) {
  value ??= {};
  exact(value, ["title", "fileTypes", "extensions", "accept", "multiple", "purpose", "location", "suggestedName", "overwrite"], false);
  for (const field of ["title", "accept", "purpose", "suggestedName"]) if (value[field] !== undefined && (typeof value[field] !== "string" || value[field].length > 256)) throw fail("invalid-params");
  if (value.location !== undefined && !["public", "private"].includes(value.location)) throw fail("invalid-params");
  if (value.multiple !== undefined && typeof value.multiple !== "boolean") throw fail("invalid-params");
  if (value.overwrite !== undefined && typeof value.overwrite !== "boolean") throw fail("invalid-params");
  const types = value.fileTypes ?? [];
  if (!Array.isArray(types) || types.length > 16) throw fail("invalid-params");
  for (const type of types) {
    exact(type, ["name", "extensions"], false);
    if (type.name !== undefined && (typeof type.name !== "string" || type.name.length > 80)) throw fail("invalid-params");
    extensions(type.extensions);
  }
  if (value.extensions !== undefined) extensions(value.extensions);
  if (value.suggestedName && /[/\\\u0000-\u001f]/.test(value.suggestedName)) throw fail("invalid-params");
  return value;
}
function extensions(value) {
  if (!Array.isArray(value) || value.length > 32 || value.some((item) => typeof item !== "string" || !/^[A-Za-z0-9]{1,16}$/.test(item))) throw fail("invalid-params");
}
function encode(bytes) { let value = ""; for (const byte of bytes) value += String.fromCharCode(byte); return btoa(value); }
function decode(value) { return Uint8Array.from(atob(value), (char) => char.charCodeAt(0)); }
