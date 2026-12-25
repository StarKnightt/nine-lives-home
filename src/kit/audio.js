// All sound is synthesised with Web Audio: no files. A song sequencer clocked by the GAME (so
// visuals can land on the beat), an arrangement that grows with progress, ambience beds for the
// place (wind, rain, waves, river, crowd, city hum, fire, crickets, birds), and soft one-shot SFX.
//
// Signal path: voices -> music bus (low-pass that opens with progress) -> master -> compressor
// (-16 dB, 4:1) -> speakers, with sends to a convolver whose impulse is generated decaying noise.
// An analyser taps the final mix so the check can assert "not silent, not clipping".

const NOTE = { C: -9, 'C#': -8, Db: -8, D: -7, 'D#': -6, Eb: -6, E: -5, F: -4, 'F#': -3, Gb: -3, G: -2, 'G#': -1, Ab: -1, A: 0, 'A#': 1, Bb: 1, B: 2 };
/** 'A4' -> 440. Sharps (#) and flats (b) both work. */
export function hz(n) {
  const m = /^([A-G](?:#|b)?)(-?\d)$/.exec(n);
  if (!m) throw new Error('bad note ' + n);
  return 440 * Math.pow(2, (NOTE[m[1]] + (parseInt(m[2], 10) - 4) * 12) / 12);
}

export class Sound {
  constructor() {
    this.ctx = null; this.muted = false; this.song = null;
    this.songT = 0; this.playing = false; this.level = 0; this.nextStep = 0;
    this.ambLv = {}; this.ambNodes = {}; this.ambT = {};
  }

  /** Call from a user gesture. Safe to call again (resumes a suspended context). */
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running' && this.ctx.state !== 'closed' && !this._paused) this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = (this.ctx = new AC());
      this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.72;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
      this.master.connect(comp); comp.connect(ctx.destination);
      this.tap = ctx.createAnalyser(); this.tap.fftSize = 2048; comp.connect(this.tap);
      this.music = ctx.createGain(); this.music.gain.value = 0.9; this.music.connect(this.master);
      this.sfx = ctx.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.master);
      this.amb = ctx.createGain(); this.amb.gain.value = 1; this.amb.connect(this.master);
      this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 2600; this.tone.Q.value = 0.3;
      this.musicIn = ctx.createGain(); this.musicIn.connect(this.tone); this.tone.connect(this.music);
      const len = Math.floor(ctx.sampleRate * 2.4), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) { const t = i / len; lp += (Math.random() * 2 - 1 - lp) * (0.55 - t * 0.4); d[i] = lp * Math.pow(1 - t, 2.6); }
      }
      this.rev = ctx.createConvolver(); this.rev.buffer = ir;
      const revOut = ctx.createGain(); revOut.gain.value = 0.5; this.rev.connect(revOut); revOut.connect(this.master);
      this.revSend = ctx.createGain(); this.revSend.gain.value = this.song?.reverb ?? 0.5; this.revSend.connect(this.rev); this.tone.connect(this.revSend);
      const sfxRev = ctx.createGain(); sfxRev.gain.value = 0.3; sfxRev.connect(this.rev); this.sfx.connect(sfxRev);
      const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
      for (const [k, v] of Object.entries(this.ambLv)) this._ambBed(k, v);
      if (this.song) this.setLevel(this.level);
    } catch { this.ctx = null; }
  }
  get ok() { return !!this.ctx && this.ctx.state === 'running'; }
  now() { return this.ctx.currentTime; }
  /** Peak and RMS of the last ~43 ms of the final mix. */
  meter() {
    if (!this.ok || !this.tap) return null;
    const buf = new Float32Array(this.tap.fftSize);
    this.tap.getFloatTimeDomainData(buf);
    let peak = 0, sum = 0;
    for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i]); if (v > peak) peak = v; sum += v * v; }
    return { peak, rms: Math.sqrt(sum / buf.length) };
  }
  toggleMute() { this.muted = !this.muted; if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.now(), 0.03); return this.muted; }
  pause() { this._paused = true; if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  resume() { this._paused = false; if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }

  // ------------------------------------------------------------ building blocks
  _env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  _osc(type, f, t, dur, out, detune = 0) {
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
    o.connect(out); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  _noise(t, dur, out, rate = 1) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf; s.playbackRate.value = rate; s.loop = true;
    s.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05);
    return s;
  }
  _gain(out, v = 1) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(out); return g; }
  _filter(type, f, q, out) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(out); return b; }

  // ------------------------------------------------------------ voices (f in Hz, t on the audio clock)
  /** Music box: sine partials 1, 3.01, 5.4. Bright, tender. */
  box(f, t, vel, out = this.musicIn, dur = 1.1) {
    for (const [m, a, d] of [[1, 1, 1], [3.01, 0.3, 0.3], [5.4, 0.1, 0.12]]) { const g = this._gain(out, 0); this._env(g, t, 0.003, vel * a, dur * d); this._osc('sine', f * m, t, dur * d, g, m === 1 ? (Math.random() - 0.5) * 6 : 0); }
  }
  /** Bell: partials 1, 2, 2.76, 5.4. */
  bell(f, t, vel, out = this.sfx, dur = 2) {
    for (const [m, a, d] of [[1, 1, 1], [2, 0.45, 0.6], [2.76, 0.28, 0.42], [5.4, 0.1, 0.2]]) { const g = this._gain(out, 0); this._env(g, t, 0.003, vel * a, dur * d); this._osc('sine', f * m, t, dur * d, g); }
  }
  /** Soft pad: triangle plus detuned saw through a low-pass, one swell per chord. */
  pad(freqs, t, dur, vel, bright = false) {
    const g = this._gain(this.musicIn, 0), f = this._filter('lowpass', bright ? 1500 : 820, 0.4, g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.45);
    g.gain.setValueAtTime(vel, t + Math.max(0.5, dur - 0.1)); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.7);
    for (const fr of freqs) { this._osc('triangle', fr, t, dur + 0.8, f, -6); this._osc('sawtooth', fr, t, dur + 0.8, f, 7); }
  }
  bass(f, t, dur, vel, out = this.musicIn) {
    const g = this._gain(out, 0), lp = this._filter('lowpass', 420, 0.7, g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    this._osc('sine', f, t, dur, lp); this._osc('triangle', f * 2, t, dur, lp);
  }
  /** Plucked string: triangle with a closing low-pass. */
  pluck(f, t, vel, out = this.musicIn, dur = 0.34) {
    const g = this._gain(out, 0), lp = this._filter('lowpass', 2600, 0.7, g);
    lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.25);
    this._env(g, t, 0.004, vel, dur); this._osc('triangle', f, t, dur + 0.06, lp);
  }
  /** Oud-like: a bright saw pluck that bends down onto the note and closes fast. Desert, bazaar. */
  oud(f, t, vel, out = this.musicIn, dur = 0.55) {
    const g = this._gain(out, 0), bp = this._filter('lowpass', 3200, 2.2, g);
    bp.frequency.setValueAtTime(3400, t); bp.frequency.exponentialRampToValueAtTime(520, t + 0.22);
    this._env(g, t, 0.003, vel * 0.8, dur);
    const o = this._osc('sawtooth', f * 1.03, t, dur + 0.05, bp); o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    const g2 = this._gain(out, 0); this._env(g2, t, 0.002, vel * 0.25, dur * 0.4); this._osc('triangle', f * 2, t, dur * 0.4, g2);
  }
  /** Flute: sine with a breathy attack and a slow vibrato. Forests, rivers, morning. */
  flute(f, t, vel, out = this.musicIn, dur = 0.5) {
    const g = this._gain(out, 0);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.06);
    g.gain.setValueAtTime(vel * 0.85, t + Math.max(0.08, dur * 0.7)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    const o = this._osc('sine', f, t, dur + 0.3, g);
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 5.2; const lg = this._gain(o.frequency, 0);
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + 0.25); lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + 0.3);
    const g2 = this._gain(out, 0); this._env(g2, t, 0.04, vel * 0.12, dur); this._osc('sine', f * 2, t, dur, g2);
    const n = this._gain(out, 0), bp = this._filter('bandpass', f * 2, 1.5, n); this._env(n, t, 0.01, vel * 0.18, 0.09); this._noise(t, 0.12, bp);
  }
  /** Electric piano: sine with a quick bright tine and a gentle tremolo. Night city, rain, lo-fi. */
  epiano(f, t, vel, out = this.musicIn, dur = 1.2) {
    const tr = this._gain(out, 1); // tremolo in series: gain 1 +- 0.15, never added to the envelope
    const trem = this.ctx.createOscillator(); trem.frequency.value = 4.6; const depth = this._gain(tr.gain, 0.15); trem.connect(depth); trem.start(t); trem.stop(t + dur + 0.1);
    const g = this._gain(tr, 0); this._env(g, t, 0.005, vel, dur); this._osc('sine', f, t, dur, g);
    const g2 = this._gain(tr, 0); this._env(g2, t, 0.002, vel * 0.35, dur * 0.25); this._osc('sine', f * 2, t, dur * 0.25, g2);
    const g3 = this._gain(tr, 0); this._env(g3, t, 0.001, vel * 0.12, 0.05); this._osc('sine', f * 7, t, 0.06, g3);
  }
  /** Marimba: a warm wooden knock. */
  marimba(f, t, vel, out = this.musicIn, dur = 0.5) {
    const g = this._gain(out, 0); this._env(g, t, 0.002, vel, dur); this._osc('sine', f, t, dur, g);
    const g2 = this._gain(out, 0); this._env(g2, t, 0.001, vel * 0.4, 0.06); this._osc('sine', f * 4, t, 0.08, g2);
    const g3 = this._gain(out, 0); this._env(g3, t, 0.001, vel * 0.12, 0.025); this._osc('sine', f * 9.2, t, 0.04, g3);
  }
  /** Reed (accordion / harmonium): two detuned squares through a low-pass. Harbours, cafés. */
  reed(f, t, vel, out = this.musicIn, dur = 0.5) {
    const g = this._gain(out, 0), lp = this._filter('lowpass', 1700, 0.8, g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 0.55, t + 0.04);
    g.gain.setValueAtTime(vel * 0.5, t + Math.max(0.05, dur)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    this._osc('square', f, t, dur + 0.15, lp, -7); this._osc('square', f, t, dur + 0.15, lp, 8);
  }
  /** Kalimba: a short glassy pluck with a quiet upper partial. */
  kalimba(f, t, vel, out = this.musicIn, dur = 0.8) {
    const g = this._gain(out, 0); this._env(g, t, 0.002, vel, dur); const o = this._osc('sine', f * 1.01, t, dur, g); o.frequency.exponentialRampToValueAtTime(f, t + 0.02);
    const g2 = this._gain(out, 0); this._env(g2, t, 0.001, vel * 0.25, 0.09); this._osc('sine', f * 5.9, t, 0.1, g2);
  }
  /** Harp: triangle and sine, long and soft. */
  harp(f, t, vel, out = this.musicIn, dur = 1.6) {
    const g = this._gain(out, 0); this._env(g, t, 0.003, vel, dur); this._osc('triangle', f, t, dur, g);
    const g2 = this._gain(out, 0); this._env(g2, t, 0.002, vel * 0.3, dur * 0.5); this._osc('sine', f * 2, t, dur * 0.5, g2);
  }
  voice(name, f, t, vel, out = this.musicIn, dur) {
    const fn = this[name];
    if (typeof fn !== 'function') return;
    dur === undefined ? fn.call(this, f, t, vel, out) : fn.call(this, f, t, vel, out, dur);
  }
  /** Percussion. kind: shaker | brush | tick | tabla | snap | kick | rim | tambourine */
  perc(kind, t, vel, out = this.musicIn) {
    const n = (type, f, q, a, d, rate = 1) => { const g = this._gain(out, 0), b = this._filter(type, f, q, g); this._env(g, t, a, vel, d); this._noise(t, a + d + 0.02, b, rate); };
    switch (kind) {
      case 'shaker': n('highpass', 6500, 0.7, 0.006, 0.05); break;
      case 'brush': n('bandpass', 3000, 0.8, 0.01, 0.11); break;
      case 'tick': { const g = this._gain(out, 0); this._env(g, t, 0.001, vel, 0.02); this._osc('sine', 2100, t, 0.03, g); break; }
      case 'snap': n('bandpass', 1600, 2.2, 0.002, 0.06); break;
      case 'rim': { n('bandpass', 2400, 4, 0.001, 0.03); const g = this._gain(out, 0); this._env(g, t, 0.001, vel * 0.6, 0.03); this._osc('triangle', 820, t, 0.04, g); break; }
      case 'tambourine': n('highpass', 7800, 1.2, 0.002, 0.12); { const g = this._gain(out, 0); this._env(g, t, 0.002, vel * 0.15, 0.09); this._osc('sine', 5300, t, 0.1, g); this._osc('sine', 6650, t, 0.1, g); } break;
      case 'kick': { const g = this._gain(out, 0); this._env(g, t, 0.003, vel, 0.16); const o = this._osc('sine', 120, t, 0.18, g); o.frequency.exponentialRampToValueAtTime(50, t + 0.14); break; }
      case 'tabla': { const g = this._gain(out, 0); this._env(g, t, 0.002, vel, 0.22); const o = this._osc('sine', 260, t, 0.24, g); o.frequency.exponentialRampToValueAtTime(170, t + 0.08); n('bandpass', 1200, 1.5, 0.002, 0.03); break; }
    }
  }

  // ------------------------------------------------------------ ambience
  /** Set an ambience bed's level 0..1 (ramps over ~0.5 s). Works before init: applied when audio starts. */
  ambience(name, level) {
    this.ambLv[name] = level;
    if (this.ctx) this._ambBed(name, level);
  }
  _ambBed(name, level) {
    const ctx = this.ctx;
    let node = this.ambNodes[name];
    const BEDS = {
      wind: () => { const g = this._gain(this.amb, 0), bp = this._filter('bandpass', 420, 0.5, g); const s = this._loopNoise(bp); this._lfo(0.09, 160, bp.frequency); return { g, base: 0.022, s }; },
      rain: () => { const g = this._gain(this.amb, 0), lp = this._filter('lowpass', 5200, 0.5, g), hp = this._filter('highpass', 700, 0.5, lp); this._loopNoise(hp); return { g, base: 0.07 }; },
      waves: () => { const g = this._gain(this.amb, 0), lp = this._filter('lowpass', 520, 0.6, g); this._loopNoise(lp, 0.8); const sw = this._gain(g.gain, 0); this._lfo(0.11, 1, sw); return { g, base: 0.045, sw }; },
      river: () => { const g = this._gain(this.amb, 0), bp = this._filter('bandpass', 950, 0.7, g); this._loopNoise(bp); this._lfo(0.7, 260, bp.frequency); const bp2 = this._filter('bandpass', 2300, 1.2, g); this._loopNoise(bp2, 1.2); this._lfo(1.3, 500, bp2.frequency); return { g, base: 0.03 }; },
      crowd: () => { const g = this._gain(this.amb, 0), bp = this._filter('bandpass', 620, 1.6, g); this._loopNoise(bp, 0.9); this._lfo(0.37, 170, bp.frequency); const bp2 = this._filter('bandpass', 1100, 2.5, g); this._loopNoise(bp2, 1.1); this._lfo(0.53, 240, bp2.frequency); return { g, base: 0.028 }; },
      hum: () => { const g = this._gain(this.amb, 0), lp = this._filter('lowpass', 170, 0.7, g); this._loopNoise(lp, 0.6); const o = ctx.createOscillator(); o.frequency.value = 55; const og = this._gain(g, 0.15); o.connect(og); o.start(); return { g, base: 0.035 }; },
      leaves: () => { const g = this._gain(this.amb, 0), hp = this._filter('highpass', 2600, 0.6, g); this._loopNoise(hp, 0.7); const sw = this._gain(g.gain, 0); this._lfo(0.21, 1, sw); return { g, base: 0.012, sw }; },
    };
    if (!node && BEDS[name]) node = this.ambNodes[name] = BEDS[name]();
    if (node) {
      node.g.gain.setTargetAtTime(node.base * level, this.now(), 0.4);
      if (node.sw) node.sw.gain.setTargetAtTime(node.base * level * 0.7, this.now(), 0.4);
    }
  }
  _loopNoise(out, rate = 1) { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; s.playbackRate.value = rate; s.connect(out); s.start(); return s; }
  _lfo(f, depth, param) { const l = this.ctx.createOscillator(); l.frequency.value = f; const g = this.ctx.createGain(); g.gain.value = depth; l.connect(g); g.connect(param); l.start(); return l; }
  /** Event ambience scheduled from the game clock: crickets, birds, fire crackle, drips, far bells. */
  _ambTick(dt) {
    for (const [name, lv] of Object.entries(this.ambLv)) {
      if (lv <= 0 || this.ambNodes[name]) continue;
      this.ambT[name] = (this.ambT[name] ?? Math.random()) - dt;
      if (this.ambT[name] > 0) continue;
      const t = this.now() + 0.02;
      const g = (v) => this._gain(this.amb, v);
      switch (name) {
        case 'crickets': { const o = g(0); for (let k = 0; k < 3; k++) { o.gain.setValueAtTime(0.0001, t + k * 0.045); o.gain.linearRampToValueAtTime(0.018 * lv, t + k * 0.045 + 0.008); o.gain.linearRampToValueAtTime(0.0001, t + k * 0.045 + 0.03); } this._osc('sine', 4300 + Math.random() * 400, t, 0.16, o); this.ambT[name] = 0.35 + Math.random() * 0.9; break; }
        case 'birds': { this.chirp(0.4 * lv, this.amb); this.ambT[name] = 1.5 + Math.random() * 4; break; }
        case 'fire': { const o = g(0), hp = this._filter('highpass', 1400 + Math.random() * 2000, 0.8, o); this._env(o, t, 0.001, 0.05 * lv, 0.01 + Math.random() * 0.02); this._noise(t, 0.04, hp); this.ambT[name] = 0.04 + Math.random() * 0.25; break; }
        case 'drips': { const o = g(0); this._env(o, t, 0.001, 0.03 * lv, 0.05); const s = this._osc('sine', 1400 + Math.random() * 1600, t, 0.07, o); s.frequency.exponentialRampToValueAtTime(700, t + 0.05); this.ambT[name] = 0.08 + Math.random() * 0.5; break; }
        case 'gulls': { this.gull(0.5 * lv); this.ambT[name] = 4 + Math.random() * 7; break; }
        case 'chimes': { const n = ['E6', 'G6', 'A6', 'C7', 'D7']; this.bell(hz(n[Math.floor(Math.random() * n.length)]), t, 0.03 * lv, this.amb, 2.5); this.ambT[name] = 0.6 + Math.random() * 2.4; break; }
        default: this.ambT[name] = 9999;
      }
    }
  }

  // ------------------------------------------------------------ music
  /**
   * song = {
   *   bpm, beats: 4 | 3, swing: 0..0.3,
   *   chords: { name: [bass, [pad notes], [arp notes]] },
   *   prog: [[chord, chord?] per bar] (two entries = half-bar changes),
   *   sections: { A: [[slots per bar] per bar] }, form: ['A', 'A', 'B', 'A'],
   *   parts: [{ part: 'pad'|'lead'|'double'|'bass'|'arp'|'perc'|'counter', from: level, voice, vel, ... }],
   *   tone: { base: 2600, perLevel: 1500 }, reverb: 0.5,
   *   extra(step, t, level) optional
   * }
   * Each part starts at its level, so the arrangement grows as the player makes progress.
   */
  setSong(song) { this.song = song; if (this.ctx && this.revSend) this.revSend.gain.value = song.reverb ?? 0.5; }
  startMusic() { this.playing = true; this.songT = 0; this.nextStep = 0; }
  stopMusic() { this.playing = false; }
  setLevel(n) {
    this.level = n;
    const tn = this.song?.tone || { base: 2600, perLevel: 1500 };
    if (this.ok) this.tone.frequency.setTargetAtTime(tn.base + n * tn.perLevel, this.now(), 0.6);
  }
  get stepLen() { return 60 / (this.song?.bpm || 96) / 2; }
  get beat() { return this.songT / (this.stepLen * 2); }
  nextBeat(min = 1) { return Math.ceil(this.beat + min); }
  nextBar(min = 1) { const b = this.song?.beats || 4; return Math.ceil((this.beat + min) / b) * b; }
  /** Advance the song by game time and schedule what falls in the next 0.13 s. */
  tick(dt) {
    this._ambTickAcc = (this._ambTickAcc || 0) + dt;
    if (this.ok && this._ambTickAcc > 0.02) { try { this._ambTick(this._ambTickAcc); } catch { /* audio never breaks the build */ } this._ambTickAcc = 0; }
    if (!this.playing || !this.song) return;
    this.songT += dt;
    const ahead = this.songT + 0.13, L = this.stepLen;
    while (this.nextStep * L < ahead) {
      if (this.ok) {
        const swing = this.nextStep % 2 ? (this.song.swing || 0) * L : 0;
        const at = this.now() + Math.max(0, this.nextStep * L - this.songT) + 0.03 + swing;
        try { this._step(this.nextStep, at); } catch { /* audio never breaks the build */ }
      }
      this.nextStep++;
    }
  }
  _step(step, t) {
    const S = this.song, lv = this.level, slots = (S.beats || 4) * 2;
    const bar = Math.floor(step / slots), i = step % slots;
    const sec = S.sections[S.form[Math.floor(bar / 8) % S.form.length]], b8 = bar % sec.length;
    const pb = S.prog[b8 % S.prog.length], half = i >= slots / 2 && pb.length > 1;
    const chord = S.chords[pb[half ? 1 : 0]];
    const L = this.stepLen;
    for (const p of S.parts) {
      if (lv < (p.from || 0)) continue;
      const v = (p.vel ?? 0.1) + lv * (p.grow ?? 0);
      switch (p.part) {
        case 'pad': if (i === 0 || (i === slots / 2 && pb.length > 1 && pb[0] !== pb[1])) { const dur = (pb.length > 1 && pb[0] !== pb[1] ? slots / 2 : slots) * L; this.pad(chord[1].map(hz), t, dur, v, lv >= (p.brightFrom ?? 99)); } break;
        case 'lead': case 'double': case 'counter': {
          const src = p.part === 'counter' ? S.counter?.[S.form[Math.floor(bar / 8) % S.form.length]] : sec;
          const n = src?.[b8]?.[i];
          if (n) this.voice(p.voice || 'box', hz(n) * (p.part === 'double' ? 2 : 1), t + (p.part === 'double' ? 0.012 : 0), v, this.musicIn, p.dur);
          break;
        }
        case 'bass': {
          if (S.beats === 3) { // waltz: root on one, the fifth on two and three
            if (i === 0) this.bass(hz(chord[0]), t, L * 2, v);
            if (i === 2 || i === 4) this.bass(hz(chord[0]) * 1.5, t, L * 0.9, v * 0.45);
            break;
          }
          if (i === 0 || i === slots / 2) this.bass(hz(chord[0]), t, L * 3.4, v);
          if (i === 3) this.bass(hz(chord[0]) * 1.5, t, L, v * 0.5);
          break;
        }
        case 'arp': { const pat = p.pattern || [0, 2, 1, 3], a = chord[2]; if (p.every && i % p.every) break; this.voice(p.voice || 'pluck', hz(a[pat[i % pat.length] % a.length]) * (p.oct ?? 2), t, i % 2 ? v * 0.7 : v, this.musicIn, p.dur); break; }
        case 'perc': { const pat = p.pattern || 'x.x.x.x.'; const c = pat[i % pat.length]; if (c === 'x') this.perc(p.kind || 'shaker', t, v); else if (c === 'o') this.perc(p.kind || 'shaker', t, v * 0.5); else if (c !== '.' && p.kinds && p.kinds[c]) this.perc(p.kinds[c], t, v); break; }
      }
    }
    if (S.extra) S.extra.call(this, step, t, lv, { bar, i, chord });
  }

  // ------------------------------------------------------------ one-shots
  _go(fn) { if (!this.ok) return; try { fn(this.now() + 0.005); } catch { /* ignore */ } }
  /** Footstep. surface: sand | stone | wood | grass | wet | leaves | metal | snow */
  step(surface = 'stone', alt = false) {
    this._go((t) => {
      const f = { sand: 1300, stone: 2400, wood: 900, grass: 3200, wet: 1700, leaves: 2800, metal: 3300, snow: 1700 }[surface] || 2000;
      const q = { stone: 1.4, metal: 5, wood: 1.2 }[surface] || 0.8;
      const g = this._gain(this.sfx, 0), bp = this._filter('bandpass', f * (alt ? 0.85 : 1) * (0.9 + Math.random() * 0.2), q, g);
      this._env(g, t, 0.004, surface === 'grass' || surface === 'leaves' ? 0.035 : 0.05, surface === 'leaves' ? 0.08 : 0.045); this._noise(t, 0.09, bp, 0.7);
      if (surface === 'wood' || surface === 'metal') { const g2 = this._gain(this.sfx, 0); this._env(g2, t, 0.002, 0.05, 0.05); const o = this._osc('sine', surface === 'wood' ? 190 : 900, t, 0.06, g2); o.frequency.exponentialRampToValueAtTime(surface === 'wood' ? 120 : 700, t + 0.05); }
      if (surface === 'wet') { const g2 = this._gain(this.sfx, 0); this._env(g2, t, 0.002, 0.025, 0.05); const o = this._osc('sine', 1300, t, 0.06, g2); o.frequency.exponentialRampToValueAtTime(600, t + 0.05); }
    });
  }
  jump() {
    this._go((t) => {
      const g = this._gain(this.sfx, 0); this._env(g, t, 0.006, 0.13, 0.15);
      this._osc('triangle', 310, t, 0.16, g).frequency.exponentialRampToValueAtTime(650, t + 0.12);
      const g2 = this._gain(this.sfx, 0), hp = this._filter('highpass', 1800, 0.7, g2); this._env(g2, t, 0.004, 0.035, 0.08); this._noise(t, 0.09, hp);
    });
  }
  land(power = 1) {
    this._go((t) => {
      const g = this._gain(this.sfx, 0), lp = this._filter('lowpass', 700, 0.7, g); this._env(g, t, 0.003, 0.2 * power, 0.11); this._noise(t, 0.12, lp);
      const g2 = this._gain(this.sfx, 0); this._env(g2, t, 0.003, 0.13 * power, 0.1); this._osc('sine', 150, t, 0.11, g2).frequency.exponentialRampToValueAtTime(80, t + 0.09);
    });
  }
  skid() { this._go((t) => { const g = this._gain(this.sfx, 0), bp = this._filter('bandpass', 2600, 0.7, g); this._env(g, t, 0.01, 0.05, 0.12); this._noise(t, 0.13, bp); }); }
  /** A rising little run of notes. Pass notes from the song's own key. */
  pickup(notes = ['B5', 'E6', 'G6'], voice = 'box') { this._go((t) => notes.forEach((n, i) => this.voice(voice, hz(n), t + i * 0.06, 0.2, this.sfx, 0.6))); }
  /** "Not here": two soft notes stepping down. Every input gets an answer. */
  nope() { this._go((t) => { this.box(hz('E4'), t, 0.14, this.sfx, 0.22); this.box(hz('C4'), t + 0.1, 0.12, this.sfx, 0.3); }); }
  ui(notes = ['G5', 'B5', 'D6', 'G6']) { this._go((t) => notes.forEach((n, k) => this.bell(hz(n), t + k * 0.055, 0.14, this.sfx, 1.4))); }
  ding(note = 'E6', vel = 0.15) { this._go((t) => this.bell(hz(note), t, vel, this.sfx, 1.3)); }
  chirp(vel = 1, out = null) {
    this._go((t) => {
      for (const d of [0, 0.11]) { const g = this._gain(out || this.sfx, 0); this._env(g, t + d, 0.004, 0.05 * vel, 0.07); const o = this._osc('sine', 3100, t + d, 0.08, g); o.frequency.exponentialRampToValueAtTime(4300, t + d + 0.03); o.frequency.exponentialRampToValueAtTime(3300, t + d + 0.07); }
    });
  }
  whoosh() { this._go((t) => { const g = this._gain(this.sfx, 0), bp = this._filter('bandpass', 500, 1.2, g); bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(2400, t + 0.2); this._env(g, t, 0.05, 0.09, 0.18); this._noise(t, 0.24, bp); }); }
  splash(size = 1) {
    this._go((t) => {
      const g = this._gain(this.sfx, 0), bp = this._filter('bandpass', 900, 0.9, g); bp.frequency.setValueAtTime(700, t); bp.frequency.exponentialRampToValueAtTime(2600, t + 0.12);
      this._env(g, t, 0.004, 0.12 * size, 0.2); this._noise(t, 0.25, bp);
      for (let i = 0; i < 3; i++) { const tt = t + 0.04 + Math.random() * 0.15, g2 = this._gain(this.sfx, 0); this._env(g2, tt, 0.002, 0.03 * size, 0.04); const o = this._osc('sine', 900 + Math.random() * 900, tt, 0.05, g2); o.frequency.exponentialRampToValueAtTime(1800, tt + 0.04); }
    });
  }
  bloop() { this._go((t) => { const g = this._gain(this.sfx, 0); this._env(g, t, 0.004, 0.08, 0.1); const o = this._osc('sine', 320, t, 0.12, g); o.frequency.exponentialRampToValueAtTime(720, t + 0.08); }); }
  creak() {
    this._go((t) => {
      const g = this._gain(this.sfx, 0), bp = this._filter('bandpass', 950, 5, g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.06); g.gain.linearRampToValueAtTime(0.0001, t + 0.34);
      const o = this._osc('sawtooth', 170, t, 0.36, bp); o.frequency.linearRampToValueAtTime(240, t + 0.2); o.frequency.linearRampToValueAtTime(205, t + 0.34);
      const l = this.ctx.createOscillator(); l.frequency.value = 23; const lg = this._gain(o.frequency, 16); l.connect(lg); l.start(t); l.stop(t + 0.4);
    });
  }
  meow() {
    this._go((t) => {
      const g = this._gain(this.sfx, 0), bp = this._filter('bandpass', 1500, 3, g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.05); g.gain.linearRampToValueAtTime(0.0001, t + 0.32);
      const o = this._osc('sawtooth', 620, t, 0.34, bp); o.frequency.linearRampToValueAtTime(880, t + 0.1); o.frequency.linearRampToValueAtTime(560, t + 0.32);
    });
  }
  gull(vel = 1) {
    this._go((t) => {
      for (const d of [0, 0.32]) {
        const g = this._gain(this.amb || this.sfx, 0), bp = this._filter('bandpass', 1900, 3, g);
        g.gain.setValueAtTime(0.0001, t + d); g.gain.linearRampToValueAtTime(0.035 * vel, t + d + 0.04); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.26);
        const o = this._osc('sawtooth', 1100, t + d, 0.3, bp); o.frequency.linearRampToValueAtTime(1500, t + d + 0.07); o.frequency.linearRampToValueAtTime(950, t + d + 0.26);
      }
    });
  }
  /** A light coming on: a soft low thump and a bell in the key. */
  light(note = 'E5') {
    this._go((t) => {
      const g = this._gain(this.sfx, 0), lp = this._filter('lowpass', 400, 0.7, g); this._env(g, t, 0.01, 0.09, 0.2); this._noise(t, 0.22, lp);
      this.bell(hz(note), t + 0.03, 0.16, this.sfx, 1.8);
    });
  }
  /** A rising chime. notes: 3-6 notes in the key; each later use can start a step higher. */
  chime(notes, vel = 0.15) { this._go((t) => notes.forEach((n, k) => this.bell(hz(n), t + k * 0.085, vel, this.sfx, 1.9))); }
}
