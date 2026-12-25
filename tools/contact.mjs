// A contact sheet of a folder of PNG frames, for reviewing stills side by side (and for a critic).
//   node tools/contact.mjs <dir with pngs> <out.png> [--cols=2] [--tile=640]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { harness, positional, opt } from './lib.mjs';

const [dir, out] = positional();
if (!dir || !out) { console.error('usage: node contact.mjs <dir> <out.png>'); process.exit(2); }
const cols = +opt('cols', 2), tile = +opt('tile', 640);
const files = fs.readdirSync(dir).filter((f) => /\.png$/i.test(f)).sort();
const h = await harness({ width: cols * (tile + 8) + 8, height: 600, needBuild: false });
const html = `<!doctype html><body style="margin:0;background:#1c1930;font:13px/1.3 monospace;color:#e8e4f4">
<div style="display:grid;grid-template-columns:repeat(${cols},${tile}px);gap:8px;padding:8px">
${files.map((f) => `<figure style="margin:0"><img src="${pathToFileURL(path.resolve(dir, f)).href}" style="width:${tile}px;display:block;image-rendering:pixelated"><figcaption>${f.replace(/[<>&]/g, '')}</figcaption></figure>`).join('')}
</div></body>`;
const tmp = path.resolve(path.dirname(out), '_contact.html');
fs.mkdirSync(path.dirname(tmp), { recursive: true });
fs.writeFileSync(tmp, html);
await h.page.goto(pathToFileURL(tmp).href);
await h.page.waitForLoadState('networkidle');
await h.page.screenshot({ path: out, fullPage: true });
fs.unlinkSync(tmp);
console.log(`[contact] ${files.length} frames -> ${out}`);
await h.bye(0);
