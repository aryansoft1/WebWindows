import test from 'node:test';
import assert from 'node:assert/strict';
import { MockNavigationAdapter, NavigationAdapter, MOCK_DESTINATION_IDS } from '../adapters/navigation.mjs';
import { MockMediaAdapter, MOCK_TRACKS } from '../adapters/media.mjs';

test('mock navigation pauses, preserves progress through unavailable scenarios, and finishes', () => {
  const navigation = new MockNavigationAdapter();
  assert.equal(navigation.getSnapshot().status, 'IDLE');
  assert.equal(navigation.start('harbor').status, 'NAVIGATING');
  assert.equal(navigation.getSnapshot().nextTurn.direction, 'right');
  const halfway = navigation.advance(240);
  assert.equal(halfway.progress, 0.5);
  assert.equal(halfway.durationSeconds, 240);
  assert.ok(halfway.remainingMeters > 0);
  navigation.pause();
  assert.equal(navigation.advance(50).progress, 0.5);
  navigation.resume();
  navigation.setScenario('location-unavailable');
  assert.equal(navigation.getSnapshot().position, null);
  assert.equal(navigation.advance(50).progress, 0.5);
  navigation.setScenario('route-unavailable');
  assert.equal(navigation.getSnapshot().status, 'ROUTE_UNAVAILABLE');
  navigation.setScenario('normal');
  assert.equal(navigation.getSnapshot().status, 'NAVIGATING');
  const arrived = navigation.advance(240);
  assert.equal(arrived.status, 'IDLE');
  assert.equal(arrived.arrived, true);
  assert.equal(arrived.remainingMeters, 0);
  assert.equal(arrived.progress, 1);
  assert.equal(navigation.stop().progress, 0);
});

test('mock destinations are immutable, validated and observable without global state', () => {
  const navigation = new MockNavigationAdapter();
  const updates = [];
  const unsubscribe = navigation.subscribe(snapshot => updates.push(snapshot.status));
  navigation.start('park');
  navigation.pause();
  unsubscribe();
  navigation.stop();
  assert.deepEqual(updates, ['NAVIGATING', 'PAUSED']);
  assert.deepEqual(MOCK_DESTINATION_IDS, ['harbor', 'park', 'station']);
  for (const id of MOCK_DESTINATION_IDS) {
    const snapshot = navigation.setDestination(id);
    assert.equal(snapshot.destination.id, id);
    assert.equal(snapshot.source, 'mock');
    assert.equal(snapshot.simulated, true);
    assert.ok(snapshot.route.length >= 2);
    assert.throws(() => { snapshot.route[0][0] = 0; }, TypeError);
  }
  assert.throws(() => navigation.start('unknown'), RangeError);
  assert.throws(() => navigation.setScenario('unknown'), RangeError);
});

test('public navigation provider is only invoked explicitly, with normalized output', async () => {
  const calls = [];
  const provider = {
    route: async (...args) => {
      calls.push(args);
      return { provider: { id: 'global-proxy' }, geometry: [{ lng: 10, lat: 20 }, { lng: 11, lat: 21 }], distance: 1500, duration: 120 };
    }
  };
  const navigation = new NavigationAdapter({ provider });
  navigation.start();
  navigation.advance(10);
  assert.equal(calls.length, 0);
  const route = await navigation.requestRoute({ lng: 10, lat: 20 }, { lng: 11, lat: 21 }, { providerId: 'global-proxy' });
  assert.equal(calls.length, 1);
  assert.equal(calls[0][2], 'driving');
  assert.deepEqual(route.route, [[10, 20], [11, 21]]);
  assert.equal(route.source, 'global-proxy');
  assert.equal(route.simulated, false);
});

test('fictional media advances only while playing and wraps across tracks', () => {
  const media = new MockMediaAdapter();
  assert.equal(media.getSnapshot().audioOutput, false);
  assert.equal(media.advance(50).currentTimeSeconds, 0);
  media.toggle();
  assert.equal(media.advance(10).currentTimeSeconds, 10);
  const next = media.advance(MOCK_TRACKS[0].durationSeconds - 10 + 5);
  assert.equal(next.trackIndex, 1);
  assert.equal(next.currentTimeSeconds, 5);
  assert.equal(media.previous().trackIndex, 0);
  assert.equal(media.previous().trackIndex, 2);
  assert.equal(media.next().trackIndex, 0);
  assert.equal(media.advance(1000000000).playing, true);
});

test('media clamps volume and supports disposal of presentation subscriptions', () => {
  const media = new MockMediaAdapter();
  const updates = [];
  const unsubscribe = media.subscribe(snapshot => updates.push(snapshot.volume));
  media.setVolume(150);
  media.setVolume(-10);
  unsubscribe();
  media.setVolume(50);
  assert.deepEqual(updates, [100, 0]);
  assert.equal(media.getSnapshot().volume, 50);
  assert.equal(media.getSnapshot().source, 'mock');
  assert.throws(() => media.setVolume(NaN), TypeError);
});
