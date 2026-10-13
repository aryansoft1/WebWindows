/**
 * Automotive presentation adapter for 问道.
 * Mock routes are fictional presentation fixtures, never drivable road guidance.
 * Time advances only when the host explicitly calls advance().
 */

const EARTH_RADIUS_METERS = 6371000;
const TO_RADIANS = Math.PI / 180;

const DESTINATIONS = Object.freeze({
  harbor: Object.freeze({
    id: 'harbor', nameKey: 'destinationHarbor', durationSeconds: 480,
    route: [[139.736, 35.676], [139.744, 35.676], [139.744, 35.670], [139.755, 35.670], [139.755, 35.662], [139.764, 35.662]],
    turns: ['right', 'left', 'right', 'left', 'straight'],
    roads: ['roadCentral', 'roadHarbor', 'roadHarbor', 'roadCoastal', 'roadCoastal']
  }),
  park: Object.freeze({
    id: 'park', nameKey: 'destinationPark', durationSeconds: 360,
    route: [[139.736, 35.676], [139.739, 35.676], [139.739, 35.684], [139.752, 35.684], [139.752, 35.691]],
    turns: ['left', 'right', 'left', 'straight'],
    roads: ['roadCentral', 'roadGarden', 'roadGarden', 'roadPark']
  }),
  station: Object.freeze({
    id: 'station', nameKey: 'destinationStation', durationSeconds: 420,
    route: [[139.736, 35.676], [139.744, 35.676], [139.744, 35.685], [139.755, 35.685], [139.759, 35.689]],
    turns: ['left', 'right', 'left', 'straight'],
    roads: ['roadCentral', 'roadStation', 'roadStation', 'roadArrival']
  })
});

const SCENARIOS = new Set(['normal', 'location-unavailable', 'route-unavailable']);

function distanceBetween(a, b) {
  const dLat = (b[1] - a[1]) * TO_RADIANS;
  const dLng = (b[0] - a[0]) * TO_RADIANS;
  const value = Math.sin(dLat / 2) ** 2
    + Math.cos(a[1] * TO_RADIANS) * Math.cos(b[1] * TO_RADIANS) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function routeMetrics(route) {
  const lengths = route.slice(1).map((point, index) => distanceBetween(route[index], point));
  return { lengths, total: lengths.reduce((sum, value) => sum + value, 0) };
}

function locationAlong(route, lengths, distance) {
  let remaining = Math.max(0, distance);
  for (let index = 0; index < lengths.length; index += 1) {
    const length = lengths[index];
    if (remaining <= length || index === lengths.length - 1) {
      const fraction = Math.min(1, length ? remaining / length : 0);
      return {
        index,
        untilTurn: Math.max(0, length - remaining),
        point: {
          lng: route[index][0] + (route[index + 1][0] - route[index][0]) * fraction,
          lat: route[index][1] + (route[index + 1][1] - route[index][1]) * fraction
        }
      };
    }
    remaining -= length;
  }
  return { index: 0, untilTurn: 0, point: { lng: route[0][0], lat: route[0][1] } };
}

export class MockNavigationAdapter {
  constructor({ destinationId = 'harbor' } = {}) {
    this._listeners = new Set();
    this._status = 'IDLE';
    this._scenario = 'normal';
    this._progress = 0;
    this._destinationId = Object.hasOwn(DESTINATIONS, destinationId) ? destinationId : 'harbor';
  }

  getSnapshot() {
    const destination = DESTINATIONS[this._destinationId];
    const { total, lengths } = routeMetrics(destination.route);
    const location = locationAlong(destination.route, lengths, total * this._progress);
    const status = this._scenario === 'location-unavailable' ? 'LOCATION_UNAVAILABLE'
      : this._scenario === 'route-unavailable' ? 'ROUTE_UNAVAILABLE' : this._status;
    return Object.freeze({
      status,
      scenario: this._scenario,
      progress: this._progress,
      remainingMeters: Math.round(total * (1 - this._progress)),
      distanceMeters: Math.round(total),
      durationSeconds: Math.ceil(destination.durationSeconds * (1 - this._progress)),
      totalDurationSeconds: destination.durationSeconds,
      nextTurn: Object.freeze({
        direction: destination.turns[location.index],
        distanceMeters: this._progress === 1 ? 0 : Math.round(location.untilTurn),
        roadKey: destination.roads[location.index]
      }),
      destination: Object.freeze({ id: destination.id, nameKey: destination.nameKey }),
      position: status === 'LOCATION_UNAVAILABLE' ? null : Object.freeze(location.point),
      route: Object.freeze(destination.route.map(point => Object.freeze([...point]))),
      arrived: this._progress === 1,
      simulated: true,
      source: 'mock',
      coordinateSystem: 'WGS84'
    });
  }

  getDestinations() {
    return MOCK_DESTINATIONS;
  }

  subscribe(listener) {
    if (typeof listener !== 'function') throw new TypeError('Navigation subscriber must be a function.');
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  _emit() {
    const snapshot = this.getSnapshot();
    for (const listener of this._listeners) listener(snapshot);
    return snapshot;
  }

  setDestination(destinationId) {
    if (!Object.hasOwn(DESTINATIONS, destinationId)) throw new RangeError('Unknown demonstration destination.');
    this._destinationId = destinationId;
    this._progress = 0;
    this._status = 'IDLE';
    return this._emit();
  }

  start(destinationId = this._destinationId) {
    if (!Object.hasOwn(DESTINATIONS, destinationId)) throw new RangeError('Unknown demonstration destination.');
    this._destinationId = destinationId;
    this._progress = 0;
    this._status = 'NAVIGATING';
    return this._emit();
  }

  pause() {
    if (this._status !== 'NAVIGATING') return this.getSnapshot();
    this._status = 'PAUSED';
    return this._emit();
  }

  resume() {
    if (this._status !== 'PAUSED') return this.getSnapshot();
    this._status = 'NAVIGATING';
    return this._emit();
  }

  stop() {
    this._status = 'IDLE';
    this._progress = 0;
    return this._emit();
  }

  advance(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0 || this.getSnapshot().status !== 'NAVIGATING') return this.getSnapshot();
    this._progress = Math.min(1, this._progress + seconds / DESTINATIONS[this._destinationId].durationSeconds);
    if (this._progress === 1) this._status = 'IDLE';
    return this._emit();
  }

  setScenario(scenario) {
    if (!SCENARIOS.has(scenario)) throw new RangeError('Unknown navigation demonstration scenario.');
    this._scenario = scenario;
    return this._emit();
  }
}

/**
 * Optional access to the existing, public 问道 provider contract.
 * Construction and the mock controls never request a real location or network.
 * A future host must explicitly call requestRoute/search and present their source.
 */
export class NavigationAdapter extends MockNavigationAdapter {
  constructor({ provider = null, ...options } = {}) {
    super(options);
    this._provider = provider;
  }

  async search(query, { providerId = 'community', signal, focus } = {}) {
    if (typeof this._provider?.search !== 'function') throw new Error('Navigation provider is unavailable.');
    return this._provider.search(query, providerId, { signal, focus });
  }

  async requestRoute(start, end, { providerId = 'community', signal, departureTime } = {}) {
    if (typeof this._provider?.route !== 'function') throw new Error('Navigation provider is unavailable.');
    const result = await this._provider.route(start, end, 'driving', providerId, { signal, departureTime });
    const route = (result.geometry || []).map(point => Array.isArray(point)
      ? [Number(point[0]), Number(point[1])] : [Number(point.lng), Number(point.lat)]);
    if (route.some(point => !point.every(Number.isFinite) || Math.abs(point[0]) > 180 || Math.abs(point[1]) > 90)) {
      throw new Error('Navigation provider returned invalid coordinates.');
    }
    return {
      ...result,
      route,
      coordinateSystem: 'WGS84',
      simulated: false,
      source: result.provider?.id || providerId
    };
  }
}

export const MOCK_DESTINATION_IDS = Object.freeze(Object.keys(DESTINATIONS));
export const MOCK_MAP_BOUNDS = Object.freeze({ west: 139.731, east: 139.769, south: 35.658, north: 35.695 });
export const MOCK_DESTINATIONS = Object.freeze(Object.values(DESTINATIONS).map(destination => Object.freeze({
  id: destination.id,
  nameKey: destination.nameKey,
  position: Object.freeze({
    lng: destination.route.at(-1)[0],
    lat: destination.route.at(-1)[1]
  })
})));
export default MockNavigationAdapter;
