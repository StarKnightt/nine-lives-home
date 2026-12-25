// Is the crab fair, and does it need a player? One who does nothing, one who only hides, one who never hides, one who learns.
(function* (P) {
  yield* P.wait(30); yield* P.tap('start'); yield* P.wait(20); const g = P.g, c = () => P.c, L = () => g.level; const out = [];
  for (const [name, late, skill, hide] of [['nobody', 0, 0, 0], ['only hides', 0, 0, 1], ['never hides', 16, 0.8, 0], ['slow', 24, 0.7, 1], ['fair', 8, 0.95, 1]]) {
    g.restart(true); yield* P.wait(4); g.warp(2392, 206); let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const b = L().boss; let n = 0, lost = 0, was = 9, dead = 0, wait = 0, act = 0, last = '', ok = 1; const why = [];
    while (!b.beaten && n++ < 60 * 170) { if (g.bells < was) { lost += was - g.bells; why.push(b.st); } was = g.bells; if (g.state === 'out') { dead = 1; break; } if (g.state !== 'play' || (!skill && !hide)) { yield {}; continue; }
      if (b.st !== last) { last = b.st; wait = Math.floor(late * (0.5 + r())); ok = r() < skill; } if (wait-- > 0) { yield {}; continue; } act--; const T = L().tables.filter((t) => !t.gone).sort((p, q) => Math.abs(p.x + 32 - c().x) - Math.abs(q.x + 32 - c().x))[0] || { x: 2449 };
      const X = b.st === 'peek' ? b.px : b.x, d = X - c().x, to = d > 0 ? 'right' : 'left', off = d > 0 ? 'left' : 'right', R = b.st === 'peek' ? 22 : 38;
      if ((b.weak || (b.st === 'peek' && hide)) && ok) { if (Math.abs(d) > R) yield { [to]: 1, ax: b.st === 'peek' ? 0.4 : 1 }; else if (c().face !== Math.sign(d)) yield { [to]: 1, ax: 0.2 }; else if (act < 0) { act = 26; yield { act: 1 }; } else yield {}; }
      else if (hide) { const q = T.x + 32 - c().x; yield Math.abs(q) > 5 ? { [q > 0 ? 'right' : 'left']: 1, ax: Math.abs(q) > 14 ? 1 : 0.45 } : {}; }
      else if (b.st === 'charge' && Math.abs(d) < 80 && c().onGround && ok) { yield { [to]: 1, jump: 1 }; let k = 0; while (k++ < 50 && !(k > 4 && c().onGround)) yield { [to]: 1, ...(k < 24 ? { jump: 1 } : {}) }; }
      else if (b.st === 'snapT' && ok) yield { [c().x < 2350 ? 'right' : c().x > 2610 ? 'left' : off]: 1 }; else yield {}; }
    out.push(name + ': ' + (b.beaten ? 'won' : dead ? 'out of bells' : 'not in time') + ' after ' + (n / 60).toFixed(0) + ' s, bells lost ' + lost + ', hearts left ' + b.hp + ' [' + why.join(' ') + ']'); if (g.state === 'out') yield* P.wait(150);
  }
  P.log.length = 0; console.log(out.join('\n   ')); if (/(nobody|only hides): won/.test(out.join())) P.log.push('the crab beat itself');
});
