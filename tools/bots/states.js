// The things that broke when nobody was playing properly: leaving, coming back, starting again, beginning anew.
(function* (P) {
  const g = P.g, S = g.save, bad = (t) => P.log.push(t); yield* P.wait(20);
  // start again in the middle of the truck scene: there is a cat
  S.restart(); g.used = S.d.used; g.newGame(); let n = 0; while (!g.gone && n++ < 240) yield {}; if (!g.gone) bad('the truck scene never hid the cat: this test tests nothing'); g.restart(true); yield* P.wait(40); if (g.gone) bad('starting again in the truck scene leaves no cat');
  // the clock goes on after CONTINUE
  g.play(3); yield* P.wait(60); g.time = 80; g.warp(2230, 206); yield* P.wait(10); const L = g.level, i = L.posts.length; g.at = 0; g.time = 80; const q = S.lv(3); q.check = i; q.ct = 80; q.co = 1; S.write(); g.play(3, true); yield* P.wait(30); if (g.time < 80) bad('continue forgets the clock: ' + g.time.toFixed(1)); if (g.kept > 6) bad('bells that ran out count as kept: ' + g.kept);
  // standing still at the last post costs nothing
  g.bells = 9; yield* P.wait(60 * 12); if (g.bells < 9) bad('idle at the last post of level 3 cost ' + (9 - g.bells));
  // from the top: a clean clock
  g.restart(true); yield* P.wait(10); if (g.time > 2 || g.outs) bad('from the top keeps the old clock');
  // new game over an old one: everything can be met again
  g.used.m_test = true; S.restart(); g.used = S.d.used; if (g.used.m_test) bad('a new game remembers the old one'); g.met('dog'); if (!S.d.used.m_dog) bad('somebody met after NEW GAME is not saved');
  console.log('clock, bells, cat, memory: looked at');
});
