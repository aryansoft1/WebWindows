import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const port = 4197;
const origin = `http://127.0.0.1:${port}`;
const testScale = Number(process.argv[2] || 1.5);
assert.ok(Number.isFinite(testScale) && testScale >= 0.75 && testScale <= 1.5 && testScale !== 1,
  'pass a non-100% scale between 0.75 and 1.5');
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
  await page.waitForFunction(() => typeof window.setDesktopScale === 'function' &&
    typeof window.getDesktopScaleFactor === 'function' &&
    typeof window.WebWindowsCoordinates?.point === 'function');

  const automaticScale = await page.evaluate(() => {
    window.setDesktopScale('auto');
    return { zoom: getComputedStyle(document.body).zoom, factor: window.getDesktopScaleFactor() };
  });
  assert.deepEqual(automaticScale, { zoom: '1', factor: 1 }, 'automatic mode must preserve 100% desktop scale');

  await page.evaluate(scale => window.setDesktopScale(scale), testScale);
  assert.equal(await page.evaluate(() => window.getDesktopScaleFactor()), testScale);
  const coordinateMapping = await page.evaluate(() => {
    const target = document.querySelector('#web');
    const visual = target.getBoundingClientRect();
    const logical = window.WebWindowsCoordinates.rect(target);
    const pointer = window.WebWindowsCoordinates.point({ clientX: visual.left, clientY: visual.top });
    return { visualLeft: visual.left, logicalLeft: logical.left, pointerLeft: pointer.x };
  });
  assert.ok(Math.abs(coordinateMapping.logicalLeft - coordinateMapping.pointerLeft) < 0.1,
    'shared coordinate conversion maps a screen pointer to the same layout position as the element');
  assert.ok(Math.abs(coordinateMapping.logicalLeft * testScale - coordinateMapping.visualLeft) < 1,
    'shared element bounds report the unzoomed layout space');

  const desktop = page.locator('.desktop').first();
  const desktopBox = await desktop.boundingBox();
  assert.ok(desktopBox, 'desktop surface is present');
  const menuPoint = { x: desktopBox.x + 280, y: desktopBox.y + 240 };
  await page.mouse.click(menuPoint.x, menuPoint.y, { button: 'right' });
  const desktopMenu = page.locator('#custom-context-menu');
  await desktopMenu.waitFor({ state: 'visible' });
  const desktopMenuBox = await desktopMenu.boundingBox();
  assert.ok(desktopMenuBox, 'desktop context menu is visible');
  assert.ok(Math.abs(desktopMenuBox.x - menuPoint.x) <= 8, `desktop context menu follows the pointer at ${testScale * 100}% scale`);
  assert.ok(Math.abs(desktopMenuBox.y - menuPoint.y) <= 8, `desktop context menu follows the pointer vertically at ${testScale * 100}% scale`);

  await page.evaluate(() => window.hideWindowContextMenu?.());

  const companyIcon = page.locator('#web');
  const companyIconBox = await companyIcon.boundingBox();
  await page.evaluate(() => window.WebWindowsCompanyFolder.toggle({ stopPropagation() {} }));
  const companyFolder = page.locator('#company-business-folder-panel');
  await companyFolder.waitFor({ state: 'visible' });
  const companyFolderBox = await companyFolder.boundingBox();
  assert.ok(companyIconBox && companyFolderBox, 'desktop business folder and its panel are visible');
  assert.ok(Math.abs(companyFolderBox.x - companyIconBox.x) <= 4,
    'anchored desktop panels use the shared scaled coordinate space');
  await page.evaluate(() => window.WebWindowsCompanyFolder.close());

  const marquee = await page.evaluate(() => {
    const container = document.createElement('div');
    container.dataset.coordinateSmoke = 'container';
    Object.assign(container.style, {
      position: 'absolute', left: '100px', top: '120px', width: '360px', height: '180px',
      overflow: 'hidden', border: '0', zIndex: '999999', background: 'transparent',
    });
    const item = document.createElement('div');
    item.className = 'coordinate-smoke-item';
    Object.assign(item.style, { position: 'absolute', left: '180px', top: '90px', width: '48px', height: '48px' });
    container.appendChild(item);
    document.body.appendChild(container);
    const selection = window.WebWindowsFileSelection.create({
      container, itemSelector: '.coordinate-smoke-item', isSurface: target => target === container,
    });
    container.__wwSelection = selection;
    const containerRect = container.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    return {
      start: { x: containerRect.left + 24, y: containerRect.top + 24 },
      end: { x: itemRect.left + itemRect.width / 2, y: itemRect.top + itemRect.height / 2 },
    };
  });
  await page.mouse.move(marquee.start.x, marquee.start.y);
  await page.mouse.down();
  await page.mouse.move(marquee.end.x, marquee.end.y, { steps: 4 });
  await page.mouse.up();
  assert.equal(await page.locator('.coordinate-smoke-item').getAttribute('aria-selected'), 'true',
    'marquee selection works in the shared scaled coordinate space');
  await page.evaluate(() => {
    const container = document.querySelector('[data-coordinate-smoke="container"]');
    container?.__wwSelection?.destroy?.();
    container?.remove();
  });

  await page.evaluate(() => window.openWindow('scale-pointer-test', 'Scale test', '', '', false, '', '320px', '220px'));
  const windowElement = page.locator('#win-scale-pointer-test');
  await windowElement.waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const element = document.querySelector('#win-scale-pointer-test');
    return element && !element.classList.contains('ww-anim-open');
  });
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
  const moveDelta = { x: afterMove.x - beforeMove.x, y: afterMove.y - beforeMove.y };
  assert.ok(Math.abs(moveDelta.x - 60) <= 3, `window drag distance matches pointer at ${testScale * 100}% scale (observed ${moveDelta.x}px)`);
  assert.ok(Math.abs(moveDelta.y - 30) <= 3, `window vertical drag distance matches pointer at ${testScale * 100}% scale (observed ${moveDelta.y}px)`);

  await page.evaluate(() => window.hideWindowContextMenu?.());
  const afterDragHeader = await header.boundingBox();
  assert.ok(afterDragHeader, 'window title bar remains visible');
  const contextPoint = { x: afterDragHeader.x + 40, y: afterDragHeader.y + afterDragHeader.height / 2 };
  await page.mouse.click(contextPoint.x, contextPoint.y, { button: 'right' });
  const windowMenu = page.locator('#window-context-menu');
  await windowMenu.waitFor({ state: 'visible' });
  const windowMenuBox = await windowMenu.boundingBox();
  assert.ok(windowMenuBox, 'window context menu is visible');
  assert.ok(Math.abs(windowMenuBox.x - contextPoint.x) <= 8, `window context menu follows the pointer at ${testScale * 100}% scale`);
  assert.ok(Math.abs(windowMenuBox.y - contextPoint.y) <= 8, `window context menu follows the pointer vertically at ${testScale * 100}% scale`);
  await page.evaluate(() => window.hideWindowContextMenu?.());

  const beforeResize = await windowElement.boundingBox();
  assert.ok(beforeResize, 'test window is visible before resize');
  await page.mouse.move(beforeResize.x + beforeResize.width - 2, beforeResize.y + beforeResize.height / 2);
  await page.mouse.down();
  await page.mouse.move(beforeResize.x + beforeResize.width + 58, beforeResize.y + beforeResize.height / 2);
  await page.mouse.up();
  const afterResize = await windowElement.boundingBox();
  assert.ok(afterResize, 'test window remains visible after resize');
  assert.ok(Math.abs((afterResize.width - beforeResize.width) - 60) <= 4, `window resize distance matches pointer at ${testScale * 100}% scale`);

  console.log(`PASS automatic scale remains at 100%; desktop and window menus, drag and resize align at ${testScale * 100}%`);
  await context.close();
} finally {
  await browser?.close();
  server.kill();
}
