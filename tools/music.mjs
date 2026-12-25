// Hear with numbers: renders songs offline through the game's own band and measures them.
//   node tools/music.mjs [names] [--dir=check/music] [--anger=0..3] [--mp3] [--draw]
// Reports length, loudness, peak, how much sits above 5 kHz, the busiest second, and the loop seam: the
// level and the spectrum across the join must look like any other bar line. CPU: Web Audio has no GPU path.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { harness, positional, opt, flag, PROJECT } from './lib.mjs';
import { SONGS, TUNES, song } from '../src/music/songs.js';
import { study } from '../src/music/compose.js';
const names = positional().length ? positional() : SONGS, dir = path.resolve(PROJECT, opt('dir', 'check/music')); fs.mkdirSync(dir, { recursive: true });
if (flag('study')) for (const [k, s] of Object.entries(TUNES)) { const q = study(s); console.log(k.padEnd(8), JSON.stringify(q)); }
const h = await harness(); await h.open(); let bad = 0;
const db = (v) => 20 * Math.log10(Math.max(1e-6, v));
for (const k of names) {
  const S = song(k), loop = !k.startsWith('j_') && k !== 'ending', sec = Math.min(S.seconds + (loop ? 8 : 3), 170);
  const b64 = await h.page.evaluate(async ([k, sec, anger]) => { window.__pixel.setManual(true); const s = window.__pixel.scene.sound; s.band.stop(0); s.band.jing = null; s.band.anger = anger; await s.band.bank.make(window.__song(k)); s.startRec(sec); for (const a of Object.keys(s.ambNodes)) s.ambience(a, 0); s.ambLv = {}; s.band.play(window.__song(k), { fade: 0.01, again: true, once: k.startsWith('j_') || k === 'ending' }); const feed = (d) => { for (let i = 0; i < Math.round(d * 120); i++) s.tick(1 / 120); }; feed(0.2); const t0 = performance.now(), w = await s.stopRec(feed, 0.1); if (s.band.err) throw new Error(s.band.err); window.__load = (performance.now() - t0) / 1000 / sec; return w; }, [k, sec, +opt('anger', 0)]);
  const buf = Buffer.from(b64, 'base64'), f = path.join(dir, k + '.wav'); fs.writeFileSync(f, buf);
  const n = (buf.length - 44) / 4, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = (buf.readInt16LE(44 + i * 4) + buf.readInt16LE(46 + i * 4)) / 65536;
  let peak = 0, sum = 0; for (const v of x) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
  let lp = 0, hi = 0; const a = Math.exp(-2 * Math.PI * 5000 / 48000); for (const v of x) { lp = v * (1 - a) + lp * a; hi += (v - lp) ** 2; }
  const rms = (t, d) => { let q = 0, c = 0; for (let i = Math.max(0, Math.floor(t * 48000)); i < Math.min(n, (t + d) * 48000); i++) { q += x[i] * x[i]; c++; } return Math.sqrt(q / Math.max(1, c)); };
  // the seam: the jump across it against the jumps across every other bar line
  let seam = ''; if (loop) { const bar = 240 / S.bpm, jump = (t) => Math.abs(db(rms(t - 0.35, 0.35)) - db(rms(t, 0.35))), all = []; for (let t = bar; t < S.seconds - bar / 2; t += bar) all.push(jump(t + 0.03)); const j = jump(S.seconds + 0.03); all.sort((p, q) => p - q); seam = ' seam ' + j.toFixed(1) + ' dB (bar lines up to ' + all[all.length - 1].toFixed(1) + ')'; if (j > all[all.length - 1] + 1.5) { seam += ' !!'; bad++; } if (S.seconds < 45 && !k.startsWith('b')) { seam += ' SHORT'; bad++; } }
  let low = 0; for (let t = 1; t < S.seconds - 1; t += 0.5) if (rms(t, 0.5) < 0.002) low++;
  if (peak > 0.98) bad++;
  console.log(k.padEnd(9), (S.seconds.toFixed(1) + ' s').padStart(8), 'rms', db(Math.sqrt(sum / n)).toFixed(1), 'peak', db(peak).toFixed(1), 'above 5k', db(Math.sqrt(hi / sum)).toFixed(1), 'dB', (S.ev.length / S.seconds).toFixed(0) + ' notes/s cpu ' + ((await h.page.evaluate(() => window.__load)) * 100).toFixed(0) + '%' + seam + (low ? ' silent halves ' + low : ''));
  if (flag('mp3')) spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-b:a', '192k', f.replace('.wav', '.mp3')]);
  if (flag('draw')) spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-lavfi', 'aformat=channel_layouts=mono,showspectrumpic=s=1400x360:legend=0:scale=log:fscale=log:stop=8000', '-frames:v', '1', f.replace('.wav', '.png')]);
}
if (h.errors.length) console.error(h.errors.slice(0, 5)); console.log(bad || h.errors.length ? '[FAIL]' : '[PASS]'); await h.bye(bad || h.errors.length ? 1 : 0);
