import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

// Scope: camera mode actions, live-frame freshness/non-overlap, stale jobs,
// shared file dialogs, mobile layout, translations and real self-hosted OCR/CSP.
const origin = 'http://127.0.0.1:4197';
const server = spawn(process.execPath, ['tools/static-server.mjs', '4197'], { stdio: ['ignore', 'pipe', 'pipe'] });
let browser;
let diagnostics;
try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('camera test server did not start')), 15000);
    server.stdout.on('data', () => { clearTimeout(timeout); resolve(); });
    server.once('error', reject);
    server.once('exit', code => { clearTimeout(timeout); reject(new Error(`camera test server exited: ${code}`)); });
  });
  browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' });
  const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
  diagnostics = page;
  const errors = [], violations = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('lang', 'en');
    window.__test = { qr: [], ocr: [], translations: [], saved: [], timers: [], confirm: [], approved: false };
    const nativeTimer = window.setTimeout;
    window.setTimeout = (fn, delay, ...args) => {
      if (delay === 700 || delay === 2200) { const id = nativeTimer(() => {}, 60000); window.__test.timers.push({ fn, delay, id }); return id; }
      return nativeTimer(fn, delay, ...args);
    };
    window.addEventListener('securitypolicyviolation', e => window.__test.violations = [...(window.__test.violations || []), e.violatedDirective]);
    window.__test.videoCanvas = document.createElement('canvas');
    window.__test.videoCanvas.width = 640; window.__test.videoCanvas.height = 480;
    window.__test.paint = color => { const c = window.__test.videoCanvas.getContext('2d'); c.fillStyle = color; c.fillRect(0, 0, 640, 480); };
    window.__test.paint('red');
    Object.defineProperties(HTMLVideoElement.prototype, {
      videoWidth: { get: () => 640 }, videoHeight: { get: () => 480 }, readyState: { get: () => 4 }
    });
    HTMLVideoElement.prototype.play = async () => {};
    const drawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(source, ...args) {
      return drawImage.call(this, source instanceof HTMLVideoElement ? window.__test.videoCanvas : source, ...args);
    };
    Object.defineProperty(navigator, 'mediaDevices', { value: {
      getUserMedia: async () => new MediaStream(),
      enumerateDevices: async () => [{ kind: 'videoinput', deviceId: 'rear', label: 'Rear camera' }, { kind: 'videoinput', deviceId: 'front', label: 'Front camera' }],
      addEventListener() {}
    } });
    window.WebWindows = { fileDialog: {
      saveBlob: async (options, blob) => { window.__test.saved.push({ options, type: blob.type }); return { name: options.suggestedName }; }
    }, dialog: { confirm: async message => { window.__test.confirm.push(message); return window.__test.approved; } } };
  });
  await page.route('**/assets/js/camera-recognition.js?*', route => route.fulfill({ contentType: 'text/javascript', body: `
    window.WebWindows.fileDialog = { saveBlob: async (options, blob) => { window.__test.saved.push({options,type:blob.type}); return {name:options.suggestedName}; } };
    window.WebWindows.dialog = { confirm: async message => { window.__test.confirm.push(message); return window.__test.approved; } };
    window.WebWindowsCameraRecognition = {
      async decodeQr(canvas) { const q = window.__test; q.qr.push(Array.from(canvas.getContext('2d').getImageData(0,0,1,1).data)); if(q.deferQr) return new Promise(resolve => q.resolveQr = resolve); return q.qrResult || []; },
      async recognize(canvas) { const q = window.__test; q.ocr.push(canvas.width); if(q.deferOcr) return new Promise(resolve => q.resolveOcr = resolve); return {text:'Hello camera',provider:'local-ocr'}; },
      async translate(text, options) { const q = window.__test; q.translations.push(text); if(q.cloud && !await options.allowCloud()) throw new Error('Cloud translation declined'); return {text:'こんにちは',provider:q.cloud?'cloud-translator':'device-translator'}; },
      dispose() {}
    };
  ` }));
  await page.goto(`${origin}/camera.html`);
  assert.equal(await page.locator('.tabs button').count(), 4);
  assert.equal(await page.locator('#targetLanguage').inputValue(), 'en');
  await page.locator('#startCamera').click();
  await page.waitForFunction(() => document.querySelector('#video').videoWidth > 0 && !document.querySelector('#stopCamera').disabled);
  await page.locator('#capture').click();
  await page.waitForFunction(() => document.querySelector('#preview').style.display === 'block');
  assert.equal(await page.evaluate(() => Boolean(document.fullscreenElement)), false, 'camera does not force fullscreen');
  await page.locator('#downloadImage').click();
  await page.waitForFunction(() => window.__test.saved.length === 1);
  assert.equal(await page.evaluate(() => window.__test.saved[0].type), 'image/jpeg');
  assert.equal(await page.locator('#cameraExit').isVisible(), true, 'return to live view remains available');
  console.log('PASS capture and shared save');
  await page.locator('#cameraExit').click();
  await page.evaluate(() => { window.__test.paint('blue'); window.__test.deferQr = true; });
  await page.waitForFunction(() => { const v = document.querySelector('#video'), c = document.createElement('canvas'); c.width = c.height = 1; c.getContext('2d').drawImage(v,0,0,1,1); return c.getContext('2d').getImageData(0,0,1,1).data[2] > 200; });
  await page.locator('[data-tab="qr"]').click();
  await page.waitForFunction(() => Boolean(window.__test.resolveQr));
  assert.equal(await page.evaluate(() => window.__test.qr.length), 1, 'QR mode starts automatically');
  assert.ok((await page.evaluate(() => window.__test.qr[0]))[2] > 200, 'live QR uses fresh blue video, not frozen red photo');
  assert.equal(await page.evaluate(() => window.__test.timers.filter(t => t.delay === 700).length), 0, 'next QR scan waits until current detection finishes');
  await page.locator('[data-tab="photo"]').click();
  assert.equal(await page.locator('#capture').isEnabled(), true, 'mode change releases controls while old model work finishes');
  await page.evaluate(() => window.__test.resolveQr([{rawValue:'https://example.com/stale'}]));
  await page.waitForFunction(() => document.querySelector('#capture').getAttribute('aria-busy') === 'false');
  assert.ok(!(await page.locator('#qrResult').textContent()).includes('stale'), 'late QR cannot overwrite a different mode');
  assert.equal(await page.evaluate(() => document.body.classList.contains('results-visible')), false, 'late work cannot reopen result sheet');
  console.log('PASS fresh live QR, non-overlap and cancellation');
  await page.locator('[data-tab="translate"]').click();
  await page.locator('#targetLanguage').selectOption('ja');
  await page.locator('#capture').click();
  await page.waitForFunction(() => document.querySelector('#translatedText').value === 'こんにちは');
  assert.equal(await page.locator('#ocrText').inputValue(), 'Hello camera', 'one shutter does OCR and translation');
  await page.evaluate(() => { window.__test.cloud = true; window.__test.approved = false; });
  await page.locator('#runTranslate').click();
  await page.waitForFunction(() => window.__test.confirm.length === 1 && !document.querySelector('#runTranslate').disabled);
  assert.match(await page.evaluate(() => window.__test.confirm[0]), /text|photo/i, 'cloud disclosure is translated');
  await page.evaluate(() => { window.__test.approved = true; });
  await page.locator('#runTranslate').click();
  await page.waitForFunction(() => document.querySelector('#privacyBadge').classList.contains('cloud'));
  await page.evaluate(() => { window.__test.cloud = false; window.__test.deferOcr = true; });
  await page.locator('#runOcr').click();
  await page.waitForFunction(() => Boolean(window.__test.resolveOcr));
  await page.locator('[data-tab="photo"]').click();
  await page.evaluate(() => window.__test.resolveOcr({text:'STALE OCR',provider:'local-ocr'}));
  await page.waitForFunction(() => document.querySelector('#capture').getAttribute('aria-busy') === 'false');
  assert.notEqual(await page.locator('#ocrText').inputValue(), 'STALE OCR');
  console.log('PASS one-shutter translation, consent and stale OCR');
  await page.screenshot({ path: 'tmp/camera-desktop.png' });

  // Phone portrait and narrow/landscape widths: mode rail + shutter remain on-screen.
  for (const size of [{width:390,height:844}, {width:320,height:568}, {width:740,height:390}]) {
    await page.setViewportSize(size);
    await page.locator('[data-tab="translate"]').click();
    const shutter = await page.locator('#capture').boundingBox();
    const rail = await page.locator('.tabs').boundingBox();
    assert.ok(shutter.y >= 0 && shutter.y + shutter.height <= size.height, 'shutter fits viewport');
    assert.ok(rail.x >= 0 && rail.x + rail.width <= size.width, 'mode rail fits viewport');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'no page horizontal overflow');
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => { window.__test.deferOcr = false; });
  await page.locator('#capture').click();
  await page.waitForFunction(() => document.body.classList.contains('results-visible'));
  assert.ok(!/[\u3400-\u9fff]/u.test(await page.locator('body').innerText()), 'English UI contains no Chinese labels');
  await page.screenshot({ path: 'tmp/camera-mobile.png' });
  await page.locator('#closeResults').click();
  assert.equal(await page.locator('.results-panel').isVisible(), false, 'phone result sheet collapses without hiding modes');
  assert.equal(await page.locator('.tabs').isVisible(), true);
  await page.evaluate(() => { window.__test.deferQr = false; window.__test.qrResult = [{rawValue:'相机 · 用户原始内容'}]; });
  await page.locator('[data-tab="qr"]').click();
  await page.waitForFunction(() => document.querySelector('#qrResult p')?.textContent === '相机 · 用户原始内容');
  for (const [language, label] of [['jp','翻訳'], ['tw','翻譯'], ['en','Translate']]) {
    await page.evaluate(language => window.WebWindowsI18n.setLanguage(language), language);
    assert.equal(await page.locator('[data-tab="translate"]').textContent(), label, 'mode names follow live language changes');
    assert.equal(await page.locator('#qrResult p').first().textContent(), '相机 · 用户原始内容', 'language changes never rewrite scanned data');
    assert.equal(await page.locator('#targetLanguage').inputValue(), 'ja', 'manual target language is preserved');
  }
  assert.deepEqual(await page.evaluate(() => window.__test.violations || []), [], 'camera UI honors CSP');
  assert.deepEqual(errors, []);
  console.log('PASS camera actions, live freshness/non-overlap/stale results, cloud consent, shared save, responsive UI, English labels');
  const japanese = await browser.newPage({locale:'ja-JP'});
  await japanese.goto(`${origin}/camera.html`);
  assert.equal(await japanese.locator('#targetLanguage').inputValue(), 'ja', 'fresh browser locale initializes the target after shell language initialization');
  await japanese.close();
  console.log('PASS live en/jp/tw labels, original QR data and default/manual target languages');

  // Use actual scripts/worker/WASM/models with the real page CSP, no service mocks.
  if (process.argv.includes('--ui-only')) process.exitCode = 0;
  else {
  const real = await browser.newPage({viewport:{width:900,height:700}});
  await real.addInitScript(() => {
    window.__violations = [];
    window.addEventListener('securitypolicyviolation', e => window.__violations.push(e.violatedDirective));
  });
  const requests = [];
  real.on('request', request => requests.push(request.url()));
  await real.goto(`${origin}/camera.html`);
  const recognized = await real.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 800; c.height = 180;
    const ctx = c.getContext('2d'); ctx.fillStyle = 'white'; ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle = 'black'; ctx.font = 'bold 72px Arial'; ctx.fillText('HELLO CAMERA',30,115);
    return window.WebWindowsCameraRecognition.recognize(c,{language:'en'});
  });
  assert.match(recognized.text, /HELLO CAMERA/);
  assert.equal(recognized.provider, 'local-ocr');
  assert.ok(requests.some(url => url.includes('worker-6.0.1.min.js')));
  assert.ok(requests.some(url => url.includes('tesseract-core-') && url.endsWith('.wasm.js')));
  assert.ok(requests.some(url => url.endsWith('eng.traineddata.gz')));
  assert.ok(requests.every(url => url.startsWith(origin) || url.startsWith('blob:')), 'OCR has no external image/script/model upload');
  assert.deepEqual(await real.evaluate(() => window.__violations), [], 'real WASM/worker/models honor page CSP');
  console.log('PASS real self-hosted OCR worker, embedded WASM, language model and page CSP');
  }
} catch (error) {
  if (diagnostics) console.error(await diagnostics.evaluate(() => ({
    status: document.querySelector('#cameraStatus')?.textContent,
    videoWidth: document.querySelector('#video')?.videoWidth,
    busy: document.querySelector('#capture')?.getAttribute('aria-busy'),
    qr: window.__test?.qr, violations: window.__test?.violations
  })).catch(() => ({})));
  throw error;
} finally {
  await browser?.close();
  server.kill();
}
