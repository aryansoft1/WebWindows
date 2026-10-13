import test from 'node:test';
import assert from 'node:assert/strict';
import { ParkingDesktopAdapter } from '../adapters/desktop.mjs';

// In-memory fixtures only: no browser profile, files, storage records or timers.
class FixtureTarget {
  constructor() { this.listeners = new Map(); }
  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(listener);
  }
  removeEventListener(type, listener) { this.listeners.get(type)?.delete(listener); }
  emit(type, target = this) { for (const listener of this.listeners.get(type) || []) listener({ type, target }); }
  count(type) { return this.listeners.get(type)?.size || 0; }
}

class FixtureObserver {
  constructor(callback) { this.callback = callback; this.disconnected = false; }
  observe() {}
  disconnect() { this.disconnected = true; }
  add(node) { if (!this.disconnected) this.callback([{ addedNodes: [node] }]); }
}

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

function makeDocument() {
  const document = new FixtureTarget();
  document.media = [];
  document.frames = [];
  document.documentElement = {};
  document.querySelectorAll = selector => selector === 'audio, video' ? document.media : selector === 'iframe' ? document.frames : [];
  return document;
}

function makeChild(document = makeDocument()) {
  return Object.assign(new FixtureTarget(), {
    document,
    MutationObserver: FixtureObserver,
    WebWindows: {
      keyboard: { setVisible() {} },
      workspaces: { captureWorkspaceScene() {}, persistWindow() {}, getSnapshot: () => ({ windows: {}, workspaces: [] }) },
      apps: { launch: async () => 'launched' }
    }
  });
}

function makeFrame(child = makeChild()) {
  const frame = new FixtureTarget();
  frame.attributes = new Map();
  frame.setAttribute = (key, value) => frame.attributes.set(key, value);
  frame.getAttribute = key => frame.attributes.get(key) || null;
  frame.hidden = false;
  frame.inert = false;
  frame.tagName = 'IFRAME';
  frame.contentWindow = child;
  Object.defineProperty(frame, 'contentDocument', { get: () => frame.contentWindow.document });
  return frame;
}

function makeMedia() {
  return { tagName: 'VIDEO', paused: false, pauseCount: 0, pause() { this.paused = true; this.pauseCount += 1; } };
}

function fixture(t) {
  const frame = makeFrame();
  const adapter = new ParkingDesktopAdapter({ frame, storage: null });
  adapter.ensureLoaded = () => Promise.resolve(adapter);
  t.after(() => adapter.dispose());
  return { frame, adapter, child: frame.contentWindow, document: frame.contentDocument };
}

test('a mode switch during readiness prevents application launch', async t => {
  const { adapter, child } = fixture(t);
  const readiness = deferred();
  adapter.ensureLoaded = () => readiness.promise;
  let launches = 0;
  child.WebWindows.apps.launch = async () => { launches += 1; };
  const launching = adapter.launch('test.app');
  await adapter.hide();
  readiness.resolve();
  await assert.rejects(launching, /驻车工作空间已暂停/);
  assert.equal(launches, 0);
});

test('a mode switch during asynchronous launch pauses newly created media', async t => {
  const { adapter, child, document, frame } = fixture(t);
  const started = deferred(), finished = deferred();
  child.WebWindows.apps.launch = () => { started.resolve(); return finished.promise; };
  const launching = adapter.launch('test.app');
  await started.promise;
  await adapter.hide();
  const media = makeMedia();
  document.media.push(media);
  finished.resolve('test.window');
  assert.equal(await launching, 'test.window');
  assert.equal(media.paused, true);
  assert.equal(frame.hidden, true);
  assert.equal(frame.inert, true);
});

test('capture-phase playback guard blocks delayed media only while hidden', async t => {
  const { adapter, document } = fixture(t);
  await adapter.hide();
  const media = makeMedia();
  document.media.push(media);
  document.emit('play', media);
  assert.equal(media.paused, true);
  await adapter.show();
  media.paused = false;
  const count = media.pauseCount;
  document.emit('play', media);
  assert.equal(media.pauseCount, count);
  assert.equal(media.paused, false);
});

test('new and late-loading same-origin iframes receive playback guards', async t => {
  const { adapter, document } = fixture(t);
  await adapter.hide();
  const nested = makeFrame();
  document.frames.push(nested);
  adapter.mediaDocuments.get(document).observer.add(nested);
  assert.equal(nested.count('load'), 1);
  const nextDocument = makeDocument();
  const media = makeMedia();
  nextDocument.media.push(media);
  nested.contentWindow = makeChild(nextDocument);
  nested.emit('load');
  assert.equal(media.paused, true);
  media.paused = false;
  nextDocument.emit('play', media);
  assert.equal(media.paused, true);
  assert.equal(nextDocument.count('play'), 1);
});

test('cross-origin nested frames remain isolated without breaking the boundary', async t => {
  const { adapter, document, frame } = fixture(t);
  const foreign = {};
  Object.defineProperty(foreign, 'document', { get() { throw new Error('SecurityError'); } });
  const nested = makeFrame(foreign);
  document.frames.push(nested);
  await adapter.hide();
  assert.doesNotThrow(() => nested.emit('load'));
  assert.equal(frame.hidden, true);
  assert.equal(frame.inert, true);
  assert.equal(nested.count('load'), 1);
});

test('dispose removes document, nested-frame and mutation guards', async t => {
  const { adapter, document } = fixture(t);
  const nested = makeFrame();
  document.frames.push(nested);
  await adapter.hide();
  const nestedDocument = nested.contentDocument;
  const observers = [...adapter.mediaDocuments.values()].map(record => record.observer);
  adapter.dispose();
  assert.equal(document.count('play'), 0);
  assert.equal(nestedDocument.count('play'), 0);
  assert.equal(nested.count('load'), 0);
  assert.ok(observers.every(observer => observer.disconnected));
  assert.equal(adapter.mediaDocuments.size, 0);
  assert.equal(adapter.mediaFrames.size, 0);
});

function geometryFixture(t) {
  const value = fixture(t);
  const { child, document } = value;
  child.innerWidth = 986;
  child.innerHeight = 604;
  document.windows = [];
  const query = document.querySelectorAll;
  document.querySelectorAll = selector => selector === '.window[id^="win-"]' ? document.windows : query(selector);
  document.querySelector = selector => selector === '.taskbar' ? { offsetHeight: 68 } : null;
  const persisted = [];
  child.WebWindows.workspaces.persistWindow = element => persisted.push(element.id);
  function window(id, properties = {}) {
    const element = {
      id, style: { left: '1302px', top: '100px', width: '562px', height: '420px', display: '', ...properties.style },
      dataset: { ...properties.dataset }, inert: properties.inert || false,
      classList: { contains: name => name === 'maximized' && properties.maximized === true },
      matches: selector => selector === '.window[id^="win-"]',
      querySelectorAll: () => [], querySelector: () => null
    };
    document.windows.push(element);
    return element;
  }
  return { ...value, persisted, window };
}

test('window geometry clamps restored and new offscreen windows on resize', async t => {
  const { adapter, child, document, persisted, window } = geometryFixture(t);
  const restored = window('win-restored');
  adapter.installWindowGeometryGuards(child, document);
  assert.equal(adapter.clampWindows(), 1);
  assert.equal(restored.style.left, '416px');
  assert.equal(restored.style.width, '562px');
  assert.deepEqual(persisted, ['win-restored']);
  assert.equal(adapter.clampWindows(), 0, 'unchanged geometry is not persisted repeatedly');
  const added = window('win-added');
  adapter.geometryObserver.add(added);
  await Promise.resolve();
  assert.equal(added.style.left, '416px');
  child.innerWidth = 820;
  child.emit('resize');
  await Promise.resolve();
  assert.equal(restored.style.left, '250px');
  assert.equal(added.style.left, '250px');
});

test('window geometry preserves minimized and inactive state and skips zero viewports', t => {
  const { adapter, child, persisted, window } = geometryFixture(t);
  const minimized = window('win-minimized', { style: { display: 'none' }, dataset: { wwMinimized: '1', workspaceId: 'other' }, inert: true });
  const maximized = window('win-maximized', { maximized: true, style: { left: '0px', top: '0px', width: '100vw', height: 'calc(100dvh - 68px)' }, dataset: { prevLeft: '1302px', prevTop: '100px', prevWidth: '562px', prevHeight: '420px' } });
  child.innerWidth = 0;
  child.innerHeight = 0;
  assert.equal(adapter.clampWindows(), 0);
  assert.equal(minimized.style.left, '1302px');
  assert.deepEqual(persisted, []);
  child.innerWidth = 986;
  child.innerHeight = 604;
  assert.equal(adapter.clampWindows(), 2);
  assert.equal(minimized.style.left, '416px');
  assert.equal(minimized.style.display, 'none');
  assert.equal(minimized.dataset.wwMinimized, '1');
  assert.equal(minimized.dataset.workspaceId, 'other');
  assert.equal(minimized.inert, true);
  assert.equal(maximized.dataset.prevLeft, '416px');
  assert.equal(maximized.style.left, '0px');
  assert.equal(maximized.style.width, '100vw');
});
