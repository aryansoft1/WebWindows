import assert from "node:assert/strict";
import fs from "node:fs/promises";
import vm from "node:vm";
import { indexedDB } from "fake-indexeddb";
import { FunctionServicesBroker } from "../webwindows-vue/src/shared/function-services-broker.js";
import { ScopedAppData } from "../webwindows-vue/src/shared/scoped-app-data.js";
import { createPreviewSdkBootstrap } from "../webwindows-vue/src/developer-studio/preview/preview-sdk-bootstrap.js";
import { listStudioTemplates, filterStudioTemplates, TEMPLATE_CATEGORIES } from "../webwindows-vue/src/developer-studio/project/template-catalog.js";
import { createDeveloperTemplate } from "../webwindows-vue/src/developer-studio/project/api-templates.js";

const read = (path) => fs.readFile(new URL("../" + path, import.meta.url), "utf8");
const contract = JSON.parse(await read("data/sdk/function-services-v1.json"));
const databaseName = "function-services-test-" + crypto.randomUUID();
const session = {
  sessionId: "session-" + crypto.randomUUID(), snapshotId: "snapshot-" + crypto.randomUUID(),
  projectUuid: crypto.randomUUID(), expiresAt: new Date(Date.now() + 60000).toISOString()
};
const channelId = "channel-" + crypto.randomUUID();
const manifest = { manifestVersion: 2, sdk: { apiVersion: "1" }, id: "com.example.same", name: "测试项目",
  permissions: [...new Set(contract.methods.map((method) => method.permission))] };
const store = (scope) => new ScopedAppData({ scope, limits: contract.limits, indexedDB, databaseName });
const a = store("preview:A"), b = store("preview:B");
const content = "cloud note ".repeat(1200);
const writes = [], dialogTitles = [];
let pickerCount = 0, consent = true;
const hostResource = { name: "note.txt", path: "secret/path", nodeId: "real-provider-id", scope: "private",
  readUrl: "/private/read?secret", writeUrl: "/private/write?secret", revision: "r1", mimeType: "text/plain" };
const publicApi = {
  dialog: {
    confirm: async (_text, options) => { dialogTitles.push(options.title); return consent; },
    prompt: async (_text, options) => { dialogTitles.push(options.title); return "typed"; },
    alert: async (_text, options) => { dialogTitles.push(options.title); }
  },
  fileDialog: {
    open: async () => { pickerCount++; return { ...hostResource }; },
    save: async () => { pickerCount++; return { ...hostResource }; },
    readWithRevision: async () => ({ blob: new Blob([content], { type: "text/plain" }), revision: "r1" }),
    write: async (resource, blob, options) => {
      writes.push({ resource, content: await blob.text(), options });
      return { ...resource, revision: "r2" };
    }
  }
};
const broker = new FunctionServicesBroker({ session, manifest, contract, publicApi, appData: a, channelId });
const brokers = [broker];
let sequence = 0;
const envelope = (method, params = {}) => ({
  protocol: contract.protocol, version: 1, type: "request", sessionId: session.sessionId, snapshotId: session.snapshotId,
  channelId, requestId: "request-" + sequence++, method, params
});
try {
  await a.execute("set", { key: "same-key", value: "A" });
  assert.equal(await b.execute("get", { key: "same-key" }), null, "Project B must not see A, even with the same Manifest id.");
  await b.execute("set", { key: "same-key", value: "B" });
  await a.close();
  assert.equal(await a.execute("get", { key: "same-key" }), "A", "Data must persist after reopening.");
  await a.execute("clear");
  assert.equal(await b.execute("get", { key: "same-key" }), "B", "Clearing A must not touch B.");
  await assert.rejects(a.execute("set", { key: "oversize", value: "x".repeat(contract.limits.maximumDataValueBytes + 1) }), { code: "quota-exceeded" });
  assert.equal((await broker.handleEnvelope(envelope("appdata.get", { key: "x", scope: "preview:B" }))).error.code, "invalid-params");
  assert.equal((await broker.handleEnvelope({ ...envelope("appdata.keys"), sessionId: "another-session" })).error.code, "session-invalid");
  assert.equal((await broker.handleEnvelope(envelope("private.invoke", {}))).error.code, "method-not-allowed");
  const denied = new FunctionServicesBroker({ session, manifest: { ...manifest, permissions: [] }, contract, publicApi, appData: a, channelId });
  brokers.push(denied);
  assert.equal((await denied.handleEnvelope(envelope("appdata.keys"))).error.code, "permission-not-declared");
  assert.equal((await denied.handleEnvelope(envelope("filedialog.open", { options: {} }))).error.code, "permission-not-declared");
  assert.equal(pickerCount, 0);
  const blocked = new FunctionServicesBroker({ session, manifest, contract, publicApi, appData: a, channelId, platformPolicyPermits: false });
  brokers.push(blocked);
  assert.equal((await blocked.handleEnvelope(envelope("dialog.alert", { message: "test", options: {} }))).error.code, "policy-denied");

  const launch = {
    facadeEnabled: true, protocol: contract.protocol, version: 1, channelId, refreshTimeoutMs: 3000,
    handshake: { ok: false, error: { code: "permission-not-declared" } }, clientErrors: {}, services: broker.descriptor()
  };
  let initialize;
  const port = { onmessage: null, start() {}, postMessage(message) {
    broker.handleEnvelope(structuredClone(message)).then((response) => { if (response) port.onmessage({ data: structuredClone(response) }); });
  } };
  const context = vm.createContext({ crypto, Blob, TextEncoder, Uint8Array, atob, btoa, setTimeout, clearTimeout,
    addEventListener: (_type, callback) => { initialize = callback; } });
  vm.runInContext(createPreviewSdkBootstrap(session, launch), context);
  initialize({ data: { protocol: "webwindows-studio-preview-sdk-init-v1", version: 1, sessionId: session.sessionId,
    snapshotId: session.snapshotId, channelId }, ports: [port] });
  const api = context.WebWindows;
  assert.equal(Object.isFrozen(api), true);
  assert.equal("apps" in api, false);
  await api.appData.set("note", { message: "saved" });
  assert.equal((await api.appData.get("note")).message, "saved");
  assert.equal(await api.dialog.confirm("继续？"), true);
  assert.equal(await api.dialog.prompt("名称？"), "typed");
  await api.dialog.alert("完成");
  assert.ok(dialogTitles.every((title) => title.startsWith("开发项目：测试项目 · ")));
  consent = false;
  assert.equal(await api.fileDialog.open(), null);
  assert.equal(pickerCount, 0, "A rejected host confirmation must not open the picker.");
  consent = true;
  const resource = await api.fileDialog.open({ location: "private" });
  assert.equal(resource.name, "note.txt");
  const serialized = JSON.stringify(resource);
  assert.doesNotMatch(serialized, /secret|real-provider-id|readUrl|writeUrl/);
  assert.equal(resource.path, "");
  assert.equal((await api.fileDialog.readWithRevision(resource)).revision, "r1");
  assert.equal(await (await api.fileDialog.read(resource)).text(), content, "Chunked reads must preserve final bytes.");
  const saved = await api.fileDialog.write(resource, new Blob([content]), { expectedRevision: "r1", overwrite: true });
  assert.equal(saved.revision, "r2");
  assert.equal(writes[0].content, content, "Chunked writes must preserve final bytes.");
  assert.equal(writes[0].options.expectedRevision, "r1");
  assert.equal((await broker.handleEnvelope(envelope("filedialog.read", { resource: { nodeId: "forged-id", readUrl: "/admin" } }))).error.code, "resource-not-granted");
  assert.equal((await broker.handleEnvelope(envelope("filedialog.writeStart", { resource: saved, size: 1, mimeType: "", options: { expectedRevision: "old" } }))).error.code, "revision-conflict");
  const sameRequest = envelope("appdata.keys");
  assert.equal((await broker.handleEnvelope(sameRequest)).ok, true);
  assert.equal((await broker.handleEnvelope(sameRequest)).error.code, "duplicate-request-id");
  assert.doesNotMatch(JSON.stringify(broker.getDiagnostics()), /cloud note|secret\/path|saved/);

  let releaseConsent, latePickers = 0;
  const late = new FunctionServicesBroker({ session, manifest, contract, channelId, publicApi: {
    dialog: { confirm: () => new Promise((resolve) => { releaseConsent = resolve; }) },
    fileDialog: { save: async () => { latePickers++; return hostResource; } }
  } });
  brokers.push(late);
  const waiting = late.handleEnvelope(envelope("filedialog.save", { options: {} }));
  await Promise.resolve(); await Promise.resolve();
  late.close();
  releaseConsent(true);
  assert.equal((await waiting).error.code, "request-cancelled");
  await Promise.resolve();
  assert.equal(latePickers, 0, "Revocation must prevent dispatch after delayed host consent.");

  const templates = listStudioTemplates();
  assert.equal(templates.length, 9);
  assert.equal(new Set(templates.map((item) => item.id)).size, templates.length);
  for (const category of TEMPLATE_CATEGORIES) assert.ok(templates.some((item) => item.category === category.id));
  for (const item of templates) {
    assert.ok(TEMPLATE_CATEGORIES.some((category) => category.id === item.category));
    assert.ok(["ready", "host-required", "partial", "reference"].includes(item.previewStatus));
    if (item.id === "deskshadow-editor") continue;
    const generated = JSON.parse(createDeveloperTemplate(item.id).files.find((file) => file.path === "manifest.json").content);
    assert.deepEqual(generated.permissions, item.permissionIds, item.id + " must declare exactly the advertised permissions.");
  }
  assert.deepEqual(filterStudioTemplates(templates, { category: "data", query: "appData" }).map((item) => item.id), ["app-data"]);
  assert.equal(filterStudioTemplates(templates, { query: "no-matching-template" }).length, 0);
  for (const file of ["data/sdk/webwindows-public-api-v1.d.ts", "data/sdk/webwindows-function-services-v1.d.ts"]) {
    assert.doesNotMatch(await read(file), /WebWindowsNative|NativeAdapter|invokeNative|WebWindows\.apps/);
  }
  console.log("function services: scoped persistence, permissions, host consent, resource handles, chunked bytes, revision, revocation, SDK and 9 classified templates passed");
} finally {
  for (const entry of brokers) entry.close();
  // Every disposable record belongs to this test's unique database.
  const cleanupA = store("preview:A"), cleanupB = store("preview:B");
  await cleanupA.execute("clear"); await cleanupB.execute("clear");
  await Promise.all([a.close(), b.close(), cleanupA.close(), cleanupB.close()]);
  await new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(databaseName);
    request.onsuccess = resolve; request.onerror = () => reject(request.error);
  });
}
