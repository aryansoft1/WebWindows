(function () {
  'use strict';
  const Core = window.DreamaCore;
  const Search = window.DreamaSearch;
  const $ = id => document.getElementById(id);
  const views = new Map();
  const LIBRARY_KEY = 'webwindows.dreama.library.v2';
  const PREFS_KEY = 'webwindows.dreama.preferences.v2';
  const LAST_KEY = 'webwindows.dreama.last-session.v2';
  const instance = (new URL(location.href).searchParams.get('window') || 'main').replace(/[^a-z0-9_-]/gi, '').slice(0, 80);
  const SESSION_KEY = 'webwindows.dreama.session.' + instance;
  const localCache = storage('localStorage');
  const sessionCache = storage('sessionStorage');
  const store = Core.createStore({ base: location.href });
  const closedTabs = [];
  let prefs = read(localCache, PREFS_KEY) || {};
  let locale = window.DreamaI18n.create(prefs.language || readLanguage());
  let toastTimer;
  let sheetKind = '';
  let libraryKind = 'bookmarks';
  let dragId = '';
  let addressTab = '';
  prefs.region = ['cn', 'global', 'jp', 'us'].includes(prefs.region) ? prefs.region : 'global';
  prefs.mode = prefs.mode === 'web' ? 'web' : 'assistant';
  prefs.layout = prefs.layout === 'list' ? 'list' : 'grid';

  function storage(name) { try { return window[name]; } catch (_) { return null; } }
  function read(cache, key) { try { return JSON.parse(cache.getItem(key)); } catch (_) { return null; } }
  function write(cache, key, value) { try { cache.setItem(key, JSON.stringify(value)); } catch (_) {} }
  function readLanguage() { try { return localCache.getItem('lang') || navigator.language; } catch (_) { return navigator.language; } }
  function t(key, values) { return locale.t(key, values); }
  function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.classList.add('icon');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#i-' + name);
    svg.setAttribute('aria-hidden', 'true');
    svg.append(use);
    return svg;
  }
  function button(key, action, iconName, className) {
    const item = node('button', className || (iconName ? 'icon-button' : 'plain-button'), iconName ? undefined : t(key));
    item.type = 'button';
    item.title = t(key); item.setAttribute('aria-label', t(key));
    if (iconName) item.append(icon(iconName));
    item.addEventListener('click', action);
    return item;
  }
  function active() { return store.tabs.find(tab => tab.id === store.activeId); }
  function displayUrl(tab) {
    if (tab.url === Core.NEW_TAB) return '';
    if (tab.url.startsWith('dreama:search')) return new URL(tab.url).searchParams.get('q') || '';
    return tab.url;
  }
  function tabTitle(tab) { return tab.url === Core.NEW_TAB ? t('newTab') : tab.title; }
  function persist() {
    const saved = store.snapshot();
    write(sessionCache, SESSION_KEY, saved);
    if (instance === 'main') write(localCache, LAST_KEY, saved);
    write(localCache, LIBRARY_KEY, { bookmarks: saved.bookmarks, history: saved.history });
    write(localCache, PREFS_KEY, prefs);
  }
  function toast(key) {
    clearTimeout(toastTimer);
    $('toast').textContent = t(key);
    $('toast').classList.add('visible');
    toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 2600);
  }
  function translations(scope = document) {
    scope.querySelectorAll('[data-i18n]').forEach(item => { item.textContent = t(item.dataset.i18n); });
    scope.querySelectorAll('[data-title]').forEach(item => {
      item.title = t(item.dataset.title); item.setAttribute('aria-label', t(item.dataset.title));
    });
  }
  function renderChrome() {
    const current = active();
    if (!current) return;
    document.body.classList.toggle('private-mode', current.private);
    document.documentElement.lang = locale.locale;
    document.title = tabTitle(current) + ' — Dreama';
    $('tab-strip').setAttribute('aria-label', t('tabs'));
    $('tab-strip').replaceChildren();
    store.tabs.filter(tab => tab.private === current.private).forEach(tab => {
      const chip = node('div', 'tab-chip' + (tab.id === current.id ? ' active' : '') + (tab.id === store.secondaryId ? ' secondary' : ''));
      chip.dataset.tabId = tab.id;
      chip.addEventListener('contextmenu', event => { event.preventDefault(); showPageTools(tab.id); });
      const select = button('tabs', () => { store.activate(tab.id); render(); });
      select.className = '';
      select.textContent = tabTitle(tab);
      select.title = displayUrl(tab) || tabTitle(tab);
      select.setAttribute('aria-current', String(tab.id === current.id));
      chip.append(select, button('closeTab', () => closeTab(tab.id), 'close'));
      $('tab-strip').append(chip);
    });
    const view = views.get(current.id);
    $('back').disabled = current.index <= 0;
    $('forward').disabled = current.index >= current.entries.length - 1;
    $('reload').replaceChildren(icon(view && view.loading ? 'stop' : 'reload'));
    $('reload').dataset.title = view && view.loading ? 'stop' : 'reload';
    $('reload').title = t($('reload').dataset.title);
    $('reload').setAttribute('aria-label', $('reload').title);
    $('tab-count').textContent = String(store.tabs.filter(tab => tab.private === current.private).length);
    $('split').classList.toggle('active', Boolean(store.secondaryId));
    $('split').setAttribute('aria-pressed', String(Boolean(store.secondaryId)));
    $('bookmark').disabled = current.url === Core.NEW_TAB;
    const saved = store.bookmarks.some(item => item.url === current.url);
    $('bookmark').classList.toggle('active', saved);
    $('bookmark').setAttribute('aria-pressed', String(saved));
    $('bookmark').dataset.title = saved ? 'saved' : 'bookmark';
    $('bookmark').title = t($('bookmark').dataset.title);
    $('address-badge').replaceChildren(icon(current.private ? 'lock' : current.url.startsWith('https:') ? 'lock' : 'search'));
    if (addressTab !== current.id || document.activeElement !== $('address')) $('address').value = displayUrl(current);
    addressTab = current.id;
    $('address').placeholder = t('address'); $('address').setAttribute('aria-label', t('address'));
    translations();
  }
  function makeView(tab) {
    const root = node('section', 'tab-panel'); root.dataset.tabId = tab.id;
    const title = node('header', 'pane-title');
    title.append(button('tabs', () => { store.activate(tab.id); render(); }), button('unsplit', () => { store.setSecondary(null); render(); }, 'close'));
    const content = node('div', 'tab-content');
    root.append(title, content); $('workspace').append(root);
    const view = { root, title, content, url: '', locale: '', loading: false, controller: null, timer: null, token: 0, result: null, error: null };
    views.set(tab.id, view);
    return view;
  }
  function cancel(view) {
    view.token += 1;
    if (view.controller) view.controller.abort();
    clearTimeout(view.timer); view.controller = null; view.loading = false;
  }
  function render(forceId) {
    const current = active();
    if (!current) return;
    for (const [id, view] of views) {
      if (!store.tabs.some(tab => tab.id === id)) { cancel(view); view.root.remove(); views.delete(id); }
    }
    $('workspace').classList.toggle('is-split', Boolean(store.secondaryId));
    store.tabs.forEach(tab => {
      const visible = tab.id === current.id || tab.id === store.secondaryId;
      let view = views.get(tab.id);
      if (!view && visible) view = makeView(tab);
      if (!view) return;
      view.root.hidden = !visible;
      view.root.classList.toggle('is-active', tab.id === current.id);
      view.root.style.order = tab.id === current.id ? '0' : '1';
      view.title.firstElementChild.textContent = tabTitle(tab);
      if (visible && (view.url !== tab.url || view.locale !== locale.locale || forceId === tab.id)) renderContent(tab, view, forceId === tab.id);
    });
    renderChrome(); persist();
  }
  function newTab(url = Core.NEW_TAB, privateValue = store.privateMode) {
    const tab = store.addTab({ url, private: privateValue });
    if (!tab) { toast('tabLimit'); return null; }
    render(); return tab;
  }
  function controlledPopup(value, privateValue, base = location.href) {
    const empty = !value || value === 'about:blank';
    let url = Core.NEW_TAB;
    if (!empty) { try { url = Core.safeUrl(new URL(String(value), base).href, location.href); } catch (_) { url = ''; } }
    if (!url) { toast('unsafe'); return null; }
    const tab = newTab(url, privateValue);
    if (!tab) return null;
    const locationProxy = {};
    const navigate = (next, replace = false) => {
      if (!store.tabs.some(item => item.id === tab.id)) return;
      let target = ''; try { target = Core.safeUrl(new URL(String(next), /^https?:/.test(tab.url) ? tab.url : base).href, location.href); } catch (_) {}
      if (!target) { toast('unsafe'); return; }
      store.navigate(tab.id, target, { replace }); render();
    };
    Object.defineProperty(locationProxy, 'href', { get: () => tab.url, set: navigate });
    locationProxy.assign = next => navigate(next); locationProxy.replace = next => navigate(next, true); locationProxy.toString = () => tab.url;
    const handle = { close: () => closeTab(tab.id), focus: () => { if (store.activate(tab.id)) render(); } };
    Object.defineProperty(handle, 'location', { get: () => locationProxy, set: navigate });
    Object.defineProperty(handle, 'closed', { get: () => !store.tabs.some(item => item.id === tab.id) });
    return handle;
  }
  function closeTab(id) {
    const tab = store.tabs.find(item => item.id === id);
    if (tab && !tab.private) { closedTabs.unshift(JSON.parse(JSON.stringify(tab))); closedTabs.length = Math.min(closedTabs.length, 10); }
    store.close(id); render();
    if (sheetKind === 'overview' && $('sheet').open) renderOverview();
  }
  function openUrl(value, tabId = store.activeId, inNewTab = false) {
    const url = Core.safeUrl(value, location.href);
    if (!url) { toast('unsafe'); return; }
    const source = store.tabs.find(tab => tab.id === tabId) || active();
    if (inNewTab) newTab(url, source.private);
    else { store.navigate(source.id, url); render(); }
  }
  function navigateInput(value, tabId = store.activeId) {
    const parsed = Core.address(value, location.href);
    if (parsed.type === 'url') openUrl(parsed.value, tabId);
    else if (/^[a-z][a-z\d+.-]*:/i.test(value.trim())) toast('unsafe');
    else if (parsed.type === 'search') performSearch(tabId, parsed.value, prefs.mode, prefs.region);
  }
  function performSearch(id, query, mode = prefs.mode, region = prefs.region, replace = false) {
    query = String(query || '').trim().slice(0, 1000);
    if (!query) return;
    prefs.mode = mode; prefs.region = region;
    const params = new URLSearchParams({ q: query, source: mode, region });
    store.navigate(id, 'dreama:search?' + params, { replace, title: query + ' · Dreama' });
    render(id);
  }
  function privacyNote() {
    const note = node('aside', 'private-banner');
    note.append(node('strong', '', t('privateTitle')), node('div', '', t('privateNote')));
    return note;
  }
  function searchControls(tab, query, mode, region, starting = false) {
    const section = node('section', 'search-controls');
    const form = node('form', 'search-form'); form.autocomplete = 'off';
    const input = node('input'); input.type = 'search'; input.value = query; input.maxLength = 1000;
    input.autocomplete = 'off'; input.placeholder = t('address'); input.setAttribute('aria-label', t('address'));
    const submit = node('button', 'primary-button', t('search')); submit.type = 'submit';
    form.append(input, submit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const value = input.value.trim();
      if (starting && Core.address(value, location.href).type === 'url') navigateInput(value, tab.id);
      else performSearch(tab.id, value, mode, region);
    });
    const controls = node('div', 'search-preferences');
    const segments = node('div', 'segments'); segments.setAttribute('role', 'group'); segments.setAttribute('aria-label', t('search'));
    ['web', 'assistant'].forEach(kind => {
      const option = button(kind, () => {
        mode = kind; prefs.mode = kind; label.hidden = kind === 'web'; persist();
        if (!starting && query) performSearch(tab.id, query, mode, region, true);
        else { segments.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('selected', (i === 0 ? 'web' : 'assistant') === kind); b.setAttribute('aria-pressed', String((i === 0 ? 'web' : 'assistant') === kind)); }); }
      });
      option.className = mode === kind ? 'selected' : ''; option.setAttribute('aria-pressed', String(mode === kind)); segments.append(option);
    });
    const label = node('label', 'region-label', t('region'));
    label.hidden = mode === 'web';
    const select = node('select'); select.setAttribute('aria-label', t('region'));
    ['cn', 'global', 'jp', 'us'].forEach(code => { const option = node('option', '', t(code)); option.value = code; option.selected = code === region; select.append(option); });
    select.addEventListener('change', () => { region = select.value; prefs.region = region; persist(); if (!starting && query) performSearch(tab.id, query, mode, region, true); });
    label.append(select); controls.append(segments, label); section.append(form, controls);
    return section;
  }
  function siteLetter(url, title) {
    let letter = 'D';
    try { letter = new URL(url).hostname.replace(/^www\./, '').charAt(0).toUpperCase(); } catch (_) { letter = String(title || 'D').charAt(0); }
    return node('span', 'site-letter', letter);
  }
  function startPage(tab, view) {
    const page = node('div', 'start-page');
    if (tab.private) page.append(privacyNote());
    const hero = node('section', 'hero'); const brand = node('div', 'hero-brand');
    const logo = node('img'); logo.src = 'assets/icons/dreama.png'; logo.alt = '';
    brand.append(logo, node('strong', '', 'Dreama')); hero.append(brand, node('h1', '', t('welcome')), node('p', 'hint', t('welcomeHint')));
    page.append(hero, searchControls(tab, '', prefs.mode, prefs.region, true));
    page.append(node('h2', 'section-caption', t('favorites')));
    const grid = node('div', 'favorite-grid');
    store.bookmarks.slice(0, 12).forEach(item => {
      const link = node('a', 'favorite-link'); link.href = item.url;
      link.append(siteLetter(item.url, item.title), node('span', '', item.title));
      link.addEventListener('click', event => { event.preventDefault(); openStored(item, tab.id, event.ctrlKey || event.metaKey); }); grid.append(link);
      link.addEventListener('auxclick', event => { if (event.button === 1) { event.preventDefault(); openStored(item, tab.id, true); } });
      link.addEventListener('contextmenu', event => { event.preventDefault(); showLinkActions(item, tab.id); });
    });
    page.append(grid);
    if (!store.bookmarks.length) page.append(node('p', 'hint', t('noBookmarks')));
    page.append(node('p', 'hint', t('restoreHint')));
    view.content.append(page);
  }
  function errorKey(error) {
    if (error && error.code === 'rate_limited') return 'quota';
    if (error && error.code === 'service_not_configured') return 'notConfigured';
    if (error && error.code === 'request_timeout') return 'timeout';
    if (error && error.code === 'network_error') return 'errorNetwork';
    return 'searchError';
  }
  function resultList(tab, view, area, result) {
    area.replaceChildren();
    if (result.answer) {
      const card = node('section', 'answer-card'); const heading = node('h2'); heading.append(icon('ai'), document.createTextNode(t('assistant')));
      card.append(heading, node('div', 'answer-text', result.answer), node('p', 'hint', t('aiNote'))); area.append(card);
    }
    const references = result.references || [];
    if (references.length) area.append(node('h2', 'section-caption', t('verifiedSources', { count: references.length })));
    else if (view.mode === 'web') area.append(node('p', 'hint', t('noResults')));
    const rows = node('div', 'result-list'); area.append(rows);
    let page = 0;
    const pagination = node('nav', 'search-pages'); pagination.setAttribute('aria-label', t('web'));
    function showPage() {
      rows.replaceChildren(); pagination.replaceChildren();
      references.slice(page * 10, (page + 1) * 10).forEach(ref => {
        const card = node('article', 'result-card');
        const hostname = new URL(ref.url).hostname;
        const link = node('a', 'result-title', ref.title || hostname); link.href = ref.url;
        link.addEventListener('click', event => { event.preventDefault(); openUrl(ref.url, tab.id, event.ctrlKey || event.metaKey); });
        link.addEventListener('auxclick', event => { if (event.button === 1) { event.preventDefault(); openUrl(ref.url, tab.id, true); } });
        link.addEventListener('contextmenu', event => { event.preventDefault(); showLinkActions(ref, tab.id); });
        card.append(node('div', 'result-site', hostname), link, node('p', 'result-snippet', ref.snippet || ''));
        if (ref.fetchStatus) {
          let detail = t(ref.fetchStatus === 'fetched' ? 'pageFetched' : 'pageMissing');
          if (ref.fetchedAt) detail += ' · ' + new Date(ref.fetchedAt).toLocaleString(locale.locale);
          card.append(node('p', 'hint', detail));
        }
        const actions = node('div', 'result-actions'); actions.append(button('openTab', () => openUrl(ref.url, tab.id, true), null, 'plain-button small-button')); card.append(actions); rows.append(card);
      });
      const pages = Math.ceil(references.length / 10);
      if (pages > 1) for (let index = 0; index < pages; index++) {
        const b = node('button', 'plain-button small-button' + (page === index ? ' active' : ''), String(index + 1)); b.type = 'button'; b.setAttribute('aria-label', t('web') + ' ' + (index + 1));
        b.addEventListener('click', () => { page = index; showPage(); }); pagination.append(b);
      }
    }
    showPage(); area.append(pagination);
  }
  function searchPage(tab, view, reuse) {
    const params = new URL(tab.url).searchParams;
    const query = params.get('q') || '';
    const mode = params.get('source') === 'web' ? 'web' : 'assistant';
    const region = ['cn', 'global', 'jp', 'us'].includes(params.get('region')) ? params.get('region') : prefs.region;
    view.mode = mode;
    const page = node('div', 'search-page'); if (tab.private) page.append(privacyNote());
    page.append(searchControls(tab, query, mode, region));
    page.append(node('p', 'hint', t(mode === 'web' ? 'webNote' : 'aiNote')));
    const status = node('div', 'results-status'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    const results = node('div', 'search-results'); page.append(status, results); view.content.append(page);
    function fail(error) {
      status.dataset.state = 'error'; status.textContent = t(errorKey(error));
      if (mode === 'web') results.append(button('assistant', () => performSearch(tab.id, query, 'assistant', region, true)));
      else results.append(button('refreshSearch', () => render(tab.id)));
    }
    if (reuse && view.result) { status.textContent = ''; resultList(tab, view, results, view.result); return; }
    if (reuse && view.error) { fail(view.error); return; }
    view.result = null; view.error = null; view.loading = true;
    status.textContent = t(mode === 'web' ? 'searching' : 'ask');
    const controller = new AbortController(); view.controller = controller;
    const token = view.token;
    let timedOut = false;
    view.timer = setTimeout(() => { timedOut = true; controller.abort(); }, 65000);
    Search.search({ query, mode, region, private: tab.private, locale: locale.locale, signal: controller.signal }).then(result => {
      if (view.token !== token || !store.tabs.some(item => item.id === tab.id)) return;
      view.result = result; status.textContent = ''; resultList(tab, view, results, result);
    }).catch(error => {
      if (view.token !== token) return;
      if (timedOut) error = { code: 'request_timeout' };
      if (error.code === 'aborted' && !timedOut) { status.textContent = t('stop'); return; }
      view.error = { code: error.code }; fail(view.error);
    }).finally(() => {
      if (view.token !== token) return;
      clearTimeout(view.timer); view.loading = false; view.controller = null; renderChrome();
    });
  }
  function frameNote(tab) {
    const details = node('details', 'frame-info');
    details.append(node('summary', '', t('externalFrame')), node('p', '', t('blockedNote')), node('p', '', t('sameOriginNote')),
      button('pasteOpenTab', () => showPasteLink(tab.id), null, 'plain-button small-button'));
    return details;
  }
  function hookFrame(tab, view, frame) {
    try {
      const win = frame.contentWindow; const doc = win.document;
      const realUrl = Core.safeUrl(win.location.href, location.href);
      if (!realUrl || win.location.origin !== location.origin) return;
      const title = (doc.title || new URL(realUrl).hostname).slice(0, 240);
      if (realUrl !== tab.url || title !== tab.title) {
        store.navigate(tab.id, realUrl, { replace: realUrl === tab.url, title }); view.url = tab.url; renderChrome(); persist();
      }
      if (doc.documentElement.dataset.dreamaHooked) return;
      doc.documentElement.dataset.dreamaHooked = 'true';
      doc.addEventListener('click', event => {
        const link = event.target.closest && event.target.closest('a[href]');
        if (!link || link.hasAttribute('download')) return;
        const url = Core.safeUrl(link.href, location.href);
        if (!url) { event.preventDefault(); return; }
        event.preventDefault();
        const target = (link.target || (doc.querySelector('base[target]') || {}).target || '_self').toLowerCase();
        openUrl(url, tab.id, !['_self', '_parent', '_top'].includes(target) || event.ctrlKey || event.metaKey || event.shiftKey);
      }, true);
      doc.addEventListener('auxclick', event => {
        if (event.button !== 1) return;
        const link = event.target.closest && event.target.closest('a[href]');
        if (link) { event.preventDefault(); openUrl(link.href, tab.id, true); }
      }, true);
      doc.addEventListener('contextmenu', event => {
        const link = event.target.closest && event.target.closest('a[href]');
        const url = link && Core.safeUrl(link.href, location.href);
        if (url) { event.preventDefault(); showLinkActions({ url, title: link.textContent.trim() || url }, tab.id); }
      }, true);
      win.open = function (url) {
        return controlledPopup(url, tab.private, realUrl);
      };
      doc.addEventListener('submit', event => {
        const form = event.target;
        if (!form) return;
        const target = (form.target || (doc.querySelector('base[target]') || {}).target || '_self').toLowerCase();
        if (['_self', '_parent', '_top'].includes(target)) return;
        event.preventDefault();
        if ((form.method || 'get').toLowerCase() !== 'get') { toast('blockedNote'); return; }
        const url = new URL(form.action || realUrl, realUrl);
        url.search = '';
        new FormData(form).forEach((value, key) => { if (typeof value === 'string') url.searchParams.append(key, value); });
        openUrl(url.href, tab.id, true);
      }, true);
    } catch (_) { /* Cross-origin pages cannot be inspected by an ordinary web app. */ }
  }
  function webPage(tab, view) {
    view.content.classList.add('web-content');
    const loading = node('div', 'load-line'); loading.setAttribute('aria-label', t('loadingPage'));
    const frame = node('iframe', 'web-frame'); frame.name = 'dreama-' + tab.id;
    frame.title = tabTitle(tab); frame.referrerPolicy = 'no-referrer';
    // Keep popup/top navigation privileges unavailable to untrusted pages.
    frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-same-origin allow-downloads');
    frame.setAttribute('allow', 'fullscreen');
    view.frame = frame; view.loading = true;
    view.content.append(loading, frame, frameNote(tab));
    frame.addEventListener('load', () => { if (view.frame !== frame) return; loading.remove(); view.loading = false; hookFrame(tab, view, frame); renderChrome(); });
    frame.addEventListener('error', () => { loading.remove(); view.loading = false; renderChrome(); });
    frame.src = tab.url;
  }
  function renderContent(tab, view, force) {
    const reuse = !force && view.url === tab.url;
    const oldFrame = view.frame;
    if (reuse && oldFrame && view.locale !== locale.locale) {
      const oldNote = view.content.querySelector('.frame-info'); if (oldNote) oldNote.replaceWith(frameNote(tab));
      view.locale = locale.locale; return;
    }
    cancel(view); view.url = tab.url; view.locale = locale.locale; view.frame = null;
    view.content.replaceChildren(); view.content.className = 'tab-content';
    if (tab.url === Core.NEW_TAB) startPage(tab, view);
    else if (tab.url.startsWith('dreama:search')) searchPage(tab, view, reuse);
    else webPage(tab, view);
  }
  function openSheet(kind) {
    sheetKind = kind;
    if (kind === 'overview') renderOverview();
    else if (kind === 'library') renderLibrary();
    else renderSettings();
    if (!$('sheet').open) $('sheet').showModal();
  }
  function closeSheet() { $('sheet').close(); sheetKind = ''; }
  function showPasteLink(id = store.activeId) {
    sheetKind = 'paste-link'; $('sheet-title').textContent = t('pasteOpenTab');
    const form = node('form', 'search-form');
    const input = node('input'); input.type = 'text'; input.autocomplete = 'off'; input.spellcheck = false;
    input.placeholder = t('pasteAddress'); input.setAttribute('aria-label', t('pasteAddress')); input.maxLength = 8192;
    const submit = node('button', 'primary-button', t('openTab')); submit.type = 'submit'; form.append(input, submit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const parsed = Core.address(input.value, location.href);
      if (parsed.type !== 'url') { toast('unsafe'); input.focus(); return; }
      openUrl(parsed.value, id, true); closeSheet();
    });
    $('sheet-content').replaceChildren(node('p', 'settings-note', t('pasteHint')), form);
    if (!$('sheet').open) $('sheet').showModal(); input.focus();
  }
  function showPageTools(id = store.activeId) {
    const tab = store.tabs.find(item => item.id === id); if (!tab) return;
    sheetKind = 'page-tools'; $('sheet-title').textContent = t('pageTools');
    const tools = node('div', 'toolbar-group'); tools.append(button('pasteOpenTab', () => showPasteLink(id)));
    const url = Core.safeUrl(tab.url, location.href);
    if (url) {
      tools.append(button('openTab', () => { openUrl(url, id, true); closeSheet(); }));
      tools.append(button('copyLink', () => {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(() => toast('copied'), () => toast('copyFailed'));
        else toast('copyFailed');
      }));
    }
    tools.append(button('closeTab', () => { closeTab(id); closeSheet(); }));
    $('sheet-content').replaceChildren(node('p', 'settings-note', url || tabTitle(tab)), tools, node('p', 'hint', t('pasteHint')));
    if (!$('sheet').open) $('sheet').showModal();
  }
  function showLinkActions(item, id) {
    sheetKind = 'link'; $('sheet-title').textContent = item.title || t('openTab');
    $('sheet-content').replaceChildren(node('p', 'settings-note', item.url));
    const actions = node('div', 'toolbar-group');
    actions.append(button('go', () => openStored(item, id)), button('openTab', () => openStored(item, id, true)), button('copyLink', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(item.url).then(() => toast('copied'), () => toast('copyFailed'));
      else toast('copyFailed');
    }));
    $('sheet-content').append(actions); if (!$('sheet').open) $('sheet').showModal();
  }
  function renderOverview() {
    $('sheet-title').textContent = t('overview'); $('sheet-content').replaceChildren();
    const tools = node('div', 'sheet-toolbar'); const groups = node('div', 'segments');
    [false, true].forEach(mode => {
      const b = button(mode ? 'private' : 'normal', () => { store.setPrivateMode(mode); render(); renderOverview(); }); b.className = store.privateMode === mode ? 'selected' : ''; b.setAttribute('aria-pressed', String(store.privateMode === mode)); groups.append(b);
    });
    const actions = node('div', 'toolbar-group');
    actions.append(button(prefs.layout === 'grid' ? 'list' : 'grid', () => { prefs.layout = prefs.layout === 'grid' ? 'list' : 'grid'; persist(); renderOverview(); }, 'grid'));
    actions.append(button('newTab', () => { newTab(); closeSheet(); }, 'plus'));
    actions.append(button('split', () => { toggleSplit(); closeSheet(); }, 'split'));
    actions.append(button('newWindow', newWindow, 'window'), button('desktopTasks', desktopTasks, 'grid'));
    tools.append(groups, actions); $('sheet-content').append(tools, node('p', 'hint', t('arrange')));
    if (store.privateMode) $('sheet-content').append(privacyNote());
    const grid = node('div', 'tab-grid' + (prefs.layout === 'list' ? ' as-list' : ''));
    store.tabs.filter(tab => tab.private === store.privateMode).forEach(tab => {
      const card = node('article', 'tab-card' + (tab.id === store.activeId ? ' selected' : '')); card.draggable = true; card.dataset.tabId = tab.id;
      card.addEventListener('dragstart', event => { dragId = tab.id; event.dataTransfer.setData('text/plain', tab.id); });
      card.addEventListener('dragover', event => { event.preventDefault(); card.classList.add('drag-over'); });
      card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
      card.addEventListener('drop', event => {
        event.preventDefault(); const id = event.dataTransfer.getData('text/plain') || dragId;
        const from = store.tabs.findIndex(item => item.id === id); const to = store.tabs.findIndex(item => item.id === tab.id);
        if (from >= 0 && store.tabs[from].private === tab.private) { store.move(id, to - from); render(); renderOverview(); }
      });
      const preview = button('tabs', () => { store.activate(tab.id); render(); closeSheet(); }); preview.className = 'preview'; preview.replaceChildren(siteLetter(tab.url, tab.title), node('strong', '', tabTitle(tab)), node('small', '', displayUrl(tab) || t('home')));
      const controls = node('div', 'card-controls'); const move = node('div', 'toolbar-group');
      move.append(button('moveLeft', () => { store.move(tab.id, -1); render(); renderOverview(); }, 'back'), button('moveRight', () => { store.move(tab.id, 1); render(); renderOverview(); }, 'forward'));
      if (tab.id !== store.activeId) controls.append(button('pinSplit', () => { store.setSecondary(tab.id); render(); closeSheet(); }, null, 'plain-button small-button'));
      else controls.append(node('span'));
      move.append(button('closeTab', () => closeTab(tab.id), 'close')); controls.append(move); card.append(preview, controls); grid.append(card);
    });
    $('sheet-content').append(grid);
  }
  function openStored(item, id = store.activeId, inNewTab = false) {
    if (item.url.startsWith('dreama:search')) {
      if (inNewTab) newTab(item.url);
      else { store.navigate(id, item.url, { title: item.title }); render(); }
    } else openUrl(item.url, id, inNewTab);
    if ($('sheet').open) closeSheet();
  }
  function renderLibrary() {
    $('sheet-title').textContent = t(libraryKind); $('sheet-content').replaceChildren();
    const tools = node('div', 'sheet-toolbar'); const groups = node('div', 'segments');
    ['bookmarks', 'history'].forEach(kind => { const b = button(kind, () => { libraryKind = kind; renderLibrary(); }); b.className = libraryKind === kind ? 'selected' : ''; groups.append(b); });
    tools.append(groups);
    if (libraryKind === 'history') tools.append(button('clearHistory', () => {
      $('sheet-content').replaceChildren(node('p', 'settings-note', t('confirmClear')), button('clearHistory', () => { store.state.history = []; persist(); renderLibrary(); toast('historyCleared'); }), button('close', renderLibrary));
    }));
    const filter = node('input', 'library-filter'); filter.type = 'search'; filter.placeholder = t('search'); filter.setAttribute('aria-label', t('search')); filter.autocomplete = 'off';
    const list = node('div'); $('sheet-content').append(tools, filter, list);
    function rows() {
      list.replaceChildren();
      const value = filter.value.toLocaleLowerCase();
      const items = store[libraryKind].filter(item => (item.title + ' ' + item.url).toLocaleLowerCase().includes(value));
      if (!items.length) list.append(node('div', 'empty', t(libraryKind === 'history' ? 'emptyHistory' : 'emptyBookmarks')));
      items.forEach(item => {
        const row = node('div', 'library-row'); const link = node('a', 'library-link');
        link.href = item.url.startsWith('dreama:') ? '#' : item.url;
        link.append(node('strong', '', item.title), node('small', '', item.url.startsWith('dreama:') ? new URL(item.url).searchParams.get('q') : item.url));
        link.addEventListener('click', event => { event.preventDefault(); openStored(item, store.activeId, event.ctrlKey || event.metaKey); });
        link.addEventListener('auxclick', event => { if (event.button === 1) { event.preventDefault(); openStored(item, store.activeId, true); } });
        link.addEventListener('contextmenu', event => { event.preventDefault(); showLinkActions(item, store.activeId); });
        row.append(siteLetter(item.url, item.title), link);
        if (libraryKind === 'bookmarks') row.append(button('rename', () => {
          const input = node('input'); input.value = item.title; input.maxLength = 240; input.setAttribute('aria-label', t('rename')); link.replaceWith(input);
          const save = button('done', () => { item.title = input.value.trim().slice(0, 240) || item.title; persist(); rows(); }); row.append(save); input.focus(); input.select();
        }, null, 'plain-button small-button'));
        row.append(button('remove', () => { store.state[libraryKind] = store[libraryKind].filter(entry => entry !== item); persist(); rows(); renderChrome(); }, 'close')); list.append(row);
      });
    }
    filter.addEventListener('input', rows); rows();
  }
  function renderSettings() {
    $('sheet-title').textContent = t('settings'); $('sheet-content').replaceChildren();
    const langRow = node('label', 'settings-row', t('language')); const langSelect = node('select'); langSelect.setAttribute('aria-label', t('language'));
    [['zh-CN', '简体中文'], ['zh-TW', '繁體中文'], ['en', 'English'], ['ja', '日本語']].forEach(([code, name]) => { const option = node('option', '', name); option.value = code; option.selected = locale.locale === code; langSelect.append(option); });
    langSelect.addEventListener('change', () => { prefs.language = langSelect.value; locale = window.DreamaI18n.create(prefs.language); render(); renderSettings(); }); langRow.append(langSelect);
    const privacy = node('div', 'settings-row', t('private')); privacy.append(button(store.privateMode ? 'normal' : 'private', () => { store.setPrivateMode(!store.privateMode); render(); renderSettings(); }));
    const tools = node('div', 'sheet-toolbar'); tools.append(button('newWindow', newWindow, 'window'), button('desktopTasks', desktopTasks, 'grid'), button('copyLink', copyLink, 'copy'));
    $('sheet-content').append(langRow, privacy, node('p', 'settings-note', t('privateNote')), node('h3', 'section-caption', t('arrange')), tools, node('p', 'settings-note', t('blockedNote')), node('p', 'settings-note', t('sameOriginNote')), node('p', 'settings-note', t('webNote')), node('p', 'settings-note', t('aiNote')));
  }
  function toggleSplit() {
    if (store.secondaryId) { store.setSecondary(null); render(); return; }
    const current = active(); let other = store.tabs.find(tab => tab.id !== current.id && tab.private === current.private);
    if (!other) { other = store.addTab({ private: current.private }); if (!other) { toast('tabLimit'); return; } store.activate(current.id); }
    store.setSecondary(other.id); render();
  }
  function desktopTasks() {
    try { if (parent !== window && parent.WebWindows && parent.WebWindows.taskView && typeof parent.WebWindows.taskView.open === 'function') { parent.WebWindows.taskView.open(); closeSheet(); return; } } catch (_) {}
    toast('noDesktop');
  }
  function newWindow() {
    try {
      if (parent !== window && parent.WebWindows && parent.WebWindows.apps && typeof parent.WebWindows.apps.launch === 'function') {
        const id = 'dreama-' + Date.now().toString(36); const url = new URL('dreama.html', location.href); url.searchParams.set('window', id);
        const result = parent.WebWindows.apps.launch('com.aryansoft.webwindows.dreama', { instanceId: id, title: 'Dreama', url: url.href });
        if (result && typeof result.catch === 'function') result.catch(() => toast('noDesktop'));
        closeSheet(); return;
      }
    } catch (_) {}
    toast('noDesktop');
  }
  function copyLink() {
    const value = displayUrl(active());
    if (!value) return;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(value).then(() => toast('copied'), () => toast('copyFailed'));
    else { $('address').focus(); $('address').select(); toast('copyFailed'); }
  }
  function stopOrReload() {
    const view = views.get(store.activeId);
    if (view && view.loading) {
      cancel(view);
      if (view.frame) { view.frame.remove(); view.frame = null; view.content.replaceChildren(node('p', 'empty', t('stop')), button('reload', () => render(store.activeId))); }
      else { const status = view.content.querySelector('.results-status'); if (status) status.textContent = t('stop'); }
      renderChrome(); return;
    }
    render(store.activeId);
  }
  const actions = {
    'new-tab': () => newTab(), 'page-tools': () => showPageTools(), home: () => { store.navigate(store.activeId, Core.NEW_TAB); render(); },
    back: () => { store.back(store.activeId); render(); }, forward: () => { store.forward(store.activeId); render(); }, reload: stopOrReload,
    bookmark: () => { const tab = active(); if (tab.url === Core.NEW_TAB) return; const saved = store.toggleBookmark(tab); renderChrome(); persist(); toast(saved ? 'addedBookmark' : 'removedBookmark'); },
    library: () => openSheet('library'), overview: () => openSheet('overview'), settings: () => openSheet('settings'), split: toggleSplit, 'close-sheet': closeSheet
  };
  document.addEventListener('click', event => { const target = event.target.closest('[data-action]'); if (target && actions[target.dataset.action]) { event.preventDefault(); actions[target.dataset.action](); } });
  $('address-form').addEventListener('submit', event => { event.preventDefault(); navigateInput($('address').value); $('address').blur(); });
  $('address').addEventListener('focus', event => event.target.select());
  $('sheet').addEventListener('click', event => { if (event.target !== $('sheet')) return; const rect = $('sheet').getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeSheet(); });
  $('sheet').addEventListener('close', () => { sheetKind = ''; $('sheet-content').replaceChildren(); });
  document.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    if (key === 'l') { event.preventDefault(); $('address').focus(); $('address').select(); }
    if (key === 't' && !event.shiftKey) { event.preventDefault(); newTab(); }
    if (key === 'w') { event.preventDefault(); closeTab(store.activeId); }
    if (key === 't' && event.shiftKey && closedTabs.length) { event.preventDefault(); const item = closedTabs.shift(); const tab = store.addTab({ url: item.url, title: item.title, private: false }); if (tab) { tab.entries = item.entries; tab.index = item.index; render(); } }
  });
  // Dreama's own scripts and controlled links always open inside its tab model.
  window.open = function (url) { return controlledPopup(url, store.privateMode); };
  window.addEventListener('beforeunload', persist);
  window.addEventListener('storage', event => {
    if (event.key === LIBRARY_KEY) {
      const data = read(localCache, LIBRARY_KEY) || {}; const clean = Core.createStore({ base: location.href }); clean.restore(data);
      store.state.bookmarks = clean.bookmarks; store.state.history = clean.history; renderChrome();
      if ($('sheet').open && sheetKind === 'library') renderLibrary();
    }
    if (event.key === 'lang' && !prefs.language) { locale = window.DreamaI18n.create(event.newValue); render(); }
  });
  const saved = read(sessionCache, SESSION_KEY) || (instance === 'main' ? read(localCache, LAST_KEY) : null);
  const library = read(localCache, LIBRARY_KEY);
  store.restore(Object.assign({}, saved || {}, library || {}));
  render();
})();
