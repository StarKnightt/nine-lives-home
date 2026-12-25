// The colours of the level the tools are looking at: node tools/check.mjs --level=3. (The game itself imports each level's own file.)
const n = (globalThis.process?.argv || []).map((a) => /^--level=(\d)$/.exec(a)).filter(Boolean).map((m) => m[1])[0] || '2';
const P = await import('./pal/l' + n + '.js');
export const PAL = P.PAL, HERO = P.HERO, RAMPS = P.RAMPS, SHARED = P.SHARED, ALLOW = P.ALLOW;
