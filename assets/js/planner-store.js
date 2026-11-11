(function (host) {
  'use strict';
  var namespace = host.WebWindows = host.WebWindows || {};
  var VERSION = 1;
  var formatterCache = new Map();

  function failure(code, message) {
    var error = new Error(message || code);
    error.code = code;
    return error;
  }

  function asTime(value) {
    var result = typeof value === 'number' ? value : new Date(value).getTime();
    if (!Number.isFinite(result)) throw failure('invalid-time');
    return result;
  }

  function utc(parts) {
    var date = new Date(0);
    date.setUTCFullYear(parts.year, parts.month - 1, parts.day);
    date.setUTCHours(parts.hour || 0, parts.minute || 0, parts.second || 0, 0);
    return date.getTime();
  }

  function localParts(at, timeZone) {
    var zone = timeZone || 'UTC';
    if (!formatterCache.has(zone)) formatterCache.set(zone, new Intl.DateTimeFormat('en-CA', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }));
    var parts = {};
    formatterCache.get(zone).formatToParts(new Date(asTime(at))).forEach(function (part) {
      if (part.type !== 'literal') parts[part.type] = Number(part.value);
    });
    return parts;
  }

  function dateKey(at, timeZone) {
    var parts = localParts(at, timeZone);
    return String(parts.year).padStart(4, '0') + '-' + String(parts.month).padStart(2, '0') + '-' + String(parts.day).padStart(2, '0');
  }

  function resolveLocal(date, time, timeZone) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date));
    var clock = /^(\d{2}):(\d{2})$/.exec(String(time));
    if (!match || !clock) return { kind: 'invalid', instants: [] };
    var target = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]), hour: Number(clock[1]), minute: Number(clock[2]), second: 0 };
    if (target.year < 1 || target.month < 1 || target.month > 12 || target.day < 1 || target.day > 31 || target.hour > 23 || target.minute > 59) return { kind: 'invalid', instants: [] };
    var approximate = utc(target), roundtrip = new Date(approximate);
    if (roundtrip.getUTCFullYear() !== target.year || roundtrip.getUTCMonth() + 1 !== target.month || roundtrip.getUTCDate() !== target.day) return { kind: 'invalid', instants: [] };
    try {
      var offsets = new Set();
      for (var hour = -36; hour <= 36; hour += 6) {
        var probe = approximate + hour * 3600000;
        offsets.add(utc(localParts(probe, timeZone)) - probe);
      }
      var instants = [];
      offsets.forEach(function (offset) {
        var candidate = approximate - offset, parts = localParts(candidate, timeZone);
        if (['year', 'month', 'day', 'hour', 'minute', 'second'].every(function (key) { return parts[key] === target[key]; })) instants.push(new Date(candidate).toISOString());
      });
      instants.sort();
      return { kind: instants.length === 1 ? 'unique' : instants.length > 1 ? 'ambiguous' : 'invalid', instants: instants };
    } catch (_) { return { kind: 'invalid', instants: [] }; }
  }

  function copy(value) { return JSON.parse(JSON.stringify(value)); }

  function normalizeEvent(value, old, timestamp) {
    if (!value || typeof value !== 'object') throw failure('invalid-event');
    var title = String(value.title || '').trim();
    var start = asTime(value.startAt), end = asTime(value.endAt);
    var lead = value.reminderMinutesBefore;
    if (!title || title.length > 200 || end <= start || (lead != null && (!Number.isInteger(lead) || lead < 0 || lead > 10080))) throw failure('invalid-event');
    var zone = String(value.timeZone || 'UTC');
    try { localParts(start, zone); } catch (_) { throw failure('invalid-time-zone'); }
    var id = old ? old.id : value.id || ('event-' + (host.crypto && host.crypto.randomUUID ? host.crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)));
    if (!/^[a-zA-Z0-9_-]{1,150}$/.test(id)) throw failure('invalid-event');
    return {
      id: id, title: title, startAt: new Date(start).toISOString(), endAt: new Date(end).toISOString(),
      timeZone: zone, reminderMinutesBefore: lead == null ? null : lead,
      note: String(value.note || '').slice(0, 4000),
      createdAt: old ? old.createdAt : new Date(timestamp).toISOString(),
      updatedAt: new Date(timestamp).toISOString(), revision: old ? old.revision + 1 : 1
    };
  }

  function createStore(options) {
    options = options || {};
    var scope = encodeURIComponent(String(options.scope || 'guest').slice(0, 200));
    var base = 'webwindows.planner.';
    var keys = {
      events: base + 'events.v1:' + scope,
      reminders: base + 'reminders.v1:' + scope,
      preferences: base + 'preferences.v1:' + scope
    };
    var storage;
    try { storage = options.storage || host.localStorage; } catch (_) {}
    var now = options.now || Date.now;
    var setTimer = options.setTimeout || host.setTimeout && host.setTimeout.bind(host);
    var clearTimer = options.clearTimeout || host.clearTimeout && host.clearTimeout.bind(host);
    var listeners = new Set(), running = false, timer = null, checking = null, error = null, databasePromise = null, generation = 0;
    var target = options.eventTarget || host;
    var document = options.document || host.document;
    var locks = options.locks || host.navigator && host.navigator.locks;
    var indexedDB = options.indexedDB || host.indexedDB;

    function report(problem) {
      error = problem;
      if (typeof options.onError === 'function') options.onError(problem);
    }

    function read(key, empty) {
      if (!storage) throw failure('storage-unavailable');
      var raw;
      try { raw = storage.getItem(key); } catch (_) { throw failure('storage-unavailable'); }
      if (raw == null) return copy(empty);
      try {
        var parsed = JSON.parse(raw);
        if (!parsed || parsed.version !== VERSION || typeof parsed !== 'object') throw new Error();
        return parsed;
      } catch (_) { throw failure('corrupt-storage'); }
    }

    function write(key, value) {
      try { storage.setItem(key, JSON.stringify(value)); }
      catch (_) { throw failure('storage-unavailable'); }
    }

    function eventEnvelope() {
      var data = read(keys.events, { version: VERSION, events: [] });
      if (!Array.isArray(data.events)) throw failure('corrupt-storage');
      var ids = new Set();
      data.events.forEach(function (event) {
        try {
          if (!event || typeof event.id !== 'string' || !event.id || !Number.isFinite(Date.parse(event.createdAt)) || !Number.isFinite(Date.parse(event.updatedAt))) throw new Error();
          normalizeEvent(event, null, now());
          if (!Number.isInteger(event.revision) || event.revision < 1 || ids.has(event.id)) throw new Error();
          ids.add(event.id);
        } catch (_) { throw failure('corrupt-storage'); }
      });
      return data;
    }

    function reminders() {
      var data = read(keys.reminders, { version: VERSION, records: {} });
      if (!data.records || typeof data.records !== 'object' || Array.isArray(data.records)) throw failure('corrupt-storage');
      Object.keys(data.records).forEach(function (key) {
        var record = data.records[key];
        if (!record || typeof record !== 'object' || !Number.isInteger(record.sequence) || record.sequence < 0 ||
            (record.snoozedUntil != null && !Number.isFinite(record.snoozedUntil)) ||
            (record.deliveredSequence != null && (!Number.isInteger(record.deliveredSequence) || record.deliveredSequence < 0)) ||
            (record.dismissed != null && typeof record.dismissed !== 'boolean')) throw failure('corrupt-storage');
      });
      return data;
    }

    function getPreferences() {
      var data = read(keys.preferences, { version: VERSION, enabled: true, sound: false });
      if (typeof data.enabled !== 'boolean' || typeof data.sound !== 'boolean') throw failure('corrupt-storage');
      return { enabled: data.enabled !== false, sound: data.sound === true };
    }

    function notify() {
      listeners.forEach(function (listener) { try { listener(); } catch (_) {} });
      if (typeof target.dispatchEvent === 'function' && typeof host.CustomEvent === 'function') target.dispatchEvent(new host.CustomEvent('webwindows:planner-changed', { detail: { scope: scope } }));
      if (running) schedule();
    }

    function token(event) { return event.id + ':' + event.revision; }
    function dueAt(event, record) {
      return record && Number.isFinite(record.snoozedUntil) ? record.snoozedUntil : asTime(event.startAt) - event.reminderMinutesBefore * 60000;
    }
    function recordFor(data, event) { return data.records[token(event)] || { sequence: 0 }; }
    function pending(event, record, at) {
      return event.reminderMinutesBefore != null && asTime(event.endAt) > at && record.dismissed !== true && record.deliveredSequence !== record.sequence && dueAt(event, record) <= at;
    }

    function pruneRecords(id) {
      var data = reminders();
      Object.keys(data.records).forEach(function (key) { if (key.indexOf(id + ':') === 0) delete data.records[key]; });
      write(keys.reminders, data);
    }

    function list() {
      return copy(eventEnvelope().events).sort(function (a, b) { return asTime(a.startAt) - asTime(b.startAt) || a.id.localeCompare(b.id); });
    }

    function create(input) {
      var data = eventEnvelope(), event = normalizeEvent(input, null, now());
      if (data.events.some(function (existing) { return existing.id === event.id; })) throw failure('duplicate-event');
      data.events.push(event); write(keys.events, data); notify(); return copy(event);
    }

    function update(id, patch) {
      var data = eventEnvelope(), index = data.events.findIndex(function (event) { return event.id === id; });
      if (index < 0) throw failure('event-not-found');
      var event = normalizeEvent(Object.assign({}, data.events[index], patch), data.events[index], now());
      reminders(); // Refuse to overwrite a damaged reminder ledger.
      data.events[index] = event; write(keys.events, data); pruneRecords(id); notify(); return copy(event);
    }

    function remove(id) {
      var data = eventEnvelope(), next = data.events.filter(function (event) { return event.id !== id; });
      if (next.length === data.events.length) return false;
      reminders(); data.events = next; write(keys.events, data); pruneRecords(id); notify(); return true;
    }

    function setPreferences(value) {
      var prefs = Object.assign(getPreferences(), value || {});
      write(keys.preferences, { version: VERSION, enabled: prefs.enabled !== false, sound: prefs.sound === true });
      notify(); if (running) check(); return getPreferences();
    }

    function changeReminder(id, minutes) {
      var event = eventEnvelope().events.find(function (item) { return item.id === id; });
      if (!event) return false;
      var data = reminders(), record = recordFor(data, event);
      if (minutes == null) record.dismissed = true;
      else {
        if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10080) throw failure('invalid-reminder');
        record.sequence += 1; record.snoozedUntil = now() + minutes * 60000; record.dismissed = false;
      }
      data.records[token(event)] = record; write(keys.reminders, data); notify(); return true;
    }

    function openDatabase() {
      if (!indexedDB) return Promise.reject(failure('reminder-coordination-unavailable'));
      if (!databasePromise) databasePromise = new Promise(function (resolve, reject) {
        var request = indexedDB.open('webwindows-planner-reminder-claims-v1', 1);
        request.onupgradeneeded = function () { request.result.createObjectStore('claims', { keyPath: 'key' }); };
        request.onsuccess = function () {
          var db = request.result;
          db.onversionchange = function () { db.close(); databasePromise = null; };
          resolve(db);
        };
        request.onerror = function () { databasePromise = null; reject(failure('reminder-coordination-unavailable')); };
        request.onblocked = function () { reject(failure('reminder-coordination-unavailable')); };
      });
      return databasePromise;
    }

    async function claimWithDatabase(key, at) {
      var db = await openDatabase();
      return new Promise(function (resolve, reject) {
        var transaction = db.transaction('claims', 'readwrite'), claims = transaction.objectStore('claims'), won = false;
        var request = claims.get(key);
        request.onsuccess = function () { if (!request.result) { claims.put({ key: key, claimedAt: at }); won = true; } };
        transaction.oncomplete = function () { resolve(won); };
        transaction.onerror = transaction.onabort = function () { reject(failure('reminder-coordination-unavailable')); };
      });
    }

    async function deliver(candidate, at, expectedGeneration) {
      var delivered = null;
      var action = async function (atomic) {
        if (generation !== expectedGeneration) return;
        var event = eventEnvelope().events.find(function (item) { return item.id === candidate.id && item.revision === candidate.revision; });
        if (!event || !getPreferences().enabled) return;
        var data = reminders(), record = recordFor(data, event);
        if (!pending(event, record, at)) return;
        if (!atomic && !await claimWithDatabase(scope + ':' + token(event) + ':' + record.sequence, at)) return;
        // Re-read after the asynchronous claim; editing/removing an event cancels its old schedule.
        if (generation !== expectedGeneration) return;
        event = eventEnvelope().events.find(function (item) { return item.id === candidate.id && item.revision === candidate.revision; });
        data = reminders();
        if (!event || !getPreferences().enabled) return;
        record = recordFor(data, event);
        if (!pending(event, record, at)) return;
        var due = dueAt(event, record);
        record.deliveredSequence = record.sequence; record.deliveredAt = at;
        data.records[token(event)] = record; write(keys.reminders, data);
        delivered = copy(event);
        if (typeof options.onDue === 'function') await options.onDue(copy(event), { late: at - due > 60000, dueAt: new Date(due).toISOString() });
      };
      if (locks && typeof locks.request === 'function') await locks.request('webwindows-planner:' + scope, { mode: 'exclusive' }, function () { return action(true); });
      else await action(false);
      return delivered;
    }

    function schedule() {
      if (!running || !setTimer) return;
      if (timer != null && clearTimer) clearTimer(timer);
      var delay = 60000, at = now();
      try {
        if (getPreferences().enabled && !(error && error.code === 'reminder-coordination-unavailable')) {
          var ledger = reminders();
          eventEnvelope().events.forEach(function (event) {
            var record = recordFor(ledger, event);
            if (event.reminderMinutesBefore != null && asTime(event.endAt) > at && !record.dismissed && record.deliveredSequence !== record.sequence) delay = Math.min(delay, Math.max(100, dueAt(event, record) - at));
          });
        }
      } catch (problem) { report(problem); }
      timer = setTimer(function () { timer = null; check(); }, Math.max(100, delay));
    }

    function check(atOverride) {
      if (checking) return checking;
      var expectedGeneration = generation;
      checking = (async function () {
        var at = atOverride == null ? now() : asTime(atOverride), result = [];
        if (!getPreferences().enabled) return result;
        var ledger = reminders(), events = eventEnvelope().events;
        for (var i = 0; i < events.length; i++) {
          if (pending(events[i], recordFor(ledger, events[i]), at)) {
            var event = await deliver(events[i], at, expectedGeneration);
            if (event) result.push(event);
          }
        }
        return result;
      })().then(function (result) { error = null; return result; }).catch(function (problem) { report(problem); return []; }).finally(function () { checking = null; schedule(); });
      return checking;
    }

    function onResume() { if (!document || document.visibilityState !== 'hidden') check(); }
    function onStorage(event) {
      if (event && Object.keys(keys).some(function (name) { return keys[name] === event.key; })) { notify(); check(); }
    }
    function start() {
      if (running) return checking || Promise.resolve([]);
      running = true;
      if (target.addEventListener) { target.addEventListener('storage', onStorage); target.addEventListener('focus', onResume); target.addEventListener('pageshow', onResume); }
      if (document && document.addEventListener) document.addEventListener('visibilitychange', onResume);
      return check();
    }
    function stop() {
      running = false;
      generation += 1;
      if (timer != null && clearTimer) clearTimer(timer); timer = null;
      if (target.removeEventListener) { target.removeEventListener('storage', onStorage); target.removeEventListener('focus', onResume); target.removeEventListener('pageshow', onResume); }
      if (document && document.removeEventListener) document.removeEventListener('visibilitychange', onResume);
    }

    return Object.freeze({ list: list, create: create, update: update, remove: remove,
      getPreferences: getPreferences, setPreferences: setPreferences,
      subscribe: function (listener) { listeners.add(listener); return function () { listeners.delete(listener); }; },
      start: start, stop: stop, check: check,
      dismiss: function (id) { return changeReminder(id, null); },
      snooze: function (id, minutes) { return changeReminder(id, minutes == null ? 10 : minutes); },
      getError: function () { return error; }, keys: Object.freeze(keys)
    });
  }

  namespace.PlannerStore = Object.freeze({ createStore: createStore, resolveLocal: resolveLocal, localParts: localParts, dateKey: dateKey });
})(typeof window !== 'undefined' ? window : globalThis);
