// Somebody who has never seen the big jump, and cannot read. They want to go right and up, press the keys they have found
// so far (arrows, jump, paw) in no good order, and stop to look now and then. How long until they are on the ledge?
(function* (P) {
  yield* P.wait(40); yield* P.tap('start'); yield* P.wait(30); const g = P.g, took = []; let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 14; k++) {
    g.level.reset?.(); g.used = {}; g.bells = 9; g.warp(1142, 152); yield* P.wait(20); let n = 0;
    while (!(P.c.x > 1186 && P.c.y < 110 && P.c.onGround) && n < 60 * 90) { // no "down" in here at all
      const q = r(), len = 8 + Math.floor(r() * 40), K = q < 0.3 ? { right: 1 } : q < 0.55 ? { right: 1, jump: 1 } : q < 0.7 ? { jump: 1 } : q < 0.78 ? { left: 1 } : q < 0.84 ? { act: 1 } : {}; const L = Object.keys(K).length ? len : 50 + Math.floor(r() * 70);
      for (let i = 0; i < L && !(P.c.x > 1186 && P.c.y < 110 && P.c.onGround); i++, n++) { if (g.state === 'play' && P.c.x > 1330) { g.warp(1142, 152); } yield K; }
    }
    took.push(n >= 60 * 90 ? 'never' : (n / 60).toFixed(0)); 
  }
  console.log('seconds until the ledge, fourteen strangers: ' + took.join(' ')); if (took.filter((t) => t === 'never').length > 1) P.log.push('some never got up');
});
