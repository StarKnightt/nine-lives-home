// Who is loud: renders each layer of a song by itself and prints its level, so the tune can be put on top by measure.
//   node tools/mix.mjs l1 b5 [--anger=3] [--seconds=40]
import { harness, positional, opt } from './lib.mjs';
const h = await harness(); await h.open(); const L = ['lead', 'second', 'bass', 'chords', 'pad', 'arp', 'drums', 'more', 'x1', 'x2', 'x3'], anger = +opt('anger', 0);
for (const k of positional()) {
  const r = await h.page.evaluate(async ([k, L, anger, sec]) => { window.__pixel.setManual(true); const s = window.__pixel.scene.sound, S = window.__song(k), out = {}; await s.band.bank.make(S); s.band.anger = anger; const n = Math.min(sec, S.seconds);
    for (const l of L) { if (!S.ev.some((e) => e.l === l)) continue; s.ambLv = {}; s.band.stop(0); s.band.mix = Object.fromEntries(L.map((q) => [q, q === l ? 1 : 0])); const off = s.startRec(n); s.band.play({ ...S, ev: S.ev.filter((e) => e.l === l) }, { fade: 0.01, again: true }); const real = off.startRendering.bind(off); let buf; off.startRendering = async () => (buf = await real()); const feed = (d) => { for (let i = 0; i < Math.round(d * 120); i++) s.tick(1 / 120); }; feed(0.2); await s.stopRec(feed); const x = buf.getChannelData(0), w = 4800, lv = []; for (let i = 0; i + w < x.length; i += w) { let q = 0; for (let j = 0; j < w; j++) q += x[i + j] ** 2; lv.push(10 * Math.log10(q / w + 1e-9)); } lv.sort((a, b) => b - a); out[l] = +lv[Math.floor(lv.length * 0.15)].toFixed(1); }
    s.band.mix = {}; return out; }, [k, L, anger, +opt('seconds', 60)]);
  console.log(k.padEnd(8), Object.entries(r).map(([a, b]) => a + ' ' + b).join('  '));
}
await h.bye(0);
