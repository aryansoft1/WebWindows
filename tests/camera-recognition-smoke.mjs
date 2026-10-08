import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const require = createRequire(import.meta.url);
const { createRecognition } = require("../assets/js/camera-recognition.js");
const jsQR = require("../assets/js/vendor/camera/jsQR-1.4.0.js");
const cameraCore = require("../assets/js/camera-core.js");

class RasterCanvas {
  constructor() {
    this.width = 240; this.height = 240;
    this.context = {
      fillStyle: "#fff",
      fillRect: (x, y, width, height) => {
        this.ensureData();
        const color = this.context.fillStyle === "#000" ? 0 : 255;
        for (let cy = y; cy < y + height; cy += 1) for (let cx = x; cx < x + width; cx += 1) {
          const index = (cy * this.width + cx) * 4;
          this.data[index] = this.data[index + 1] = this.data[index + 2] = color; this.data[index + 3] = 255;
        }
      },
      getImageData: () => { this.ensureData(); return { data: this.data, width: this.width, height: this.height }; }
    };
  }
  ensureData() { if (this.data?.length !== this.width * this.height * 4) this.data = new Uint8ClampedArray(this.width * this.height * 4); }
  getContext() { return this.context; }
}
const fixture = new RasterCanvas();
const qrPayload = "https://www.y0.hk/camera.html";
cameraCore.renderQrCode(fixture, qrPayload);

// Exercise actual bundled OCR code/model bytes with a small deterministic printed-word raster.
const glyphs = {
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"]
};
const textWidth = 350, textHeight = 130, textPixels = Buffer.alloc(textWidth * textHeight, 255);
[..."HELLO"].forEach((letter, letterIndex) => glyphs[letter].forEach((row, rowIndex) => [...row].forEach((bit, column) => {
  if (bit === "1") for (let y = 0; y < 10; y += 1) for (let x = 0; x < 10; x += 1) textPixels[(30 + rowIndex * 10 + y) * textWidth + 30 + letterIndex * 60 + column * 10 + x] = 0;
})));
const pgm = Buffer.concat([Buffer.from(`P5\n${textWidth} ${textHeight}\n255\n`), textPixels]);
const loadOcrCore = require("../assets/js/vendor/camera/core-6.0.0/tesseract-core-lstm.wasm.js");
const modelDiagnostics = [];
const realOcr = await loadOcrCore({ printErr: (message) => modelDiagnostics.push(String(message)) });
for (const language of ["eng", "chi_sim", "chi_tra", "jpn"]) {
  realOcr.FS.writeFile(`/${language}.traineddata`, gunzipSync(await fs.readFile(new URL(`../assets/js/vendor/camera/lang-1.0.0/${language}.traineddata.gz`, import.meta.url))));
}
const realApi = new realOcr.TessBaseAPI();
try {
  realOcr.FS.writeFile("/config", "tessedit_load_sublangs \n");
  assert.equal(realApi.Init(null, "eng+chi_sim+chi_tra+jpn", 1, "/config"), 0, "bundled multilingual OCR models must initialize the actual LSTM engine");
  assert.ok(!modelDiagnostics.some((message) => /Failed loading language|Error opening data file/i.test(message)), "OCR must not silently skip a language or request undeployed vertical models");
  realApi.SetPageSegMode(7); realApi.SetVariable("user_defined_dpi", "300");
  realOcr.FS.writeFile("/input", pgm);
  assert.equal(realApi.SetImageFile(1, 0), 0);
  realApi.Recognize(null);
  assert.equal(realApi.GetUTF8Text().trim(), "HELLO", "actual local OCR must recognize printed raster text");
} finally { realApi.End(); realOcr.destroy(realApi); }

function environment(extra) {
  return { setTimeout, clearTimeout, AbortController, location: { href: "https://camera.example/camera.html", origin: "https://camera.example" }, ...extra };
}
function service(host, extra) {
  return createRecognition({ window: host, document: { baseURI: host.location.href }, ...extra });
}
const fallbackQr = service(environment({ jsQR }));
assert.equal((await fallbackQr.decodeQr(fixture))[0]?.rawValue, qrPayload, "bundled jsQR must decode actual pixels without native APIs");
fallbackQr.dispose();

let nativeQrCalls = 0;
class BrokenBarcodeDetector {
  static async getSupportedFormats() { return ["qr_code"]; }
  async detect() { nativeQrCalls += 1; throw new Error("unsupported platform"); }
}
const brokenNativeQr = service(environment({ BarcodeDetector: BrokenBarcodeDetector, jsQR }));
assert.equal((await brokenNativeQr.decodeQr(fixture))[0]?.rawValue, qrPayload, "native implementation failure must use portable decoder");
assert.equal(nativeQrCalls, 1);
brokenNativeQr.dispose();

let nativeOcrCalls = 0, workerCreates = 0, activeOcr = 0, maxActiveOcr = 0, terminated = 0;
const loads = [], languageChanges = [], progressEvents = [], jobResolvers = [];
class BrokenTextDetector { async detect() { nativeOcrCalls += 1; throw new Error("TextDetector not supported"); } }
const ocrHost = environment({ TextDetector: BrokenTextDetector });
const mockWorker = {
  recognize(canvas) {
    activeOcr += 1; maxActiveOcr = Math.max(maxActiveOcr, activeOcr);
    return new Promise((resolve) => jobResolvers.push(() => { activeOcr -= 1; resolve({ data: { text: `Local text ${canvas.id}` } }); }));
  },
  async reinitialize(languages) { languageChanges.push(languages); },
  async terminate() { terminated += 1; }
};
const ocr = service(ocrHost, {
  async loadScript(url, name) {
    loads.push({ url, name });
    assert.equal(name, "Tesseract");
    ocrHost.Tesseract = { async createWorker(languages, mode, options, config) {
      workerCreates += 1; assert.deepEqual(languages, ["eng"]); assert.equal(mode, 1);
      assert.deepEqual(config, { tessedit_load_sublangs: "" });
      assert.equal(options.workerBlobURL, false);
      for (const value of [options.workerPath, options.corePath, options.langPath]) assert.ok(value.startsWith("https://camera.example/assets/js/vendor/camera/"), "all OCR dependencies must be self-hosted");
      options.logger({ status: "loading language traineddata", progress: 0.5 });
      return mockWorker;
    } };
  }
});
async function flushUntil(predicate) {
  for (let index = 0; index < 30 && !predicate(); index += 1) await Promise.resolve();
  assert.ok(predicate(), "expected async checkpoint was not reached");
}
const firstOcr = ocr.recognize({ id: 1 }, { language: "en", onProgress: (event) => progressEvents.push(event) });
const secondOcr = ocr.recognize({ id: 2 }, { language: "ja" });
await flushUntil(() => jobResolvers.length === 1);
assert.equal(activeOcr, 1); jobResolvers.shift()();
assert.deepEqual(await firstOcr, { text: "Local text 1", provider: "local-ocr" });
await flushUntil(() => jobResolvers.length === 1);
jobResolvers.shift()(); assert.equal((await secondOcr).text, "Local text 2");
assert.equal(maxActiveOcr, 1, "slow OCR jobs must never overlap");
assert.equal(workerCreates, 1, "OCR worker must be reused");
assert.equal(nativeOcrCalls, 1, "known unsupported native detector must not fail on every frame");
assert.deepEqual(languageChanges, [["jpn", "eng"]]);
assert.equal(loads.length, 1); assert.deepEqual(progressEvents[0], { stage: "ocr-loading", progress: 0.5 });
ocr.dispose(); await flushUntil(() => terminated === 1);
await assert.rejects(ocr.recognize({ id: 3 }), { code: "RECOGNITION_DISPOSED" });

let translatorCreates = 0, translatorDestroyed = 0, cloudCalls = 0;
const nativeTranslate = service(environment({
  Translator: { create(options) {
    translatorCreates += 1; assert.deepEqual({ source: options.sourceLanguage, target: options.targetLanguage }, { source: "en", target: "ja" });
    return Promise.resolve({ async translate(text) { return `日本語:${text}`; }, destroy() { translatorDestroyed += 1; } });
  } },
  fetch: async () => { cloudCalls += 1; throw new Error("must stay local"); }
}));
const firstTranslation = nativeTranslate.translate("Hello", { sourceLanguage: "en", targetLanguage: "ja", allowCloud: async () => { throw new Error("native success must not request cloud consent"); } });
assert.equal(translatorCreates, 1, "device translator creation must begin synchronously in the user gesture");
assert.equal((await firstTranslation).text, "日本語:Hello");
await nativeTranslate.translate("Again", { sourceLanguage: "en", targetLanguage: "ja" });
assert.equal(translatorCreates, 1); assert.equal(cloudCalls, 0);
nativeTranslate.dispose(); await flushUntil(() => translatorDestroyed === 1);

const cloudRequests = [];
const cloud = service(environment({
  Translator: { create() { throw Object.assign(new Error("activation required"), { name: "NotAllowedError" }); } },
  async fetch(url, options) { cloudRequests.push({ url, options }); return { ok: true, status: 200, async json() { return { choices: [{ message: { content: "こんにちは" } }] }; } }; }
}));
await assert.rejects(cloud.translate("Hello", { sourceLanguage: "en", targetLanguage: "ja", allowCloud: async () => false }), { code: "CLOUD_TRANSLATION_DECLINED" });
assert.equal(cloudRequests.length, 0, "declining cloud translation must not transmit text");
let consentReason;
assert.deepEqual(await cloud.translate("Hello", { sourceLanguage: "en", targetLanguage: "ja", allowCloud: async (reason) => { consentReason = reason; return true; } }), { text: "こんにちは", provider: "cloud-translator" });
assert.equal(consentReason, "activation required");
assert.equal(cloudRequests.length, 1, "cloud translation must not retry automatically");
const cloudRequest = cloudRequests[0];
assert.equal(cloudRequest.url, "https://camera.example/cloud/desktalk/chatproxy.asp");
assert.equal(cloudRequest.options.credentials, "same-origin");
assert.equal(cloudRequest.options.cache, "no-store");
const payload = JSON.parse(cloudRequest.options.body);
assert.equal(payload.messages[1].content, "Hello");
assert.ok(payload.messages.every((message) => typeof message.content === "string"));
assert.ok(!/image_url|data:image|canvas|blob:/i.test(cloudRequest.options.body), "cloud request must contain only text, never camera pixels");
assert.equal((await cloud.translate("Same", { sourceLanguage: "en", targetLanguage: "en" })).provider, "same-language");
assert.equal(cloudRequests.length, 1); cloud.dispose();

const errors = service(environment({ async fetch() { return { ok: false, status: 503, async json() { return { error: { message: "upstream failed" } }; } }; } }));
await assert.rejects(errors.translate("Hello", { sourceLanguage: "en", targetLanguage: "ja", allowCloud: async () => true }), { code: "CLOUD_TRANSLATION_UNAVAILABLE" });
errors.dispose();

let abortRequest;
const aborting = service(environment({ fetch(_url, options) {
  abortRequest = options;
  return new Promise((_, reject) => options.signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" }))));
} }));
const pending = aborting.translate("Hello", { sourceLanguage: "en", targetLanguage: "ja", allowCloud: async () => true });
await flushUntil(() => Boolean(abortRequest)); aborting.dispose();
await assert.rejects(pending, { code: "RECOGNITION_DISPOSED" });
assert.equal(abortRequest.signal.aborted, true, "disposing the camera must abort cloud work");

for (const path of [
  "tesseract-6.0.1.min.js", "worker-6.0.1.min.js", "core-6.0.0/tesseract-core-lstm.wasm.js", "core-6.0.0/tesseract-core-simd-lstm.wasm.js",
  "lang-1.0.0/eng.traineddata.gz", "lang-1.0.0/chi_sim.traineddata.gz", "lang-1.0.0/chi_tra.traineddata.gz", "lang-1.0.0/jpn.traineddata.gz"
]) await fs.access(new URL(`../assets/js/vendor/camera/${path}`, import.meta.url));
console.log("Camera recognition smoke passed: actual QR decoding, native fallbacks, serialized local OCR, native translator reuse, cloud consent/text-only requests, errors and cancellation.");
