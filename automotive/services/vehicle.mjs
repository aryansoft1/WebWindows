/**
 * Phase 1 vehicle information boundary. This module never sends vehicle commands.
 * Mock trust must be explicitly injected by the local development simulator.
 * Front-end restrictions are not a substitute for a verified vehicle host policy.
 */

const STATUS_FIELDS = Object.freeze([
  'speedKmh', 'gear', 'parkingBrakeEngaged', 'batteryPercent', 'rangeKm',
  'ignitionOn', 'connected', 'source', 'timestamp',
]);
const GEARS = new Set(['P', 'R', 'N', 'D', 'UNKNOWN']);
const MOCK_ADAPTERS = new WeakSet();
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

function publish(listeners, snapshot) {
  // A failed view subscriber must not prevent the safety state subscriber running.
  for (const listener of [...listeners]) {
    try { listener(snapshot); } catch { /* Isolate subscriber failures. */ }
  }
}

function addSubscriber(listeners, callback) {
  if (typeof callback !== 'function') throw new TypeError('Subscriber must be a function.');
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function parkedStatus(timestamp) {
  return {
    speedKmh: 0,
    gear: 'P',
    parkingBrakeEngaged: true,
    batteryPercent: 78,
    rangeKm: 326,
    ignitionOn: true,
    connected: true,
    source: 'mock',
    timestamp,
  };
}

/** A read-only vehicle adapter with simulator-only setters. No native bridge. */
export class MockVehicleAdapter {
  #now;
  #status;
  #listeners = new Set();
  #heartbeatPaused = false;
  #staleAgeMs;
  #disposed = false;

  constructor({ now = Date.now, initial = {}, staleAgeMs = 10_000 } = {}) {
    if (typeof now !== 'function') throw new TypeError('now must be a function.');
    if (!Number.isFinite(staleAgeMs) || staleAgeMs <= 0) throw new RangeError('staleAgeMs must be positive.');
    if (!initial || typeof initial !== 'object' || Array.isArray(initial)) throw new TypeError('initial must be an object.');
    this.#now = now;
    this.#staleAgeMs = staleAgeMs;
    this.#status = { ...parkedStatus(now()), ...initial };
    MOCK_ADAPTERS.add(this);
  }

  getStatus() {
    return Object.freeze({ ...this.#status });
  }

  subscribe(callback) {
    if (this.#disposed) throw new Error('Vehicle adapter has been disposed.');
    return addSubscriber(this.#listeners, callback);
  }

  update(patch) {
    if (this.#disposed) throw new Error('Vehicle adapter has been disposed.');
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new TypeError('Vehicle patch must be an object.');
    this.#status = {
      ...this.#status,
      ...patch,
      timestamp: hasOwn(patch, 'timestamp') ? patch.timestamp : this.#now(),
    };
    const status = this.getStatus();
    publish(this.#listeners, status);
    return status;
  }

  setScenario(name) {
    if (this.#disposed) throw new Error('Vehicle adapter has been disposed.');
    const timestamp = this.#now();
    const defaults = parkedStatus(timestamp);
    // Recovery discards deliberately malformed fields, including unknown fields.
    const base = {
      ...defaults,
      batteryPercent: Number.isFinite(this.#status.batteryPercent) && this.#status.batteryPercent >= 0 && this.#status.batteryPercent <= 100
        ? this.#status.batteryPercent : defaults.batteryPercent,
      rangeKm: Number.isFinite(this.#status.rangeKm) && this.#status.rangeKm >= 0
        ? this.#status.rangeKm : defaults.rangeKm,
    };
    let patch;
    switch (name) {
      case 'parked':
      case 'normal':
      case 'recover': patch = base; break;
      case 'driving': patch = { ...base, gear: 'D', speedKmh: 48, parkingBrakeEngaged: false }; break;
      case 'redlight': patch = { ...base, gear: 'D', speedKmh: 0, parkingBrakeEngaged: false }; break;
      case 'reverse': patch = { ...base, gear: 'R', speedKmh: 5, parkingBrakeEngaged: false }; break;
      case 'disconnected': patch = { ...this.#status, connected: false, timestamp }; break;
      case 'stale': patch = { ...this.#status, timestamp: timestamp - this.#staleAgeMs }; break;
      case 'invalid': patch = { ...base, speedKmh: Number.NaN }; break;
      default: throw new RangeError(`Unknown vehicle scenario: ${name}`);
    }
    this.#heartbeatPaused = name === 'stale';
    this.#status = patch;
    const status = this.getStatus();
    publish(this.#listeners, status);
    return status;
  }

  heartbeat() {
    if (this.#disposed || this.#heartbeatPaused) return this.getStatus();
    return this.update({ timestamp: this.#now() });
  }

  dispose() {
    this.#disposed = true;
    this.#listeners.clear();
  }
}

function normalizeStatus(raw) {
  const status = {
    speedKmh: null,
    gear: 'UNKNOWN',
    parkingBrakeEngaged: null,
    batteryPercent: null,
    rangeKm: null,
    ignitionOn: null,
    connected: false,
    source: null,
    timestamp: null,
  };
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { status: Object.freeze(status), errors: ['INVALID_STATUS'] };
  }
  if (STATUS_FIELDS.some(field => !hasOwn(raw, field)) || Object.keys(raw).some(field => !STATUS_FIELDS.includes(field))) {
    errors.push('INVALID_FIELDS');
  }
  if (typeof raw.speedKmh === 'number' && Number.isFinite(raw.speedKmh) && raw.speedKmh >= 0) status.speedKmh = raw.speedKmh;
  else errors.push('INVALID_SPEED');
  if (GEARS.has(raw.gear)) status.gear = raw.gear;
  else errors.push('INVALID_GEAR');
  if (status.gear === 'UNKNOWN') errors.push('UNKNOWN_GEAR');
  for (const field of ['parkingBrakeEngaged', 'ignitionOn']) {
    if (raw[field] === null || typeof raw[field] === 'boolean') status[field] = raw[field];
    else errors.push(field === 'parkingBrakeEngaged' ? 'INVALID_PARKING_BRAKE' : 'INVALID_IGNITION');
  }
  if (raw.batteryPercent === null || (typeof raw.batteryPercent === 'number' && Number.isFinite(raw.batteryPercent) && raw.batteryPercent >= 0 && raw.batteryPercent <= 100)) {
    status.batteryPercent = raw.batteryPercent;
  } else errors.push('INVALID_BATTERY');
  if (raw.rangeKm === null || (typeof raw.rangeKm === 'number' && Number.isFinite(raw.rangeKm) && raw.rangeKm >= 0)) {
    status.rangeKm = raw.rangeKm;
  } else errors.push('INVALID_RANGE');
  if (typeof raw.connected === 'boolean') status.connected = raw.connected;
  else errors.push('INVALID_CONNECTION');
  if (raw.source === 'mock' || raw.source === 'native') status.source = raw.source;
  else errors.push('INVALID_SOURCE');
  if (typeof raw.timestamp === 'number' && Number.isFinite(raw.timestamp) && raw.timestamp >= 0) status.timestamp = raw.timestamp;
  else errors.push('INVALID_TIMESTAMP');
  if (status.gear === 'P' && status.speedKmh !== null && status.speedKmh !== 0) errors.push('INCONSISTENT_PARKING');
  return { status: Object.freeze(status), errors };
}

function equivalentSnapshots(left, right) {
  return left.valid === right.valid && left.trusted === right.trusted && left.reason === right.reason
    && STATUS_FIELDS.every(field => Object.is(left.status[field], right.status[field]));
}

/** Normalize and assess adapter data before any Automotive view consumes it. */
export class VehicleStatusProvider {
  #adapter;
  #now;
  #allowMock;
  #staleAfterMs;
  #listeners = new Set();
  #unsubscribe;
  #lastPublished;
  #disposed = false;

  constructor(adapter, { now = Date.now, allowMock = false, staleAfterMs = 5_000 } = {}) {
    if (!adapter || typeof adapter.getStatus !== 'function' || typeof adapter.subscribe !== 'function') throw new TypeError('A vehicle adapter is required.');
    if (typeof now !== 'function') throw new TypeError('now must be a function.');
    if (!Number.isFinite(staleAfterMs) || staleAfterMs < 0) throw new RangeError('staleAfterMs must be nonnegative.');
    this.#adapter = adapter;
    this.#now = now;
    this.#allowMock = allowMock === true;
    this.#staleAfterMs = staleAfterMs;
    this.#lastPublished = this.getSnapshot();
    this.#unsubscribe = adapter.subscribe(() => this.refresh());
  }

  getSnapshot() {
    let normalized;
    try { normalized = normalizeStatus(this.#adapter.getStatus()); }
    catch { normalized = normalizeStatus(null); normalized.errors = ['ADAPTER_ERROR']; }
    const { status, errors } = normalized;
    const trusted = MOCK_ADAPTERS.has(this.#adapter) && this.#allowMock && status.source === 'mock';
    let clock;
    try { clock = this.#now(); } catch { clock = Number.NaN; }
    let reason = errors[0] || 'OK';
    let valid = errors.length === 0;
    if (valid && (!Number.isFinite(clock) || clock < 0)) { valid = false; reason = 'CLOCK_UNAVAILABLE'; }
    if (valid && status.timestamp > clock) { valid = false; reason = 'FUTURE_TIMESTAMP'; }
    if (valid && clock - status.timestamp > this.#staleAfterMs) { valid = false; reason = 'STALE'; }
    if (valid && status.source === 'native') reason = 'NATIVE_UNSUPPORTED';
    else if (valid && !trusted) reason = 'MOCK_NOT_ALLOWED';
    else if (valid && !status.connected) reason = 'DISCONNECTED';
    return Object.freeze({ status, valid, trusted, reason });
  }

  subscribe(callback) {
    if (this.#disposed) throw new Error('Vehicle provider has been disposed.');
    return addSubscriber(this.#listeners, callback);
  }

  refresh() {
    const snapshot = this.getSnapshot();
    if (!this.#disposed && !equivalentSnapshots(this.#lastPublished, snapshot)) {
      this.#lastPublished = snapshot;
      publish(this.#listeners, snapshot);
    }
    return snapshot;
  }

  dispose() {
    this.#disposed = true;
    if (typeof this.#unsubscribe === 'function') this.#unsubscribe();
    this.#listeners.clear();
  }
}

function assessMode(snapshot) {
  const { status, valid, trusted, reason } = snapshot;
  if (!valid || !trusted) return Object.freeze({ mode: 'RESTRICTED', reason });
  if (!status.connected) return Object.freeze({ mode: 'RESTRICTED', reason: 'DISCONNECTED' });
  if (status.speedKmh === 0 && status.gear === 'P' && status.parkingBrakeEngaged === true) {
    return Object.freeze({ mode: 'PARKING', reason: 'SAFE_PARKING' });
  }
  if (status.speedKmh > 0) return Object.freeze({ mode: 'DRIVING', reason: 'VEHICLE_MOVING' });
  if (status.gear !== 'P') return Object.freeze({ mode: 'DRIVING', reason: 'GEAR_NOT_PARKED' });
  return Object.freeze({ mode: 'DRIVING', reason: 'PARKING_BRAKE_UNCONFIRMED' });
}

/** Higher-level work-environment switch, independent of virtual desktops. */
export class AutomotiveModeManager {
  #provider;
  #listeners = new Set();
  #unsubscribe;
  #lastPublished;
  #disposed = false;

  constructor(provider) {
    if (!provider || typeof provider.getSnapshot !== 'function' || typeof provider.subscribe !== 'function') throw new TypeError('A vehicle status provider is required.');
    this.#provider = provider;
    this.#lastPublished = this.getSnapshot();
    this.#unsubscribe = provider.subscribe(snapshot => {
      const next = assessMode(snapshot);
      if (!this.#disposed && (next.mode !== this.#lastPublished.mode || next.reason !== this.#lastPublished.reason)) {
        this.#lastPublished = next;
        publish(this.#listeners, next);
      }
    });
  }

  getSnapshot() {
    return assessMode(this.#provider.getSnapshot());
  }

  subscribe(callback) {
    if (this.#disposed) throw new Error('Automotive mode manager has been disposed.');
    return addSubscriber(this.#listeners, callback);
  }

  dispose() {
    this.#disposed = true;
    if (typeof this.#unsubscribe === 'function') this.#unsubscribe();
    this.#listeners.clear();
  }
}
