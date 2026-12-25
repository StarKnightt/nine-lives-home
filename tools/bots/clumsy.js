// The player who has never held a controller. It drops on lines from every height with no keys, walks into
// the pigeon, falls off until the bells are gone, and hangs on the sheet for ever. Nothing may break.
(function* (P) {
  const g = P.g, c = g.cat, say = (ok, s) => { console.log(s); if (!ok) P.log.push(s); };
  yield* P.wait(20); yield* P.tap('start'); yield* P.wait(20);
  const put = (x, y) => { g.iris = null; c.x = x; c.y = y; c.vx = c.vy = 0; c.set('free'); c.onGround = false; c.plat = null; c.line = null; c.bonkT = 0; c.invul = 0; g.state = 'play'; g.bells = 9; g.cam.snap(x); };
  let n = 0, fell = 0;
  for (const L of g.level.lines) for (const h of [6, 26, 50]) for (const u of [0.15, 0.5, 0.85]) for (const k of [{}, { right: 1 }, { jump: 1 }]) {
    const x = L.x0 + (L.x1 - L.x0) * u; put(x, L.base(x) - h); L.d = L.v = 0; n++; let bad = false;
    for (let i = 0; i < 110; i++) { yield k; if (c.x > L.x1 - 3 || c.x < L.x0 + 3 || c.state === 'climb' || c.state === 'mantle') break; if (c.y > L.base(c.x) + 60) { bad = true; break; } }
    if (bad) fell++;
  }
  say(!fell, 'lines: fell through ' + fell + ' of ' + n);
  // the fat pigeon, walked into eight times
  let rude = 0, most = 0; for (let k = 0; k < 8; k++) { g.level.populate(); g.things = [...g.level.pots, ...g.level.pigs, ...g.level.fishes, ...g.level.boxes, ...g.level.extras]; put(652, 126); const pg = g.level.pigs[0]; let b = g.bells, was = '', wt = 0; for (let i = 0; i < 4 + k * 13; i++) { yield {}; if (pg.st === 'swell') { was = 'swell'; wt = pg.t; } } for (let i = 0; i < 270; i++) { yield { right: 1 }; if (pg.st === 'swell') { was = 'swell'; wt = pg.t; } if (g.bells < b) { b = g.bells; if (was !== 'swell' || wt < 0.7) { rude++; console.log('rude: ' + was + ' ' + wt.toFixed(2) + ' ' + pg.st + ' ' + pg.t.toFixed(2) + ' cat ' + c.x.toFixed(0) + ' pig ' + pg.x.toFixed(0) + ' frame ' + i); } was = ''; } } most = Math.max(most, 9 - g.bells); }
  say(!rude && most <= 1, 'pigeon: bells taken without a warning ' + rude + ', most bells in 4.5 s ' + most);
  // hang at the end of the sheet and do nothing
  put(866, 100); yield* P.hold({}, () => c.state === 'ride', 60); let t = 0; while (c.state === 'ride' && t++ < 1200) yield {}; say(t < 1000, 'sheet: let go by itself after ' + (t / 60).toFixed(1) + ' s'); yield* P.wait(200);
  // and now fall off until the bells are gone
  put(228, 170); yield* P.wait(30); let falls = 0, low = 9, outs = 0; for (let k = 0; k < 14; k++) { yield* P.hold({ right: 1 }, () => g.state !== 'play', 900); falls++; if (g.state === 'out') { outs++; yield P.shot('out'); break; } low = Math.min(low, g.bells); yield* P.hold({}, () => g.state === 'play' && (c.onGround || g.state === 'out') || g.state === 'out', 400); if (g.state === 'out') { outs++; yield* P.wait(40); yield P.shot('out'); break; } { const b = g.bells; put(228, 170); g.bells = b; } }
  yield* P.hold({}, () => g.state === 'play', 400); yield* P.wait(40); say(outs === 1 && g.bells === 9 && Math.abs(c.x - g.level.start.x) < 30, 'bells: ran out ' + outs + ' time after ' + falls + ' falls, restarted with ' + g.bells + ' at x ' + c.x.toFixed(0));
  yield* P.wait(60 * 24); say(c.anim === 'sleep', 'left alone for 24 s the cat is: ' + c.anim); yield P.shot('asleep');
});
