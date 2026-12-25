// Shared harness for every pixel-taste script.
//
// - Finds the project (cwd, or --project=<dir>) and loads Playwright from it.
// - Opens the BUILT dist/index.html (what ships) in Chrome on the discrete GPU, prints the renderer
//   and refuses a software rasteriser unless --allow-software is given.
// - Installs teardown before anything can throw: no browser is ever left running.
// - Drives the build only through window.__pixel (kit/loop.js), with a bot that checks invariants
//   on every simulated frame, and a step-script language shared by every tool.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
export const flag = (name) => argv.includes('--' + name);
export const opt = (name, def) => { const f = argv.find((a) => a.startsWith('--' + name + '=')); return f ? f.slice(name.length + 3) : def; };
export const positional = () => argv.filter((a) => !a.startsWith('--'));
export const PROJECT = path.resolve(opt('project', process.cwd()));
export const DIST = path.resolve(PROJECT, opt('dist', 'dist'), 'index.html'); // --dist=folder: another build

/**
 * The spec's MOOD line picks the profile the frames are measured with. MOOD is the spec block's first
 * line (SPEC.md, or the top comment of src/scene.js):
 *   MOOD      night, rain
 * day (the default: morning to dusk, golden hour, overcast), night (night, midnight, after dark) or
 * dark (a cave, a mine, the deep sea); add rain, wet or storm when the ground is wet. night and dark
 * use the night profile, day keeps the day profile. --mood="night, rain" on the command line overrides.
 * Returns { profile, mood, wet, source, line, warn: [], fail: [] }: warn and fail are about the spec.
 */
export function readMood() {
  const files = [path.join(PROJECT, 'SPEC.md'), path.join(PROJECT, 'src', 'scene.js')].filter((f) => fs.existsSync(f));
  const field = (text, name) => { const m = text.match(new RegExp('^[\\s/*#>-]*' + name + '\\b[ \\t:]*(.+)$', 'm')); return m ? m[1].trim() : null; };
  let text = '', source = null;
  for (const f of files) { const t = fs.readFileSync(f, 'utf8'); if (field(t, 'MOOD') || field(t, 'TIME')) { text = t; source = path.basename(f); break; } }
  const cli = opt('mood', null);
  const line = cli ?? field(text, 'MOOD');
  const time = field(text, 'TIME') || '';
  const out = { profile: 'day', mood: 'day', wet: false, source: cli ? '--mood' : line ? source : null, line, warn: [], fail: [] };
  const nightWords = /\b(night|midnight|night-?time|after dark|moonlit|moonlight|starlit|(9|10|11) ?pm|12 ?am|[1-4] ?am)\b/i;
  if (!line) {
    out.warn.push('the spec has no MOOD line (SKILL.md section 3): the day profile is applied');
    if (nightWords.test(time)) out.warn.push(`the spec's TIME line says "${time.slice(0, 60)}": a night brief needs MOOD night, or the frames are judged as day`);
    return out;
  }
  const l = line.toLowerCase();
  if (/\|/.test(l)) { out.fail.push(`MOOD "${line}" still lists the choices: pick one of day, night or dark (plus rain)`); return out; }
  if (/\b(night|midnight)\b/.test(l)) out.mood = 'night';
  else if (/\b(dark|cave|cavern|mine|deep sea|deep-sea|underground|abyss)\b/.test(l)) out.mood = 'dark';
  else if (/\b(day|morning|noon|afternoon|golden|dawn|sunrise|sunset|dusk|twilight|overcast)\b/.test(l)) out.mood = 'day';
  else out.fail.push(`MOOD "${line}" names no mood: write day, night or dark (plus rain for wet ground)`);
  out.wet = /\b(rain|rainy|wet|storm|drizzle|puddles?)\b/.test(l);
  out.profile = out.mood === 'day' ? 'day' : 'night';
  if (out.mood === 'day' && nightWords.test(time)) out.fail.push(`the spec's TIME line says "${time.slice(0, 60)}" but MOOD says ${line}: a night brief gets MOOD night (judged as day, a rainy night was lit into a green dusk)`);
  return out;
}

export const FAKE_LOCK = `(() => {
  if (window.__lock) return; const L = window.__lock = { el: null, asked: 0, taken: 0, refused: 0, given: 0, no: 0, mode: 'ok' };
  const say = (n) => document.dispatchEvent(new Event(n));
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get() { return L.el; } });
  Element.prototype.requestPointerLock = function () { L.asked++; const el = this; return new Promise((ok, bad) => setTimeout(() => { const act = navigator.userActivation ? navigator.userActivation.isActive : true;
    if (L.mode === 'never' || document.hidden || performance.now() < L.no || (!act && !L.free)) { L.refused++; say('pointerlockerror'); bad(new DOMException('refused by the stand-in', 'NotAllowedError')); return; } L.el = el; L.taken++; L.free = false; say('pointerlockchange'); ok(); }, 8)); };
  Document.prototype.exitPointerLock = function () { if (!L.el) return; L.free = true; setTimeout(() => { if (!L.el) return; L.el = null; L.given++; say('pointerlockchange'); }, 4); };
  /** What the browser does when a person presses Esc: the page is told, not asked, and does not see the key. */
  L.esc = () => { if (!L.el) return false; L.el = null; L.free = false; L.no = performance.now() + 1250; say('pointerlockchange'); return true; };
})()`;

export async function loadPlaywright() {
  try { return createRequire(path.join(PROJECT, 'package.json'))('playwright'); }
  catch { try { return await import('playwright'); } catch { throw new Error('Playwright not found. In the project: pnpm add -D playwright (Chrome is used if installed; else pnpm exec playwright install chromium)'); } }
}

export async function harness({ width = 1280, height = 720, needBuild = true } = {}) {
  if (needBuild && !fs.existsSync(DIST)) { console.error(`[FAIL] no build at ${DIST}. Run: pnpm build`); process.exit(1); }
  const { chromium } = await loadPlaywright();
  let browser = null;
  const bye = async (code = 0, why) => {
    if (why) console.error('[teardown]', why instanceof Error ? why.stack || why.message : why);
    try { await browser?.close(); } catch { /* already gone */ }
    process.exit(code);
  };
  process.on('SIGINT', () => bye(130, 'interrupted'));
  process.on('SIGTERM', () => bye(143, 'terminated'));
  process.on('uncaughtException', (e) => bye(1, e));
  process.on('unhandledRejection', (e) => bye(1, e));
  const args = ['--use-angle=d3d11', '--use-gl=angle', '--enable-gpu', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--autoplay-policy=no-user-gesture-required'];
  if (process.platform !== 'win32') args[0] = '--use-angle=default';
  const launch = (extra) => chromium.launch({ headless: !flag('headed'), ...extra, args });
  try { browser = await launch({ channel: 'chrome' }); } catch { browser = await launch({}); }
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors = [];
  const watch = (p) => { p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', (e) => errors.push(String(e))); };
  watch(page);
  // Tests never take the mouse: Chrome holds the REAL cursor of this machine for a page that asks, even headless. Every page gets a
  // stand-in that answers like Chrome does (a fresh key or click needed, a second and a quarter of "no" after Esc). window.__lock tells the story.
  await page.addInitScript(FAKE_LOCK);
  await page.goto('about:blank');
  const gpu = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown';
  });
  console.log('[gpu]', gpu);
  if (!flag('allow-software') && /swiftshader|llvmpipe|software|basic render|unknown/i.test(gpu)) await bye(1, `software rasteriser: ${gpu} (pass --allow-software on a machine with no GPU)`);
  const url = pathToFileURL(DIST).href;
  /** Load the build (query like '?clean=1') and wait for the test API. */
  const lv = opt('level', '2'); // one level alone
  const open = async (query = '', p = page) => {
    if (lv !== '0' && !/level=/.test(query)) query += (query ? '&' : '?') + 'level=' + lv;
    await p.goto(url + query);
    await p.waitForFunction(() => !!window.__pixel, null, { timeout: 20000 });
  };
  return { page, browser, errors, bye, gpu, open, url, watch };
}

// ---------------------------------------------------------------- the bot (runs inside the page)
export const installBot = (page) => page.evaluate(() => {
  const G = window.__pixel, L = G.meta.level || {};
  G.setManual(true);
  const bot = {
    frames: 0, bad: [], log: [],
    step(keys = {}) {
      const i = G.advance(1, keys);
      this.frames++;
      if (!Number.isFinite(i.x) || !Number.isFinite(i.y)) this.bad.push(`NaN at frame ${this.frames}`);
      if (i.ground !== undefined && i.y > i.ground + 0.6) this.bad.push(`under the ground at x=${i.x} y=${i.y} ground=${i.ground}`);
      if (L.minX !== undefined && (i.x < L.minX - 0.5 || i.x > L.maxX + 0.5)) this.bad.push(`outside the level at x=${i.x}`);
      return i;
    },
    hold(keys, n) { let i = G.info(); for (let k = 0; k < n; k++) i = this.step(keys); return i; },
    /** Walk to x (jumping over anything that stops it), then let go and settle. */
    to(x, tol = 2) {
      let i = G.info(), n = 0, best = Math.abs(i.x - x), since = 0;
      while (Math.abs(i.x - x) > tol && n++ < 1500) {
        const k = i.x < x ? { right: 1 } : { left: 1 };
        if (since > 20 && i.onGround) { k.jump = 1; since = 0; }
        i = this.step(k);
        const d = Math.abs(i.x - x);
        if (d < best - 0.5) { best = d; since = 0; } else since++;
      }
      if (n >= 1500) this.bad.push(`could not reach x=${x} (stuck at ${i.x})`);
      n = 0;
      while ((Math.abs(i.vx) > 1 || !i.onGround) && n++ < 180) i = this.step({});
      return i;
    },
    /** Jump and steer to come down at x. pause: stop after that many frames (for a mid-air shot). */
    hop(x, pause = 0) {
      let i = G.info(), n = 0;
      const steer = () => { const dx = x - G.info().x; return dx > 1.5 ? { right: 1 } : dx < -1.5 ? { left: 1 } : {}; };
      i = this.step({ ...steer(), jump: 1 });
      while (n++ < 200) {
        if (pause && n === pause) return i;
        i = this.step({ ...steer(), jump: i.vy < 0 ? 1 : 0 });
        if (i.onGround && n > 3) break;
      }
      this.log.push(`hop to ${x}: landed x=${i.x} y=${i.y} on ${i.plat || 'ground'}`);
      return i;
    },
    land(x) { let i = G.info(), n = 0; while (!i.onGround && n++ < 200) { const dx = x - i.x; i = this.step({ ...(dx > 1.5 ? { right: 1 } : dx < -1.5 ? { left: 1 } : {}), jump: i.vy < 0 ? 1 : 0 }); } return i; },
    press(key) { this.step({ [key]: 1 }); return this.hold({}, 2); },
    waitFor(fn, max = 6000) { let i = G.info(), n = 0; while (!fn(i) && n++ < max) i = this.step({}); return i; },
  };
  window.__bot = bot;
});

/**
 * Run a step script. Steps are joined with ";":
 *   none:30 | right:20 | right+jump:12   hold keys (joined with +) for N frames of 1/60 s
 *   start | act | jump                    press that key once (then two empty frames)
 *   to:240                                walk to world x=240 (jumps over what blocks it), settle
 *   hop:300 | hop:300@12                  jump and steer to land at x (@n: stop after n frames, mid-air)
 *   warp:470                              put the hero down at x (scene.warp)
 *   wait:<expr>                           step until the expression over info `i` is true (fails after 100 s)
 *   expect:<expr>                         fail the run if the expression is false now
 *   shot:<name>                           call onShot(name)
 * Returns the last info.
 */
export async function runScript(page, script, { onShot = null, fail = null } = {}) {
  let info = await page.evaluate(() => window.__pixel.info());
  for (const raw of script.split(';').map((s) => s.trim()).filter(Boolean)) {
    const at = raw.indexOf(':');
    const k = at < 0 ? raw : raw.slice(0, at), v = at < 0 ? '' : raw.slice(at + 1);
    const call = (fn, ...a) => page.evaluate(([f, args]) => window.__bot[f](...args), [fn, a]);
    if (k === 'shot') { if (onShot) await onShot(v); continue; }
    if (k === 'start' || k === 'act' || k === 'jump') { info = await call('press', k); continue; }
    if (k === 'to') { info = await call('to', Number(v)); continue; }
    if (k === 'hop') { const [x, p] = v.split('@').map(Number); info = await call('hop', x, p || 0); continue; }
    if (k === 'warp') { info = await page.evaluate(([x, y]) => window.__pixel.warp(x, y ?? null), v.split(',').map(Number)); continue; }
    if (k === 'wait') {
      info = await page.evaluate((src) => window.__bot.waitFor(new Function('i', 'return ' + src)), v);
      if (!new Function('i', 'return ' + v)(info) && fail) await fail(`wait:${v} never became true :: ${JSON.stringify(info)}`);
      continue;
    }
    if (k === 'expect') { info = await page.evaluate(() => window.__pixel.info()); if (!new Function('i', 'return ' + v)(info)) { const msg = `expect:${v} failed :: ${JSON.stringify(info)}`; if (fail) await fail(msg); else throw new Error(msg); } continue; }
    const keys = {};
    for (const key of k.split('+')) if (key !== 'none') keys[key] = 1;
    info = await call('hold', keys, Number(v || 1));
  }
  return info;
}

// ---------------------------------------------------------------- frames and PNGs
/** The canvas at its own 320x180 resolution: { w, h, data: Uint8Array RGBA }. */
export async function grab(page) {
  const r = await page.evaluate(() => {
    const c = document.getElementById('game'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let s = ''; const CH = 0x8000;
    for (let i = 0; i < d.length; i += CH) s += String.fromCharCode.apply(null, d.subarray(i, i + CH));
    return { w: c.width, h: c.height, b64: btoa(s) };
  });
  return { w: r.w, h: r.h, data: new Uint8Array(Buffer.from(r.b64, 'base64')) };
}
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
/** Encode RGBA (alpha ignored) as an RGB PNG, scaled by a whole number with no smoothing. */
export function png({ w, h, data }, scale = 1) {
  const W = w * scale, H = h * scale, row = W * 3 + 1, raw = Buffer.alloc(row * H);
  for (let y = 0; y < H; y++) {
    raw[y * row] = 0;
    const sy = Math.floor(y / scale);
    for (let x = 0; x < W; x++) { const s = (sy * w + Math.floor(x / scale)) * 4, d = y * row + 1 + x * 3; raw[d] = data[s]; raw[d + 1] = data[s + 1]; raw[d + 2] = data[s + 2]; }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
export function savePNG(file, img, scale = 1) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, png(img, scale)); }
/** Crop a region of a frame (game pixels). */
export function crop(img, x, y, w, h) {
  const out = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const sx = Math.min(img.w - 1, Math.max(0, x + i)), sy = Math.min(img.h - 1, Math.max(0, y + j)); out.set(img.data.subarray((sy * img.w + sx) * 4, (sy * img.w + sx) * 4 + 4), (j * w + i) * 4); }
  return { w, h, data: out };
}
