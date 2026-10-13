/** Fictional playlist transport: no media URLs, no audio output, no timers. */
const TRACKS = Object.freeze([
  Object.freeze({ id: 'morning', titleKey: 'trackMorning', artistKey: 'artistWebWindowsStudio', durationSeconds: 228 }),
  Object.freeze({ id: 'coastline', titleKey: 'trackCoastline', artistKey: 'artistWebWindowsStudio', durationSeconds: 254 }),
  Object.freeze({ id: 'night', titleKey: 'trackNight', artistKey: 'artistWebWindowsStudio', durationSeconds: 206 })
]);

export class MockMediaAdapter {
  constructor({ volume = 35 } = {}) {
    this._listeners = new Set();
    this._playing = false;
    this._trackIndex = 0;
    this._time = 0;
    this._volume = Number.isFinite(volume) ? Math.max(0, Math.min(100, volume)) : 35;
  }

  getSnapshot() {
    const track = TRACKS[this._trackIndex];
    return Object.freeze({
      status: this._playing ? 'PLAYING' : 'PAUSED',
      playing: this._playing,
      track,
      trackIndex: this._trackIndex,
      trackCount: TRACKS.length,
      currentTimeSeconds: this._time,
      durationSeconds: track.durationSeconds,
      progress: this._time / track.durationSeconds,
      volume: this._volume,
      simulated: true,
      source: 'mock',
      audioOutput: false
    });
  }

  subscribe(listener) {
    if (typeof listener !== 'function') throw new TypeError('Media subscriber must be a function.');
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  _emit() {
    const snapshot = this.getSnapshot();
    for (const listener of this._listeners) listener(snapshot);
    return snapshot;
  }

  toggle() {
    this._playing = !this._playing;
    return this._emit();
  }

  next() {
    this._trackIndex = (this._trackIndex + 1) % TRACKS.length;
    this._time = 0;
    return this._emit();
  }

  previous() {
    this._trackIndex = (this._trackIndex + TRACKS.length - 1) % TRACKS.length;
    this._time = 0;
    return this._emit();
  }

  advance(seconds) {
    if (!this._playing || !Number.isFinite(seconds) || seconds <= 0) return this.getSnapshot();
    // Reduce very large host deltas to one fictional playlist cycle.
    const playlistDuration = TRACKS.reduce((sum, track) => sum + track.durationSeconds, 0);
    let remaining = seconds % playlistDuration;
    while (remaining >= TRACKS[this._trackIndex].durationSeconds - this._time) {
      remaining -= TRACKS[this._trackIndex].durationSeconds - this._time;
      this._trackIndex = (this._trackIndex + 1) % TRACKS.length;
      this._time = 0;
    }
    this._time += remaining;
    return this._emit();
  }

  setVolume(value) {
    if (!Number.isFinite(value)) throw new TypeError('Media volume must be a finite number.');
    this._volume = Math.max(0, Math.min(100, value));
    return this._emit();
  }
}

export const MOCK_TRACKS = TRACKS;
export default MockMediaAdapter;
