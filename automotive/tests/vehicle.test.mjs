import test from 'node:test';
import assert from 'node:assert/strict';
import { MockVehicleAdapter, VehicleStatusProvider, AutomotiveModeManager } from '../services/vehicle.mjs';

// These tests use an injected clock and memory-only records; they create no files,
// timers, browser identities, service records, or other cleanup artifacts.
function fixture(t, { allowMock = true, initial, staleAfterMs = 5_000 } = {}) {
  let clock = 100_000;
  const now = () => clock;
  const adapter = new MockVehicleAdapter({ now, initial });
  const provider = new VehicleStatusProvider(adapter, { now, allowMock, staleAfterMs });
  const manager = new AutomotiveModeManager(provider);
  t.after(() => { manager.dispose(); provider.dispose(); adapter.dispose(); });
  return { adapter, provider, manager, advance: milliseconds => { clock += milliseconds; }, clock: value => { clock = value; } };
}

test('safe parking requires explicitly trusted local mock injection', t => {
  const { adapter, provider, manager } = fixture(t);
  assert.deepEqual(adapter.getStatus(), {
    speedKmh: 0, gear: 'P', parkingBrakeEngaged: true,
    batteryPercent: 78, rangeKm: 326, ignitionOn: true,
    connected: true, source: 'mock', timestamp: 100_000,
  });
  assert.equal(provider.getSnapshot().valid, true);
  assert.equal(provider.getSnapshot().trusted, true);
  assert.deepEqual(manager.getSnapshot(), { mode: 'PARKING', reason: 'SAFE_PARKING' });
  const denied = new VehicleStatusProvider(adapter, { now: () => 100_000 });
  const deniedManager = new AutomotiveModeManager(denied);
  t.after(() => { deniedManager.dispose(); denied.dispose(); });
  assert.equal(denied.getSnapshot().reason, 'MOCK_NOT_ALLOWED');
  assert.equal(deniedManager.getSnapshot().mode, 'RESTRICTED');
});

test('self-reported mock and native sources never establish trust', t => {
  const { adapter, provider, manager } = fixture(t);
  const ordinaryAdapter = { getStatus: () => adapter.getStatus(), subscribe: () => () => {} };
  const ordinaryProvider = new VehicleStatusProvider(ordinaryAdapter, { now: () => 100_000, allowMock: true });
  const ordinaryManager = new AutomotiveModeManager(ordinaryProvider);
  t.after(() => { ordinaryManager.dispose(); ordinaryProvider.dispose(); });
  assert.equal(ordinaryProvider.getSnapshot().trusted, false);
  assert.equal(ordinaryManager.getSnapshot().mode, 'RESTRICTED');
  adapter.update({ source: 'native' });
  assert.equal(provider.getSnapshot().trusted, false);
  assert.equal(provider.getSnapshot().reason, 'NATIVE_UNSUPPORTED');
  assert.equal(manager.getSnapshot().mode, 'RESTRICTED');
});

test('all named simulator scenarios drive the expected work environment', t => {
  const { adapter, manager } = fixture(t);
  const scenarios = [
    ['driving', 'DRIVING'], ['redlight', 'DRIVING'], ['reverse', 'DRIVING'],
    ['parked', 'PARKING'], ['disconnected', 'RESTRICTED'], ['normal', 'PARKING'],
    ['stale', 'RESTRICTED'], ['recover', 'PARKING'], ['invalid', 'RESTRICTED'], ['parked', 'PARKING'],
  ];
  for (const [scenario, expected] of scenarios) {
    adapter.setScenario(scenario);
    assert.equal(manager.getSnapshot().mode, expected, scenario);
  }
  assert.throws(() => adapter.setScenario('unsupported'), RangeError);
});

test('zero speed alone cannot unlock parking, including red lights and unknown brake', t => {
  const { adapter, manager } = fixture(t);
  for (const gear of ['D', 'R', 'N']) {
    adapter.update({ gear, speedKmh: 0, parkingBrakeEngaged: true });
    assert.equal(manager.getSnapshot().mode, 'DRIVING', `${gear} at zero speed`);
  }
  for (const parkingBrakeEngaged of [false, null]) {
    adapter.update({ gear: 'P', speedKmh: 0, parkingBrakeEngaged });
    assert.equal(manager.getSnapshot().mode, 'DRIVING');
  }
  adapter.update({ parkingBrakeEngaged: true });
  assert.equal(manager.getSnapshot().mode, 'PARKING');
  adapter.update({ gear: 'P', speedKmh: 1 });
  assert.equal(manager.getSnapshot().mode, 'RESTRICTED');
});

test('freshness boundary, future timestamps, and heartbeat suspension fail closed without timers', t => {
  const { adapter, provider, manager, advance } = fixture(t);
  const transitions = [];
  manager.subscribe(snapshot => transitions.push(snapshot.mode));
  advance(5_000);
  assert.equal(provider.getSnapshot().valid, true);
  advance(1);
  provider.refresh();
  assert.equal(provider.getSnapshot().reason, 'STALE');
  assert.equal(manager.getSnapshot().mode, 'RESTRICTED');
  adapter.heartbeat();
  assert.equal(manager.getSnapshot().mode, 'PARKING');
  adapter.setScenario('stale');
  const staleTimestamp = adapter.getStatus().timestamp;
  advance(20_000);
  adapter.heartbeat();
  provider.refresh();
  assert.equal(adapter.getStatus().timestamp, staleTimestamp);
  assert.equal(provider.getSnapshot().reason, 'STALE');
  adapter.setScenario('recover');
  assert.equal(manager.getSnapshot().mode, 'PARKING');
  adapter.update({ timestamp: adapter.getStatus().timestamp + 1 });
  assert.equal(provider.getSnapshot().reason, 'FUTURE_TIMESTAMP');
  assert.equal(manager.getSnapshot().mode, 'RESTRICTED');
  assert.deepEqual(transitions, ['RESTRICTED', 'PARKING', 'RESTRICTED', 'PARKING', 'RESTRICTED']);
});

test('malformed numeric, enum, boolean, source and unknown data never unlock parking', t => {
  const { adapter, provider, manager } = fixture(t);
  const invalidPatches = [
    { speedKmh: Number.NaN }, { speedKmh: Infinity }, { speedKmh: -1 }, { speedKmh: '0' },
    { gear: 'UNKNOWN' }, { gear: 'p' }, { gear: null }, { parkingBrakeEngaged: 1 },
    { batteryPercent: 101 }, { batteryPercent: -1 }, { batteryPercent: '78' },
    { rangeKm: -1 }, { rangeKm: Infinity }, { ignitionOn: 'true' }, { connected: 1 },
    { source: 'app' }, { timestamp: Number.NaN }, { timestamp: -1 }, { extraSafetyFlag: true },
  ];
  for (const patch of invalidPatches) {
    adapter.setScenario('recover');
    adapter.update(patch);
    assert.equal(provider.getSnapshot().valid, false, JSON.stringify(patch));
    assert.equal(manager.getSnapshot().mode, 'RESTRICTED', JSON.stringify(patch));
  }
  adapter.setScenario('recover');
  adapter.update({ speedKmh: Number.NaN });
  assert.equal(provider.getSnapshot().status.speedKmh, null);
});

test('allowed optional unknown readings and ignition off do not invent vehicle telemetry', t => {
  const { adapter, provider, manager } = fixture(t);
  adapter.update({ batteryPercent: null, rangeKm: null, ignitionOn: false });
  assert.equal(provider.getSnapshot().valid, true);
  assert.equal(provider.getSnapshot().status.batteryPercent, null);
  assert.equal(provider.getSnapshot().status.rangeKm, null);
  assert.equal(manager.getSnapshot().mode, 'PARKING');
  adapter.update({ ignitionOn: null, parkingBrakeEngaged: null });
  assert.equal(provider.getSnapshot().valid, true);
  assert.equal(manager.getSnapshot().mode, 'DRIVING');
});

test('missing status, missing fields and throwing adapters are normalized safely', t => {
  let raw = null;
  const provider = new VehicleStatusProvider({ getStatus: () => raw, subscribe: () => () => {} }, { now: () => 100_000 });
  const manager = new AutomotiveModeManager(provider);
  t.after(() => { manager.dispose(); provider.dispose(); });
  assert.equal(provider.getSnapshot().reason, 'INVALID_STATUS');
  raw = { speedKmh: 0, gear: 'P' };
  assert.equal(provider.getSnapshot().reason, 'INVALID_FIELDS');
  assert.equal(manager.getSnapshot().mode, 'RESTRICTED');
  raw = Object.defineProperty({}, 'speedKmh', { get() { throw new Error('Adapter failure'); } });
  assert.equal(provider.getSnapshot().reason, 'ADAPTER_ERROR');
  assert.equal(manager.getSnapshot().mode, 'RESTRICTED');
});

test('clock failure, including nonfinite values, cannot establish safe parking', t => {
  const { provider, manager, clock } = fixture(t);
  clock(Number.NaN);
  assert.equal(provider.getSnapshot().reason, 'CLOCK_UNAVAILABLE');
  assert.equal(manager.getSnapshot().mode, 'RESTRICTED');
});

test('rapid switches emit immediately and a broken listener cannot block restrictions', t => {
  const { adapter, provider, manager } = fixture(t);
  adapter.subscribe(() => { throw new Error('A view crashed'); });
  provider.subscribe(() => { throw new Error('Another view crashed'); });
  const transitions = [];
  const unsubscribe = manager.subscribe(snapshot => transitions.push(snapshot.mode));
  for (let index = 0; index < 50; index += 1) {
    adapter.setScenario('driving');
    assert.equal(transitions.at(-1), 'DRIVING');
    adapter.setScenario('parked');
    assert.equal(transitions.at(-1), 'PARKING');
  }
  assert.equal(transitions.length, 100);
  unsubscribe();
  adapter.setScenario('disconnected');
  assert.equal(transitions.length, 100);
  assert.equal(manager.getSnapshot().mode, 'RESTRICTED');
});

test('returned snapshots are immutable and disposal detaches subscriptions', t => {
  const { adapter, provider, manager } = fixture(t);
  assert.throws(() => { adapter.getStatus().gear = 'D'; }, TypeError);
  assert.throws(() => { provider.getSnapshot().status.gear = 'D'; }, TypeError);
  assert.throws(() => { manager.getSnapshot().mode = 'PARKING'; }, TypeError);
  let calls = 0;
  provider.subscribe(() => { calls += 1; });
  manager.dispose();
  provider.dispose();
  adapter.setScenario('driving');
  assert.equal(calls, 0);
  adapter.dispose();
  assert.throws(() => adapter.update({ speedKmh: 0 }), /disposed/);
});
