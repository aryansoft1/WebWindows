(function () {
  "use strict";

  const REGISTRY_API_URL = "api/function-catalog.asp?v=20260810.2";
  const REGISTRY_FALLBACK_URL = "data/apps/system-apps.json?v=20260810.2";
  const REGISTRY_CACHE_KEY = "webwindows.functions.catalog-cache.v1";
  const DATABASE_NAME = "webwindows-apps";
  const DATABASE_VERSION = 2;
  const INSTALL_STORE = "function-associations";
  const LEGACY_INSTALL_STORE = "installations";
  const FALLBACK_KEY = "webwindows.functions.associations.v2";
  const LEGACY_FALLBACK_KEY = "webwindows.apps.installations";
  const appById = new Map();
  const appIdByLegacyId = new Map();
  let repository = null;
  let repositoryStatus = {
    source: "initializing",
    cached: false,
    message: "正在连接功能仓库。"
  };
  let registryPromise = null;
  let capturedWindowOpener = null;

  function normalizeExtension(value) {
    const text = String(value || "").trim().toLowerCase();
    if (!text) return "";
    return text.startsWith(".") ? text : `.${text}`;
  }

  function extensionOf(name) {
    const value = String(name || "");
    const dot = value.lastIndexOf(".");
    return dot >= 0 ? normalizeExtension(value.slice(dot + 1)) : "";
  }

  function currentSubjectId() {
    try {
      const user = JSON.parse(sessionStorage.getItem("webwindows_user") || "null");
      const identifier = user?.id || user?.userId || user?.username;
      return identifier ? `user:${String(identifier)}` : "local";
    } catch (_) {
      return "local";
    }
  }

  function associationKey(subjectId, appId) {
    return `${subjectId}::${appId}`;
  }

  function validateApp(app) {
    if (!app || typeof app !== "object") throw new Error("应用定义必须是对象。");
    if (!/^[a-z0-9]+(?:[._-][a-z0-9]+)+$/.test(app.id || "")) {
      throw new Error(`应用 ID 无效：${app.id || "(empty)"}`);
    }
    if (!app.name || typeof app.entry !== "string" || !app.window?.mode) {
      throw new Error(`应用 ${app.id} 缺少 name、entry 或 window.mode。`);
    }
    // Discovery classification only. App Registry never promotes this metadata
    // into package, review, Broker, or runtime trust authority.
    const isSystemApp = app.type === "system";
    if (isSystemApp) {
      app.sourceType = "system";
    } else if (!app.sourceType || app.sourceType === "system") {
      // A non-system direct entry is never system-trusted merely because it
      // has no ZIP package. Legacy applications stay explicitly unverified.
      app.sourceType = "legacy-third-party";
    }
    if (!app.releaseBinding) {
      app.releaseBinding = app.sourceType === "developer-release"
        ? (app.release?.binding || "legacy-unverified")
        : (app.sourceType === "system" ? "system" : "legacy-unverified");
    } else if (app.sourceType !== "developer-release" && app.releaseBinding === "system") {
      app.releaseBinding = "legacy-unverified";
    }
    return app;
  }

  function validateRegistryDocument(document) {
    if (document?.schemaVersion !== 1 || !Array.isArray(document.apps)) {
      throw new Error("不支持的功能目录格式。");
    }
    return document;
  }

  function cacheRegistryDocument(document) {
    try {
      localStorage.setItem(REGISTRY_CACHE_KEY, JSON.stringify({
        savedAt: new Date().toISOString(),
        document
      }));
    } catch (_) {
      // 无痕模式或存储配额不足时，当前会话仍可继续使用目录。
    }
  }

  function readCachedRegistryDocument() {
    try {
      const cached = JSON.parse(localStorage.getItem(REGISTRY_CACHE_KEY) || "null");
      return cached?.document ? validateRegistryDocument(cached.document) : null;
    } catch (_) {
      return null;
    }
  }

  async function fetchRegistryDocument(url) {
    const response = await fetch(url, {
      credentials: "same-origin",
      cache: "no-store"
    });
    if (!response.ok) throw new Error(`功能目录读取失败（${response.status}）。`);
    return validateRegistryDocument(await response.json());
  }

  function mergeCoreSystemApps(document, builtInDocument) {
    if (!builtInDocument) return document;
    const appIds = new Set(document.apps.map((app) => app?.id).filter(Boolean));
    const missingCoreApps = builtInDocument.apps.filter((app) =>
      !appIds.has(app?.id) &&
      (app?.type === "system" || app?.install?.uninstallable === false)
    );
    if (missingCoreApps.length === 0) return document;
    console.warn(
      "[AppRegistry] 服务器目录缺少内置核心功能，已从本地容灾目录补齐。",
      missingCoreApps.map((app) => app.id)
    );
    return {
      ...document,
      apps: [...document.apps, ...missingCoreApps]
    };
  }

  async function resolveRegistryDocument() {
    try {
      const serverDocument = await fetchRegistryDocument(REGISTRY_API_URL);
      let builtInDocument = null;
      try {
        builtInDocument = await fetchRegistryDocument(REGISTRY_FALLBACK_URL);
      } catch (fallbackError) {
        console.warn("[AppRegistry] 内置容灾目录校验失败。", fallbackError);
      }
      const document = mergeCoreSystemApps(serverDocument, builtInDocument);
      cacheRegistryDocument(document);
      repositoryStatus = {
        source: "server",
        cached: false,
        message: builtInDocument && document.apps.length > serverDocument.apps.length
          ? "已连接服务器功能仓库，并补齐内置核心功能。"
          : "已连接服务器功能仓库。"
      };
      return document;
    } catch (apiError) {
      console.warn("[AppRegistry] 服务器功能仓库暂不可用，尝试本地容灾目录。", apiError);
      try {
        const document = await fetchRegistryDocument(REGISTRY_FALLBACK_URL);
        cacheRegistryDocument(document);
        repositoryStatus = {
          source: "fallback",
          cached: false,
          message: "服务器目录暂不可用，正在使用内置容灾目录。"
        };
        return document;
      } catch (fallbackError) {
        const cached = readCachedRegistryDocument();
        if (!cached) throw fallbackError;
        repositoryStatus = {
          source: "cache",
          cached: true,
          message: "当前离线，正在使用上次同步的功能目录。"
        };
        return cached;
      }
    }
  }

  async function loadRegistry() {
    if (registryPromise) return registryPromise;
    registryPromise = resolveRegistryDocument()
      .then((document) => {
        repository = document.repository || null;
        document.apps
          .filter((definition) => definition?.catalog?.status !== "disabled")
          .forEach((definition) => {
          const app = validateApp(definition);
          if (appById.has(app.id)) throw new Error(`应用 ID 重复：${app.id}`);
          appById.set(app.id, Object.freeze(app));
          (app.legacyIds || []).forEach((legacyId) => {
            if (appIdByLegacyId.has(legacyId)) {
              throw new Error(`旧应用 ID 重复：${legacyId}`);
            }
            appIdByLegacyId.set(legacyId, app.id);
          });
        });
        window.dispatchEvent(new CustomEvent("webwindows:apps-ready", {
          detail: { appCount: appById.size, repository, repositoryStatus }
        }));
        return api;
      })
      .catch((error) => {
        registryPromise = null;
        console.error("[AppRegistry]", error);
        throw error;
      });
    return registryPromise;
  }

  async function reloadRegistry() {
    registryPromise = null;
    appById.clear();
    appIdByLegacyId.clear();
    repository = null;
    repositoryStatus = {
      source: "initializing",
      cached: false,
      message: "正在刷新功能仓库。"
    };
    return loadRegistry();
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        resolve(null);
        return;
      }
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(INSTALL_STORE)) {
          database.createObjectStore(INSTALL_STORE, { keyPath: "key" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function fallbackAssociations() {
    try {
      const value = JSON.parse(localStorage.getItem(FALLBACK_KEY) || "{}");
      return value && typeof value === "object" ? value : {};
    } catch (_) {
      return {};
    }
  }

  function legacyFallbackInstallation(appId) {
    try {
      const value = JSON.parse(localStorage.getItem(LEGACY_FALLBACK_KEY) || "{}");
      return value && typeof value === "object" ? value[appId] || null : null;
    } catch (_) {
      return null;
    }
  }

  async function readInstallationForSubject(appId, subjectId) {
    const key = associationKey(subjectId, appId);
    try {
      const database = await openDatabase();
      if (!database) {
        return fallbackAssociations()[key] ||
          (subjectId === "local" ? legacyFallbackInstallation(appId) : null);
      }
      const record = await new Promise((resolve, reject) => {
        const transaction = database.transaction(INSTALL_STORE, "readonly");
        const request = transaction.objectStore(INSTALL_STORE).get(key);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
      if (record || subjectId !== "local" ||
          !database.objectStoreNames.contains(LEGACY_INSTALL_STORE)) {
        return record;
      }
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction(LEGACY_INSTALL_STORE, "readonly");
        const request = transaction.objectStore(LEGACY_INSTALL_STORE).get(appId);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.warn("[AppRegistry] IndexedDB 不可用，改用 localStorage。", error);
      return fallbackAssociations()[key] ||
        (subjectId === "local" ? legacyFallbackInstallation(appId) : null);
    }
  }

  async function readInstallation(appId) {
    return readInstallationForSubject(appId, currentSubjectId());
  }

  async function persistInstallation(record) {
    const subjectId = record.subjectId || currentSubjectId();
    const scopedRecord = {
      ...record,
      subjectId,
      syncPending: record.syncPending ??
        (subjectId.startsWith("user:") ? true : undefined),
      key: associationKey(subjectId, record.appId)
    };
    try {
      const database = await openDatabase();
      if (!database) throw new Error("IndexedDB unavailable");
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(INSTALL_STORE, "readwrite");
        transaction.objectStore(INSTALL_STORE).put(scopedRecord);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
      });
    } catch (_) {
      const associations = fallbackAssociations();
      associations[scopedRecord.key] = scopedRecord;
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(associations));
    }
    return scopedRecord;
  }

  async function deleteInstallationForSubject(appId, subjectId) {
    const key = associationKey(subjectId, appId);
    try {
      const database = await openDatabase();
      if (!database) throw new Error("IndexedDB unavailable");
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(INSTALL_STORE, "readwrite");
        transaction.objectStore(INSTALL_STORE).delete(key);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
      });
    } catch (_) {
      const associations = fallbackAssociations();
      delete associations[key];
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(associations));
    }
  }

  async function writeInstallation(record) {
    const scopedRecord = await persistInstallation(record);
    window.dispatchEvent(new CustomEvent("webwindows:installation-changed", {
      detail: scopedRecord
    }));
    return scopedRecord;
  }

  async function listExplicitAssociations(subjectId) {
    await loadRegistry();
    const result = [];
    for (const app of appById.values()) {
      const record = await readInstallationForSubject(app.id, subjectId);
      if (record) result.push(record);
    }
    return result;
  }

  async function importAssociation(record, options) {
    if (!record?.appId) throw new Error("同步记录缺少功能 ID。");
    const scopedRecord = await persistInstallation(record);
    if (options?.notify !== false) {
      window.dispatchEvent(new CustomEvent("webwindows:installation-changed", {
        detail: scopedRecord
      }));
    }
    return scopedRecord;
  }

  async function removeAssociation(appId, subjectId, options) {
    await deleteInstallationForSubject(appId, subjectId);
    if (options?.notify !== false) {
      window.dispatchEvent(new CustomEvent("webwindows:installation-changed", {
        detail: { appId, subjectId, removed: true }
      }));
    }
  }

  async function get(appId) {
    await loadRegistry();
    return appById.get(appId) || null;
  }

  async function isInstalled(appOrId) {
    const app = typeof appOrId === "string" ? await get(appOrId) : appOrId;
    if (!app) return false;
    if (app.type === "system") return true;
    const record = await readInstallation(app.id);
    if (record) return record.state === "installed";
    return app.install?.defaultState === "installed";
  }

  async function install(appId, options) {
    const app = await get(appId);
    if (!app) throw new Error(`找不到应用：${appId}`);
    const previous = await readInstallation(appId);
    return writeInstallation({
      ...previous,
      appId,
      repositoryId: repository?.id || "local",
      state: "installed",
      source: options?.source || app.install?.source || "local",
      desktopVisible: options?.desktopVisible ?? previous?.desktopVisible ??
        (app.placement?.desktop === true),
      installedAt: previous?.installedAt || new Date().toISOString(),
      changedAt: new Date().toISOString()
    });
  }

  async function uninstall(appId, options) {
    const app = await get(appId);
    if (!app) throw new Error(`找不到应用：${appId}`);
    if (app.type === "system" || app.install?.uninstallable === false) {
      throw new Error(`${app.name} 是受保护的系统应用，不能卸载。`);
    }
    const previous = await readInstallation(appId);
    return writeInstallation({
      ...previous,
      appId,
      repositoryId: repository?.id || "local",
      state: "uninstalled",
      desktopVisible: false,
      retainData: options?.retainData !== false,
      changedAt: new Date().toISOString()
    });
  }

  async function getInstallation(appOrId) {
    const app = typeof appOrId === "string" ? await get(appOrId) : appOrId;
    if (!app) return null;
    const record = await readInstallation(app.id);
    return {
      appId: app.id,
      subjectId: currentSubjectId(),
      state: app.type === "system" || app.install?.uninstallable === false
        ? "system"
        : (record?.state || app.install?.defaultState || "available"),
      installed: await isInstalled(app),
      source: record?.source || app.install?.source || "repository",
      desktopVisible: record?.desktopVisible ?? (app.placement?.desktop === true),
      retainData: record?.retainData !== false,
      syncPending: record?.syncPending === true,
      explicit: Boolean(record)
    };
  }

  async function isDesktopVisible(appOrId) {
    const app = typeof appOrId === "string" ? await get(appOrId) : appOrId;
    if (!app || !(await isInstalled(app))) return false;
    // 用户显式设置（含系统功能）优先；没有记录时回退到 placement 默认。
    const record = await readInstallation(app.id);
    if (record && typeof record.desktopVisible === "boolean") return record.desktopVisible;
    return app.placement?.desktop === true;
  }

  async function setDesktopVisible(appId, visible) {
    const app = await get(appId);
    if (!app) throw new Error(`找不到功能：${appId}`);
    if (!(await isInstalled(app))) throw new Error(`${app.name} 尚未添加。`);
    const previous = await readInstallation(appId);
    return writeInstallation({
      ...previous,
      appId,
      repositoryId: repository?.id || "local",
      state: "installed",
      source: previous?.source || app.install?.source || "repository",
      desktopVisible: Boolean(visible),
      installedAt: previous?.installedAt || new Date().toISOString(),
      changedAt: new Date().toISOString()
    });
  }

  async function listCatalog() {
    await loadRegistry();
    return Array.from(appById.values());
  }

  function getRepositoryStatus() {
    return {
      repository,
      ...repositoryStatus
    };
  }

  async function listInstalled() {
    await loadRegistry();
    const result = [];
    for (const app of appById.values()) {
      if (await isInstalled(app)) result.push(app);
    }
    return result;
  }

  async function resolveResource(resource) {
    await loadRegistry();
    const extension = extensionOf(resource?.name);
    const mimeType = String(resource?.mimeType || resource?.type || "").toLowerCase();
    const candidates = [];
    for (const app of appById.values()) {
      if (!(await isInstalled(app))) continue;
      (app.fileHandlers || []).forEach((handler) => {
        const extensions = (handler.extensions || []).map(normalizeExtension);
        const mimeTypes = (handler.mimeTypes || []).map((value) => String(value).toLowerCase());
        if ((extension && extensions.includes(extension)) || (mimeType && mimeTypes.includes(mimeType))) {
          candidates.push({ app, handler });
        }
      });
    }
    candidates.sort((left, right) => (right.handler.priority || 0) - (left.handler.priority || 0));
    return candidates[0] || null;
  }

  function legacyIdFor(app) {
    return app.legacyIds?.[0] || app.id.replace(/[^a-z0-9_-]/gi, "-");
  }

  const LAUNCH_INITIAL_STATES = ["normal", "minimized", "background"];

  // 启动模式（Startup v1）：窗口创建后同步应用，不改动窗口管理器本身。
  // openWindow 总会聚焦窗口，在首次绘制前完成最小化就不会产生可见抢焦；
  // background 额外清除活动状态。纯"无窗口后台运行"需要窗口管理器另行支持。
  function applyLaunchState(instanceId, state) {
    if (!state || state === "normal") return;
    const doc = window.document;
    if (!doc || typeof instanceId !== "string") return;
    const element = doc.getElementById(`win-${instanceId}`);
    if (!element) return;
    if (element.style && element.style.display !== "none" &&
        typeof window.minimizeTargetWindow === "function") {
      window.minimizeTargetWindow(instanceId);
    }
    if (state === "background" && element.classList) {
      element.classList.remove("active");
    }
  }

  async function launch(appId, context) {
    const app = await get(appId);
    if (!app) throw new Error(`找不到应用：${appId}`);
    if (!(await isInstalled(app))) throw new Error(`${app.name} 尚未安装。`);

    const launchAdapter = app.launch?.adapter || "window";
    if (launchAdapter === "desktalk-mailbox") {
      if (typeof window.openDeskTalkMailbox !== "function") {
        throw new Error("讯筒功能尚未就绪。");
      }
      return window.openDeskTalkMailbox();
    }
    if (launchAdapter === "about-panel") {
      if (typeof window.openAbout !== "function") {
        throw new Error("认识我功能尚未就绪。");
      }
      return window.openAbout();
    }
    if (launchAdapter !== "window") {
      throw new Error(`不支持的启动适配器：${launchAdapter}`);
    }

    if (typeof capturedWindowOpener !== "function") {
      throw new Error("窗口管理器尚未就绪。");
    }

    const launchContext = window.WebWindows?.documentWindows?.prepareLaunch(app, context || {}) || context || {};
    const instanceId = launchContext.instanceId || legacyIdFor(app);
    const title = launchContext.title || app.name;
    const url = launchContext.url || app.entry;
    const windowOptions = app.window || {};
    const initialState = LAUNCH_INITIAL_STATES.includes(launchContext.initialState)
      ? launchContext.initialState
      : "normal";

    const result = capturedWindowOpener(
      instanceId,
      title,
      url,
      app.icon,
      windowOptions.mode === "iframe",
      windowOptions.className || "",
      windowOptions.width || "900px",
      windowOptions.height || "640px"
    );
    window.WebWindows?.documentWindows?.attach(app, typeof result === "string" ? result : instanceId, launchContext);
    applyLaunchState(typeof result === "string" ? result : instanceId, initialState);
    return result;
  }

  async function launchLegacy(legacyId, context) {
    await loadRegistry();
    const appId = appIdByLegacyId.get(legacyId);
    if (!appId) return null;
    return launch(appId, context);
  }

  const api = {
    ready: loadRegistry,
    reload: reloadRegistry,
    get,
    getInstallation,
    listCatalog,
    getRepositoryStatus,
    listInstalled,
    isInstalled,
    isDesktopVisible,
    setDesktopVisible,
    install,
    uninstall,
    resolveResource,
    launch,
    launchLegacy,
    associations: Object.freeze({
      currentSubjectId,
      list: listExplicitAssociations,
      put: importAssociation,
      remove: removeAssociation
    })
  };

  window.WebWindows = window.WebWindows || {};
  window.WebWindows.apps = api;

  const APPLICATION_ACTIONS_CONTRACT = "webwindows-application-actions-v1";
  const GRAPHICS_APP_ID = "com.aryansoft.webwindows.graphics";
  const GRAPHICS_ENTRY_PATH = "/apps/graphics/dist/index.html";
  const graphicsSessions = new Map();
  const graphicsWaiters = new Set();
  let graphicsLaunchPromise = null;

  function actionError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
  }

  function actionOpaqueId(prefix) {
    if (!window.crypto?.getRandomValues) throw actionError("unavailable", "此环境无法建立安全的应用动作通道。");
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return `${prefix}_${Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("")}`;
  }

  function validateGraphicsActionRequest(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) ||
        Object.keys(request).some((key) => !["targetAppId", "actionId", "params"].includes(key)) ||
        request.targetAppId !== GRAPHICS_APP_ID || typeof request.actionId !== "string" ||
        !request.params || typeof request.params !== "object" || Array.isArray(request.params)) {
      throw actionError("invalid-action", "Graphics 动作请求无效。");
    }
    const params = request.params;
    const fields = {
      "graphics.layer.addShape": ["kind", "x", "y", "width", "height", "fill", "stroke", "strokeWidth"],
      "graphics.layer.addText": ["text", "x", "y", "fontSize", "fill"],
      "graphics.selection.delete": [],
      "graphics.selection.setProperties": ["x", "y", "width", "height"]
    }[request.actionId];
    if (!fields || Object.keys(params).some((key) => !fields.includes(key)) ||
        (request.actionId === "graphics.selection.setProperties" && Object.keys(params).length === 0)) {
      throw actionError("invalid-action", "Graphics 动作包含未支持的字段。");
    }
    const color = (value) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
    const geometry = () => [params.x, params.y, params.width, params.height, params.strokeWidth].every(Number.isFinite) &&
      Math.abs(params.x) <= 24000 && Math.abs(params.y) <= 24000 &&
      params.width > 0 && params.width <= 24000 && params.height > 0 && params.height <= 24000 &&
      params.strokeWidth >= 0 && params.strokeWidth <= 128;
    if (request.actionId === "graphics.layer.addShape" &&
        !["rect", "ellipse", "line"].includes(params.kind) ||
        request.actionId === "graphics.layer.addShape" && (!geometry() || !color(params.fill) || !color(params.stroke))) {
      throw actionError("invalid-action", "Graphics 图形参数无效。");
    }
    if (request.actionId === "graphics.layer.addText" &&
        (typeof params.text !== "string" || !params.text.trim() || params.text.length > 10000 ||
         !Number.isFinite(params.x) || Math.abs(params.x) > 24000 || !Number.isFinite(params.y) || Math.abs(params.y) > 24000 || !Number.isFinite(params.fontSize) ||
         params.fontSize < 6 || params.fontSize > 400 || !color(params.fill))) {
      throw actionError("invalid-action", "Graphics 文字参数无效。");
    }
    if (request.actionId === "graphics.selection.setProperties" &&
        Object.entries(params).some(([key, value]) => !Number.isFinite(value) ||
          (key === "width" || key === "height" ? value < 1 || value > 24000 : Math.abs(value) > 24000))) {
      throw actionError("invalid-action", "Graphics 选中对象参数无效。");
    }
    return { targetAppId: GRAPHICS_APP_ID, actionId: request.actionId, params: { ...params } };
  }

  function isTrustedGraphicsFrame(source) {
    if (typeof document.querySelectorAll !== "function") return false;
    return Array.from(document.querySelectorAll("iframe")).some((frame) => {
      if (frame.contentWindow !== source) return false;
      try {
        const url = new URL(frame.getAttribute("src") || frame.src, window.location.href);
        return url.origin === window.location.origin && url.pathname.replace(/\/$/, "") === GRAPHICS_ENTRY_PATH;
      } catch { return false; }
    });
  }

  function findReadyGraphicsSession() {
    for (const session of graphicsSessions.values()) {
      if (!session.closed && session.ready && session.state) return session;
    }
    return null;
  }

  function settleGraphicsWaiters(session, error = null) {
    for (const waiter of [...graphicsWaiters]) {
      if (error) waiter.reject(error);
      else if (!session || (session.ready && session.state)) waiter.resolve(session);
      if (error || !session || (session.ready && session.state)) {
        clearTimeout(waiter.timer);
        graphicsWaiters.delete(waiter);
      }
    }
  }

  function waitForGraphicsSession(timeoutMs = 15000) {
    const ready = findReadyGraphicsSession();
    if (ready) return { promise: Promise.resolve(ready), cancel() {} };
    let waiter;
    const promise = new Promise((resolve, reject) => {
      waiter = { resolve, reject, timer: null };
      waiter.timer = setTimeout(() => {
        graphicsWaiters.delete(waiter);
        reject(actionError("target-unavailable", "Graphics 未能在规定时间内就绪。"));
      }, timeoutMs);
      graphicsWaiters.add(waiter);
    });
    return {
      promise,
      cancel(error) {
        if (!graphicsWaiters.delete(waiter)) return;
        clearTimeout(waiter.timer);
        waiter.reject(error);
      }
    };
  }

  function closeGraphicsSession(session, reason, failWaiters = true) {
    if (!session || session.closed) return;
    session.closed = true;
    for (const pending of session.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(actionError("target-unavailable", reason || "Graphics 连接已关闭。"));
    }
    session.pending.clear();
    try { session.port.close(); } catch {}
    graphicsSessions.delete(session.source);
    if (failWaiters) settleGraphicsWaiters(null, actionError("target-unavailable", reason || "Graphics 连接已关闭。"));
  }

  function updateGraphicsState(session, message) {
    if (typeof message.documentId !== "string" || !message.documentId || message.documentId.length > 120 ||
        !Number.isSafeInteger(message.revision) || message.revision < 0 ||
        !(message.selectedObjectId === null || typeof message.selectedObjectId === "string" && message.selectedObjectId.length <= 120)) return false;
    session.state = { documentId: message.documentId, revision: message.revision, selectedObjectId: message.selectedObjectId };
    if (message.type === "ready") session.ready = true;
    settleGraphicsWaiters(session);
    return true;
  }

  function handleGraphicsPortMessage(session, event) {
    const message = event.data;
    if (session.closed || message?.contract !== APPLICATION_ACTIONS_CONTRACT || message.version !== 1 || message.sessionId !== session.sessionId) return;
    if (message.type === "ready" || message.type === "state") {
      updateGraphicsState(session, message);
      return;
    }
    if (message.type === "close") {
      closeGraphicsSession(session, "Graphics 连接已关闭。");
      return;
    }
    if (message.type !== "action.result" || typeof message.requestId !== "string") return;
    const pending = session.pending.get(message.requestId);
    if (!pending) return;
    clearTimeout(pending.timer);
    session.pending.delete(message.requestId);
    if (Number.isSafeInteger(message.revision) && message.revision >= 0 &&
        typeof message.documentId === "string" && message.documentId) {
      session.state = {
        documentId: message.documentId,
        revision: message.revision,
        selectedObjectId: typeof message.selectedObjectId === "string" ? message.selectedObjectId : null
      };
    }
    if (message.ok === true && session.state) pending.resolve({ applied: true, ...session.state });
    else pending.reject(actionError(message.error?.code || "action-failed", String(message.error?.message || "Graphics 未能执行该动作。").slice(0, 240)));
  }

  function onGraphicsConnect(event) {
    const message = event.data;
    if (typeof window.MessageChannel !== "function" || event.origin !== window.location.origin || !isTrustedGraphicsFrame(event.source) || event.ports?.length ||
        message?.contract !== APPLICATION_ACTIONS_CONTRACT || message.version !== 1 || message.type !== "connect" ||
        message.appId !== GRAPHICS_APP_ID || typeof message.connectId !== "string" || !/^connect_[a-f0-9]{32}$/.test(message.connectId)) return;
    const oldSession = graphicsSessions.get(event.source);
    if (oldSession) closeGraphicsSession(oldSession, "Graphics 建立了新连接。", false);
    const channel = new MessageChannel();
    const session = {
      source: event.source,
      frame: Array.from(document.querySelectorAll("iframe")).find((frame) => frame.contentWindow === event.source),
      port: channel.port1,
      sessionId: actionOpaqueId("session"),
      state: null,
      ready: false,
      closed: false,
      pending: new Map(),
      recentRequests: []
    };
    graphicsSessions.set(event.source, session);
    session.port.onmessage = (portEvent) => handleGraphicsPortMessage(session, portEvent);
    session.port.onmessageerror = () => closeGraphicsSession(session, "Graphics 消息通道失效。");
    session.port.start?.();
    try {
      event.source.postMessage({
        contract: APPLICATION_ACTIONS_CONTRACT,
        version: 1,
        type: "connected",
        targetAppId: GRAPHICS_APP_ID,
        connectId: message.connectId,
        sessionId: session.sessionId
      }, event.origin, [channel.port2]);
    } catch {
      closeGraphicsSession(session, "无法建立 Graphics 动作通道。");
    }
  }

  window.addEventListener("message", onGraphicsConnect);

  function actionSummary(action) {
    const params = action.params;
    if (action.actionId === "graphics.layer.addShape") {
      const names = { rect: "矩形", ellipse: "椭圆", line: "直线" };
      return `在 Graphics 当前画布添加${names[params.kind]}，位置（${params.x}, ${params.y}），大小 ${params.width} × ${params.height}。`;
    }
    if (action.actionId === "graphics.layer.addText") {
      const text = params.text.replace(/[\u0000-\u001f\u007f]+/g, " ").slice(0, 80);
      return `在 Graphics 当前画布添加文字“${text}”，位置（${params.x}, ${params.y}）。`;
    }
    if (action.actionId === "graphics.selection.delete") return "删除 Graphics 当前选中的对象。";
    return `修改 Graphics 当前选中对象的 ${Object.keys(params).join("、")} 属性。`;
  }

  async function confirmGraphicsAction(action, caller, willOpen) {
    const source = caller?.kind === "developer"
      ? `开发者应用 ${String(caller.appId || "unknown").slice(0, 100)}${caller.version ? `（${String(caller.version).slice(0, 32)}）` : ""}`
      : "桌讯";
    const message = `${source} 请求执行以下 Graphics 操作${willOpen ? "（将打开 Graphics）" : ""}：\n\n${actionSummary(action)}\n\n确认后会立即修改当前画布。`;
    const dialog = window.WebWindows?.dialog;
    if (typeof dialog?.confirm === "function") return Boolean(await dialog.confirm(message, { title: "确认应用动作", confirmLabel: "执行", cancelLabel: "取消" }));
    return Boolean(window.confirm?.(message));
  }

  async function acquireGraphicsSession() {
    const ready = findReadyGraphicsSession();
    if (ready) return ready;
    if (!graphicsLaunchPromise) {
      const waiter = waitForGraphicsSession();
      graphicsLaunchPromise = (async () => {
        try {
          await api.launch(GRAPHICS_APP_ID);
          return await waiter.promise;
        } catch (error) {
          waiter.cancel(error);
          throw error;
        }
      })().finally(() => { graphicsLaunchPromise = null; });
    }
    return graphicsLaunchPromise;
  }

  function sendGraphicsAction(session, action) {
    if (!session || session.closed || !session.ready || !session.state) return Promise.reject(actionError("target-unavailable", "Graphics 当前未就绪。"));
    const now = Date.now();
    session.recentRequests = session.recentRequests.filter((time) => now - time < 60000);
    if (session.recentRequests.length >= 30) return Promise.reject(actionError("rate-limited", "Graphics 操作过于频繁，请稍后再试。"));
    session.recentRequests.push(now);
    const requestId = actionOpaqueId("request");
    const state = { ...session.state };
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        session.pending.delete(requestId);
        reject(actionError("action-timeout", "Graphics 动作执行超时，请检查画布状态。"));
      }, 12000);
      session.pending.set(requestId, { resolve, reject, timer });
      try {
        session.port.postMessage({
          contract: APPLICATION_ACTIONS_CONTRACT,
          version: 1,
          type: "action.request",
          sessionId: session.sessionId,
          requestId,
          targetAppId: GRAPHICS_APP_ID,
          documentId: state.documentId,
          expectedRevision: state.revision,
          selectedObjectId: state.selectedObjectId,
          actionId: action.actionId,
          params: action.params
        });
      } catch (error) {
        clearTimeout(timer);
        session.pending.delete(requestId);
        reject(actionError("target-unavailable", error?.message || "Graphics 消息通道已关闭。"));
      }
    });
  }

  async function invokeApplicationAction(request, options = {}) {
    options = options && typeof options === "object" ? options : {};
    if (typeof window.MessageChannel !== "function" || typeof window.crypto?.getRandomValues !== "function") {
      throw actionError("unavailable", "此环境不支持应用动作通道。");
    }
    const action = validateGraphicsActionRequest(request);
    const existing = findReadyGraphicsSession();
    const approvedState = existing ? { ...existing.state } : null;
    const approved = await confirmGraphicsAction(action, options.caller, !existing);
    if (!approved) throw actionError("cancelled", "用户取消了 Graphics 操作。");
    let session = existing;
    if (existing && (existing.closed || graphicsSessions.get(existing.source) !== existing)) {
      throw actionError("target-unavailable", "确认期间 Graphics 连接已关闭，请重新提交操作。");
    }
    if (existing && !existing.state) throw actionError("target-unavailable", "确认期间 Graphics 文档状态不可用。");
    if (existing && (existing.state.documentId !== approvedState.documentId || existing.state.revision !== approvedState.revision ||
        existing.state.selectedObjectId !== approvedState.selectedObjectId)) {
      throw actionError("document-changed", "确认期间 Graphics 文档已变化，请重新检查操作内容后再试。");
    }
    if (!session) session = await acquireGraphicsSession();
    return sendGraphicsAction(session, action);
  }

  window.WebWindows.applicationActions = Object.freeze({
    contract: APPLICATION_ACTIONS_CONTRACT,
    isSupported: () => typeof window.MessageChannel === "function" && typeof window.crypto?.getRandomValues === "function",
    invoke: invokeApplicationAction
  });

  function installLegacyBridge() {
    if (typeof window.openWindow !== "function" || window.openWindow.__webWindowsAppBridge) return;
    capturedWindowOpener = window.openWindow.bind(window);
    const bridge = function (id, title, url, iconUrl, useIframe, type, width, height) {
      const appId = appIdByLegacyId.get(id);
      if (!appId) {
        return capturedWindowOpener(id, title, url, iconUrl, useIframe, type, width, height);
      }
      return launch(appId, {
        instanceId: id,
        title,
        url
      }).catch((error) => {
        console.error("[AppLauncher]", error);
        window.alert(error.message);
      });
    };
    bridge.__webWindowsAppBridge = true;
    window.openWindow = bridge;
  }

  loadRegistry()
    .then(installLegacyBridge)
    .catch((error) => {
      console.error("[AppRegistry] 初始化失败。旧窗口入口保持可用。", error);
    });
  window.addEventListener("ww-wm-ready", installLegacyBridge);
  window.addEventListener("load", installLegacyBridge);
})();
