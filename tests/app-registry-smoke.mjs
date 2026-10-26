import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { MessageChannel } from "node:worker_threads";
import { webcrypto } from "node:crypto";
import vm from "node:vm";

const manifest = JSON.parse(
  await fs.readFile(new URL("../data/apps/system-apps.json", import.meta.url), "utf8")
);
const catalogResponse = structuredClone(manifest);
catalogResponse.apps.push(
  {
    id: "com.example.system-spoof",
    type: "application",
    name: "System source spoof",
    entry: "example/index.html",
    icon: "example/icon.svg",
    sourceType: "system",
    releaseBinding: "system",
    install: { defaultState: "available", source: "repository", uninstallable: true },
    window: { mode: "iframe", singleton: true, width: "640px", height: "480px" }
  },
  {
    id: "com.example.unbound-release",
    type: "application",
    name: "Unbound release claim",
    entry: "example/unbound.html",
    icon: "example/icon.svg",
    sourceType: "developer-release",
    install: { defaultState: "available", source: "repository", uninstallable: true },
    window: { mode: "iframe", singleton: true, width: "640px", height: "480px" }
  }
);
const registrySource = await fs.readFile(
  new URL("../assets/js/app-registry.js", import.meta.url),
  "utf8"
);
const resourceOpenSource = await fs.readFile(
  new URL("../assets/js/resource-open.js", import.meta.url),
  "utf8"
);

const storage = new Map();
const session = new Map();
const events = new Map();
const openedWindows = [];
let graphicsFrame = null;
let mailboxOpenCount = 0;
let aboutOpenCount = 0;
const windowObject = {
  indexedDB: null,
  WebWindows: {},
  crypto: webcrypto,
  MessageChannel,
  confirm: () => true,
  location: { origin: "https://webwindows.test", href: "https://webwindows.test/" },
  addEventListener(type, handler) {
    if (!events.has(type)) events.set(type, []);
    events.get(type).push(handler);
  },
  dispatchEvent() {},
  alert(message) {
    throw new Error(`Unexpected alert: ${message}`);
  },
  openWindow(...args) {
    openedWindows.push(args);
    return args[0];
  },
  openDeskTalkMailbox() {
    mailboxOpenCount += 1;
  },
  openAbout() {
    aboutOpenCount += 1;
  }
};
const documentObject = {
  querySelectorAll(selector) { return selector === "iframe" && graphicsFrame ? [graphicsFrame] : []; }
};

const context = vm.createContext({
  window: windowObject,
  console,
  CustomEvent: class {
    constructor(type, init) {
      this.type = type;
      this.detail = init?.detail;
    }
  },
  document: documentObject,
  MessageChannel,
  crypto: webcrypto,
  Uint8Array,
  URL,
  fetch: async (url) => ({
    ok: true,
    status: 200,
    async json() {
      return String(url).includes("api/function-catalog.asp")
        ? { ...catalogResponse, apps: catalogResponse.apps.filter((app) => app.id !== "webwindows.system.camera") }
        : manifest;
    }
  }),
  localStorage: {
    getItem(key) {
      return storage.has(key) ? storage.get(key) : null;
    },
    setItem(key, value) {
      storage.set(key, String(value));
    }
  },
  sessionStorage: {
    getItem(key) {
      return session.has(key) ? session.get(key) : null;
    },
    setItem(key, value) {
      session.set(key, String(value));
    },
    removeItem(key) {
      session.delete(key);
    }
  },
  Map,
  Object,
  Array,
  String,
  Date,
  Promise,
  Error,
  RegExp,
  JSON,
  URLSearchParams,
  setTimeout,
  clearTimeout
});

vm.runInContext(registrySource, context, { filename: "app-registry.js" });
const apps = windowObject.WebWindows.apps;
await apps.ready();
await new Promise((resolve) => setTimeout(resolve, 0));
const catalogEntries = await apps.listCatalog();
assert.equal(catalogEntries.length, catalogResponse.apps.length);
for (const app of catalogEntries.filter((entry) => entry.type === "application" && entry.id.startsWith("com.aryansoft.webwindows."))) {
  assert.equal(app.sourceType, "legacy-third-party", app.id);
  assert.equal(app.releaseBinding, "legacy-unverified", app.id);
}
const spoofedSystem = catalogEntries.find((entry) => entry.id === "com.example.system-spoof");
assert.equal(spoofedSystem.sourceType, "legacy-third-party");
assert.equal(spoofedSystem.releaseBinding, "legacy-unverified");
const unboundRelease = catalogEntries.find((entry) => entry.id === "com.example.unbound-release");
assert.equal(unboundRelease.sourceType, "developer-release");
assert.equal(unboundRelease.releaseBinding, "legacy-unverified");
const developerStudioApp = catalogEntries.find((entry) => entry.id === "webwindows.system.developer-studio");
assert.equal(developerStudioApp.sourceType, "system");
assert.equal(developerStudioApp.releaseBinding, "system");
assert.equal(windowObject.WebWindows.applicationActions.contract, "webwindows-application-actions-v1");
assert.equal(typeof windowObject.WebWindows.applicationActions.invoke, "function");
const graphicsState = { documentId: "doc_registry_smoke", revision: 0, selectedObjectId: null };
let graphicsClientPort = null;
let graphicsPortSessionId = null;
const graphicsWindow = {
  postMessage(message, targetOrigin, ports) {
    assert.equal(targetOrigin, windowObject.location.origin);
    assert.equal(message.type, "connected");
    graphicsPortSessionId = message.sessionId;
    graphicsClientPort = ports[0];
    graphicsClientPort.onmessage = (event) => {
      if (event.data?.type !== "action.request") return;
      graphicsState.revision += 1;
      graphicsClientPort.postMessage({
        contract: "webwindows-application-actions-v1",
        version: 1,
        type: "action.result",
        sessionId: graphicsPortSessionId,
        requestId: event.data.requestId,
        ok: true,
        documentId: graphicsState.documentId,
        revision: graphicsState.revision,
        selectedObjectId: graphicsState.selectedObjectId
      });
    };
    graphicsClientPort.start?.();
    graphicsClientPort.postMessage({
      contract: "webwindows-application-actions-v1",
      version: 1,
      type: "ready",
      sessionId: graphicsPortSessionId,
      ...graphicsState
    });
  }
};
graphicsFrame = {
  contentWindow: graphicsWindow,
  src: "apps/graphics/dist/index.html?v=2.0.0",
  getAttribute(name) { return name === "src" ? this.src : null; }
};
for (const handler of events.get("message") || []) {
  handler({
    data: { contract: "webwindows-application-actions-v1", version: 1, type: "connect", connectId: "connect_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", appId: "com.aryansoft.webwindows.graphics" },
    source: graphicsWindow,
    origin: windowObject.location.origin,
    ports: []
  });
}
await new Promise((resolve) => setTimeout(resolve, 0));
const applicationAction = await windowObject.WebWindows.applicationActions.invoke({
  targetAppId: "com.aryansoft.webwindows.graphics",
  actionId: "graphics.layer.addShape",
  params: { kind: "ellipse", x: 10, y: 12, width: 80, height: 60, fill: "#ffffff", stroke: "#000000", strokeWidth: 2 }
}, { caller: { kind: "first-party" } });
assert.equal(applicationAction.applied, true);
assert.equal(applicationAction.revision, 1);
graphicsClientPort.postMessage({ contract: "webwindows-application-actions-v1", version: 1, type: "close", sessionId: graphicsPortSessionId });
graphicsClientPort.close();
vm.runInContext(resourceOpenSource, context, { filename: "resource-open.js" });

assert.equal((await apps.listInstalled()).length, 18);
assert.equal((await apps.listCatalog()).length, catalogResponse.apps.length);
const exodusId = "com.aryansoft.webwindows.exodus";
assert.equal(await apps.isInstalled(exodusId), false);
await apps.install(exodusId, { source: "repository" });
assert.equal(await apps.isDesktopVisible(exodusId), true);
await apps.launch(exodusId);
assert.deepEqual(openedWindows.at(-1), [
  "exodus", "出埃及记", "apps/exodus/index.html?v=0.1.0", manifest.apps.find((app) => app.id === exodusId).icon,
  true, "", "1180px", "740px"
]);
await apps.uninstall(exodusId, { retainData: true });
assert.equal(await apps.isInstalled(exodusId), false);
assert.equal((await apps.getInstallation(exodusId)).retainData, true);
const calculatorId = "com.aryansoft.webwindows.calculator";
const calculator = await apps.get(calculatorId);
assert.equal(calculator?.category, "office");
assert.equal(await apps.isInstalled(calculatorId), false);
await fs.access(new URL(`../${calculator.entry.split("?")[0]}`, import.meta.url));
await fs.access(new URL(`../${calculator.icon.split("?")[0]}`, import.meta.url));
await apps.install(calculatorId, { source: "repository" });
assert.equal(await apps.isDesktopVisible(calculatorId), true);
await apps.launch(calculatorId);
assert.deepEqual(openedWindows.at(-1), [
  "calculator", "高级计算器", "apps/calculator/index.html?v=1.0.0", "apps/calculator/icon.svg",
  true, "", "380px", "600px"
]);
await apps.uninstall(calculatorId, { retainData: true });
assert.equal(await apps.isInstalled(calculatorId), false);
assert.equal((await apps.getInstallation(calculatorId)).retainData, true);
assert.equal(await apps.isDesktopVisible("com.aryansoft.webwindows.sheet"), true);
await apps.setDesktopVisible("com.aryansoft.webwindows.sheet", false);
assert.equal(await apps.isDesktopVisible("com.aryansoft.webwindows.sheet"), false);
await apps.setDesktopVisible("com.aryansoft.webwindows.sheet", true);

await apps.launch("webwindows.system.camera");
assert.deepEqual(openedWindows.at(-1), [
  "camera",
  "相机",
  "camera.html?v=20261005-camera-ui-1",
  "assets/icons/camera.svg",
  true,
  "",
  "1180px",
  "780px"
]);

await apps.launch("webwindows.system.settings");
assert.deepEqual(openedWindows.at(-1), [
  "settings",
  "设置",
  "settings.html?v=20260923-startup-1",
  "assets/icons/settings.png",
  true,
  "",
  "900px",
  "640px"
]);

await apps.launch("webwindows.system.function-center");
assert.deepEqual(openedWindows.at(-1), [
  "function-center",
  "功能中心",
  "function-center.html?v=20261022-uninstall-flow-1",
  "assets/icons/function-center.svg",
  true,
  "",
  "980px",
  "700px"
]);

await apps.launch("webwindows.system.developer-studio");
assert.deepEqual(openedWindows.at(-1), [
  "developer-studio",
  "Developer Studio",
  "developer-studio.html?v=20260901-workbench-2",
  "assets/icons/code.svg",
  true,
  "",
  "1280px",
  "800px"
]);

await apps.launch("webwindows.system.guide", { url: "guide.html?topic=cloud-files" });
assert.deepEqual(openedWindows.at(-1), [
  "guide",
  "使用向导",
  "guide.html?topic=cloud-files",
  "assets/icons/guide.svg",
  true,
  "",
  "1060px",
  "740px"
]);

await apps.launch("webwindows.system.navigation");
assert.deepEqual(openedWindows.at(-1), [
  "road",
  "问道",
  "road.html?v=20260924-1",
  "assets/icons/navigation.svg",
  true,
  "",
  "1120px",
  "760px"
]);

const sheetResource = { name: "budget.xlsx" };
assert.equal(
  (await apps.resolveResource(sheetResource)).app.id,
  "com.aryansoft.webwindows.sheet"
);

const expectedAssociations = new Map([
  ["report.docx", "com.aryansoft.webwindows.write"],
  ["legacy.doc", "com.aryansoft.webwindows.write"],
  ["slides.pptx", "com.aryansoft.webwindows.slide"],
  ["legacy.ppt", "com.aryansoft.webwindows.slide"],
  ["photo.jpg", "webwindows.system.file-preview"],
  ["photo.webp", "webwindows.system.file-preview"],
  ["manual.pdf", "webwindows.system.file-preview"],
  ["notes.txt", "webwindows.system.file-preview"],
  ["readme.md", "webwindows.system.file-preview"],
  ["data.json", "webwindows.system.file-preview"]
]);
for (const [name, appId] of expectedAssociations) {
  assert.equal((await apps.resolveResource({ name })).app.id, appId, name);
}

await apps.launch("com.aryansoft.webwindows.write");
assert.equal(openedWindows.at(-1)[0], "WriteEditor");
assert.equal(openedWindows.at(-1)[2], "worker_WriteEditor.html?v=20260729-mobile-2");

await apps.launch("com.aryansoft.webwindows.slide");
assert.equal(openedWindows.at(-1)[0], "SlideEditor");
assert.equal(openedWindows.at(-1)[2], "worker_SlideEditor.html?v=20260729-mobile-2");

await apps.launch("com.aryansoft.webwindows.dreama");
assert.equal(openedWindows.at(-1)[0], "edge");
assert.equal(openedWindows.at(-1)[2], "dreama.html");
assert.equal(openedWindows.at(-1)[4], true);

await apps.launch("webwindows.system.mailbox");
await apps.launch("webwindows.system.about");
assert.equal(mailboxOpenCount, 1);
assert.equal(aboutOpenCount, 1);

await windowObject.openResource({
  protocol: "webwindows-cloud-resource",
  name: "cloud-report.docx",
  path: "docs/cloud-report.docx",
  url: "cloud/browser/openResource.asp?path=docs%2Fcloud-report.docx",
  permissions: { edit: true }
});
assert.match(openedWindows.at(-1)[0], /^write-/);
assert.match(openedWindows.at(-1)[2], /^worker_WriteEditor\.html\?/);

await windowObject.openResource({
  protocol: "webwindows-cloud-resource",
  name: "deck.pptx",
  path: "slides/deck.pptx",
  url: "cloud/browser/openResource.asp?path=slides%2Fdeck.pptx",
  permissions: { edit: false }
});
assert.match(openedWindows.at(-1)[0], /^slide-/);
assert.match(openedWindows.at(-1)[2], /^worker_SlideEditor\.html\?/);

await windowObject.openResource({
  protocol: "webwindows-cloud-resource",
  name: "manual.pdf",
  path: "manual.pdf",
  url: "cloud/browser/openResource.asp?path=manual.pdf"
});
assert.match(openedWindows.at(-1)[0], /^resource-/);
assert.match(openedWindows.at(-1)[2], /^\/pdf-viewer\.html\?/);
assert.equal(new URL(openedWindows.at(-1)[2], windowObject.location.origin).searchParams.get('readUrl'),
  'cloud/browser/openResource.asp?path=manual.pdf');

await apps.uninstall("com.aryansoft.webwindows.sheet", { retainData: true });
assert.equal(await apps.resolveResource(sheetResource), null);
assert.equal(
  (await apps.getInstallation("com.aryansoft.webwindows.sheet")).retainData,
  true
);

session.set("webwindows_user", JSON.stringify({ username: "alice" }));
assert.equal(await apps.isInstalled("com.aryansoft.webwindows.sheet"), true);
await apps.uninstall("com.aryansoft.webwindows.sheet");
assert.equal(await apps.isInstalled("com.aryansoft.webwindows.sheet"), false);
assert.equal(
  (await apps.getInstallation("com.aryansoft.webwindows.sheet")).syncPending,
  true
);
session.delete("webwindows_user");
assert.equal(await apps.isInstalled("com.aryansoft.webwindows.sheet"), false);

await apps.install("com.aryansoft.webwindows.sheet", { source: "test" });
assert.equal(
  (await apps.resolveResource(sheetResource)).app.id,
  "com.aryansoft.webwindows.sheet"
);

await assert.rejects(
  () => apps.uninstall("webwindows.system.settings"),
  /不能卸载/
);
await assert.rejects(
  () => apps.uninstall("com.aryansoft.webwindows.news"),
  /不能卸载/
);
await apps.setDesktopVisible("com.aryansoft.webwindows.news", false);
assert.equal(
  await apps.isDesktopVisible("com.aryansoft.webwindows.news"),
  false
);

await windowObject.openWindow(
  "news",
  "被兼容层覆盖的标题",
  "ignored.html",
  "ignored.png",
  true,
  "",
  "1px",
  "1px"
);
assert.equal(openedWindows.at(-1)[0], "news");
assert.equal(openedWindows.at(-1)[3], "assets/icons/news.png");
assert.equal(openedWindows.at(-1)[6], "820px");

console.log("app-registry smoke test passed");
