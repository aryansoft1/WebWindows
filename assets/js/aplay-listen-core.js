(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.APlayListenCore = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const text = value => typeof value === 'string' ? value.trim().slice(0, 600) : '';
  const seconds = value => Number.isFinite(Number(value)) && Number(value) > 0 ? Math.round(Number(value)) : 0;
  function safeUrl(value, allowedDomain) {
    try {
      const url = new URL(value);
      const host = url.hostname.toLowerCase();
      if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) return '';
      if (!host.includes('.') || /(^|\.)(localhost|local|internal|test|invalid)$/.test(host) || /^[\d.]+$/.test(host) || host.includes(':')) return '';
      if (allowedDomain && host !== allowedDomain && !host.endsWith('.' + allowedDomain)) return '';
      return url.href;
    } catch (_) { return ''; }
  }
  function creativeCommons(value) {
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol) || url.hostname !== 'creativecommons.org' || url.username || url.password || url.port) return null;
      const match = url.pathname.match(/^\/licenses\/(by(?:-nc)?(?:-sa|-nd)?)\/(1\.0|2\.0|2\.5|3\.0|4\.0)\/?$/);
      if (!match) return null;
      return { label: 'CC ' + match[1].toUpperCase() + ' ' + match[2], url: 'https://creativecommons.org/licenses/' + match[1] + '/' + match[2] + '/' };
    } catch (_) { return null; }
  }
  function normalizeAudius(payload) {
    const data = Array.isArray(payload?.data) ? payload.data : [];
    const result = [], seen = new Set();
    for (const item of data) {
      const id = typeof item?.id === 'string' ? item.id : '';
      if (!/^[A-Za-z0-9]{1,64}$/.test(id) || !text(item.title) || seen.has(id)) continue;
      // API availability is not a licence to bypass an artist's streaming gate.
      if (item.is_streamable !== true || item.is_available !== true || item.is_stream_gated === true || item.access?.stream === false) continue;
      if (item.is_unlisted === true || item.is_delete === true || item.is_deleted === true || item.hidden === true || item.is_hidden === true || item.disallow_streaming === true || item.is_api_streaming_allowed === false) continue;
      if (item.stream_conditions && Object.keys(item.stream_conditions).length > 0) continue;
      if (item.allowed_api_keys !== undefined && item.allowed_api_keys !== null) continue;
      if (item.access_authorities && Object.keys(item.access_authorities).length > 0) continue;
      if (item.is_scheduled_release === true || (item.release_date && Date.parse(item.release_date) > Date.now())) continue;
      if (Number(item.price) > 0 || Number(item.price_amount) > 0 || item.is_premium === true) continue;
      const artwork = item.artwork || {};
      const cover = [artwork['480x480'], artwork['150x150'], artwork['1000x1000']].map(value => safeUrl(value)).find(Boolean) || '';
      const handle = text(item.user?.handle), slug = text(item.slug);
      const rawPermalink = text(item.permalink);
      const permalink = safeUrl(/^\/(?!\/)/.test(rawPermalink) ? 'https://audius.co' + rawPermalink : rawPermalink, 'audius.co');
      const sourceUrl = permalink || (/^[A-Za-z0-9_-]{1,64}$/.test(handle) ? 'https://audius.co/' + encodeURIComponent(handle) + (/^[A-Za-z0-9_-]{1,220}$/.test(slug) ? '/' + encodeURIComponent(slug) : '') : 'https://audius.co/');
      result.push({ id: 'audius:' + id, provider: 'audius', providerId: id, title: text(item.title), artist: text(item.user?.name) || handle, album: text(item.album_name), genre: text(item.genre), cover, duration: seconds(item.duration), stream: 'https://api.audius.co/v1/tracks/' + id + '/stream', sourceUrl, license: text(item.license) || 'Audius streaming terms' });
      seen.add(id);
    }
    return result;
  }
  function normalizeJamendo(payload) {
    const data = Array.isArray(payload?.results) ? payload.results : [];
    const result = [], seen = new Set();
    for (const item of data) {
      const id = String(item?.id || '');
      const stream = safeUrl(item?.audio, 'jamendo.com');
      const license = creativeCommons(item?.license_ccurl);
      if (!/^\d{1,12}$/.test(id) || !text(item.name) || !stream || !license || seen.has(id)) continue;
      const genre = text(item.musicinfo?.tags?.genres?.[0]) || text(item.genre);
      result.push({ id: 'jamendo:' + id, provider: 'jamendo', providerId: id, title: text(item.name), artist: text(item.artist_name), album: text(item.album_name), genre, cover: safeUrl(item.image || item.album_image), duration: seconds(item.duration), stream, sourceUrl: 'https://www.jamendo.com/track/' + id, license: license.label, licenseUrl: license.url });
      seen.add(id);
    }
    return result;
  }
  function selectBatch(tracks, options = {}) {
    const seen = new Set(options.seen || []), blocked = new Set(options.blocked || []);
    const likes = Array.isArray(options.likes) ? options.likes : [];
    const likedIds = new Set(likes.map(item => typeof item === 'string' ? item : item?.id));
    const likedArtists = new Set(likes.map(item => text(item?.artist).toLowerCase()).filter(Boolean));
    const likedGenres = new Set(likes.map(item => text(item?.genre).toLowerCase()).filter(Boolean));
    const genre = text(options.genre).toLowerCase();
    const random = typeof options.random === 'function' ? options.random : Math.random;
    const requestedLimit = options.limit === undefined ? 20 : Math.floor(Number(options.limit));
    const limit = Number.isFinite(requestedLimit) ? Math.max(0, Math.min(100, requestedLimit)) : 20;
    const unique = new Set();
    const candidates = [];
    for (const track of Array.isArray(tracks) ? tracks : []) {
      if (!track || typeof track.id !== 'string' || !track.id || unique.has(track.id) || seen.has(track.id) || blocked.has(track.id) || !safeUrl(track.stream)) continue;
      unique.add(track.id);
      const artist = text(track.artist).toLowerCase(), trackGenre = text(track.genre).toLowerCase();
      if (genre && trackGenre !== genre) continue;
      const sample = Number(random());
      const jitter = Number.isFinite(sample) ? Math.max(0, Math.min(1, sample)) : 0.5;
      const affinity = (likedIds.has(track.id) ? 0.4 : 0) + (artist && likedArtists.has(artist) ? 0.25 : 0) + (trackGenre && likedGenres.has(trackGenre) ? 0.15 : 0);
      candidates.push({ track, score: jitter + affinity });
    }
    candidates.sort((a, b) => b.score - a.score);
    const chosen = [], artistCounts = new Map();
    while (chosen.length < limit && candidates.length) {
      // A small repeat-artist penalty keeps the recommendations from becoming a single-artist loop.
      let best = 0, bestScore = -Infinity;
      for (let i = 0; i < candidates.length; i++) {
        const artist = text(candidates[i].track.artist).toLowerCase();
        const score = candidates[i].score - (artistCounts.get(artist) || 0) * 0.35;
        if (score > bestScore) { best = i; bestScore = score; }
      }
      const [{ track }] = candidates.splice(best, 1);
      chosen.push(track);
      const artist = text(track.artist).toLowerCase();
      if (artist) artistCounts.set(artist, (artistCounts.get(artist) || 0) + 1);
    }
    return chosen;
  }
  return Object.freeze({ normalizeAudius, normalizeJamendo, selectBatch });
});
