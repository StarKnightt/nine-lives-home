// One frame from a step script, for looking closely while you work.
//   node tools/shot.mjs out.png "none:30;start;to:240;none:20" [--scale=4] [--clip=x,y,w,h] [--clean] [--nohero]
// --clip saves just that part of the 320x180 frame (zoom in: most real defects only show at 8x).
import path from 'node:path';
import { harness, installBot, runScript, grab, crop, savePNG, positional, opt, flag, PROJECT } from './lib.mjs';
import { frameStats } from './metrics.mjs';

const [out = 'shot.png', script = 'none:30'] = positional();
const h = await harness();
await h.open(flag('clean') ? '?clean=1' : '');
await installBot(h.page);
const info = await runScript(h.page, script, { onShot: async (n) => savePNG(path.resolve(PROJECT, path.dirname(out), n), await grab(h.page), 4), fail: (m) => h.bye(1, m) });
if (flag('nohero')) await h.page.evaluate(() => window.__pixel.redraw({ noHero: true }));
let img = await grab(h.page);
const clip = opt('clip', '');
if (clip) { const [x, y, w, hh] = clip.split(',').map(Number); img = crop(img, x, y, w, hh); }
const scale = Number(opt('scale', clip ? 8 : 4));
savePNG(path.resolve(PROJECT, out), img, scale);
console.log('[shot]', out, JSON.stringify(frameStats(img)));
console.log('[info]', JSON.stringify(info));
if (h.errors.length) console.error('[console errors]', h.errors);
await h.bye(h.errors.length ? 1 : 0);
