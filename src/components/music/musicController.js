// Plain audio engine with no React in it, so the player UI and the robot can both listen.
// Events: MUSIC_PLAY, MUSIC_PAUSE, MUSIC_STOP, TRACK_CHANGE, AUDIO_ENERGY_UPDATE, and 'state' for the UI.
const ENERGY_INTERVAL = 50; // ms between energy events, about 20 a second
const LOOPS = ['all', 'one', 'off'];
const LOAD_TIMEOUT = 12000; // spinner must never spin forever: give up and offer retry
const clamp = (v) => Math.min(Math.max(Number(v) || 0, 0), 1);

export class MusicController extends EventTarget {
  constructor(playlist, volume = 0.2) {
    super();
    this.playlist = playlist;
    this.state = { status: 'idle', index: 0, volume: clamp(volume), muted: false, loop: 'all', error: null }; // status: idle | loading | playing | paused | error
    this.audio = null; this.context = null; this.analyser = null; this.gain = null;
    this.wanted = false; this.timer = 0; this.loadTimer = 0; this.failedTracks = new Set();
  }

  get track() { return this.playlist[this.state.index] ?? null; }
  subscribe = (fn) => { this.addEventListener('state', fn); return () => this.removeEventListener('state', fn); };
  snapshot = () => this.state;
  set(patch) { this.state = { ...this.state, ...patch }; this.dispatchEvent(new Event('state')); }
  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }

  // Created on the first press of play: browsers only allow audio after a click, and nothing downloads before that.
  setup() {
    if (this.audio) return;
    const a = new Audio(); a.preload = 'auto'; this.audio = a; // stream progressively; never wait for the full file
    a.addEventListener('waiting', () => { if (this.wanted) { this.set({ status: 'loading' }); this.armLoadTimeout(); } });
    a.addEventListener('stalled', () => { if (this.wanted) this.armLoadTimeout(); });
    a.addEventListener('playing', () => { this.clearLoadTimeout(); this.failedTracks.clear(); this.set({ status: 'playing', error: null }); this.emit('MUSIC_PLAY', { track: this.track }); this.listen(); });
    a.addEventListener('pause', () => { if (a.ended || this.state.status === 'error' || !a.src) return; if (!this.wanted) { this.set({ status: 'paused' }); this.emit('MUSIC_PAUSE'); } this.stopListening(); });
    a.addEventListener('ended', () => this.ended());
    a.addEventListener('error', () => { if (a.getAttribute('src')) this.trackFailed(); });
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.context = new Ctx();
      this.analyser = this.context.createAnalyser(); this.analyser.fftSize = 512; this.analyser.smoothingTimeConstant = 0.72;
      this.gain = this.context.createGain();
      // The analyser sits before the gain, so the robot hears the music even when the volume is low.
      this.context.createMediaElementSource(a).connect(this.analyser); this.analyser.connect(this.gain); this.gain.connect(this.context.destination);
      this.bins = new Uint8Array(this.analyser.frequencyBinCount);
    } catch { this.context = this.analyser = this.gain = null; } // still plays, just without analysis
    this.applyVolume();
  }

  armLoadTimeout() {
    this.clearLoadTimeout();
    this.loadTimer = setTimeout(() => {
      if (this.state.status === 'loading') { this.wanted = false; this.audio?.pause(); this.fail('Music is taking too long to load. Tap play to retry.'); }
    }, LOAD_TIMEOUT);
  }
  clearLoadTimeout() { clearTimeout(this.loadTimer); this.loadTimer = 0; }

  // Warm up metadata/first bytes on hover or focus, before the actual press.
  preload() { // hover/focus intent only: warm the browser cache so play starts instantly
    const src = this.track?.src;
    if (!src || this.preloaded === src) return;
    this.preloaded = src;
    const a = new Audio(); a.preload = 'auto'; a.src = src; a.load();
  }

  // A broken track skips to the next one; only when every track failed do we show an error.
  trackFailed() {
    this.failedTracks.add(this.state.index);
    if (this.wanted && this.failedTracks.size < this.playlist.length) this.step(1);
    else this.fail("This track couldn't be loaded. Tap play to retry.");
  }

  applyVolume() {
    if (!this.audio) return;
    const v = this.state.muted ? 0 : this.state.volume ** 2; // squared: closer to how loudness is heard
    if (this.gain) this.gain.gain.setTargetAtTime(v, this.context.currentTime, 0.03); else this.audio.volume = v;
  }

  // The browser's own loop has no gap; 'ended' covers the other cases.
  applyLoop() { if (this.audio) this.audio.loop = this.state.loop === 'one' || (this.state.loop === 'all' && this.playlist.length === 1); }

  // silent: autoplay attempts that the browser blocks fail quietly (no error shown), returns false.
  async play(index = this.state.index, { silent = false } = {}) {
    if (!this.playlist.length) return false;
    this.setup();
    const src = this.playlist[index].src, changed = this.audio.getAttribute('src') !== src || this.state.status === 'error';
    this.wanted = true; this.applyLoop();
    if (changed) { this.audio.src = src; this.set({ index }); this.emit('TRACK_CHANGE', { track: this.track, index }); }
    this.set({ status: 'loading', error: null }); this.armLoadTimeout();
    try { await this.context?.resume(); await this.audio.play(); return true; } catch (e) { this.clearLoadTimeout();
      if (e.name === 'AbortError') return false; // replaced by a newer request
      if (silent && e.name === 'NotAllowedError') { this.wanted = false; this.set({ status: 'idle', error: null }); return false; }
      this.fail(e.name === 'NotAllowedError' ? 'The browser blocked playback. Press play again.' : "This track couldn't be played.");
      return false;
    }
  }

  pause() { this.wanted = false; this.clearLoadTimeout(); this.audio?.pause(); if (this.state.status === 'loading') { this.set({ status: 'paused' }); this.emit('MUSIC_PAUSE'); } }
  toggle() { if (this.wanted) this.pause(); else this.play(); }
  stop() { this.wanted = false; this.clearLoadTimeout(); if (this.audio) { this.audio.pause(); this.audio.currentTime = 0; } this.set({ status: 'idle' }); this.stopListening(); this.emit('MUSIC_STOP'); }
  fail(error) { if (this.state.status === 'error') return; this.wanted = false; this.clearLoadTimeout(); this.set({ status: 'error', error }); this.stopListening(); this.emit('MUSIC_STOP'); }

  step(by) {
    const n = this.playlist.length; if (!n) return;
    const index = (this.state.index + by + n) % n;
    if (this.wanted || this.state.status === 'error') this.play(index);
    else { this.audio?.removeAttribute('src'); this.set({ index, status: 'idle' }); this.emit('TRACK_CHANGE', { track: this.track, index }); }
  }
  next() { this.step(1); }
  previous() { if (this.audio && this.audio.currentTime > 3) this.audio.currentTime = 0; else this.step(-1); }
  ended() {
    const last = this.state.index === this.playlist.length - 1;
    if (this.state.loop === 'one') { this.audio.currentTime = 0; this.play(); }
    else if (last && this.state.loop === 'off') this.stop();
    else if (this.playlist.length === 1) { this.audio.currentTime = 0; this.play(); }
    else this.next();
  }

  setVolume(v) { this.set({ volume: clamp(v), muted: false }); this.applyVolume(); }
  toggleMute() { this.set({ muted: !this.state.muted }); this.applyVolume(); }
  cycleLoop() { this.set({ loop: LOOPS[(LOOPS.indexOf(this.state.loop) + 1) % LOOPS.length] }); this.applyLoop(); }

  /** Frequency data for a visualizer. Returns the same array each time; null when not analysing. */
  frequencies() { if (!this.analyser) return null; this.analyser.getByteFrequencyData(this.bins); return this.bins; }

  // Measures loudness and bass, and flags a beat when bass jumps above its recent average.
  listen() {
    clearInterval(this.timer);
    if (!this.analyser) return;
    let energy = 0, average = 0, last = 0, count = -1;
    this.timer = setInterval(() => {
      if (document.hidden) return;
      const b = this.frequencies(), hz = this.context.sampleRate / this.analyser.fftSize, edge = Math.max(2, Math.round(160 / hz));
      let bass = 0, all = 0; const top = Math.min(b.length, Math.round(6000 / hz));
      for (let i = 0; i < top; i++) { all += b[i]; if (i < edge) bass += b[i]; }
      bass /= edge * 255; all /= top * 255;
      energy += (Math.min(bass * 0.6 + all * 0.9, 1) - energy) * 0.25;
      const now = performance.now(), bpm = this.track?.bpm;
      let beat, accent;
      if (bpm) { // known tempo: read the beat straight off the playhead
        const n = Math.floor((this.audio.currentTime + 0.03) * bpm / 60);
        beat = n !== count; accent = beat && n % 2 === 0; count = n;
      } else beat = accent = bass > 0.25 && bass > average * 1.12 + 0.015 && now - last > 280;
      if (beat) last = now;
      average += (bass - average) * 0.14;
      this.emit('AUDIO_ENERGY_UPDATE', { energy, bass, beat, accent, time: now });
    }, ENERGY_INTERVAL);
  }
  stopListening() { clearInterval(this.timer); this.timer = 0; }

  /** Release audio hardware. The controller can be played again afterwards. */
  destroy() {
    this.wanted = false; this.clearLoadTimeout(); this.stopListening();
    if (this.audio) { this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load(); }
    this.context?.close().catch(() => {});
    this.audio = this.context = this.analyser = this.gain = null;
    this.state = { ...this.state, status: 'idle', error: null };
  }
}
