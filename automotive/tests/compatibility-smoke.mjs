/** Narrow acceptance beyond browser-smoke: core isolation, workspaces, touch,
 * same-origin media boundaries, small-screen controls, and BFCache lifecycle.
 * All records live in disposable Chromium contexts. One explicitly requested
 * OS-temp screenshot is handed to root for immediate visual review and removal.
 */
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';

const base = new URL(process.env.AUTOMOTIVE_TEST_URL || 'http://127.0.0.1:4180/automotive/');
const parkingGeometryOnly = process.argv.includes('--parking-geometry-only');
const report = { checks: [], artifacts: 'Memory-only records in isolated browser contexts; one requested OS-temp screenshot handed to root for removal; no traces or repository artifacts.', blockedExternal: 0, blockedMutations: 0 };
let browser;
let context;
let page;
async function check(name, fn) {
  try { const details = await fn(); report.checks.push({ name, passed: true, ...(details ? { details } : {}) }); return true; }
  catch (error) { report.checks.push({ name, passed: false, error: String(error.message || error).slice(0, 1800) }); return false; }
}
async function mode(value) {
  await page.evaluate(value => AutomotiveDev.vehicle.setScenario(value), value === 'PARKING' ? 'parked' : 'driving');
  await page.waitForFunction(value => document.getElementById('automotive-root')?.dataset.mode === value, value);
}
async function readyDesktop() {
  await page.waitForFunction(() => {
    const frame = document.getElementById('parking-desktop');
    return window.AutomotiveDev?.desktop?.ready && !frame.hidden && !!frame.contentWindow?.WebWindows?.workspaces?.getSnapshot;
  }, null, { timeout: 22_000 });
}
async function closeDialog() {
  if (await page.locator('#automotive-dialog').isVisible()) await page.keyboard.press('Escape');
}
function offlineRoute(route) {
  const request = route.request(), url = new URL(request.url());
  if (['about:', 'data:', 'blob:'].includes(url.protocol)) return route.continue();
  if (url.origin !== base.origin) { report.blockedExternal += 1; return route.abort('blockedbyclient'); }
  if (!['GET', 'HEAD'].includes(request.method())) { report.blockedMutations += 1; return route.abort('blockedbyclient'); }
  return route.continue();
}
const sizes = [[1920, 720], [1920, 1080], [1280, 720], [1024, 768], [800, 1280]];

try {
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname), 'Compatibility acceptance requires a local development server.');
  browser = await chromium.launch({ headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}) });
  context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, hasTouch: true, reducedMotion: 'reduce', acceptDownloads: false });
  await context.route('**/*', offlineRoute);
  page = await context.newPage();
  page.setDefaultTimeout(10_000);
  if (parkingGeometryOnly) {
    report.artifacts = 'Memory-only window in an isolated browser context; no screenshot or file artifacts.';
    const repaired = await check('Targeted repair verification: wide-screen window restores inside 1024 × 768 parking viewport', async () => {
      await page.setViewportSize({ width: 1920, height: 720 });
      await page.goto(base.href, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!window.AutomotiveDev);
      await mode('PARKING');
      await readyDesktop();
      await page.evaluate(async () => {
        const child = document.getElementById('parking-desktop').contentWindow;
        child.openWindow('automotive-geometry-repair', 'Disposable geometry repair check', 'about:blank', 'assets/icons/logo.png', true, '', '560px', '360px');
        const element = child.document.getElementById('win-automotive-geometry-repair');
        element.style.left = '1302px'; element.style.top = '90px';
        child.WebWindows.workspaces.persistWindow(element);
        await AutomotiveDev.desktop.capture();
      });
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!window.AutomotiveDev);
      await mode('PARKING');
      await readyDesktop();
      await page.waitForFunction(() => !!document.getElementById('parking-desktop').contentDocument?.getElementById('win-automotive-geometry-repair'));
      const bounds = await page.evaluate(() => {
        const child = document.getElementById('parking-desktop').contentWindow;
        const box = child.document.getElementById('win-automotive-geometry-repair').getBoundingClientRect();
        return { box: [box.left, box.top, box.width, box.height], viewport: [child.innerWidth, child.innerHeight],
          inside: box.left >= -1 && box.top >= -1 && box.right <= child.innerWidth + 1 && box.bottom <= child.innerHeight - 68 + 1 };
      });
      assert.equal(bounds.inside, true, JSON.stringify(bounds));
      return bounds;
    });
    if (repaired) await check('Targeted repair verification: restored window remains inside 800 × 1280 portrait viewport', async () => {
      await page.setViewportSize({ width: 800, height: 1280 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const bounds = await page.evaluate(() => {
        const child = document.getElementById('parking-desktop').contentWindow;
        const box = child.document.getElementById('win-automotive-geometry-repair').getBoundingClientRect();
        return { box: [box.left, box.top, box.width, box.height], viewport: [child.innerWidth, child.innerHeight],
          inside: box.left >= -1 && box.top >= -1 && box.right <= child.innerWidth + 1 && box.bottom <= child.innerHeight - 68 + 1 };
      });
      assert.equal(bounds.inside, true, JSON.stringify(bounds));
      return bounds;
    });
  } else {
  for (const [width, height] of [[1920, 1080], [1024, 768]]) {
    await check(`Ordinary desktop entry is isolated at ${width} × ${height}`, async () => {
      await page.setViewportSize({ width, height });
      await page.goto(new URL('/index.html', base).href, { waitUntil: 'domcontentloaded' });
      await page.locator('.desktop').first().waitFor({ state: 'visible' });
      await page.locator('.taskbar').first().waitFor({ state: 'visible' });
      const isolated = await page.evaluate(() => ({
        noAutomotiveRoot: !document.getElementById('automotive-root'),
        noParkingClass: !document.documentElement.classList.contains('ww-automotive-parking'),
        noStyles: ![...document.querySelectorAll('link[rel="stylesheet"]')].some(node => node.href.includes('/automotive/')),
        noDevApi: typeof window.AutomotiveDev === 'undefined',
        noVehicleApi: typeof window.WebWindows?.vehicle === 'undefined',
      }));
      assert.ok(Object.values(isolated).every(Boolean), JSON.stringify(isolated));
      return isolated;
    });
  }
  await page.setViewportSize({ width: 1920, height: 720 });
  await page.evaluate(() => { localStorage.removeItem('webwindows.automotive.preferences.v1'); localStorage.setItem('lang', 'jp'); });
  await page.goto(base.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.AutomotiveDev);

  await check('Existing jp language preference initializes Automotive in Japanese', async () => {
    const value = await page.evaluate(() => ({ language: AutomotiveDev.getState().preferences.language, htmlLanguage: document.documentElement.lang }));
    assert.equal(value.language, 'ja');
    assert.ok(value.htmlLanguage.startsWith('ja'));
    return value;
  });

  await check('Real touchscreen tap dispatches touch input to the media control', async () => {
    const before = await page.evaluate(() => {
      window.__compatTouchType = null;
      document.getElementById('media-play').addEventListener('pointerdown', event => { window.__compatTouchType = event.pointerType; }, { once: true });
      return AutomotiveDev.media.getSnapshot().playing;
    });
    await page.locator('#media-play').tap();
    const after = await page.evaluate(() => ({ type: window.__compatTouchType, playing: AutomotiveDev.media.getSnapshot().playing }));
    assert.equal(after.type, 'touch');
    assert.equal(after.playing, !before);
    return { pointerType: after.type };
  });

  await check('Driving settings disable language, units and driver-side changes', async () => {
    await mode('DRIVING');
    await page.locator('[data-action="dock"][data-target="settings"]').tap();
    const disabled = await page.evaluate(() => ['pref-language', 'pref-units', 'pref-drive-side'].map(id => ({ id, disabled: document.getElementById(id)?.disabled })));
    assert.ok(disabled.every(field => field.disabled === true), JSON.stringify(disabled));
    const units = await page.evaluate(() => {
      const before = AutomotiveDev.getState().preferences.units;
      const select = document.getElementById('pref-units');
      select.value = before === 'metric' ? 'imperial' : 'metric';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      return { before, after: AutomotiveDev.getState().preferences.units };
    });
    assert.equal(units.after, units.before, 'Driving preferences must reject a synthetic change at the action boundary as well.');
    await closeDialog();
    return disabled;
  });

  await check('Imperial next-turn distances below 80 meters show a nonzero feet value', async () => {
    await page.locator('#simulator-button').tap();
    await page.locator('#pref-units').selectOption('imperial');
    await closeDialog();
    const meters = await page.evaluate(() => {
      const navigation = AutomotiveDev.navigation;
      navigation.start('harbor');
      const current = navigation.getSnapshot();
      navigation.advance(Math.max(0, current.nextTurn.distanceMeters - 40) / current.distanceMeters * current.totalDurationSeconds);
      return navigation.getSnapshot().nextTurn.distanceMeters;
    });
    assert.ok(meters > 0 && meters < 80);
    const displayed = (await page.locator('#turn-distance').innerText()).trim();
    assert.match(displayed, /^[1-9]\d*\sft$/);
    await page.locator('#simulator-button').tap();
    await page.locator('#pref-units').selectOption('metric');
    await closeDialog();
    await page.evaluate(() => AutomotiveDev.navigation.start('harbor'));
    return { meters, displayed };
  });

  for (const language of ['en', 'ja']) {
    await check(`${language} essential controls remain reachable in all five display sizes`, async () => {
      await page.locator('#simulator-button').tap();
      await page.locator('#pref-language').selectOption(language);
      await closeDialog();
      const checked = [];
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const bounds = await page.evaluate(() => {
          const selectors = ['#nav-zoom-in', '#nav-zoom-out', '#nav-recenter', '#nav-primary', '#media-prev', '#media-play', '#media-next'];
          const nodes = [...document.querySelectorAll('#automotive-dock [data-action="dock"]'), ...selectors.map(selector => document.querySelector(selector))];
          return nodes.map(node => {
            const rect = node?.getBoundingClientRect();
            const hit = rect && document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
            return { id: node?.id || node?.dataset.target, inViewport: !!rect && rect.width >= 44 && rect.height >= 44 && rect.left >= -1 && rect.top >= -1 && rect.right <= innerWidth + 1 && rect.bottom <= innerHeight + 1,
              reachable: !!hit && (hit === node || node.contains(hit)) };
          });
        });
        assert.equal(bounds.length, 13);
        assert.ok(bounds.every(control => control.inViewport && control.reachable), `${width} × ${height}: ${JSON.stringify(bounds.filter(control => !control.inViewport || !control.reachable))}`);
        checked.push(`${width}×${height}`);
      }
      return { language, displaySizes: checked, controlsPerSize: 13 };
    });
  }

  await page.setViewportSize({ width: 1920, height: 720 });
  const workspaceReady = await check('Public multi-workspace API preserves active workspace and window ownership across modes', async () => {
    await mode('PARKING');
    await readyDesktop();
    const expected = await page.evaluate(async () => {
      const child = document.getElementById('parking-desktop').contentWindow;
      const manager = child.WebWindows.workspaces;
      const first = manager.getSnapshot().activeWorkspaceId;
      child.openWindow('automotive-compat-a', 'Disposable workspace A', 'about:blank', 'assets/icons/logo.png', true, '', '560px', '360px');
      const second = manager.createWorkspace('Automotive compatibility disposable');
      manager.switchWorkspace(second.id);
      child.openWindow('automotive-compat-b', 'Disposable workspace B', 'about:blank', 'assets/icons/logo.png', true, '', '560px', '360px');
      const element = child.document.getElementById('win-automotive-compat-b');
      element.style.left = `${Math.max(0, child.innerWidth - 580)}px`;
      element.style.top = '90px';
      manager.persistWindow(element);
      await AutomotiveDev.desktop.capture();
      window.__compatWorkspaces = { first, second: second.id, count: manager.getSnapshot().workspaces.length };
      return window.__compatWorkspaces;
    });
    await mode('DRIVING');
    await mode('PARKING');
    await readyDesktop();
    const after = await page.evaluate(() => {
      const state = document.getElementById('parking-desktop').contentWindow.WebWindows.workspaces.getSnapshot();
      return { active: state.activeWorkspaceId, count: state.workspaces.length, firstOwner: state.windows['automotive-compat-a']?.workspaceId, secondOwner: state.windows['automotive-compat-b']?.workspaceId };
    });
    assert.deepEqual(after, { active: expected.second, count: expected.count, firstOwner: expected.first, secondOwner: expected.second });
    return { workspaceCount: after.count, ownershipRetained: true, activeWorkspaceRetained: true };
  });

  if (workspaceReady) {
    await check('Unavailable registered application rejects without damaging the workspace', async () => {
      const result = await page.evaluate(async () => {
        const child = document.getElementById('parking-desktop').contentWindow;
        let rejected = false;
        try { await child.WebWindows.apps.launch('automotive-disposable-missing-app'); } catch { rejected = true; }
        return { rejected, stillReady: typeof child.openWindow === 'function', windows: child.WebWindows.workspaces.getSnapshot().windows };
      });
      assert.equal(result.rejected, true);
      assert.equal(result.stillReady, true);
      assert.ok(result.windows['automotive-compat-a'] && result.windows['automotive-compat-b']);
      return { unknownAppRejected: true, existingWindowsRetained: true };
    });

    await check('Same-origin audio/video pause, keyboard closes, and parking never auto-resumes playback', async () => {
      await page.evaluate(async () => {
        const child = document.getElementById('parking-desktop').contentWindow;
        const state = window.__compatMedia = { paused: 0, played: 0, keyboard: [], elements: [] };
        const originalKeyboard = child.WebWindows.keyboard;
        child.WebWindows.keyboard = { ...originalKeyboard, setVisible(value) { state.keyboard.push(value); } };
        const nested = child.document.querySelector('#win-automotive-compat-b iframe').contentDocument;
        for (const document of [child.document, nested]) {
          for (const type of ['audio', 'video']) {
            const element = document.createElement(type);
            element.dataset.automotiveCompatibility = type;
            element.__compatPlaying = false;
            const nativePause = element.pause.bind(element);
            element.pause = () => { state.paused += 1; element.__compatPlaying = false; nativePause(); };
            element.play = () => { state.played += 1; element.__compatPlaying = true; element.dispatchEvent(new Event('play')); return Promise.resolve(); };
            document.body.appendChild(element);
            state.elements.push(element);
            await element.play();
          }
        }
      });
      await mode('DRIVING');
      let boundary = await page.evaluate(() => ({ paused: __compatMedia.paused, playing: __compatMedia.elements.filter(element => element.__compatPlaying).length, keyboard: __compatMedia.keyboard }));
      assert.ok(boundary.paused >= 4);
      assert.equal(boundary.playing, 0);
      assert.ok(boundary.keyboard.includes(false));
      await page.evaluate(async () => { for (const element of __compatMedia.elements) await element.play(); });
      assert.equal(await page.evaluate(() => __compatMedia.elements.filter(element => element.__compatPlaying).length), 0, 'Late same-origin play events must be paused while driving.');
      const played = await page.evaluate(() => __compatMedia.played);
      await mode('PARKING');
      await readyDesktop();
      boundary = await page.evaluate(() => ({ played: __compatMedia.played, playing: __compatMedia.elements.filter(element => element.__compatPlaying).length, keyboard: __compatMedia.keyboard }));
      assert.equal(boundary.played, played, 'Parking must not call play() automatically.');
      assert.equal(boundary.playing, 0);
      assert.ok(!boundary.keyboard.includes(true), 'The keyboard must not be reopened automatically.');
      return { mediaElements: 4, nestedSameOriginFrames: true, latePlayBlocked: true, noAutomaticPlayback: true };
    });

    for (const [width, height] of [[1024, 768], [800, 1280]]) {
      await check(`Restored workspace windows stay within parking viewport at ${width} × ${height}`, async () => {
        await page.evaluate(() => AutomotiveDev.desktop.capture());
        await page.setViewportSize({ width, height });
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => !!window.AutomotiveDev);
        await mode('PARKING');
        await readyDesktop();
        await page.waitForFunction(() => ['a', 'b'].every(suffix => document.getElementById('parking-desktop').contentDocument?.getElementById(`win-automotive-compat-${suffix}`)));
        const bounds = await page.evaluate(() => {
          const child = document.getElementById('parking-desktop').contentWindow;
          const manager = child.WebWindows.workspaces;
          const active = manager.getSnapshot().activeWorkspaceId;
          const results = ['a', 'b'].map(suffix => {
            const element = child.document.getElementById(`win-automotive-compat-${suffix}`);
            manager.switchWorkspace(element.dataset.workspaceId);
            const box = element.getBoundingClientRect();
            return { id: element.id, visible: box.width > 0 && box.height > 0,
              inside: box.left >= -1 && box.top >= -1 && box.right <= child.innerWidth + 1 && box.bottom <= child.innerHeight - 68 + 1,
              box: [box.left, box.top, box.width, box.height], viewport: [child.innerWidth, child.innerHeight] };
          });
          manager.switchWorkspace(active);
          return results;
        });
        assert.ok(bounds.every(window => window.visible && window.inside), JSON.stringify(bounds));
        return { restoredWindowCount: bounds.length, allInside: true };
      });
    }
  }

  await check('BFCache pagehide/pageshow restores one ticker with fake time and no duplicated progress', async () => {
    // Clock emulation belongs to a separate context so pausing it cannot affect
    // the main acceptance page or the final visual-review screenshot.
    const lifecycleContext = await browser.newContext({ hasTouch: true, viewport: { width: 1920, height: 720 }, acceptDownloads: false });
    await lifecycleContext.route('**/*', offlineRoute);
    const lifecycle = await lifecycleContext.newPage();
    try {
      await lifecycle.clock.install({ time: new Date('2026-10-13T03:00:00Z') });
      await lifecycle.goto(base.href, { waitUntil: 'domcontentloaded' });
      await lifecycle.waitForFunction(() => !!window.AutomotiveDev);
      await lifecycle.clock.pauseAt(await lifecycle.evaluate(() => Date.now() + 1000));
      // Cross a minute boundary while hidden so the minute-only clock has a
      // visible, deterministic change to render immediately after pageshow.
      await lifecycle.clock.setSystemTime(new Date('2026-10-13T03:00:56Z'));
      await lifecycle.evaluate(() => {
        AutomotiveDev.vehicle.setScenario('driving'); AutomotiveDev.navigation.start();
        if (!AutomotiveDev.media.getSnapshot().playing) AutomotiveDev.media.toggle();
        window.__compatHeartbeatCalls = 0;
        const original = AutomotiveDev.vehicle.heartbeat.bind(AutomotiveDev.vehicle);
        AutomotiveDev.vehicle.heartbeat = () => { window.__compatHeartbeatCalls += 1; return original(); };
      });
      const snapshot = () => lifecycle.evaluate(() => ({ calls: __compatHeartbeatCalls, media: AutomotiveDev.media.getSnapshot().currentTimeSeconds,
        timestamp: AutomotiveDev.provider.getSnapshot().status.timestamp, clock: document.getElementById('system-clock').textContent }));
      await lifecycle.clock.runFor(3000);
      const active = await snapshot();
      assert.equal(active.calls, 3);
      await lifecycle.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
      await lifecycle.clock.runFor(3000);
      const hidden = await snapshot();
      assert.equal(hidden.calls, active.calls);
      assert.equal(hidden.media, active.media);
      await lifecycle.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
      const resumed = await snapshot();
      await lifecycle.clock.runFor(3000);
      const after = await snapshot();
      assert.equal(after.calls - resumed.calls, 3);
      assert.equal(after.media - resumed.media, 3);
      assert.ok(after.timestamp > hidden.timestamp);
      assert.notEqual(after.clock, hidden.clock);
      await lifecycle.evaluate(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
      const repeated = await snapshot();
      await lifecycle.clock.runFor(3000);
      const final = await snapshot();
      assert.equal(final.calls - repeated.calls, 3, 'Repeated pageshow must not add duplicate ticker intervals.');
      assert.equal(final.media - repeated.media, 3);
      return { activeTicks: 3, hiddenTicks: 0, resumedTicks: 3, repeatedPageshowTicks: 3, realWaitSeconds: 0 };
    } finally { await lifecycleContext.close(); }
  });

  await check('One requested driving screenshot for map camera visual review', async () => {
    await closeDialog();
    await page.setViewportSize({ width: 1920, height: 720 });
    await mode('DRIVING');
    await page.locator('#simulator-button').tap();
    await page.locator('#pref-language').selectOption('zh');
    await page.locator('#pref-units').selectOption('metric');
    await page.locator('#pref-drive-side').selectOption('left');
    await page.locator('#pref-theme').selectOption('dark');
    await closeDialog();
    await page.evaluate(() => { AutomotiveDev.navigation.setScenario('normal'); AutomotiveDev.navigation.start('harbor'); });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const screenshot = path.join(tmpdir(), `webwindows-automotive-compat-${randomUUID()}.png`);
    report.reviewScreenshot = { path: screenshot, cleanup: 'Root will view once and remove this explicitly requested temporary artifact.' };
    await page.screenshot({ path: screenshot, fullPage: false });
    return { width: 1920, height: 720, path: screenshot };
  });
  }
} catch (error) {
  report.checks.push({ name: 'Compatibility setup', passed: false, error: String(error.message || error).slice(0, 1800) });
} finally {
  try { await context?.close(); } catch (error) { report.cleanupError = String(error.message); }
  try { await browser?.close(); } catch (error) { report.cleanupError = String(error.message); }
}
report.passed = report.checks.every(check => check.passed) && !report.cleanupError;
report.summary = { passed: report.checks.filter(check => check.passed).length, failed: report.checks.filter(check => !check.passed).length };
console.log(JSON.stringify(report, null, 2));
if (!report.passed) process.exitCode = 1;
