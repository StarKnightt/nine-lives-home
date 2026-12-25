// Stills: the scene's fixed moments (scene.meta.shots), saved as exact whole-number upscales.
//   node tools/stills.mjs [--out=stills] [--scale=6] [--only=name] [--colours] [--mood="night, rain"]
// Exits 1 when any still breaks a hard limit (the files are still written). The spec's MOOD picks the
// day or night profile, as in check.mjs.
// Each shot is played from a fresh load with the bot, so a still is the same on every run.
// 1920x1080 at scale 6. The raw 320x180 frame is measured and the numbers printed with each one.
import path from 'node:path';
import { harness, installBot, runScript, grab, savePNG, opt, readMood, PROJECT } from './lib.mjs';
import { frameStats, heroStats, warnings, failures } from './metrics.mjs';

const out = path.resolve(PROJECT, opt('out', 'stills')), scale = Number(opt('scale', 6)), only = opt('only', ''), listColours = process.argv.includes('--colours');
let failed = 0;
const mood = readMood();
console.log(`[mood] ${mood.mood}${mood.wet ? ', wet' : ''}: ${mood.profile} profile${mood.line ? ` (${mood.source}: MOOD ${mood.line})` : ''}`);
for (const x of mood.warn) console.log('   [warn]', x);
for (const x of mood.fail) { failed++; console.log('   [FAIL]', x); }
const h = await harness({ width: 1280, height: 720 });
await h.open();
const shots = await h.page.evaluate(() => window.__pixel.meta.shots || []);
const key = await h.page.evaluate(() => window.__pixel.meta.hero?.key || null);
const skyCols = await h.page.evaluate(() => window.__pixel.meta.sky || []);
if (!shots.length) await h.bye(1, 'scene.meta.shots is empty: add the fixed moments to capture');
for (const s of shots) {
  if (only && s.name !== only) continue;
  await h.open(s.clean ? '?clean=1' : '');
  await installBot(h.page);
  await runScript(h.page, s.steps, { fail: (m) => h.bye(1, `shot ${s.name}: ${m}`) });
  const img = await grab(h.page);
  const focus = s.focus ? await h.page.evaluate(() => window.__pixel.info().focus || null) : null;
  await h.page.evaluate(() => window.__pixel.redraw({ noHero: true }));
  const bare = await grab(h.page);
  await h.page.evaluate(() => window.__pixel.redraw({}));
  const file = path.join(out, s.name + '.png');
  savePNG(file, img, scale);
  const fs = frameStats(img, skyCols), hs = heroStats(img, bare, key);
  console.log(`[still] ${path.relative(PROJECT, file)}  ${img.w * scale}x${img.h * scale}  colours ${fs.colours}  sky ${fs.sky}  lowChroma ${fs.lowChroma}  checker ${fs.checker}  black/grey ${fs.blackGrey}  L ${fs.meanL}/${fs.p10L}  dark ${fs.dark}  sky L ${fs.skyL}  lit ${fs.lit}  p99 ${fs.p99L}  wet ${fs.wetLit}  avg top ${fs.avgTop} bottom ${fs.avgBottom}  hero ${hs.pixels}px edge ${hs.edge} leak ${hs.leak}`);
  for (const w of warnings(fs, hs, { mood })) console.log('   [warn]', w);
  if (listColours) console.log('   [colours]', fs.common.join('  '));
  if (s.focus && !focus) { failed++; console.log('   [FAIL] the shot asks for focus but info().focus is empty'); }
  for (const f of failures(fs, hs, { title: !!s.title, focus, sky: s.sky, mood })) { failed++; console.log('   [FAIL]', f); }
}
if (h.errors.length) await h.bye(1, 'console errors: ' + h.errors.slice(0, 3).join(' | '));
await h.bye(failed ? 1 : 0, failed ? `${failed} hard limit(s) broken` : undefined);
