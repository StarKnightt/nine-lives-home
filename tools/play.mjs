// The bot that plays. It runs the BUILT game in Chrome on the GPU, sixty frames to the second, watching
// the game and pressing keys; it fails if the game does.
//   node tools/play.mjs l2 [--shots=dir] [--scale=6] [--film=out.mp4 --from=shot|s --seconds=20] [--quiet]
// --film pipes every frame to ffmpeg (NVENC on the RTX 4060) and mixes in the sound of that very run,
// rendered offline by the game's own synth.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { harness, grab, savePNG, positional, opt, flag, PROJECT } from './lib.mjs';

const [bot = 'l2'] = positional();
const dir = opt('shots', ''), scale = +opt('scale', 6), film = opt('film', ''), seconds = +opt('seconds', 20), from = opt('from', '0'), only = opt('only', '').split(',').filter(Boolean);
const read = (b) => fs.readFileSync(path.join(PROJECT, 'tools', 'bots', b + '.js'), 'utf8').replace(/;\s*$/, '');
const h = await harness({ width: 1920, height: 1080 });
let ff = null; process.on('exit', () => { try { ff?.kill(); } catch { /* gone */ } });
await h.open(opt('query', /^l\d$/.test(bot) ? '?level=' + bot[1] : bot === 'full' ? '?level=0' : '')); const page = h.page; page.on('console', (m) => { if (m.type() === 'log' && !flag('quiet')) console.log('   ' + m.text()); });
await page.evaluate(([src, all]) => {
  const G = window.__pixel; G.setManual(true); const g = G.scene;
  const P = {
    g, get c() { return g.cat; }, n: 0, log: [],
    *wait(n) { for (let i = 0; i < n; i++) yield {}; },
    *tap(k, n = 2) { yield { [k]: 1 }; for (let i = 0; i < n; i++) yield {}; },
    *hold(keys, until, max = 600) { let n = 0; while (!until()) { if (n++ > max) { P.log.push('gave up after ' + max + ' frames holding ' + JSON.stringify(keys) + ' at x=' + g.cat.x.toFixed(0) + ' y=' + g.cat.y.toFixed(0) + ' ' + g.cat.state + ' ' + until); return false; } yield keys; } return true; },
    *run(x, tol = 3) { let n = 0; while (Math.abs(g.cat.x - x) > tol && n++ < 400) { const d = x - g.cat.x, stop = (g.cat.vx * g.cat.vx) / 2600; yield Math.abs(d) < stop + 0.5 && Math.sign(d) === Math.sign(g.cat.vx) ? {} : Math.abs(d) < 12 ? { [d > 0 ? 'right' : 'left']: 1, ax: 0.45 } : { [d > 0 ? 'right' : 'left']: 1 }; } if (n >= 400) P.log.push('could not walk to ' + x + ' (at ' + g.cat.x.toFixed(0) + ',' + g.cat.y.toFixed(0) + ' ' + g.cat.state + ')'); },
    *near(x, d) { const f = x > g.cat.x ? 1 : -1; yield* P.run(x - f * d, 2); yield* P.face(f); },
    *face(f) { if (g.cat.face !== f) yield { [f > 0 ? 'right' : 'left']: 1, ax: 0.2 }; },
    *leap(d, until, max = 80) { const k = { [d > 0 ? 'right' : 'left']: 1 }; yield { ...k, jump: 1 }; return yield* P.hold({ ...k, jump: 1 }, until, max); },
    *air(x) { let n = 0; while (!g.cat.onGround && n++ < 160) { const d = x - (g.cat.x + g.cat.vx * 0.06); yield { ...(d > 2 ? { right: 1 } : d < -2 ? { left: 1 } : {}), ...(g.cat.vy < 0 ? { jump: 1 } : {}) }; } },
    *hop(x) { const d = x - g.cat.x; yield { [d > 0 ? 'right' : 'left']: 1, jump: 1 }; yield* P.air(x); },
    shot: (name) => ({ __shot: name }),
  };
  P.play = Object.fromEntries(Object.entries(all).map(([k, s]) => [k, (0, eval)(s)])); const it = (0, eval)(src)(P);
  window.__play = { P, next() { const r = it.next(); if (r.done) return { done: true, i: G.info() }; if (r.value.__shot) return { shot: r.value.__shot, i: G.info() }; const i = G.advance(1, r.value); P.n++; return { i }; },
    run(max) { for (let k = 0; k < max; k++) { const r = window.__play.next(); if (r.shot || r.done) return r; } return { i: G.info() }; } };
}, [read(bot), bot === 'full' ? Object.fromEntries([1, 2, 3, 4, 5].map((n) => ['l' + n, read('l' + n)])) : {}]);

const t0 = Date.now(), times = []; let frame = 0, recording = false, left = Math.round(seconds * 60), end = null, last = '';
const W = 320, H = 180, tmp = film ? film.replace(/\.\w+$/, '.video.mp4') : '';
const start = async () => {
  recording = true; await page.evaluate((s) => window.__pixel.scene.sound.startRec(s), seconds + 0.5);
  ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', W + 'x' + H, '-r', '60', '-i', '-', '-vf', 'scale=1920:1080:flags=neighbor,format=yuv420p', '-c:v', 'h264_nvenc', '-preset', 'p7', '-cq', '14', '-b:v', '0', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
};
for (;;) {
  if (film && !recording && +from >= 0 && frame >= +from * 60) await start();
  const r = await page.evaluate((n) => window.__play.run(n), recording ? 1 : film && +from >= 0 ? 1 : 60);
  frame = await page.evaluate(() => window.__play.P.n); end = r.i;
  if (r.shot) { times.push(r.shot + ' ' + (frame / 60).toFixed(1) + 's'); if (film && r.shot === from) await start(); if (dir && (!only.length || only.includes(r.shot))) savePNG(path.join(PROJECT, dir, r.shot + '.png'), await grab(page), scale); continue; }
  if (r.done) break;
  if (frame > 60 * 60 * (bot === 'cold' ? 160 : 20)) { await h.bye(1, 'twenty minutes of play and no end'); }
  if (recording) { const f = await grab(page); if (!ff.stdin.write(Buffer.from(f.data))) await new Promise((ok) => ff.stdin.once('drain', ok)); if (--left <= 0) break; }
  const s = end.state + end.bells + end.boxes; if (s !== last && !flag('quiet')) { console.log('  ' + (frame / 60).toFixed(1) + 's', 'x' + Math.round(end.x), end.state, 'bells ' + end.bells, 'boxes ' + end.boxes); last = s; }
}
if (film && recording) {
  ff.stdin.end(); await new Promise((ok) => ff.once('close', ok));
  const b64 = await page.evaluate(() => window.__pixel.scene.sound.stopRec()); const wav = tmp.replace('.video.mp4', '.wav'); fs.writeFileSync(wav, Buffer.from(b64, 'base64'));
  const m = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', film], { encoding: 'utf8' }); if (m.status) await h.bye(1, m.stderr); fs.rmSync(tmp); console.log('[film]', film);
}
const log = await page.evaluate(() => window.__play.P.log);
console.log('[play]', bot, (frame / 60).toFixed(1) + ' s of play in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s', JSON.stringify(end)); console.log('[moments]', times.join(' | ')); if (log.length) console.log('[trouble]\n  ' + log.join('\n  '));
if (h.errors.length) console.error('[console errors]', [...new Set(h.errors)].slice(0, 6));
const ok = !h.errors.length && (film || ((end.done || ['clumsy', 'newbie', 'king', 'crab', 'monkey', 'runner', 'machine', 'vacuum', 'looks', 'skips', 'states', 'stuck', 'full', 'cold'].includes(bot)) && !log.length)); console.log(ok ? '[PASS]' : '[FAIL]'); await h.bye(ok ? 0 : 1);
