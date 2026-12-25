// A film strip of consecutive frames around the hero, zoomed: pops and wrong frames are obvious in
// a strip and invisible at speed.
//   node tools/strip.mjs out.png "<lead-in script>" "<keys while filming>" [--count=12] [--every=2]
//        [--w=64] [--h=48] [--zoom=4] [--cols=6] [--at=x,y]   (--at films a fixed world point)
// The filming keys are a script of key:frames steps, replayed in a loop, one entry per frame.
import path from 'node:path';
import { harness, installBot, runScript, grab, crop, savePNG, positional, opt, PROJECT } from './lib.mjs';

const [out = 'strip.png', lead = 'none:30;start;none:30', film = 'right:1'] = positional();
const count = +opt('count', 12), every = +opt('every', 2), W = +opt('w', 64), H = +opt('h', 48), zoom = +opt('zoom', 4), cols = +opt('cols', 6), at = opt('at', '');
const seq = [];
for (const p of film.split(';').map((s) => s.trim()).filter(Boolean)) { const [k, v] = p.split(':'); const keys = {}; for (const key of k.split('+')) if (key !== 'none') keys[key] = 1; for (let i = 0; i < Number(v || 1); i++) seq.push(keys); }
const h = await harness();
await h.open(); await installBot(h.page);
await runScript(h.page, lead, { fail: (m) => h.bye(1, m) });
const rows = Math.ceil(count / cols), SW = cols * (W + 1) + 1, SH = rows * (H + 1) + 1;
const sheet = { w: SW, h: SH, data: new Uint8Array(SW * SH * 4) };
for (let i = 0; i < sheet.data.length; i += 4) { sheet.data[i] = 27; sheet.data[i + 1] = 24; sheet.data[i + 2] = 54; sheet.data[i + 3] = 255; }
const trace = [];
for (let k = 0; k < count; k++) {
  let info;
  for (let e = 0; e < every; e++) info = await h.page.evaluate((keys) => window.__bot.step(keys), seq[(k * every + e) % seq.length]);
  const img = await grab(h.page);
  const [wx, wy] = at ? at.split(',').map(Number) : [info.x, info.y - 10];
  const c = crop(img, Math.round(wx - info.rcam - W / 2), Math.round(wy - (info.rcamY || 0) - H / 2), W, H);
  const ox = 1 + (k % cols) * (W + 1), oy = 1 + Math.floor(k / cols) * (H + 1);
  for (let y = 0; y < H; y++) sheet.data.set(c.data.subarray(y * W * 4, (y + 1) * W * 4), ((oy + y) * SW + ox) * 4);
  trace.push(`${k}: x=${info.x} y=${info.y} vx=${info.vx} vy=${info.vy} ${info.anim} ${info.onGround ? 'ground' : 'air'}`);
}
savePNG(path.resolve(PROJECT, out), sheet, zoom);
console.log(trace.join('\n'));
console.log('[strip]', out);
if (h.errors.length) console.error('[console errors]', h.errors);
await h.bye(h.errors.length ? 1 : 0);
