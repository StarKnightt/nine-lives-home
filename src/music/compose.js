// The composer's desk. A song is written as text (tunes, chord names, who plays what) and turned here into a
// plain list of notes: { t, d, m, i, v, l }: beat, length, midi, instrument, loudness, layer.
// No audio in this file, so node can read a song and check it: bar lengths, clashes, range, repetition.
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = (n) => { const m = /^([A-G])(#|b)?(-?\d)$/.exec(n); if (!m) throw new Error('bad note ' + n); return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) + 1) * 12; };
export const freq = (m) => 440 * 2 ** ((m - 69) / 12);
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], dim: [0, 3, 6], o7: [0, 3, 6, 9], sus: [0, 5, 7], add9: [0, 2, 4, 7], m9: [0, 3, 7, 10, 14], 5: [0, 7] };
export function chord(sym) {
  const m = /^([A-G])(#|b)?(m7|m6|m9|m|M7|7|6|dim|o7|sus|add9|5)?(?:\/([A-G])(#|b)?)?$/.exec(sym); if (!m) throw new Error('bad chord ' + sym);
  const acc = (x) => (x === '#' ? 1 : x === 'b' ? -1 : 0), root = (PC[m[1]] + acc(m[2]) + 12) % 12, tones = QUAL[m[3] || ''].map((q) => (root + q) % 12);
  return { sym, root, tones, bass: m[4] ? (PC[m[4]] + acc(m[5]) + 12) % 12 : root, minor: /^m/.test(m[3] || '') || m[3] === 'dim' || m[3] === 'o7' };
}
/** 'D#5:1 E5:1 G5:2 | ...': note and length in eighths. r is a rest. Every bar must add up. */
export function tune(s, slots = 8) {
  const out = []; let bar = 0;
  for (const b of s.split('|')) { let at = 0; for (const w of b.trim().split(/\s+/)) { const [n, d] = w.split(':'), len = +d; if (!len) throw new Error('no length: ' + w); if (n !== 'r') out.push({ b: bar * slots + at, d: len, m: midi(n) }); at += len; } if (Math.abs(at - slots) > 0.001) throw new Error('bar ' + (bar + 1) + ' has ' + at + ' eighths: ' + b); bar++; }
  return { notes: out, bars: bar, slots };
}
/** 'C | F C | G7': one or two chords a bar. */
export const changes = (s) => s.split('|').map((b) => { const c = b.trim().split(/\s+/).map(chord); return c.length > 1 ? c : [c[0], c[0]]; });
const shift = (t, by) => ({ ...t, notes: t.notes.map((n) => ({ ...n, m: n.m + by })) });
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const moveSym = (c, by) => { const m = /^([A-G](?:#|b)?)([^/]*)(?:\/([A-G](?:#|b)?))?$/.exec(c.sym), f = (x) => { const k = x[0]; return NAMES[(PC[k] + (x[1] === '#' ? 1 : x[1] === 'b' ? -1 : 0) + by + 24) % 12]; }; return chord(f(m[1]) + m[2] + (m[3] ? '/' + f(m[3]) : '')); };
/** A section: a tune, its chords, optional answer (second voice written out) and its own way of playing. */
export const sec = (mel, ch, o = {}) => ({ mel: typeof mel === 'string' ? tune(mel, o.slots) : mel, ch: typeof ch === 'string' ? changes(ch) : ch, ...o, ans: o.ans ? (typeof o.ans === 'string' ? tune(o.ans, o.slots) : o.ans) : null });
export const move = (s, by, o = {}) => ({ ...s, mel: shift(s.mel, by), ans: s.ans ? shift(s.ans, by) : null, ch: s.ch.map((b) => b.map((c) => moveSym(c, by))), ...o });
/** Twice as slow: the same tune spread over double the bars. */
export const broad = (s, o = {}) => ({ ...s, mel: { ...s.mel, bars: s.mel.bars * 2, notes: s.mel.notes.map((n) => ({ ...n, b: n.b * 2, d: n.d * 2 })) }, ans: null, ch: s.ch.flatMap((b) => [[b[0], b[0]], [b[1], b[1]]]), ...o });
/** Some bars of a section. */
export const cut = (s, a, b, o = {}) => ({ ...s, mel: { ...s.mel, bars: b - a, notes: s.mel.notes.filter((n) => n.b >= a * s.mel.slots && n.b < b * s.mel.slots).map((n) => ({ ...n, b: n.b - a * s.mel.slots })) }, ans: null, ch: s.ch.slice(a, b), ...o });
export const glue = (...q) => { let bars = 0; const notes = [], ch = []; for (const s of q) { notes.push(...s.mel.notes.map((n) => ({ ...n, b: n.b + bars * s.mel.slots }))); ch.push(...s.ch); bars += s.mel.bars; } return { mel: { notes, bars, slots: q[0].mel.slots }, ch, ans: null }; };
/** The same music with a cloud over it: major thirds, sixths and sevenths come down, chords go minor. */
export function minor(s, key, o = {}) {
  const k = typeof key === 'string' ? chord(key).root : key, flat = (m) => { const d = (m - k + 120) % 12; return d === 4 || d === 9 ? m - 1 : m; };
  const f = (t) => t && { ...t, notes: t.notes.map((n) => ({ ...n, m: flat(n.m) })) };
  const map = { 0: 'm', 2: 'dim', 4: '', 5: 'm', 7: '7', 9: '', 11: 'o7' }, down = { 4: 3, 9: 8 };
  return { ...s, mel: f(s.mel), ans: f(s.ans), ch: s.ch.map((b) => b.map((c) => { const d = (c.root - k + 12) % 12, q = map[d]; return q === undefined ? c : chord(NAMES[(k + (down[d] ?? d)) % 12] + q); })), ...o };
}

// ------------------------------------------------------------------ the band
const near = (pc, to) => { let m = pc + 12 * Math.round((to - pc) / 12); return m; };
/** Chord notes as close as possible to a centre, spread upward from it. */
const voicing = (c, centre, n = 3) => { const v = c.tones.slice(0, 5).map((p) => near(p, centre)).sort((a, b) => a - b); while (v.length > n) v.splice(v.findIndex((m) => m % 12 === c.root) >= 0 && c.tones.length > 3 ? v.findIndex((m) => m % 12 === c.root) : 0, 1); return v; };
const inChord = (m, c) => c.tones.includes(((m % 12) + 12) % 12);
/** A second voice under the tune: a third or a sixth, always a note the chord knows. */
function under(m, c, prev) { let best = null, bs = 1e9; for (let d = 3; d <= 9; d++) { const q = m - d; if (!inChord(q, c)) continue; const s = Math.abs(d - 4) + (prev ? Math.abs(q - prev) * 0.35 : 0); if (s < bs) { bs = s; best = q; } } return best; }
const BASS = { // [eighth, which note, length]: r root, 5 fifth, o octave, a a step into the next chord, 3 third
  walk: [[0, 'r', 2], [2, '3', 2], [4, '5', 2], [6, 'a', 2]], two: [[0, 'r', 3], [4, '5', 3]], bounce: [[0, 'r', 1.4], [3, 'r', 0.8], [4, '5', 1.4], [6, 'o', 1], [7, 'a', 1]],
  haba: [[0, 'r', 2.6], [3, '5', 0.9], [4, 'o', 1.8], [6, '5', 1.6]], pulse: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i, i % 4 === 3 ? '5' : i === 6 ? 'o' : 'r', 0.8]), train: [[0, 'r', 1.6], [2, 'o', 0.8], [4, '5', 1.6], [6, 'o', 0.8], [7, 'a', 0.8]],
  long: [[0, 'r', 7.5]], lazy: [[0, 'r', 3.2], [3, 'o', 0.8], [5, '5', 1], [6, 'r', 1.8]], tip: [[0, 'r', 0.7], [4, '5', 0.7]], none: [], gallop: [0, 1, 1.5, 2, 3, 3.5, 4, 5, 5.5, 6, 7, 7.5].map((i, k) => [i, k % 3 ? 'r' : k === 9 ? '5' : 'r', 0.45]),
};
const COMP = { // [eighth, length]
  off: [[1, 0.6], [3, 0.6], [5, 0.6], [7, 0.6]], oom: [[2, 0.8], [6, 0.8]], pad: [[0, 7.8]], half: [[0, 3.8], [4, 3.8]], sync: [[0, 1], [3, 1.6], [6, 1.4]], lofi: [[0, 2.6], [3, 0.8], [5, 2.2]], stab: [[0, 0.5], [3, 0.5], [6, 0.5]], tango: [[0, 0.6], [2, 0.5], [3, 0.5], [4, 0.6], [6, 0.6]], none: [], trem: Array.from({ length: 16 }, (_, i) => [i / 2, 0.4]),
};
const ARP = { up: [0, 1, 2, 3, 4, 3, 2, 1], roll: [0, 2, 1, 3, 2, 4, 3, 1], banjo: [0, 2, 4, 1, 2, 4, 0, 2], wide: [0, 2, 4, 5, 4, 2, 3, 1] };
/** Drums: sixteen steps a bar. k kick, s snare, h hat, H open hat, r rim, b brush, c clap, t/T toms, x shaker, m tambourine, C crash, w wood block, o conga */
export const KIT = {
  shuffle: { k: 'x.....x.x.......', b: '....x..o....x..o', x: 'x.o.x.o.x.o.x.oo', m: '............o...' }, soft: { k: 'x.........x.....', r: '....x.......x...', x: 'x.o.x.o.x.o.x.o.' }, tip: { w: 'x.....x...x.....', x: '..o...o...o...o.' },
  bounce: { k: 'x.....x.x.....x.', s: '....x.......x..o', x: 'x.o.x.o.x.o.x.o.', m: '..o...o...o...o.' }, clap: { k: 'x.......x.......', c: '....x.......x.x.', x: 'x.oox.oox.oox.oo' },
  haba: { k: 'x.......x.......', o: '...x..x....x..x.', r: '....o.......x...', x: 'x.o.x.o.x.o.x.o.' }, market: { k: 'x.....x.x.......', s: '....x..o....x..o', o: '..x..x....x..x..', m: 'x.o.x.o.x.o.x.o.' },
  train: { k: 'x...x...x...x...', b: 'oxooxxooxoxoxxoo', s: '....o.......o...' }, rail: { b: 'oxooxxooxoxoxxoo', w: 'x.x.....x.x.....' }, lofi: { k: 'x.........xo....', r: '....x.......x...', h: 'x.o.x.o.x.o.x.oo' }, brush: { b: 'x..ox..ox..ox..o' },
  drive: { k: 'x...x...x...x.x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', x: 'xooxxooxxooxxoox' }, war: { t: 'x.....x...x.....', T: '....x.......x.xx', k: 'x.......x.......', x: 'x.o.x.o.x.o.x.o.' }, epic: { k: 'x..x..x.x..x..x.', s: '....x.......x...', T: 'x.........x.x.x.', h: 'x.o.x.o.x.o.x.o.' }, none: {},
};
const FILL = { s: '........o.x.oxxx', t: '..........x.x...', T: '............x.x.' }, SOFTFILL = { b: '........x.o.xxoo', w: '..........x..x.x' };

/** Song in, notes out. Sorted by beat. len is the length of the loop in beats. */
export function compile(S) {
  const ev = [], per = {}; let beat = 0, voiceAt = 64, lastBass = 40, prevU = null; const add = (t, d, m, i, v, l, pan = 0) => { ev.push({ t, d, m, i, v, l, pan }); };
  const sw = (e) => { const b = Math.floor(e / 2) * 2, f = e - b, s = 1 + (S.swing || 0); return (b + (f < 1 ? f * s : s + (f - 1) * (2 - s))) / 2; }; // eighths to beats, with the swing in
  const order = S.form.map((k) => (typeof k === 'string' ? { k } : k));
  order.forEach((slot, si) => {
    const s = { ...S.play, ...S.sections[slot.k], ...slot }, slots = s.mel.slots, bars = s.mel.bars, T = (e) => beat + sw(e); if (!s.ch || s.ch.length < bars) throw new Error(slot.k + ': ' + (s.ch || []).length + ' bars of chords for ' + bars);
    const at = (e) => s.ch[Math.min(bars - 1, Math.floor(e / slots))][(e % slots) >= slots / 2 ? 1 : 0];
    per[slot.k] = { start: beat, bars };
    if (s.lead) s.mel.notes.forEach((n, k) => { const a = n.b % slots === 0 ? 1.08 : n.b % 2 ? 0.9 : 1; add(T(n.b), (n.d / 2) * (s.leg ?? 0.92), n.m + (s.oct || 0) * 12, s.lead, (s.leadV ?? 0.15) * a, 'lead', 0); if (s.double) add(T(n.b), (n.d / 2) * 0.8, n.m + (s.doubleOct ?? 1) * 12, s.double, (s.doubleV ?? 0.05) * a, 'lead', 0.3); if (s.harm && n.d >= (s.harmMin ?? 1)) { const u = under(n.m + (s.oct || 0) * 12, at(n.b), prevU); if (u) { add(T(n.b), (n.d / 2) * 0.9, u, s.harm, (s.harmV ?? 0.07) * a, 'second', -0.35); prevU = u; } } void k; });
    if (s.ans && s.second) for (const n of s.ans.notes) add(T(n.b), (n.d / 2) * 0.92, n.m + (s.ansOct || 0) * 12, s.second, s.secondV ?? 0.09, 'second', 0.38);
    for (let b = 0; b < bars; b++) {
      const c0 = s.ch[b][0], c1 = s.ch[b][1], next = b + 1 < bars ? s.ch[b + 1][0] : (() => { const q = order[(si + 1) % order.length]; return S.sections[q.k].ch[0][0]; })(), e0 = b * slots, last = b === bars - 1;
      if (s.bass) for (const [i, w, d] of BASS[s.bassLine || 'two']) {
        if (i >= slots) continue; const c = i >= slots / 2 ? c1 : c0, lo = S.low ?? 40, root = near(c === c0 && i === 0 ? c.bass : c.root, lo), third = root + (c.minor ? 3 : 4);
        let m = w === 'r' ? (i === 0 ? near(c.bass, lo) : root) : w === '5' ? (c.tones.includes((c.root + 7) % 12) ? root + (root > lo ? -5 : 7) : root + 6) : w === 'o' ? root + 12 : w === '3' ? third : near(next.bass, lo) + (near(next.bass, lo) > root ? -1 : 1); // the step in
        if (w === 'a' && c1 !== c0 && !c1.tones.includes(m % 12)) m = near(c1.tones[2] ?? c1.root, lo);
        add(T(e0 + i), (d / 2) * 0.95, m, s.bass, (s.bassV ?? 0.2) * (i === 0 ? 1.08 : 0.92), 'bass'); lastBass = m;
      }
      if (s.comp) for (const [i, d] of COMP[s.compLine || 'oom']) { if (i >= slots) continue; if (i === 0 && d > 4 && c0 !== c1) { voicing(c0, voiceAt, 3).forEach((m, k) => add(T(e0), 1.9, m, s.comp, (s.compV ?? 0.05), 'chords', -0.4 + k * 0.4)); voicing(c1, voiceAt, 3).forEach((m, k) => add(T(e0 + 4), 1.9, m, s.comp, (s.compV ?? 0.05), 'chords', -0.4 + k * 0.4)); continue; } voicing(i >= slots / 2 ? c1 : c0, S.mid ?? 62, s.compN ?? 3).forEach((m, k) => add(T(e0 + i) + k * (s.strum ?? 0.012), (d / 2), m, s.comp, (s.compV ?? 0.05) * (i % 4 === 0 ? 1.05 : 0.92), 'chords', -0.4 + k * 0.4)); }
      if (s.pad) for (const [c, i, d] of c0 === c1 ? [[c0, 0, slots]] : [[c0, 0, slots / 2], [c1, slots / 2, slots / 2]]) voicing(c, S.padAt ?? 58, 4).forEach((m, k) => add(T(e0 + i), d / 2, m, s.pad, s.padV ?? 0.03, s.padL || 'pad', k % 2 ? 0.45 : -0.45));
      if (s.arp) { const n = s.arpFast ? slots * 2 : slots, P = ARP[s.arpLine || 'roll']; for (let i = 0; i < n; i++) { const e = (i * slots) / n, c = e >= slots / 2 ? c1 : c0, base = voicing(c, S.arpAt ?? 67, 3), q = P[i % P.length], m = base[q % 3] + 12 * Math.floor(q / 3); add(T(e0 + e), (slots / n / 2) * (s.arpD ?? 1.4), m, s.arp, (s.arpV ?? 0.03) * (i % 4 === 0 ? 1.15 : i % 2 ? 0.8 : 1), s.arpL || 'arp', i % 2 ? 0.5 : -0.5); } }
      const kit = KIT[s.kit || 'none'], fill = last || (s.fillEvery && (b + 1) % s.fillEvery === 0) ? (s.fill === 'soft' ? SOFTFILL : s.fill === 'no' ? null : FILL) : null;
      if (s.kit && s.kit !== 'none') { for (const [q, pat] of Object.entries(kit)) for (let i = 0; i < slots * 2; i++) { if (fill && i >= 8 && 'sbcrtT'.includes(q)) continue; const ch = pat[i % 16]; if (ch !== '.') add(T(e0 + i / 2), 0.1, 0, 'd:' + q, (s.kitV ?? 1) * (ch === 'x' ? 1 : 0.45), 'drums', q === 'x' ? 0.35 : q === 'h' || q === 'H' ? -0.3 : q === 'T' ? 0.3 : q === 't' ? -0.3 : 0); }
        if (fill) for (const [q, pat] of Object.entries(fill)) for (let i = 8; i < slots * 2; i++) if (pat[i] !== '.') add(T(e0 + i / 2), 0.1, 0, 'd:' + q, (s.kitV ?? 1) * (pat[i] === 'x' ? 0.8 : 0.4), 'drums', (i - 12) / 10);
        if (b === 0 && s.crash) add(T(0), 1, 0, 'd:C', (s.kitV ?? 1) * 0.8, 'drums', 0.2); }
      for (const L of s.more || []) for (const [i, w, d] of L.line) { const c = i >= slots / 2 ? c1 : c0; if (L.every && b % L.every) continue; const lo = L.at ?? 60, m = typeof w === 'number' ? voicing(c, lo, 3)[w % 3] + 12 * Math.floor(w / 3) : near(c.root, lo) + (w === '5' ? 7 : w === 'o' ? 12 : 0); add(T(e0 + i), d / 2, L.i.startsWith('d:') ? 0 : m, L.i, L.v, L.l || 'more', L.pan || 0); }
    }
    beat += (bars * slots) / 2;
  });
  ev.sort((a, b) => a.t - b.t); void lastBass; void voiceAt;
  return { ...S, ev, len: beat, seconds: (beat * 60) / S.bpm, per };
}
/** What node can say about a tune without hearing it. */
export function study(s) {
  const N = s.mel.notes, S = s.mel.slots; let clash = 0, strong = 0, leaps = 0, big = 0, steps = 0; const bad = [];
  for (const n of N) { const c = s.ch[Math.floor(n.b / S)][(n.b % S) >= S / 2 ? 1 : 0], pc = n.m % 12, isIn = c.tones.includes(pc); if (n.b % 2 === 0 && n.d >= 2) { strong++; if (!isIn && c.tones.some((t) => [1, 11].includes((pc - t + 12) % 12)) && !(c.tones.length > 3 && isIn)) { clash++; bad.push('bar ' + (Math.floor(n.b / S) + 1) + ' m' + n.m + ' on ' + c.sym); } } }
  for (let i = 1; i < N.length; i++) { const d = Math.abs(N[i].m - N[i - 1].m); if (d > 4) leaps++; else if (d <= 2) steps++; if (d > 9) big++; }
  const rh = [], sh = []; for (let b = 0; b < s.mel.bars; b++) { const q = N.filter((n) => Math.floor(n.b / S) === b); rh.push(q.map((n) => (n.b % S) + ':' + n.d).join()); sh.push(q.slice(1).map((n, i) => Math.sign(n.m - q[i].m)).join()); }
  const uniq = (a) => new Set(a).size, ms = N.map((n) => n.m);
  return { notes: N.length, range: Math.max(...ms) - Math.min(...ms), steps: +(steps / (N.length - 1)).toFixed(2), leaps, big, rhythms: uniq(rh) + '/' + rh.length, shapes: uniq(sh) + '/' + sh.length, peakBar: Math.floor(N[ms.indexOf(Math.max(...ms))].b / S) + 1, onChord: +(1 - clash / Math.max(1, strong)).toFixed(2), bad };
}
