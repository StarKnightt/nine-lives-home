// Runs right and jumps when something is in the way. In the market this must not work: the seller has ears.
(function* (P) {
  yield* P.wait(30); yield* P.tap('start'); yield* P.wait(20); const g = P.g, c = () => P.c; const caught = []; let was = '', n = 0, still = 0, lx = 0, j = 0;
  while (n++ < 60 * 90 && c().x < 1950 && g.state !== 'out') { if (g.state === 'carry' && was !== 'carry') caught.push(Math.round(c().x)); was = g.state; still = Math.abs(c().x - lx) < 0.3 ? still + 1 : 0; lx = c().x; if (still > 8 && c().onGround) j = 26; yield { right: 1, ...(j-- > 0 ? { jump: 1 } : {}), ...(c().state === 'climb' ? { up: 1 } : {}) }; }
  console.log('the runner was seen ' + caught.length + ' times and got to x ' + c().x.toFixed(0) + ' in ' + (n / 60).toFixed(0) + ' s: ' + caught.join(' '));
});
