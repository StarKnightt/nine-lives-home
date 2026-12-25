// How the hero handles, measured in the running build with real inputs. Numbers settle arguments
// that adjectives cannot.
//   node tools/feel.mjs
// Needs scene.body (the kit Body) and scene.meta.feel = { flatX, ledge: { x, y, plat } }: flatX on
// at least 220 px of flat open ground, ledge a spot above a one-way platform to run off.
// Places are read from the scene, never typed in here: a typed-in x goes on "measuring" on a
// hillside without complaint after the level changes.
import { harness } from './lib.mjs';

const h = await harness();
await h.open();
const out = await h.page.evaluate(() => {
  const G = window.__pixel, sc = G.scene, b = sc && sc.body, F = G.meta.feel, L = G.meta.level;
  if (!b || !F) return { error: 'scene.body or scene.meta.feel missing: feel.mjs measures the kit platform Body; a swimming, flying or top-down mover needs its own measurements (see SKILL.md, "When the subject bends the defaults")' };
  const T = b.T;
  for (let x = F.flatX - 110; x <= F.flatX + 110; x += 2) if (L.groundAt(x) !== L.groundAt(F.flatX)) return { error: `meta.feel.flatX=${F.flatX} is not on 220 px of flat ground (ground changes at x=${x})` };
  G.setManual(true);
  G.advance(30, {}); G.advance(1, { start: 1 }); G.advance(30, {});
  const gy = L.groundAt(F.flatX);
  const place = (x, y) => { b.x = x; b.y = y; b.vx = 0; b.vy = 0; b.onGround = false; b.plat = null; sc.cam.snap(x); };
  const settle = () => { let n = 0, i = G.advance(2, {}); while ((!i.onGround || Math.abs(i.vx) > 0.5) && n++ < 240) i = G.advance(1, {}); return i; };
  const R = {};
  place(F.flatX - 60, gy - 4); settle();
  let x0 = G.info().x, n = 0, i;
  do { i = G.advance(1, { right: 1 }); n++; } while (i.vx < T.maxRun * 0.95 && n < 200);
  R.accel = { frames: n, px: +(i.x - x0).toFixed(1) };
  G.advance(10, { right: 1 });
  x0 = G.info().x; n = 0;
  do { i = G.advance(1, {}); n++; } while (Math.abs(i.vx) > 1 && n < 200);
  R.stop = { frames: n, px: +(i.x - x0).toFixed(1) };
  place(F.flatX - 60, gy - 4); settle(); G.advance(30, { right: 1 }); x0 = G.info().x; n = 0;
  let far = x0;
  do { i = G.advance(1, { left: 1 }); n++; far = Math.max(far, i.x); } while (i.vx > -T.maxRun * 0.95 && n < 200);
  R.turn = { frames: n, carry: +(far - x0).toFixed(1) };
  const jump = (hold, keys = {}) => {
    settle();
    if (keys.right) G.advance(25, { right: 1 });
    const s = G.info(); let top = s.y, f = 0, info;
    do { info = G.advance(1, { ...keys, jump: f < hold ? 1 : 0 }); f++; top = Math.min(top, info.y); } while ((!info.onGround || f < 3) && f < 300);
    return { height: +(s.y - top).toFixed(1), air: f, dist: +(info.x - s.x).toFixed(1) };
  };
  place(F.flatX, gy - 4); R.tap = jump(1);
  place(F.flatX, gy - 4); R.short = jump(6);
  place(F.flatX, gy - 4); R.full = jump(60);
  place(F.flatX - 100, gy - 4); R.run = jump(60, { right: 1 });
  R.coyote = 0;
  if (F.ledge) {
    for (let late = 0; late <= 12; late++) {
      place(F.ledge.x, F.ledge.y); settle();
      let info = G.info(), guard = 0;
      if (F.ledge.plat && info.plat !== F.ledge.plat) return { error: `not on the ${F.ledge.plat} at the ledge spot (on ${info.plat || 'the ground'} at x=${info.x}, y=${info.y})` };
      while (info.onGround && guard++ < 200) info = G.advance(1, { right: 1 });
      for (let k = 0; k < late; k++) info = G.advance(1, { right: 1 });
      G.advance(1, { right: 1, jump: 1 }); info = G.advance(1, { right: 1, jump: 1 });
      if (info.vy < -100) R.coyote = late + 1; else break;
    }
  }
  place(F.flatX, gy - 4); const air = jump(60).air;
  R.buffer = 0;
  for (let early = 1; early <= 14; early++) {
    place(F.flatX, gy - 4); settle();
    for (let f = 0; f < air - early; f++) G.advance(1, { jump: f < 30 ? 1 : 0 });
    let jumped = false, info;
    for (let f = 0; f < early + 6; f++) { info = G.advance(1, { jump: 1 }); if (!info.onGround && info.vy < -150 && f >= early - 2) jumped = true; }
    if (jumped) R.buffer = early; else break;
  }
  R.T = T;
  return R;
});
if (out.error) await h.bye(1, out.error);
const p = (k, v) => console.log(k.padEnd(32), v);
console.log('--- how the hero handles (measured in the running build, frames are 1/60 s) ---');
p('top speed', `${out.T.maxRun} px/s (crosses the 320 px view in ${(320 / out.T.maxRun).toFixed(1)} s)`);
p('standstill to top speed', `${out.accel.frames} frames, ${out.accel.px} px`);
p('top speed to standstill', `${out.stop.frames} frames, slides ${out.stop.px} px`);
p('full reverse at top speed', `${out.turn.frames} frames, carries ${out.turn.carry} px`);
p('tap jump', `${out.tap.height} px high, ${out.tap.air} frames in the air`);
p('short hop (6 frames held)', `${out.short.height} px high, ${out.short.air} frames`);
p('full jump', `${out.full.height} px high, ${out.full.air} frames`);
p('full jump at a run', `${out.run.height} px high, covers ${out.run.dist} px`);
p('coyote time', `${out.coyote} frames after leaving a ledge`);
p('jump buffer', `${out.buffer} frames before landing`);
// limits: the law's numbers with a little room, or meta.feel.limits when the spec re-tunes on purpose
const lim = { accel: 10, stop: 10, turn: 12, coyote: 4, buffer: 5, jumpMin: 28, jumpMax: 64, ...(await h.page.evaluate(() => window.__pixel.meta.feel.limits || {})) };
const bad = [];
if (out.accel.frames > lim.accel) bad.push(`standstill to top speed takes ${out.accel.frames} frames (limit ${lim.accel}): sluggish`);
if (out.stop.frames > lim.stop) bad.push(`stopping takes ${out.stop.frames} frames (limit ${lim.stop}): icy`);
if (out.turn.frames > lim.turn) bad.push(`a full reverse takes ${out.turn.frames} frames (limit ${lim.turn})`);
if (out.coyote < lim.coyote) bad.push(`coyote time ${out.coyote} frames (at least ${lim.coyote})`);
if (out.buffer < lim.buffer) bad.push(`jump buffer ${out.buffer} frames (at least ${lim.buffer})`);
if (out.full.height < lim.jumpMin || out.full.height > lim.jumpMax) bad.push(`full jump ${out.full.height} px (${lim.jumpMin}-${lim.jumpMax})`);
for (const m of bad) console.log('[FAIL]', m);
if (!bad.length) console.log('[PASS] inside the limits (meta.feel.limits re-tunes them)');
if (h.errors.length) console.error('[console errors]', h.errors);
await h.bye(h.errors.length || bad.length ? 1 : 0);
