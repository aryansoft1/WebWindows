import assert from "node:assert/strict";
import fs from "node:fs/promises";
import vm from "node:vm";
import JSZip from "jszip";
import { indexedDB } from "fake-indexeddb";
import { typescript as ts } from "../node_modules/monaco-editor/esm/vs/languages/features/typescript/lib/typescriptServices.js";
import { libFileMap } from "../node_modules/monaco-editor/esm/vs/languages/features/typescript/lib/lib.js";
import { createDeveloperTemplate, listDeveloperTemplates } from "../webwindows-vue/src/developer-studio/project/api-templates.js";
import { ProjectRepository } from "../webwindows-vue/src/developer-studio/project/project-repository.js";
import { createProjectSnapshot } from "../webwindows-vue/src/developer-studio/snapshot/project-snapshot.js";
import { buildProjectPackage } from "../webwindows-vue/src/developer-studio/build/deterministic-builder.js";
import { loadStudioContracts } from "./helpers/load-studio-contracts.mjs";

// Uses Monaco's own TypeScript service, the public SDK, and real DOM libraries.
// Templates, IndexedDB records, and ZIPs stay in memory and are removed below.
const sdk = await fs.readFile(new URL("../data/sdk/webwindows-public-api-v1.d.ts", import.meta.url), "utf8");
const servicesSdk = await fs.readFile(new URL("../data/sdk/webwindows-function-services-v1.d.ts", import.meta.url), "utf8");
const options = {
  allowJs: true, checkJs: true, noEmit: true, allowNonTsExtensions: true,
  target: ts.ScriptTarget.ES2022, lib: ["lib.es2022.d.ts", "lib.dom.d.ts"]
};
const files = new Map(Object.entries(libFileMap).map(([name, text]) => [`/${name}`, text]));
files.set("/sdk.d.ts", sdk);
files.set("/function-services.d.ts", servicesSdk);
files.set("/probe.js", "");
let version = 0;
const host = {
  getCompilationSettings: () => options,
  getScriptFileNames: () => ["/probe.js", "/sdk.d.ts", "/function-services.d.ts"],
  getScriptVersion: (path) => path === "/probe.js" ? String(version) : "0",
  getScriptSnapshot: (path) => files.has(path) ? ts.ScriptSnapshot.fromString(files.get(path)) : undefined,
  getCurrentDirectory: () => "/",
  getDefaultLibFileName: () => "/lib.d.ts",
  fileExists: (path) => files.has(path),
  readFile: (path) => files.get(path),
  readDirectory: () => [],
  useCaseSensitiveFileNames: () => true,
  getNewLine: () => "\n"
};
const service = ts.createLanguageService(host);
const setProbe = (source) => { files.set("/probe.js", source); version += 1; };
const sourceFile = ts.createSourceFile("/sdk.d.ts", sdk, ts.ScriptTarget.ES2022, true);
const interfaces = new Map();
function collectInterfaces(node) {
  if (ts.isInterfaceDeclaration(node)) interfaces.set(node.name.text, node);
  ts.forEachChild(node, collectInterfaces);
}
collectInterfaces(sourceFile);

const apiScopes = [
  ["WebWindows", "WebWindowsNamespace"],
  ["WebWindows.device", "DeviceAPI"],
  ["WebWindows.device.system", "DeviceSystemAPI"],
  ["WebWindows.device.runtime", "DeviceRuntimeAPI"],
  ["WebWindows.device.network", "DeviceNetworkAPI"],
  ["WebWindows.device.battery", "DeviceBatteryAPI"],
  ["WebWindows.device.display", "DeviceDisplayAPI"],
  ["WebWindows.device.audio", "DeviceAudioAPI"],
  ["WebWindows.device.storage", "DeviceStorageAPI"],
  ["WebWindows.device.power", "DevicePowerAPI"],
  ["WebWindows.fileDialog", "CloudFileDialogAPI"],
  ["WebWindows.dialog", "SystemDialogAPI"],
  ["WebWindowsApplicationActionsV1", "ApplicationActionsV1"]
];

try {
  let documentedMethods = 0;
  for (const [expression, interfaceName] of apiScopes) {
    const declaration = interfaces.get(interfaceName);
    assert.ok(declaration, interfaceName);
    const probe = `${expression}.`;
    setProbe(probe);
    const completion = service.getCompletionsAtPosition("/probe.js", probe.length, {});
    const names = new Set(completion?.entries.map((entry) => entry.name));
    for (const member of declaration.members) {
      if (!member.name) continue;
      const name = member.name.getText(sourceFile);
      assert.ok(names.has(name), `${expression}.${name} must appear in completion`);
      if (!ts.isMethodSignature(member)) continue;
      const hoverProbe = `${expression}.${name}`;
      setProbe(hoverProbe);
      const info = service.getQuickInfoAtPosition("/probe.js", hoverProbe.length - 1);
      assert.ok(ts.displayPartsToString(info?.documentation).trim(), `${expression}.${name} needs hover documentation`);
      documentedMethods += 1;
    }
  }
  setProbe("WebWindows.");
  const publicNames = service.getCompletionsAtPosition("/probe.js", "WebWindows.".length, {}).entries.map((item) => item.name);
  assert.equal(publicNames.includes("apps"), false, "Host-internal APIs must not enter public completion");
  assert.equal(publicNames.includes("applicationActions"), false, "Application Actions use their versioned public global");
  assert.equal(publicNames.includes("appData"), true, "Function Services must be loaded from its additive SDK definition.");
  setProbe("WebWindows.appData.");
  const dataCompletions = new Set(service.getCompletionsAtPosition("/probe.js", "WebWindows.appData.".length, {}).entries.map((item) => item.name));
  for (const name of ["get", "set", "remove", "keys", "clear"]) assert.ok(dataCompletions.has(name), "appData." + name);
  const signatureProbe = "WebWindows.fileDialog.write(";
  setProbe(signatureProbe);
  const signatures = service.getSignatureHelpItems("/probe.js", signatureProbe.length, {});
  assert.deepEqual(signatures.items[0].parameters.map((item) => item.name), ["resource", "content", "options"]);
  for (const [probe, expected] of [
    ['WebWindows.device.on("', ["webwindows:battery-change", "webwindows:device-ready"]],
    ['WebWindowsApplicationActionsV1.invoke({ targetAppId: "com.aryansoft.webwindows.graphics", actionId: "', ["graphics.layer.addShape", "graphics.selection.setProperties"]]
  ]) {
    setProbe(probe);
    const names = new Set(service.getCompletionsAtPosition("/probe.js", probe.length, {})?.entries.map((item) => item.name));
    for (const name of expected) assert.ok(names.has(name), `${name} needs contextual string completion`);
  }

  const contracts = await loadStudioContracts();
  const databaseName = `studio-api-development-${crypto.randomUUID()}`;
  const repository = new ProjectRepository({ indexedDB, databaseName });
  const projectIds = [];
  const templates = listDeveloperTemplates();
  let helloHash;
  try {
    assert.equal(templates.length, 8);
    for (const definition of templates) {
      const template = createDeveloperTemplate(definition.id);
      const script = template.files.find((file) => file.path === "scripts/app.js").content;
      assert.doesNotThrow(() => new vm.Script(script), `${definition.id} must be classic JavaScript`);
      setProbe(script);
      const diagnostics = service.getSyntacticDiagnostics("/probe.js").concat(service.getSemanticDiagnostics("/probe.js"));
      assert.deepEqual(diagnostics.map((item) => `${item.code}: ${ts.flattenDiagnosticMessageText(item.messageText, " ")}`), [], `${definition.id} has editor diagnostics`);
      const project = await repository.createProject(template);
      projectIds.push(project.uuid);
      const snapshot = await createProjectSnapshot(repository, project.uuid);
      const build = await buildProjectPackage(snapshot, { contracts });
      assert.equal(build.artifactReady, true, `${definition.id}: ${JSON.stringify(build.validationReport.diagnostics)}`);
      const archive = await JSZip.loadAsync(build.zipBytes, { checkCRC32: true });
      assert.ok(archive.file("manifest.json"));
      assert.ok(archive.file("scripts/app.js"));
      if (definition.id === "hello") helloHash = build.sha256;
    }

    const graphicsScript = createDeveloperTemplate("graphics-actions").files.find((file) => file.path === "scripts/app.js").content;
    setProbe(`${graphicsScript}\ninvoke({ targetAppId, actionId: "graphics.layer.typo", params: { garbage: true } });`);
    assert.ok(service.getSemanticDiagnostics("/probe.js").some((item) => item.code === 2322), "Action helpers must preserve SDK action-name and parameter checking");
    await verifyCloudWorkflow();
  } finally {
    for (const id of projectIds) await repository.deleteProject(id);
    await repository.close();
    await new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase(databaseName);
      request.onsuccess = resolve;
      request.onerror = () => reject(request.error);
    });
  }
  console.log(`developer studio API development passed: ${apiScopes.length} completion scopes, ${documentedMethods} documented signatures, ${templates.length} valid packages; hello SHA-256 ${helloHash}`);
} finally {
  service.dispose();
}

async function verifyCloudWorkflow() {
  const elements = new Map();
  const getElement = (id) => {
    if (!elements.has(id)) elements.set(id, { value: "", textContent: "", handlers: {}, addEventListener(type, handler) { this.handlers[type] = handler; } });
    return elements.get(id);
  };
  let selected;
  let saveTarget = null;
  let failRead = false;
  const writes = [], exports = [];
  const fileApi = {
    open: async () => selected,
    readWithRevision: async () => {
      if (failRead) throw new Error("read failed");
      return { blob: new Blob(["loaded text"]), revision: selected.scope === "private" ? "r1" : null };
    },
    write: async (target, content, options) => { writes.push({ target, content, options }); return { ...target, revision: "r2" }; },
    saveBlob: async (_options, content) => { exports.push(content); return { scope: "private", name: "copy.txt", writeUrl: "/copy", revision: "r1" }; },
    save: async () => saveTarget
  };
  const script = createDeveloperTemplate("cloud-files").files.find((file) => file.path === "scripts/app.js").content;
  vm.runInNewContext(script, { document: { getElementById: getElement }, window: { WebWindows: { fileDialog: fileApi } }, Blob });
  const click = (id) => getElement(id).handlers.click();
  selected = { scope: "private", name: "first.txt", writeUrl: "/first" };
  await click("open");
  assert.equal(getElement("editor").value, "loaded text");
  selected = { scope: "private", name: "failed.txt", writeUrl: "/failed" };
  failRead = true;
  await click("open");
  await click("save");
  assert.equal(writes[0].target.name, "first.txt", "A failed open must keep the previous editing target");
  assert.equal(writes[0].options.expectedRevision, "r1");
  failRead = false;
  selected = { scope: "public", name: "public.txt" };
  await click("open");
  await click("save");
  assert.equal(writes.length, 1, "Public resources must not use private-resource overwrite");
  assert.equal(exports.length, 1, "Public resources must be saved as a private copy");
  saveTarget = { scope: "private", name: "new.txt", writeUrl: "/new", overwrite: false };
  await click("save-as");
  assert.equal(writes[1].options.overwrite, false, "A new save target must not request an overwrite revision");
}
