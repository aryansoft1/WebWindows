import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';

// All associations, pages and browser storage are disposable and local to this run.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalogBytes = await readFile(path.join(root, 'data/apps/system-apps.json'));
const catalog = JSON.parse(catalogBytes);
const calculatorId = 'com.aryansoft.webwindows.calculator';
const gameId = 'com.aryansoft.webwindows.exodus';
const fallbackApp = catalog.apps.find(app => !app.description &&
  app.placement?.allFunctions !== false && app.fileHandlers?.some(handler => handler.extensions?.length));
assert.ok(fallbackApp, 'the actual catalog includes a file-format description fallback');
const baselineArgument = process.argv.find(argument => argument.startsWith('--dialog-baseline='));
const dialogPath = baselineArgument
  ? path.resolve(root, baselineArgument.slice('--dialog-baseline='.length))
  : path.join(root, 'assets/js/webwindows-message.js');
assert.ok(dialogPath.startsWith(root + path.sep), 'the dialog source must stay in this workspace');
const dialogBytes = await readFile(dialogPath);
const menuMessage = 'この機能のデスクトップ関連付けを削除しますか？プログラムと個人データは保持されます。';
const harness = `<!doctype html><html><head><meta charset="utf-8">
<script>
localStorage.setItem('lang','jp');
window.__removals=[];
window.WebWindows={apps:{
  ready:async()=>{},
  listInstalled:async()=>[{id:'calculator.ui.test.feature',name:'Test feature'}],
  getInstallation:async()=>({state:'installed',installed:true,explicit:true,desktopVisible:true}),
  uninstall:async(id,options)=>window.__removals.push({id,options})
}};
</script>
<script src="/assets/js/webwindows-message.js"></script>
<script src="/assets/js/tw.js"></script>
<script src="/assets/js/desktop-coordinate-system.js"></script>
<script src="/assets/js/cursor-themes.js"></script>
<script src="/node_modules/vue/dist/vue.global.prod.js"></script>
<script src="/dist-menus/desktop-menus.global.js"></script>
<style>.desktop{height:300px}.icon{width:120px;height:80px}.context-menu{position:fixed;background:white;padding:10px;z-index:100}.context-menu-item{padding:10px}</style>
</head><body><main class="desktop"><div id="test-feature" class="icon" data-function-id="calculator.ui.test.feature"><span>Test feature</span></div></main>
<div id="menus-root"></div><script>DesktopMenusWidget.mount('#menus-root');</script></body></html>`;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  try {
    let bytes;
    let type;
    if (url.pathname === '/menu-harness.html') {
      bytes = harness;
      type = 'text/html';
    } else if (url.pathname === '/api/function-catalog.asp') {
      bytes = catalogBytes;
      type = 'application/json';
    } else if (url.pathname === '/assets/js/webwindows-message.js') {
      bytes = dialogBytes;
      type = 'text/javascript';
    } else {
      const pathname = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
      const filename = path.resolve(root, '.' + decodeURIComponent(pathname));
      if (!filename.startsWith(root + path.sep) || url.pathname.endsWith('.asp')) {
        response.writeHead(404); response.end(); return;
      }
      bytes = await readFile(filename);
      type = types[path.extname(filename)] || 'application/octet-stream';
    }
    response.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` });
    response.end(bytes);
  } catch {
    response.writeHead(404); response.end();
  }
});

const tempRoot = path.join(root, 'tmp');
await mkdir(tempRoot, { recursive: true });
const runDirectory = await mkdtemp(path.join(tempRoot, 'calculator-ui-browser-'));
const savedTemp = new Map(['TEMP', 'TMP', 'TMPDIR'].map(key => [key, process.env[key]]));
for (const key of savedTemp.keys()) process.env[key] = runDirectory;
let browser;
try {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync);
  browser = await chromium.launch({
    headless: true,
    ...(chrome ? { executablePath: chrome } : {}),
    args: [`--disk-cache-dir=${path.join(runDirectory, 'cache')}`]
  });
  const context = await browser.newContext({ viewport: { width: 378, height: 558 } });
  context.setDefaultTimeout(5000);
  await context.addInitScript(() => localStorage.setItem('lang', 'jp'));
  await context.route('**/*', route => route.request().url().startsWith(origin + '/')
    ? route.continue() : route.abort());
  const nativeDialogs = [];
  context.on('page', page => page.on('dialog', async dialog => {
    nativeDialogs.push(dialog.type());
    await dialog.dismiss();
  }));

  // The ordinary calculator fits the smaller shell without clipping any key.
  const calculator = await context.newPage();
  await calculator.goto(`${origin}/apps/calculator/`);
  await expect(calculator.locator('#result-value')).toHaveText('0');
  const layout = await calculator.evaluate(() => {
    const app = document.querySelector('.calculator-app').getBoundingClientRect();
    const keys = [...document.querySelectorAll('#keypad .key')].map(key => {
      const box = key.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, left: box.left, right: box.right };
    });
    return { top: app.top, left: app.left, right: innerWidth - app.right,
      width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth, keys };
  });
  assert.ok(layout.top >= 0 && layout.top <= 8, 'the calculator starts at the top with at most 8px padding');
  assert.ok(layout.left >= 0 && layout.left <= 10 && layout.right >= 0 && layout.right <= 10,
    'the ordinary shell has at most 10px horizontal outer margins');
  assert.equal(layout.keys.length, 20);
  assert.ok(layout.keys.every(key => key.top >= 0 && key.bottom <= layout.height && key.left >= 0 && key.right <= layout.width),
    'all 20 keys fit inside the ordinary shell');
  assert.ok(layout.scrollWidth <= layout.width, 'the calculator has no horizontal overflow');
  await calculator.locator('#edit-open').click();
  await calculator.locator('#expression-input').fill('(2+3)');
  await calculator.locator('#edit-cancel').click();
  await expect(calculator.locator('#expression-editor')).toBeHidden();
  await calculator.locator('#calculator-mode').selectOption('scientific');
  await expect(calculator.locator('#science-workbench')).toBeVisible();
  await calculator.locator('#science-copy-result').scrollIntoViewIfNeeded();
  await expect(calculator.locator('#science-copy-result')).toBeInViewport();
  await calculator.locator('#science-tab-expression').click();
  await expect(calculator.locator('#scientific-panel')).toBeVisible();
  await calculator.locator('[data-science="sin"]').click();
  await calculator.locator('#edit-open').click();
  await expect(calculator.locator('#expression-input')).toBeVisible();
  await expect(calculator.locator('#expression-input')).toHaveValue('sin(0)');
  await calculator.locator('#edit-cancel').click();
  await calculator.locator('[data-key="equals"]').scrollIntoViewIfNeeded();
  await expect(calculator.locator('[data-key="equals"]')).toBeInViewport();

  // Real Feature Center assets and catalog exercise translated dynamic content.
  const center = await context.newPage();
  await center.setViewportSize({ width: 1180, height: 820 });
  await center.goto(`${origin}/function-center.html`);
  const card = id => center.locator(`[data-function-id="${id}"]`);
  await expect(card(calculatorId).locator('h3')).toHaveText('高機能電卓');
  await expect(card(calculatorId).locator('.catalog-card-details > p')).toHaveText(
    '数式計算、括弧の編集、科学関数、物理・化学の公式計算に対応。');
  await expect(card(fallbackApp.id).locator('.catalog-card-details > p')).toHaveText('以下のファイル形式に対応しています。');
  await expect(center.locator('[data-view="games"]')).toHaveText('ゲーム');
  await center.evaluate(async id => { await WebWindows.apps.ready(); await WebWindows.apps.install(id); }, gameId);
  await center.reload();
  await center.locator('[data-view="games"]').click();
  await card(gameId).locator('button.danger').click();
  const removal = center.locator('#removeFunctionDialog');
  await expect(removal).toBeVisible();
  await expect(removal.locator('h3')).toHaveText('機能を削除');
  await expect(center.locator('#removeFunctionMessage')).toHaveText('現在のユーザーから「出エジプト記」を削除しますか？');
  await expect(center.locator('#removeFunctionNote')).toHaveText('このブラウザーのゲーム進行状況は既定で保持され、再追加後に続きから遊べます。ゲームデータを削除する場合は、以下の項目を選択してください。');
  await expect(removal.locator('label')).toHaveText('このブラウザーのセーブデータ、スクリーンショット、設定も削除する');
  await expect(center.locator('#removeFunctionDataOption p')).toHaveText('このブラウザー内の「出エジプト記」の全ゲームデータを削除します。元には戻せません。先にゲームウィンドウを閉じてください。他のアプリ、Windows 版、他のデバイスのデータには影響しません。');
  await expect(center.locator('#removeFunctionConfirm')).toHaveText('データを保持して利用登録を解除');
  await removal.locator('button[value="cancel"]').click();
  await expect(removal).toBeHidden();
  assert.equal(await center.evaluate(async id => (await WebWindows.apps.getInstallation(id)).installed, gameId), true,
    'cancelling the game dialog preserves its disposable association');

  // The actual compiled menu must use the styled system dialog, including with a production dialog baseline.
  const desktop = await context.newPage();
  await desktop.setViewportSize({ width: 1000, height: 700 });
  await desktop.goto(`${origin}/menu-harness.html`);
  const systemDialog = desktop.locator('.ww-system-dialog-host[data-open="true"]');
  async function requestDesktopRemoval() {
    await desktop.locator('#test-feature').click({ button: 'right' });
    await desktop.locator('#icon-context-menu .context-menu-item').nth(2).click();
    await expect(systemDialog).toBeVisible();
    await expect(systemDialog.locator('.ww-system-dialog__message')).toHaveText(menuMessage);
    await expect(systemDialog.locator('[data-dialog-action="cancel"]')).toHaveText('キャンセル');
  }
  await requestDesktopRemoval();
  await systemDialog.locator('[data-dialog-action="cancel"]').click();
  assert.deepEqual(await desktop.evaluate(() => __removals), [], 'cancel leaves the desktop association intact');
  await requestDesktopRemoval();
  await systemDialog.locator('[data-dialog-action="confirm"]').click();
  await desktop.waitForFunction(() => __removals.length === 1);
  assert.deepEqual(await desktop.evaluate(() => __removals[0]),
    { id: 'calculator.ui.test.feature', options: { retainData: true } });
  assert.deepEqual(nativeDialogs, [], 'these flows never display a browser-native dialog');
  console.log('Calculator UI corrections passed: compact keys, complete Japanese Feature Center, styled desktop removal and cancellation.');
} finally {
  try { await browser?.close(); }
  finally {
    server.closeAllConnections?.();
    if (server.listening) await new Promise(resolve => server.close(resolve));
    for (const [key, value] of savedTemp) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    const resolvedRun = path.resolve(runDirectory);
    assert.ok(resolvedRun.startsWith(path.resolve(tempRoot) + path.sep) &&
      path.basename(resolvedRun).startsWith('calculator-ui-browser-'), 'cleanup only removes this test run directory');
    await rm(resolvedRun, { recursive: true, force: true });
  }
}
