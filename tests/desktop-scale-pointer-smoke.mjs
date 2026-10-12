import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const port = 4197;
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['tools/static-server.mjs', String(port)], { stdio: ['ignore', 'pipe', 'pipe'] });
let browser;

try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Static test server did not start')), 10000);
    server.stdout.on('data', data => {
      if (String(data).includes('[static-server]')) { clearTimeout(timeout); resolve(); }
    });
    server.once('error', error => { clearTimeout(timeout); reject(error); });
    server.once('exit', code => { clearTimeout(timeout); reject(new Error(`Static test server exited: ${code}`)); });
  });

  browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' });
  const context = await browser.newContext({ viewport: { width: 1200, height: 820 } });
  await context.addInitScript(() => {
    localStorage.setItem('ui-scale-mode', 'auto');
    localStorage.setItem('ui-scale', '1.5');
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.goto(`${origin}/index.html`);
  await page.waitForFunction(() => typeof window.setDesktopScale === 'function' && typeof window.getDesktopScaleFactor === 'function');

  const automaticScale = await page.evaluate(() => {
    window.setDesktopScale('auto');
    return { zoom: getComputedStyle(document.body).zoom, factor: window.getDesktopScaleFactor() };
  });
  assert.deepEqual(automaticScale, { zoom: '1', factor: 1 }, 'automatic mode must preserve 100% desktop scale');

  await page.evaluate(() => window.setDesktopScale(1.5));
  assert.equal(await page.evaluate(() => window.getDesktopScaleFactor()), 1.5);

  const desktop = page.locator('.desktop').first();
  const desktopBox = await desktop.boundingBox();
  assert.ok(desktopBox, 'desktop surface is present');
  const menuPoint = { x: desktopBox.x + 280, y: desktopBox.y + 240 };
  await page.mouse.click(menuPoint.x, menuPoint.y, { button: 'right' });
  const desktopMenu = page.locator('#custom-context-menu');
  await desktopMenu.waitFor({ state: 'visible' });
  const desktopMenuBox = await desktopMenu.boundingBox();
  assert.ok(desktopMenuBox, 'desktop context menu is visible');
  assert.ok(Math.abs(desktopMenuBox.x - menuPoint.x) <= 8, 'desktop context menu follows the pointer at 150% scale');
  assert.ok(Math.abs(desktopMenuBox.y - menuPoint.y) <= 8, 'desktop context menu follows the pointer vertically at 150% scale');

  await page.evaluate(() => window.hideWindowContextMenu?.());
  await page.evaluate(() => window.openWindow('scale-pointer-test', 'Scale test', '', '', false, '', '320px', '220px'));
  const windowElement = page.locator('#win-scale-pointer-test');
  await windowElement.waitFor({ state: 'visible' });
  const header = windowElement.locator('.window-header');
  const beforeMove = await windowElement.boundingBox();
  const headerBox = await header.boundingBox();
  assert.ok(beforeMove && headerBox, 'test window and title bar are visible');
  const start = { x: headerBox.x + headerBox.width / 2, y: headerBox.y + headerBox.height / 2 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 60, start.y + 30);
  await page.mouse.up();
  const afterMove = await windowElement.boundingBox();
  assert.ok(afterMove, 'window remains visible after dragging');
  assert.ok(Math.abs((afterMove.x - beforeMove.x) - 60) <= 3, 'window drag distance matches pointer at 150% scale');
  assert.ok(Math.abs((afterMove.y - beforeMove.y) - 30) <= 3, 'window vertical drag distance matches pointer at 150% scale');

  await page.evaluate(() => window.hideWindowContextMenu?.());
  const afterDragHeader = await header.boundingBox();
  assert.ok(afterDragHeader, 'window title bar remains visible');
  const contextPoint = { x: afterDragHeader.x + 40, y: afterDragHeader.y + afterDragHeader.height / 2 };
  await page.mouse.click(contextPoint.x, contextPoint.y, { button: 'right' });
  const windowMenu = page.locator('#window-context-menu');
  await windowMenu.waitFor({ state: 'visible' });
  const windowMenuBox = await windowMenu.boundingBox();
  assert.ok(windowMenuBox, 'window context menu is visible');
  assert.ok(Math.abs(windowMenuBox.x - contextPoint.x) <= 8, 'window context menu follows the pointer at 150% scale');
  assert.ok(Math.abs(windowMenuBox.y - contextPoint.y) <= 8, 'window context menu follows the pointer vertically at 150% scale');
  await page.evaluate(() => window.hideWindowContextMenu?.());

  const beforeResize = await windowElement.boundingBox();
  assert.ok(beforeResize, 'test window is visible before resize');
  await page.mouse.move(beforeResize.x + beforeResize.width - 2, beforeResize.y + beforeResize.height / 2);
  await page.mouse.down();
  await page.mouse.move(beforeResize.x + beforeResize.width + 58, beforeResize.y + beforeResize.height / 2);
  await page.mouse.up();
  const afterResize = await windowElement.boundingBox();
  assert.ok(afterResize, 'test window remains visible after resize');
  assert.ok(Math.abs((afterResize.width - beforeResize.width) - 60) <= 4, 'window resize distance matches pointer at 150% scale');

  console.log('PASS automatic scale remains at 100%; desktop and window menus, drag and resize align at 150%');
  await context.close();
} finally {
  await browser?.close();
  server.kill();
}
