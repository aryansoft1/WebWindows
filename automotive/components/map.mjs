import { MockNavigationAdapter, MOCK_DESTINATION_IDS, MOCK_MAP_BOUNDS } from '../adapters/navigation.mjs';

const WIDTH = 1400;
const HEIGHT = 900;
const BASE_ROUTES = MOCK_DESTINATION_IDS.map(destinationId => new MockNavigationAdapter({ destinationId }).getSnapshot().route);
const DEFAULT_LABELS = Object.freeze({
  mockMap: '问道车载版虚构城市演示地图', demoCity: '问道 · 演示城市', lake: '星湾',
  garden: '绿庭公园', downtown: '中央街区', waterfront: '滨水步道',
  lakeRoad: '湖畔路', harborRoad: '港湾大道', stationRoad: '站前路'
});

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[character]));
}

export function projectMapPoint(point) {
  const lng = Number(Array.isArray(point) ? point[0] : point?.lng);
  const lat = Number(Array.isArray(point) ? point[1] : point?.lat);
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lng) > 180 || Math.abs(lat) > 90) return null;
  return {
    x: (lng - MOCK_MAP_BOUNDS.west) / (MOCK_MAP_BOUNDS.east - MOCK_MAP_BOUNDS.west) * WIDTH,
    y: (MOCK_MAP_BOUNDS.north - lat) / (MOCK_MAP_BOUNDS.north - MOCK_MAP_BOUNDS.south) * HEIGHT
  };
}

function coordinate(number) {
  return Number(number).toFixed(2);
}

function projectedRoute(route) {
  return (Array.isArray(route) ? route : []).map(projectMapPoint).filter(Boolean);
}

const MARKER_PADDING = 56;
const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));

function size(value, fallback) {
  return Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : fallback;
}

function defaultOcclusions(width, height, snapshot) {
  const compact = width <= 600;
  const obstacles = [
    { x: 14, y: 14, width: Math.min(420, width - 28), height: 64 },
    { x: 16, y: height - (compact ? 100 : 120), width: width - 32, height: compact ? 74 : 90 },
    { x: width - (compact ? 54 : 70), y: height - (compact ? 270 : 335), width: compact ? 44 : 52, height: compact ? 158 : 195 }
  ];
  if (['NAVIGATING', 'PAUSED'].includes(snapshot?.status)) {
    obstacles.push({ x: 14, y: compact ? 90 : 98, width: Math.min(compact ? 290 : 390, width - 100), height: compact ? 84 : 112 });
  }
  if (['LOCATION_UNAVAILABLE', 'ROUTE_UNAVAILABLE'].includes(snapshot?.status)) {
    obstacles.push({ x: width * .12, y: height * .35, width: width * .76, height: Math.min(180, height * .4) });
  }
  return obstacles;
}

function sanitizeOcclusions(values, width, height) {
  return values.flatMap(value => {
    const { x, y, width: boxWidth, height: boxHeight } = value || {};
    if (![x, y, boxWidth, boxHeight].every(Number.isFinite) || boxWidth <= 0 || boxHeight <= 0) return [];
    const left = Math.max(0, x), top = Math.max(0, y);
    const right = Math.min(width, x + boxWidth), bottom = Math.min(height, y + boxHeight);
    return right > left && bottom > top ? [{ x: left, y: top, width: right - left, height: bottom - top }] : [];
  });
}

function pointIsClear(point, obstacles, radius = MARKER_PADDING) {
  return obstacles.every(box => point.x < box.x - radius || point.x > box.x + box.width + radius
    || point.y < box.y - radius || point.y > box.y + box.height + radius);
}

function safeAnchor(width, height, obstacles, desired) {
  const marginX = Math.min(MARKER_PADDING, width / 2), marginY = Math.min(MARKER_PADDING, height / 2);
  const xs = [desired.x], ys = [desired.y];
  for (let index = 0; index <= 12; index += 1) {
    xs.push(marginX + (width - 2 * marginX) * index / 12);
    ys.push(marginY + (height - 2 * marginY) * index / 12);
  }
  for (const box of obstacles) {
    xs.push(box.x - MARKER_PADDING - 1, box.x + box.width + MARKER_PADDING + 1);
    ys.push(box.y - MARKER_PADDING - 1, box.y + box.height + MARKER_PADDING + 1);
  }
  let best = null;
  for (const candidateX of xs) for (const candidateY of ys) {
    const point = { x: clamp(candidateX, marginX, width - marginX), y: clamp(candidateY, marginY, height - marginY) };
    if (!pointIsClear(point, obstacles)) continue;
    const score = ((point.x - desired.x) / width) ** 2 + ((point.y - desired.y) / height) ** 2;
    if (!best || score < best.score) best = { ...point, score };
  }
  // Extremely small canvases may have no room for a full marker between panels.
  // Keep it inside the canvas; real viewport geometry is still exposed to callers.
  return best ? { x: best.x, y: best.y, clear: true }
    : { x: clamp(desired.x, marginX, width - marginX), y: clamp(desired.y, marginY, height - marginY), clear: false };
}

function remainingRoute(route, focus) {
  if (route.length < 2) return [focus];
  let nearestIndex = 0, nearestDistance = Infinity;
  for (let index = 0; index < route.length - 1; index += 1) {
    const a = route[index], b = route[index + 1], dx = b.x - a.x, dy = b.y - a.y;
    const squaredLength = dx * dx + dy * dy;
    const progress = clamp(squaredLength ? ((focus.x - a.x) * dx + (focus.y - a.y) * dy) / squaredLength : 0, 0, 1);
    const squaredDistance = (focus.x - a.x - dx * progress) ** 2 + (focus.y - a.y - dy * progress) ** 2;
    if (squaredDistance < nearestDistance) { nearestDistance = squaredDistance; nearestIndex = index; }
  }
  return [focus, ...route.slice(nearestIndex + 1)];
}

/** Pure camera geometry. ViewBox and viewport share an aspect ratio, so SVG never silently crops it. */
export function getMapCamera(snapshot, { zoom = 1, viewportWidth = WIDTH, viewportHeight = HEIGHT, occlusions } = {}) {
  const screenWidth = size(viewportWidth, WIDTH), screenHeight = size(viewportHeight, HEIGHT);
  const route = projectedRoute(snapshot?.route);
  const focus = projectMapPoint(snapshot?.position) || route[0] || { x: WIDTH / 2, y: HEIGHT / 2 };
  const destination = route.at(-1) || focus;
  const obstacles = sanitizeOcclusions(Array.isArray(occlusions) ? occlusions : defaultOcclusions(screenWidth, screenHeight, snapshot), screenWidth, screenHeight);
  const desired = {
    x: screenWidth * (destination.x - focus.x > 30 ? .32 : destination.x - focus.x < -30 ? .68 : .52),
    y: screenHeight * (destination.y - focus.y > 30 ? .40 : destination.y - focus.y < -30 ? .64 : .52)
  };
  const anchor = safeAnchor(screenWidth, screenHeight, obstacles, desired);
  let fitScale = Math.max(screenWidth / WIDTH, screenHeight / HEIGHT);
  for (const point of remainingRoute(route, focus)) {
    const dx = point.x - focus.x, dy = point.y - focus.y;
    if (dx > 0) fitScale = Math.min(fitScale, Math.max(1, screenWidth - MARKER_PADDING - anchor.x) / dx);
    if (dx < 0) fitScale = Math.min(fitScale, Math.max(1, anchor.x - MARKER_PADDING) / -dx);
    if (dy > 0) fitScale = Math.min(fitScale, Math.max(1, screenHeight - MARKER_PADDING - anchor.y) / dy);
    if (dy < 0) fitScale = Math.min(fitScale, Math.max(1, anchor.y - MARKER_PADDING) / -dy);
  }
  const destinationAt = scale => ({ x: anchor.x + (destination.x - focus.x) * scale, y: anchor.y + (destination.y - focus.y) * scale });
  // A route overview should also keep its endpoint clear of cards, not merely in
  // the SVG bounds. Shrinking around the safe vehicle anchor preserves both.
  if (anchor.clear) for (let attempt = 0; attempt < 80 && !pointIsClear(destinationAt(fitScale), obstacles); attempt += 1) fitScale *= .9;
  const requestedZoom = clamp(size(zoom, 1), 1, 1.6);
  const pixelsPerMapUnit = Math.max(Number.EPSILON, fitScale * requestedZoom);
  const width = screenWidth / pixelsPerMapUnit, height = screenHeight / pixelsPerMapUnit;
  return Object.freeze({
    x: focus.x - anchor.x / pixelsPerMapUnit,
    y: focus.y - anchor.y / pixelsPerMapUnit,
    width, height, pixelsPerMapUnit, screenWidth, screenHeight,
    anchor: Object.freeze(anchor), focus: Object.freeze(focus),
    destination: Object.freeze(destinationAt(pixelsPerMapUnit)),
    overviewDestinationClear: pointIsClear(destinationAt(fitScale), obstacles)
  });
}

export function mapPointToViewport(point, camera) {
  const projected = projectMapPoint(point);
  return projected ? { x: (projected.x - camera.x) * camera.pixelsPerMapUnit, y: (projected.y - camera.y) * camera.pixelsPerMapUnit } : null;
}

function extendedCity(camera) {
  const rectangle = `x="${coordinate(camera.x)}" y="${coordinate(camera.y)}" width="${coordinate(camera.width)}" height="${coordinate(camera.height)}"`;
  return `<defs><pattern id="automotive-map-neighborhood" width="240" height="240" patternUnits="userSpaceOnUse">
    <rect width="240" height="240" fill="var(--map-bg,#e6ece5)"/>
    <g fill="var(--map-block,#d7dfd9)" stroke="var(--map-block-stroke,#cbd5cf)" stroke-width="1"><rect x="24" y="25" width="65" height="69" rx="8"/><rect x="136" y="25" width="78" height="61" rx="8"/><rect x="27" y="141" width="57" height="66" rx="8"/><rect x="136" y="139" width="77" height="74" rx="8"/></g>
    <path d="M0 113H240M113 0V240" stroke="var(--map-road-edge,#cdd6cf)" stroke-width="19"/><path d="M0 113H240M113 0V240" stroke="var(--map-road,#f6f6ee)" stroke-width="15"/>
    <path d="M37 39H73V73M149 153H195V192" fill="none" stroke="var(--map-block-stroke,#cbd5cf)" stroke-width="2" opacity=".5"/>
  </pattern></defs><rect ${rectangle} fill="var(--map-bg,#e6ece5)"/><rect ${rectangle} fill="url(#automotive-map-neighborhood)"/>`;
}

function pointsAttribute(points) {
  return points.map(point => `${coordinate(point.x)},${coordinate(point.y)}`).join(' ');
}

function buildingBlocks() {
  const columns = [24, 119, 232, 350, 454, 583, 703, 819, 934, 1054, 1174, 1315];
  const rows = [23, 135, 244, 363, 465, 574, 694, 807];
  return rows.flatMap((y, row) => columns.map((x, column) => {
    const width = 54 + ((row * 13 + column * 7) % 25);
    const height = 46 + ((row * 3 + column * 11) % 26);
    const inset = 9 + ((row + column) % 5);
    return `<g><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="8" fill="var(--map-block,#d7dfd9)" stroke="var(--map-block-stroke,#cbd5cf)" stroke-width="1"/><path d="M${x + inset} ${y + 12}h${Math.max(15, width - inset * 2)}v${Math.max(12, height - 26)}" fill="none" stroke="var(--map-block-stroke,#cbd5cf)" stroke-width="2" opacity=".52"/></g>`;
  })).join('');
}

function neighborhoodRoads() {
  const verticals = [101, 215, 333, 438, 566, 686, 800, 916, 1037, 1157, 1295];
  const horizontals = [113, 222, 343, 447, 554, 675, 790];
  const path = verticals.map(x => `M${x} -30V930`).concat(horizontals.map(y => `M-30 ${y}H1430`)).join(' ');
  return `<path d="${path}" fill="none" stroke="var(--map-road-edge,#cdd6cf)" stroke-width="19"/><path d="${path}" fill="none" stroke="var(--map-road,#f6f6ee)" stroke-width="15"/>`;
}

function trees(points) {
  return points.map(([x, y, radius = 12]) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="var(--map-park,#b9d0b1)"/><circle cx="${x - 2}" cy="${y - 3}" r="${radius * .64}" fill="var(--map-block-stroke,#9bbca0)" opacity=".48"/>`).join('');
}

function parks(label) {
  return `<g>
    <path d="M604 25H970Q1000 25 1000 56V164Q1000 196 968 196H615Q586 196 586 169V56Q586 25 604 25Z" fill="var(--map-park,#bdd4b6)" opacity=".88"/>
    <path d="M603 177C688 140 740 149 774 98S866 45 978 63M656 28C670 83 704 103 749 109S893 147 974 178" fill="none" stroke="var(--map-road,#f6f6ee)" stroke-width="9" opacity=".8"/>
    ${trees([[621,65,16],[646,114,13],[683,58,15],[709,167,13],[829,58,16],[870,92,12],[915,58,15],[946,118,17],[895,169,13],[617,148,11]])}
    <text x="822" y="133" text-anchor="middle" font-size="20" font-weight="600" fill="var(--map-text,#607469)" paint-order="stroke" stroke="var(--map-park,#bdd4b6)" stroke-width="7">${label('garden')}</text>
    <path d="M25 598Q25 578 49 578H287Q317 578 317 605V843Q317 866 290 866H47Q25 866 25 841Z" fill="var(--map-park,#bdd4b6)" opacity=".8"/>
    <path d="M50 642C151 609 246 639 277 708S176 826 71 807M172 598C140 679 155 736 253 831" fill="none" stroke="var(--map-road,#f6f6ee)" stroke-width="8" opacity=".8"/>
    ${trees([[63,605,15],[115,608,14],[227,603,16],[281,643,16],[63,728,17],[86,781,13],[286,781,15],[210,826,12],[52,841,15],[248,860,13]])}
    <ellipse cx="169" cy="734" rx="52" ry="30" fill="var(--map-water,#a9d0d0)" opacity=".75"/>
    <rect x="936" y="468" width="76" height="72" rx="18" fill="var(--map-park,#bdd4b6)" opacity=".66"/>
    ${trees([[953,484,10],[987,492,12],[963,522,11]])}
  </g>`;
}

function waterfront(label, camera) {
  const top = coordinate(Math.min(-100, camera.y - 100));
  const bottom = coordinate(Math.max(1000, camera.y + camera.height + 100));
  const right = coordinate(Math.max(1500, camera.x + camera.width + 100));
  return `<g>
    <path d="M1300 ${top}V-35C1200 120 1360 235 1250 335C1170 420 1190 525 1280 590C1350 650 1260 735 1272 830L1290 935V${bottom}H${right}V${top}Z" fill="var(--map-water,#a9d0d0)"/>
    <path d="M1278 -35C1180 120 1338 235 1228 335C1148 420 1168 525 1258 590C1328 650 1238 735 1250 830L1268 935" fill="none" stroke="var(--map-park,#bdd4b6)" stroke-width="22" opacity=".8"/>
    <path d="M1260 -35C1162 120 1320 235 1210 335C1130 420 1150 525 1240 590C1310 650 1220 735 1232 830L1250 935" fill="none" stroke="var(--map-road-edge,#cdd6cf)" stroke-width="18"/>
    <path d="M1260 -35C1162 120 1320 235 1210 335C1130 420 1150 525 1240 590C1310 650 1220 735 1232 830L1250 935" fill="none" stroke="var(--map-road,#f6f6ee)" stroke-width="13"/>
    <path d="M1294 384C1335 399 1377 399 1414 384M1286 404C1329 419 1373 419 1414 404M1300 671C1331 683 1371 683 1414 670M1294 692C1335 705 1380 705 1414 694" fill="none" stroke="var(--map-road,#f6f6ee)" stroke-width="2" opacity=".3"/>
    <path d="M1250 813H1338M1251 839H1318" fill="none" stroke="var(--map-block-stroke,#cbd5cf)" stroke-width="9" stroke-linecap="round"/>
    <text x="1323" y="525" text-anchor="middle" font-size="23" letter-spacing="5" fill="var(--map-text,#607469)" opacity=".65">${label('lake')}</text>
    <text x="1184" y="725" text-anchor="middle" font-size="17" fill="var(--map-text,#607469)" opacity=".75" transform="rotate(-78 1184 725)">${label('waterfront')}</text>
  </g>`;
}

function arterialRoads() {
  const curves = 'M-40 701C219 678 305 515 476 517S762 557 909 416S1136 302 1248 267 M119 -50C137 130 260 217 372 300S661 372 761 486S1007 686 1232 756';
  return `<path d="${curves}" fill="none" stroke="var(--map-road-edge,#cdd6cf)" stroke-width="34"/><path d="${curves}" fill="none" stroke="var(--map-road,#f6f6ee)" stroke-width="27"/><path d="${curves}" fill="none" stroke="var(--map-road-edge,#cdd6cf)" stroke-width="1.5" stroke-dasharray="14 15" opacity=".75"/>`;
}

function routeRoads() {
  return BASE_ROUTES.map(route => {
    const points = pointsAttribute(projectedRoute(route));
    return `<polyline points="${points}" fill="none" stroke="var(--map-road-edge,#cdd6cf)" stroke-width="36" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${points}" fill="none" stroke="var(--map-road,#f6f6ee)" stroke-width="29" stroke-linejoin="round" stroke-linecap="round"/>`;
  }).join('');
}

function vehicleAngle(position, route) {
  if (!position || route.length < 2) return 0;
  let nearest = { distance: Infinity, angle: 0 };
  for (let index = 0; index < route.length - 1; index += 1) {
    const a = route[index], b = route[index + 1];
    const dx = b.x - a.x, dy = b.y - a.y;
    const length = dx * dx + dy * dy;
    const progress = Math.max(0, Math.min(1, length ? ((position.x - a.x) * dx + (position.y - a.y) * dy) / length : 0));
    const distance = (position.x - a.x - dx * progress) ** 2 + (position.y - a.y - dy * progress) ** 2;
    if (distance < nearest.distance) nearest = { distance, angle: Math.atan2(dy, dx) * 180 / Math.PI + 90 };
  }
  return nearest.angle;
}

function navigationOverlay(snapshot, camera) {
  const route = projectedRoute(snapshot?.route);
  if (route.length < 2) return '';
  const points = pointsAttribute(route);
  const unavailable = ['LOCATION_UNAVAILABLE', 'ROUTE_UNAVAILABLE'].includes(snapshot?.status);
  const color = unavailable ? 'var(--map-muted,#7f958a)' : 'var(--accent,#65d9ad)';
  const destination = route.at(-1);
  const start = route[0];
  const position = snapshot?.position ? projectMapPoint(snapshot.position) : null;
  const markerScale = coordinate(1 / camera.pixelsPerMapUnit);
  const chevron = position ? `<g class="map-vehicle" transform="translate(${coordinate(position.x)} ${coordinate(position.y)}) scale(${markerScale})">
    <circle r="42" fill="${color}" opacity=".14"/>
    <circle r="29" fill="var(--map-road,#f6f6ee)" stroke="${color}" stroke-width="3.5"/>
    <g transform="rotate(${coordinate(vehicleAngle(position, route))})"><path d="M0 -18 14 15 0 9 -14 15Z" fill="#185d48" stroke="var(--map-road,#f6f6ee)" stroke-width="2.2" stroke-linejoin="round"/></g>
  </g>` : '';
  return `<g class="map-navigation" aria-hidden="true">
    <polyline points="${points}" fill="none" stroke="#155940" stroke-width="18" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity="${unavailable ? '.3' : '.82'}"/>
    <polyline class="map-route" points="${points}" fill="none" stroke="${color}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    <g transform="translate(${coordinate(start.x)} ${coordinate(start.y)}) scale(${markerScale})"><circle r="8" fill="var(--map-road,#f6f6ee)" stroke="#155940" stroke-width="3"/></g>
    <g class="map-destination" transform="translate(${coordinate(destination.x)} ${coordinate(destination.y)}) scale(${markerScale})">
      <ellipse cx="0" cy="3" rx="20" ry="7" fill="#163e2e" opacity=".16"/>
      <path d="M0 0C-5 -8 -19 -21 -19 -34A19 19 0 0 1 19 -34C19 -21 5 -8 0 0Z" fill="#164e3b" stroke="var(--map-road,#f6f6ee)" stroke-width="3"/>
      <circle cx="0" cy="-34" r="7" fill="${color}"/>
    </g>
    ${chevron}
  </g>`;
}

/**
 * A local, illustrative city scene. Geographic numbers only align its fixtures;
 * this SVG is not a surveyed map and does not load external tiles or directions.
 */
export function renderMap(navSnapshot, { t, zoom = 1, viewportWidth, viewportHeight, occlusions } = {}) {
  const label = key => escapeXml(typeof t === 'function' ? t(key) : DEFAULT_LABELS[key] || key);
  const camera = getMapCamera(navSnapshot, { zoom, viewportWidth, viewportHeight, occlusions });
  const viewBox = [camera.x, camera.y, camera.width, camera.height].map(coordinate).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="automotive-map" viewBox="${viewBox}" role="img" aria-label="${label('mockMap')}" data-map-source="fictional" data-camera-anchor="${coordinate(camera.anchor.x)},${coordinate(camera.anchor.y)}" preserveAspectRatio="xMidYMid slice" style="display:block;width:100%;height:100%;overflow:hidden">
    <title>${label('mockMap')}</title>
    ${extendedCity(camera)}
    <g font-family="Inter,Segoe UI,Microsoft YaHei,sans-serif">
      ${buildingBlocks()}
      ${neighborhoodRoads()}
      ${parks(label)}
      ${arterialRoads()}
      ${waterfront(label, camera)}
      ${routeRoads()}
      <g fill="var(--map-text,#607469)" opacity=".8" aria-hidden="true">
        <text x="45" y="58" font-size="15" font-weight="650" letter-spacing="4">${label('demoCity')}</text>
        <text x="662" y="408" text-anchor="middle" font-size="27" font-weight="600" letter-spacing="6">${label('downtown')}</text>
        <text x="655" y="223" text-anchor="middle" font-size="14">${label('stationRoad')}</text>
        <text x="1088" y="777" text-anchor="middle" font-size="14">${label('harborRoad')}</text>
        <text x="1111" y="529" text-anchor="middle" font-size="14" transform="rotate(-57 1111 529)">${label('lakeRoad')}</text>
      </g>
      ${navigationOverlay(navSnapshot, camera)}
    </g>
  </svg>`;
}

export default renderMap;
