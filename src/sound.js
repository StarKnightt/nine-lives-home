// This game's sound: the kit's synth plus the instruments, the effects and the voice of one cat.
import { Sound, hz } from 'kit/audio.js';
import { Band } from './music/band.js';

export class GameSound extends Sound {
  constructor() { super(); this.recT = 0; this.rec = false; this.vol = { music: 1, sfx: 1 }; this.lastMeow = -1; this.band = new Band(this); }
  init() { const had = !!this.ctx; super.init(); if (!had && this.ctx) { this.band.wire(); this.applyVol(); } }
  setVol(k, v) { this.vol[k] = v; this.applyVol(); }
  applyVol() { if (!this.ctx || !this.music) return; this.music.gain.value = 0.9 * this.vol.music; this.revSend.gain.value = (this.band.deck?.song.reverb ?? 0.3) * this.vol.music; this.sfx.gain.value = 0.9 * this.vol.sfx; this.amb.gain.value = this.vol.sfx; }
  /** Recording: the same graph on an OfflineAudioContext, clocked by the game, so sound and frames line up to the sample. */
  startRec(seconds, rate = 48000) {
    const real = window.AudioContext, off = new OfflineAudioContext(2, Math.ceil(rate * seconds), rate);
    this.ctx = null; this.ambNodes = {}; this.rec = true; this.recT = 0; 
    window.AudioContext = function () { return off; };
    try { this.init(); } finally { window.AudioContext = real; }
    this.setLevel(this.level);
    return off;
  }
  /** Ends a recording: renders it and hands back a 16-bit WAV in base64. */
  async stopRec(feed = null, step = 0.1) {
    const off = this.ctx; if (feed) for (let t = step; t < off.length / off.sampleRate - step; t += step) off.suspend(t).then(() => { feed(step); off.resume(); }); // the band plays as the tape runs
    const b = await off.startRendering(), n = b.length, L = b.getChannelData(0), R = b.getChannelData(1), v = new DataView(new ArrayBuffer(44 + n * 4)), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    const u = new Uint8Array(v.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
    this.rec = false; this.ctx = null; this.ambNodes = {}; return btoa(s);
  }
  get ok() { return !!this.ctx && (this.rec || this.ctx.state === 'running'); }
  now() { return this.rec ? this.recT : this.ctx.currentTime; }
  setLevel(n) { this.level = n; }
  get beat() { return this.band.beat; }
  tick(dt) { if (this.rec) this.recT += dt; this._ambAcc = (this._ambAcc || 0) + dt; if (this.ok && this._ambAcc > 0.02) { try { this._ambTick(this._ambAcc); } catch { /* audio never breaks the game */ } this._ambAcc = 0; } this.band.tick(dt); }

  // ---------------------------------------------------------------- instruments
  /** A small clarinet: odd harmonics, a soft start, a little wobble. The cat's own voice in the band. */
  clar(f, t, vel, out = this.musicIn, dur = 0.34) {
    const g = this._gain(out, 0), lp = this._filter('lowpass', Math.min(5200, f * 4.2), 0.9, g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 0.62, t + 0.022); g.gain.setTargetAtTime(vel * 0.42, t + 0.05, 0.08);
    g.gain.setValueAtTime(vel * 0.4, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.09);
    const o = this._osc('square', f * 0.985, t, dur + 0.12, lp); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    const g2 = this._gain(out, 0); this._env(g2, t, 0.02, vel * 0.3, dur); this._osc('sine', f, t, dur, g2);
  }
  /** Mandolin: two quick strokes on doubled strings. */
  mando(f, t, vel, out = this.musicIn, dur = 0.3) {
    for (const [d, a] of [[0, 1], [0.052, 0.55]]) { const g = this._gain(out, 0), lp = this._filter('lowpass', 4200, 1.2, g); lp.frequency.setValueAtTime(4600, t + d); lp.frequency.exponentialRampToValueAtTime(1100, t + d + 0.16); this._env(g, t + d, 0.002, vel * a * 0.7, dur); this._osc('sawtooth', f, t + d, dur, lp, -5); this._osc('triangle', f, t + d, dur, lp, 6); }
  }
  /** Plucked double bass: walks under everything, on soft feet. */
  pizz(f, t, vel, out = this.musicIn, dur = 0.32) {
    const g = this._gain(out, 0), lp = this._filter('lowpass', 900, 0.8, g); lp.frequency.setValueAtTime(1100, t); lp.frequency.exponentialRampToValueAtTime(240, t + 0.16);
    this._env(g, t, 0.004, vel, dur); const o = this._osc('triangle', f * 1.03, t, dur, lp); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); this._osc('sine', f, t, dur, lp);
  }
  chuck(freqs, t, vel, out = this.musicIn) { for (const [i, f] of freqs.entries()) this.pluck(f, t + i * 0.006, vel, out, 0.11); }

  // ---------------------------------------------------------------- the cat
  /**
   * A meow: vocal folds (a saw whose pitch rises, holds and falls) through a mouth that opens and shuts.
   * Two moving formants carry the vowels m-ee-ah-oo; breath noise and a slow flutter keep it alive.
   * kind: meow | mew (short) | mrrp (the rolled greeting) | yowl (falling) | huff
   */
  cat(kind = 'meow', vel = 1) {
    this._go((t) => {
      // f: pitch over time. a: the mouth, as [time, first formant, second formant]. A cat's throat is short, so they sit high.
      const K = {
        meow: { d: 0.68, f: [[0, 450], [0.13, 640], [0.32, 690], [0.5, 560], [0.68, 400]], a: [[0, 560, 2900], [0.13, 720, 3200], [0.28, 1420, 2700], [0.45, 1150, 1900], [0.68, 520, 1200]], v: 0.54 },
        mew: { d: 0.3, f: [[0, 620], [0.08, 860], [0.3, 640]], a: [[0, 640, 3300], [0.1, 1250, 3000], [0.3, 700, 2300]], v: 0.46 },
        ask: { d: 0.44, f: [[0, 500], [0.2, 610], [0.44, 860]], a: [[0, 560, 2900], [0.18, 1300, 2700], [0.44, 900, 3200]], v: 0.48 },
        yowl: { d: 0.95, f: [[0, 700], [0.14, 820], [0.5, 620], [0.95, 320]], a: [[0, 640, 3000], [0.16, 1550, 2700], [0.55, 1250, 2000], [0.95, 520, 1100]], v: 0.42 },
        mrrp: { d: 0.32, f: [[0, 300], [0.18, 430], [0.32, 610]], a: [[0, 520, 1700], [0.2, 760, 2300], [0.32, 1000, 2900]], v: 0.46, roll: 26 },
        huff: { d: 0.2, f: [[0, 250], [0.2, 170]], a: [[0, 800, 2100], [0.2, 520, 1500]], v: 0.12, breath: 5 },
      }[kind];
      const p = 0.95 + Math.random() * 0.1, out = this._gain(this.sfx, 0), end = t + K.d;
      out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(K.v * vel, t + 0.05); out.gain.setValueAtTime(K.v * vel * 0.92, t + K.d * 0.55); out.gain.linearRampToValueAtTime(0.0001, end);
      const trem = this._gain(this._filter('lowpass', 7000, 0.5, out), 1);
      if (K.roll) this._osc('sine', K.roll, t, K.d, this._gain(trem.gain, 0.75));
      if (!this.folds) { const n = 26, im = new Float32Array(n), re = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = 1 / i ** 0.45; this.folds = [re, im]; } // folds that snap shut: far brighter than a saw
      const o = this.ctx.createOscillator(); o.setPeriodicWave(this.ctx.createPeriodicWave(...this.folds)); o.frequency.setValueAtTime(K.f[0][1] * p, t); for (const [d, f] of K.f.slice(1)) o.frequency.linearRampToValueAtTime(f * p, t + d);
      this._osc('sine', 6.2, t, K.d, this._gain(o.frequency, 9)); this._noise(t, K.d, this._gain(this._filter('lowpass', 90, 0.7, o.frequency), 55), 0.7); // a wobble, and a little gravel
      for (const [k, q, gain] of [[1, 2.6, 1], [2, 5, 0.95]]) {
        const g = this._gain(trem, gain), b = this._filter('bandpass', K.a[0][k], q, g);
        b.frequency.setValueAtTime(K.a[0][k], t); for (const s of K.a.slice(1)) b.frequency.linearRampToValueAtTime(s[k], t + s[0]);
        o.connect(b); this._noise(t, K.d, this._gain(b, 0.07 * (K.breath || 1)));
      }
      o.connect(this._filter('bandpass', 4700, 3.5, this._gain(trem, 0.4)));
      o.start(t); o.stop(end + 0.05);
    });
  }
  meow() { const k = ['meow', 'mew', 'ask', 'meow', 'mrrp']; let i = Math.floor(Math.random() * k.length); if (i === this.lastMeow) i = (i + 1) % k.length; this.lastMeow = i; this.cat(k[i]); return k[i]; }
  purr(sec = 0.5, vel = 1) { this._go((t) => { const out = this._gain(this.sfx, 0); out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.16 * vel, t + 0.08); out.gain.linearRampToValueAtTime(0.0001, t + sec); const am = this._gain(out, 0.5); this._osc('sine', 25, t, sec, this._gain(am.gain, 0.5)); const lp = this._filter('lowpass', 330, 1.1, am); this._osc('sawtooth', 50, t, sec, lp); this._noise(t, sec, this._gain(lp, 0.5), 0.6); }); }
  paw(surface = 'stone') { // four soft pads: quieter and higher than a shoe
    this._go((t) => { const f = { tile: 1500, stone: 1900, wood: 760, metal: 2600, cloth: 600, card: 900, plaster: 1700 }[surface] || 1700, g = this._gain(this.sfx, 0), bp = this._filter('bandpass', f * (0.86 + Math.random() * 0.28), 1.6, g); this._env(g, t, 0.003, surface === 'metal' ? 0.05 : 0.04, 0.03); this._noise(t, 0.05, bp, 0.8); if (surface === 'metal' || surface === 'tile') { const g2 = this._gain(this.sfx, 0); this._env(g2, t, 0.001, 0.018, 0.05); this._osc('sine', surface === 'metal' ? 1260 : 1900, t, 0.06, g2); } });
  }
  claw() { this._go((t) => { for (const d of [0, 0.028]) { const g = this._gain(this.sfx, 0), hp = this._filter('bandpass', 3400 + Math.random() * 900, 2.2, g); this._env(g, t + d, 0.002, 0.06, 0.022); this._noise(t + d, 0.04, hp); } }); }
  hop(big) { this._go((t) => { const g = this._gain(this.sfx, 0); this._env(g, t, 0.006, big ? 0.15 : 0.1, big ? 0.24 : 0.13); this._osc('triangle', big ? 240 : 330, t, 0.26, g).frequency.exponentialRampToValueAtTime(big ? 820 : 620, t + (big ? 0.2 : 0.1)); const g2 = this._gain(this.sfx, 0), hp = this._filter('highpass', 1800, 0.7, g2); this._env(g2, t, 0.004, 0.03, 0.08); this._noise(t, 0.09, hp); }); }
  wiggle(up) { this._go((t) => { const g = this._gain(this.sfx, 0); this._env(g, t, 0.003, 0.05, 0.05); this._osc('triangle', up ? 420 : 360, t, 0.06, g); }); }
  ready() { this._go((t) => { this.marimba(hz('A5'), t, 0.08, this.sfx, 0.18); this.marimba(hz('D6'), t + 0.05, 0.08, this.sfx, 0.2); }); }
  swish() { this._go((t) => { const g = this._gain(this.sfx, 0), bp = this._filter('bandpass', 900, 1.4, g); bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 0.07); this._env(g, t, 0.012, 0.11, 0.07); this._noise(t, 0.1, bp); }); }
  smack() { this._go((t) => { const g = this._gain(this.sfx, 0), bp = this._filter('bandpass', 1500, 0.8, g); this._env(g, t, 0.001, 0.24, 0.05); this._noise(t, 0.07, bp); const g2 = this._gain(this.sfx, 0); this._env(g2, t, 0.002, 0.16, 0.07); this._osc('sine', 260, t, 0.09, g2).frequency.exponentialRampToValueAtTime(120, t + 0.07); }); }
  boing(big) { this._go((t) => { const g = this._gain(this.sfx, 0); this._env(g, t, 0.004, big ? 0.2 : 0.12, big ? 0.42 : 0.26); const o = this._osc('triangle', big ? 150 : 190, t, 0.45, g); o.frequency.exponentialRampToValueAtTime(big ? 520 : 380, t + 0.1); this._osc('sine', big ? 17 : 21, t, 0.45, this._gain(o.frequency, big ? 46 : 26)); }); }
  creakLine() { this._go((t) => { const g = this._gain(this.sfx, 0), bp = this._filter('bandpass', 700, 4, g); this._env(g, t, 0.03, 0.05, 0.12); this._osc('sawtooth', 130, t, 0.16, bp).frequency.linearRampToValueAtTime(95, t + 0.15); }); }
  flap(v = 1) { this._go((t) => { for (const d of [0, 0.07]) { const g = this._gain(this.sfx, 0), lp = this._filter('bandpass', 620 + Math.random() * 300, 0.8, g); this._env(g, t + d, 0.012, 0.1 * v, 0.06); this._noise(t + d, 0.09, lp); } }); }
  wings(v = 1) { this._go((t) => { for (let k = 0; k < 6; k++) { const d = k * 0.052 + Math.random() * 0.01, g = this._gain(this.sfx, 0), bp = this._filter('bandpass', 1100 + Math.random() * 700, 1.1, g); this._env(g, t + d, 0.006, 0.09 * v * (1 - k / 8), 0.028); this._noise(t + d, 0.05, bp); } }); }
  coo(v = 1, pitch = 1) { this._go((t) => { for (const [d, len, f] of [[0, 0.16, 330], [0.2, 0.3, 390]]) { const g = this._gain(this.sfx, 0); g.gain.setValueAtTime(0.0001, t + d); g.gain.linearRampToValueAtTime(0.085 * v, t + d + 0.05); g.gain.linearRampToValueAtTime(0.0001, t + d + len); const am = this._gain(g, 0.7); this._osc('sine', 24, t + d, len, this._gain(am.gain, 0.3)); const o = this._osc('sine', f * pitch, t + d, len, am); o.frequency.linearRampToValueAtTime(f * pitch * 0.86, t + d + len); } }); }
  scrape() { this._go((t) => { const g = this._gain(this.sfx, 0), bp = this._filter('bandpass', 1250, 3, g); this._env(g, t, 0.01, 0.12, 0.12); this._noise(t, 0.15, bp, 0.6); const g2 = this._gain(this.sfx, 0); this._env(g2, t, 0.01, 0.03, 0.1); this._osc('sawtooth', 210, t, 0.12, this._filter('bandpass', 900, 3, g2)); }); }
  crash(size = 1) { this._go((t) => { const g = this._gain(this.sfx, 0), hp = this._filter('highpass', 1500, 0.7, g); this._env(g, t, 0.001, 0.2 * size, 0.12); this._noise(t, 0.15, hp); const lo = this._gain(this.sfx, 0); this._env(lo, t, 0.002, 0.2 * size, 0.08); this._osc('sine', 170, t, 0.1, lo).frequency.exponentialRampToValueAtTime(70, t + 0.08); for (let k = 0; k < 6; k++) { const d = 0.02 + Math.random() * 0.22, q = this._gain(this.sfx, 0); this._env(q, t + d, 0.001, 0.045 * size, 0.06); this._osc('sine', 1900 + Math.random() * 2900, t + d, 0.07, q); } }); }
  bong() { this._go((t) => { for (const [f, a, d] of [[196, 0.16, 0.9], [311, 0.09, 0.6], [523, 0.05, 0.35], [742, 0.03, 0.2]]) { const g = this._gain(this.sfx, 0); this._env(g, t, 0.002, a, d); this._osc('sine', f, t, d, g); } }); }
  bellLost() { this._go((t) => { this.bell(hz('D6'), t, 0.13, this.sfx, 0.7); this.bell(hz('A5'), t + 0.13, 0.11, this.sfx, 0.7); this.bell(hz('F5'), t + 0.26, 0.1, this.sfx, 1); }); }
  bellBack() { this._go((t) => { this.bell(hz('A5'), t, 0.11, this.sfx, 0.6); this.bell(hz('D6'), t + 0.09, 0.12, this.sfx, 0.7); this.bell(hz('F#6'), t + 0.18, 0.13, this.sfx, 1.1); }); }
  jingle(v = 1) { this._go((t) => { for (const d of [0, 0.05]) { const g = this._gain(this.sfx, 0); this._env(g, t + d, 0.001, 0.022 * v, 0.09); this._osc('sine', 4100 + Math.random() * 700, t + d, 0.1, g); } }); }
  cardboard() { this._go((t) => { for (const d of [0, 0.09, 0.15]) { const g = this._gain(this.sfx, 0), bp = this._filter('bandpass', 520 + Math.random() * 260, 1.4, g); this._env(g, t + d, 0.004, 0.16, 0.05); this._noise(t + d, 0.08, bp, 0.7); } }); }
  gust(v = 1) { this._go((t) => { const g = this._gain(this.sfx, 0), bp = this._filter('bandpass', 420, 0.9, g); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11 * v, t + 0.5); g.gain.linearRampToValueAtTime(0.0001, t + 1.9); bp.frequency.setValueAtTime(380, t); bp.frequency.linearRampToValueAtTime(980, t + 0.6); bp.frequency.linearRampToValueAtTime(360, t + 1.9); this._noise(t, 2, bp); }); }
  /** The fish seller: no words, only a very large person through a very large moustache. */
  quack(v = 1, p = 1) { this._go((t) => { for (const d of [0, 0.13]) { const o = this._gain(this.sfx, 0); o.gain.setValueAtTime(0.0001, t + d); o.gain.linearRampToValueAtTime(0.11 * v, t + d + 0.012); o.gain.linearRampToValueAtTime(0.0001, t + d + 0.1); const f = this._filter('bandpass', 1150 * p, 3.2, o); f.frequency.linearRampToValueAtTime(760 * p, t + d + 0.1); this._osc('sawtooth', 270 * p, t + d, 0.11, f).frequency.linearRampToValueAtTime(205 * p, t + d + 0.1); } }); }
  ding(v = 1) { this._go((t) => { for (const [f, a, d] of [[1568, 0.1, 0.7], [3140, 0.035, 0.35], [4720, 0.014, 0.18]]) { const g = this._gain(this.sfx, 0); this._env(g, t, 0.002, a * v, d); this._osc('sine', f, t, d, g); } }); }
  /** The engine's whistle: three pipes and a lot of steam. */
  whistle(v = 1) { this._go((t) => { const o = this._gain(this.sfx, 0); for (const [d, n] of [[0, 0.2], [0.28, 0.62]]) { o.gain.setValueAtTime(0.0001, t + d); o.gain.linearRampToValueAtTime(0.13 * v, t + d + 0.05); o.gain.setValueAtTime(0.12 * v, t + d + n - 0.06); o.gain.linearRampToValueAtTime(0.0001, t + d + n); } for (const f of [622, 740, 932]) { const w = this._osc('triangle', f, t, 0.95, this._gain(o, 0.34)); w.frequency.setValueAtTime(f * 0.97, t + 0.28); w.frequency.linearRampToValueAtTime(f, t + 0.4); } this._noise(t, 0.95, this._filter('bandpass', 2600, 1.4, this._gain(o, 0.2))); }); }
  /** The other train's horn, coming up from behind. */
  horn(v = 1) { this._go((t) => { const o = this._gain(this.sfx, 0); o.gain.setValueAtTime(0.0001, t); o.gain.linearRampToValueAtTime(0.1 * v, t + 0.12); o.gain.setValueAtTime(0.1 * v, t + 0.7); o.gain.linearRampToValueAtTime(0.0001, t + 1); const f = this._filter('lowpass', 1100, 1, o); for (const q of [233, 294]) this._osc('sawtooth', q, t, 1, this._gain(f, 0.4)); }); }
  rush(v = 1, n = 2) { this._go((t) => { const g = this._gain(this.sfx, 0), lp = this._filter('lowpass', 700, 0.7, g); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12 * v, t + 0.3); g.gain.setValueAtTime(0.12 * v, t + n - 0.4); g.gain.linearRampToValueAtTime(0.0001, t + n); this._noise(t, n + 0.05, lp); }); }
  clack(v = 1) { this._go((t) => { for (const d of [0, 0.09]) { const g = this._gain(this.sfx, 0); this._env(g, t + d, 0.002, 0.06 * v, 0.05); this._noise(t + d, 0.06, this._filter('bandpass', d ? 900 : 640, 3, g)); } }); }
  /** The cat, as a shadow: four octaves of nerve. */
  roar(v = 1) { this._go((t) => { const g = this._gain(this.sfx, 0), lp = this._filter('lowpass', 900, 2, g); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.3 * v, t + 0.09); g.gain.setValueAtTime(0.28 * v, t + 0.5); g.gain.linearRampToValueAtTime(0.0001, t + 1.15); lp.frequency.linearRampToValueAtTime(1500, t + 0.2); lp.frequency.linearRampToValueAtTime(380, t + 1.1); for (const q of [86, 129, 88]) { const o = this._osc('sawtooth', q, t, 1.2, this._gain(lp, 0.42)); o.frequency.linearRampToValueAtTime(q * 1.5, t + 0.16); o.frequency.linearRampToValueAtTime(q * 0.7, t + 1.1); } this._noise(t, 1.1, this._gain(lp, 0.4)); }); }
  bark(v = 1, p = 1) { this._go((t) => { for (const [d, k] of [[0, 1], [0.17, 0.85]]) { const g = this._gain(this.sfx, 0), f = this._filter('bandpass', 620 * p, 1.4, g); this._env(g, t + d, 0.006, 0.4 * v * k, 0.14); const o = this._osc('sawtooth', 190 * p, t + d, 0.16, f); o.frequency.exponentialRampToValueAtTime(96 * p, t + d + 0.14); this._noise(t + d, 0.09, this._gain(f, 0.5)); } }); }
  growl(v = 1) { this._go((t) => { const g = this._gain(this.sfx, 0), f = this._filter('lowpass', 420, 2, g); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2 * v, t + 0.1); g.gain.linearRampToValueAtTime(0.0001, t + 0.6); const am = this._gain(f, 0.5); this._osc('square', 27, t, 0.62, this._gain(am.gain, 0.5)); this._osc('sawtooth', 74, t, 0.62, am); }); }
  yelp(v = 1) { this._go((t) => { for (let i = 0; i < 4; i++) { const g = this._gain(this.sfx, 0); this._env(g, t + i * 0.16, 0.01, 0.2 * v * (1 - i * 0.15), 0.12); const o = this._osc('triangle', 900 - i * 40, t + i * 0.16, 0.14, g); o.frequency.exponentialRampToValueAtTime(420, t + i * 0.16 + 0.13); } }); }
  splash(v = 1) { this._go((t) => { const g = this._gain(this.sfx, 0), f = this._filter('bandpass', 1500, 0.7, g); this._env(g, t, 0.01, 0.3 * v, 0.5); f.frequency.exponentialRampToValueAtTime(420, t + 0.45); this._noise(t, 0.5, f); }); }
  spray(v = 1) { this._go((t) => { const g = this._gain(this.sfx, 0), f = this._filter('highpass', 2600, 0.7, g); this._env(g, t, 0.02, 0.07 * v, 0.2); this._noise(t, 0.22, f); }); }
  /** A motor waking up, or giving up. */
  motor(up = true, sec = 2, v = 1) { this._go((t) => { const g = this._gain(this.sfx, 0), f = this._filter('lowpass', 900, 1, g), a = up ? 32 : 118, b = up ? 118 : 18; g.gain.setValueAtTime(up ? 0.0001 : 0.16 * v, t); g.gain.linearRampToValueAtTime(up ? 0.16 * v : 0.1 * v, t + sec * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + sec + 0.3); for (const k of [1, 2.01, 3.02]) { const o = this._osc('sawtooth', a * k, t, sec + 0.35, this._gain(f, 0.4 / k)); o.frequency.exponentialRampToValueAtTime(b * k, t + sec); } }); }
  suck(v = 1, sec = 2) { this._go((t) => { const g = this._gain(this.sfx, 0), f = this._filter('bandpass', 700, 1.2, g); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18 * v, t + 0.3); g.gain.setValueAtTime(0.18 * v, t + sec - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + sec); f.frequency.linearRampToValueAtTime(1500, t + sec * 0.7); this._noise(t, sec + 0.05, f); }); }
  zap(v = 1) { this._go((t) => { for (let i = 0; i < 5; i++) { const g = this._gain(this.sfx, 0); this._env(g, t + i * 0.045, 0.002, 0.14 * v, 0.035); this._osc('square', 160 + ((i * 97) % 5) * 210, t + i * 0.045, 0.04, this._filter('highpass', 500, 1, g)); } }); }
  click(v = 1) { this._go((t) => { const g = this._gain(this.sfx, 0); this._env(g, t, 0.001, 0.3 * v, 0.03); this._osc('square', 1900, t, 0.02, g); this._osc('sine', 240, t, 0.05, g); }); }
  hey() { this._go((t) => { const o = this._gain(this.sfx, 0); o.gain.setValueAtTime(0.0001, t); o.gain.linearRampToValueAtTime(0.34, t + 0.03); o.gain.setValueAtTime(0.3, t + 0.22); o.gain.linearRampToValueAtTime(0.0001, t + 0.42); for (const [a, b, q] of [[520, 420, 4], [1750, 1150, 6]]) { const f = this._filter('bandpass', a, q, o); f.frequency.linearRampToValueAtTime(b, t + 0.4); const v = this._osc('sawtooth', 150, t, 0.42, f); v.frequency.linearRampToValueAtTime(235, t + 0.09); v.frequency.linearRampToValueAtTime(120, t + 0.42); } }); }
  hm() { this._go((t) => { for (const [d, f0, f1] of [[0, 120, 128], [0.3, 130, 190]]) { const o = this._gain(this.sfx, 0); o.gain.setValueAtTime(0.0001, t + d); o.gain.linearRampToValueAtTime(0.16, t + d + 0.05); o.gain.linearRampToValueAtTime(0.0001, t + d + 0.24); const f = this._filter('lowpass', 520, 1.4, o); this._osc('sawtooth', f0, t + d, 0.25, f).frequency.linearRampToValueAtTime(f1, t + d + 0.22); } }); }
  snap() { this._go((t) => { for (const d of [0, 0.035]) { const g = this._gain(this.sfx, 0); this._env(g, t + d, 0.001, 0.2, 0.05); this._osc('square', 900 - d * 9000, t + d, 0.05, this._filter('bandpass', 1500, 2, g)); this._noise(t + d, 0.04, this._filter('highpass', 2400, 0.7, g)); } }); }
  blup() { this._go((t) => { const g = this._gain(this.sfx, 0); this._env(g, t, 0.004, 0.12, 0.1); this._osc('sine', 260 + Math.random() * 90, t, 0.12, g).frequency.exponentialRampToValueAtTime(720, t + 0.09); }); }
  menu(up = true) { this._go((t) => { this.marimba(hz(up ? 'A5' : 'E5'), t, 0.12, this.sfx, 0.2); }); }
}
