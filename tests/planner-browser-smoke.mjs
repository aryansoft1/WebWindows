import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp, mkdir, rm } from 'node:fs/promises';
import { resolve, join, extname, sep } from 'node:path';
import { chromium } from '@playwright/test';

// This fixture runs the actual planner modules, without the production shell,
// APIs or user records. Its clock and two Workspace records are disposable.
const root = resolve(import.meta.dirname, '..');
const frozenTime = Date.parse('2026-11-09T00:45:00.000Z');
const scripts = ['planner-i18n', 'planner-store', 'planner-date-picker', 'planner'];
const fixture = `<!doctype html><html lang="zh" class="ww-boot-pending"><head><meta charset="utf-8">
<link rel="stylesheet" href="/assets/css/planner.css">
<style>body{margin:0;min-height:900px;background:#147fc2}.desktop{min-height:900px}.ww-workspace-widget-hidden{display:none!important}.ww-workspace-widget-positioned{left:var(--ww-workspace-widget-x)!important;top:var(--ww-workspace-widget-y)!important;right:auto!important;bottom:auto!important}#planner-settings-fixture{position:fixed;left:16px;top:80px;width:440px;height:680px;border:0;background:white;z-index:20}</style>
<script>
window.WebWindows = { dialog: {
  confirm: async function(message, options){window.__confirmations.push({message,options});return true;},
  alert: async function(message, options){window.__alerts.push({message,options});}
}};
window.__confirmations=[];window.__alerts=[];
window.WebWindowsI18n={getLanguage:function(){return localStorage.getItem('lang')||'zh';},getLocale:function(){return {zh:'zh-CN',tw:'zh-TW',en:'en-US',jp:'ja-JP'}[this.getLanguage()];},setLanguage:function(lang){localStorage.setItem('lang',lang);window.dispatchEvent(new CustomEvent('webwindows:language-changed',{detail:{lang:lang}}));}};
window.WebWindowsLocale={getRegion:function(){return {code:'JP',locale:'ja-JP',timeZone:'Asia/Tokyo'};}};
var fixtureKey='webwindows.planner.browser-fixture.workspaces';
var scene=JSON.parse(localStorage.getItem(fixtureKey)||'null')||{active:'daily',workspaces:[{id:'daily',name:'Daily',widgets:[]},{id:'dev',name:'Dev',widgets:[]}]};
function clone(value){return JSON.parse(JSON.stringify(value));}
function active(){return scene.workspaces.find(function(w){return w.id===scene.active;});}
function persist(){localStorage.setItem(fixtureKey,JSON.stringify(scene));}
function record(workspace,id){return workspace.widgets.find(function(w){return w.id===id;});}
function apply(){var element=document.getElementById('plannerWidget'),saved=record(active(),'plannerWidget');if(!element)return;var visible=!saved||saved.visible!==false;element.classList.toggle('ww-workspace-widget-hidden',!visible);element.inert=!visible;element.setAttribute('aria-hidden',String(!visible));element.classList.toggle('ww-workspace-widget-positioned',Boolean(saved&&saved.geometry));if(saved&&saved.geometry){element.style.setProperty('--ww-workspace-widget-x',saved.geometry.x*100+'%');element.style.setProperty('--ww-workspace-widget-y',saved.geometry.y*100+'%');}else{element.style.removeProperty('--ww-workspace-widget-x');element.style.removeProperty('--ww-workspace-widget-y');element.style.left='';element.style.top='';}element.dispatchEvent(new CustomEvent('webwindows:desktop-widget-visibility',{detail:{id:'plannerWidget',visible:visible,workspaceId:scene.active,geometry:saved&&saved.geometry||null}}));}
function capture(id){var workspace=scene.workspaces.find(function(w){return w.id===(id||scene.active);}),element=document.getElementById('plannerWidget');if(!workspace||!element)return;var item=record(workspace,'plannerWidget');if(!item){item={id:'plannerWidget',visible:true};workspace.widgets.push(item);}var rect=element.getBoundingClientRect();item.visible=!element.classList.contains('ww-workspace-widget-hidden')&&!element.hidden&&getComputedStyle(element).display!=='none';if(rect.width&&rect.height)item.geometry={x:rect.left/innerWidth,y:rect.top/innerHeight};persist();}
window.WebWindows.workspaces={getActiveWorkspace:function(){return clone(active());},getWorkspaces:function(){return clone(scene.workspaces);},captureWorkspaceScene:capture,setDesktopWidgetVisibility:function(id,visible,workspaceId){var workspace=scene.workspaces.find(function(w){return w.id===(workspaceId||scene.active);}),item=record(workspace,id);if(!item){item={id:id};workspace.widgets.push(item);}item.visible=Boolean(visible);persist();if(workspace.id===scene.active)apply();window.dispatchEvent(new CustomEvent('webwindows:workspace-changed',{detail:{workspaceId:workspace.id,widgetId:id,visible:Boolean(visible)}}));return true;}};
window.__switchWorkspace=function(id){capture();scene.active=id;persist();apply();window.dispatchEvent(new CustomEvent('webwindows:workspace-switched',{detail:{workspaceId:id}}));window.dispatchEvent(new CustomEvent('webwindows:workspace-changed',{detail:{workspaceId:id}}));};
window.__scene=function(){return clone(scene);};
window.__ready=function(){document.documentElement.classList.remove('ww-boot-pending');window.dispatchEvent(new CustomEvent('webwindows:session-ready'));};
document.addEventListener('DOMContentLoaded',function(){new MutationObserver(function(changes){if(changes.some(function(change){return Array.from(change.addedNodes).some(function(node){return node.id==='plannerWidget';});}))apply();}).observe(document.body,{childList:true});});
</script>
${scripts.map(name => `<script defer src="/assets/js/${name}.js"></script>`).join('\n')}
</head><body><div class="desktop" id="desktop-root"></div><iframe id="planner-settings-fixture" title="Planner settings fixture" src="/settings-fixture.html" hidden></iframe></body></html>`;
const settingsFixture = `<!doctype html><html><head><meta charset="utf-8"><style>body{font:14px sans-serif;margin:12px}.settings-switch-row{display:flex;gap:12px;align-items:center;justify-content:space-between;margin:16px 0}.settings-help{display:block;color:#526074;font-size:12px;margin-top:4px}button,input{cursor:pointer}</style><script defer src="/assets/js/planner-i18n.js"></script><script defer src="/assets/js/planner-settings.js"></script></head><body><div id="personalizationTab"><section class="settings-section"><div class="settings-card"><input id="weatherWidgetToggle" type="checkbox"></div></section></div></body></html>`;

const allowed = new Set([
  '/assets/css/planner.css', '/assets/js/planner-i18n.js', '/assets/js/planner-store.js',
  '/assets/js/planner-date-picker.js', '/assets/js/planner.js', '/assets/js/planner-settings.js'
]);
const server = createServer(async (request, response) => {
  try {
    const pathname = new URL(request.url, 'http://fixture').pathname;
    if (pathname === '/' || pathname === '/settings-fixture.html') {
      response.setHeader('content-type', 'text/html; charset=utf-8');
      response.end(pathname === '/' ? fixture : settingsFixture); return;
    }
    if (!allowed.has(pathname)) { response.writeHead(404); response.end(); return; }
    const content = await readFile(join(root, pathname.slice(1)));
    response.setHeader('content-type', extname(pathname) === '.css' ? 'text/css' : 'application/javascript');
    response.end(content);
  } catch (_) { response.writeHead(404); response.end(); }
});

let context, temporary;
const errors = [];
const requestFailures = [];
try {
  await mkdir(join(root, '.tmp'), { recursive: true });
  temporary = await mkdtemp(join(root, '.tmp/planner-browser-'));
  assert.ok(temporary.startsWith(root + sep));
  await mkdir(join(temporary, 'tmp'), { recursive: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  context = await chromium.launchPersistentContext(join(temporary, 'profile'), {
    headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    viewport: { width: 1440, height: 960 }, downloadsPath: join(temporary, 'downloads'),
    env: { ...process.env, TEMP: join(temporary, 'tmp'), TMP: join(temporary, 'tmp'), TMPDIR: join(temporary, 'tmp') }
  });
  await context.addInitScript(({ now }) => {
    const OriginalDate = Date;
    let current = now;
    window.Date = class extends OriginalDate {
      constructor(...args) { super(...(args.length ? args : [current])); }
      static now() { return current; }
    };
    window.__setNow = value => { current = value; };
  }, { now: frozenTime });
  const page = context.pages()[0];
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => requestFailures.push(request.url()));
  page.on('dialog', async dialog => { errors.push('Unexpected native dialog: ' + dialog.type()); await dialog.dismiss(); });
  await page.goto(origin);
  assert.equal(await page.locator('#plannerWidget').count(), 0, 'boot-pending must not expose the planner');
  await page.evaluate(() => window.__ready());
  await page.waitForFunction(() => window.WebWindows.Planner?.getStore?.());
  await page.locator('#plannerWidget').waitFor();
  assert.deepEqual(await page.evaluate(() => WebWindows.Planner.getStore().list()), [], 'no demo events in production');
  assert.equal(await page.locator('input[type=date],input[type=month]').count(), 0);
  const settings = page.frameLocator('#planner-settings-fixture');
  await settings.locator('#plannerSettings').waitFor({ state: 'attached' });
  const t = key => page.evaluate(key => WebWindows.PlannerI18n.t(key), key);
  const setLanguage = language => page.evaluate(language => WebWindowsI18n.setLanguage(language), language);
  const field = name => page.locator('[data-wwp-field="' + name + '"]');
  const action = (name, scope = page) => scope.locator('[data-wwp-action="' + name + '"]');
  const widget = page.locator('#plannerWidget');
  const assertLabel = async (scope, key) => assert.equal((await scope.locator('[data-wwp-key="' + key + '"]').first().textContent()).trim(), await t(key));
  const assertBoundLabels = async scope => {
    const mismatches = await scope.locator('html').evaluate(() => Array.from(document.querySelectorAll('[data-wwp-key]')).map(element => ({
      key: element.dataset.wwpKey,
      actual: element.textContent.trim(),
      expected: window.WebWindows.PlannerI18n.t(element.dataset.wwpKey)
    })).filter(item => item.actual !== item.expected));
    assert.deepEqual(mismatches, [], 'all bound planner labels must match the current catalog');
  };
  const title = 'Review <原文> / 日本語';
  const note = '保留用户备注。Keep this note unchanged.';

  await action('new', widget.locator('.wwp-header')).click();
  await field('title').fill(title); await field('note').fill(note);
  await field('startDate').click();
  await page.locator('.wwp-picker [data-picker-action=level]').click();
  await page.locator('.wwp-picker [data-picker-action=level]').click();
  await page.locator('.wwp-picker [data-year="2026"]').click();
  await page.locator('.wwp-picker [data-month="10"]').click();
  await page.locator('.wwp-picker [data-date="2026-11-09"]').click();
  await field('endDate').click();
  await page.locator('.wwp-picker [data-date="2026-11-10"]').click();
  await field('startTime').fill('23:30'); await field('endTime').fill('00:15');
  await field('reminder').selectOption('15');
  await field('startDate').click();
  for (const language of ['zh', 'tw', 'en', 'jp']) {
    await setLanguage(language);
    await assertLabel(widget, 'planner');
    assert.equal((await action('save').textContent()).trim(), await t('save'));
    assert.equal(await field('title').inputValue(), title); assert.equal(await field('note').inputValue(), note);
    assert.equal((await page.locator('.wwp-picker [data-picker-label=chooseDate]').textContent()).trim(), await t('chooseDate'));
    await assertLabel(settings, 'showWidget'); await assertLabel(settings, 'remindersEnabled'); await assertLabel(settings, 'sound');
    await assertBoundLabels(page); await assertBoundLabels(settings);
  }
  await page.locator('.wwp-picker [data-picker-action=close]').first().click();
  await action('save').click();
  let event = await page.evaluate(() => WebWindows.Planner.getStore().list()[0]);
  assert.equal(event.title, title); assert.equal(event.note, note);
  assert.equal(Date.parse(event.endAt) - Date.parse(event.startAt), 45 * 60000, 'cross-midnight duration');
  assert.equal(event.startAt, '2026-11-09T14:30:00.000Z');
  await page.evaluate(() => WebWindows.Planner.openPlans());
  for (const language of ['zh', 'tw', 'en', 'jp']) {
    await setLanguage(language);
    assert.equal((await page.locator('.wwp-modal [data-wwp-key=allPlans]').textContent()).trim(), await t('allPlans'));
    assert.ok((await page.locator('.wwp-modal').textContent()).includes(title));
    await assertBoundLabels(page); await assertBoundLabels(settings);
  }
  await action('close-modal').click();
  await page.reload();
  assert.equal(await page.locator('#plannerWidget').count(), 0);
  await page.evaluate(() => window.__ready());
  await page.waitForFunction(() => window.WebWindows.Planner?.getStore?.());
  event = await page.evaluate(() => WebWindows.Planner.getStore().list()[0]);
  assert.equal(event.title, title); assert.equal(event.note, note);
  await page.evaluate(id => WebWindows.Planner.openEditor(id), event.id);
  await field('title').fill(title + ' edited'); await action('save').click();
  assert.equal(await page.evaluate(() => WebWindows.Planner.getStore().list()[0].title), title + ' edited');
  await page.evaluate(id => WebWindows.Planner.openEditor(id), event.id);
  await action('delete').click();
  assert.equal(await page.evaluate(() => WebWindows.Planner.getStore().list().length), 0);
  assert.equal(await page.evaluate(() => window.__confirmations.length), 1);

  const foldEvent = await page.evaluate(() => WebWindows.Planner.getStore().create({
    title: 'DST fold fixture', timeZone: 'America/New_York', reminderMinutesBefore: null,
    startAt: '2026-11-01T04:30:00.000Z', endAt: '2026-11-01T08:00:00.000Z'
  }));
  await page.evaluate(id => WebWindows.Planner.openEditor(id), foldEvent.id);
  await field('startTime').fill('01:30');
  await field('startFold').waitFor({ state: 'visible' });
  assert.ok(await field('startTime').evaluate(element => element === document.activeElement));
  await action('save').click();
  assert.equal(await field('startFold').inputValue(), '', 'a unique saved time cannot supply a DST occurrence for an edited time');
  assert.equal((await page.locator('.wwp-error').textContent()).trim(), await t('ambiguousTime'));
  assert.equal(await page.evaluate(() => WebWindows.Planner.getStore().list()[0].startAt), foldEvent.startAt);
  await field('startFold').selectOption('1');
  await action('save').click();
  assert.equal(await page.evaluate(() => WebWindows.Planner.getStore().list()[0].startAt), '2026-11-01T06:30:00.000Z');
  await page.evaluate(id => WebWindows.Planner.getStore().remove(id), foldEvent.id);

  await page.evaluate(() => window.__setNow(Date.parse('2026-11-09T14:50:00.000Z')));
  await action('today', widget).click();
  await action('new', widget.locator('.wwp-header')).click();
  assert.equal(await field('startDate').getAttribute('value'), '2026-11-10', 'the next time slot after 23:50 JST is on the next date');
  assert.equal(await field('startTime').inputValue(), '00:00');
  await action('close-modal', page.locator('.wwp-modal-header')).click();
  await page.evaluate(now => window.__setNow(now), frozenTime);

  // Drag/capture and switch scenes using the same contract as WorkspaceManager.
  const handle = widget.locator('.wwp-grip');
  const bounds = await handle.boundingBox();
  assert.ok(bounds);
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down(); await page.mouse.move(bounds.x - 140, bounds.y + 100, { steps: 4 }); await page.mouse.up();
  const dailyPosition = await widget.boundingBox();
  await page.evaluate(() => window.__switchWorkspace('dev'));
  await action('hide', widget).click();
  assert.equal(await page.evaluate(() => WebWindows.Planner.getSettings().visible), false);
  await page.evaluate(() => window.__switchWorkspace('daily'));
  await widget.waitFor({ state: 'visible' });
  const restored = await widget.boundingBox();
  assert.ok(Math.abs(restored.x - dailyPosition.x) < 3 && Math.abs(restored.y - dailyPosition.y) < 3, 'Workspace position must restore');
  await page.evaluate(() => window.__switchWorkspace('dev'));
  assert.equal(await page.evaluate(() => WebWindows.Planner.getSettings().visible), false);
  await page.evaluate(() => {
    WebWindows.Planner.getStore().create({ title: '提醒原文 / Reminder', note: 'unchanged',
      startAt: '2026-11-09T00:47:00.000Z', endAt: '2026-11-09T01:47:00.000Z',
      timeZone: 'Asia/Tokyo', reminderMinutesBefore: 1 });
    window.__setNow(Date.parse('2026-11-09T00:46:00.000Z'));
  });
  await page.evaluate(() => WebWindows.Planner.checkReminders());
  await page.locator('#ww-planner-island').waitFor({ state: 'visible' });
  for (const language of ['zh', 'tw', 'en', 'jp']) {
    await setLanguage(language);
    assert.equal((await page.locator('#ww-planner-island .wwp-island-meta>span').first().textContent()).trim(), await t('reminderHeading'));
    assert.equal((await action('snooze').textContent()).trim(), await t('snooze'));
    assert.ok((await page.locator('#ww-planner-island').textContent()).includes('提醒原文 / Reminder'));
    await assertBoundLabels(page); await assertBoundLabels(settings);
  }
  await action('dismiss').click();
  await page.evaluate(() => { document.getElementById('planner-settings-fixture').hidden = false; });
  await settings.locator('#plannerWidgetToggle').check();
  await widget.waitFor({ state: 'visible' });
  assert.equal(await page.evaluate(() => WebWindows.Planner.getSettings().visible), true);
  assert.equal(await page.evaluate(() => WebWindows.Planner.getSettings().sound), false);

  // The settings toggle also has to dismiss a picker when no Workspace event is emitted.
  await page.evaluate(() => {
    window.__workspaceService = WebWindows.workspaces;
    delete WebWindows.workspaces;
  });
  await action('date', widget).click();
  await page.locator('.wwp-picker').waitFor({ state: 'visible' });
  await settings.locator('#plannerWidgetToggle').uncheck();
  await page.locator('.wwp-picker').waitFor({ state: 'hidden' });
  await settings.locator('#plannerWidgetToggle').check();
  await page.evaluate(() => { WebWindows.workspaces = window.__workspaceService; });

  const damagedEvents = '{"version":1,"events":[';
  const guestEventsKey = await page.evaluate(raw => {
    const key = WebWindows.Planner.getStore().keys.events;
    localStorage.setItem(key, raw);
    return key;
  }, damagedEvents);
  await page.reload();
  await page.evaluate(() => window.__ready());
  const storageStatus = widget.locator('.wwp-status');
  await storageStatus.waitFor({ state: 'visible' });
  assert.equal((await storageStatus.textContent()).trim(), await t('storageUnavailable'));
  assert.equal(await page.evaluate(key => localStorage.getItem(key), guestEventsKey), damagedEvents, 'loading must preserve the damaged bytes');
  assert.deepEqual(errors, []);
  assert.deepEqual(requestFailures, []);
  console.log('PASS planner browser: startup, custom date picker, CRUD/reload, four-language sync, Workspace and settings, reminders, DST occurrence selection, midnight defaults, picker dismissal, and damaged storage preservation.');
} finally {
  await context?.close();
  await new Promise(resolve => server.close(resolve));
  if (temporary) await rm(temporary, { recursive: true, force: true });
}
