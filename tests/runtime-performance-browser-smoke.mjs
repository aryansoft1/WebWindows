import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

// A/B uses the exact downloaded production bytes, not a historical Git version.
// It creates no production records and removes its disposable browser profile.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseline = process.argv[2];
assert.ok(baseline, 'Pass the verified production baseline directory');
const sources = {};
for (const variant of ['baseline', 'candidate']) {
  sources[variant] = {};
  for (const name of ['cursor-themes.js', 'tw.js', 'taskbar-experience.js']) {
    sources[variant][name] = await readFile(path.join(variant === 'baseline' ? baseline : root, 'assets/js', name));
  }
}
const inlineCursors = await readFile(path.join(root, 'assets/js/cursor-theme-inline.js'));
const instrument = `
window.__scan = { calls: 0, nodes: 0, taskbarOrderReads: 0 };
const readStorage = Storage.prototype.getItem;
Storage.prototype.getItem = function(key) {
  if (key === 'webwindows.taskbarOrder') window.__scan.taskbarOrderReads++;
  return readStorage.call(this, key);
};
for (const proto of [Document.prototype, Element.prototype, DocumentFragment.prototype]) {
  const original = proto.querySelectorAll;
  proto.querySelectorAll = function(selector) {
    const result = original.call(this, selector);
    if (selector === '*') { window.__scan.calls++; window.__scan.nodes += result.length; }
    return result;
  };
}
`;
const scripts = (variant) => `<script>${instrument}</script><script src="/inline.js"></script><script src="/${variant}/cursor-themes.js"></script>`;
function child(variant, slow = false) {
  return `<!doctype html><meta charset="utf-8">${scripts(variant)}<body>
    <main>${Array.from({ length: 220 }, (_, i) => `<p><span>语言与区域</span><button onclick="window.__clicked=(window.__clicked||0)+1">打开</button><input placeholder="搜索" aria-label="搜索 ${i}"></p>`).join('')}</main>
    ${slow ? '<img src="/held-resource.png" alt="">' : ''}
    <script src="/${variant}/tw.js"></script>
    <script>document.addEventListener('DOMContentLoaded',()=>window.__interactive=performance.now());</script>`;
}
function host(variant) {
  return `<!doctype html><meta charset="utf-8">${scripts(variant)}
    <style>body{margin:0}iframe{width:460px;height:280px;border:0}.window{display:inline-block}.taskbar{position:fixed;bottom:0}</style>
    <body><button id="theme">theme</button><span id="clock"></span><main id="windows"></main>
    <footer class="taskbar"><div class="taskbar-app-strip"><button class="taskbar-app" data-id="win-a">A</button><button class="taskbar-app" data-id="win-b">B</button></div></footer>
    <script src="/${variant}/tw.js"></script><script src="/${variant}/taskbar-experience.js"></script>`;
}
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const parts = url.pathname.split('/').filter(Boolean);
    if (url.pathname === '/inline.js') {
      res.setHeader('Content-Type', 'text/javascript'); res.end(inlineCursors); return;
    }
    if (sources[parts[0]]?.[parts[1]]) {
      res.setHeader('Content-Type', 'text/javascript'); res.end(sources[parts[0]][parts[1]]); return;
    }
    if (parts[1] === 'host.html' || parts[1] === 'child.html') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(parts[1] === 'host.html' ? host(parts[0]) : child(parts[0])); return;
    }
    // Cursor PNG/SVG assets are read-only fixtures; never execute ASP or call a real API.
    if (url.pathname.startsWith('/assets/cursors/')) {
      const relative = path.normalize(url.pathname.slice(1));
      assert.ok(relative.startsWith(`assets${path.sep}cursors${path.sep}`));
      res.setHeader('Content-Type', relative.endsWith('.svg') ? 'image/svg+xml' : 'image/png');
      res.end(await readFile(path.join(root, relative))); return;
    }
    res.writeHead(404).end();
  } catch { res.writeHead(500).end(); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
await mkdir(path.join(root, 'tmp'), { recursive: true });
const scratch = await mkdtemp(path.join(root, 'tmp/runtime-performance-'));
const originalTemp = { TEMP: process.env.TEMP, TMP: process.env.TMP };
process.env.TEMP = process.env.TMP = scratch;
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', downloadsPath: scratch });
  const timings = { baseline: [], candidate: [] };
  for (let sample = 0; sample < 5; sample++) {
    for (const variant of sample % 2 ? ['candidate', 'baseline'] : ['baseline', 'candidate']) {
      const context = await browser.newContext();
      await context.addInitScript(() => localStorage.setItem('lang', 'jp'));
      const page = await context.newPage();
      await page.goto(`${origin}/${variant}/host.html`, { waitUntil: 'load' });
      const measured = await page.evaluate(async (variant) => {
        window.__scan.calls = window.__scan.nodes = window.__scan.taskbarOrderReads = 0;
        const start = performance.now();
        const windows = document.getElementById('windows');
        const frames = Array.from({ length: 4 }, () => {
          const container = document.createElement('section'); container.className = 'window';
          const frame = document.createElement('iframe');
          frame.src = `/${variant}/child.html`;
          container.append(frame); windows.append(container); return frame;
        });
        const visibleAt = new Map();
        await new Promise((resolve, reject) => {
          const deadline = setTimeout(() => reject(new Error('Window readiness exceeded 8 seconds')), 8000);
          const check = () => {
            for (const frame of frames) {
              if (!visibleAt.has(frame) && frame.contentWindow?.__interactive &&
                  frame.contentDocument?.getElementById('ww-cursor-theme-style') &&
                  !frame.hasAttribute('data-ww-cursor-loading') && getComputedStyle(frame).visibility !== 'hidden') {
                visibleAt.set(frame, performance.now() - start);
              }
            }
            if (visibleAt.size === frames.length) { clearTimeout(deadline); resolve(); }
            else requestAnimationFrame(check);
          };
          check();
        });
        return {
          allWindowsVisibleMs: Math.max(...visibleAt.values()),
          firstWindowVisibleMs: Math.min(...visibleAt.values()),
          scanCalls: window.__scan.calls + frames.reduce((n, f) => n + f.contentWindow.__scan.calls, 0),
          scannedNodes: window.__scan.nodes + frames.reduce((n, f) => n + f.contentWindow.__scan.nodes, 0),
          taskbarOrderReads: window.__scan.taskbarOrderReads
        };
      }, variant);
      timings[variant].push(measured);
      await context.close();
      console.log(`${variant} sample ${sample + 1}/5: all windows visible ${measured.allWindowsVisibleMs.toFixed(1)} ms`);
    }
  }

  // A document can become usable before an image finishes loading. Keep the
  // navigation pointer and theme guarantees while testing that early reveal.
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  await context.addInitScript(() => localStorage.setItem('webwindows.taskbarOrder', '["win-b","win-a"]'));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${origin}/candidate/host.html`, { waitUntil: 'load' });
  assert.deepEqual(await page.evaluate(() => window.WebWindows.taskView.getOrder()), ['win-b', 'win-a']);
  let documentRoute;
  let imageRoute;
  const documentStarted = new Promise((resolve) => page.route('**/pending-frame.html', (route) => { documentRoute = route; resolve(); }));
  const imageStarted = new Promise((resolve) => page.route('**/held-resource.png', (route) => { imageRoute = route; resolve(); }));
  await page.evaluate(() => {
    const frame = document.createElement('iframe'); frame.id = 'pending'; frame.src = '/pending-frame.html';
    document.getElementById('windows').append(frame);
  });
  await documentStarted;
  await page.mouse.move(100, 100);
  await page.waitForFunction(() => document.getElementById('pending').hasAttribute('data-ww-cursor-loading'));
  assert.equal(await page.locator('#pending').evaluate((frame) => getComputedStyle(frame).visibility), 'hidden');
  await documentRoute.fulfill({ contentType: 'text/html', body: child('candidate', true) });
  await imageStarted;
  await page.waitForFunction(() => {
    const frame = document.getElementById('pending');
    return frame.contentWindow.__interactive && !frame.hasAttribute('data-ww-cursor-loading');
  });
  assert.equal(await page.locator('#pending').evaluate((frame) => frame.contentDocument.readyState), 'interactive');
  assert.equal(await page.locator('#pending').evaluate((frame) => getComputedStyle(frame).visibility), 'visible');
  await page.frameLocator('#pending').locator('button').first().click();
  assert.equal(await page.locator('#pending').evaluate((frame) => frame.contentWindow.__clicked), 1);
  await imageRoute.abort();
  await page.waitForFunction(() => document.getElementById('pending').contentDocument.readyState === 'complete');
  await page.waitForFunction(() => !document.getElementById('ww-navigation-pointer'));

  for (const theme of ['classic', 'soft', 'dark-pro', 'mono', 'dreama']) {
    await page.evaluate((theme) => window.WebWindows.cursor.setTheme(theme), theme);
    assert.match(await page.frameLocator('#pending').locator('button').first().evaluate((el) => getComputedStyle(el).cursor), new RegExp(`${theme}/pointer\\.png`));
  }
  for (const language of ['en', 'jp', 'tw', 'zh']) {
    await page.evaluate((language) => window.setLanguage(language), language);
    assert.equal(await page.frameLocator('#pending').locator('button').first().textContent(), { en: 'Open', jp: '開く', tw: '開啟', zh: '打开' }[language]);
  }
  await page.evaluate(() => window.setLanguage('jp'));
  await page.evaluate(() => {
    const doc = document.getElementById('pending').contentDocument;
    const paragraph = doc.createElement('p'); paragraph.id = 'changing-text'; paragraph.textContent = '设置'; doc.body.append(paragraph);
    const branch = doc.createElement('section'); branch.id = 'dynamic-branch'; doc.body.append(branch);
    const input = doc.createElement('input'); input.placeholder = '搜索'; branch.append(input);
    const text = doc.createElement('span'); text.textContent = '语言与区域'; branch.append(text);
  });
  await page.waitForFunction(() => document.getElementById('pending').contentDocument.getElementById('changing-text').textContent === '設定');
  await page.evaluate(() => {
    const doc = document.getElementById('pending').contentDocument;
    doc.getElementById('changing-text').firstChild.nodeValue = '取消';
    doc.querySelector('#dynamic-branch input').setAttribute('placeholder', '打开');
  });
  await page.waitForFunction(() => {
    const doc = document.getElementById('pending').contentDocument;
    return doc.getElementById('changing-text').textContent === 'キャンセル' && doc.querySelector('#dynamic-branch input').placeholder === '開く';
  });
  await page.evaluate(() => window.setLanguage('zh'));
  await page.evaluate(() => {
    const holder = document.createElement('div'); holder.id = 'dynamic'; document.body.append(holder);
    const shadow = holder.attachShadow({ mode: 'open' }); shadow.innerHTML = '<button>shadow</button>';
    const nested = document.createElement('iframe'); nested.id = 'nested'; nested.srcdoc = '<button>nested</button>';
    document.getElementById('pending').contentDocument.body.append(nested);
  });
  await page.waitForFunction(() => document.getElementById('dynamic').shadowRoot.querySelector('style[data-ww-cursor-manager]'));
  await page.waitForFunction(() => document.getElementById('pending').contentDocument.getElementById('nested').contentDocument.getElementById('ww-cursor-theme-style'));
  assert.match(await page.locator('#dynamic').evaluate((el) => getComputedStyle(el.shadowRoot.querySelector('button')).cursor), /dreama\/pointer\.png/);
  await page.locator('#pending').evaluate((frame) => { frame.src = '/candidate/child.html?navigation=2'; });
  await page.waitForFunction(() => {
    const frame = document.getElementById('pending');
    return frame.contentWindow.__interactive && frame.contentDocument.URL.includes('navigation=2') && !frame.hasAttribute('data-ww-cursor-loading');
  });
  await page.frameLocator('#pending').locator('button').first().click();
  assert.equal(await page.locator('#pending').evaluate((frame) => frame.contentWindow.__clicked), 1);
  await page.locator('#pending').evaluate((frame) => frame.remove());
  await page.mouse.move(20, 20);
  assert.equal(await page.locator('#ww-navigation-pointer').count(), 0);
  const unrelatedReads = await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    window.__scan.taskbarOrderReads = 0;
    for (let i = 0; i < 60; i++) {
      document.getElementById('clock').textContent = String(i);
      const node = document.createElement('span'); node.textContent = 'content'; document.getElementById('windows').append(node); node.remove();
      await Promise.resolve();
    }
    await new Promise(requestAnimationFrame);
    return window.__scan.taskbarOrderReads;
  });
  assert.equal(unrelatedReads, 0, '60 unrelated clock/content batches do not reorder the taskbar');
  await page.evaluate(() => {
    const icon = document.createElement('button'); icon.className = 'taskbar-app'; icon.dataset.id = 'win-c';
    document.querySelector('.taskbar-app-strip').append(icon);
  });
  await page.waitForFunction(() => document.querySelector('[data-id="win-c"]').draggable);
  assert.deepEqual(await page.evaluate(() => window.WebWindows.taskView.getOrder()), ['win-b', 'win-a', 'win-c']);
  await page.evaluate(() => {
    const strip = document.createElement('div'); strip.className = 'taskbar-app-strip';
    strip.innerHTML = '<button class="taskbar-app" data-id="win-a">A</button><button class="taskbar-app" data-id="win-b">B</button>';
    document.querySelector('.taskbar-app-strip').replaceWith(strip);
  });
  await page.waitForFunction(() => window.WebWindows.taskView.getOrder()[0] === 'win-b');
  assert.deepEqual(errors, [], 'No uncaught errors in window load, theme/language switching or navigation');
  await page.route(`http://localhost:${server.address().port}/cross.html`, (route) => route.fulfill({ contentType: 'text/html', body: '<button>cross origin</button>' }));
  await page.evaluate((url) => {
    const frame = document.createElement('iframe'); frame.id = 'cross'; frame.src = url; document.body.append(frame);
  }, `http://localhost:${server.address().port}/cross.html`);
  await page.waitForFunction(() => window.WebWindows.cursor.crossOriginFrameCount === 1);
  await page.locator('#cross').evaluate((frame) => frame.remove());
  await page.waitForFunction(() => window.WebWindows.cursor.crossOriginFrameCount === 0);
  await context.close();

  // Advance the fallback with a fake clock instead of keeping a request alive
  // for ten real seconds. It must not leave input/cursor gating behind.
  const recovery = await browser.newContext();
  const recoveryPage = await recovery.newPage();
  await recoveryPage.clock.install();
  await recoveryPage.goto(`${origin}/candidate/host.html`, { waitUntil: 'load' });
  let stalledRoute;
  let markStalled;
  const stalled = new Promise((resolve) => { markStalled = resolve; });
  await recoveryPage.route('**/never-frame.html', (route) => { stalledRoute = route; markStalled(); });
  await recoveryPage.evaluate(() => {
    const frame = document.createElement('iframe'); frame.id = 'stalled'; frame.src = '/never-frame.html'; document.body.append(frame);
  });
  await stalled;
  await recoveryPage.waitForFunction(() => document.getElementById('stalled').hasAttribute('data-ww-cursor-loading'));
  await recoveryPage.clock.fastForward(10001);
  assert.equal(await recoveryPage.locator('#stalled').evaluate((frame) => frame.hasAttribute('data-ww-cursor-loading')), false);
  await recoveryPage.locator('#stalled').evaluate((frame) => frame.remove());
  await stalledRoute.abort();
  await recovery.close();

  const median = (samples, key) => samples.map((x) => x[key]).sort((a, b) => a - b)[Math.floor(samples.length / 2)];
  const summary = {};
  for (const key of ['firstWindowVisibleMs', 'allWindowsVisibleMs', 'scanCalls', 'scannedNodes', 'taskbarOrderReads']) {
    const before = median(timings.baseline, key), after = median(timings.candidate, key);
    summary[key] = { baseline: +before.toFixed(2), candidate: +after.toFixed(2), reductionPercent: +(100 * (before - after) / before).toFixed(1) };
  }
  console.log(JSON.stringify({ test: 'runtime-performance-browser', chrome: browser.version(), samplesPerVariant: 5, fixture: '4 same-origin windows, 220 repeated UI rows each, Japanese, local controlled network', summary, timings, regression: 'PASS: slow-document hiding, interactive reveal before image load, clicks, 5 themes, 4 languages, dynamic text/attributes/nested elements, Shadow DOM, nested srcdoc, repeat navigation, close cleanup, cross-origin frame removal, fake-clock timeout recovery, taskbar stored order/new icons/replacement, 60 unrelated mutation batches' }, null, 2));
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
  for (const name of ['TEMP', 'TMP']) {
    if (originalTemp[name] === undefined) delete process.env[name]; else process.env[name] = originalTemp[name];
  }
  assert.ok(path.resolve(scratch).startsWith(path.join(root, 'tmp') + path.sep), 'Cleanup stays inside the task workspace');
  await rm(scratch, { recursive: true, force: true });
}
