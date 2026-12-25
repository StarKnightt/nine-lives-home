// Somebody's little brother: any key at any time, everywhere in the level, for five minutes. Nothing may break, stick or lose the cat.
(function* (P) {
  yield* P.wait(30); yield* P.tap('start'); yield* P.wait(40); const g = P.g, L = () => g.level; let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); let odd = 0, stuck = 0, held = {}, left = 0, most = 0; const seen = new Set();
  const spots = L().plats.concat(L().solids).filter((p) => p.w > 20 && p.y > 20 && p.y < L().H - 20);
  for (let i = 0; i < 60 * 300; i++) {
    if (i % 1200 === 0 && g.state === 'play') { const p = spots[Math.floor(r() * spots.length)]; const x = p.x + 10 + r() * Math.min(p.w - 20, L().W - 80); g.warp(Math.min(x, (L().maxX || L().W) - 20), p.y - 1); }
    if (left-- <= 0) { left = 3 + Math.floor(r() * 34); held = {}; const q = r(); if (q < 0.42) held.right = 1; else if (q < 0.6) held.left = 1; if (r() < 0.34) held.jump = 1; if (r() < 0.12) held.down = 1; if (r() < 0.14) held.up = 1; if (r() < 0.2) held.act = 1; if (r() < 0.05) held.meow = 1; }
    yield held; const c = g.cat; seen.add(g.state);
    if (!Number.isFinite(c.x + c.y + c.vx + c.vy) || c.x < -40 || c.x > L().W + 900 || c.y > L().H + 400 || c.y < -600) { if (!odd++) P.log.push('the cat is nowhere: ' + c.x + ',' + c.y + ' ' + c.state + ' ' + g.state); }
    if (g.state === 'play' || g.state === 'clear' || g.state === 'end') stuck = 0; else if (++stuck > most) most = stuck; if (stuck === 900) P.log.push('fifteen seconds in state ' + g.state);
    if (g.scr && g.scr.id === 'clear') { g.restart(true); yield* P.wait(20); }
  }
  console.log('states seen: ' + [...seen].join(' ') + '; longest time without control ' + (most / 60).toFixed(1) + ' s');
});
