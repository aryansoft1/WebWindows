import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const portProbe = createServer();
await new Promise((resolve, reject) => {
  portProbe.once("error", reject);
  portProbe.listen(0, "127.0.0.1", resolve);
});
const port = portProbe.address().port;
await new Promise((resolve, reject) => portProbe.close((error) => error ? reject(error) : resolve()));

const server = spawn(process.execPath, ["tools/static-server.mjs", String(port)], {
  cwd: root,
  stdio: ["ignore", "pipe", "pipe"]
});
const origin = `http://127.0.0.1:${port}`;
let browser;
let startupTimer;
const taskTempParent = path.join(root, "tmp");
await mkdir(taskTempParent, { recursive: true });
const taskTemp = await mkdtemp(path.join(taskTempParent, "deskshadow-browser-"));
const previousTemp = process.env.TEMP;
const previousTmp = process.env.TMP;
process.env.TEMP = process.env.TMP = taskTemp;

try {
  await Promise.race([
    new Promise((resolve, reject) => {
      let output = "";
      server.stdout.on("data", (chunk) => {
        output += chunk.toString();
        if (output.includes(`[static-server] http://127.0.0.1:${port}/`)) resolve();
      });
      server.stderr.on("data", (chunk) => { output += chunk.toString(); });
      server.once("error", reject);
      server.once("exit", (code) => reject(new Error(`Static server exited before ready (${code}).`)));
    }),
    new Promise((_, reject) => { startupTimer = setTimeout(() => reject(new Error("Static server did not become ready.")), 8000); })
  ]);
  clearTimeout(startupTimer);

  const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
  browser = await chromium.launch({ headless: true, downloadsPath: taskTemp, ...(existsSync(chrome) ? { executablePath: chrome } : {}) });
  const context = await browser.newContext({ locale: "zh-CN", viewport: { width: 1360, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const pageErrors = [];
  const externalRequests = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("request", (request) => {
    if (!request.url().startsWith(origin) && !request.url().startsWith(`blob:${origin}/`)) externalRequests.push(request.url());
  });
  const cloudDialogMock = `(() => {
    const state = window.__deskshadowCloudDialog = { openCalls: [], readCalls: [], saves: [], nextResource: null };
    window.WebWindows = window.WebWindows || {};
    window.WebWindows.fileDialog = {
      open: async (options) => {
        state.openCalls.push(options);
        const selected = state.nextResource;
        state.nextResource = null;
        if (options.multiple) return Array.isArray(selected) ? selected : (selected ? [selected] : []);
        return Array.isArray(selected) ? (selected[0] || null) : selected;
      },
      read: async (resource) => { state.readCalls.push(resource.name); return resource.blob; },
      saveBlob: async (options, blob) => {
        state.saves.push({ options, blob });
        return { scope: "private", name: options.suggestedName, path: "DeskShadow/" + options.suggestedName };
      }
    };
  })();`;
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith(`${origin}/assets/js/cloud-file-dialog.js`)) {
      return route.fulfill({ status: 200, contentType: "text/javascript", body: cloudDialogMock });
    }
    return url.startsWith(origin) ? route.continue() : route.abort();
  });

  const response = await page.goto(`${origin}/developer-samples/zhuoying-deskshadow/`, { waitUntil: "networkidle" });
  assert.equal(response.status(), 200, "DeskShadow entry should load from the static server");
  assert.match(await page.title(), /桌影/, "the page title should identify DeskShadow");
  assert.equal(await page.locator('input[type="file"]').count(), 0, "DeskShadow must not include browser-native file inputs");
  await page.locator("#btn-new").click();
  const project = await page.evaluate(() => JSON.parse(localStorage.getItem("ww.deskshadow.project.v1") || "null"));
  assert.ok(project && Array.isArray(project.clips), "New Project should persist a project model in the isolated browser context");

  const projectToOpen = await page.evaluate(() => ({ ...ZY.project.data, name: "Cloud Picked Project" }));
  await page.evaluate((data) => {
    window.__deskshadowCloudDialog.nextResource = {
      name: "cloud-picked.zhuoying.json",
      mimeType: "application/json",
      blob: new Blob([JSON.stringify(data)], { type: "application/json" })
    };
  }, projectToOpen);
  await page.locator("#btn-open").click();
  await page.waitForFunction(() => ZY.project.data.name === "Cloud Picked Project");
  const projectOpenOptions = await page.evaluate(() => window.__deskshadowCloudDialog.openCalls[0]);
  assert.equal(projectOpenOptions.purpose, "deskshadow-project-open", "Open Project should use the WebWindows cloud picker");
  assert.equal(projectOpenOptions.location, "private", "Open Project should start in private cloud files");
  assert.equal(projectOpenOptions.fileTypes[0].extensions[0], "json", "Open Project should filter to JSON projects");

  await page.locator("#btn-save").click();
  await page.waitForFunction(() => window.__deskshadowCloudDialog.saves.length === 1);
  const savedProject = await page.evaluate(async () => {
    const save = window.__deskshadowCloudDialog.saves[0];
    return { options: save.options, project: JSON.parse(await save.blob.text()) };
  });
  assert.equal(savedProject.options.purpose, "deskshadow-project-save", "Save Project should use WebWindows fileDialog.saveBlob");
  assert.equal(savedProject.project.name, "Cloud Picked Project", "Save Project should write the current project data");

  await page.locator("#btn-diag").click();
  assert.equal(await page.locator("#drawer-diag").isVisible(), true, "Diagnostics drawer should open");
  assert.match(await page.locator("#diag-body").innerText(), /WebWindows|WebCodecs|localStorage/);
  await page.locator("#btn-ai").click();
  assert.equal(await page.locator("#drawer-ai").isVisible(), true, "AI drawer should open");
  assert.match(await page.locator("#drawer-ai").innerText(), /契约评审中/);
  await page.locator("#drawer-ai [data-close-drawer]").click();

  // Generate an in-memory video fixture; no user files or remote media are used.
  const fixture = Buffer.from(await page.evaluate(async () => {
    const width = 160, height = 96, fps = 30;
    const config = { codec: "avc1.640028", width, height, bitrate: 250000, framerate: fps, avc: { format: "avc" } };
    if (!(await VideoEncoder.isConfigSupported(config)).supported) throw new Error("Synthetic H.264 fixture encoding is unavailable in this Chrome.");
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext("2d");
    const samples = [];
    let description;
    const encoder = new VideoEncoder({
      output(chunk, meta) {
        const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
        samples.push({ data, key: chunk.type === "key" });
        if (meta.decoderConfig?.description) description = new Uint8Array(meta.decoderConfig.description).slice().buffer;
      },
      error(error) { throw error; }
    });
    try {
      encoder.configure(config);
      for (let i = 0; i < fps; i++) {
        ctx.fillStyle = "#087cc1"; ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "#ef6030"; ctx.fillRect(10 + i * 2, 20, 35, 40);
        const frame = new VideoFrame(canvas, { timestamp: Math.round(i / fps * 1e6), duration: Math.round(1e6 / fps) });
        try { encoder.encode(frame, { keyFrame: i === 0 }); } finally { frame.close(); }
      }
      await encoder.flush();
    } finally { encoder.close(); }
    if (!description || samples.length !== fps) throw new Error("Synthetic fixture produced incomplete encoded data.");
    const mux = MP4Box.createFile();
    const track = mux.addTrack({ type: "avc1", timescale: fps, duration: samples.length, width, height, avcDecoderConfigRecord: description, language: "und" });
    samples.forEach((sample, i) => mux.addSample(track, sample.data, { duration: 1, cts: i, dts: i, is_sync: sample.key }));
    const stream = new DataStream(); stream.endianness = DataStream.BIG_ENDIAN;
    mux.write(stream);
    return Array.from(new Uint8Array(stream.buffer, 0, stream.position));
  }));
  await page.evaluate((bytes) => {
    window.__deskshadowCloudDialog.nextResource = [{
      name: "synthetic-moving-block.mp4",
      mimeType: "video/mp4",
      blob: new Blob([new Uint8Array(bytes)], { type: "video/mp4" })
    }];
  }, Array.from(fixture));
  await page.locator("#btn-import").click();
  await page.waitForFunction(() => ZY.project.data.clips.some(clip => clip.mediaId));
  const mediaOpenOptions = await page.evaluate(() => window.__deskshadowCloudDialog.openCalls[1]);
  assert.equal(mediaOpenOptions.purpose, "deskshadow-media-import", "Import Media should use the WebWindows cloud picker");
  assert.equal(mediaOpenOptions.multiple, true, "Import Media should allow multiple cloud resources");
  assert.ok(await page.evaluate(() => window.__deskshadowCloudDialog.readCalls.includes("synthetic-moving-block.mp4")), "Import Media should read the selected resource through fileDialog.read");
  const imported = await page.evaluate(() => ({ media: ZY.project.data.media[0], clip: ZY.project.data.clips.find(clip => clip.mediaId) }));
  assert.equal(imported.clip.mediaId, imported.media.id, "import should attach a real media source to the timeline");
  assert.ok(Math.abs(imported.clip.duration - 1) < 0.1, "clip duration should come from media metadata");
  await page.locator("#btn-play").click();
  await page.waitForFunction(() => ZY.ui.playhead > 0.1);
  await page.locator("#btn-pause").click();
  await page.locator("#btn-go-start").click();
  await page.locator('input[data-f="duration"]').fill("0.5");
  await page.locator('input[data-f="duration"]').press("Tab");
  await page.locator('input[name="zy-filter"][value="warm"]').check();
  assert.equal(await page.evaluate(() => ZY.project.data.clips.find(clip => clip.mediaId).filter), "warm");
  await page.locator('[data-e="do-export"]').click();
  await page.waitForFunction(() => window.__deskshadowCloudDialog.saves.length === 2, undefined, { timeout: 60000 });
  const exportResult = await page.evaluate(async () => {
    const save = window.__deskshadowCloudDialog.saves[1];
    return { options: save.options, bytes: Array.from(new Uint8Array(await save.blob.arrayBuffer())) };
  });
  assert.equal(exportResult.options.purpose, "deskshadow-mp4-export", "MP4 export should use the WebWindows cloud save dialog");
  const output = Buffer.from(exportResult.bytes);
  assert.equal(output.toString("ascii", 4, 8), "ftyp", "cloud save should contain MP4 bytes");
  const decoded = await page.evaluate(async (bytes) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "video/mp4" }));
    try {
      await new Promise((resolve, reject) => { video.onloadeddata = resolve; video.onerror = () => reject(new Error("Exported MP4 cannot decode.")); video.src = url; video.load(); });
      // A loadeddata handler can run before Chrome exposes a drawable frame.
      // Seek within the first encoded frame and wait for the seek to finish.
      await new Promise((resolve) => { video.onseeked = resolve; video.currentTime = 0.001; });
      const canvas = document.createElement("canvas"); canvas.width = 1; canvas.height = 1;
      const ctx = canvas.getContext("2d"); ctx.drawImage(video, 0, 0, 1, 1);
      const firstColor = Array.from(ctx.getImageData(0, 0, 1, 1).data);
      await new Promise((resolve) => { video.onseeked = resolve; video.currentTime = video.duration / 2; });
      ctx.drawImage(video, 0, 0, 1, 1);
      return { duration: video.duration, width: video.videoWidth, firstColor, middleColor: Array.from(ctx.getImageData(0, 0, 1, 1).data) };
    } finally { video.removeAttribute("src"); video.load(); URL.revokeObjectURL(url); }
  }, Array.from(output));
  assert.ok(Math.abs(decoded.duration - 0.5) < 0.1, "export should honor edited duration");
  assert.equal(decoded.width, 1280, "16:9 export should use its declared output size");
  assert.ok(decoded.firstColor.slice(0, 3).some(value => value > 30), `export first frame should contain the imported video: ${JSON.stringify(decoded)}`);
  assert.ok(decoded.middleColor.slice(0, 3).some(value => value > 30), `export middle frame should contain the imported video: ${JSON.stringify(decoded)}`);

  await page.evaluate(() => { delete window.WebWindows.fileDialog; });
  await page.locator("#btn-import").click();
  await page.waitForFunction(() => document.getElementById("status-host").textContent.includes("未就绪"));
  assert.equal(await page.locator('input[type="file"]').count(), 0, "Missing WebWindows API must not fall back to a native picker");

  assert.deepEqual(externalRequests, [], "the offline package should not request external resources");
  assert.deepEqual(pageErrors, [], "the page should not raise uncaught JavaScript errors");
  await context.close();
  console.log(`deskshadow-browser-smoke: WebWindows project open/save + cloud media import → timeline → preview → duration/filter edit → cloud-saved playable MP4 (${output.length} bytes); no native picker fallback; offline resources and pageerror=0 passed`);
} finally {
  clearTimeout(startupTimer);
  if (browser) await browser.close();
  if (server.exitCode === null) {
    const exited = once(server, "exit");
    server.kill();
    await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 2000))]);
  }
  if (previousTemp === undefined) delete process.env.TEMP; else process.env.TEMP = previousTemp;
  if (previousTmp === undefined) delete process.env.TMP; else process.env.TMP = previousTmp;
  const resolvedTemp = path.resolve(taskTemp);
  if (!resolvedTemp.startsWith(path.resolve(taskTempParent) + path.sep)) throw new Error("Test cleanup path escaped the workspace temp directory.");
  await rm(resolvedTemp, { recursive: true, force: true });
}
