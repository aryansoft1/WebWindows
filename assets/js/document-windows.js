(function installDocumentWindows() {
  'use strict';

  // Opt in only the document editors. Other singleton:false apps keep their
  // existing launch behavior; a generic preview joins only for PDF resources.
  const EDITORS = {
    'com.aryansoft.webwindows.sheet': { entry: 'worker_SheetCreater.html', name: 'Sheet Editor', blank: '新建工作表.xlsx' },
    'com.aryansoft.webwindows.write': { entry: 'worker_WriteEditor.html', name: 'Write Editor', blank: '新建文档.docx' },
    'com.aryansoft.webwindows.slide': { entry: 'worker_SlideEditor.html', name: 'Slide Editor', blank: '新建演示文稿.pptx' }
  };
  const PDF_APP = 'webwindows.system.file-preview';
  let sequence = 0;

  function blankName(appId) {
    const language = window.WebWindowsI18n?.getLanguage?.() || document.documentElement.lang || 'zh';
    const kind = appId.endsWith('.sheet') ? 'sheet' : appId.endsWith('.write') ? 'write' : 'slide';
    const names = {
      en: { sheet: 'Untitled spreadsheet.xlsx', write: 'Untitled document.docx', slide: 'Untitled presentation.pptx' },
      jp: { sheet: '新しいワークブック.xlsx', write: '新しい文書.docx', slide: '新しいプレゼンテーション.pptx' },
      tw: { sheet: '新增工作表.xlsx', write: '新增文件.docx', slide: '新增簡報.pptx' }
    };
    const locale = /^en/i.test(language) ? 'en' : /^(ja|jp)/i.test(language) ? 'jp' : /^(tw|zh-(TW|HK|Hant))/i.test(language) ? 'tw' : 'zh';
    return names[locale]?.[kind] || EDITORS[appId]?.blank || 'PDF';
  }

  function hash(value) {
    let result = 2166136261;
    for (const letter of String(value || '')) result = Math.imul(result ^ letter.charCodeAt(0), 16777619);
    return (result >>> 0).toString(36);
  }

  function parsed(value) {
    try { return new URL(value, window.location.href); } catch (_) { return null; }
  }

  function isPdf(resource, url) {
    return resource?.mimeType === 'application/pdf' || /\.pdf(?:$|[?#])/i.test(resource?.name || resource?.path || '') ||
      /(?:^|\/)pdf-viewer\.html$/i.test(parsed(url)?.pathname || '') || /\.pdf$/i.test(parsed(url)?.pathname || '');
  }

  function appIdFor(element, url) {
    if (element?.dataset.wwDocumentAppId) return element.dataset.wwDocumentAppId;
    const pathname = parsed(url)?.pathname || '';
    for (const [id, info] of Object.entries(EDITORS)) if (pathname.endsWith('/' + info.entry)) return id;
    return isPdf(null, url) ? PDF_APP : null;
  }

  function resourceFromUrl(url) {
    const value = parsed(url);
    if (!value) return {};
    const query = value.searchParams;
    return {
      nodeId: query.get('nodeId') || 'local-main', scope: query.get('scope') || 'public',
      path: query.get('path') || '', name: query.get('name') || '',
      url: query.get('readUrl') || (/\.pdf$/i.test(value.pathname) ? value.href : '')
    };
  }

  function resourceKey(resource) {
    if (!resource) return '';
    const identity = resource.path || resource.id || resource.url || resource.readUrl;
    return identity ? JSON.stringify([resource.nodeId || 'local-main', resource.scope || 'public', String(identity)]) : '';
  }

  function currentWorkspace() { return window.WebWindows?.workspaces?.getActiveWorkspace?.()?.id || 'default'; }

  function newInstanceId(appId) {
    return 'document-' + hash(appId) + '-' + (window.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + ++sequence);
  }

  function windowUrl(element) {
    const frame = element?.querySelector('iframe');
    try {
      const href = frame?.contentWindow?.location?.href;
      if (href && href !== 'about:blank') return href;
    } catch (_) {}
    return frame?.getAttribute('src') || element?.dataset.wwWindowUrl || '';
  }

  function prepareLaunch(app, context = {}) {
    if (!EDITORS[app.id] && !(app.id === PDF_APP && isPdf(context.resource, context.url))) return context;
    const next = { ...context };
    const url = parsed(context.url || app.entry);
    const resource = context.resource || resourceFromUrl(url?.href);
    const key = resourceKey(resource);
    const workspaceId = currentWorkspace();
    if (key) {
      // Reuse within this scene. Opening a file must not move a window out of
      // another Workspace through the legacy activateWindow implementation.
      const existing = [...document.querySelectorAll('.window[id^="win-"]')].find(element =>
        appIdFor(element, windowUrl(element)) === app.id &&
        (element.dataset.workspaceId || workspaceId) === workspaceId &&
        (element.dataset.wwDocumentKey || resourceKey(resourceFromUrl(windowUrl(element)))) === key
      );
      next.instanceId = existing ? existing.id.slice(4) : newInstanceId(app.id);
    } else if (!next.instanceId || app.legacyIds?.includes(next.instanceId) || next.newDocument) {
      next.instanceId = newInstanceId(app.id);
    }
    if (EDITORS[app.id] && url) {
      url.searchParams.set('wwInstanceId', next.instanceId);
      next.url = url.pathname + url.search + url.hash;
    }
    next.documentAppId = app.id;
    next.documentName = resource.name || (EDITORS[app.id] ? blankName(app.id) : context.title || 'PDF');
    next.documentKey = key;
    return next;
  }

  function sync(element, app, descriptor = {}, url = windowUrl(element)) {
    const appId = app?.id || appIdFor(element, url);
    if (!appId) return;
    const inferred = resourceFromUrl(url);
    const resource = { ...inferred, ...descriptor };
    const key = resourceKey(resource);
    const isBlank = !key && (!resource.name || resource.name === EDITORS[appId]?.blank ||
      (appId === 'com.aryansoft.webwindows.sheet' && resource.name === '新工作表.xlsx'));
    const name = String(isBlank ? blankName(appId) : resource.name || element.dataset.wwDocumentName || 'PDF').slice(0, 300);
    const appName = appId === PDF_APP ? 'PDF' : app?.name || element.dataset.wwDocumentAppName || EDITORS[appId]?.name;
    const title = name + ' — ' + appName;
    const dirty = descriptor.dirty === undefined ? element.dataset.wwDocumentDirty === '1' : Boolean(descriptor.dirty);
    const fingerprint = JSON.stringify([appId, name, key, url, dirty]);
    if (element.dataset.wwDocumentFingerprint === fingerprint) return;
    Object.assign(element.dataset, {
      wwDocumentAppId: appId, wwDocumentAppName: appName, wwDocumentName: name,
      wwDocumentKey: key, wwDocumentFingerprint: fingerprint, wwAppId: appId, wwWindowUrl: url,
      wwDocumentDirty: dirty ? '1' : '0', wwDocumentPath: String(resource.path || '').slice(0, 1000)
    });
    const heading = element.querySelector('.window-header .title, .window-header .window-title');
    if (heading) heading.textContent = title;
    const icon = [...document.querySelectorAll('.taskbar-app[data-id]')].find(item => item.dataset.id === element.id);
    if (icon) {
      icon.title = title;
      const label = icon.querySelector('span:not(.document-taskbar-count)');
      if (label) label.textContent = title;
    }
    window.WebWindows?.workspaces?.registerWindow?.(element, { appId, url, useIframe: true, applySaved: false });
    window.dispatchEvent(new CustomEvent('webwindows:document-window-changed', { detail: { windowId: element.id, appId } }));
  }

  function bind(element, app, descriptor) {
    const frame = element?.querySelector('iframe');
    if (!frame) return;
    sync(element, app, descriptor);
    if (frame.dataset.wwDocumentBound === '1') return;
    frame.dataset.wwDocumentBound = '1';
    frame.addEventListener('load', () => sync(element, app));
  }

  function attach(app, instanceId, context) {
    const element = document.getElementById('win-' + instanceId);
    if (element && context.documentAppId) bind(element, app, context.resource || { name: context.documentName });
  }

  function update(sourceWindow, descriptor) {
    const frame = [...document.querySelectorAll('.window iframe')].find(frame => frame.contentWindow === sourceWindow);
    const element = frame?.closest('.window');
    if (element) sync(element, null, descriptor);
  }

  function newWindow(appId) {
    if (!EDITORS[appId] || typeof window.WebWindows?.apps?.launch !== 'function') return false;
    window.WebWindows.apps.launch(appId, { newDocument: true }).catch(error => window.alert(error.message));
    return true;
  }

  async function openResource(selected, appId) {
    if (!EDITORS[appId] || typeof window.WebWindows?.apps?.launch !== 'function') return false;
    const app = await window.WebWindows.apps.get(appId);
    if (!app) return false;
    const query = new URLSearchParams({
      source: 'cloud', nodeId: selected.nodeId || 'local-main', scope: selected.scope || 'private',
      path: selected.path || '', name: selected.name || EDITORS[appId].blank,
      readUrl: selected.readUrl || selected.url || '', editorDataUrl: selected.editorDataUrl || '',
      saveEndpoint: selected.saveEndpoint || '', readOnly: selected.scope === 'public' ? '1' : '0'
    });
    const url = parsed(app.entry);
    for (const [name, value] of query) url.searchParams.set(name, value);
    await window.WebWindows.apps.launch(appId, {
      resource: { ...selected, url: selected.readUrl || selected.url || '' },
      url: url.pathname + url.search + url.hash
    });
    return true;
  }

  function restoreMetadata() {
    document.querySelectorAll('.window[id^="win-"]').forEach(element => {
      if (appIdFor(element, windowUrl(element))) bind(element);
    });
  }

  window.WebWindows = window.WebWindows || {};
  window.WebWindows.documentWindows = Object.freeze({ prepareLaunch, attach, update, newWindow, openResource });
  document.addEventListener('DOMContentLoaded', () => {
    restoreMetadata();
    const observer = new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType === 1 && node.matches?.('.window[id^="win-"]') && appIdFor(node, windowUrl(node))) bind(node);
      }
    });
    observer.observe(document.body, { childList: true });
  }, { once: true });
  window.addEventListener('ww-wm-ready', restoreMetadata);
})();
