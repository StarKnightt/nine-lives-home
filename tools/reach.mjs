// Cold hands. Can everything that looks like a step be stood on by somebody who presses late, presses short and does not know the level?
// For every top in every level it tries a few hundred sloppy jumps from every top near it (the real cat, the real collision shapes) and
// prints how often they arrive. Below 60 % somebody will think it is their fault.
//   node tools/reach.mjs [1 2 3 4 5] [--map=check/reach] [--all]
import fs from 'node:fs';
import path from 'node:path';
import { harness, positional, opt, flag, PROJECT } from './lib.mjs';
const h = await harness({ width: 960, height: 540 }); await h.open('?level=0'); const page = h.page, map = opt('map', ''), want = positional().map(Number).filter(Boolean); let bad = 0;
for (const n of want.length ? want : [1, 2, 3, 4, 5]) {
  const r = await page.evaluate(([n, map]) => {
    const G = window.__pixel, g = G.scene; G.setManual(true); g.scr = null; g.load(n); g.reset(); const L = g.level, c = g.cat; let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), D = 1 / 120;
    if (L.opened) L.opened(); // things the level puts in place later: a pan, a plank, a stack of boxes
    const GROUND = ['wall', 'door', 'ceiling', 'street', 'floor', 'garden', 'cellar', 'earth', 'wax', 'grate', 'stairs', 'slope', 'roof', 'pond', 'gate', 'house', 'coupling', 'deck', 'carpet', 'low']; // you are on these already, or the level takes you there
    const seen = (q) => !q.off && !q.roof;
    const tops = [...L.solids.filter(seen), ...L.plats.filter((p) => !p.off && !p.vx)].map((q) => ({ q, x: q.x, w: q.w, y: q.f ? Math.min(q.f(q.x), q.f(q.x + q.w)) : q.y, f: q.f, kind: q.kind }));
    for (const l of L.lines) tops.push({ q: l, x: l.x0 + 2, w: l.x1 - l.x0 - 4, y: l.surf((l.x0 + l.x1) / 2), kind: 'line' });
    const put = (x, y) => { c.spawn(x, y); for (let i = 0; i < 40; i++) c.update(D, {}); c.drain(); return c.onGround; };
    const on = (T) => (c.onGround && (c.plat === T.q || (Math.abs(c.y - T.y) < 1.5 && c.x > T.x - 5 && c.x < T.x + T.w + 5))) || (T.kind === 'line' && c.state === 'line' && c.line === T.q);
    /** One sloppy go: run at it, press at some moment that felt right, let go too early, keep pushing towards it. */
    const go = (S, T, big) => {
      const dir = T.x + T.w / 2 > S.at ? 1 : -1; if (!put(S.at, S.y)) return null; if (Math.abs(c.y - S.y) > 6) return null;
      const run = rnd() < 0.7, edge = S.lip, t0 = run ? 1e9 : 0.05, early = -4 + rnd() * 26, hold = 0.06 + rnd() * 0.16; let t = 0, tj = -1; const d = dir > 0 ? 'right' : 'left';
      if (big) { for (let i = 0; i < 60; i++) c.update(D, { down: 1 }); }
      for (let i = 0; i < 260; i++) { const lag = c.x - c.vx * 0.09, there = tj >= 0 && (dir > 0 ? lag > T.x + Math.min(T.w / 2, 14) : lag < T.x + T.w - Math.min(T.w / 2, 14)), inp = big && tj < 0 ? { down: 1 } : there ? {} : { [d]: 1 }, stuck = Math.abs(c.vx) < 4 && t > 0.15; if (tj < 0 && (big || t > t0 || (run && (dir > 0 ? c.x > edge - early : c.x < edge + early)) || stuck)) { tj = t; inp.jumpPressed = true; } if (tj >= 0 && t - tj < (big ? 0.4 : hold)) inp.jump = 1; c.update(D, inp); c.drain(); t += D; if (tj >= 0 && t - tj > 0.05) { if (on(T) || (c.onGround && c.y <= T.y + 1.5 && c.x > T.x - 60 && c.x < T.x + T.w + 60)) return true; /* on it, or on something even higher beside it */ if (c.onGround && c.plat && Math.abs(c.y - T.y) > 2 && t - tj > 0.25) return false; } }
      return on(T);
    };
    const out = [];
    for (const T of tops) { if (GROUND.includes(T.kind)) continue; let best = { p: -1 }, plain = { p: -1 };
      for (const S of tops) { if (S === T) continue; const up = S.y - T.y; if (up < 3 && !(Math.abs(up) <= 3)) continue; if (up > 80) continue; const right = S.x + S.w <= T.x + 6, left = S.x >= T.x + T.w - 6, gap = right ? T.x - (S.x + S.w) : left ? S.x - (T.x + T.w) : 0; if (gap > 110) continue; if (up <= 3 && gap < 12) continue;
        const spots = right ? [S.x + S.w - 6, Math.max(S.x + 6, S.x + S.w - 40)] : left ? [S.x + 6, Math.min(S.x + S.w - 6, S.x + 40)] : [Math.max(S.x + 6, T.x - 14), Math.max(S.x + 6, T.x - 44), Math.min(S.x + S.w - 6, T.x + T.w + 14), Math.min(S.x + S.w - 6, T.x + T.w + 44), T.x + T.w / 2];
        for (const big of [false, true]) { let k = 0, m = 0; for (const at of spots) for (let i = 0; i < (big ? 3 : 14); i++) { const dir = T.x + T.w / 2 > at ? 1 : -1, lip = right ? S.x + S.w : left ? S.x : dir > 0 ? T.x - 5 : T.x + T.w + 5, q = go({ at, y: S.f ? S.f(at) : S.y, lip }, T, big); if (q === null) continue; m++; if (q) k++; } const p = m ? k / m : -1; const b = big ? best : plain; if (p > b.p) Object.assign(b, { p, big, from: S.kind + ' @' + Math.round(S.x) + ',' + Math.round(S.y), up: Math.round(up), gap: Math.round(gap) }); } } if (plain.p >= 0.6 || plain.p > best.p - 0.2) best = plain;
      const cl = L.climbs.find((q) => q.x < T.x + T.w + 14 && q.x + q.w > T.x - 14 && q.y - 8 < T.y && q.y + q.h > T.y - 4); out.push({ kind: T.kind, x: Math.round(T.x), y: Math.round(T.y), w: Math.round(T.w), climb: !!cl, ...best }); }
    let img = null; if (map) { const cv = document.createElement('canvas'); cv.width = L.W; cv.height = L.H; const q = cv.getContext('2d'); q.fillStyle = '#9bd'; q.fillRect(0, 0, L.W, L.H); if (L.back && L.back.width === L.W) q.drawImage(L.back, 0, 0); q.drawImage(L.world, 0, 0); q.lineWidth = 1; for (const S of L.solids) { q.strokeStyle = S.off ? '#888' : '#f00'; q.strokeRect(S.x + 0.5, S.y + 0.5, S.w - 1, S.h - 1); } q.strokeStyle = '#00f'; for (const p of L.plats) { q.beginPath(); q.moveTo(p.x, (p.f ? p.f(p.x) : p.y) + 0.5); q.lineTo(p.x + p.w, (p.f ? p.f(p.x + p.w) : p.y) + 0.5); q.stroke(); } q.strokeStyle = '#0a0'; for (const p of L.climbs) q.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1); img = cv.toDataURL('image/png').split(',')[1]; }
    return { name: L.name, out, img, W: L.W, H: L.H };
  }, [n, map]);
  console.log('\n' + n + ' ' + r.name + ' ' + r.W + 'x' + r.H); if (r.img) { fs.mkdirSync(path.join(PROJECT, map), { recursive: true }); fs.writeFileSync(path.join(PROJECT, map, 'l' + n + '.png'), Buffer.from(r.img, 'base64')); }
  for (const t of r.out) { const ok = t.p >= 0.6 && !t.big || t.climb; if (!ok) bad++; if (!ok || flag('all')) console.log((ok ? '     ' : ' !!  ') + t.kind.padEnd(9), ('x' + t.x + ' y' + t.y + ' w' + t.w).padEnd(20), t.p < 0 ? 'no way up from anything near' : Math.round(t.p * 100) + ' %' + (t.big ? ' (big jump)' : '') + ' from ' + t.from + ' up ' + t.up + ' gap ' + t.gap, t.climb ? '(climb)' : ''); }
}
console.log('\n' + bad + ' to look at'); if (h.errors.length) console.error('[console errors]', h.errors.slice(0, 4)); await h.bye(h.errors.length ? 1 : 0);
