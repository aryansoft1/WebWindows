(function installDocumentTaskbar() {
  'use strict';
  let groups = new Map();
  let iconGroups = new WeakMap();
  let panel;
  let openKey = null;
  let scheduled = false;
  let closeTimer;

  function text(key) {
    const language = window.WebWindowsI18n?.getLanguage?.() || document.documentElement.lang || 'zh';
    const translations = {
      en: { files: 'Open files', minimized: 'Minimized', active: 'Active', opened: 'Open', unsaved: 'Unsaved', close: 'Close window' },
      jp: { files: '開いているファイル', minimized: '最小化', active: '使用中', opened: '開いています', unsaved: '未保存', close: 'ウィンドウを閉じる' },
      tw: { files: '已開啟的檔案', minimized: '已最小化', active: '使用中', opened: '已開啟', unsaved: '未儲存', close: '關閉視窗' },
      zh: { files: '已打开的文件', minimized: '已最小化', active: '使用中', opened: '已打开', unsaved: '未保存', close: '关闭窗口' }
    };
    const locale = /^en/i.test(language) ? 'en' : /^(ja|jp)/i.test(language) ? 'jp' : /^(tw|zh-(TW|HK|Hant))/i.test(language) ? 'tw' : 'zh';
    return translations[locale][key];
  }

  function info(win) {
    let appId = win.dataset.wwDocumentAppId;
    let appName = win.dataset.wwDocumentAppName;
    let url;
    try { url = new URL(win.querySelector('iframe')?.getAttribute('src') || win.dataset.wwWindowUrl || '', window.location.href); } catch (_) {}
    if (!appId) {
      const editors = {
        '/worker_SheetCreater.html': ['com.aryansoft.webwindows.sheet', 'Sheet Editor'],
        '/worker_WriteEditor.html': ['com.aryansoft.webwindows.write', 'Write Editor'],
        '/worker_SlideEditor.html': ['com.aryansoft.webwindows.slide', 'Slide Editor']
      };
      const entry = Object.entries(editors).find(([path]) => url?.pathname.endsWith(path));
      if (entry) [appId, appName] = entry[1];
      else if (url?.pathname.endsWith('/pdf-viewer.html') || /\.pdf$/i.test(url?.pathname || '')) {
        appId = 'webwindows.system.file-preview'; appName = 'PDF';
      }
    }
    if (!appId) return null;
    return { appId, appName, name: win.dataset.wwDocumentName || url?.searchParams.get('name') || win.querySelector('.window-header .title')?.textContent || appName };
  }

  function getGroup(icon) { return iconGroups.get(icon) || null; }
  function orderKey(icon) { return getGroup(icon)?.key; }
  function cancelClose() { clearTimeout(closeTimer); }
  function hideGroup() { cancelClose(); if (panel) panel.hidden = true; openKey = null; }
  function scheduleClose() { cancelClose(); closeTimer = setTimeout(hideGroup, 180); }

  function activateWindow(windowId) {
    const win = document.getElementById(windowId);
    const manager = window.WebWindows?.workspaces;
    if (!win || win.dataset.workspaceId !== manager?.getActiveWorkspace?.()?.id) return;
    manager.activateWindow(windowId.replace(/^win-/, ''));
    win.style.display = '';
    win.dataset.wwMinimized = '0';
    win.classList.remove('ww-workspace-inactive', 'ww-anim-min');
    win.inert = false;
    win.setAttribute('aria-hidden', 'false');
    if (typeof window.focusTargetWindow === 'function') window.focusTargetWindow(win);
    else {
      let maxZ = 1000;
      document.querySelectorAll('.window').forEach(other => {
        maxZ = Math.max(maxZ, parseInt(other.style.zIndex, 10) || 0);
        other.classList.remove('active');
      });
      win.style.zIndex = String(maxZ + 1);
      win.classList.add('active');
      manager.setActiveWindow?.(windowId.replace(/^win-/, ''));
    }
    manager.persistWindow?.(win);
    hideGroup();
    refresh();
  }

  function createPanel() {
    if (panel) return panel;
    panel = document.createElement('section');
    panel.id = 'document-taskbar-chooser';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', text('files'));
    panel.dataset.wwCursor = 'default';
    panel.hidden = true;
    panel.addEventListener('pointerenter', cancelClose);
    panel.addEventListener('pointerleave', event => {
      if (!event.relatedTarget?.closest?.('.taskbar-app[data-id]')) scheduleClose();
    });
    panel.addEventListener('keydown', event => {
      const buttons = [...panel.querySelectorAll('button')];
      const index = buttons.indexOf(document.activeElement);
      if (event.key === 'Escape') { event.preventDefault(); const icon = groups.get(openKey)?.representative; hideGroup(); icon?.focus(); }
      else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault();
        buttons[(index + (event.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length]?.focus();
      }
    });
    document.body.appendChild(panel);
    return panel;
  }

  function showGroup(icon, options = {}) {
    cancelClose();
    const group = getGroup(icon);
    if (!group || group.windows.length < 2) return;
    const element = createPanel();
    element.replaceChildren();
    const heading = document.createElement('strong');
    heading.textContent = group.appName + ' · ' + group.windows.length;
    element.appendChild(heading);
    for (const member of group.windows) {
      const row = document.createElement('div');
      row.className = 'document-taskbar-row';
      const select = document.createElement('button');
      select.type = 'button';
      select.className = 'document-taskbar-select';
      select.dataset.windowId = member.win.id;
      const name = document.createElement('span');
      name.textContent = member.name;
      const detail = document.createElement('small');
      const minimized = member.win.dataset.wwMinimized === '1' || member.win.style.display === 'none';
      const state = minimized ? 'minimized' : member.win.classList.contains('active') ? 'active' : 'opened';
      detail.textContent = [member.win.dataset.wwDocumentDirty === '1' ? text('unsaved') : text(state), member.win.dataset.wwDocumentPath || ''].filter(Boolean).join(' · ');
      select.append(name, detail);
      select.addEventListener('click', () => activateWindow(member.win.id));
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'document-taskbar-close';
      close.textContent = '×';
      close.setAttribute('aria-label', text('close') + ': ' + member.name);
      close.addEventListener('click', () => { window.closeTargetWindow?.(member.win.id.replace(/^win-/, '')); schedule(); });
      row.append(select, close);
      element.appendChild(row);
    }
    openKey = group.key;
    element.hidden = false;
    const rect = window.WebWindowsCoordinates?.rect(icon) || icon.getBoundingClientRect();
    const viewport = window.WebWindowsCoordinates?.viewport() || { width: window.innerWidth, height: window.innerHeight };
    element.style.left = Math.max(8, Math.min(viewport.width - element.offsetWidth - 8, rect.left)) + 'px';
    element.style.bottom = Math.max(48, viewport.height - rect.top + 4) + 'px';
    if (options.focus) element.querySelector('button')?.focus();
  }

  function refresh() {
    const next = new Map();
    const lookup = new WeakMap();
    const activeWorkspace = window.WebWindows?.workspaces?.getActiveWorkspace?.()?.id;
    const icons = [...document.querySelectorAll('.taskbar-app[data-id]')];
    for (const icon of icons) {
      const win = document.getElementById(icon.dataset.id);
      const details = win && info(win);
      icon.classList.remove('document-taskbar-duplicate');
      icon.querySelector('.document-taskbar-count')?.remove();
      icon.removeAttribute('aria-haspopup');
      if (!details) continue;
      const workspaceId = win.dataset.workspaceId || icon.dataset.workspaceId || activeWorkspace;
      const key = 'document-group:' + workspaceId + ':' + details.appId;
      let group = next.get(key);
      if (!group) {
        group = { key, appId: details.appId, appName: details.appName, representative: icon, windows: [] };
        next.set(key, group);
      }
      group.windows.push({ icon, win, name: details.name });
      lookup.set(icon, group);
    }
    for (const group of next.values()) {
      const representative = group.representative;
      const label = representative.querySelector('span');
      if (label) label.textContent = group.windows.length > 1 ? group.appName : group.windows[0].name;
      if (group.windows.length > 1) {
        representative.setAttribute('aria-haspopup', 'dialog');
        const badge = document.createElement('span');
        badge.className = 'document-taskbar-count';
        badge.textContent = String(group.windows.length);
        representative.appendChild(badge);
        group.windows.slice(1).forEach(member => member.icon.classList.add('document-taskbar-duplicate'));
      }
      representative.classList.toggle('active', group.windows.some(member => member.win.classList.contains('active') && member.win.style.display !== 'none'));
      representative.classList.toggle('document-taskbar-all-minimized', group.windows.every(member => member.win.dataset.wwMinimized === '1' || member.win.style.display === 'none'));
    }
    if ([...next.values()].some(group => group.windows.length > 1 && (groups.get(group.key)?.windows.length || 0) < 2)) {
      try {
        const previous = JSON.parse(localStorage.getItem('webwindows.taskbarOrder') || '[]');
        const byId = new Map(icons.map(icon => [icon.dataset.id, lookup.get(icon)?.key || icon.dataset.id]));
        const keys = icons.map(icon => byId.get(icon.dataset.id));
        localStorage.setItem('webwindows.taskbarOrder', JSON.stringify([...new Set([...previous.map(key => byId.get(key) || key), ...keys])]));
      } catch (_) {}
    }
    groups = next;
    iconGroups = lookup;
    if (openKey) {
      const group = next.get(openKey);
      if (!group || group.windows.length < 2 || group.windows[0].win.dataset.workspaceId !== activeWorkspace) hideGroup();
      else showGroup(group.representative);
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => { scheduled = false; refresh(); });
  }

  // Registered before WindowManager's capture listener. One-file groups keep
  // the existing taskbar click/minimize behavior untouched.
  document.addEventListener('click', event => {
    const icon = event.target.closest?.('.taskbar-app[data-id]');
    if (getGroup(icon)?.windows.length > 1) {
      event.preventDefault(); event.stopImmediatePropagation();
      showGroup(icon, { focus: event.detail === 0 });
    }
  }, true);
  document.addEventListener('pointerdown', event => {
    if (panel && !panel.hidden && !panel.contains(event.target) && !event.target.closest?.('.taskbar-app[data-id]')) hideGroup();
  });
  document.addEventListener('pointerout', event => {
    if (!event.target.closest?.('.taskbar-app[data-id]') || event.relatedTarget?.closest?.('.taskbar-app[data-id]')) return;
    if (!panel?.contains(event.relatedTarget)) scheduleClose();
  });
  document.addEventListener('pointerover', event => { if (event.target.closest?.('.taskbar-app[data-id]')) cancelClose(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hideGroup(); });
  window.addEventListener('webwindows:document-window-changed', schedule);

  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = `
      .taskbar-app.document-taskbar-duplicate { display:none!important }
      .document-taskbar-count { min-width:16px;padding:1px 4px;border-radius:5px;background:rgba(255,255,255,.2);font-size:10px;text-align:center }
      #document-taskbar-chooser[hidden] { display:none!important }
      #document-taskbar-chooser { position:fixed;z-index:2147483501;width:min(340px,calc(100vw - 16px));max-height:65vh;overflow:auto;padding:10px;border:1px solid rgba(160,190,220,.5);border-radius:14px;background:#eff6fc;color:#18263a;box-shadow:0 12px 36px #00183255;font:13px 'Segoe UI',sans-serif }
      #document-taskbar-chooser>strong { display:block;padding:4px 6px 10px }
      .document-taskbar-row { display:flex;gap:3px;margin-top:3px }
      .document-taskbar-row button { border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;cursor:var(--ww-cursor-default,default) }
      .document-taskbar-select { flex:1;min-width:0;padding:9px;text-align:left }
      .document-taskbar-select span,.document-taskbar-select small { display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap }
      .document-taskbar-select small { margin-top:3px;opacity:.7;font-size:11px }
      .document-taskbar-close { width:30px;font-size:19px!important }
      .document-taskbar-row button:hover { background:#dbeafa }
      .document-taskbar-row button:focus-visible { outline:2px solid #4a9ce7;outline-offset:-2px }
    `;
    document.head.appendChild(style);
    refresh();
    new MutationObserver(records => {
      if (records.some(record => record.target.matches?.('.taskbar-app-strip, .window') ||
        record.target.closest?.('.window-header') ||
        [...record.addedNodes, ...record.removedNodes].some(node => node.matches?.('.window, .taskbar-app-strip')))) schedule();
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-workspace-id', 'data-ww-minimized'] });
    const events = window.WebWindows?.workspaces?.events || {};
    Object.values(events).forEach(name => window.addEventListener(name, schedule));
  }, { once: true });
  window.WebWindows = window.WebWindows || {};
  window.WebWindows.documentTaskbar = Object.freeze({ refresh, getGroup, showGroup, hideGroup, orderKey, activateWindow });
})();
