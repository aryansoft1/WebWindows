import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import http from "node:http";
import { extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { chromium } from "@playwright/test";
import config from "../webwindows-vue/vite.developer-studio.config.js";

// A disposable local build and browser profile verify actual editor commands,
// workers and IndexedDB writes. No production output or user project is touched.
const root = fileURLToPath(new URL("../", import.meta.url));
const temporaryRoot = join(root, "tmp");
await fs.mkdir(temporaryRoot, { recursive: true });
const temporary = await fs.mkdtemp(join(temporaryRoot, "studio-editor-"));
const outDir = join(temporary, "dist-developer-studio");
const environment = { TEMP: process.env.TEMP, TMP: process.env.TMP };
process.env.TEMP = temporary;
process.env.TMP = temporary;
let server;
let context;

try {
  console.log("Building isolated Studio editor candidate...");
  await build({ ...config, root, configFile: false, logLevel: "warn",
    cacheDir: join(temporary, "vite-cache"), build: { ...config.build, outDir } });
  const assets = await fs.readdir(join(outDir, "assets"));
  const runtimeChunk = assets.find((name) => /^monaco-runtime-.*\.js$/.test(name));
  assert.ok(runtimeChunk, "Monaco remains a lazy local chunk");
  const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".ts": "text/plain", ".woff2": "font/woff2" };
  server = http.createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      const built = pathname.startsWith("/dist-developer-studio/");
      const base = built ? outDir : root;
      const path = resolve(base, "." + (built ? pathname.slice("/dist-developer-studio".length) : pathname));
      const child = relative(base, path);
      if (isAbsolute(child) || child === ".." || child.startsWith(".." + sep)) return response.writeHead(403).end();
      const content = await fs.readFile(path);
      response.writeHead(200, { "Content-Type": (types[extname(path)] || "application/octet-stream") + "; charset=utf-8", "Cache-Control": "no-store" });
      response.end(content);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((accept, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", accept); });
  const origin = "http://127.0.0.1:" + server.address().port;
  const executablePath = [process.env.WEBWINDOWS_TEST_BROWSER, chromium.executablePath(),
    "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"]
    .find((path) => path && existsSync(path));
  assert.ok(executablePath, "Local Chromium is required");
  context = await chromium.launchPersistentContext(join(temporary, "profile"), { executablePath, headless: true,
    viewport: { width: 1360, height: 900 }, acceptDownloads: false });
  await context.addInitScript(() => {
    if (window === window.top) {
      localStorage.setItem("lang", "zh");
      localStorage.setItem("webwindows-developer-studio-theme", "light");
    }
  });
  const external = [];
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin || ["blob:", "data:"].includes(url.protocol)) return route.continue();
    external.push(url.origin);
    return route.abort();
  });
  const page = context.pages()[0];
  page.setDefaultTimeout(10000);
  const errors = [];
  const workers = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => { if (/\.worker-.*\.js$/.test(response.url())) workers.push(response.status()); });
  await page.goto(origin + "/developer-studio.html", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "＋ 新建功能", exact: true }).click();
  assert.equal(await page.locator(".studio-template-card").count(), 9);
  assert.equal(await page.locator(".studio-template-categories button").count(), 6);
  await page.getByRole("button", { name: "文件与数据 2", exact: true }).click();
  assert.equal(await page.locator(".studio-template-card").count(), 2);
  await page.locator(".studio-template-search input").fill("appData");
  assert.equal(await page.locator(".studio-template-card").count(), 1);
  await page.locator(".studio-template-search input").fill("不存在的模板");
  assert.equal(await page.locator(".studio-template-empty").count(), 1);
  assert.equal(await page.locator(".studio-dialog button[type=submit]").isDisabled(), true);
  await page.locator(".studio-template-search input").fill("");
  await page.getByRole("button", { name: "全部模板 9", exact: true }).click();
  await page.setViewportSize({ width: 390, height: 720 });
  assert.equal(await page.locator(".studio-dialog").evaluate((node) => node.scrollWidth <= node.clientWidth + 1), true, "Template descriptions must not overflow on a phone.");
  assert.equal(await page.locator(".studio-template-grid").evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(" ").length), 1);
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.locator('input[name="project-template"][value="hello"]').check();
  await page.locator(".studio-dialog").getByRole("button", { name: "继续", exact: true }).click();
  await page.locator(".studio-dialog input[aria-label='输入值']").fill("Disposable Editor Test");
  await page.locator(".studio-dialog").getByRole("button", { name: "继续", exact: true }).click();
  await page.locator(".monaco-editor .view-lines").first().waitFor();
  await page.evaluate(async (chunk) => {
    const imported = await import("/dist-developer-studio/assets/" + chunk);
    const runtime = typeof imported.configureStudioMonaco === "function" ? imported
      : Object.values(imported).find((value) => typeof value?.configureStudioMonaco === "function");
    window.editorTest = (await runtime.configureStudioMonaco()).monaco;
  }, runtimeChunk);

  async function openFile(path) {
    await page.locator('.tree-row[title="' + path + '"]').click();
    await page.getByRole("tab", { name: path, exact: true }).waitFor();
    await page.waitForFunction((path) => window.editorTest.editor.getEditors()[0]?.getModel()?.uri.path.endsWith("/" + path), path);
  }
  const value = () => page.evaluate(() => window.editorTest.editor.getEditors()[0].getValue());
  const setValue = (text) => page.evaluate((text) => {
    const editor = window.editorTest.editor.getEditors()[0];
    editor.setValue(text); editor.setPosition({ lineNumber: 1, column: 1 }); editor.focus();
  }, text);
  const original = {};
  for (const path of ["index.html", "styles/app.css", "scripts/app.js", "manifest.json"]) {
    await openFile(path); original[path] = await value();
  }
  const formatInputs = [
    ["index.html", "<main><h1>Hello</h1><section><p>Studio</p></section></main>\n"],
    ["styles/app.css", "body{color:red;margin:0;}\n"],
    ["scripts/app.js", 'function greet(name){return {message:"Hello "+name};}\n'],
    ["manifest.json", '{"hello":true,"nested":{"count":1}}\n']
  ];
  for (const [path, text] of formatInputs) {
    await openFile(path);
    await setValue(text);
    await page.waitForFunction(() => window.editorTest.editor.getEditors()[0].getAction("editor.action.formatDocument")?.isSupported());
    await page.locator(".editor-statusbar").getByRole("button", { name: "格式化", exact: true }).click();
    await page.waitForFunction((input) => window.editorTest.editor.getEditors()[0].getValue() !== input, text);
    if (path.endsWith(".js")) {
      assert.match(await value(), /function greet\(name\) \{ return \{ message: "Hello " \+ name \}; \}/,
        "JavaScript formatter applies spacing without requiring multiline output");
    } else assert.match(await value(), /\n\s+\S/, path + " formatter must apply indentation");
    await page.keyboard.press("Control+z");
    assert.equal(await value(), text, path + " formatting must be undoable");
    await setValue(original[path]);
  }
  console.log("HTML/CSS/JavaScript/JSON formatting and undo passed");

  await openFile("scripts/app.js");
  await setValue("");
  await page.keyboard.type("WebWindows.device.");
  await page.locator(".suggest-widget.visible .monaco-list-row").filter({ hasText: "battery" }).first().waitFor();
  await page.keyboard.press("Escape");
  await setValue("WebWindows.dialog.confirm");
  await page.keyboard.press("End");
  await page.keyboard.type("(");
  await page.locator(".parameter-hints-widget.visible").waitFor();
  await page.keyboard.press("Escape");
  await setValue("const sample = 1;   \n");
  await page.getByRole("button", { name: "编辑", exact: true }).click();
  await page.getByRole("button", { name: "清理行尾空白", exact: true }).click();
  await page.waitForFunction(() => !/ +\n/.test(window.editorTest.editor.getEditors()[0].getValue()));
  assert.equal(await value(), "const sample = 1;\n");
  console.log("Automatic SDK suggestions, parameter hints and whitespace cleanup passed");

  const longText = Array.from({ length: 120 }, (_, index) => `// line ${index + 1}`).join("\n") + "\n";
  await setValue(longText);
  const previousView = await page.evaluate(() => {
    const editor = window.editorTest.editor.getEditors()[0];
    editor.setPosition({ lineNumber: 70, column: 4 }); editor.revealLineInCenter(70);
    editor.pushUndoStop(); editor.executeEdits("test", [{ range: new window.editorTest.Range(70, 4, 70, 4), text: "edited " }]); editor.pushUndoStop();
    editor.setScrollTop(1100, 1 /* Immediate */);
    return { position: editor.getPosition(), scrollTop: editor.getScrollTop() };
  });
  await openFile("styles/app.css");
  await openFile("scripts/app.js");
  const restoredView = await page.evaluate(() => { const editor = window.editorTest.editor.getEditors()[0]; return { position: editor.getPosition(), scrollTop: editor.getScrollTop() }; });
  assert.deepEqual(restoredView.position, previousView.position);
  assert.ok(Math.abs(restoredView.scrollTop - previousView.scrollTop) < 2, "Tab switch restores scroll position");
  await page.keyboard.press("Control+z");
  assert.equal(await value(), longText, "Tab switch preserves undo history");
  await page.evaluate(() => { for (const path of ["index.html", "manifest.json", "styles/app.css"]) document.querySelector('.tree-row[title="' + path + '"]').click(); });
  await page.waitForFunction(() => document.querySelector('.editor-tab.active')?.dataset.path === "styles/app.css");
  assert.ok((await page.evaluate(() => window.editorTest.editor.getEditors()[0].getModel().uri.path)).endsWith("/styles/app.css"));

  await openFile("scripts/app.js");
  await page.evaluate(() => {
    window.originalTestPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, ...args) {
      if (this.name === "files" && value.path === "scripts/app.js") throw new Error("simulated editor save failure");
      return window.originalTestPut.call(this, value, ...args);
    };
  });
  await setValue("// unsaved close must stay open\n");
  await page.locator('.editor-tab[data-path="scripts/app.js"] .editor-tab-close').click();
  await page.locator(".studio-status").filter({ hasText: "simulated editor save failure" }).waitFor();
  assert.equal(await page.locator('.editor-tab[data-path="scripts/app.js"] .dirty-dot').count(), 1);
  await page.evaluate(() => { IDBObjectStore.prototype.put = window.originalTestPut; delete window.originalTestPut; });
  await page.locator('.editor-tab[data-path="scripts/app.js"] .editor-tab-close').click();
  await page.locator('.editor-tab[data-path="scripts/app.js"]').waitFor({ state: "detached" });
  await page.getByRole("button", { name: "文件", exact: true }).click();
  await page.getByRole("button", { name: "关闭全部标签", exact: true }).click();
  await page.locator(".empty-editor").waitFor();
  await page.waitForFunction(async () => {
    const database = await new Promise((accept, reject) => { const request = indexedDB.open("webwindows-developer-studio-v1"); request.onsuccess = () => accept(request.result); request.onerror = () => reject(request.error); });
    try {
      const projects = await new Promise((accept, reject) => { const request = database.transaction("projects").objectStore("projects").getAll(); request.onsuccess = () => accept(request.result); request.onerror = () => reject(request.error); });
      return projects.length === 1 && projects[0].editorState.openFiles.length === 0;
    } finally { database.close(); }
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator(".empty-editor").waitFor();
  assert.equal(await page.getByRole("tab").count(), 0, "Closed tabs stay closed after reload");
  await page.getByRole("button", { name: "＋ 新建功能", exact: true }).click();
  await page.locator('input[name="project-template"][value="app-data"]').check();
  await page.locator(".studio-dialog").getByRole("button", { name: "继续", exact: true }).click();
  await page.locator(".studio-dialog input[aria-label='输入值']").fill("Disposable App Data Test");
  await page.locator(".studio-dialog").getByRole("button", { name: "继续", exact: true }).click();
  await page.locator(".monaco-editor .view-lines").first().waitFor();
  await page.locator(".run-button").click();
  const previewHost = page.frameLocator(".preview-host-frame");
  const sandbox = previewHost.frameLocator("#previewSurface iframe");
  await sandbox.locator("#status").filter({ hasText: "已恢复当前项目的数据。" }).waitFor();
  await sandbox.locator("#editor").fill("persisted through isolated Preview");
  await sandbox.getByRole("button", { name: "保存笔记", exact: true }).click();
  await sandbox.locator("#status").filter({ hasText: "已保存。" }).waitFor();
  const previousFrame = await previewHost.locator("#previewSurface iframe").elementHandle();
  await page.getByTitle("重新运行 (F5)", { exact: true }).click();
  await previousFrame.waitForElementState("hidden");
  await sandbox.locator("#status").filter({ hasText: "已恢复当前项目的数据。" }).waitFor();
  assert.equal(await sandbox.locator("#editor").inputValue(), "persisted through isolated Preview");
  await page.locator(".project-actions").getByRole("button", { name: "删除", exact: true }).click();
  await page.locator(".studio-dialog").getByRole("button", { name: "确认", exact: true }).click();
  await page.locator(".studio-status").filter({ hasText: "项目及其应用数据已删除。" }).waitFor();
  assert.equal(await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => { const request = indexedDB.open("webwindows-function-data-v1"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    try { return await new Promise((resolve, reject) => { const request = db.transaction("values").objectStore("values").count(); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); }); }
    finally { db.close(); }
  }), 0, "Deleting a disposable project must clean up its app-data partition.");
  assert.deepEqual(errors, [], "Editor bootstrap must not report unknown Monaco services");
  assert.deepEqual(external, [], "Editor uses local resources only");
  assert.ok(workers.length >= 4 && workers.every((status) => status === 200), "Local language workers load successfully");
  console.log("Tab close/save failure/view state/undo/rapid switch/persistence passed; no pageerror");
  console.log("9 categorized templates/search/mobile layout and real sandbox app-data save/reload/delete passed");
  console.log("developer studio editor browser smoke tests passed");
} finally {
  await context?.close().catch(() => {});
  if (server) { server.closeAllConnections(); await new Promise((accept) => server.close(accept)); }
  for (const key of ["TEMP", "TMP"]) { if (environment[key] === undefined) delete process.env[key]; else process.env[key] = environment[key]; }
  if (relative(temporaryRoot, temporary).startsWith("studio-editor-") && temporary.startsWith(temporaryRoot + sep)) await fs.rm(temporary, { recursive: true, force: true });
}
