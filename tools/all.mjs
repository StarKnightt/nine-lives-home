// Every bot, one after the other, each in its own process so that nothing stays behind. Fails if one of them does.
//   node tools/all.mjs [--fast]      --fast leaves out the five level checks and the boss fighters
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url)), fast = process.argv.includes('--fast');
const J = [['play.mjs', 'full'], ...[1, 2, 3, 4, 5].map((n) => ['play.mjs', 'l' + n]), ['play.mjs', 'clumsy'], ['menus.mjs'], ['mouse.mjs'], ['thumbs.mjs'], ['reach.mjs'], ['play.mjs', 'skips', '--query=?level=5'], ['play.mjs', 'states', '--query=?level=0'], ['play.mjs', 'stuck', '--query=?level=0'], ...[1, 2, 3, 4, 5].map((n) => ['play.mjs', 'monkey', '--query=?level=' + n])];
if (!fast) J.push(...[1, 2, 3, 4, 5].map((n) => ['check.mjs', '--level=' + n]), ['play.mjs', 'king', '--query=?level=2'], ['play.mjs', 'crab', '--query=?level=3'], ['play.mjs', 'machine', '--query=?level=4'], ['play.mjs', 'vacuum', '--query=?level=5']);
let bad = 0;
for (const [f, ...a] of J) { const t = Date.now(), r = spawnSync(process.execPath, [path.join(dir, f), ...a], { encoding: 'utf8', timeout: 400000, maxBuffer: 1 << 26 }); const out = (r.stdout || '') + (r.stderr || ''); if (r.status) bad++; console.log((r.status ? 'FAIL ' : 'ok   ') + [f.replace('.mjs', ''), ...a].join(' ').padEnd(34) + ((Date.now() - t) / 1000).toFixed(0) + ' s'); if (r.status) console.log(out.split('\n').filter((l) => /FAIL|trouble|error|gave up|could not/i.test(l)).slice(0, 8).map((l) => '       ' + l).join('\n')); }
console.log(bad ? '[FAIL] ' + bad + ' of ' + J.length : '[PASS] all ' + J.length); process.exit(bad ? 1 : 0);
