// How a tidy player crosses the rooftops. Runs inside the page: P is the player from tools/play.mjs.
// Every step looks at the game before it presses anything; nothing here is a recording.
(function* (P) {
  yield* P.wait(70); yield P.shot('title');
  yield* P.tap('start'); yield* P.wait(16); yield* P.tap('meow'); yield* P.wait(26);
  yield* P.run(112); yield P.shot('run'); yield* P.hop(158); yield* P.hop(189);
  // the geranium: think about it, then do it
  yield* P.run(192, 1); yield* P.face(1); yield* P.wait(12); yield* P.tap('act', 4); yield P.shot('swat'); yield* P.wait(26);
  for (let n = 0; n < 4 && P.g.level.pots[0].live; n++) { yield* P.near(P.g.level.pots[0].x, 11); yield* P.tap('act', 4); yield* P.wait(24); }
  yield* P.wait(40); yield P.shot('innocent'); yield* P.wait(26);
  // off the dormer on to the line, holding jump: the big bounce
  yield* P.run(208, 3); yield* P.leap(1, () => P.c.state === 'line', 60); yield P.shot('line');
  yield* P.hold({ right: 1, jump: 1 }, () => P.c.state !== 'line', 40); yield* P.hold({ right: 1, jump: 1 }, () => P.c.vy > -120, 60); yield P.shot('boing');
  yield* P.air(400); yield* P.run(436, 2); yield* P.hold({ right: 1 }, () => P.c.x > 470, 90); yield P.shot('slide'); yield* P.hold({}, () => P.c.x > 512, 90);
  yield* P.leap(1, () => P.c.state === 'line', 60); yield* P.hold({ right: 1, jump: 1 }, () => P.c.state !== 'line', 40);
  yield* P.hold({ right: 1, jump: 1 }, () => P.c.onGround || P.c.state === 'climb', 90);
  if (P.c.state === 'climb') yield* P.hold({ up: 1 }, () => P.c.onGround, 200);
  // the fat pigeon: jump, dive
  yield* P.wait(16); const pig = P.g.level.pigs[0];
  for (let k = 0; k < 4 && pig.live; k++) { yield* P.hold({ right: 1 }, () => pig.x - P.c.x < 74, 200); yield* P.leap(1, () => P.c.vy > -90, 30); yield* P.tap('act', 1); let n = 0; while (n++ < 60 && pig.live && !P.c.onGround && P.g.state === 'play') yield {}; while (P.g.state !== 'play') yield {}; if (pig.live && P.c.x > pig.x + 10) break; } yield P.shot('pounce'); yield* P.air(700); yield* P.wait(20);
  // the ladder, the fish
  yield* P.run(711, 1); yield* P.hold({ up: 1 }, () => P.c.onGround, 160); yield* P.wait(4); yield* P.hop(712); yield* P.wait(20); yield* P.hold({ right: 1 }, () => !P.c.onGround, 120); yield* P.air(750); if (P.c.y < 120) { yield* P.hold({ left: 1 }, () => P.c.onGround && P.c.y > 120, 120); }
  // the hut with the hole: down low, and in
  yield* P.run(752, 2); yield* P.hold({ right: 1, down: 1 }, () => P.g.state === 'box', 200); yield* P.wait(84); yield P.shot('box'); yield* P.hold({}, () => P.g.state === 'play', 240); yield* P.air(790);
  yield* P.hold({ left: 1, down: 1 }, () => P.c.x < 752, 260);
  // up on the hut, and the sheet
  yield* P.run(744, 2); yield* P.hold({ down: 1 }, () => P.c.chargeT > 0.4, 60); yield P.shot('wiggle'); yield* P.hold({ down: 1, jump: 1 }, () => true, 1); yield* P.hold({ jump: 1, right: 1 }, () => P.c.onGround && P.c.y < 100, 120);
  yield* P.run(808, 2); yield* P.leap(1, () => P.c.state === 'ride', 90); yield* P.hold({}, () => P.c.x > 960, 200); yield P.shot('ride');
  yield* P.hold({}, () => P.c.x > 1080 && P.c.sheet.v > 60 || P.c.x > 1108, 300); yield* P.leap(1, () => P.c.onGround, 120);
  // the pots on the ledge, and who walks under them
  yield* P.run(1170, 2); yield* P.hold({ down: 1 }, () => P.c.chargeT > 0.4, 60); yield* P.hold({ down: 1, jump: 1 }, () => true, 1); yield* P.hold({ jump: 1, right: 1 }, () => P.c.onGround && P.c.y < 110, 120); const pig2 = P.g.level.pigs[1];
  for (const p of P.g.level.pots.slice(2).reverse()) { let n = 0; while (p.live && n++ < 8) { yield* P.near(p.x, 11); yield* P.tap('act', 4); yield* P.wait(20); } yield* P.wait(26); if (p.kind === 'geranium') yield P.shot('hat'); }
  yield* P.wait(40);
  if (pig2.live) { yield* P.leap(1, () => P.c.vy > -90, 30); yield* P.tap('act', 1); }
  yield* P.hold({ right: 1 }, () => P.c.onGround, 90);
  // three lines, three big bounces
  yield* P.run(1316, 3); for (let k = 0; k < 3; k++) { yield* P.leap(1, () => P.c.state === 'line', 70); yield* P.hold({ right: 1, jump: 1 }, () => P.c.state !== 'line', 40); if (k === 1) { yield* P.hold({ right: 1, jump: 1 }, () => P.c.vy > -200, 40); yield P.shot('bounce'); } yield* P.air([1405, 1482, 1590][k]); if (k < 2) yield* P.run([1404, 1484][k], 2); }
  // creep up on them, and then not
  yield* P.run(1690, 3); yield* P.hold({ right: 1, down: 1 }, () => P.c.x > 1714, 120); yield P.shot('stalk'); yield* P.wait(20); yield* P.hold({ right: 1 }, () => P.c.x > 1768, 120); yield P.shot('flock');
  // look down: a balcony, a line, somebody's roof, a box
  yield* P.run(1868, 2); yield* P.hold({ right: 1, ax: 0.45 }, () => !P.c.onGround, 120); yield* P.air(1906); yield* P.wait(10); yield P.shot('balcony'); yield* P.run(1916, 3); yield* P.leap(1, () => P.c.state === 'line', 60); yield* P.hold({ right: 1, jump: 1 }, () => P.c.state !== 'line', 40);
  yield* P.air(2050); yield* P.run(2058, 2); yield* P.hold({}, () => P.g.state === 'play' && P.g.found > 1, 240); yield* P.air(2074); yield* P.run(2104, 3); yield* P.hold({ up: 1 }, () => P.c.onGround && P.c.y < 104, 200); yield* P.wait(4);
  yield* P.run(2120, 2); yield* P.leap(1, () => P.c.state === 'ride', 90); yield* P.hold({}, () => P.c.x > 2230, 200); yield P.shot('second sheet'); yield* P.hold({}, () => P.c.x > 2330, 300); yield* P.leap(1, () => P.c.onGround, 120);
  // the drying tower
  for (let k = 0; k < 4 && P.c.state !== 'line'; k++) { yield* P.run(2386, 3); yield { right: 1, jump: 1 }; let n = 0; while (P.c.state !== 'line' && n++ < 90 && !(n > 5 && P.c.onGround)) yield { right: 1, jump: 1 }; if (P.c.state !== 'line') yield* P.air(2440); } yield* P.hold({ right: 1, jump: 1 }, () => P.c.state !== 'line', 40); yield* P.air(2524); yield* P.wait(16); yield P.shot('tower'); for (let k = 0; k < 4 && P.g.found < 3 && P.c.x < 2700; k++) { yield* P.run(2540, 2); yield { right: 1, jump: 1 }; let n = 0; while (n++ < 80 && !P.c.onGround && P.g.state === 'play') yield { right: 1, jump: 1 }; n = 0; while (n++ < 60 && P.g.state === 'play' && P.c.x < 2640) yield { right: 1 }; while (P.g.state !== 'play') yield {}; yield* P.wait(10); if (P.g.found < 3 && P.c.x > 2560) break; }
  { let n = 0; while (n++ < 300 && !(P.c.state === 'line' || (P.c.onGround && P.c.y > 120))) yield { right: 1 }; } if (P.c.state === 'line' || P.c.plat && P.c.plat.kind === 'line') { yield* P.hold({ right: 1, jump: 1 }, () => P.c.state !== 'line', 40); } { let n = 0, s = 0; while (n++ < 900 && !(P.c.onGround && P.c.x > 2704 && P.c.y < 130)) { s = P.g.state === 'play' && Math.abs(P.c.vx) < 8 ? s + 1 : 0; if (s > 12) { s = 0; for (let i = 0; i < 24; i++) yield { right: 1, jump: 1 }; } else yield { right: 1 }; } } if (P.c.x < 2740) yield* P.run(2716, 3); yield* P.wait(20);
  // the king
  const b = P.g.level.boss, c = () => P.c; yield* P.run(2800, 4); yield* P.wait(110); yield P.shot('king'); let n = 0, cd = 0, seen = {};
  while (!b.beaten && n++ < 9000) {
    const d = b.x - c().x, a = Math.abs(d), to = d > 0 ? 'right' : 'left', off = d > 0 ? 'left' : 'right', wall = d > 0 ? c().x < 2768 : c().x > 3032; cd--; if (!seen[b.st]) { seen[b.st] = 1; if (['charge', 'tangle', 'hover', 'stuck', 'flee'].includes(b.st)) { yield {}; yield P.shot('king ' + b.st); } }
    if (P.g.state !== 'play') { yield {}; continue; }
    const bird = b.small.find((s) => (c().x - s.x) * s.v > 0 && Math.abs(c().x - s.x) < 34);
    if (bird && c().onGround) { yield { jump: 1 }; yield* P.hold({ jump: 1 }, () => c().vy > -40, 20); continue; }
    if (b.open) { if (a > 26) yield { [to]: 1 }; else if (c().face !== Math.sign(d)) yield { [to]: 1, ax: 0.2 }; else if (cd < 0) { cd = 24; yield { act: 1 }; } else yield {}; }
    else if (b.st === 'charge' && a < 62 && c().onGround) { yield* P.leap(Math.sign(d), () => c().vy > 0, 40); }
    else if (['rise', 'hover', 'slam'].includes(b.st)) yield a < 52 ? { [wall ? to : off]: 1 } : {};
    else if (a < 74 && !wall && b.st !== 'charge') yield { [off]: 1 }; else yield {};
  }
  if (!b.beaten) P.log.push('the king still stands: ' + b.hp); yield* P.wait(130); yield P.shot('king beaten');
  yield* P.run(3104, 3); yield* P.leap(1, () => c().state === 'line', 70); yield* P.hold({ right: 1, jump: 1 }, () => c().state !== 'line', 40); yield* P.air(3210);
  yield* P.hold({ right: 1 }, () => P.g.state === 'end', 600); yield* P.wait(100); yield P.shot('end'); yield* P.wait(66); yield P.shot('meow'); yield* P.wait(120); yield P.shot('stare'); yield* P.wait(240);
});
