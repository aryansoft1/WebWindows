const DESKTOP_URL = new URL('../../index.html?automotive=1', import.meta.url).href;
const PARKING_STYLE_URL = new URL('../styles/parking.css', import.meta.url).href;
const SESSION_VERSION = 1;

function defaultStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

function id(value) {
  return typeof value === 'string' && value.length <= 200 ? value : null;
}

function length(value, fallback) {
  const number = typeof value === 'number' ? value :
    (typeof value === 'string' && /^-?\d+(?:\.\d+)?px$/.test(value) ? Number.parseFloat(value) : NaN);
  return Number.isFinite(number) && Math.abs(number) <= 100000 ? `${number}px` : fallback;
}

function pauseParkingMedia(child, visited = new WeakSet(), hideKeyboard = true) {
  try {
    const document = child?.document;
    if (!document || visited.has(document)) return;
    visited.add(document);
    if (hideKeyboard) child.WebWindows?.keyboard?.setVisible?.(false);
    document.querySelectorAll('audio, video').forEach(media => {
      try { media.pause(); } catch { /* A detached media element cannot block the state change. */ }
    });
    document.querySelectorAll('iframe').forEach(frame => {
      try { pauseParkingMedia(frame.contentWindow, visited, hideKeyboard); } catch { /* Cross-origin application frames stay isolated. */ }
    });
  } catch { /* A loading or cross-origin document is outside this adapter's scope. */ }
}

// Automotive keeps a small, non-sensitive checkpoint. The existing workspace
// manager remains the only owner of application restoration and its schema.
function checkpoint(snapshot = {}) {
  const windows = (Array.isArray(snapshot.windows) ? snapshot.windows : Object.values(snapshot.windows || {}))
    .filter(record => record && id(record.id))
    .slice(0, 128)
    .map(record => ({
      id: id(record.id),
      appId: id(record.appId),
      workspaceId: id(record.workspaceId),
      geometry: {
        left: length(record.geometry?.left, '0px'),
        top: length(record.geometry?.top, '0px'),
        width: length(record.geometry?.width, '900px'),
        height: length(record.geometry?.height, '640px')
      },
      maximized: record.maximized === true,
      minimized: record.minimized === true,
      zIndex: Number.isFinite(record.zIndex) ? record.zIndex : 0
    }));
  return {
    version: SESSION_VERSION,
    capturedAt: typeof snapshot.capturedAt === 'string' ? snapshot.capturedAt.slice(0, 40) : new Date().toISOString(),
    activeWorkspaceId: id(snapshot.activeWorkspaceId),
    activeWindowId: id(snapshot.activeWindowId),
    workspaces: (Array.isArray(snapshot.workspaces) ? snapshot.workspaces : [])
      .filter(workspace => workspace && id(workspace.id))
      .slice(0, 32)
      .map(workspace => ({ id: id(workspace.id) })),
    windows
  };
}

export class AutomotiveSessionManager {
  constructor({ storage = defaultStorage(), namespace = 'webwindows.automotive.session.v1' } = {}) {
    this.storage = storage;
    this.namespace = namespace;
    this.value = null;
    this.saved = false;
    try {
      const previous = JSON.parse(storage?.getItem(namespace) || 'null');
      if (previous?.version === SESSION_VERSION) {
        this.value = checkpoint(previous);
        this.saved = true;
      }
    } catch { /* Storage denial or invalid metadata must not block the shell. */ }
  }

  capture(snapshot) {
    this.value = checkpoint(snapshot);
    this.saved = false;
    try {
      if (this.storage) {
        this.storage.setItem(this.namespace, JSON.stringify(this.value));
        this.saved = true;
      }
    } catch { /* The live iframe still retains the actual workspace. */ }
    return this.getSnapshot();
  }

  getSnapshot() {
    return this.value ? JSON.parse(JSON.stringify(this.value)) : null;
  }

  getSummary() {
    return {
      windowCount: this.value?.windows.length || 0,
      workspaceCount: this.value?.workspaces.length || 0,
      activeWorkspaceId: this.value?.activeWorkspaceId || null,
      activeWindowId: this.value?.activeWindowId || null,
      capturedAt: this.value?.capturedAt || null,
      saved: this.saved
    };
  }
}

export class ParkingDesktopAdapter {
  constructor({ frame, storage = defaultStorage(), namespace = 'webwindows.automotive.session.v1', onReady, onError } = {}) {
    if (!frame?.addEventListener || !frame?.setAttribute) throw new TypeError('ParkingDesktopAdapter requires an iframe.');
    this.frame = frame;
    this.onReady = onReady;
    this.onError = onError;
    this.session = new AutomotiveSessionManager({ storage, namespace });
    this.ready = false;
    this.disposed = false;
    this.loadPromise = null;
    this.child = null;
    this.connectedDocument = null;
    this.connectingGeneration = null;
    this.loadGeneration = 0;
    this.forceReload = false;
    this.loadTimer = null;
    this.mediaDocuments = new Map();
    this.mediaFrames = new Map();
    this.guardedRootDocument = null;
    this.geometryDocument = null;
    this.geometryChild = null;
    this.geometryObserver = null;
    this.geometryGeneration = 0;
    this.geometryPending = false;
    this.geometryResizeListener = () => this.scheduleWindowClamp();
    this.captureListener = () => { void this.capture(); };
    this.loadListener = () => { void this.connect(); };
    this.errorListener = () => this.fail(new Error('WebWindows 桌面加载失败。'));
    frame.addEventListener('load', this.loadListener);
    frame.addEventListener('error', this.errorListener);
    globalThis.addEventListener?.('pagehide', this.captureListener);
    frame.setAttribute('title', 'WebWindows 驻车工作空间');
  }

  ensureLoaded() {
    if (this.disposed) return Promise.reject(new Error('驻车桌面已释放。'));
    if (this.ready && !this.forceReload) return Promise.resolve(this);
    if (this.loadPromise) return this.loadPromise;
    this.loadGeneration += 1;
    this.loadPromise = new Promise((resolve, reject) => {
      this.resolveLoad = resolve;
      this.rejectLoad = reject;
    });
    const pending = this.loadPromise;
    this.loadTimer = globalThis.setTimeout(() => this.fail(new Error('WebWindows 桌面暂未就绪，请检查本地服务与网络。')), 20000);
    const source = this.frame.getAttribute('src');
    const currentSource = source ? new URL(source, globalThis.location?.href || DESKTOP_URL).href : '';
    if (this.forceReload || currentSource !== DESKTOP_URL) {
      this.forceReload = false;
      this.frame.setAttribute('src', DESKTOP_URL);
    } else void this.connect();
    return pending;
  }

  async connect() {
    if (this.disposed) return;
    const generation = this.loadGeneration;
    if (this.connectingGeneration === generation) return;
    this.connectingGeneration = generation;
    try {
      const child = this.frame.contentWindow;
      const document = this.frame.contentDocument;
      if (!child || !document || child.location.href === 'about:blank' || document.readyState === 'loading') return;
      if (this.connectedDocument === document && this.ready) return;
      const expected = new URL(DESKTOP_URL);
      if (child.location.origin !== expected.origin || child.location.pathname !== expected.pathname) {
        throw new Error('驻车桌面必须使用同源 WebWindows 入口。');
      }
      if (!child.WebWindows?.workspaces?.getSnapshot || !child.WebWindows?.apps?.launch || typeof child.openWindow !== 'function') {
        throw new Error('WebWindows 窗口管理器未能启动，请检查桌面资源。');
      }
      if (this.guardedRootDocument !== document) {
        this.clearMediaGuards();
        this.guardedRootDocument = document;
      }
      this.installMediaGuards(child);
      if (this.child !== child) this.child?.removeEventListener('pagehide', this.captureListener);
      this.child = child;
      child.addEventListener('pagehide', this.captureListener);
      document.documentElement.classList.add('ww-automotive-parking');
      this.installWindowGeometryGuards(child, document);
      if (!document.getElementById('ww-automotive-parking-style')) {
        const style = document.createElement('link');
        style.id = 'ww-automotive-parking-style';
        style.rel = 'stylesheet';
        style.href = PARKING_STYLE_URL;
        style.addEventListener('load', this.geometryResizeListener, { once: true });
        document.head.appendChild(style);
      }
      await child.WebWindows.apps.ready();
      if (this.disposed || generation !== this.loadGeneration) return;
      this.ready = true;
      this.connectedDocument = document;
      // Loading while the host has already switched mode never re-enables
      // parking interaction or leaves a restored media task playing.
      if (this.frame.hidden || this.frame.inert) pauseParkingMedia(child);
      globalThis.clearTimeout(this.loadTimer);
      await this.capture();
      this.resolveLoad?.(this);
      this.resolveLoad = null;
      this.rejectLoad = null;
      try { this.onReady?.(this.getSessionSummary()); } catch { /* Consumer callbacks do not own desktop readiness. */ }
    } catch (error) {
      if (generation === this.loadGeneration) this.fail(error);
    } finally {
      if (this.connectingGeneration === generation) this.connectingGeneration = null;
    }
  }

  fail(error) {
    if (this.disposed) return;
    this.ready = false;
    this.connectedDocument = null;
    this.loadGeneration += 1;
    globalThis.clearTimeout(this.loadTimer);
    this.rejectLoad?.(error);
    this.loadPromise = null;
    this.resolveLoad = null;
    this.rejectLoad = null;
    try { this.onError?.(error); } catch { /* Keep the Automotive shell usable. */ }
  }

  show() {
    if (this.disposed) return Promise.reject(new Error('驻车桌面已释放。'));
    this.frame.hidden = false;
    this.frame.inert = false;
    this.frame.setAttribute('aria-hidden', 'false');
    return this.ensureLoaded().then(() => { this.clampWindows(); return this; });
  }

  hide() {
    // Close the interaction boundary before inspecting any child state.
    this.frame.hidden = true;
    this.frame.inert = true;
    this.frame.setAttribute('aria-hidden', 'true');
    this.installMediaGuards(this.frame.contentWindow);
    pauseParkingMedia(this.frame.contentWindow);
    return this.capture();
  }

  parkingBlocked() {
    return this.disposed || this.frame.hidden || this.frame.inert;
  }

  installMediaGuards(child) {
    if (this.disposed) return;
    try {
      const document = child?.document;
      if (!document) return;
      if (!this.mediaDocuments.has(document)) {
        const play = event => {
          if (!this.parkingBlocked()) return;
          const media = event.target;
          if (['AUDIO', 'VIDEO'].includes(media?.tagName)) {
            try { media.pause(); } catch { /* Detached playback cannot keep the workspace interactive. */ }
          }
        };
        document.addEventListener('play', play, true);
        const Observer = child.MutationObserver || globalThis.MutationObserver;
        const observer = typeof Observer === 'function' ? new Observer(records => {
          for (const record of records) {
            for (const node of record.addedNodes) {
              if (node.tagName === 'IFRAME') this.guardMediaFrame(node);
              node.querySelectorAll?.('iframe').forEach(frame => this.guardMediaFrame(frame));
            }
          }
          // Do not re-render keyboard UI from an observer of that same UI.
          if (this.parkingBlocked()) pauseParkingMedia(child, new WeakSet(), false);
        }) : null;
        observer?.observe(document.documentElement || document, { childList: true, subtree: true });
        this.mediaDocuments.set(document, { play, observer });
      }
      document.querySelectorAll('iframe').forEach(frame => this.guardMediaFrame(frame));
      if (this.parkingBlocked()) pauseParkingMedia(child, new WeakSet(), false);
    } catch { /* Cross-origin document access is deliberately unsupported. */ }
  }

  guardMediaFrame(frame) {
    if (this.disposed) return;
    if (!this.mediaFrames.has(frame)) {
      const load = () => this.installMediaGuards(frame.contentWindow);
      frame.addEventListener('load', load);
      this.mediaFrames.set(frame, load);
    }
    // Also cover already-loaded frames and same-origin about:blank documents.
    this.installMediaGuards(frame.contentWindow);
  }

  clearMediaGuards() {
    this.mediaDocuments.forEach(({ play, observer }, document) => {
      document.removeEventListener('play', play, true);
      observer?.disconnect();
    });
    this.mediaFrames.forEach((load, frame) => frame.removeEventListener('load', load));
    this.mediaDocuments.clear();
    this.mediaFrames.clear();
    this.guardedRootDocument = null;
  }

  installWindowGeometryGuards(child, document) {
    if (this.geometryDocument === document || this.disposed) return;
    this.clearWindowGeometryGuards();
    this.geometryDocument = document;
    this.geometryChild = child;
    child.addEventListener('resize', this.geometryResizeListener);
    child.visualViewport?.addEventListener('resize', this.geometryResizeListener);
    const Observer = child.MutationObserver || globalThis.MutationObserver;
    if (typeof Observer === 'function') {
      this.geometryObserver = new Observer(records => {
        const addedWindow = records.some(record => [...record.addedNodes].some(node =>
          node.matches?.('.window[id^="win-"]') || node.querySelector?.('.window[id^="win-"]')));
        if (addedWindow) this.scheduleWindowClamp();
      });
      // Inline geometry writes are intentionally not observed. Creation and
      // the existing restore pass finish before this childList callback runs.
      this.geometryObserver.observe(document.body || document.documentElement, { childList: true, subtree: true });
    }
  }

  scheduleWindowClamp() {
    if (this.geometryPending || this.disposed) return;
    this.geometryPending = true;
    const generation = this.geometryGeneration;
    Promise.resolve().then(() => {
      if (this.disposed || generation !== this.geometryGeneration) return;
      this.geometryPending = false;
      this.clampWindows();
    });
  }

  clampWindows() {
    if (this.disposed) return 0;
    try {
      const child = this.frame.contentWindow;
      const document = this.frame.contentDocument;
      const manager = child?.WebWindows?.workspaces;
      const viewportWidth = Number(child?.innerWidth || document?.documentElement?.clientWidth);
      const viewportHeight = Number(child?.innerHeight || document?.documentElement?.clientHeight);
      // Hidden iframe layout may report zero during a shell transition. Never
      // save collapsed geometry; show/resize will revisit a nonzero viewport.
      if (!(viewportWidth > 0 && viewportHeight > 0) || !manager?.persistWindow || !document) return 0;
      const taskbar = document.querySelector?.('.taskbar');
      const taskbarHeight = taskbar?.offsetHeight || Number.parseFloat(child.getComputedStyle?.(taskbar)?.height) || 68;
      const availableHeight = viewportHeight - taskbarHeight;
      const inset = 8;
      const maxWidth = viewportWidth - inset * 2;
      const maxHeight = availableHeight - inset * 2;
      if (!(maxWidth > 0 && maxHeight > 0)) return 0;
      const px = (value, fallback) => /^-?\d+(?:\.\d+)?px$/.test(String(value)) ? Number.parseFloat(value) : fallback;
      let changedWindows = 0;
      document.querySelectorAll('.window[id^="win-"]').forEach(element => {
        const maximized = element.classList.contains('maximized');
        const source = maximized ? {
          left: element.dataset.prevLeft, top: element.dataset.prevTop,
          width: element.dataset.prevWidth, height: element.dataset.prevHeight
        } : element.style;
        const width = Math.min(maxWidth, Math.max(Math.min(240, maxWidth), px(source.width, 900)));
        const height = Math.min(maxHeight, Math.max(Math.min(120, maxHeight), px(source.height, 640)));
        const geometry = {
          left: `${Math.max(inset, Math.min(px(source.left, 120), viewportWidth - inset - width))}px`,
          top: `${Math.max(inset, Math.min(px(source.top, 100), availableHeight - inset - height))}px`,
          width: `${width}px`, height: `${height}px`
        };
        let changed = false;
        for (const [key, value] of Object.entries(geometry)) {
          const targetKey = maximized ? `prev${key[0].toUpperCase()}${key.slice(1)}` : key;
          const target = maximized ? element.dataset : element.style;
          if (target[targetKey] !== value) { target[targetKey] = value; changed = true; }
        }
        if (changed) {
          // This is the live legacy WindowManager DOM, not a Vue-owned copy.
          // Persist via its public API so later workspace state agrees with it.
          manager.persistWindow(element);
          changedWindows += 1;
        }
      });
      return changedWindows;
    } catch { return 0; /* Reloading or cross-origin documents are not changed. */ }
  }

  clearWindowGeometryGuards() {
    this.geometryGeneration += 1;
    this.geometryPending = false;
    this.geometryChild?.removeEventListener('resize', this.geometryResizeListener);
    this.geometryChild?.visualViewport?.removeEventListener('resize', this.geometryResizeListener);
    this.geometryDocument?.getElementById?.('ww-automotive-parking-style')?.removeEventListener('load', this.geometryResizeListener);
    this.geometryObserver?.disconnect();
    this.geometryObserver = null;
    this.geometryDocument = null;
    this.geometryChild = null;
  }

  retry() {
    if (this.disposed) return Promise.reject(new Error('驻车桌面已释放。'));
    void this.capture();
    globalThis.clearTimeout(this.loadTimer);
    this.rejectLoad?.(new Error('正在重新载入驻车桌面。'));
    this.resolveLoad = null;
    this.rejectLoad = null;
    this.loadPromise = null;
    this.ready = false;
    this.connectedDocument = null;
    this.forceReload = true;
    // Only the desktop iframe navigates. Automotive navigation and shell
    // state are unaffected; hidden/inert are deliberately left unchanged.
    return this.ensureLoaded();
  }

  async capture() {
    if (this.disposed) return this.getSessionSummary();
    try {
      const manager = this.frame.contentWindow?.WebWindows?.workspaces;
      const document = this.frame.contentDocument;
      if (!manager?.getSnapshot || !document) return this.getSessionSummary();
      this.clampWindows();
      manager.captureWorkspaceScene?.();
      document.querySelectorAll('.window[id^="win-"]').forEach(element => manager.persistWindow?.(element));
      this.session.capture(manager.getSnapshot());
    } catch { /* Cross-origin navigation or a reloading child cannot erase the previous checkpoint. */ }
    return this.getSessionSummary();
  }

  async launch(appId) {
    await this.ensureLoaded();
    if (this.parkingBlocked()) throw new Error('驻车工作空间已暂停，无法启动应用。');
    let result;
    try {
      result = await this.frame.contentWindow.WebWindows.apps.launch(appId);
    } finally {
      // App Registry can finish an asynchronous launch after the vehicle mode
      // changed. Guard late application frames and pause their media again.
      this.installMediaGuards(this.frame.contentWindow);
      if (this.parkingBlocked()) pauseParkingMedia(this.frame.contentWindow);
    }
    await this.capture();
    return result;
  }

  getSessionSummary() {
    return { ready: this.ready, ...this.session.getSummary() };
  }

  dispose() {
    if (this.disposed) return;
    void this.hide();
    this.disposed = true;
    this.ready = false;
    this.clearMediaGuards();
    this.clearWindowGeometryGuards();
    globalThis.clearTimeout(this.loadTimer);
    this.frame.removeEventListener('load', this.loadListener);
    this.frame.removeEventListener('error', this.errorListener);
    this.child?.removeEventListener('pagehide', this.captureListener);
    globalThis.removeEventListener?.('pagehide', this.captureListener);
    this.rejectLoad?.(new Error('驻车桌面已释放。'));
    this.resolveLoad = null;
    this.rejectLoad = null;
  }
}
