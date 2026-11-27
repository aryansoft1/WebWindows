(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.DreamaCore = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  const LIMITS = Object.freeze({ tabs: 40, history: 200, bookmarks: 200, entries: 200 });
  const DEFAULT_BASE = "https://www.y0.hk/dreama.html";
  const NEW_TAB = "about:newtab";

  function cleanText(value, limit) {
    return String(value == null ? "" : value).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, limit);
  }

  function baseUrl(value) {
    try {
      const parsed = new URL(value || DEFAULT_BASE, DEFAULT_BASE);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed;
    } catch (_) {}
    return new URL(DEFAULT_BASE);
  }

  function normalizedPath(value) {
    try { return decodeURIComponent(value).replace(/\/+$/, "").toLowerCase(); }
    catch (_) { return value.replace(/\/+$/, "").toLowerCase(); }
  }

  function safeUrl(value, base) {
    if (typeof value !== "string" || value.length > 8192 || /[\u0000-\u001f\u007f]/.test(value)) return "";
    try {
      const origin = baseUrl(base);
      const url = new URL(value.trim(), origin);
      if (!["https:", "http:"].includes(url.protocol) || !url.hostname || url.username || url.password) return "";
      const path = normalizedPath(url.pathname);
      const ownPath = normalizedPath(origin.pathname);
      const targetHost = url.hostname.toLowerCase().replace(/\.$/, "");
      const ownHost = origin.hostname.toLowerCase().replace(/\.$/, "");
      const ownAlias = ["y0.hk", "www.y0.hk"].includes(targetHost) && ["y0.hk", "www.y0.hk"].includes(ownHost);
      if ((targetHost === ownHost || ownAlias) && (path === ownPath || /(?:^|\/)dreama\.html$/.test(path))) return "";
      return url.href;
    } catch (_) { return ""; }
  }

  function address(value, base) {
    const input = typeof value === "string" ? value.trim() : "";
    if (!input) return { type: "empty", value: "" };
    const explicit = /^https?:\/\//i.test(input);
    const relative = /^(?:\/|\.\.?\/)/.test(input);
    const host = !/\s/.test(input) && /^(?:localhost|(?:[^./:@?#\s]+\.)+[^./:@?#\s]{2,}|(?:\d{1,3}\.){3}\d{1,3})(?::\d+)?(?:[/?#].*)?$/i.test(input);
    if (explicit || relative || host) {
      const url = safeUrl(explicit || relative ? input : "https://" + input, base);
      if (url) return { type: "url", value: url };
    }
    return { type: "search", value: cleanText(input, 2000) };
  }

  function navigationUrl(value, base) {
    if (value === NEW_TAB) return NEW_TAB;
    if (typeof value === "string" && value.startsWith("dreama:search")) {
      try {
        const parsed = new URL(value);
        if (parsed.protocol !== "dreama:" || parsed.pathname !== "search" || parsed.host || parsed.hash) return "";
        const query = new URLSearchParams();
        query.set("q", cleanText(parsed.searchParams.get("q"), 2000));
        ["provider", "region", "lang", "source"].forEach(function (name) {
          const item = cleanText(parsed.searchParams.get(name), 40);
          if (item && /^[a-z0-9_-]+$/i.test(item)) query.set(name, item);
        });
        return "dreama:search?" + query.toString();
      } catch (_) { return ""; }
    }
    return safeUrl(value, base);
  }

  function titleFor(url, value) {
    const supplied = cleanText(value, 240);
    if (supplied) return supplied;
    if (url === NEW_TAB) return "Dreama";
    if (url.startsWith("dreama:search")) {
      const query = new URL(url).searchParams.get("q");
      return query ? query.slice(0, 100) + " · Dreama" : "Dreama";
    }
    try { return new URL(url).hostname; } catch (_) { return "Dreama"; }
  }

  function createStore(options) {
    options = options || {};
    const base = options.base || DEFAULT_BASE;
    const clock = typeof options.now === "function" ? options.now : Date.now;
    let serial = 0;
    const state = { tabs: [], activeId: null, secondaryId: null, privateMode: false, bookmarks: [], history: [] };

    function time() {
      try { const value = Number(clock()); return Number.isFinite(value) ? value : Date.now(); }
      catch (_) { return Date.now(); }
    }

    function newId() {
      let id;
      do { id = "tab-" + Math.max(0, time()).toString(36) + "-" + (++serial).toString(36); }
      while (state.tabs.some(function (tab) { return tab.id === id; }));
      return id;
    }
    function tabById(id) { return state.tabs.find(function (tab) { return tab.id === id; }) || null; }
    function setCurrent(tab) {
      const entry = tab.entries[tab.index];
      tab.url = entry.url;
      tab.title = entry.title;
      return tab;
    }

    function recordHistory(value) {
      const url = navigationUrl(value && value.url, base);
      if (!url || url === NEW_TAB || value.private === true) return false;
      state.history = state.history.filter(function (item) { return item.url !== url; });
      state.history.unshift({ url: url, title: titleFor(url, value.title), visitedAt: time() });
      state.history = state.history.slice(0, LIMITS.history);
      return true;
    }

    function addTab(value) {
      value = value || {};
      if (state.tabs.length >= LIMITS.tabs) return null;
      const url = navigationUrl(value.url == null ? NEW_TAB : value.url, base);
      if (!url) return null;
      const title = titleFor(url, value.title);
      const tab = {
        id: newId(), private: typeof value.private === "boolean" ? value.private : state.privateMode,
        url: url, title: title, entries: [{ url: url, title: title }], index: 0
      };
      state.tabs.push(tab);
      activate(tab.id);
      if (!tab.private) recordHistory(tab);
      return tab;
    }

    function activate(id) {
      const tab = tabById(id);
      if (!tab) return false;
      const previous = tabById(state.activeId);
      if (state.secondaryId === id) state.secondaryId = previous && previous.private === tab.private ? previous.id : null;
      state.activeId = id;
      state.privateMode = tab.private;
      const secondary = tabById(state.secondaryId);
      if (!secondary || secondary.private !== tab.private || secondary.id === id) state.secondaryId = null;
      return true;
    }

    function close(id) {
      const index = state.tabs.findIndex(function (tab) { return tab.id === id; });
      if (index < 0) return false;
      const removed = state.tabs[index];
      state.tabs.splice(index, 1);
      if (state.secondaryId === id) state.secondaryId = null;
      if (!state.tabs.length) {
        state.activeId = null;
        state.privateMode = false;
        addTab({ url: NEW_TAB, private: false });
      } else if (state.activeId === id) {
        const sameGroup = state.tabs.filter(function (tab) { return tab.private === removed.private; });
        const candidate = sameGroup[sameGroup.length - 1] || state.tabs[Math.min(index, state.tabs.length - 1)];
        activate(candidate.id);
      }
      return true;
    }

    function navigate(id, value, navigationOptions) {
      const tab = tabById(id);
      const url = navigationUrl(value, base);
      if (!tab || !url) return null;
      const nav = navigationOptions || {};
      const entry = { url: url, title: titleFor(url, nav.title) };
      if (nav.replace || tab.url === url) {
        tab.entries[tab.index] = entry;
      } else {
        tab.entries = tab.entries.slice(0, tab.index + 1);
        tab.entries.push(entry);
        if (tab.entries.length > LIMITS.entries) tab.entries.shift();
        tab.index = tab.entries.length - 1;
      }
      setCurrent(tab);
      if (!tab.private) recordHistory(tab);
      return tab;
    }

    function back(id) {
      const tab = tabById(id);
      if (!tab || tab.index <= 0) return null;
      tab.index -= 1;
      return setCurrent(tab);
    }

    function forward(id) {
      const tab = tabById(id);
      if (!tab || tab.index >= tab.entries.length - 1) return null;
      tab.index += 1;
      return setCurrent(tab);
    }

    function move(id, delta) {
      const from = state.tabs.findIndex(function (tab) { return tab.id === id; });
      if (from < 0 || !Number.isFinite(Number(delta))) return false;
      const to = Math.max(0, Math.min(state.tabs.length - 1, from + Math.trunc(Number(delta))));
      if (to === from) return false;
      state.tabs.splice(to, 0, state.tabs.splice(from, 1)[0]);
      return true;
    }

    function toggleBookmark(value) {
      const url = navigationUrl(value && value.url, base);
      if (!url || url === NEW_TAB) return false;
      const index = state.bookmarks.findIndex(function (item) { return item.url === url; });
      if (index >= 0) { state.bookmarks.splice(index, 1); return false; }
      state.bookmarks.unshift({ url: url, title: titleFor(url, value.title), createdAt: time() });
      state.bookmarks = state.bookmarks.slice(0, LIMITS.bookmarks);
      return true;
    }

    function addHistory(value) {
      const active = tabById(state.activeId);
      if (!value || value.private === true || active && active.private) return false;
      return recordHistory(value);
    }

    function setSecondary(id) {
      if (id == null) { state.secondaryId = null; return true; }
      const tab = tabById(id);
      const active = tabById(state.activeId);
      if (!tab || !active || id === active.id || tab.private !== active.private) return false;
      state.secondaryId = id;
      return true;
    }

    function setPrivateMode(value) {
      const mode = value === true;
      const active = tabById(state.activeId);
      if (active && active.private === mode) return true;
      const tab = state.tabs.find(function (item) { return item.private === mode; });
      return tab ? activate(tab.id) : Boolean(addTab({ url: NEW_TAB, private: mode }));
    }

    function restoredItems(items, timestampName) {
      const result = [];
      const seen = new Set();
      (Array.isArray(items) ? items : []).slice(0, LIMITS.history).forEach(function (item) {
        if (!item || item.private === true) return;
        const url = navigationUrl(item.url, base);
        if (!url || url === NEW_TAB || seen.has(url)) return;
        seen.add(url);
        const restored = { url: url, title: titleFor(url, item.title) };
        restored[timestampName] = Number.isFinite(Number(item[timestampName])) ? Number(item[timestampName]) : time();
        result.push(restored);
      });
      return result;
    }

    function restore(value) {
      const saved = value && typeof value === "object" ? value : {};
      state.tabs = [];
      const seen = new Set();
      (Array.isArray(saved.tabs) ? saved.tabs : []).slice(0, LIMITS.tabs).forEach(function (item) {
        if (!item || item.private === true) return;
        const entries = [];
        let current = 0;
        (Array.isArray(item.entries) ? item.entries : []).slice(0, LIMITS.entries).forEach(function (entry, index) {
          const url = navigationUrl(entry && entry.url, base);
          if (!url) return;
          entries.push({ url: url, title: titleFor(url, entry.title) });
          if (index <= Number(item.index)) current = entries.length - 1;
        });
        if (!entries.length) {
          const url = navigationUrl(item.url, base);
          if (!url) return;
          entries.push({ url: url, title: titleFor(url, item.title) });
        }
        let id = typeof item.id === "string" && /^[a-z0-9_-]{1,100}$/i.test(item.id) ? item.id : newId();
        while (seen.has(id)) id = newId();
        seen.add(id);
        const tab = { id: id, private: false, entries: entries, index: Math.min(current, entries.length - 1) };
        setCurrent(tab);
        state.tabs.push(tab);
      });
      state.activeId = state.tabs.some(function (tab) { return tab.id === saved.activeId; }) ? saved.activeId : state.tabs[0]?.id || null;
      state.secondaryId = saved.secondaryId !== state.activeId && state.tabs.some(function (tab) { return tab.id === saved.secondaryId; }) ? saved.secondaryId : null;
      state.privateMode = false;
      state.bookmarks = restoredItems(saved.bookmarks, "createdAt");
      state.history = restoredItems(saved.history, "visitedAt");
      if (!state.tabs.length) addTab({ url: NEW_TAB, private: false });
      return state;
    }

    function snapshot() {
      const tabs = state.tabs.filter(function (tab) { return !tab.private; });
      const activeId = tabs.some(function (tab) { return tab.id === state.activeId; }) ? state.activeId : tabs[0]?.id || null;
      const secondaryId = tabs.some(function (tab) { return tab.id === state.secondaryId; }) && state.secondaryId !== activeId ? state.secondaryId : null;
      return JSON.parse(JSON.stringify({
        version: 1, tabs: tabs, activeId: activeId, secondaryId: secondaryId, privateMode: false,
        bookmarks: state.bookmarks.filter(function (item) { return item.private !== true; }),
        history: state.history.filter(function (item) { return item.private !== true; })
      }));
    }

    const store = {
      state: state, addTab: addTab, activate: activate, close: close, navigate: navigate, back: back,
      forward: forward, move: move, toggleBookmark: toggleBookmark, addHistory: addHistory,
      setSecondary: setSecondary, setPrivateMode: setPrivateMode, restore: restore, snapshot: snapshot
    };
    ["tabs", "activeId", "secondaryId", "privateMode", "bookmarks", "history"].forEach(function (key) {
      Object.defineProperty(store, key, { enumerable: true, get: function () { return state[key]; } });
    });
    return store;
  }

  return Object.freeze({ safeUrl: safeUrl, address: address, createStore: createStore, limits: LIMITS, NEW_TAB: NEW_TAB });
});
