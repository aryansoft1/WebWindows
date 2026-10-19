import assert from "node:assert/strict";
import fs from "node:fs/promises";
import vm from "node:vm";

const source = await fs.readFile(
  new URL("../assets/js/cloud-file-dialog.js", import.meta.url), "utf8"
);

const windowListeners = new Map();
const created = [];
const createdBlobUrls = [];
const revokedBlobUrls = [];
const fetchCalls = [];
const fetchResponses = [];

class TestURL extends URL {}
TestURL.createObjectURL = (blob) => {
  assert.ok(blob instanceof Blob);
  const url = `blob:https://webwindows.test/device-${createdBlobUrls.length + 1}`;
  createdBlobUrls.push(url);
  return url;
};
TestURL.revokeObjectURL = (url) => revokedBlobUrls.push(url);

function element(tagName) {
  const listeners = new Map();
  return {
    tagName,
    style: {},
    dataset: {},
    children: [],
    contentWindow: tagName === "iframe" ? {} : undefined,
    setAttribute() {},
    append(...items) { this.children.push(...items); },
    addEventListener(type, listener) { listeners.set(type, listener); },
    dispatch(type, event = {}) { listeners.get(type)?.(event); },
    showModal() { this.open = true; },
    close() { this.open = false; },
    remove() { this.removed = true; }
  };
}

const document = {
  body: {
    appendChild(node) { created.push(node); }
  },
  createElement: element
};

const windowObject = {
  location: { origin: "https://webwindows.test" },
  crypto: { randomUUID: () => "request-123" },
  addEventListener(type, listener) { windowListeners.set(type, listener); },
  removeEventListener(type, listener) {
    if (windowListeners.get(type) === listener) windowListeners.delete(type);
  }
};

const context = vm.createContext({
  window: windowObject,
  document,
  URL: TestURL,
  URLSearchParams,
  Blob,
  TypeError,
  RangeError,
  fetch: async (input, options = {}) => {
    fetchCalls.push({ url: String(input), options });
    if (!fetchResponses.length) throw new Error("unexpected fetch");
    return fetchResponses.shift();
  }
});
new vm.Script(source, { filename: "cloud-file-dialog.js" }).runInContext(context);
assert.equal(windowObject.WebWindows.fileDialog, windowObject.WebWindowsCloudFiles);

const pending = windowObject.WebWindows.fileDialog.open({
  title: "打开工作簿",
  fileTypes: [{ name: "电子表格", extensions: ["xlsx", ".csv"] }],
  multiple: false,
  purpose: "sheet-editor-open"
});
const dialog = created.at(-1);
const frame = dialog.children.find((item) => item.tagName === "iframe");
const url = new URL(frame.src);
assert.equal(url.pathname, "/cloud/browser/files.asp");
assert.equal(url.searchParams.get("action"), "open");
assert.equal(url.searchParams.get("accept"), ".xlsx,.csv");
assert.equal(url.searchParams.get("multiple"), "0");
assert.equal(url.searchParams.get("purpose"), "sheet-editor-open");
assert.equal(url.searchParams.get("requestId"), "request-123");
assert.equal(url.searchParams.get("title"), "打开工作簿");

const resource = {
  name: "budget.xlsx",
  path: "Documents/budget.xlsx",
  nodeId: "local-main",
  scope: "public",
  readUrl: "https://webwindows.test/cloud/browser/openResource.asp?path=Documents%2Fbudget.xlsx"
};
windowListeners.get("message")({
  origin: "https://webwindows.test",
  source: frame.contentWindow,
  data: {
    type: "webwindows:cloud-resource-selected",
    requestId: "request-123",
    resource,
    resources: [resource]
  }
});
assert.deepEqual(await pending, resource);
assert.equal(dialog.removed, true);

const savePending = windowObject.WebWindows.fileDialog.save({
  title: "保存文档",
  fileTypes: [{ name: "Word 文档", extensions: ["docx"] }],
  suggestedName: "计划.docx",
  purpose: "write-editor-save"
});
const saveDialog = created.at(-1);
const saveFrame = saveDialog.children.find((item) => item.tagName === "iframe");
const saveUrl = new URL(saveFrame.src);
assert.equal(saveUrl.pathname, "/cloud/browser/private-files.asp");
assert.equal(saveUrl.searchParams.get("action"), "save");
assert.equal(saveUrl.searchParams.get("multiple"), "0");
assert.equal(saveUrl.searchParams.get("suggestedName"), "计划.docx");
windowListeners.get("message")({
  origin: "https://webwindows.test",
  source: saveFrame.contentWindow,
  data: {
    type: "webwindows:cloud-resource-picker-cancelled",
    requestId: "request-123"
  }
});
assert.equal(await savePending, null);

const devicePending = windowObject.WebWindows.fileDialog.open({
  title: "从设备导入",
  extensions: ["png"],
  purpose: "graphics-device-open"
});
const deviceDialog = created.at(-1);
const deviceFrame = deviceDialog.children.find((item) => item.tagName === "iframe");
const deviceBlob = new Blob(["image bytes"], { type: "image/png" });
windowListeners.get("message")({
  origin: "https://webwindows.test",
  source: deviceFrame.contentWindow,
  data: {
    type: "webwindows:cloud-resource-selected",
    requestId: "request-123",
    resource: {
      scope: "device",
      name: "drawing.png",
      path: "private/device/drawing.png",
      nodeId: "device-node-secret",
      blob: deviceBlob
    }
  }
});
const deviceResource = await devicePending;
assert.equal(deviceResource.url, createdBlobUrls[0]);
assert.equal(deviceResource.readUrl, createdBlobUrls[0]);
assert.equal(deviceResource.blob, undefined);
assert.equal(deviceResource.path, undefined);
assert.equal(deviceResource.nodeId, undefined);
assert.equal(windowListeners.has("beforeunload"), true);
windowListeners.get("beforeunload")();
assert.deepEqual(revokedBlobUrls, createdBlobUrls);

const projectBlob = new Blob(["project bytes"], { type: "application/octet-stream" });
const revision = 'W/"13-20261020123456000"';
fetchResponses.push({
  ok: true,
  status: 200,
  headers: { get: (name) => name.toLowerCase() === "etag" ? revision : null },
  blob: async () => projectBlob
});
const versioned = await windowObject.WebWindows.fileDialog.readWithRevision({
  readUrl: "/cloud/browser/private-resource.asp?op=content&path=Designs%2Fdrawing.wwgfx"
});
assert.equal(versioned.blob, projectBlob);
assert.equal(versioned.revision, revision);

function jsonResponse(payload, status = 200) {
  return { ok: status >= 200 && status < 300, status, headers: { get: () => null }, json: async () => payload };
}

const replacementRevision = 'W/"13-20261020124500000"';
fetchResponses.push(
  jsonResponse({ ok: true, revision }),
  jsonResponse({ ok: true, uploadId: "upload-revision-1" }),
  jsonResponse({ ok: true, received: 13 }),
  jsonResponse({ ok: true, saved: true, revision: replacementRevision })
);
const savedResource = await windowObject.WebWindows.fileDialog.write({
  scope: "private",
  path: "Designs/drawing.wwgfx",
  writeUrl: "/cloud/browser/private-resource.asp",
  overwrite: true
}, projectBlob, { overwrite: true });
assert.equal(savedResource.revision, replacementRevision);
const beginRequest = fetchCalls.findLast((call) => call.url.includes("op=begin"));
assert.ok(beginRequest);
assert.equal(new URLSearchParams(beginRequest.options.body).get("expectedRevision"), revision);

fetchResponses.push(
  jsonResponse({ ok: true, uploadId: "upload-revision-2" }),
  jsonResponse({ ok: true, received: 13 }),
  jsonResponse({ ok: false, error: { code: "REVISION_CONFLICT", message: "conflict" } }, 409)
);
await assert.rejects(
  () => windowObject.WebWindows.fileDialog.write({
    scope: "private",
    path: "Designs/drawing.wwgfx",
    writeUrl: "/cloud/browser/private-resource.asp",
    overwrite: true
  }, projectBlob, { overwrite: true, expectedRevision: revision }),
  (error) => error.code === "REVISION_CONFLICT"
);

await assert.rejects(
  () => windowObject.WebWindows.fileDialog.open({
    title: "危险类型",
    fileTypes: [{ extensions: ["../../exe"] }]
  }),
  /至少需要提供/
);

console.log("cloud file dialog contract test passed");
