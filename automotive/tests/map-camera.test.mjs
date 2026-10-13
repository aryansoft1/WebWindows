import test from 'node:test';
import assert from 'node:assert/strict';
import { MockNavigationAdapter, MOCK_DESTINATION_IDS } from '../adapters/navigation.mjs';
import { getMapCamera, mapPointToViewport, renderMap } from '../components/map.mjs';

// In-memory geometry only: no browser state, screenshots or generated files.
const sizes = [[1163, 558], [740, 638], [574, 438], [744, 604], [1036, 720]];
const zooms = [1, 1.2, 1.4, 1.6];

function panels(width, height) {
  return [
    { x: 20, y: 18, width: Math.min(420, width - 40), height: 62 },
    { x: 20, y: 98, width: Math.min(360, width * .5), height: 112 },
    { x: 16, y: height - 116, width: width - 32, height: 86 },
    { x: width - 70, y: height - 335, width: 52, height: 195 }
  ];
}

function clearOfPanels(point, occlusions, radius) {
  return occlusions.every(box => point.x < box.x - radius || point.x > box.x + box.width + radius
    || point.y < box.y - radius || point.y > box.y + box.height + radius);
}

test('vehicle camera keeps all three journeys clear of real-size cards at every zoom and five sizes', () => {
  for (const [viewportWidth, viewportHeight] of sizes) for (const id of MOCK_DESTINATION_IDS) {
    for (const progress of [0, .1, .25, .5, .75, .9, 1]) for (const zoom of zooms) {
      const navigation = new MockNavigationAdapter();
      navigation.start(id);
      navigation.advance(navigation.getSnapshot().totalDurationSeconds * progress);
      const snapshot = navigation.getSnapshot();
      const occlusions = panels(viewportWidth, viewportHeight);
      const camera = getMapCamera(snapshot, { viewportWidth, viewportHeight, zoom, occlusions });
      const position = mapPointToViewport(snapshot.position, camera);
      const context = `${id} progress=${progress} zoom=${zoom} ${viewportWidth}x${viewportHeight}`;
      assert.ok(camera.anchor.clear, context);
      assert.ok(position.x >= 44 && position.x <= viewportWidth - 44, context);
      assert.ok(position.y >= 44 && position.y <= viewportHeight - 44, context);
      assert.ok(clearOfPanels(position, occlusions, 44), context);
      assert.ok(Math.abs(camera.width / camera.height - viewportWidth / viewportHeight) < 1e-10, context);
      if (zoom === 1) {
        const destination = mapPointToViewport(snapshot.route.at(-1), camera);
        assert.ok(destination.x >= 55.99 && destination.x <= viewportWidth - 55.99, context);
        assert.ok(destination.y >= 55.99 && destination.y <= viewportHeight - 55.99, context);
        assert.ok(clearOfPanels(destination, occlusions, 53), context);
      }
    }
  }
});

test('zoom remains centered on the same safe vehicle anchor and recenter includes the remaining destination', () => {
  const navigation = new MockNavigationAdapter();
  navigation.start('harbor');
  navigation.advance(420);
  const snapshot = navigation.getSnapshot();
  const options = { viewportWidth: 1163, viewportHeight: 558, occlusions: panels(1163, 558) };
  const overview = getMapCamera(snapshot, { ...options, zoom: 1 });
  const enlarged = getMapCamera(snapshot, { ...options, zoom: 1.6 });
  const overviewPosition = mapPointToViewport(snapshot.position, overview);
  const enlargedPosition = mapPointToViewport(snapshot.position, enlarged);
  assert.ok(Math.abs(overviewPosition.x - enlargedPosition.x) < 1e-9);
  assert.ok(Math.abs(overviewPosition.y - enlargedPosition.y) < 1e-9);
  assert.ok(Math.abs(enlarged.pixelsPerMapUnit / overview.pixelsPerMapUnit - 1.6) < 1e-10);
  assert.equal(overview.overviewDestinationClear, true);
});

test('SVG extends local scenery to the camera and keeps marker sizes independent of zoom', () => {
  const navigation = new MockNavigationAdapter();
  navigation.start('park');
  const markup = renderMap(navigation.getSnapshot(), { viewportWidth: 1163, viewportHeight: 558, zoom: 1.6, t: () => '<safe&label>' });
  assert.match(markup, /patternUnits="userSpaceOnUse"/);
  assert.match(markup, /class="map-vehicle" transform="translate\([^)]*\) scale\(/);
  assert.match(markup, /vector-effect="non-scaling-stroke"/);
  assert.match(markup, /&lt;safe&amp;label&gt;/);
  assert.doesNotMatch(markup, /https?:\/\/(?!www\.w3\.org)/);
  assert.doesNotMatch(markup, /<image\b/);
});
