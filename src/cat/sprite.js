// The cat, drawn as a puppet every frame: a spine (rump -> chest) with thickness, four short legs, a
// big round head with its own ears, eyes and mouth, and a tail on a spring chain. A pose is a small
// table of numbers, so every move gets its own silhouette and the soft parts never stop acting.
// Everything faces right; feet stand on (AX, AY). Composed at 1:1, never rotated, never scaled.
import { Pix, mk, clamp, lerp } from 'kit/pix.js';
import { u32 } from 'kit/color.js';
import { Chain } from 'kit/hero.js';
import { CAT as K, BASE } from '../pal/common.js';

export const SW = 76, SH = 74, AX = 34, AY = 46;
const T = Math.PI * 2;

// ------------------------------------------------------------------ the head
const SKULL = ['..oooooooo..', '.oooooooooo.', 'oooooooooooo', 'oooooooooooo', 'oooooooooooo', 'oooooooooooo', '.oooooooooo.', '..oooooooo..'];
const SKULL_FLAT = ['..ooooooooo..', '.ooooooooooo.', 'ooooooooooooo', 'ooooooooooooo', '.ooooooooooo.'];
// ears: [rows, dx, dy] from the skull's top-left, left ear then right ear
const EARS = {
  up: [[['.o..', '.oo.', 'opoo', 'oppo'], 0, -3], [['..o.', '.oo.', 'oopo', 'oppo'], 8, -3]],
  tall: [[['.o..', '.oo.', '.po.', 'oppo', 'oppo'], 0, -4], [['..o.', '.oo.', '.op.', 'oppo', 'oppo'], 8, -4]],
  back: [[['oo..', 'opo.', '.opo'], -1, -2], [['oo..', 'ooo.', '.ooo'], 7, -2]],
  plane: [[['oo...', 'oppo.', '.oooo'], -3, 0], [['...oo', '.oppo', 'oooo.'], 10, 0]],
  flat: [[['ooo.', '.ooo'], -2, 0], [['ooo.', '.ooo'], 6, -1]],
  twitch: [[['.o..', '.oo.', 'opoo', 'oppo'], 0, -3], [['....', '...o', '.ooo', 'oopo'], 9, -3]],
  behind: [[['.o..', '.oo.', 'oooo', 'oooo'], 0, -3], [['..o.', '.oo.', 'oooo', 'oooo'], 8, -3]],
};
// eyes: each a list of rows drawn at its own column; e ink, w glint, g the iris, l lid line
const EYES = {
  open: ['we', 'ee', 'ee'], wide: ['wee', 'eee', 'eee', 'eee'], half: ['ll', 'ee', 'ee'], flat: ['..', 'll', 'ee'],
  shut: ['..', '..', 'll'], focus: ['l.', 'we', 'ee'],
};

function head(px, x, y, o) {
  const { ears = 'up', eyes = 'open', mouth = 'cat', view = 'q', squash = false, tilt = 0, pup = 0 } = o;
  const map = { o: K.cat, p: K.nose, e: BASE.ink, w: K.cream, l: K.catDeep };
  const rows = squash ? SKULL_FLAT : SKULL, x0 = Math.round(x) - 6, y0 = Math.round(y) - (squash ? 3 : 4);
  const back = view === 'back';
  const E = EARS[back ? (ears === 'plane' ? 'plane' : 'behind') : ears];
  E.forEach(([r, dx, dy], i) => px.sprite(r, map, x0 + dx, y0 + dy + (i ? tilt : -tilt)));
  px.sprite(rows, map, x0, y0);
  const S = K.catDk;
  if (back) { // three stripes run down the back of the head
    for (const [cx, n] of [[3, 3], [5, 5], [6, 5], [8, 3]]) for (let j = 0; j < n; j++) px.set(x0 + cx, y0 + j, S);
    return;
  }
  const c = view === 'front' ? 5 : view === 'far' ? 4 : 6; // the column of the nose: 3/4 view leans it forward
  if (!squash) {
    for (const [dx, n] of [[-2, 1], [0, 2], [1, 2], [3, 1]]) for (let j = 0; j < n; j++) px.set(x0 + c + dx, y0 + j, S);
    for (const [sx, sy] of [[0, 4], [1, 4]]) px.set(x0 + sx, y0 + sy, S); // cheek stripe
  } else for (const dx of [-1, 1]) px.set(x0 + c + dx, y0, S);
  const ey = y0 + (squash ? 1 : 2), my = y0 + (squash ? 3 : 5);
  // the muzzle
  for (let i = -2; i <= 3; i++) px.set(x0 + c + i, my, K.cream);
  for (let i = -3; i <= 4; i++) px.over(x0 + c + i, my + 1, K.cream);
  if (!squash) for (let i = -2; i <= 3; i++) px.over(x0 + c + i, my + 2, K.creamSh);
  // eyes
  const lx = x0 + c - 4, rx = x0 + c + 3;
  if (eyes === 'happy') { // two little arches
    for (const q of [lx, rx]) { px.set(q - 1, ey + 2, BASE.ink); px.set(q, ey + 1, BASE.ink); px.set(q + 1, ey + 1, BASE.ink); px.set(q + 2, ey + 2, BASE.ink); }
  } else if (eyes === 'squeeze') { // > <
    for (const [a, b] of [[lx, ey], [lx + 1, ey + 1], [lx, ey + 2], [rx + 1, ey], [rx, ey + 1], [rx + 1, ey + 2]]) px.set(a, b, BASE.ink);
  } else if (eyes === 'shut') {
    for (const q of [lx, rx]) { px.set(q - 1, ey + 1, BASE.ink); px.set(q, ey + 2, BASE.ink); px.set(q + 1, ey + 2, BASE.ink); px.set(q + 2, ey + 1, BASE.ink); }
  } else if (eyes === 'flat') { // not amused: a heavy straight lid across half an eye
    for (const q of [lx, rx]) { px.rect(q - 1, ey + 1, 4, 1, BASE.ink); px.rect(q - 1, ey + 2, 4, 1, K.cream); px.rect(q + (pup > 0 ? 1 : pup < 0 ? -1 : 0), ey + 2, 2, 1, BASE.ink); }
  } else if (eyes === 'side') { // looking back over the shoulder
    for (const q of [lx, rx]) { px.rect(q - 1, ey, 3, 3, K.cream); px.rect(q - 1, ey, 1, 3, BASE.ink); px.rect(q, ey, 1, 2, BASE.ink); }
  } else {
    const big = eyes === 'wide', r = EYES[eyes] || EYES.open;
    if (big) for (const q of [lx, rx]) { px.rect(q - 1, ey - 1, 4, 4, K.cream); px.rect(q, ey - 2, 2, 1, K.cream); px.rect(q + (pup > 0 ? 1 : pup < 0 ? -1 : 0), ey, 2, 2, BASE.ink); }
    else { px.sprite(r, map, lx, ey); px.sprite(r, map, rx, ey); }
  }
  // nose and mouth
  px.set(x0 + c, my, K.nose); px.set(x0 + c + 1, my, K.nose);
  if (mouth === 'open') { px.rect(x0 + c - 1, my + 1, 4, 3, BASE.ink); px.rect(x0 + c, my + 2, 2, 2, K.nose); }
  else if (mouth === 'o') { px.rect(x0 + c, my + 1, 2, 2, BASE.ink); }
  else if (mouth === 'tongue') { px.rect(x0 + c, my + 1, 2, 2, K.nose); }
  else if (mouth === 'grit') { px.rect(x0 + c - 1, my + 1, 4, 1, BASE.ink); }
  else if (mouth === 'frown') { px.set(x0 + c - 1, my + 2, K.catDeep); px.set(x0 + c, my + 1, K.catDeep); px.set(x0 + c + 1, my + 1, K.catDeep); px.set(x0 + c + 2, my + 2, K.catDeep); }
  else if (squash) { px.set(x0 + c, my + 1, K.catDk); px.set(x0 + c + 1, my + 1, K.catDk); }
  else for (const [a, b] of [[-1, 1], [0, 2], [1, 2], [2, 1]]) px.set(x0 + c + a, my + b, K.catDk); // a small smile: pleased with itself by default
}

// ------------------------------------------------------------------ the body
/** A bent sausage: quadratic spine from rump to chest through a control point, radius along it. */
function body(px, r, m, c, { stripes = [0.1, 0.3, 0.5], belly = true, back = false } = {}) {
  const N = 12, S = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), d = t * t;
    const x = a * r[0] + b * m[0] + d * c[0], y = a * r[1] + b * m[1] + d * c[1], rad = a * r[2] + b * m[2] + d * c[2];
    let tx = 2 * (1 - t) * (m[0] - r[0]) + 2 * t * (c[0] - m[0]), ty = 2 * (1 - t) * (m[1] - r[1]) + 2 * t * (c[1] - m[1]);
    const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    S.push([x, y, rad, ty, -tx, t]);
  }
  let spine = 0; for (let i = 1; i <= N; i++) spine += Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]); spine = Math.max(4, spine);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y, q] of S) { x0 = Math.min(x0, x - q); x1 = Math.max(x1, x + q); y0 = Math.min(y0, y - q); y1 = Math.max(y1, y + q); }
  const key = u32(K.cat), lit = u32(K.catLit), dk = u32(K.catDk), cr = u32(K.cream), crs = u32(K.creamSh);
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
    let best = 1e9, k = null;
    for (const s of S) { const d = Math.hypot(x - s[0], y - s[1]) / s[2]; if (d < best) { best = d; k = s; } }
    if (best > 1.02) continue;
    const ox = (x - k[0]) / k[2], oy = (y - k[1]) / k[2], s = ox * k[3] + oy * k[4]; // +1 along the back, -1 along the belly
    // the exact place along the spine, for stripes with straight sides
    const u = k[5] + clamp(((x - k[0]) * -k[4] + (y - k[1]) * k[3]) / spine, k[5] === 0 ? -0.6 : -0.5 / N, k[5] === 1 ? 0.6 : 0.5 / N);
    let col = key;
    if (back) { // seen from behind: stripes cross the whole back
      for (const q of stripes) if (Math.abs(u - q) < 0.055 && Math.abs(s) < 0.75) col = dk;
    } else {
      for (let q = -1; q < 2; q++) if (Math.abs((u - 0.34) * spine - q * Math.max(2.7, spine * 0.2)) < 0.6 && s > (q ? 0.15 : -0.1)) col = dk;
      if (belly && s < -0.42) col = s < -0.86 ? crs : cr;
      else if (s < -0.7) col = dk;
    }
    if (col === key && oy < -0.7) col = lit;
    px.set(x, y, col);
  }
}

function leg(px, l, far) {
  const [hx, hy, fx, fy] = l, c = far ? K.catDk : K.cat, p = far ? K.creamSh : K.cream;
  if (l[5] !== undefined) { const kx = l[5], ky = l[6]; px.line(hx, hy, kx, ky, c); px.line(hx + 1, hy, kx + 1, ky, c); px.line(kx, ky, fx, fy - 1, c); px.line(kx + 1, ky, fx + 1, fy - 1, c); }
  else { px.line(hx, hy, fx, fy - 1, c); px.line(hx + 1, hy, fx + 1, fy - 1, c); }
  if (!far && l[4]) px.disc(hx + 1, hy - 1, 2.6, K.cat); // the haunch, so the belly band does not run into the leg
  if (!far && l[5] === undefined) { px.line(hx - 1, hy + 1, fx - 1, fy - 2, K.catDk); } else if (!far) { px.line(hx - 1, hy + 1, l[5] - 1, l[6], K.catDk); px.line(l[5] - 1, l[6], fx - 1, fy - 2, K.catDk); }
  px.rect(fx, fy - 2, 3, 2, p);
}

// ------------------------------------------------------------------ poses
// r, m, c: rump, middle, chest as [x, y, radius]; h: head centre; legs: [hipX, hipY, pawX, pawY] in the
// order far-back, far-front, near-back, near-front; tail: base + 4 rest points; f: face options.
const TAIL = {
  up: [[-3, -3], [-5, -7], [-4, -11], [-1, -13]],
  low: [[-4, 0], [-8, 1], [-12, 0], [-15, -2]],
  stream: [[-4, -2], [-7, -4], [-11, -5], [-14, -4]],
  wrap: [[-4, 3], [-2, 5], [3, 5], [7, 4]],
  curl: [[-3, 3], [2, 5], [7, 5], [11, 3]],
  hook: [[-4, -1], [-7, -4], [-8, -8], [-5, -10]],
  high: [[-2, -5], [-4, -10], [-3, -15], [0, -17]],
  bush: [[-3, -4], [-6, -8], [-7, -13], [-6, -17]],
  hang: [[-2, 4], [-3, 8], [-1, 12], [2, 13]],
  climb: [[-1, 4], [-4, 7], [-3, 11], [1, 12]],
};

const base = (o) => ({ r: [-5, -8.2, 5.2], m: [-1, -8.4, 5.5], c: [3, -8.4, 4.8], h: [6, -14.4], legs: [[-6, -4, -5, 0], [2, -4, 2, 0], [-8, -4, -8, 0, 1], [4, -4, 5, 0]], tb: [-9, -9], tail: TAIL.up, f: {}, ...o });
const lerpLegs = (ph, amp, lift, y = 0) => [0.5, 0.05, 0, 0.55].map((o, i) => { // walking: far-back, far-front, near-back, near-front
  const p = (ph + o) % 1, hip = i % 2 ? 4 : -6, sw = Math.sin(p * T), up = Math.max(0, Math.cos(p * T));
  return [hip, -4 + y, Math.round(hip + sw * amp), -Math.round(up * lift), i === 2 ? 1 : 0];
});

export const POSES = {
  idle: (t) => { const b = Math.sin(t * 2.6) > 0 ? 0 : 1; return base({ m: [-1, -8.4 + b * 0.5, 5.5 + b * 0.2], h: [6, -15 + b] }); },
  look: (t) => base({ h: [5, -14 + (t < 0.32 ? 1 : 0)], f: { view: t < 0.32 ? 'q' : 'front', ears: t < 0.32 ? 'twitch' : 'up', eyes: t < 0.32 ? 'side' : t > 0.72 && t < 0.92 ? 'shut' : 'wide' }, tail: t < 0.32 ? TAIL.up : TAIL.hook }), // where it went; then you; then a slow blink
  // the walk: hind paw, then the front paw of the same side, a quarter apart. A paw on the floor stays where it is and the
  // cat goes over it; the one in the air folds, hurries and reaches. Hips and shoulders take turns, the head keeps level.
  walk: (t) => {
    const p = (t * 1.9) % 1, ST = 0.6;
    const paw = (o, hip, hind) => { const q = (p + o) % 1; let x, y = 0, k; if (q < ST) { x = 6 - (q / ST) * 12; k = hind ? -1.6 : 0.6; } else { const u = (q - ST) / (1 - ST), e = u * u * (3 - 2 * u); x = -6 + e * 12; y = -Math.sin(u * Math.PI) * 5; k = hind ? 2.6 - u * 2 : 3.2 - u * 1.4; } return [Math.round(hip + x), Math.round(y), k]; };
    const up = (o) => { const q = (p + o) % 1; return q < ST ? Math.sin((q / ST) * Math.PI) : 0; }, hn = up(0), hf = up(0.5), fn = up(0.75), ff = up(0.25);
    const L = (o, hip, hind, y0) => { const [x, y, k] = paw(o, hip, hind); return [hip, y0, x, y, hind && o === 0 ? 1 : 0, Math.round((hip + x) / 2 + k), Math.round((y0 + y) / 2)]; };
    const ry = -10.2 - Math.max(hn, hf) * 1.8, cy = -10 - Math.max(fn, ff) * 1.9, sway = Math.sin(p * T), nod = Math.max(fn, ff);
    return base({ r: [-6, ry, 4.6], m: [-1, -9.6 - (hn > 0.5 ? 0 : 0.6), 4.3], c: [4, cy, 4.3], h: [Math.round(9 + nod), Math.round(-16.6 + nod * 2)], legs: [L(0.5, -6, true, Math.round(ry + 4)), L(0.25, 4, false, Math.round(cy + 4)), L(0, -7, true, Math.round(ry + 4)), L(0.75, 5, false, Math.round(cy + 4))], tb: [-10, ry - 1], tail: [[-3, -3], [-5, -7], [-5 + sway * 1.4, -11], [-2 + sway * 3, -14]], f: { eyes: 'open' } });
  },
  // the gallop is a rotary gallop in six drawings: gather, push, fly, reach, land, fold
  run: (t) => {
    const k = Math.floor(t * 15) % 6;
    const G = [
      { r: [-3, -7.5, 4.8], m: [0, -10, 4.8], c: [3, -7, 4.4], h: [7, -11], legs: [[-4, -4, 0, 0], [3, -4, 0, -1], [-5, -4, 2, 0], [4, -4, -2, 0]] }, // gather: hind feet land ahead of the fore feet
      { r: [-5, -7, 4.8], m: [0, -9, 4.6], c: [4, -9, 4.3], h: [9, -13], legs: [[-6, -4, -6, 0], [4, -6, 8, -4], [-7, -4, -4, 0], [5, -6, 10, -5]] }, // push
      { r: [-6, -9, 4.4], m: [0, -9, 4.2], c: [5, -10, 4.1], h: [11, -14], legs: [[-8, -6, -14, -4], [6, -7, 13, -6], [-9, -6, -12, -2], [7, -7, 15, -4]] }, // fly, full stretch
      { r: [-6, -10, 4.4], m: [0, -8.5, 4.3], c: [5, -9, 4.2], h: [11, -12], legs: [[-8, -7, -13, -6], [6, -6, 10, -1], [-9, -7, -14, -4], [7, -6, 13, 0]] }, // reach: front lands
      { r: [-5, -10, 4.7], m: [0, -8, 4.7], c: [4, -6.5, 4.4], h: [9, -10], legs: [[-6, -7, -8, -4], [4, -4, 5, 0], [-7, -7, -7, -2], [5, -4, 8, 0]] }, // front takes the weight
      { r: [-4, -9.5, 4.8], m: [0, -10, 4.8], c: [3, -7, 4.4], h: [8, -10], legs: [[-5, -6, -3, -2], [3, -4, 2, 0], [-6, -6, -1, -1], [4, -4, 4, 0]] }, // fold
    ][k];
    return base({ ...G, tb: [G.r[0] - 4, G.r[1] - 1], tail: TAIL.stream, f: { ears: k === 2 || k === 3 ? 'flat' : 'back', eyes: 'open' } });
  },
  skid: () => base({ r: [-3, -5, 5], m: [0, -7, 5], c: [2, -9, 4.4], h: [2, -14], legs: [[-3, -3, 4, 0], [4, -6, 10, 0], [-4, -3, 1, 0], [5, -6, 12, 0]], tb: [-7, -6], tail: TAIL.bush, f: { ears: 'back', eyes: 'wide', mouth: 'grit' } }),
  // sliding on a smooth floor: sitting down, all four feet forward, very surprised
  slide: (t) => base({ r: [-4, -5, 5], m: [-3, -8, 5], c: [-1, -10, 4.5], h: [0, -16 + (Math.floor(t * 9) % 2)], legs: [[-1, -3, 8, -1], [2, -8, 9, -7], [-2, -2, 7, 0], [2, -7, 8, -4]], tb: [-8, -4], tail: TAIL.stream, f: { ears: 'plane', eyes: 'wide', mouth: 'o' } }),
  stalk: (t) => { const p = (t * 1.35) % 1, s = Math.sin(p * T); return base({ r: [-5.5, -6.2 - Math.max(0, s) * 0.8, 4.8], m: [-1, -4.6, 4.3], c: [3, -6.4 - Math.max(0, -s) * 1.6, 4.5], h: [9, -8], legs: lerpLegs(p, 4, 1, 1).map((l, i) => [i % 2 ? 4 : -6, -3, l[2], l[3]]), tb: [-10, -7], tail: TAIL.low, f: { ears: 'up', eyes: 'focus' } }); },
  crouch: () => base({ r: [-6, -5.4, 4.8], m: [-1, -4.8, 4.6], c: [4, -5, 4.2], h: [9, -8], legs: [[-6, -3, -4, 0], [4, -2, 6, 0], [-8, -3, -7, 0], [6, -2, 9, 0]], tb: [-10, -6], tail: TAIL.low, f: { eyes: 'focus' } }),
  // the wiggle: chin on the floor, bum in the air, and the bum decides when
  wiggle: (t) => { const s = [0, 1, 2, 1, 0, -1, -2, -1][Math.floor(t * 26) % 8]; return base({ r: [-5 + s, -9, 5.2], m: [0 + s * 0.4, -6.5, 4.4], c: [5, -4.4, 4], h: [10, -6], legs: [[-4 + s, -5, -3, 0], [5, -2, 10, 0], [-7 + s, -5, -7, 0], [7, -2, 12, 0]], tb: [-8 + s, -12], tail: [[-2 - s, -4], [-3 - s * 2, -8], [-1 - s * 3, -12], [2 - s * 3, -13]], f: { ears: 'tall', eyes: 'wide' } }); },
  jump: () => base({ r: [-5, -5, 4.7], m: [-1, -8.5, 4.6], c: [3, -11, 4.2], h: [8, -16], legs: [[-6, -3, -12, 1], [4, -9, 10, -11], [-7, -2, -10, 3], [5, -8, 12, -8]], tb: [-9, -4], tail: TAIL.low, f: { ears: 'back', eyes: 'open' } }),
  apex: () => base({ r: [-4, -8, 4.9], m: [0, -11, 4.8], c: [4, -8.5, 4.3], h: [8, -14], legs: [[-4, -5, -1, -3], [4, -6, 7, -4], [-5, -5, -4, -2], [5, -6, 9, -5]], tb: [-8, -9], tail: TAIL.stream, f: { ears: 'up' } }),
  // falling: every leg looks for the floor, and the cat is already the right way up
  fall: (t) => base({ r: [-5, -10, 4.6], m: [-1, -10.5, 4.6], c: [4, -9, 4.3], h: [8, -14], legs: [[-6, -7, -8, -2], [5, -6, 9, -1], [-7, -7, -11, -3 - (Math.floor(t * 14) % 2)], [6, -6, 12, -2 + (Math.floor(t * 14) % 2)]], tb: [-9, -12], tail: TAIL.high, f: { ears: 'tall', eyes: 'wide' } }),
  land: () => base({ r: [-6, -4.6, 5], m: [-1, -4.4, 4.8], c: [4, -4.6, 4.4], h: [8, -8], legs: [[-6, -2, -8, 0], [4, -2, 6, 0], [-8, -2, -11, 0], [6, -2, 11, 0]], tb: [-10, -6], tail: TAIL.high, f: { ears: 'plane', eyes: 'squeeze' } }),
  // the dive: a furry torpedo, two mittens first
  pounce: () => base({ r: [-5, -9, 4.9], m: [-1, -10, 4.8], c: [4, -9, 4.5], h: [8, -12], legs: [[-7, -8, -12, -10], [5, -6, 14, -4], [-8, -7, -12, -5], [6, -8, 15, -8]], tb: [-9, -11], tail: TAIL.stream, f: { ears: 'flat', eyes: 'wide', mouth: 'open' } }),
  swat0: () => base({ r: [-5, -6.5, 5], m: [-3, -9, 4.9], c: [0, -11, 4.4], h: [3, -17], legs: [[-6, -4, -5, 0], [2, -9, 7, -8], [-8, -4, -8, 0], [2, -10, 5, -19]], tb: [-9, -7], tail: TAIL.hook, f: { ears: 'up', eyes: 'focus' } }),
  swat1: () => base({ r: [-5, -6.5, 5], m: [-1, -8.5, 4.9], c: [3, -10, 4.4], h: [6, -15], legs: [[-6, -4, -5, 0], [4, -7, 5, 0], [-8, -4, -8, 0], [6, -10, 16, -10]], tb: [-9, -7], tail: TAIL.hook, f: { ears: 'back', eyes: 'focus' } }),
  swat2: () => base({ r: [-5, -6.5, 5], m: [-1, -7.5, 4.9], c: [3, -8.5, 4.4], h: [6, -13], legs: [[-6, -4, -5, 0], [4, -5, 4, 0], [-8, -4, -8, 0], [5, -7, 12, -3]], tb: [-9, -7], tail: TAIL.hook, f: { ears: 'up', eyes: 'half' } }),
  // the squeeze: a cat is a liquid
  squeeze: (t) => { const p = (t * 1.6) % 1, s = Math.sin(p * T); return base({ r: [-9 - s, -3.6, 3.3], m: [-1, -3.4, 3.1], c: [6 + s, -3.6, 3.2], h: [12 + s, -4], legs: [[-9, -2, -12 - s * 2, 0], [6, -2, 9 + s * 2, 0], [-10, -2, -10 + s * 2, 0], [7, -2, 7 - s * 2, 0]], tb: [-13 - s, -4], tail: [[-3, 1], [-7, 1], [-11, 2], [-14, 1]], f: { squash: true, ears: 'flat', eyes: Math.floor(t * 1.2) % 3 === 2 ? 'shut' : 'open' } }); },
  meow: (t) => base({ h: [5, -14], c: [3, -8, 4.6], f: { ears: 'back', eyes: 'shut', mouth: 'open', tilt: 0 }, tail: TAIL.high }),
  sit: (t) => sit(t, {}),
  sitblink: (t) => sit(t, { eyes: 'shut' }),
  // washing: lick the paw three times, then wipe the ear with it
  wash: (t) => { const u = t % 2.4, lick = u < 1.3, s = Math.floor(u * 6) % 2; return sit(t, { eyes: 'shut', mouth: lick && s ? 'tongue' : 'cat', ears: !lick && s ? 'twitch' : 'up' }, lick ? [3, -9, 6 + s, -11 - s] : [3, -9, 8 - s * 2, -17 + s * 3], lick ? [4, -15 + s] : [5, -14 + s], null, true); },
  loaf: (t) => { const b = Math.sin(t * 1.7) > 0.2 ? 0 : 0.5; return base({ r: [-5, -5, 5.2], m: [-1, -6.4 + b, 5.2], c: [4, -5, 5], h: [6, -11 + b * 2], legs: [], flat: true, tb: [-9, -3], tail: TAIL.wrap, front: true, f: { eyes: (t % 5) > 4.2 ? 'shut' : 'half' } }); },
  sleep: (t) => { const b = Math.sin(t * 1.3) > 0 ? 0.7 : 0; return base({ r: [-4, -5 - b * 0.5, 5.3], m: [0, -7 - b, 5.4], c: [4, -5, 5], h: [6, -5], legs: [], flat: true, tb: [-9, -4], tail: TAIL.curl, front: true, f: { eyes: 'shut', ears: Math.floor(t * 0.7) % 5 === 4 ? 'twitch' : 'up' } }); },
  climb: (t) => { const s = Math.floor(t * 9) % 2, k = s ? 1 : -1; return base({ back: true, r: [0, -5, 5.2], m: [k * 0.6, -9, 5], c: [0, -13, 4.4], h: [k * 0.5, -18], legs: [[-3, -4, -7, -1 - s * 3], [-2, -14, -7, -17 + s * 3], [3, -4, 5, -4 + s * 3], [2, -14, 5, -14 - s * 3]], tb: [0, -5], tail: TAIL.climb, f: { view: 'back', ears: 'up' } }); },
  // hanging by the claws: everybody finds out how long a cat is
  dangle: (t) => { const s = Math.sin(t * 7); return base({ r: [-2 - s, 4, 4.7], m: [-1, -3, 3.9], c: [0, -10, 4], h: [1, -16], legs: [[-3 - s, 6, -4 - s * 2, 12], [3, -12, 9, -20], [0 - s, 6, 1 - s, 13], [-3, -12, -8, -20]], tb: [-5 - s, 5], tail: TAIL.hang, f: { ears: 'plane', eyes: 'wide', mouth: 'grit' } }); },
  // a missed ledge: front claws hold, back legs run in the air
  scramble: (t) => { const s = Math.floor(t * 20) % 3; return base({ r: [-5, 5, 4.6], m: [-4, 0, 4.2], c: [-2, -5, 4.2], h: [0, -9], legs: [[-6, 7, [-9, -6, -3][s], 10], [0, -5, 6, 1], [-5, 7, [-3, -8, -6][s], 12], [1, -5, 8, 1]], tb: [-9, 5], tail: TAIL.hang, f: { ears: 'plane', eyes: 'wide', mouth: 'grit' } }); },
  // offended: back turned, one eye checking that you noticed
  offended: (t) => { const s = Math.floor(t * 5) % 4 === 0 ? -3 : 0; return sit(t, { ears: 'plane', eyes: 'flat', mouth: 'frown', view: 'far' }, null, [1, -15], [[-4, 3], [-8, 3], [-12, 2 + s], [-15, 1 + s * 1.5]]); },
  bonk: () => base({ r: [-3, -7, 5.2], m: [0, -9, 5.2], c: [2, -8, 4.8], h: [3, -14], legs: [[-5, -4, -11, -6], [3, -6, 9, -10], [-6, -4, -9, -1], [4, -5, 10, -4]], tb: [-7, -10], tail: TAIL.bush, f: { ears: 'plane', eyes: 'squeeze', mouth: 'o' } }),
  // a fright: straight up on four stiff legs, back like a bridge, tail like a bottle brush
  fright: (t) => { const s = Math.floor(t * 24) % 2; return base({ r: [-4, -10, 4.7], m: [0, -14 - s, 5], c: [4, -10, 4.5], h: [8, -14], legs: [[-5, -7, -8, 1], [4, -7, 7, 1], [-6, -7, -11, 0], [5, -7, 11, 0]], tb: [-7, -13], tail: [[-1, -5], [-1 - s, -10], [0 + s, -15], [0 - s, -20]], brush: true, f: { ears: 'flat', eyes: 'wide', mouth: 'o' } }); },
  // carried by the scruff: limp, and saying nothing about it
  carried: (t) => { const s = Math.sin(t * 3); return base({ r: [-1 + s, -4, 4.9], m: [0, -9, 4.4], c: [0, -13, 4.2], h: [1, -18], legs: [[-3 + s, -2, -4 + s, 3], [-1, -11, -5, -6], [1 + s, -2, 2 + s, 3], [2, -11, 5, -6]], tb: [-4 + s, -2], tail: [[-1, 4], [0, 7], [3, 9], [6, 8]], f: { ears: 'plane', eyes: 'flat', mouth: 'frown', view: 'front' } }); },
};
function sit(t, f, paw = null, h = null, tail = null, pawOver = false) {
  const b = Math.sin(t * 2) > 0 ? 0 : 1;
  return base({ r: [-3, -5.6, 5.9], m: [-3.4, -9, 5.6], c: [1, -10, 4.7], h: h || [3, -16 + b], legs: [null, [1, -7, 2, 0], [-3, -2, 0, 0], paw || [3, -7, 5, 0]], tb: [-7, -3], tail: tail || TAIL.wrap, pawOver, f });
}

// ------------------------------------------------------------------ the sprite
export class CatSprite {
  constructor() {
    this.px = new Pix(SW, SH); this.hp = new Pix(SW, SH);
    [this.canvas, this.g] = mk(SW, SH);
    this.tail = new Chain(TAIL.up.map((p) => p.slice()), { kRoot: 460, kTip: 130, dRoot: 24, dTip: 10, drag: 0.02 });
    this.blink = 2; this.ear = 3; this.light = [0, -1]; this.name = 'idle'; this.t = 0; this.time = 0;
  }
  flip() { this.tail.flip(); }
  /** Choose the drawing and let the soft parts chase it. vx in facing space. */
  sim(dt, name, t, vx, vy) {
    this.time += dt; this.name = name; this.t = t;
    const P = POSES[name](t), T0 = this.time;
    const lazy = name === 'sleep' || name === 'loaf' ? 0.25 : 1;
    this.tail.update(dt, P.tail, vx, vy, (i, f) => [Math.sin(T0 * 2.1 - i * 0.8) * 1.4 * f * lazy, Math.cos(T0 * 2.7 - i * 0.9) * 1.0 * f * lazy + (name === 'run' ? Math.sin(t * 15.7 - 1.2 - i * 1.25) * 4.4 * f : 0)]);
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.6 + Math.random() * 3.4;
    this.ear -= dt; if (this.ear < -0.16) this.ear = 2 + Math.random() * 4;
  }
  settle() { const P = POSES[this.name](this.t); this.tail.pts.forEach((p, i) => { p.x = P.tail[i][0]; p.y = P.tail[i][1]; p.vx = p.vy = 0; }); }
  /** tint: 'white' while invulnerable blinks (never a hurt look: it only shimmers) */
  compose({ over = null, pale = false } = {}) {
    const P = POSES[this.name](this.t), px = this.px.clear();
    const at = (p) => [AX + p[0], AY + p[1], p[2]], L = (l) => l && [AX + l[0], AY + l[1], AX + l[2], AY + l[3], l[4] || 0].map(Math.round);
    const tail = () => this._tail(px, AX + P.tb[0], AY + P.tb[1]);
    const f = { ...P.f, ...(over || {}) };
    if (!f.eyes || f.eyes === 'open') { if (this.blink < 0) f.eyes = 'shut'; }
    if (!f.ears || f.ears === 'up') { if (this.ear < 0) f.ears = 'twitch'; }
    const legs = P.legs.map((l) => L(l));
    if (!P.front) tail();
    if (legs[0]) leg(px, legs[0], true);
    if (legs[1]) leg(px, legs[1], true);
    body(px, at(P.r), at(P.m), at(P.c), { back: !!P.back });
    if (P.flat) { for (let y = AY; y < SH; y++) for (let x = 0; x < SW; x++) px.d[y * SW + x] = 0; for (let x = 0; x < SW; x++) if (px.has(x, AY - 1)) px.set(x, AY - 1, K.catDk); }
    if (legs[2]) leg(px, legs[2], false);
    if (legs[3] && !P.pawOver) leg(px, legs[3], false);
    // the head sits on its own keyline where it overlaps the body, with the collar between
    const hp = this.hp.clear(); head(hp, AX + P.h[0], AY + P.h[1], f);
    const hx = Math.round(AX + P.h[0]), hy = Math.round(AY + P.h[1]); this.where = [hx, hy, Math.round(AX + P.m[0]), Math.round(AY + P.m[1])]; const cx = AX + P.c[0], cy = AY + P.c[1];
    const d = Math.hypot(hx - cx, hy - cy) || 1, nx = (cx - hx) / d, ny = (cy - hy) / d;
    // collar: a short blue band just outside the head, on the neck side
    const deep = u32(K.catDeep);
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      if (hp.d[y * SW + x] || !px.d[y * SW + x]) continue;
      if (hp.get(x + 1, y) || hp.get(x - 1, y) || hp.get(x, y - 1) || hp.get(x, y + 1)) px.d[y * SW + x] = deep;
    }
    if (!f.squash) {
      const ux = -ny, uy = nx, k0 = P.f.view === 'back' ? 4 : 5;
      for (let s = -3.5; s <= 3.5; s += 0.5) for (let q = 0; q < 2; q++) {
        const x = Math.round(hx + nx * (k0 + q) + ux * s), y = Math.round(hy + ny * (k0 + q) + uy * s);
        if (px.has(x, y) && !hp.has(x, y)) px.set(x, y, q ? K.collarDk : K.collar);
      }
    }
    px.blit(hp, 0, 0);
    if (P.pawOver) { const [, , fx, fy] = legs[3], q = u32(K.catDeep); for (let j = -1; j < 4; j++) for (let i = -1; i < 4; i++) if (px.has(fx + i, fy - 3 + j) && (i < 0 || j < 0 || i > 2)) px.set(fx + i, fy - 3 + j, q); px.rect(fx, fy - 2, 3, 3, K.cream); px.rect(fx, fy, 3, 2, K.cat); }
    if (P.front) tail();
    if (P.f.view !== 'back' && !f.squash) { // the bell hangs under the chin
      const bx = Math.round(hx + (P.f.view === 'front' ? -1 : P.f.view === 'far' ? -2 : 1) ), by = hy + 4;
      const sw = Math.round(clamp(this.tail.pts[1].vx * 0.01, -1, 1));
      px.rect(bx + sw - 1, by, 4, 1, K.collar); px.rect(bx + sw, by + 1, 3, 2, K.bell); px.set(bx + sw + 1, by + 2, K.bellDk); px.set(bx + sw + 2, by + 1, K.bellDk);
    }
    px.rim(K.catLit, this.light[0], this.light[1], [u32(K.cat)]);
    if (pale) { const m = new Map([[u32(K.cat), u32(K.catLit)], [u32(K.catDk), u32(K.cat)], [u32(K.catLit), u32(K.cream)]]); for (let i = 0; i < px.d.length; i++) { const q = m.get(px.d[i]); if (q) px.d[i] = q; } }
    px.outline(BASE.ink);
    px.put(this.g);
    return this.canvas;
  }
  _tail(px, bx, by) {
    let x = bx, y = by, n = 0;
    const P = this.tail.pts, stamp = (qx, qy, last) => { const c = last ? K.cream : n % 5 < 2 ? K.catDk : K.cat; px.rect(Math.round(qx), Math.round(qy), 2, 2, c); };
    for (let i = 0; i < P.length; i++) {
      const tx = bx + P[i].x, ty = by + P[i].y, d = Math.max(1, Math.hypot(tx - x, ty - y)), steps = Math.ceil(d);
      for (let k = 1; k <= steps; k++) { stamp(x + ((tx - x) * k) / steps, y + ((ty - y) * k) / steps, i === P.length - 1 && k > steps - 2.5); n++; }
      x = tx; y = ty;
    }
  }
}
