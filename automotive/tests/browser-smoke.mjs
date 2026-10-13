/**
 * Standalone Automotive integration acceptance, not a production-site test.
 * Run: node automotive/tests/browser-smoke.mjs
 * Optional: AUTOMOTIVE_TEST_URL=http://127.0.0.1:4180/automotive/
 * Optional: --screenshot-out <new PNG path inside the OS temporary directory>
 *
 * Artifact ownership: a new browser context owns all cookies, localStorage,
 * IndexedDB, windows and test identities; closing it removes them. Internal
 * screenshots use one mkdtemp directory removed in finally. An explicitly
 * requested screenshot is handed to the caller for visual review and cleanup.
 * No logs, caches, traces, downloaded payloads, or screenshots enter the repo.
 */
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { constants } from 'node:fs';
import { mkdtemp, rm, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const target = new URL(process.env.AUTOMOTIVE_TEST_URL || 'http://127.0.0.1:4180/automotive/');
const localNames = new Set(['127.0.0.1', 'localhost', '[::1]']);
const screenshotIndex = process.argv.indexOf('--screenshot-out');
const screenshotOutput = screenshotIndex < 0 ? null : process.argv[screenshotIndex + 1];
const report = {
  target: `${target.origin}${target.pathname}`,
  artifactPolicy: 'Disposable browser context; no repository artifacts; temporary files cleaned in finally.',
  checks: [],
  automotiveErrors: [],
  externalRequestsBlocked: 0,
  mutationRequestsBlocked: 0,
  screenshots: [],
};
let browser;
let context;
let page;
let temporaryDirectory;

async function check(name, action) {
  try {
    const details = await action();
    report.checks.push({ name, passed: true, ...(details === undefined ? {} : { details }) });
    return { passed: true, details };
  } catch (error) {
    report.checks.push({ name, passed: false, error: String(error.message || error).slice(0, 2500) });
    return { passed: false };
  }
}

async function waitMode(mode, view = mode === 'PARKING' ? 'parking' : 'driving') {
  await page.waitForFunction(({ mode, view }) => {
    const root = document.getElementById('automotive-root');
    return root?.dataset.mode === mode && root?.dataset.view === view;
  }, { mode, view }, { timeout: 10_000 });
}

async function closeDialog() {
  if (await page.locator('#automotive-dialog').isVisible()) {
    await page.keyboard.press('Escape');
    await page.locator('#automotive-dialog').waitFor({ state: 'hidden', timeout: 5000 });
  }
}

async function openSimulator() {
  await closeDialog();
  await page.locator('#simulator-button').click();
  await page.locator('#automotive-dialog #sim-gear').waitFor({ state: 'visible' });
}

async function verifyDrivingBoundary(expectedMode = 'DRIVING') {
  await waitMode(expectedMode);
  const boundary = await page.locator('#parking-desktop').evaluate(frame => ({
    hidden: frame.hidden,
    inert: frame.inert,
    ariaHidden: frame.getAttribute('aria-hidden'),
  }));
  assert.equal(boundary.hidden, true, 'The parking iframe must be hidden.');
  assert.equal(boundary.inert, true, 'The parking iframe must be inert.');
  assert.equal(boundary.ariaHidden, 'true', 'The parking iframe must be removed from accessibility interaction.');
}

async function verifyLayout(width, height) {
  await page.setViewportSize({ width, height });
  const layout = await page.evaluate(() => {
    const selectors = ['#navigation-map', '#vehicle-card', '#automotive-dock'];
    const bounds = selectors.map(selector => {
      const node = document.querySelector(selector);
      const box = node?.getBoundingClientRect();
      const style = node && getComputedStyle(node);
      return { selector, present: !!node, visible: !!box && box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none',
        ...(box ? { left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height } : {}) };
    });
    const touchTargets = [...document.querySelectorAll('#automotive-dock [data-action="dock"]')]
      .map(node => ({ target: node.dataset.target, width: node.getBoundingClientRect().width, height: node.getBoundingClientRect().height }));
    return { width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth, bounds, touchTargets };
  });
  assert.ok(layout.scrollWidth <= width + 1, `Horizontal overflow: ${layout.scrollWidth} > ${width}`);
  for (const box of layout.bounds) {
    assert.ok(box.present && box.visible, `${box.selector} must be visible at ${width} × ${height}.`);
    assert.ok(box.left >= -1 && box.right <= width + 1, `${box.selector} extends beyond the horizontal viewport.`);
    assert.ok(box.top >= -1 && box.bottom <= height + 1, `${box.selector} extends beyond the vertical viewport.`);
  }
  assert.equal(layout.touchTargets.length, 6, 'All six dock actions must be present.');
  for (const button of layout.touchTargets) {
    assert.ok(button.width >= 44 && button.height >= 44, `${button.target} touch target must be at least 44 × 44.`);
  }
  return layout;
}

async function desktopReady() {
  await page.waitForFunction(() => {
    const frame = document.getElementById('parking-desktop');
    try {
      return frame && !frame.hidden && frame.contentDocument?.readyState === 'complete'
        && typeof frame.contentWindow?.openWindow === 'function'
        && typeof frame.contentWindow?.WebWindows?.workspaces?.getSnapshot === 'function'
        && window.AutomotiveDev?.desktop?.ready;
    } catch { return false; }
  }, null, { timeout: 22_000 });
}

function screenshotPath() {
  if (!screenshotOutput) return null;
  const resolved = path.resolve(screenshotOutput);
  const relative = path.relative(path.resolve(tmpdir()), resolved);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative) || path.extname(resolved).toLowerCase() !== '.png') {
    throw new Error('--screenshot-out must name a new PNG inside the OS temporary directory.');
  }
  return resolved;
}

try {
  assert.ok(localNames.has(target.hostname), 'Browser acceptance may only target a local development host.');
  assert.ok(['http:', 'https:'].includes(target.protocol), 'Use the local HTTP server, not file://.');
  if (screenshotIndex >= 0) assert.ok(screenshotOutput, '--screenshot-out requires a path.');
  const requestedScreenshot = screenshotPath();
  browser = await chromium.launch({ headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}) });
  context = await browser.newContext({ viewport: { width: 1920, height: 720 }, hasTouch: true,
    locale: 'zh-CN', timezoneId: 'Asia/Tokyo', colorScheme: 'dark', reducedMotion: 'reduce', acceptDownloads: false });
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (['data:', 'blob:', 'about:'].includes(url.protocol)) return route.continue();
    if (url.origin !== target.origin) { report.externalRequestsBlocked += 1; return route.abort('blockedbyclient'); }
    if (!['GET', 'HEAD'].includes(request.method())) { report.mutationRequestsBlocked += 1; return route.abort('blockedbyclient'); }
    return route.continue();
  });
  page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.on('pageerror', error => {
    if ((error.stack || '').includes('/automotive/')) report.automotiveErrors.push(String(error.message));
  });
  page.on('console', message => {
    if (message.type() === 'error' && message.location().url.includes('/automotive/')) report.automotiveErrors.push(message.text());
  });
  await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 20_000 });
  await page.waitForFunction(() => !!window.AutomotiveDev && !!document.getElementById('automotive-root'));

  await check('Initial driving shell, offline map and closed parking interaction boundary', async () => {
    await verifyDrivingBoundary();
    assert.equal(await page.locator('#navigation-map').evaluate(node => node.tagName.toLowerCase() === 'svg' || !!node.querySelector('svg')), true);
    const navigation = await page.evaluate(() => AutomotiveDev.navigation.getSnapshot());
    assert.equal(navigation.simulated, true);
    assert.equal(navigation.source, 'mock');
    assert.equal(navigation.status, 'NAVIGATING');
    return { mode: 'DRIVING', map: 'Offline SVG', source: 'mock' };
  });

  for (const [width, height] of [[1920, 720], [1920, 1080], [1280, 720], [1024, 768], [800, 1280]]) {
    await check(`Visible layout and touch controls at ${width} × ${height}`, () => verifyLayout(width, height));
  }
  await page.setViewportSize({ width: 1920, height: 720 });

  await check('Map zoom and recenter update the rendered viewport', async () => {
    const signature = () => page.locator('#navigation-map').evaluate(node => JSON.stringify(node.dataset.zoom !== undefined
      ? { zoom: node.dataset.zoom }
      : { viewBox: (node.tagName.toLowerCase() === 'svg' ? node : node.querySelector('svg'))?.getAttribute('viewBox'),
        transform: node.getAttribute('transform') || node.style.transform || node.querySelector('[transform]')?.getAttribute('transform') }));
    await page.locator('#nav-recenter').click();
    const baseline = await signature();
    await page.locator('#nav-zoom-in').click();
    assert.notEqual(await signature(), baseline, 'Zoom in must change SVG viewBox, transform, or data-zoom.');
    await page.locator('#nav-zoom-out').click();
    await page.locator('#nav-recenter').click();
    assert.equal(await signature(), baseline, 'Recenter must restore the baseline map viewport.');
  });

  await check('Navigation pause/resume and media controls alter shared sessions', async () => {
    await page.locator('#nav-primary').click();
    assert.equal(await page.evaluate(() => AutomotiveDev.navigation.getSnapshot().status), 'PAUSED');
    await page.locator('#nav-primary').click();
    assert.equal(await page.evaluate(() => AutomotiveDev.navigation.getSnapshot().status), 'NAVIGATING');
    const playing = await page.evaluate(() => AutomotiveDev.media.getSnapshot().playing);
    await page.locator('#media-play').click();
    assert.equal(await page.evaluate(() => AutomotiveDev.media.getSnapshot().playing), !playing);
  });

  for (const dockTarget of ['navigation', 'music', 'phone', 'voice', 'climate', 'settings']) {
    await check(`Dock ${dockTarget} provides a responsive action`, async () => {
      await closeDialog();
      await page.locator(`[data-action="dock"][data-target="${dockTarget}"]`).click();
      const dialog = page.locator('#automotive-dialog');
      if (dockTarget === 'navigation' && !await dialog.isVisible()) {
        assert.ok(await page.locator('#navigation-map').isVisible());
      } else {
        await dialog.waitFor({ state: 'visible' });
        assert.ok((await dialog.innerText()).trim().length > 15, 'A dock action must display usable content.');
      }
      await closeDialog();
    });
  }

  for (const language of ['en', 'ja', 'zh']) {
    await check(`Locale ${language} preserves the layout`, async () => {
      await openSimulator();
      await page.locator('#pref-language').selectOption(language);
      await page.waitForFunction(language => AutomotiveDev.getState().preferences.language === language, language);
      assert.ok((await page.locator('html').getAttribute('lang'))?.startsWith(language));
      await closeDialog();
      return verifyLayout(1920, 720);
    });
  }

  await check('Unit and driver-side preferences can be changed independently', async () => {
    await openSimulator();
    await page.locator('#pref-units').selectOption('imperial');
    await page.locator('#pref-drive-side').selectOption('right');
    let preferences = await page.evaluate(() => AutomotiveDev.getState().preferences);
    assert.equal(preferences.units, 'imperial');
    assert.equal(preferences.driveSide, 'right');
    await closeDialog();
    await verifyLayout(1920, 720);
    await openSimulator();
    await page.locator('#pref-units').selectOption('metric');
    await page.locator('#pref-drive-side').selectOption('left');
    preferences = await page.evaluate(() => AutomotiveDev.getState().preferences);
    assert.equal(preferences.units, 'metric');
    assert.equal(preferences.driveSide, 'left');
    await closeDialog();
  });

  await check('Simulator gear, speed and brake inputs enforce parking conditions', async () => {
    await openSimulator();
    await page.locator('[data-scenario="driving"]').click();
    const speedInput = page.locator('#sim-speed');
    if (await speedInput.getAttribute('type') === 'range') {
      await speedInput.evaluate(input => { input.value = '0'; input.dispatchEvent(new Event('input', { bubbles: true })); });
    } else await speedInput.fill('0');
    await speedInput.dispatchEvent('change');
    await page.locator('#sim-gear').selectOption('D');
    await verifyDrivingBoundary();
    assert.equal(await page.evaluate(() => AutomotiveDev.vehicle.getStatus().speedKmh), 0);
    for (const gear of ['R', 'N']) {
      await page.locator('#sim-gear').selectOption(gear);
      await verifyDrivingBoundary();
    }
    await page.locator('#sim-gear').selectOption('P');
    await page.locator('#sim-brake').uncheck();
    await verifyDrivingBoundary();
    await page.locator('#sim-brake').check();
    await waitMode('PARKING');
    await closeDialog();
  });

  for (const scenario of ['disconnected', 'stale', 'invalid']) {
    await check(`Vehicle ${scenario} immediately restricts parking`, async () => {
      await openSimulator();
      await page.locator('[data-scenario="parked"]').click();
      await waitMode('PARKING');
      await page.locator(`[data-scenario="${scenario}"]`).click();
      await verifyDrivingBoundary('RESTRICTED');
      if (scenario === 'stale') {
        const status = await page.evaluate(() => {
          AutomotiveDev.vehicle.heartbeat();
          return AutomotiveDev.provider.refresh();
        });
        assert.equal(status.reason, 'STALE', 'Heartbeat must not silently recover the stale-data scenario.');
      }
      await closeDialog();
    });
  }

  await check('Navigation loss and route loss have distinct states and recover', async () => {
    await page.evaluate(() => AutomotiveDev.vehicle.setScenario('driving'));
    for (const [scenario, status] of [['location-unavailable', 'LOCATION_UNAVAILABLE'], ['route-unavailable', 'ROUTE_UNAVAILABLE']]) {
      await page.evaluate(scenario => AutomotiveDev.navigation.setScenario(scenario), scenario);
      assert.equal(await page.evaluate(() => AutomotiveDev.navigation.getSnapshot().status), status);
      assert.ok(await page.locator('#navigation-map').isVisible());
    }
    await page.evaluate(() => AutomotiveDev.navigation.setScenario('normal'));
    assert.equal(await page.evaluate(() => AutomotiveDev.navigation.getSnapshot().status), 'NAVIGATING');
  });

  const parking = await check('Safe parking loads the existing WebWindows workspace', async () => {
    await page.evaluate(() => AutomotiveDev.vehicle.setScenario('parked'));
    await waitMode('PARKING');
    await desktopReady();
    return page.evaluate(() => ({
      src: document.getElementById('parking-desktop').getAttribute('src'),
      ready: AutomotiveDev.desktop.getSessionSummary().ready,
      workspaceCount: document.getElementById('parking-desktop').contentWindow.WebWindows.workspaces.getSnapshot().workspaces.length,
    }));
  });

  if (parking.passed) {
    const created = await check('Two disposable desktop windows keep exact DOM and sessions through rapid mode changes', async () => {
      const sessionBefore = await page.evaluate(() => {
        const frame = document.getElementById('parking-desktop');
        const child = frame.contentWindow;
        child.openWindow('automotive-test-a', 'Automotive disposable test A', 'about:blank', 'assets/icons/logo.png', true, '', '560px', '360px');
        child.openWindow('automotive-test-b', 'Automotive disposable test B', 'about:blank', 'assets/icons/logo.png', true, '', '560px', '360px');
        return { navigation: AutomotiveDev.navigation.getSnapshot(), media: AutomotiveDev.media.getSnapshot() };
      });
      await page.waitForFunction(() => ['a', 'b'].every(suffix => document.getElementById('parking-desktop').contentDocument?.getElementById(`win-automotive-test-${suffix}`)));
      await page.evaluate(async () => {
        const frame = document.getElementById('parking-desktop');
        window.__automotiveSmokeReferences = { frame, child: frame.contentWindow,
          nodes: ['a', 'b'].map(suffix => frame.contentDocument.getElementById(`win-automotive-test-${suffix}`)) };
        window.__automotiveSmokeReferences.nodes.forEach((node, index) => { node.dataset.automotiveTestMarker = `retained-${index}`; });
        await AutomotiveDev.desktop.capture();
      });
      const immediateBoundary = await page.evaluate(() => {
        const frame = document.getElementById('parking-desktop');
        AutomotiveDev.vehicle.setScenario('driving');
        return { mode: document.getElementById('automotive-root').dataset.mode, hidden: frame.hidden, inert: frame.inert };
      });
      assert.deepEqual(immediateBoundary, { mode: 'DRIVING', hidden: true, inert: true }, 'Restriction must apply synchronously before desktop capture or animations.');
      await page.evaluate(() => {
        for (let index = 0; index < 12; index += 1) {
          AutomotiveDev.vehicle.setScenario('parked');
          AutomotiveDev.vehicle.setScenario('driving');
        }
        AutomotiveDev.vehicle.setScenario('parked');
      });
      await waitMode('PARKING');
      await desktopReady();
      const retained = await page.evaluate(() => {
        const references = window.__automotiveSmokeReferences;
        const frame = document.getElementById('parking-desktop');
        return { sameFrame: references.frame === frame, sameChild: references.child === frame.contentWindow,
          sameNodes: references.nodes.every(node => frame.contentDocument.getElementById(node.id) === node),
          markerCount: frame.contentDocument.querySelectorAll('[data-automotive-test-marker]').length,
          duplicateCounts: ['a', 'b'].map(suffix => frame.contentDocument.querySelectorAll(`#win-automotive-test-${suffix}`).length),
          navigation: AutomotiveDev.navigation.getSnapshot(), media: AutomotiveDev.media.getSnapshot(),
          checkpoint: AutomotiveDev.desktop.session.getSnapshot() };
      });
      assert.ok(retained.sameFrame && retained.sameChild && retained.sameNodes, 'Shell switching must retain the live iframe and window DOM.');
      assert.equal(retained.markerCount, 2);
      assert.deepEqual(retained.duplicateCounts, [1, 1]);
      assert.equal(retained.navigation.status, sessionBefore.navigation.status);
      assert.equal(retained.navigation.destination.id, sessionBefore.navigation.destination.id);
      assert.ok(retained.navigation.progress >= sessionBefore.navigation.progress, 'Navigation progress must not reset.');
      assert.equal(retained.media.track.id, sessionBefore.media.track.id);
      assert.equal(retained.media.playing, sessionBefore.media.playing);
      assert.ok(retained.media.currentTimeSeconds >= sessionBefore.media.currentTimeSeconds, 'Media progress must not reset.');
      assert.ok(['automotive-test-a', 'automotive-test-b'].every(id => retained.checkpoint.windows.some(window => window.id === id)));
      return { rapidSwitches: 25, sameLiveIframe: true, duplicateCounts: retained.duplicateCounts, checkpointWindowCount: retained.checkpoint.windows.length };
    });

    if (created.passed) {
      await check('Refresh restores both window IDs once through the existing workspace manager', async () => {
        await page.evaluate(() => AutomotiveDev.desktop.capture());
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => !!window.AutomotiveDev);
        await verifyDrivingBoundary();
        await page.evaluate(() => AutomotiveDev.vehicle.setScenario('parked'));
        await waitMode('PARKING');
        await desktopReady();
        await page.waitForFunction(() => ['a', 'b'].every(suffix => document.getElementById('parking-desktop').contentDocument?.getElementById(`win-automotive-test-${suffix}`)), null, { timeout: 15_000 });
        const restored = await page.evaluate(() => {
          const child = document.getElementById('parking-desktop').contentWindow;
          return ['a', 'b'].map(suffix => {
            const id = `win-automotive-test-${suffix}`;
            const node = child.document.getElementById(id);
            const box = node?.getBoundingClientRect();
            return { id, count: child.document.querySelectorAll(`#${id}`).length,
              accessible: !!box && box.width > 0 && box.height > 0 && box.left >= -1 && box.top >= -1 && box.right <= child.innerWidth + 1 && box.bottom <= child.innerHeight + 1 };
          });
        });
        assert.ok(restored.every(window => window.count === 1), `Window restore counts: ${JSON.stringify(restored)}`);
        assert.ok(restored.every(window => window.accessible), `Restored geometry outside screen: ${JSON.stringify(restored)}`);
        return restored;
      });
    }
  }

  if (requestedScreenshot) {
    await check('Requested visual-review screenshot', async () => {
      await closeDialog();
      await page.evaluate(() => { AutomotiveDev.vehicle.setScenario('driving'); AutomotiveDev.navigation.setScenario('normal'); });
      await waitMode('DRIVING');
      await page.setViewportSize({ width: 1920, height: 720 });
      temporaryDirectory = await mkdtemp(path.join(tmpdir(), 'webwindows-automotive-smoke-'));
      const internalScreenshot = path.join(temporaryDirectory, 'driving.png');
      await page.screenshot({ path: internalScreenshot, fullPage: false });
      await copyFile(internalScreenshot, requestedScreenshot, constants.COPYFILE_EXCL);
      report.screenshots.push({ path: requestedScreenshot, cleanup: 'Caller must remove after visual review.' });
    });
  }

  await check('Automotive modules report no uncaught JavaScript errors', () => {
    assert.deepEqual([...new Set(report.automotiveErrors)], []);
  });
} catch (error) {
  report.checks.push({ name: 'Browser acceptance setup', passed: false, error: String(error.message || error).slice(0, 2500) });
} finally {
  try { await context?.close(); } catch (error) { report.cleanupError = String(error.message); }
  try { await browser?.close(); } catch (error) { report.cleanupError = String(error.message); }
  // temporaryDirectory is exclusively the exact mkdtemp-created directory above.
  if (temporaryDirectory) await rm(temporaryDirectory, { recursive: true, force: true });
}

report.passed = report.checks.every(result => result.passed) && !report.cleanupError;
report.summary = { passed: report.checks.filter(result => result.passed).length, failed: report.checks.filter(result => !result.passed).length };
console.log(JSON.stringify(report, null, 2));
if (!report.passed) process.exitCode = 1;
