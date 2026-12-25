// How a tidy player goes through the empty house. Every step looks at the game before it presses anything.
(function* (P) {
  const L = () => P.g.level, c = () => P.c; yield* P.wait(40); yield P.shot('title'); yield* P.tap('start'); yield* P.wait(50); yield P.shot('street');
  // into the hall; the geranium; the boxes
  yield* P.run(400); yield P.shot('hall'); yield* P.run(416, 2); yield* P.hop(441); yield* P.run(468, 3); yield* P.leap(1, () => c().onGround || c().state === 'mantle', 60); yield* P.air(513); yield* P.wait(14); const pot = L().pots[0];
  for (let n = 0; n < 5 && pot.live; n++) { yield* P.face(1); yield* P.tap('act', 4); yield* P.wait(20); } yield* P.hold({ right: 1 }, () => c().onGround && c().y > 510, 100);
  // the curtain, the shelf, the books, the hole
  yield* P.run(656, 2); yield* P.leap(1, () => c().state === 'climb', 40); yield P.shot('curtain'); yield* P.hold({ up: 1, left: 1 }, () => c().onGround && c().y < 430, 200); yield* P.wait(8);
  yield* P.hold({ left: 1 }, () => P.g.state === 'box' || c().x < 606, 120); yield* P.wait(60); yield P.shot('box'); yield* P.hold({}, () => P.g.state === 'play', 240); yield* P.air(618);
  for (let n = 0; n < 4 && L().books.live; n++) { yield* P.near(L().books.x, 12); yield* P.tap('act', 4); yield* P.wait(16); } yield* P.wait(12); yield P.shot('books'); yield* P.wait(40);
  yield* P.hold({ right: 1 }, () => c().state === 'climb' || c().y > 520, 160); if (c().state === 'climb') yield* P.hold({ down: 1 }, () => c().state !== 'climb', 200); yield* P.run(685, 2); yield* P.hold({}, () => c().onGround && c().y > 540, 60); yield* P.run(842, 3); yield* P.wait(30); yield P.shot('mice'); yield* P.hold({ right: 1 }, () => P.g.state === 'box', 200); yield* P.hold({}, () => P.g.state === 'play', 240); yield* P.air(1060);
  yield* P.run(1140, 3); yield* P.run(720, 3); yield* P.run(674, 2); yield* P.leap(1, () => c().onGround && c().y < 520, 70); if (c().y > 520) { yield* P.run(688, 2); yield* P.leap(-1, () => c().onGround && c().y < 520, 70); }
  // the plank
  yield* P.run(728, 2); yield* P.face(1); yield* P.tap('act', 4); yield* P.wait(26); yield P.shot('plank'); yield* P.wait(40); yield* P.hold({ right: 1 }, () => c().x > 900 && c().onGround, 260);
  // the kitchen: a pan for a step, an iron for a key
  yield* P.run(972, 3); yield* P.leap(1, () => c().onGround || c().state === 'mantle', 60); yield* P.air(1000); yield* P.run(998, 2); yield* P.leap(1, () => c().onGround, 60); yield* P.air(1010); yield* P.run(1012, 2); yield* P.wait(4);
  for (let n = 0; n < 5 && L().pan.live; n++) { yield* P.face(1); yield* P.tap('act', 4); yield* P.wait(16); } yield P.shot('pan'); yield* P.wait(30);
  yield* P.leap(1, () => c().onGround && c().x > 1050, 70); yield* P.run(1076, 3); yield* P.leap(1, () => c().onGround || c().state === 'mantle', 60); yield* P.air(1126); yield* P.wait(6);
  for (let n = 0; n < 5 && L().iron.live; n++) { yield* P.near(L().iron.x, 12); yield* P.tap('act', 4); yield* P.wait(14); } yield* P.wait(20); yield P.shot('iron'); yield* P.wait(50);
  yield* P.hold({ right: 1 }, () => c().x > 1250 && c().onGround, 260); yield P.shot('frogs'); yield* P.run(1381, 3); yield* P.hold({ left: 1 }, () => c().x < 1228 && c().y < 366, 300); yield* P.run(1216, 2); yield* P.wait(20); yield P.shot('post');
  // the duck
  yield* P.run(1134, 2); yield* P.leap(-1, () => c().vy > -60, 60); yield* P.air(1112); yield* P.hold({}, () => c().onGround, 60); yield* P.run(1113, 2); yield* P.leap(1, () => c().vy > -60, 40); yield* P.air(1160); yield* P.wait(8);
  for (let n = 0; n < 5 && L().duck.live; n++) { yield* P.near(L().duck.x, 14); yield* P.tap('act', 4); yield* P.wait(14); } yield* P.wait(50); yield P.shot('duck');
  yield* P.hold({ left: 1 }, () => !c().onGround, 60); yield* P.air(1113); yield* P.run(1112, 2); yield* P.leap(-1, () => c().vy > -90, 40); yield* P.air(1055); yield* P.wait(10); yield P.shot('raft'); yield* P.leap(-1, () => c().vy > -90, 40); yield* P.air(997); yield* P.hold({ left: 1 }, () => c().onGround && c().x < 960 && c().y > 360, 120);
  // the bedroom: clockwork mice on a waxed floor, a curtain, somebody in a box
  const mice = L().extras.filter((o) => o.kind === 'mouse');
  function* mouse(m, d) { for (let k = 0; k < 6 && m.live; k++) { yield* P.hold({ [d < 0 ? 'left' : 'right']: 1 }, () => (m.x - c().x) * d < 60, 200); if ((m.x - c().x) * d < 0) return; yield* P.leap(d, () => c().vy > -90, 30); yield* P.tap('act', 1); yield* P.hold({}, () => !m.live || c().onGround, 70); yield* P.hold({}, () => c().onGround && Math.abs(c().vx) < 20, 90); } }
  yield* P.run(918, 4); yield* mouse(mice[0], -1); yield P.shot('mouse'); yield* P.hold({ left: 1 }, () => c().x < 778, 200); yield* P.leap(-1, () => c().state === 'climb', 60); yield* P.hold({ up: 1, right: 1 }, () => c().onGround && c().y < 290, 200); yield* P.wait(10); yield* P.hop(792); yield* P.wait(20);
  yield* P.hold({ left: 1 }, () => c().state === 'climb' || c().y > 360, 200); yield* P.wait(4); yield* P.hold({ left: 1 }, () => c().x < 750 && c().onGround, 200); yield* mouse(mice[1], -1);
  const jk = L().extras.find((o) => o.kind === 'jack'); if (c().x > 640) yield* P.hold({ left: 1 }, () => jk.st === 'out', 200); yield* P.wait(16); yield P.shot('jack'); yield* P.hold({}, () => c().onGround, 90); yield* P.hold({ left: 1 }, () => c().x < 592, 400);
  yield* P.hold({ left: 1, down: 1 }, () => c().x < 564, 300); yield P.shot('squeeze'); yield* P.hold({ left: 1, down: 1 }, () => c().x < 552, 200);
  // the tower that wants to be stairs
  yield* P.run(461, 2); yield* P.face(-1); yield* P.tap('act', 4); yield* P.wait(22); yield P.shot('tower'); yield* P.wait(50); for (let n = 0; n < 5 && c().state !== 'climb'; n++) { yield* P.leap(-1, () => c().onGround || c().state === 'mantle' || c().state === 'climb', 60); yield* P.hold({}, () => c().onGround || c().state === 'climb', 60); yield* P.wait(6); } yield* P.hold({ up: 1, right: 1 }, () => c().onGround && c().y < 215, 260); yield* P.wait(6);
  // the attic
  yield* P.run(424, 3); yield* mouse(mice[2], 1); yield* P.run(608, 3); yield* P.wait(20); const b = L().boss; yield* P.run(722, 3); yield* P.wait(130); yield P.shot('boss');
  // the marcher: wait on the shelf until it walks underneath
  const pails = L().extras.filter((o) => o.kind === 'bucket'); let guard = 0, shots = 0, last = null;
  while (b.live && guard++ < 40) {
    if (P.g.state !== 'play') { yield* P.hold({}, () => P.g.state === 'play', 300); continue; }
    const p = pails.find((q) => q.live && q === last) || pails.find((q) => q.live) || pails[0], d = p.dir, X = (v) => (d > 0 ? v : 1640 - v); last = p; if (!(c().y < 150 && c().onGround && Math.abs(c().x - p.x) < 60)) { yield* P.run(X(678), 6); yield* P.leap(d, () => c().vy > -30, 40); yield* P.air(X(680)); if (c().y < 190) { yield* P.leap(d, () => c().vy > -60, 40); yield* P.air(X(722)); } continue; }
    if (!p.live) { yield* P.wait(20); continue; } yield* P.near(p.x, 14); let n = 0; while (n++ < 500 && c().y < 150 && b.live && !(Math.abs(b.x - X(768)) < 20 && ['march', 'turn', 'wind', 'cock', 'dizzy', 'under', 'bang'].includes(b.st))) yield {}; if (c().y > 150) continue; yield* P.tap('act', 4); if (!shots++) { yield* P.wait(24); yield P.shot('hat'); } yield* P.wait(60);
  }
  if (b.live) P.log.push('the marcher still stands: ' + b.hp); yield* P.wait(50); yield P.shot('beaten'); yield* P.hold({ right: 1 }, () => c().onGround && c().y > 200, 200); yield* P.run(1196, 3); yield* P.hold({ up: 1 }, () => c().onGround && c().y < 80, 260); yield* P.wait(6);
  // the wrong way along the roof, because of the box
  yield* P.run(930, 6); yield* P.hold({ left: 1 }, () => P.g.state === 'box', 500); yield* P.hold({}, () => P.g.state === 'play', 240); yield* P.air(500); yield P.shot('roof'); yield* P.run(1168, 3); yield* P.leap(1, () => c().onGround && c().x > 1212, 60);
  yield* P.hold({ right: 1 }, () => P.g.state === 'end', 200); yield* P.wait(150); yield P.shot('end'); yield* P.wait(150); yield P.shot('stare'); yield* P.wait(260); yield P.shot('clear');
});
