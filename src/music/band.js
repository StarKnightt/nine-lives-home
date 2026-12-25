// The band: every instrument, the mixing desk, and a player that loops a song on the game's own clock.
// Soft by design: nothing sits bare above 5 kHz, attacks are rounded, and the lead gets a small echo.
import { freq } from './compose.js';

const INS = {
  // ---- tunes
  clar(S, f, t, d, v, o) { S.clar(f, t, v, o, Math.max(0.06, d)); },
  flute(S, f, t, d, v, o) { S.flute(f, t, v * 0.8, o, d); },
  whistle(S, f, t, d, v, o) { const g = S._gain(o, 0); swell(g, t, d, v * 0.7, 0.05, 0.1); const s = S._osc('sine', f * 0.97, t, d + 0.15, g); s.frequency.exponentialRampToValueAtTime(f, t + 0.06); vib(S, s, f, t, d, 0.008, 5.6); const n = S._gain(o, 0), bp = S._filter('bandpass', f, 8, n); swell(n, t, d, v * 0.18, 0.03, 0.08); S._noise(t, d + 0.1, bp); },
  harmonica(S, f, t, d, v, o) { const g = S._gain(o, 0), lp = S._filter('lowpass', Math.min(4200, f * 4), 0.6, g); swell(g, t, d, v * 0.42, 0.05, 0.1); for (const [w, m, a] of [['square', 1, -6], ['sawtooth', 1, 7]]) { const s = S._osc(w, f * m, t, d + 0.14, lp, a); s.frequency.setValueAtTime(f * 0.972, t); s.frequency.exponentialRampToValueAtTime(f, t + 0.07); vib(S, s, f, t, d, 0.009, 5.2); } },
  accord(S, f, t, d, v, o) { const g = S._gain(o, 0), lp = S._filter('lowpass', Math.min(3400, f * 4.5), 0.7, g); swell(g, t, d, v * 0.36, 0.035, 0.09); S._osc('sawtooth', f, t, d + 0.12, lp, -9); S._osc('sawtooth', f, t, d + 0.12, lp, 9); S._osc('square', f / 2, t, d + 0.12, S._gain(lp, 0.35), 0); },
  brass(S, f, t, d, v, o) { const g = S._gain(o, 0), lp = S._filter('lowpass', f * 1.5, 0.9, g); lp.frequency.setValueAtTime(f * 1.4, t); lp.frequency.linearRampToValueAtTime(Math.min(3600, f * 5), t + 0.07); lp.frequency.exponentialRampToValueAtTime(Math.min(2600, f * 3), t + Math.max(0.1, d)); swell(g, t, d, v * 0.5, 0.035, 0.1); for (const a of [-8, 0, 7]) S._osc('sawtooth', f, t, d + 0.12, lp, a); },
  strings(S, f, t, d, v, o) { const g = S._gain(o, 0), lp = S._filter('lowpass', Math.min(2800, f * 4), 0.4, g); swell(g, t, d, v, Math.min(0.28, d * 0.3 + 0.03), 0.28); for (const a of [-10, 0, 9]) { const s = S._osc('sawtooth', f, t, d + 0.4, lp, a); if (d > 0.7) vib(S, s, f, t, d, 0.004, 5.1); } },
  stac(S, f, t, d, v, o) { const g = S._gain(o, 0), lp = S._filter('lowpass', 2400, 0.7, g); lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.14); S._env(g, t, 0.008, v, 0.15); S._osc('sawtooth', f, t, 0.18, lp, -8); S._osc('sawtooth', f, t, 0.18, lp, 8); },
  choir(S, f, t, d, v, o) { const g = S._gain(o, 0); swell(g, t, d, v * 1.5, Math.min(0.2, d * 0.3 + 0.02), 0.3); for (const [ff, q, a] of [[620, 5, 1], [1080, 7, 0.5], [2500, 8, 0.12]]) { const b = S._filter('bandpass', ff, q, S._gain(g, a)); for (const c of [-12, 11]) { const s = S._osc('sawtooth', f, t, d + 0.35, b, c); vib(S, s, f, t, d, 0.006, 4.8); } } },
  // ---- plucked, struck
  mando(S, f, t, d, v, o) { S.mando(f, t, v, o, Math.min(0.5, d + 0.15)); },
  uke(S, f, t, d, v, o) { const g = S._gain(o, 0), lp = S._filter('lowpass', 2600, 0.6, g); lp.frequency.setValueAtTime(2700, t); lp.frequency.exponentialRampToValueAtTime(600, t + 0.2); S._env(g, t, 0.004, v, Math.min(0.5, 0.12 + d)); S._osc('triangle', f, t, 0.5, lp); S._osc('sine', f * 2, t, 0.2, S._gain(lp, 0.35)); },
  banjo(S, f, t, d, v, o) { const g = S._gain(o, 0), bp = S._filter('peaking', 1300, 1, g); bp.gain.value = 5; const lp = S._filter('lowpass', 3400, 0.8, bp); lp.frequency.setValueAtTime(3600, t); lp.frequency.exponentialRampToValueAtTime(800, t + 0.12); S._env(g, t, 0.003, v * 0.75, 0.2); S._osc('sawtooth', f, t, 0.24, lp, 0); S._osc('triangle', f, t, 0.24, lp, 5); },
  kalimba(S, f, t, d, v, o) { S.kalimba(f, t, v, o, 0.5 + d * 0.6); }, marimba(S, f, t, d, v, o) { S.marimba(f, t, v, o, 0.35 + d * 0.3); }, harp(S, f, t, d, v, o) { S.harp(f, t, v, o, 0.9 + d); }, epiano(S, f, t, d, v, o) { S.epiano(f, t, v, o, 0.4 + d); },
  vibes(S, f, t, d, v, o) { const g = S._gain(o, 0); S._env(g, t, 0.005, v, 0.5 + d); S._osc('sine', f, t, 0.6 + d, g); const h = S._gain(o, 0); S._env(h, t, 0.003, v * 0.22, 0.25); S._osc('sine', f * 4, t, 0.3, h); },
  glock(S, f, t, d, v, o) { const g = S._gain(o, 0); S._env(g, t, 0.003, v, 0.55); S._osc('sine', f, t, 0.6, g); const h = S._gain(o, 0); S._env(h, t, 0.002, v * 0.15, 0.12); S._osc('sine', f * 2.76, t, 0.15, h); },
  musicbox(S, f, t, d, v, o) { S.box(f, t, v, o, 0.8 + d * 0.6); },
  // ---- low
  pizz(S, f, t, d, v, o) { S.pizz(f, t, v, o, 0.16 + d * 0.8); },
  tuba(S, f, t, d, v, o) { const g = S._gain(o, 0), lp = S._filter('lowpass', 520, 0.8, g); swell(g, t, Math.max(0.09, d * 0.8), v * 0.9, 0.025, 0.07); const s = S._osc('sawtooth', f * 0.97, t, d + 0.1, lp); s.frequency.exponentialRampToValueAtTime(f, t + 0.04); S._osc('sine', f, t, d + 0.1, lp); },
  sub(S, f, t, d, v, o) { const g = S._gain(o, 0), lp = S._filter('lowpass', 480, 0.7, g); swell(g, t, d, v, 0.015, 0.08); S._osc('sine', f, t, d + 0.1, lp); S._osc('triangle', f, t, d + 0.1, S._gain(lp, 0.6)); S._osc('sine', f * 2, t, d + 0.1, S._gain(lp, 0.25)); },
  growl(S, f, t, d, v, o) { const g = S._gain(o, 0), lp = S._filter('lowpass', 700, 1.4, g); lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(260, t + 0.2); S._env(g, t, 0.006, v * 1.8, Math.max(0.12, d)); S._osc('sawtooth', f, t, d + 0.1, lp, -7); S._osc('sawtooth', f, t, d + 0.1, lp, 7); S._osc('sine', f, t, d + 0.1, S._gain(g, 1.1)); },
};
function swell(g, t, d, v, a, r) { v = Math.max(0.0002, v); a = Math.min(a, d * 0.6); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(v * 0.78, t + a, 0.12); g.gain.setTargetAtTime(0.0001, t + Math.max(a, d), r / 3); }
function vib(S, s, f, t, d, k, hz) { if (d < 0.25) return; const l = S.ctx.createOscillator(); l.frequency.value = hz; const g = S._gain(s.frequency, 0); g.gain.setValueAtTime(0, t + 0.14); g.gain.linearRampToValueAtTime(f * k, t + 0.4); l.connect(g); l.start(t); l.stop(t + d + 0.3); }
const DRUM = {
  k(S, t, v, o) { const g = S._gain(o, 0); S._env(g, t, 0.003, v * 0.3, 0.17); S._osc('sine', 125, t, 0.2, g).frequency.exponentialRampToValueAtTime(48, t + 0.12); },
  s(S, t, v, o) { hiss(S, t, v * 0.085, 0.11, 'bandpass', 2100, 0.6, o); const g = S._gain(o, 0); S._env(g, t, 0.002, v * 0.1, 0.09); S._osc('triangle', 210, t, 0.1, g).frequency.exponentialRampToValueAtTime(160, t + 0.06); },
  b(S, t, v, o) { hiss(S, t, v * 0.06, 0.08, 'bandpass', 2700, 0.7, o, 0.012); }, h(S, t, v, o) { hiss(S, t, v * 0.022, 0.04, 'bandpass', 6200, 1, o); }, H(S, t, v, o) { hiss(S, t, v * 0.02, 0.2, 'bandpass', 5800, 0.9, o); },
  x(S, t, v, o) { hiss(S, t, v * 0.028, 0.045, 'bandpass', 5200, 1.1, o, 0.012); }, m(S, t, v, o) { hiss(S, t, v * 0.02, 0.09, 'bandpass', 6600, 1.4, o); }, C(S, t, v, o) { hiss(S, t, v * 0.05, 1.1, 'bandpass', 4600, 0.5, o, 0.004); },
  r(S, t, v, o) { const g = S._gain(o, 0); S._env(g, t, 0.001, v * 0.07, 0.035); S._osc('triangle', 830, t, 0.05, g); hiss(S, t, v * 0.03, 0.03, 'bandpass', 2300, 3, o); }, w(S, t, v, o) { const g = S._gain(o, 0); S._env(g, t, 0.002, v * 0.09, 0.07); S._osc('sine', 920, t, 0.09, g); S._osc('sine', 1390, t, 0.09, S._gain(g, 0.4)); },
  c(S, t, v, o) { for (const [d, a] of [[0, 0.6], [0.011, 0.7], [0.024, 1]]) hiss(S, t + d, v * 0.06 * a, d ? 0.06 : 0.02, 'bandpass', 1500, 1.3, o); },
  o(S, t, v, o) { const g = S._gain(o, 0); S._env(g, t, 0.002, v * 0.13, 0.16); S._osc('sine', 250, t, 0.18, g).frequency.exponentialRampToValueAtTime(185, t + 0.06); hiss(S, t, v * 0.02, 0.025, 'bandpass', 1300, 1.5, o); },
  t(S, t, v, o) { const g = S._gain(o, 0); S._env(g, t, 0.003, v * 0.2, 0.2); S._osc('sine', 170, t, 0.24, g).frequency.exponentialRampToValueAtTime(105, t + 0.12); }, T(S, t, v, o) { const g = S._gain(o, 0); S._env(g, t, 0.003, v * 0.24, 0.26); S._osc('sine', 120, t, 0.3, g).frequency.exponentialRampToValueAtTime(70, t + 0.14); hiss(S, t, v * 0.03, 0.05, 'lowpass', 600, 0.7, o); },
};
function hiss(S, t, v, d, type, f, q, o, a = 0.002) { const g = S._gain(o, 0), b = S._filter(type, f, q, g); S._env(g, t, a, Math.max(0.0002, v), d); S._noise(t, a + d + 0.02, b); }

/**
 * The bank: every different note of a song is played once into memory by the instruments above, then used like
 * a sample. The synth stays the synth (nothing is loaded), but a whole orchestra costs no more than a drum.
 */
const REF = 0.25, RATE = 40000, TAIL = { harp: 1.2, kalimba: 0.8, epiano: 0.6, vibes: 0.7, glock: 0.7, musicbox: 1.1, strings: 0.5, choir: 0.6 };
const keyOf = (e, spb) => (e.i[1] === ':' ? e.i : e.i + e.m + '_' + Math.max(1, Math.round(e.d * spb * 12)));
export class Bank {
  constructor(S) { this.S = S; this.notes = new Map(); this.songs = new Map(); }
  /** Starts (or joins) the making of a song's notes. They arrive in the order the song needs them. */
  make(song) {
    if (this.songs.has(song.id)) return this.songs.get(song.id);
    const spb = 60 / song.bpm, want = new Map(); for (const e of song.ev) { const k = keyOf(e, spb); if (!this.notes.has(k) && !want.has(k)) want.set(k, e); }
    const list = [...want], AC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!AC) return Promise.resolve();
    const run = async () => { while (list.length) { const part = [], at = []; let t = 0.01; while (list.length && t < 14) { const [k, e] = list.shift(), drum = e.i[1] === ':', d = drum ? 0.1 : Math.max(1, Math.round(e.d * spb * 12)) / 12, len = drum ? (e.i === 'd:C' ? 1.3 : 0.42) : d + (TAIL[e.i] || 0.38); part.push([k, e, d, len]); at.push(t); t += len + 0.03; }
      const off = new AC(1, Math.ceil(t * RATE), RATE), s = Object.create(this.S); s.ctx = off; s.musicIn = off.destination; if (!this.hush) { const nb = off.createBuffer(1, RATE * 2, RATE), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.hush = nb; } s.noiseBuf = this.hush;
      part.forEach(([, e, d], i) => { if (e.i[1] === ':') DRUM[e.i[2]](s, at[i], 1, off.destination); else INS[e.i](s, freq(e.m), at[i], d, REF, off.destination); });
      const buf = await off.startRendering(); part.forEach(([k, e, , len], i) => this.notes.set(k, { buf, at: at[i], len, ref: e.i[1] === ':' ? 1 : REF })); } };
    const p = run().catch((e) => console.error('[bank]', e)); this.songs.set(song.id, p); return p;
  }
}
const LAYERS = ['lead', 'second', 'bass', 'chords', 'pad', 'arp', 'drums', 'more', 'x1', 'x2', 'x3'];
const TRIM = { lead: 0.95, second: 1.75, bass: 0.6, chords: 2.9, pad: 1.9, arp: 2.8, drums: 1.55, more: 1.6, x1: 1.8, x2: 2.4, x3: 0.95 }; // set by tools/mix.mjs: tune, then bass and answer, then the rest close behind
const WET = { lead: 0.22, second: 0.18, arp: 0.14, chords: 0.05, more: 0.12, x2: 0.08 };
/** One song that is playing: its own faders, so it can fade under another one. */
class Deck {
  constructor(band, song, o) { this.b = band; this.song = song; this.T = (o.from || 0); this.i = 0; this.loop = 0; this.gain = (o.gain ?? 1) * (song.vol ?? 1); this.once = !!o.once; this.fadeIn = o.fade ?? 0.3; this.open = {}; this.done = false; this.seek(); }
  seek() { this.i = this.song.ev.findIndex((e) => e.t >= this.T); if (this.i < 0) this.i = this.song.ev.length; }
  wire() {
    const S = this.b.S, ctx = S.ctx; this.ctx = ctx; this.out = ctx.createGain(); this.out.gain.setValueAtTime(this.T > 0.01 || this.fadeIn < 0.02 ? this.gain : 0.0001, S.now()); this.out.gain.linearRampToValueAtTime(this.gain, S.now() + this.fadeIn); this.out.connect(S.musicIn); this.bus = {}; this.pans = {};
    for (const l of LAYERS) { const g = ctx.createGain(); g.gain.value = this.target(l); g.connect(this.out); if (WET[l]) { const e = ctx.createGain(); e.gain.value = (WET[l] / Math.sqrt(TRIM[l])) * (this.song.echo ?? 1); g.connect(e); e.connect(this.b.echo); } this.bus[l] = g; }
  }
  target(l) { const a = this.b.anger, x = l[0] === 'x' ? (a >= +l[1] ? 1 : 0) : 1, m = this.once ? 1 : this.b.mix[l] ?? 1; return x * m * TRIM[l]; }
  faders() { if (!this.bus || this.ctx !== this.b.S.ctx) return; for (const l of LAYERS) { const v = this.target(l); if (this.open[l] !== v) { this.open[l] = v; this.bus[l].gain.setTargetAtTime(v, this.b.S.now(), 0.22); } } }
  pan(l, p) { if (!p) return this.bus[l]; const q = Math.round(p * 5) / 5, k = l + q; if (!this.pans[k]) { const n = this.b.S.ctx.createStereoPanner ? this.b.S.ctx.createStereoPanner() : this.b.S.ctx.createGain(); if (n.pan) n.pan.value = q * 0.7; n.connect(this.bus[l]); this.pans[k] = n; } return this.pans[k]; }
  stop(fade = 0.4) { if (this.done) return; this.done = true; if (this.out && this.ctx === this.b.S.ctx) { const n = this.b.S.now(); this.out.gain.cancelScheduledValues(n); this.out.gain.setTargetAtTime(0.0001, n, fade / 3); const o = this.out; setTimeout(() => { try { o.disconnect(); } catch { /* gone */ } }, fade * 1000 + 2600); } }
  tick(dt) {
    const S = this.b.S, spb = 60 / this.song.bpm, E = this.song.ev, len = this.song.len; if (this.done) return; if (S.ok && this.ctx !== S.ctx) this.wire();
    this.T += dt / spb; const ahead = this.T + 0.13 / spb;
    for (;;) {
      if (this.i >= E.length) { if (this.once) { if (this.T > len + 2) this.done = true; return; } this.i = 0; this.loop++; }
      const e = E[this.i], at = e.t + this.loop * len; if (at >= ahead) break; this.i++;
      if (!S.ok) continue; if (e.l[0] === 'x' && this.b.anger < +e.l[1]) continue;
      const t = S.now() + Math.max(0, (at - this.T) * spb) + 0.03, o = this.pan(e.l, e.pan);
      try { const n = this.b.bank.notes.get(keyOf(e, spb)); if (n) { const g = S.ctx.createGain(); g.gain.value = e.v / n.ref; g.connect(o); const s = S.ctx.createBufferSource(); s.buffer = n.buf; s.connect(g); s.start(t, n.at, n.len); } else if (e.i[1] === ':') DRUM[e.i[2]](S, t, e.v, o); else INS[e.i](S, freq(e.m), t, e.d * spb, e.v, o); } catch (x) { if (!this.b.err) { this.b.err = String(x); console.error('[band]', e.i, x); } }
    }
  }
}
export class Band {
  constructor(S) { this.S = S; this.deck = null; this.jing = null; this.anger = 0; this.mix = {}; this.duck = 1; this.bank = new Bank(S); }
  /** Called when a context is born: a small dark echo, and highs that lie down. */
  wire() {
    const ctx = this.S.ctx, S = this.S; const d = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900; d.delayTime.value = this.deck ? this.echoTime(this.deck.song) : 0.28; fb.gain.value = 0.26; this.echo = ctx.createGain(); this.echo.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(S.musicIn); this.delay = d;
    S.tone.frequency.value = 6800; const sh = ctx.createBiquadFilter(); sh.type = 'highshelf'; sh.frequency.value = 3600; sh.gain.value = -5; S.tone.disconnect(); S.tone.connect(sh); sh.connect(S.music); sh.connect(S.revSend); S.revSend.gain.value = (this.deck?.song.reverb ?? 0.3) * S.vol.music;
  }
  echoTime(song) { return Math.min(0.9, (60 / song.bpm) * 0.75); }
  play(song, o = {}) { this.bank.make(song); if (this.deck && this.deck.song === song && !this.deck.done && !o.again) return; if (this.deck) this.deck.stop(o.out ?? 0.5); this.deck = new Deck(this, song, o); if (this.S.ok && this.delay) { this.delay.delayTime.setTargetAtTime(this.echoTime(song), this.S.now(), 0.05); this.S.revSend.gain.setTargetAtTime((song.reverb ?? 0.3) * this.S.vol.music, this.S.now(), 0.2); } }
  stop(fade = 0.6) { if (this.deck) this.deck.stop(fade); this.deck = null; }
  /** A short piece over the top. The song steps back while it plays. */
  jingle(song, { duck = 0.18, gain = 1 } = {}) { this.bank.make(song); if (this.jing) this.jing.stop(0.15); this.jing = new Deck(this, song, { once: true, fade: 0, gain }); this.jing.hold = duck; }
  setMix(m) { this.mix = m; }
  tick(dt) {
    if (this.jing) { this.jing.tick(dt); if (this.jing.done || this.jing.T > this.jing.song.len) { if (this.jing.done) this.jing = null; } }
    const want = this.jing && this.jing.T < this.jing.song.len ? this.jing.hold : 1;
    if (this.deck) { if (want !== this.duck && this.deck.out && this.deck.ctx === this.S.ctx) { this.duck = want; this.deck.out.gain.cancelScheduledValues(this.S.now()); this.deck.out.gain.setTargetAtTime(this.deck.gain * want + 0.0001, this.S.now(), want < 1 ? 0.05 : 0.4); } this.deck.faders(); this.deck.tick(dt); }
  }
  get beat() { return this.deck ? this.deck.T : 0; }
}
