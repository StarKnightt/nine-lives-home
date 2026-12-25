// The full check of a build. Run it after every system and before calling anything done.
//   node tools/check.mjs [--no-build] [--npm] [--round=N] [--soft] [--mood="night, rain"]
//
//  0. Reads the spec's MOOD line (SPEC.md or the top of src/scene.js): day, night or dark (+ rain).
//     night and dark measure every frame with the night profile (metrics.mjs NIGHT); --mood overrides.
//  1. Builds it (pnpm run build; --npm also runs `npm run build` literally, for a brief that names it).
//  2. Audits src/palette.js against the style laws (no black, no grey, ramps shift hue, hero owns a colour).
//  3. Opens dist/index.html in Chrome on the GPU (renderer printed, software refused) and asserts a
//     title or first frame with no console errors.
//  4. Plays scene.meta.route with the bot through the same inputs a player has, checking on every
//     simulated frame that the hero is a real number, not under the ground, inside the level.
//  4b. The first frame (law 13): measures scene.meta.subject on the title view and on the first
//     settled frame of play: it spans >= 35 % of the width; at night it holds the brightest light,
//     >= 50 % of the lit pixels and >= 4 separate lit shapes. The frame goes to
//     .pixel-check/run-N/0-first-frame.png.
//  5. Captures every scene.meta.shots moment and measures it (colours, checker share, black/grey
//     share, hero edge contrast, hero colour leak). Frames go to .pixel-check/run-N/.
//  6. Measures frame rate in real time at 1920x1080 with real key events, and again on a 60 Hz
//     frame clock; listens to the final mix (running, not silent, not clipping).
//  7. Writes report.md next to the frames. Any hard failure exits 1.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { harness, installBot, runScript, grab, savePNG, opt, flag, readMood, PROJECT } from './lib.mjs';
import { frameStats, heroStats, warnings, failures, nightPalette, subjectStats, firstFrame } from './metrics.mjs';

const lines = [], fails = [], warns = [], shotLines = [], motionLines = [];
let meta = null;
const say = (s) => { console.log(s); lines.push(s); };
const soft = flag('soft');

// ---- 0. the mood picks the profile
const mood = readMood();
say(`[mood] ${mood.mood}${mood.wet ? ', wet' : ''}: ${mood.profile} profile${mood.line ? ` (${mood.source}: MOOD ${mood.line})` : ''}`);
for (const x of mood.warn) warns.push(x);
for (const x of mood.fail) fails.push(x);

// ---- 1. build
if (!flag('no-build')) {
  const run = (cmd) => spawnSync(cmd, { cwd: PROJECT, shell: true, encoding: 'utf8', env: { ...process.env, npm_config_update_notifier: 'false', npm_config_fund: 'false', npm_config_audit: 'false' } });
  const before = fs.readdirSync(PROJECT).sort().join('|');
  const b = run('pnpm run build');
  if (b.status !== 0) { console.error(b.stdout + b.stderr); console.error('[FAIL] pnpm run build failed'); process.exit(1); }
  const size = fs.statSync(path.join(PROJECT, 'dist', 'index.html')).size;
  say(`[build] pnpm run build: ok, dist/index.html ${(size / 1024).toFixed(1)} kB`);
  if (flag('npm')) {
    const n = run('npm run build');
    const after = fs.readdirSync(PROJECT).sort().join('|');
    if (n.status !== 0) fails.push('npm run build failed: ' + (n.stderr || '').slice(-300));
    else if (after !== before) fails.push('npm run build changed the project folder (a lock file?)');
    else say('[build] npm run build: ok (no lock file written)');
  }
}

// ---- 2. palette audit
const kitColor = [path.join(PROJECT, 'src', 'kit', 'color.js'), path.resolve(PROJECT, '../../lib/color.js')].find((p) => fs.existsSync(p));
const palFile = path.join(PROJECT, 'src', 'palette.js');
if (kitColor && fs.existsSync(palFile)) {
  const { audit } = await import(pathToFileURL(kitColor).href);
  const P = await import(pathToFileURL(palFile).href);
  const issues = audit(P.PAL, { hero: P.HERO || [], ramps: P.RAMPS || {}, shared: P.SHARED || [], allow: P.ALLOW || [] });
  // the origin build's dusk sky is off limits (same test as palette.mjs)
  const { dist } = await import(pathToFileURL(kitColor).href);
  const FOX_SKY = ['#6351a5', '#8463ad', '#a875ad', '#cb88a5', '#e89f97']; // its violet-into-rose middle
  const near = Object.keys(P.PAL).filter((k) => /^sky/i.test(k) && FOX_SKY.some((f) => dist(P.PAL[k], f) < 7));
  if (near.length >= 2) issues.push(`${near.length} sky colours sit on the Christmas fox build's dusk ramp: pick this subject's own sky`);
  issues.push(...nightPalette(P.PAL, P.HERO || [], mood));
  if (issues.length) { for (const i of issues) say('[palette] ' + i); fails.push(`palette audit: ${issues.length} issue(s)`); }
  else say(`[palette] ${Object.keys(P.PAL).length} colours, ${Object.keys(P.RAMPS || {}).length} ramps, hero owns ${(P.HERO || []).join(', ')}: no issues`);
} else warns.push('no src/palette.js (or kit color.js) to audit');

const runDir = (() => {
  const base = path.join(PROJECT, '.pixel-check');
  fs.mkdirSync(base, { recursive: true });
  const n = opt('round', null) ?? String(fs.readdirSync(base).filter((f) => f.startsWith('run-')).length + 1);
  const d = path.join(base, 'run-' + n); fs.mkdirSync(d, { recursive: true }); return d;
})();

const h = await harness({ width: 1280, height: 720 });
say(`[gpu] ${h.gpu}`);
const { page } = h;
const failNow = async (why) => { fails.push(why); await finish(); };

// ---- 3. first frame
await h.open();
meta = await page.evaluate(() => { const m = window.__pixel.meta; return { name: m.name, shots: m.shots || [], route: m.route || '', key: m.hero?.key || null, pace: m.pace || null, sky: m.sky || [], subject: m.subject || null }; });
const first = await page.evaluate(() => { window.__pixel.setManual(true); return window.__pixel.advance(30, {}); });
say(`[load] "${meta.name}" state=${first.state} after 30 frames`);
if (h.errors.length) await failNow('console errors on load: ' + h.errors.slice(0, 3).join(' | '));

// ---- 4. the route
if (meta.route) {
  await h.open(); await installBot(page);
  const t0 = Date.now();
  const end = await runScript(page, meta.route, { fail: failNow });
  const rep = await page.evaluate(() => ({ frames: window.__bot.frames, bad: window.__bot.bad }));
  if (rep.bad.length) await failNow('invariants broken: ' + rep.bad.slice(0, 5).join(' | '));
  say(`[route] played to the end in ${rep.frames} frames (${(rep.frames / 60).toFixed(1)} s of game time, ${((Date.now() - t0) / 1000).toFixed(1)} s wall), no invariant broken; final state ${end.state}${end.done !== undefined ? ', done=' + end.done : ''}`);
} else warns.push('scene.meta.route is empty: nothing proves the scene can be played through');
if (meta.shots.length && !(meta.sky && meta.sky.length)) fails.push('scene.meta.sky is empty: the open-sky gate cannot run; list the sky colours (an interior lists its far wall)');

// ---- 4b. the first frame (law 13): the subject the brief names is on screen, big and lit, in the
// title view and in the first settled frame of play (the frame a post shows), not 600 px down the street
let firstLine = null;
const subj = meta.subject;
if (!subj || !Array.isArray(subj.x) || subj.x.length !== 2) fails.push("scene.meta.subject is missing: name the brief's subject and its world x-range on the play layer, e.g. subject: { name: 'the ramen shop', x: [96, 300] } (law 13)");
else {
  const titleShot = meta.shots.find((s) => s.title);
  const parts = [];
  for (const [label, steps] of [['title', titleShot ? titleShot.steps : 'none:150'], ['start', 'none:30;start;none:120']]) {
    await h.open(); await installBot(page);
    const i = await runScript(page, steps, { fail: failNow });
    const img = await grab(page), cam = Math.round(i.rcam ?? 0);
    const ss = subjectStats(img, [subj.x[0] - cam, subj.x[1] - cam, ...(subj.y || [])]);
    // the title view's lettering is the brightest thing on purpose: only its width is judged there
    const r = firstFrame(label === 'title' ? { ...ss, lights: 99, lit: 1, peak: 1 } : ss, { night: mood.profile === 'night' });
    for (const x of r.fails) fails.push(`first frame (${label}): ${x}`);
    for (const x of r.warns) warns.push(`first frame (${label}): ${x}`);
    if (label === 'start') savePNG(path.join(runDir, '0-first-frame.png'), img, 4);
    parts.push(label === 'title' ? `title ${(ss.cover * 100).toFixed(0)} % wide` : `start ${(ss.cover * 100).toFixed(0)} % wide, ${(ss.lit * 100).toFixed(0)} % of the lit pixels, peak L ${ss.peak} (frame's brightest 1 % ${ss.p99}), ${ss.lights} lit shapes`);
  }
  firstLine = `[first] ${subj.name || 'the subject'} (x ${subj.x.join('-')}): ${parts.join('; ')}`;
  say(firstLine);
}

// ---- 5. shots, measured
for (const s of meta.shots) {
  await h.open(s.clean ? '?clean=1' : ''); await installBot(page);
  await runScript(page, s.steps, { fail: failNow });
  const img = await grab(page);
  await page.evaluate(() => window.__pixel.redraw({ noHero: true }));
  const bare = await grab(page);
  await page.evaluate(() => window.__pixel.redraw({}));
  savePNG(path.join(runDir, s.name + '.png'), img, 4);
  const fs1 = frameStats(img, meta.sky), hs = heroStats(img, bare, meta.key);
  const focus = s.focus ? await page.evaluate(() => window.__pixel.info().focus || null) : null;
  if (s.focus && !focus) fails.push(`${s.name}: the shot asks for focus but info().focus is empty`);
  const w = warnings(fs1, hs, { mood });
  shotLines.push(`| ${s.name} | ${fs1.colours} | ${fs1.top32} | ${(fs1.checker * 100).toFixed(1)} % | ${(fs1.blackGrey * 100).toFixed(2)} % | ${fs1.sky === null ? '-' : (fs1.sky * 100).toFixed(1) + ' %'} | ${(fs1.lowChroma * 100).toFixed(1)} % | ${fs1.meanL} / ${fs1.p10L} | ${fs1.skyL ?? '-'} / ${(fs1.lit * 100).toFixed(1)} % / ${fs1.p99L} / ${(fs1.wetLit * 100).toFixed(1)} % | ${fs1.avgTop} / ${fs1.avgBottom} | ${hs.pixels} | ${hs.edge} | ${(hs.leak * 100).toFixed(1)} % |`);
  for (const x of w) warns.push(`${s.name}: ${x}`);
  for (const x of failures(fs1, hs, { title: !!s.title, focus, sky: s.sky, mood })) fails.push(`${s.name}: ${x}`);
  // law 10: something moves at every moment. Let the camera settle for 2 s with no input (so camera
  // easing cannot pass for life), then count the pixels that change in the next second outside the
  // hero's box: rain, flames, water and creatures count, a frozen world does not. A title's pulsing
  // prompt counts too, so a title shot only warns.
  await runScript(page, 'none:120', { fail: failNow });
  const settled = await grab(page);
  await runScript(page, 'none:60', { fail: failNow });
  const later = await grab(page), [bx, by, bw, bh] = hs.box || [-99, -99, 0, 0];
  let moved = 0;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    if (x >= bx - 6 && x < bx + bw + 6 && y >= by - 6 && y < by + bh + 6) continue;
    const i = (y * img.w + x) * 4;
    if (settled.data[i] !== later.data[i] || settled.data[i + 1] !== later.data[i + 1] || settled.data[i + 2] !== later.data[i + 2]) moved++;
  }
  const mv = moved / (img.w * img.h);
  motionLines.push(`${s.name} ${(mv * 100).toFixed(1)} %`);
  if (mv < 0.001) (s.title ? warns : fails).push(`${s.name}: only ${(mv * 100).toFixed(2)} % of the frame changes in a second once the camera settles (law 10: something moves at every moment)`);
  else if (mv < 0.005) warns.push(`${s.name}: only ${(mv * 100).toFixed(2)} % of the frame changes in a second (< 0.5 %)`);
}
if (meta.shots.length) say(`[shots] ${meta.shots.length} frames in ${path.relative(PROJECT, runDir)}; changed in the next second: ${motionLines.join(', ')}`);

// ---- 6. frame rate and sound, in real time
await page.setViewportSize({ width: 1920, height: 1080 });
await h.open();
await page.waitForTimeout(400);
await page.locator('#game').focus();
await page.keyboard.press('Space');
await page.waitForTimeout(500);
const heard = { peak: 0, rms: 0, running: false };
const listen = async (p) => { const m = await p.evaluate(() => window.__pixel.audio()); if (m) { heard.running = true; heard.peak = Math.max(heard.peak, m.peak); heard.rms = Math.max(heard.rms, m.rms); } };
await page.keyboard.down('ArrowRight');
for (let k = 0; k < 8; k++) { await page.waitForTimeout(300); await listen(page); await page.keyboard.down('Space'); await page.waitForTimeout(160); await page.keyboard.up('Space'); await listen(page); }
await page.keyboard.up('ArrowRight');
const real = await page.evaluate(() => ({ s: window.__pixel.stats(), i: window.__pixel.info() }));
const hz = await page.evaluate(() => new Promise((res) => { const ts = []; const f = (t) => { ts.push(t); if (ts.length < 61) requestAnimationFrame(f); else res(Math.round(60000 / (ts[60] - ts[0]))); }; requestAnimationFrame(f); }));
const p60 = await h.browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
h.watch(p60);
await p60.addInitScript(() => {
  // a 60 Hz frame clock: what a 60 Hz screen gives the build, whatever this screen runs at
  const t0 = performance.now(), q = []; let n = 0;
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  const tick = () => { n++; const now = performance.now(); for (const cb of q.splice(0)) cb(now); setTimeout(tick, Math.max(0, t0 + (n + 1) * (1000 / 60) - performance.now())); };
  setTimeout(tick, 1000 / 60);
});
await h.open('', p60);
await p60.waitForTimeout(400);
await p60.locator('#game').focus();
await p60.keyboard.press('Space');
await p60.waitForTimeout(500);
await p60.keyboard.down('ArrowRight');
for (let k = 0; k < 8; k++) { await p60.waitForTimeout(300); await listen(p60); await p60.keyboard.down('Space'); await p60.waitForTimeout(160); await p60.keyboard.up('Space'); }
await p60.keyboard.up('ArrowRight');
const clock60 = await p60.evaluate(() => ({ s: window.__pixel.stats(), i: window.__pixel.info() }));
await p60.close();
const f = (s) => `${s.fps} fps (p95 ${s.p95} ms, worst ${s.worst} ms, ${s.late} of ${s.n} frames late), cpu ${s.cpuAvg} ms avg / ${s.cpuMax} ms max per frame`;
say(`[fps] this screen refreshes at about ${hz} Hz (the ceiling for the real-time number)`);
say(`[fps] real time, 1920x1080, real keys: ${f(real.s)}; hero moved to x=${real.i.x}`);
say(`[fps] 60 Hz frame clock: ${f(clock60.s)}, ${clock60.s.cpuLate} frames over the 16.7 ms budget`);
if (!(real.i.x > 100 || real.i.state !== 'title')) fails.push('real keyboard input did not start or move the hero');
// a 50 Hz or 144 Hz screen is not a failure: the real-time rate must keep up with the screen, and the
// 60 Hz clock below is the gate for "60 fps"
if (real.s.fps < Math.min(59, hz * 0.97)) fails.push(`real-time frame rate ${real.s.fps} does not keep up with this ${hz} Hz screen`);
if (clock60.s.fps < 58.5) fails.push(`60 Hz clock frame rate ${clock60.s.fps} < 58.5`);
if (clock60.s.cpuLate > 0) fails.push(`${clock60.s.cpuLate} frames took longer than 16.7 ms to compute`);
say(`[audio] context ${heard.running ? 'running' : 'NOT running'}, loudest peak ${heard.peak.toFixed(3)}, loudest rms ${heard.rms.toFixed(3)}`);
if (!heard.running) fails.push('the audio context never started');
else if (heard.rms < 0.003) fails.push('the build is silent');
if (heard.peak > 0.98) fails.push(`audio clips (peak ${heard.peak.toFixed(3)})`);
if (h.errors.length) fails.push('console errors: ' + h.errors.slice(0, 3).join(' | '));
await finish();

async function finish() {
  const report = [
    `# pixel-taste check: ${meta?.name || PROJECT}`, '', `${new Date().toISOString()}`, '',
    '## Log', '', ...lines.map((l) => '    ' + l), '',
    '## Frames', '', '| shot | colours | top32 | checker | black/grey | open sky | low chroma | mean L / p10 | sky L / lit / p99 / wet | avg top / bottom | hero px | hero edge | hero leak |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|', ...shotLines, '',
    '## Warnings (look, then decide)', '', ...(warns.length ? warns.map((w) => '- ' + w) : ['- none']), '',
    '## Must fix', '', ...(fails.length ? fails.map((w) => '- ' + w) : ['- none']), '',
  ].join('\n');
  fs.writeFileSync(path.join(runDir, 'report.md'), report);
  for (const w of warns) console.log('[warn] ' + w);
  for (const x of fails) console.error('[FAIL] ' + x);
  console.log(`[report] ${path.relative(PROJECT, path.join(runDir, 'report.md'))}`);
  if (!fails.length || soft) console.log(fails.length ? '[PASS with --soft]' : `[PASS] ${meta?.name}: built, palette clean, played through, ${meta?.shots?.length || 0} frames measured (${mood.profile} profile), 60 fps, sound on`);
  await h.bye(fails.length && !soft ? 1 : 0);
}
