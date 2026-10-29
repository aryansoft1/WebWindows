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

  const library = page.locator("#template-library");
  await page.locator("#btn-templates").click();
  assert.equal(await library.isVisible(), true, "The template library should open inside DeskShadow");
  const templateCards = library.locator("button[data-template-id]:visible");
  const templateCount = await templateCards.count();
  assert.ok(templateCount >= 60, `The library should show at least 60 templates, found ${templateCount}`);
  const firstTemplate = await page.evaluate(() => JSON.parse(JSON.stringify(ZY.templateCatalog[0])));
  await page.locator("#template-search").fill(firstTemplate.name);
  assert.ok(await templateCards.count() > 0 && await templateCards.count() < templateCount, "Searching should narrow the template library");
  assert.ok((await page.locator("#template-results-count").innerText()).includes(String(await templateCards.count())), "The library should show the filtered result count");
  await library.locator(`.zy-template-card:has(button[data-template-id="${firstTemplate.id}"]) button.zy-template-star`).click();
  await page.locator("#template-search").fill("");
  await page.locator("#template-favorites").click();
  assert.equal(await templateCards.count(), 1, "Favorites should retain only the explicitly starred template");
  assert.equal(await templateCards.first().getAttribute("data-template-id"), firstTemplate.id, "The favorites filter should show the starred template");
  await page.locator("#template-favorites").click();
  assert.equal(await templateCards.count(), templateCount, "Disabling the favorites filter should restore the full library");
  const allRatiosValue = await page.locator("#template-ratio").evaluate((select) => Array.from(select.options).find((option) => !["16:9", "9:16", "1:1", "4:5"].includes(option.value))?.value);
  assert.notEqual(allRatiosValue, undefined, "The aspect ratio filter should include all templates");
  await page.locator("#template-ratio").selectOption(firstTemplate.aspectRatio);
  const filteredTemplateIds = await templateCards.evaluateAll((cards) => cards.map((card) => card.dataset.templateId));
  assert.ok(filteredTemplateIds.length > 0 && filteredTemplateIds.length < templateCount, "Aspect ratio filtering should narrow the template library");
  assert.equal(await page.evaluate((ids) => ids.every((id) => ZY.templateCatalog.find((item) => item.id === id).aspectRatio === ZY.templateCatalog[0].aspectRatio), filteredTemplateIds), true, "Every filtered card should match its requested aspect ratio");
  await page.locator("#template-ratio").selectOption(allRatiosValue);
  await library.locator(`button[data-template-id="${firstTemplate.id}"]`).click();
  await page.locator("#template-apply").click();
  assert.equal(await page.locator("#template-confirm-apply").isVisible(), true, "Replacing an existing edit should require the library's explicit confirmation");
  await page.locator("#template-confirm-apply").click();
  await page.waitForFunction((id) => ZY.project.data.settings.templateId === id && ZY.project.data.settings.templateMode === "template", firstTemplate.id);
  if (await library.isVisible()) await page.keyboard.press("Escape");
  const appliedTemplate = await page.evaluate(() => JSON.parse(JSON.stringify(ZY.project.data)));
  assert.equal(appliedTemplate.settings.aspectRatio, firstTemplate.aspectRatio, "Applying a template should configure the project aspect ratio");
  assert.equal(appliedTemplate.clips.length, firstTemplate.scenes.length, "Applying a template should create all storyboard slots");
  assert.equal(appliedTemplate.captions.length, firstTemplate.scenes.length, "Applying a template should create editable sample captions");
  assert.ok(appliedTemplate.clips.every((clip) => clip.track === "video" && clip.mediaId === null), "Template mode should expose editable slots awaiting user media");
  assert.deepEqual(appliedTemplate.captions.map((caption) => caption.text), firstTemplate.scenes.map((scene) => scene.caption), "Template captions should reflect the selected storyboard");

  await page.locator(`.zy-clip-video[data-id="${appliedTemplate.clips[0].id}"]`).click();
  assert.equal(await page.locator("[data-act='replace-media']").isVisible(), true, "An editable template slot should expose cloud media replacement");
  await page.evaluate((bytes) => {
    window.__deskshadowCloudDialog.nextResource = { name: "too-short.mp4", mimeType: "video/mp4", blob: new Blob([new Uint8Array(bytes)], { type: "video/mp4" }) };
  }, Array.from(fixture));
  await page.locator("[data-act='replace-media']").click();
  await page.waitForFunction(() => document.getElementById("status-host").textContent.includes("短于分镜"));
  assert.equal(await page.evaluate(() => ZY.project.data.clips[0].mediaId), null, "A short source must not silently change template timing or replace its media");
  await page.locator('input[data-f="duration"]').fill("0.5");
  await page.locator('input[data-f="duration"]').press("Tab");
  const slotBefore = await page.evaluate(() => {
    const clip = ZY.project.data.clips[0];
    return { id: clip.id, start: clip.start, duration: clip.duration, filter: clip.filter, transitionOut: clip.transitionOut };
  });
  await page.evaluate((bytes) => {
    window.__deskshadowCloudDialog.nextResource = {
      name: "replacement-moving-block.mp4",
      mimeType: "video/mp4",
      blob: new Blob([new Uint8Array(bytes)], { type: "video/mp4" })
    };
  }, Array.from(fixture));
  await page.locator("[data-act='replace-media']").click();
  await page.waitForFunction(() => !!ZY.project.data.clips[0].mediaId);
  const replacedSlot = await page.evaluate(() => ({ clip: JSON.parse(JSON.stringify(ZY.project.data.clips[0])), media: JSON.parse(JSON.stringify(ZY.project.data.media)), options: window.__deskshadowCloudDialog.openCalls.at(-1) }));
  for (const field of ["id", "start", "duration", "filter", "transitionOut"]) {
    assert.equal(replacedSlot.clip[field], slotBefore[field], `Replacing a scene should preserve its ${field}`);
  }
  assert.ok(replacedSlot.media.some((media) => media.id === replacedSlot.clip.mediaId), "Replacing a slot should register its selected media");
  assert.equal(replacedSlot.options.purpose, "deskshadow-template-replace", "Replacing a template slot should use the WebWindows cloud picker");

  await page.locator("#btn-templates").click();
  await page.locator("#template-search").fill("");
  await page.locator("#template-ratio").selectOption(allRatiosValue);
  await page.locator("#template-recent").click();
  assert.equal(await library.locator(`button[data-template-id="${firstTemplate.id}"]`).isVisible(), true, "Recently used templates should include the just-applied storyboard");
  await page.locator("#template-recent").click();
  await library.locator(`button[data-template-id="${firstTemplate.id}"]`).click();
  await page.locator("#template-sample").click();
  await page.locator("#template-confirm-apply").click();
  await page.waitForFunction((id) => {
    const data = ZY.project.data;
    return data.settings.templateId === id && data.settings.templateMode === "sample" && data.media.length > 0 &&
      data.clips.filter((clip) => clip.track === "video").every((clip) => !!clip.mediaId && !!ZY.session.mediaUrls[clip.mediaId]) &&
      data.media.every((media) => !!ZY.session.mediaProviders?.[media.id] && typeof ZY.session.mediaProviders[media.id].readRange === "function");
  }, firstTemplate.id, { timeout: 60000 });
  if (await library.isVisible()) await page.keyboard.press("Escape");
  const sampleMedia = await page.evaluate(async () => {
    const data = ZY.project.data;
    const headers = await Promise.all(data.media.map(async (media) => {
      const provider = ZY.session.mediaProviders[media.id];
      const bytes = new Uint8Array(await provider.readRange(0, Math.min(provider.size, 32)));
      return { size: provider.size, bytes: Array.from(bytes) };
    }));
    const media = data.media.find((item) => item.id === data.clips.find((clip) => clip.track === "video").mediaId);
    const blob = await (await fetch(ZY.session.mediaUrls[media.id])).blob();
    const video = document.createElement("video");
    const url = URL.createObjectURL(blob);
    try {
      video.muted = true;
      await new Promise((resolve, reject) => { video.onloadeddata = resolve; video.onerror = () => reject(new Error("Template sample MP4 cannot decode.")); video.src = url; video.load(); });
      await new Promise((resolve) => { video.onseeked = resolve; video.currentTime = Math.min(0.1, video.duration / 2); });
      const canvas = document.createElement("canvas"); canvas.width = 32; canvas.height = 32;
      const ctx = canvas.getContext("2d"); ctx.drawImage(video, 0, 0, 32, 32);
      return { duration: video.duration, width: video.videoWidth, height: video.videoHeight, pixels: Array.from(ctx.getImageData(0, 0, 32, 32).data), headers };
    } finally { video.removeAttribute("src"); video.load(); URL.revokeObjectURL(url); }
  });
  assert.ok(sampleMedia.headers.every((header) => header.size > 32 && Buffer.from(header.bytes).toString("ascii", 4, 8) === "ftyp"), "Every generated sample resource should contain readable MP4 bytes");
  assert.ok(Math.abs(sampleMedia.duration - firstTemplate.scenes[0].duration) < 0.15, "Sample media should provide the complete first scene duration");
  assert.ok(sampleMedia.width > 0 && sampleMedia.height > 0, "Sample projects should contain decodable video dimensions");
  assert.ok(sampleMedia.pixels.some((value, index) => index % 4 !== 3 && value > 45), "Sample video should contain a visible scene rather than an empty placeholder");
  const sampleEdit = await page.evaluate(() => ({ clipId: ZY.project.data.clips[0].id, duration: ZY.project.data.clips[0].duration - 0.25, captionId: ZY.project.data.captions[0].id }));
  await page.locator(`.zy-clip-video[data-id="${sampleEdit.clipId}"]`).click();
  await page.locator('input[data-f="duration"]').fill(String(sampleEdit.duration));
  await page.locator('input[data-f="duration"]').press("Tab");
  await page.locator('input[name="zy-filter"][value="warm"]').check();
  await page.locator(`.zy-caption-card[data-id="${sampleEdit.captionId}"]`).dblclick();
  await page.locator('textarea[data-f="text"]').fill("这段字幕由用户编辑，应在恢复后保留");
  await page.locator("[data-act='save-cap']").click();
  const savesBeforeSample = await page.evaluate(() => window.__deskshadowCloudDialog.saves.length);
  await page.locator("#btn-save").click();
  await page.waitForFunction((count) => window.__deskshadowCloudDialog.saves.length > count, savesBeforeSample);
  const savedSampleText = await page.evaluate(() => window.__deskshadowCloudDialog.saves.at(-1).blob.text());
  assert.equal(JSON.parse(savedSampleText).settings.templateMode, "sample", "Sample project saving should retain its regeneration metadata");
  assert.equal(JSON.parse(savedSampleText).settings.templateId, firstTemplate.id, "Sample project saving should retain its template identity");
  assert.doesNotMatch(savedSampleText, /blob:/, "Saved sample projects must not leak invalid session-only object URLs");
  await page.evaluate((text) => {
    window.__deskshadowCloudDialog.nextResource = {
      name: "edited-sample.zhuoying.json",
      mimeType: "application/json",
      blob: new Blob([text], { type: "application/json" })
    };
  }, savedSampleText);
  await page.locator("#btn-open").click();
  await page.waitForFunction((id) => ZY.project.data.settings.templateId === id && Object.keys(ZY.session.mediaUrls).length === 0, firstTemplate.id);
  assert.equal(await page.locator("#template-restore").isVisible(), true, "Reopened samples should offer to regenerate their missing session media");
  await page.locator("#template-restore").click();
  await page.waitForFunction(() => ZY.project.data.clips.filter((clip) => clip.track === "video").every((clip) => !!clip.mediaId && !!ZY.session.mediaUrls[clip.mediaId] && typeof ZY.session.mediaProviders?.[clip.mediaId]?.readRange === "function"), undefined, { timeout: 60000 });
  const restoredProject = await page.evaluate(() => JSON.parse(JSON.stringify(ZY.project.data)));
  const editedSampleProject = JSON.parse(savedSampleText);
  assert.deepEqual(restoredProject.clips, editedSampleProject.clips, "Restoring generated visuals must preserve the user's edited timing, filters, and scene identities");
  assert.deepEqual(restoredProject.captions, editedSampleProject.captions, "Restoring generated visuals must preserve the user's edited caption copy");
  assert.deepEqual(restoredProject.settings, editedSampleProject.settings, "Restoring a sample should retain its saved project settings");
  assert.deepEqual(restoredProject.media, editedSampleProject.media, "Restoring a sample should reconnect its saved media identities");
  assert.equal(await page.locator("#template-restore").isVisible(), false, "The restore action should clear once every sample resource is attached");
  assert.equal(await page.locator('input[type="file"]').count(), 0, "Template application and media replacement must use WebWindows interfaces");

  const templateExport = await page.evaluate(async () => {
    // A short two-scene portrait export exercises generated media, a real cut,
    // transition compositing and captions without rendering a full long video.
    const data = ZY.project.data;
    data.clips = data.clips.slice(0, 2);
    data.captions = data.captions.slice(0, 2);
    data.clips.forEach((clip, index) => { clip.start = index * 0.3; clip.duration = 0.3; });
    data.captions.forEach((caption, index) => { caption.start = index * 0.3; caption.end = (index + 1) * 0.3; });
    data.clips[0].transitionOut = "crossfade";
    data.clips[1].transitionOut = "none";
    const result = await ZY.export.run({ aspect: "9:16" });
    if (!result?.blob) throw new Error("Template sample export did not produce a video.");
    const url = URL.createObjectURL(result.blob);
    const video = document.createElement("video");
    try {
      await new Promise((resolve, reject) => { video.onloadeddata = resolve; video.onerror = () => reject(new Error("Exported template sample cannot decode.")); video.src = url; video.load(); });
      await new Promise((resolve) => { video.onseeked = resolve; video.currentTime = 0.4; });
      const canvas = document.createElement("canvas"); canvas.width = 32; canvas.height = 32;
      const ctx = canvas.getContext("2d"); ctx.drawImage(video, 0, 0, 32, 32);
      return { size: result.blob.size, width: video.videoWidth, height: video.videoHeight, duration: video.duration, pixels: Array.from(ctx.getImageData(0, 0, 32, 32).data) };
    } finally { video.removeAttribute("src"); video.load(); URL.revokeObjectURL(url); }
  });
  assert.ok(templateExport.size > 0, "A generated multi-scene sample should export real MP4 bytes");
  assert.equal(templateExport.width, 720, "Portrait template export should use its declared width");
  assert.equal(templateExport.height, 1280, "Portrait template export should use its declared height");
  assert.ok(Math.abs(templateExport.duration - 0.6) < 0.1, "Sample export should honor edited scene timing");
  assert.ok(templateExport.pixels.some((value, index) => index % 4 !== 3 && value > 45), "The second exported scene should contain the generated visual");

  await page.evaluate(() => { delete window.WebWindows.fileDialog; });
  await page.locator("#btn-import").click();
  await page.waitForFunction(() => document.getElementById("status-host").textContent.includes("未就绪"));
  assert.equal(await page.locator('input[type="file"]').count(), 0, "Missing WebWindows API must not fall back to a native picker");

  assert.deepEqual(externalRequests, [], "the offline package should not request external resources");
  assert.deepEqual(pageErrors, [], "the page should not raise uncaught JavaScript errors");
  await context.close();
  console.log(`deskshadow-browser-smoke: WebWindows project open/save + cloud media import → timeline → preview → duration/filter edit → cloud-saved playable MP4 (${output.length} bytes); ${templateCount} templates, searchable library, safe apply, cloud slot replacement and decodable sample video; no native picker fallback; offline resources and pageerror=0 passed`);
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
