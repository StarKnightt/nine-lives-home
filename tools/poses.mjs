// The cat's pose sheet: every drawing, straight from the sprite code the game runs, scaled 8x.
//   node tools/poses.mjs [out.png] [--scale=8] [--cols=8] [--only=run,jump]
// Runs the module in node through Vite (same aliases as the build); the CPU is right here: 40 tiny buffers.
import path from 'node:path';
import { createServer } from 'vite';
import { savePNG, positional, opt, PROJECT } from './lib.mjs';
class Img { constructor(d, w, h) { this.data = d; this.width = w; this.height = h; } }
globalThis.ImageData = Img;
const ctx = { putImageData() {}, imageSmoothingEnabled: false, createImageData: (w, h) => new Img(new Uint8ClampedArray(w * h * 4), w, h) };
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const [out = 'check/poses-8x.png'] = positional();
const s = await createServer({ root: PROJECT, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
let code = 0;
try {
  const m = await s.ssrLoadModule('/src/cat/sheet.js');
  const r = m.catSheet(+opt('cols', 8), 46, 44, undefined, opt('only', '').split(',').filter(Boolean));
  savePNG(path.resolve(PROJECT, out), { w: r.w, h: r.h, data: Uint8Array.from(r.d) }, +opt('scale', 8));
  console.log('[poses]', out, r.w * +opt('scale', 8) + 'x' + r.h * +opt('scale', 8), r.names.join(' '));
} catch (e) { console.error(e); code = 1; }
await s.close(); process.exit(code);
