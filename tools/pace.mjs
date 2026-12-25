// How long does the scene take? Timed on the build's own clock, through the bot.
//   node tools/pace.mjs
//
// 1. Quick: scene.meta.route exactly as written (the bot never hesitates).
// 2. First-time pace: the same route with pauses a newcomer takes, FIXED BEFORE MEASURING so they
//    are not tuned to flatter the result: read the title, look before each walk to a new place,
//    aim before each jump, watch each thing that happens (after every expect), read the ending.
// The paced sitting must land inside scene.meta.pace { target, tol } seconds. Only people playing
// can say how long people take; this gives a repeatable number to hold the length to.
import { harness, installBot, runScript } from './lib.mjs';

const PACE = { read: 3.0, look: 0.7, aim: 0.3, watch: 2.0, end: 4.0 };
const h = await harness();
await h.open();
const meta = await h.page.evaluate(() => ({ route: window.__pixel.meta.route, pace: window.__pixel.meta.pace || null }));
if (!meta.route) await h.bye(1, 'scene.meta.route is empty');
Object.assign(PACE, meta.pace?.pauses || {});
const f = (s) => 'none:' + Math.round(s * 60);
const paced = meta.route.split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
  if (s === 'start') return f(PACE.read) + ';start';
  if (s.startsWith('to:')) return f(PACE.look) + ';' + s;
  if (s.startsWith('hop:')) return f(PACE.aim) + ';' + s;
  if (s.startsWith('expect:')) return s + ';' + f(PACE.watch);
  return s;
}).join(';') + ';' + f(PACE.end);

async function time(script) {
  await h.open(); await installBot(h.page);
  await runScript(h.page, script, { fail: (m) => h.bye(1, m) });
  const r = await h.page.evaluate(() => ({ frames: window.__bot.frames, bad: window.__bot.bad, i: window.__pixel.info() }));
  if (r.bad.length) await h.bye(1, 'invariants broken: ' + r.bad.slice(0, 3).join(' | '));
  return r;
}
const q = await time(meta.route), p = await time(paced);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
console.log(`[pace] quickest run (the route as written): ${mmss(q.frames / 60)} (${(q.frames / 60).toFixed(1)} s)`);
console.log(`[pace] first-time pace (read ${PACE.read} s, look ${PACE.look} s, aim ${PACE.aim} s, watch ${PACE.watch} s, end ${PACE.end} s): ${mmss(p.frames / 60)} (${(p.frames / 60).toFixed(1)} s)`);
if (meta.pace?.target) {
  const { target, tol = 15 } = meta.pace, s = p.frames / 60;
  if (Math.abs(s - target) > tol) await h.bye(1, `a first-time sitting takes ${s.toFixed(1)} s, outside ${target} +- ${tol} s`);
  console.log(`[PASS] a first-time sitting takes ${s.toFixed(1)} s, inside ${target} +- ${tol} s`);
}
await h.bye(h.errors.length ? 1 : 0);
