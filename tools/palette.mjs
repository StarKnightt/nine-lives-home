// Audit the palette against the style laws and draw its ramps as a swatch sheet.
//   node tools/palette.mjs [--out=.pixel-check/palette.png] [--mood=night]
// Reads src/palette.js (PAL, HERO, RAMPS, SHARED, ALLOW). No browser needed. With MOOD night or dark in
// the spec it also checks the night rules: a hero key that pops against the dark, a night sky.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { savePNG, opt, readMood, PROJECT } from './lib.mjs';
import { nightPalette } from './metrics.mjs';

const kit = [path.join(PROJECT, 'src', 'kit', 'color.js'), path.resolve(PROJECT, '../../lib/color.js')].find((p) => fs.existsSync(p));
const palFile = path.join(PROJECT, 'src', 'palette.js');
if (!kit || !fs.existsSync(palFile)) { console.error('[FAIL] need src/palette.js and the kit (src/kit/color.js)'); process.exit(1); }
const { audit, oklch, rgb } = await import(pathToFileURL(kit).href);
const P = await import(pathToFileURL(palFile).href);
const ramps = P.RAMPS || {};
for (const [name, list] of Object.entries(ramps)) console.log(`[ramp] ${name.padEnd(10)} ${list.map((c) => { const [L, C, H] = oklch(c); return `${c} (L${L.toFixed(2)} C${C.toFixed(2)} H${H.toFixed(0)})`; }).join('  ')}`);
for (const k of P.HERO || []) console.log(`[hero] ${k} ${P.PAL[k]}`);
const issues = audit(P.PAL, { hero: P.HERO || [], ramps, shared: P.SHARED || [], allow: P.ALLOW || [] });
// the origin build's look is off limits: a sky that lands on its violet-dusk ramp is the Christmas fox
// build again, whatever the subject. (Only sky colours are tested, by name: keys starting "sky". Gold
// windows over blue snow are judged by eye.)
const { dist } = await import(pathToFileURL(kit).href);
// the fox's signature is the middle of its dusk ramp: violet into rose. A dark top or a pale horizon alone is not it
  const FOX_SKY = ['#6351a5', '#8463ad', '#a875ad', '#cb88a5', '#e89f97'];
const skyKeys = Object.keys(P.PAL).filter((k) => /^sky/i.test(k));
const near = skyKeys.filter((k) => FOX_SKY.some((f) => dist(P.PAL[k], f) < 7));
if (near.length >= 2) issues.push(`${near.length} sky colours (${near.join(', ')}) sit within 7 units of the Christmas fox build's dusk ramp: pick this subject's own sky`);
const mood = readMood();
console.log(`[mood] ${mood.mood}${mood.wet ? ', wet' : ''}: ${mood.profile} profile${mood.line ? ` (${mood.source}: MOOD ${mood.line})` : ''}`);
for (const w of mood.warn) console.log('[warn]', w);
issues.push(...mood.fail, ...nightPalette(P.PAL, P.HERO || [], mood));
for (const i of issues) console.log('[issue]', i);
// swatch sheet: one row per ramp, then every colour, 12 to a row
const rowsR = Object.values(ramps), all = Object.values(P.PAL).filter((v) => typeof v === 'string' && v.startsWith('#'));
const S = 16, cols = Math.max(12, ...rowsR.map((r) => r.length)), rows = rowsR.length + 1 + Math.ceil(all.length / cols);
const img = { w: cols * S, h: rows * S, data: new Uint8Array(cols * S * rows * S * 4) };
const put = (col, row, hex) => { const [r, g, b] = rgb(hex); for (let y = 0; y < S - 1; y++) for (let x = 0; x < S - 1; x++) { const i = ((row * S + y) * img.w + col * S + x) * 4; img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255; } };
rowsR.forEach((r, j) => r.forEach((c, i) => put(i, j, c)));
all.forEach((c, i) => put(i % cols, rowsR.length + 1 + Math.floor(i / cols), c));
const out = path.resolve(PROJECT, opt('out', '.pixel-check/palette.png'));
savePNG(out, img, 3);
console.log(`[palette] ${all.length} colours, ${rowsR.length} ramps -> ${path.relative(PROJECT, out)}`);
console.log(issues.length ? `[FAIL] ${issues.length} issue(s)` : '[PASS] no black, no grey, every ramp shifts hue, the hero owns its colour');
process.exit(issues.length ? 1 : 0);
