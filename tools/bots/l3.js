// A tidy thief crosses the fish market: waits, hides, borrows a skirt, wears a basket, and swats a crab on both eyes.
(function* (P) {
  const g = P.g, c = () => P.c, L = () => g.level; yield* P.wait(40); yield P.shot('title'); yield* P.tap('start'); yield* P.wait(30);
  // move only while the seller is chopping, and only if there is time to arrive
  const quiet = function* (s, need) { let n = 0; while (!(s.st === 'work' && s.t < s.work - need) && n++ < 900) yield {}; };
  const [s1, s2, s3] = L().sellers; yield* P.run(236, 3); yield* P.wait(20); yield P.shot('cloth'); yield* quiet(s1, 1.6); yield* P.run(384, 3); yield* P.hold({}, () => s1.st === 'look' && s1.t > 1, 600); yield P.shot('look');
  // up on the crates, back along the awning: a box
  yield* quiet(s1, 1.5); yield* P.run(420, 3); yield* P.leap(1, () => c().onGround && c().y < 156, 90); yield* P.run(448, 2);
  yield* P.hold({ down: 1 }, () => c().chargeT > 0.4, 60); yield { down: 1, jump: 1 }; yield* P.hold({ jump: 1 }, () => c().vy > -150, 60); yield* P.hold({ jump: 1, left: 1 }, () => c().onGround && c().y < 100, 120); yield* P.hold({ left: 1 }, () => g.state === 'box', 200); yield P.shot('box'); yield* P.hold({}, () => g.state === 'play', 240); yield* P.air(262); yield* P.hold({ right: 1 }, () => c().x > 428, 260); yield* P.leap(1, () => c().x > 470, 90); yield* P.hold({ right: 1 }, () => c().x > 495 && c().onGround, 120); yield* P.run(512, 3);
  // behind the skirt
  const w = function* () { let n = 0; while (n++ < 3000 && c().x < 960) { const q = L().walkers.filter((k) => k.x > 520).sort((a, b) => Math.abs(a.x - c().x) - Math.abs(b.x - c().x))[0]; const d = q.x + 2 - c().x; if (g.state !== 'play') yield {}; else if (d > 3) yield { right: 1, ax: d > 14 ? 1 : 0.45 }; else if (d < -5) yield { left: 1, ax: 0.45 }; else yield {}; if (n === 260) yield P.shot('skirt'); } }; yield* w();
  yield* P.run(1092, 3); yield* P.wait(20);
  // the octopus throws you on to the awning, and from there there is a way over everybody's head
  yield* P.run(1128, 2); yield* P.leap(1, () => c().vy < -200 && c().y < 170, 80); yield P.shot('octopus'); yield* P.hold({ right: 1 }, () => c().onGround && c().y < 120, 160); yield* P.wait(6); if (c().y < 100) { yield* P.run(1330, 3); yield* P.hop(1334); yield* P.wait(10); }
  if (c().y < 60) { yield P.shot('girder'); yield* P.run(1472, 2); yield* P.leap(1, () => c().onGround || g.state === 'box', 90); yield* P.hold({ right: 1 }, () => g.state === 'box' || !c().onGround, 260); yield* P.hold({}, () => g.state === 'play', 240); yield* P.air(1640); yield* P.run(1536, 3); yield* P.hold({ left: 1 }, () => !c().onGround, 90); yield* P.air(1500); } else P.log.push('did not find the girder');
  // the basket
  yield* P.run(1510, 2); yield* P.wait(40); yield P.shot('basket'); { let n = 0; while (c().x < 1960 && n++ < 4000) { yield s3.st === 'work' && s3.t < s3.work - 0.1 ? { right: 1 } : {}; if (s3.st === 'look' && s3.t > 1.2 && !g.pic) { g.pic = 1; yield P.shot('freeze'); } } }
  // crabs, the net, the box at the wrong end
  yield* P.run(1984, 3); { const k = L().crabs[1]; let n = 0; while (k.live && n++ < 400) { const d = k.x - c().x; if (Math.abs(d) > 21) yield { [d > 0 ? 'right' : 'left']: 1 }; else if (n % 16 === 0) yield { act: 1 }; else yield {}; } yield P.shot('crab'); }
  yield* P.run(2090, 3); yield* P.leap(1, () => c().state === 'climb', 60); yield* P.hold({ up: 1 }, () => c().onGround, 260); yield P.shot('net'); yield* P.run(1990, 3); yield* P.hold({ left: 1 }, () => g.state === 'box', 80); yield* P.hold({}, () => g.state === 'play', 240); yield* P.air(2000);
  yield* P.run(2080, 3); { const k = L().crabs[2]; let n = 0; while (k.live && n++ < 400) { const d = k.x - c().x; if (Math.abs(d) > 21) yield { [d > 0 ? 'right' : 'left']: 1 }; else if (n % 16 === 0) yield { act: 1 }; else yield {}; } } yield* P.run(2204, 6); yield* P.hold({ right: 1 }, () => c().onGround && c().y > 200, 200); yield* P.run(2262, 3); yield* P.wait(20);
  // the catch of the day: hide, wait for the eyes, boop
  const b = L().boss; yield* P.run(2392, 3); yield* P.wait(170); yield P.shot('boss'); let n = 0, cd = 0, seen = {};
  while (!b.beaten && n++ < 9000) {
    cd--; if (!seen[b.st]) { seen[b.st] = 1; if (['peek', 'snap', 'stuck', 'blind', 'charge', 'ow', 'bubble', 'steal'].includes(b.st)) { yield {}; yield P.shot('boss ' + b.st); } }
    if (g.state !== 'play') { yield {}; continue; } const T = L().tables.filter((t) => !t.gone).sort((p, q) => Math.abs(p.x + 32 - c().x) - Math.abs(q.x + 32 - c().x))[0] || { x: 2449 };
    if (b.st === 'peek') { const d = b.px - c().x; if (c().face !== Math.sign(d)) yield { [d > 0 ? 'right' : 'left']: 1, ax: 0.2 }; else if (Math.abs(d) > 20) yield { [d > 0 ? 'right' : 'left']: 1, ax: 0.4 }; else if (cd < 0) { cd = 20; yield { act: 1 }; } else yield {}; }
    else if (b.weak) { const d = b.x - c().x; if (Math.abs(d) > 40) yield { [d > 0 ? 'right' : 'left']: 1 }; else if (c().face !== Math.sign(d)) yield { [d > 0 ? 'right' : 'left']: 1, ax: 0.2 }; else if (cd < 0) { cd = 20; yield { act: 1 }; } else yield {}; }
    else { const d = T.x + 32 - c().x; yield Math.abs(d) > 5 ? { [d > 0 ? 'right' : 'left']: 1, ax: Math.abs(d) > 14 ? 1 : 0.45 } : {}; }
  }
  if (!b.beaten) P.log.push('the crab still stands: ' + b.hp + ' ' + b.st); yield* P.wait(150); yield P.shot('lifted'); yield* P.wait(150); yield P.shot('gift'); yield* P.wait(60); { const f = L().fishes.at(-1); if (!f.got) yield* P.run(f.x, 3); } yield* P.wait(10);
  yield* P.hold({ right: 1 }, () => g.state === 'end', 600); yield* P.wait(70); yield P.shot('train'); yield* P.wait(80); yield P.shot('hop'); yield* P.wait(110); yield P.shot('aboard'); yield* P.hold({}, () => g.scr && g.scr.id === 'clear', 600); yield* P.wait(60); yield P.shot('clear');
});
