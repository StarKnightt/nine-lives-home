// The whole game, the way somebody plays it who starts at the title and stops when the credits do. Nothing is skipped but the waiting.
(function* (P) {
  const g = P.g, S = () => g.scr && g.scr.id, shot = P.shot, at = []; const mark = (s) => at.push(s + ' ' + (P.n / 60).toFixed(0) + ' s'); P.shot = (n) => shot(P.lv + ' ' + n);
  yield* P.wait(60); yield shot('0 title'); yield* P.tap('start'); yield* P.wait(40); yield shot('0 menu'); if (S() !== 'title') P.log.push('no title: ' + S()); yield* P.tap('start'); yield* P.hold({}, () => g.state === 'story', 200); yield* P.wait(130); yield shot('0 story'); yield* P.hold({}, () => g.state === 'play', 900); mark('first step');
  for (let n = 1; n <= 5; n++) {
    P.log.length = 0; P.lv = n; if (g.level.id !== n) { P.log.push('expected level ' + n + ', got ' + g.level.id); return; } mark('level ' + n);
    yield* P.play['l' + n](P); if (P.log.length) console.log('level ' + n + ': ' + P.log.length + ' things did not go to plan, and it went on'); P.log.length = 0; if (n < 5) { yield* P.hold({}, () => S() === 'clear', 700); if (S() !== 'clear') { P.log.push('level ' + n + ' did not end: ' + g.state); return; } yield* P.wait(90); yield* P.tap('start'); yield* P.hold({}, () => S() === 'map', 300); yield* P.wait(50); yield shot(n + ' map'); yield* P.hold({}, () => g.state === 'play' && !g.wipe.st && g.level.id === n + 1, 600); }
  }
  yield* P.hold({}, () => S() === 'ending', 900); mark('ending'); yield* P.hold({}, () => g.scr.titleT > 3, 3600); yield shot('6 home'); yield* P.hold({}, () => S() === 'credits', 1500); mark('credits'); yield* P.hold({}, () => g.scr.ends > 2, 60 * 90); yield shot('6 credits end'); mark('end of credits'); yield* P.wait(30); yield* P.tap('start'); yield* P.hold({}, () => S() === 'title', 300); yield* P.wait(40); yield shot('6 title again');
  console.log(at.join(' | ')); console.log('bells kept ' + [1, 2, 3, 4, 5].map((n) => g.save.lv(n).bells).join(' ') + ', boxes ' + g.save.boxes + '/15, met ' + Object.keys(g.used).filter((k) => k.startsWith('m_')).length); if (S() !== 'title' || !g.save.d.ended) P.log.push('the game did not come back to its title');
});
