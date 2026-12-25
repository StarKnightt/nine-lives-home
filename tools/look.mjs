// Many looks in one browser, laid out on one sheet.  node tools/look.mjs sheet.png [--level=N|0] [--cols=2] [--scale=3] "steps" "steps" ...
// Parts are separated by a bar; a part that starts with js: pokes the game (g is the game).
import path from 'node:path';
import { harness, installBot, runScript, grab, savePNG, positional, opt, PROJECT } from './lib.mjs';
const [out, ...list] = positional(), h = await harness(), cols = +opt('cols', 2), imgs = [];
for (const s of list) {
  await h.open(); await installBot(h.page); let info;
  for (const part of s.split('|')) { if (part.startsWith('js:')) await h.page.evaluate((c) => new Function('g', c)(window.__pixel.scene), part.slice(3)); else if (part.trim()) info = await runScript(h.page, part, { fail: async (m) => console.log('[fail]', m) }); }
  info = await h.page.evaluate(() => { window.__pixel.redraw(); return window.__pixel.info(); }); imgs.push(await grab(h.page)); console.log(imgs.length, JSON.stringify(info).slice(0, 260));
}
const w = 320, hh = 180, rows = Math.ceil(imgs.length / cols), W = cols * (w + 2), H = rows * (hh + 2), d = new Uint8Array(W * H * 4).fill(255);
imgs.forEach((m, i) => { const ox = (i % cols) * (w + 2), oy = Math.floor(i / cols) * (hh + 2); for (let y = 0; y < hh; y++) d.set(m.data.subarray(y * w * 4, (y + 1) * w * 4), ((oy + y) * W + ox) * 4); });
savePNG(path.resolve(PROJECT, out), { w: W, h: H, data: d }, +opt('scale', 3)); if (h.errors.length) console.error('[console errors]', [...new Set(h.errors)].slice(0, 5)); await h.bye(h.errors.length ? 1 : 0);
