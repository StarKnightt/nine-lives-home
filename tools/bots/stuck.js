// The places where somebody could be left with nowhere to go.
(function* (P) {
  const g = P.g, c = () => P.c; yield* P.wait(20); g.play(1); yield* P.wait(20); g.warp(1300, 206); yield* P.wait(20);
  for (let i = 0; i < 12; i++) { yield* P.hold({ right: 1, jump: 1 }, () => false || c().vy > 0, 60); yield* P.wait(4); for (let k = 0; k < 40; k++) yield { right: 1, ...(k % 30 < 15 ? { jump: 1 } : {}) }; } P.log.length = 0;
  if (c().x > 1395 || c().y > 230) P.log.push('level 1: out through the attic wall, x ' + c().x.toFixed(0) + ' y ' + c().y.toFixed(0)); yield P.shot('attic');
  yield* P.run(1196, 3); yield* P.wait(30); yield P.shot('loft hint'); let n = 0; while (c().y > 80 && n++ < 400) yield { up: 1 }; if (c().y > 120) P.log.push('level 1: the ladder does not go up from there');
  g.play(1); yield* P.wait(20); g.warp(1000, 482); yield* P.wait(30); yield* P.run(1022, 3); for (let i = 0; i < 4; i++) { yield { act: 1 }; yield* P.wait(40); } yield P.shot('pan down'); if (g.level.pan.live) P.log.push('level 1: a paw from the counter does not reach the pan');
  g.play(4); yield* P.wait(20); g.warp(2520, 184); yield* P.wait(20); n = 0; while (c().x < 2600 && n++ < 900) yield c().state === 'climb' ? { up: 1, ...(c().y < 122 ? { right: 1, jump: n % 20 === 0 ? 1 : 0 } : {}) } : { right: 1, up: 1, ...(c().onGround && c().y < 122 ? { jump: 1 } : {}) }; if (c().x < 2600) P.log.push('level 4: no way out of the second gap, x ' + c().x.toFixed(0) + ' y ' + c().y.toFixed(0) + ' ' + c().state); yield P.shot('gap out');
  g.play(5); yield* P.wait(20); for (let i = 0; i < 3; i++) { g.warp(1700, 205); g.cat.y = 212; yield* P.wait(150); } if (g.bells !== 9) P.log.push('level 5: three soakings, bells ' + g.bells); yield P.shot('pond');
  console.log('attic wall, ladder, second gap, pond: looked at');
});
