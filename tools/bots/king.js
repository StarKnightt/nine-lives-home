// Is the king fair, and does he need a player? One who does nothing, one who jumps late, one who learns.
(function* (P) {
  yield* P.wait(30); yield* P.tap('start'); yield* P.wait(20); const g = P.g, c = () => P.c; const out = [];
  for (const [name, late, skill] of [['nobody', 0, 0], ['late jumper', 34, 0.6], ['slow', 20, 0.75], ['fair', 8, 0.95]]) {
    g.restart(true); yield* P.wait(4); g.warp(2806, 128); let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const b = g.level.boss; let n = 0, lost = 0, was = 9, tries = 0, wait = 0, act = 0;
    while (!b.beaten && n++ < 60 * 150) { if (g.bells < was) lost += was - g.bells; was = g.bells; if (g.state === 'out') { tries++; break; } if (!skill || g.state !== 'play') { yield {}; continue; }
      const d = b.x - c().x, a = Math.abs(d), to = d > 0 ? 'right' : 'left', off = d > 0 ? 'left' : 'right', wall = d > 0 ? c().x < 2768 : c().x > 3032; act--; if (b.st !== P.last) { P.last = b.st; wait = Math.floor(late * (0.5 + r())); P.ok = r() < skill; } if (wait-- > 0) { yield {}; continue; }
      if (b.open && P.ok) { if (a > 24) yield { [to]: 1 }; else if (c().face !== Math.sign(d)) yield { [to]: 1, ax: 0.2 }; else if (act < 0) { act = 28; yield { act: 1 }; } else yield {}; }
      else if (b.st === 'charge' && a < (late > 30 ? 44 : 70) && c().onGround && P.ok) yield* P.leap(Math.sign(d), () => c().vy > 0, 40); else if (['rise', 'hover', 'slam'].includes(b.st) && P.ok) yield a < 52 ? { [wall ? to : off]: 1 } : {}; else if (a < 74 && !wall && b.st !== 'charge') yield { [off]: 1 }; else yield {}; }
    out.push(name + ': ' + (b.beaten ? 'won' : tries ? 'out of bells' : 'not in time') + ' after ' + (n / 60).toFixed(0) + ' s, bells lost ' + lost + ', hearts left ' + b.hp); if (g.wipe) yield* P.wait(150);
  }
  P.log.length = 0; console.log(out.join('\n   ')); if (/nobody: won/.test(out.join())) P.log.push('the king beat himself');
});
