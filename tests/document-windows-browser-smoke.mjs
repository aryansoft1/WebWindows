import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { resolve, join, extname } from 'node:path';
import { chromium } from '@playwright/test';

// Real WindowManager + launcher + taskbar. File contents are disposable iframe
// fixtures: this suite tests window identity/activation, not document rendering.
const root = resolve(import.meta.dirname, '..');
const manifest = await readFile(join(root, 'data/apps/system-apps.json'));
const html = `<!doctype html><html lang="zh"><head><meta charset="utf-8">
<style>body{margin:0}.desktop{height:600px}.taskbar{position:fixed;bottom:0;left:0;right:0;height:42px;background:#368aca;display:flex}.taskbar-app-strip{display:flex}.taskbar-app{white-space:nowrap}.window{background:white}.window-header{height:34px;display:flex}.buttons{display:flex}</style>
<script defer src="/assets/js/desktop-coordinate-system.js"></script>
<script defer src="/assets/js/document-windows.js"></script>
<script defer src="/assets/js/document-taskbar.js"></script>
<script defer src="/assets/js/taskbar-experience.js"></script>
<script defer src="/dist-window/window-manager-widget.js"></script>
<script defer src="/assets/js/app-registry.js"></script>
<script defer src="/assets/js/resource-open.js"></script>
</head><body><div class="desktop"></div><div class="taskbar"><div class="taskbar-app-strip"></div></div><div id="window-root"></div></body></html>`;
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://fixture');
    if (url.pathname === '/') { response.setHeader('content-type', 'text/html'); response.end(html); return; }
    if (url.pathname === '/api/function-catalog.asp' || url.pathname === '/data/apps/system-apps.json') {
      response.setHeader('content-type', 'application/json'); response.end(manifest); return;
    }
    if (/^\/(worker_.*\.html|pdf-viewer\.html|settings\.html|fixture-bytes)$/.test(url.pathname)) {
      response.setHeader('content-type', 'text/html'); response.end('<!doctype html><body>Disposable document content</body>'); return;
    }
    const path = resolve(root, '.' + url.pathname);
    if (!path.startsWith(root + '\\') && !path.startsWith(root + '/')) { response.writeHead(403); response.end(); return; }
    const content = await readFile(path);
    response.setHeader('content-type', extname(path) === '.js' ? 'application/javascript' : 'application/octet-stream');
    response.end(content);
  } catch (_) { response.writeHead(404); response.end(); }
});
let browser;
let context;
let temporary;
const oldEnvironment = Object.fromEntries(['TEMP', 'TMP', 'TMPDIR'].map(name => [name, process.env[name]]));
const errors = [];
try {
  temporary = await mkdtemp(join(root, 'tmp/document-window-browser-'));
  for (const name of Object.keys(oldEnvironment)) process.env[name] = temporary;
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', downloadsPath: temporary });
  context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin);
  await page.waitForFunction(() => window.openResource && window.WebWindows?.apps && window.WebWindows?.workspaces);
  await page.evaluate(() => window.WebWindows.apps.ready());
  const open = async (path, name = path.split('/').pop()) => page.evaluate(async ({ path, name }) => {
    await window.openResource({ protocol: 'webwindows-cloud-resource', nodeId: 'test-node', scope: 'private', path, name,
      url: '/fixture-bytes?path=' + encodeURIComponent(path), permissions: { edit: true } });
  }, { path, name });
  const windows = async () => page.locator('.window[id^="win-"]').evaluateAll(nodes => nodes.map(win => ({ id: win.id, app: win.dataset.wwDocumentAppId, workspace: win.dataset.workspaceId })));
  const visibleIcons = () => page.locator('.taskbar-app[data-id]').evaluateAll(nodes => nodes.filter(node => getComputedStyle(node).display !== 'none').map(node => node.dataset.id));

  await open('sales/budget.xlsx');
  await page.evaluate(() => window.WebWindows.apps.launch('webwindows.system.settings'));
  await open('engineering/budget.xlsx');
  await page.waitForFunction(() => document.querySelector('.document-taskbar-count')?.textContent === '2');
  let records = await windows();
  const sheet = records.filter(win => win.app === 'com.aryansoft.webwindows.sheet');
  assert.equal(sheet.length, 2);
  assert.equal((await visibleIcons()).length, 2, 'two files share one app button beside Settings');
  await open('sales/budget.xlsx');
  assert.equal((await windows()).length, 3, 'same file is reused');

  const secondId = sheet[1].id;
  await page.evaluate(id => {
    document.getElementById(id).querySelector('iframe').dataset.identityProbe = 'retained';
    window.minimizeTargetWindow(id.slice(4));
  }, secondId);
  await page.waitForFunction(id => document.getElementById(id).dataset.wwMinimized === '1', secondId);
  await page.locator('.taskbar-app:not(.document-taskbar-duplicate)').first().click();
  await page.locator('.document-taskbar-select[data-window-id="' + secondId + '"]').click();
  assert.equal(await page.locator('#' + secondId).evaluate(win => win.classList.contains('active') && win.style.display !== 'none'), true);
  assert.equal(await page.locator('#' + secondId + ' iframe').getAttribute('data-identity-probe'), 'retained', 'choosing a file preserves iframe identity');

  await page.evaluate(id => window.closeTargetWindow(id.slice(4)), sheet[0].id);
  await page.waitForFunction(id => !document.getElementById(id), sheet[0].id);
  assert.equal((await visibleIcons())[0], secondId, 'group retains order after its representative closes');
  const single = page.locator('.taskbar-app[data-id="' + secondId + '"]');
  await single.click();
  await page.waitForFunction(id => document.getElementById(id).dataset.wwMinimized === '1', secondId);
  await single.click();
  await page.waitForFunction(id => document.getElementById(id).dataset.wwMinimized === '0', secondId);

  for (const [first, second, app] of [
    ['one.docx', 'two.docx', 'com.aryansoft.webwindows.write'],
    ['one.pptx', 'two.pptx', 'com.aryansoft.webwindows.slide'],
    ['one.pdf', 'two.pdf', 'webwindows.system.file-preview']
  ]) {
    await open(first); await open(second);
    await page.waitForFunction(app => {
      const win = [...document.querySelectorAll('.window')].find(win => win.dataset.wwDocumentAppId === app);
      const icon = [...document.querySelectorAll('.taskbar-app')].find(icon => icon.dataset.id === win?.id);
      return window.WebWindows.documentTaskbar.getGroup(icon)?.windows.length === 2;
    }, app);
  }
  await page.evaluate(async () => {
    await window.WebWindows.apps.launch('com.aryansoft.webwindows.write');
    await window.WebWindows.apps.launch('com.aryansoft.webwindows.write');
    await window.WebWindows.apps.launch('webwindows.system.settings');
  });
  assert.equal((await windows()).filter(win => win.app === 'com.aryansoft.webwindows.write').length, 4, 'blank document launches are independent');
  assert.equal(await page.locator('#win-settings').count(), 1, 'non-document singleton is unchanged');

  const beforeSwitch = (await windows()).filter(win => win.app === 'com.aryansoft.webwindows.sheet');
  await page.evaluate(() => {
    const manager = window.WebWindows.workspaces;
    const workspace = manager.createWorkspace('Disposable workspace');
    manager.switchWorkspace(workspace.id);
  });
  await open('engineering/budget.xlsx');
  const afterSwitch = (await windows()).filter(win => win.app === 'com.aryansoft.webwindows.sheet');
  assert.equal(afterSwitch.length, beforeSwitch.length + 1, 'other workspaces retain their own document instance');
  assert.equal(afterSwitch.find(win => win.id === secondId).workspace, beforeSwitch[0].workspace, 'opening elsewhere does not move the old window');
  await page.waitForFunction(() => [...document.querySelectorAll('.taskbar-app')].filter(icon => getComputedStyle(icon).display !== 'none').length === 1);

  const countBeforeReload = (await windows()).length;
  await page.reload();
  await page.waitForFunction(count => document.querySelectorAll('.window[id^="win-"]').length === count, countBeforeReload);
  await page.waitForFunction(() => [...document.querySelectorAll('.taskbar-app')].filter(icon => getComputedStyle(icon).display !== 'none').length === 1);
  assert.equal((await windows()).length, countBeforeReload, 'refresh restores the same window set');

  const renamedId = await page.evaluate(() => {
    const active = window.WebWindows.workspaces.getActiveWorkspace().id;
    const win = [...document.querySelectorAll('.window')].find(win => win.dataset.workspaceId === active && win.dataset.wwDocumentAppId === 'com.aryansoft.webwindows.sheet');
    const query = new URLSearchParams({ source: 'cloud', scope: 'private', nodeId: 'test-node', path: 'renamed.xlsx', name: 'renamed.xlsx', readUrl: '/fixture-bytes', wwInstanceId: win.id.slice(4) });
    win.querySelector('iframe').contentWindow.location.href = '/worker_SheetCreater.html?' + query;
    return win.id;
  });
  await page.waitForFunction(id => document.getElementById(id)?.dataset.wwDocumentName === 'renamed.xlsx', renamedId);
  const countBeforeReopen = (await windows()).length;
  await open('renamed.xlsx');
  assert.equal((await windows()).length, countBeforeReopen, 'Save As updates the file identity for reopening');
  assert.match(await page.evaluate(id => window.WebWindows.workspaces.getSnapshot().windows[id.slice(4)].url, renamedId), /path=renamed.xlsx/);

  const blankId = await page.evaluate(async () => {
    window.WebWindowsI18n = { getLanguage: () => 'jp' };
    const id = await window.WebWindows.apps.launch('com.aryansoft.webwindows.sheet');
    const frame = document.getElementById('win-' + id).querySelector('iframe');
    window.WebWindows.documentWindows.update(frame.contentWindow, { name: '新工作表.xlsx', path: '', dirty: true });
    return id;
  });
  assert.match(await page.locator('#win-' + blankId + ' .title').textContent(), /新しいワークブック/);
  assert.equal(await page.locator('#win-' + blankId).getAttribute('data-ww-document-dirty'), '1');
  assert.deepEqual(errors, [], 'no runtime browser errors');
  console.log('PASS document windows: PDF/Excel/Word/PPT grouping, same-file reuse, restore/minimize, iframe identity, independent workspaces, refresh, Save As metadata, Japanese titles and non-document compatibility');
} finally {
  await Promise.allSettled([context?.close(), browser?.close()]);
  await new Promise(resolve => server.close(resolve));
  if (temporary) await rm(temporary, { recursive: true, force: true });
  for (const [name, value] of Object.entries(oldEnvironment)) {
    if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
}
