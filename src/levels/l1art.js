// Level 1, painted: an empty house cut open like a doll's house. What is left is what nobody packed: faded squares
// where pictures hung, nails, dents in the floor, and a great deal of morning.
import { Pix, bayer, band, rng, noise1, clamp } from 'kit/pix.js';
import { u32 } from 'kit/color.js';
import { paintSky, paintClouds, layerWidth } from 'kit/layers.js';
import { foliage } from 'kit/paint.js';
import { PAL as C } from '../pal/l1.js';
export const ROAD = 134;
const VW = 320, VH = 180, lh = (H, f) => Math.ceil(VH + (H - VH) * f) + 2;
const ramp = (k) => [0, 1, 2, 3, 4].map((i) => C[k + i]);
export const PAPER = { mint: ramp('mint'), lem: ramp('lem'), rose: ramp('rose'), blue: ramp('blue'), aqua: ramp('aqua'), wall: ramp('wall') };
const PLUM = ramp('plum'), W = PAPER.wall;
// light and shade move a colour one step along its own ramp: the wallpaper stays wallpaper in the sun
const UP = new Map(), DOWN = new Map();
for (const r of [...Object.values(PAPER), PLUM, ramp('zinc'), [C.card0, C.card1, C.card2, C.card3], [C.wood0, C.wood1, C.wood2, C.wood3], [C.curt0, C.curt1, C.curt2, C.curt3]]) r.forEach((c, i) => { if (i) UP.set(u32(c), u32(r[i - 1])); if (i < r.length - 1) DOWN.set(u32(c), u32(r[i + 1])); });
export function relight(px, x0, y0, x1, y1, f, map = UP) { for (let y = Math.max(0, y0); y < Math.min(px.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(px.w, x1); x++) { const k = f(x, y); if (k <= 0) continue; const i = y * px.w + x, q = map.get(px.d[i]); if (q && k > bayer(x, y)) px.d[i] = q; } }

// ------------------------------------------------------------------ outside
export const sky = (H) => paintSky(VW, lh(H, 0), [C.sky0, C.sky1, C.sky2, C.sky3, C.sky4], [[0, 0], [30, 1], [62, 2], [96, 3], [132, 4], [999, 4]]);
export const clouds = () => paintClouds(480, 96, [[70, 46, 40, 9], [220, 36, 30, 8], [360, 54, 44, 10], [450, 40, 18, 6]], { body: C.cloud, lit: C.cloudSh, top: C.cloudLit }, 4).toCanvas();
export function town(Wd, H) { // rooftops across the street, still half asleep
  const f = 0.08, w = layerWidth(VW, Wd, f), h = lh(H, f), px = new Pix(w, h), r = rng(3);
  for (let row = 0; row < 3; row++) for (let x = -6; x < w; ) { const bw = 16 + Math.floor(r() * 18), y = 96 + row * 20 + Math.floor(r() * 12); const [a, b, c] = [[C.far0, C.far1, C.far1], [C.far0, C.far1, C.far2], [C.far1, C.far2, C.far2]][row]; px.rect(x, y, bw, h - y, a); px.rect(x + Math.round(bw * 0.62), y, Math.ceil(bw * 0.38), h - y, b); for (let k = 0; k < 6; k++) px.rect(x - 1 + k, y - 1 - k, Math.max(1, bw + 2 - k * 2), 1, c); if (r() < 0.5) px.rect(x + 4, y - 9, 3, 6, b); for (let j = y + 5; j < y + 40; j += 9) for (let i = x + 3; i < x + bw - 3; i += 6) if (r() < 0.6) px.rect(i, j, 2, 4, c); x += bw + Math.floor(r() * 5); }
  for (let x = 0; x < w; x++) { px.rect(x, ROAD, 1, 5, C.lem0); px.set(x, ROAD + 5, C.far2); const a = ((x % 26) - 13) / 11; if (Math.abs(a) > 1) px.rect(x, ROAD + 6, 1, 40, C.lem1); else px.rect(x, ROAD + 6, 1, Math.round(5 - Math.sqrt(1 - a * a) * 5), C.lem1); if (x % 26 === 0) px.rect(x, ROAD + 6, 1, 40, C.far1); }
  return px.toCanvas();
}
export function garden(Wd, H) { const f = 0.3, w = layerWidth(VW, Wd, f), h = lh(H, f), px = new Pix(w, h), r = rng(9); for (let x = 6; x < w; x += 26 + r() * 34) { const y = 108 + r() * 26, q = 15 + r() * 10; px.rect(Math.round(x) - 1, Math.round(y), 3, 80, C.wood3); foliage(px, Math.round(x), Math.round(y), q, [C.tree0, C.tree1, C.tree2, C.tree3], r); } for (let x = 0; x < w; x++) { const y = 158 + Math.round(Math.sin(x / 13) * 3 + Math.sin(x / 5) * 1.5); px.rect(x, y, 1, h - y, C.tree2); px.set(x, y, C.tree0); px.set(x, y + 1, C.tree1); if (x % 7 === 0) px.set(x, y + 5, C.tree1); } return px.toCanvas(); }

// ------------------------------------------------------------------ rooms
/** Wallpaper with a hand in it: the pattern is stamped on a slightly lazy grid. */
function paper(px, x0, y0, x1, y1, P, kind, seed) {
  const r = rng(seed); px.rect(x0, y0, x1 - x0, y1 - y0, P[1]);
  if (kind === 'stripe') for (let x = x0 + 5; x < x1; x += 14) { px.rect(x, y0, 6, y1 - y0, P[0]); px.vline(x + 9, y0, y1 - y0, P[2]); }
  else if (kind === 'leaf') for (let j = 0, y = y0 + 8; y < y1; y += 13, j++) for (let x = x0 + 6 + (j % 2) * 10; x < x1 - 4; x += 20) { const q = Math.floor(r() * 2); px.set(x, y + q, P[2]); px.set(x + 1, y - 1 + q, P[2]); px.set(x + 2, y - 2 + q, P[2]); px.rect(x - 2, y - 2 + q, 2, 2, P[0]); px.rect(x + 3, y + q, 2, 2, P[0]); }
  else if (kind === 'dot') for (let j = 0, y = y0 + 6; y < y1; y += 10, j++) for (let x = x0 + 5 + (j % 2) * 8; x < x1 - 2; x += 16) { px.rect(x, y, 2, 2, P[0]); px.set(x + 1, y + 1, P[2]); }
  else if (kind === 'star') for (let j = 0, y = y0 + 10; y < y1; y += 17, j++) for (let x = x0 + 9 + (j % 2) * 13 + Math.floor(r() * 3); x < x1 - 5; x += 27) { if (r() < 0.3) { px.rect(x - 3, y, 8, 3, P[0]); px.rect(x - 1, y - 2, 4, 2, P[0]); } else { px.rect(x, y - 1, 1, 3, P[0]); px.rect(x - 1, y, 3, 1, P[0]); } }
  else if (kind === 'tile') { for (let y = y0; y < y1; y += 9) px.hline(x0, y, x1 - x0, P[2]); for (let j = 0, y = y0; y < y1; y += 9, j++) for (let x = x0 + (j % 2) * 5; x < x1; x += 10) px.vline(x, y, 9, P[2]); for (let k = 0; k < (x1 - x0) / 7; k++) { const x = x0 + Math.floor((r() * (x1 - x0)) / 10) * 10, y = y0 + Math.floor((r() * (y1 - y0)) / 9) * 9; for (let j = 1; j < 9; j++) for (let i = 1; i < 10; i++) if (px.get(x + i, y + j) === u32(P[1])) px.set(x + i, y + j, P[0]); } }
}
/** A room: paper, a panelled skirting, a cornice, shade in the corners. */
export function room(px, x0, x1, yc, yf, P, kind, seed, o = {}) {
  paper(px, x0, yc, x1, yf, P, kind, seed); const d = o.dado ?? 24;
  if (d) { const y = yf - d; px.rect(x0, y, x1 - x0, d, W[1]); px.rect(x0, y, x1 - x0, 2, W[0]); px.rect(x0, y + 2, x1 - x0, 1, W[3]); const r = rng(seed + 1); for (let x = x0 + 6; x < x1 - 10; ) { const w = 20 + Math.floor(r() * 12); if (x + w < x1 - 3) { px.rect(x, y + 6, w, d - 14, W[2]); px.rect(x + 1, y + 7, w - 1, d - 15, W[1]); px.hline(x + 1, y + d - 9, w, W[0]); } x += w + 6; } }
  px.rect(x0, yf - 5, x1 - x0, 5, W[0]); px.rect(x0, yf - 6, x1 - x0, 1, W[2]); px.rect(x0, yf - 1, x1 - x0, 1, W[3]);
  px.rect(x0, yc, x1 - x0, 3, W[1]); px.rect(x0, yc + 3, x1 - x0, 1, W[3]); px.rect(x0, yc + 4, x1 - x0, 2, P[2]);
  relight(px, x0, yc + 6, x1, yc + 30, (x, y) => 0.9 - (y - yc - 6) / 22, DOWN); // the ceiling keeps the light off the top of the wall
  relight(px, x0, yc + 6, x1, yc + 22, (x, y) => 0.8 - (y - yc - 6) / 16, DOWN); for (const s of [0, 1]) relight(px, s ? x1 - 34 : x0, yc + 6, s ? x1 : x0 + 34, yf, (x, y) => 0.75 - (s ? x1 - x : x - x0) / 34 - (y - yc) / 400, DOWN); // corners
  relight(px, x0, yc + 6, x0 + 16, yf, (x) => 0.95 - (x - x0) / 14, DOWN); relight(px, x1 - 16, yc + 6, x1, yf, (x) => 0.95 - (x1 - x) / 14, DOWN);
}
/** Where a picture used to hang. The paper behind it never saw the sun, and there is still a nail. */
export function ghost(px, x, y, w, h, P) { px.rect(x, y, w, h, P[2]); px.rect(x + 1, y + 1, w - 2, h - 2, P[1]); relight(px, x + 1, y + 1, x + w - 1, y + h - 1, () => 0.42, DOWN); px.set(x + (w >> 1), y - 4, C.wall4); px.set(x + (w >> 1), y - 3, W[3]); px.line(x + (w >> 1), y - 3, x + 2, y, P[2]); px.line(x + (w >> 1), y - 3, x + w - 3, y, P[2]); }
/** A bare window: a white frame round a hole in the wall. The city goes by behind it. */
export function pane(px, x, y, w, h, o = {}) {
  px.rect(x - 4, y - 5, w + 8, h + 9, W[2]); px.rect(x - 3, y - 4, w + 6, h + 7, W[0]); px.rect(x - 1, y - 1, w + 2, h + 2, W[3]);
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px.d[j * px.w + i] = 0;
  const cx = x + (w >> 1), cy = y + Math.round(h * 0.42); px.rect(cx - 1, y, 3, h, W[0]); px.rect(cx + 1, y, 1, h, W[2]); px.rect(x, cy, w, 3, W[0]); px.rect(x, cy + 2, w, 1, W[2]); if (h > 80) { const q = y + Math.round(h * 0.72); px.rect(x, q, w, 3, W[0]); px.rect(x, q + 2, w, 1, W[2]); }
  px.rect(x - 7, y + h + 3, w + 14, 3, W[0]); px.rect(x - 7, y + h + 6, w + 14, 1, W[3]); px.rect(x - 6, y + h + 7, w + 12, 2, W[2]);
  if (!o.quiet) for (const [a, b] of [[3, 0], [w - 9, h * 0.5]]) for (let k = 0; k < 7; k++) { const i = x + a + 6 - k, j = Math.round(y + b + 4 + k); if (!px.get(i, j)) px.set(i, j, C.cloudLit); }
}
/** A morning beam: from the window down to the right, over the wall and along the floor. */
const PLASTER = new Set(['mint', 'lem', 'rose', 'blue', 'aqua'].flatMap((k) => PAPER[k].slice(0, 3)).map(u32));
export const beams = [];
/** The same picture with the light taken back out, for the shadows of leaves to be cut from. */
export function shade(px) { const q = new Pix(px.w, px.h); q.d.set(px.d); for (const b of beams) relight(q, Math.round(b.x - 4), b.y, Math.round(b.x + b.w + (b.yf - b.y) * 0.62) + 12, b.yf + 2, () => 1, DOWN); for (let i = 0; i < q.d.length; i++) if (!PLASTER.has(px.d[i])) q.d[i] = 0; return q.toCanvas(); }
export function beam(px, x, y, w, h, yf, slant = 0.62) {
  beams.push({ x, y, w, h, yf });
  const X0 = (j) => x + (j - y) * slant, len = yf - y;
  relight(px, x, y, x + w + Math.ceil(len * slant) + 40, yf, (i, j) => { const a = X0(j); if (i < a || i > a + w) return 0; if (j < y + h && i < x + w + 5 && i > x - 5) return 0; const e = Math.min(i - a, a + w - i) / 5, m = Math.abs(i - a - w / 2) < 1.6 ? 0.15 : 1; return clamp(e, 0.3, 1) * m * 0.92; });
  const f0 = X0(yf); relight(px, Math.round(f0) - 2, yf, Math.round(f0 + w) + 12, yf + 14, (i, j) => { const a = f0 + (j - yf) * 0.8; return i > a && i < a + w && Math.abs(i - a - w / 2) > 1.5 ? 1 : 0; });
}
export function boards(px, x0, x1, y, h, seed, o = {}) { // a floor seen from the side: its worn edge, then the ends of the boards
  const r = rng(seed); px.rect(x0, y, x1 - x0, h, PLUM[2]); px.rect(x0, y, x1 - x0, 2, o.wax ? C.plum0 : PLUM[1]); if (o.wax) { for (let x = x0 + 4; x < x1 - 8; x += 18 + Math.floor(r() * 24)) px.rect(x, y, 6 + Math.floor(r() * 8), 1, W[0]); }
  px.rect(x0, y + 2, x1 - x0, 1, PLUM[1]); for (let x = x0; x < x1; ) { const w = 9 + Math.floor(r() * 9); px.vline(x, y + 3, h - 3, PLUM[3]); if (r() < 0.5) px.hline(x + 3, y + 5 + Math.floor(r() * Math.max(1, h - 8)), 4, PLUM[1]); if (r() < 0.25) px.rect(x + 1, y + 3, w - 1, h - 4, PLUM[1]); x += w; } px.rect(x0, y + h - 1, x1 - x0, 1, PLUM[4]);
}
export function tiles(px, x0, x1, y, h, P) { px.rect(x0, y, x1 - x0, h, P[2]); px.rect(x0, y, x1 - x0, 2, P[0]); px.hline(x0, y + 2, x1 - x0, P[1]); for (let x = x0, k = 0; x < x1; x += 10, k++) { px.rect(x, y + 3, 10, h - 4, k % 2 ? P[1] : W[0]); px.vline(x, y + 2, h - 2, P[3]); } px.rect(x0, y + h - 1, x1 - x0, 1, P[4]); }
/** The wall between two rooms, with a door-high way through. */
export function wall(px, x, yc, yf, head, w = 8) { px.rect(x, yc, w, head - yc, W[1]); px.rect(x, yc, 1, head - yc, W[3]); px.rect(x + w - 1, yc, 1, head - yc, W[3]); px.rect(x + 1, yc, 2, head - yc, W[0]); px.rect(x - 4, head - 4, w + 8, 5, W[0]); px.rect(x - 4, head, w + 8, 1, W[3]); px.rect(x - 4, head - 5, w + 8, 1, W[2]); for (const q of [x - 4, x + w + 1]) { px.rect(q, head, 3, yf - head, W[1]); px.rect(q, head, 1, yf - head, W[3]); px.rect(q + 1, head, 1, yf - head, W[0]); } }
export function crate(px, x, y, w, h, o = {}) { // a removal box: tape, a scribble, one soft corner
  px.rect(x, y, w, h, C.card1); px.rect(x, y, w, 2, C.card0); px.rect(x + w - 4, y + 2, 4, h - 2, C.card2); px.rect(x, y + h - 2, w, 2, C.card2); px.rect(x, y, 1, h, C.card3); px.rect(x + w - 1, y, 1, h, C.card3); px.hline(x, y, w, C.card0); px.rect(x, y + h - 1, w, 1, C.card3);
  const c = x + (w >> 1); px.rect(c - 2, y, 5, h > 26 ? 9 : 6, C.tape); px.hline(c - 2, y + (h > 26 ? 9 : 6), 5, C.card2); if (o.mark === 'house') { const mx = x + 5, my = y + h - 13; for (let k = 0; k < 5; k++) px.hline(mx + 4 - k, my + k, 1 + k * 2, C.card3); px.rect(mx + 1, my + 5, 7, 5, C.card3); px.rect(mx + 3, my + 7, 2, 3, C.card1); } else if (o.mark === 'arrows') for (const a of [x + 5, x + 11]) { px.vline(a + 1, y + h - 11, 7, C.card3); px.hline(a, y + h - 10, 3, C.card3); } else if (w > 18) { px.hline(x + 4, y + h - 8, w - 14, C.card2); px.hline(x + 4, y + h - 6, w - 18, C.card2); }
}
export function shelf(px, x, y, w) { px.rect(x, y, w, 4, C.wood1); px.rect(x, y, w, 1, C.wood0); px.rect(x, y + 3, w, 1, C.wood3); for (const q of [x + 6, x + w - 9]) { px.rect(q, y + 4, 3, 7, C.wood2); px.set(q + (q < x + w / 2 ? 2 : 0), y + 11, C.wood3); px.rect(q, y + 4, 1, 7, C.wood1); } for (let i = x + 1; i < x + w - 1; i++) if (px.has(i, y + 4) && bayer(i, 1) < 0.7) { const q = DOWN.get(px.get(i, y + 5)); if (q) px.set(i, y + 5, q); } }
/** A curtain nobody took down. Long folds, hooks, a chewed hem: claws like it. */
export function cloth(w, h, K, seed) { const p = new Pix(w, h + 6); curtain(p, 0, 2, w, h, K, seed); return p.toCanvas(); }
export function curtain(px, x, y, w, h, K = [C.curt0, C.curt1, C.curt2, C.curt3], seed = 1) { const r = rng(seed); for (let i = 0; i < w; i++) { const u = (i / w) * 5.2 + 0.4, s = Math.sin(u * Math.PI), c = s > 0.55 ? K[0] : s > -0.1 ? K[1] : s > -0.7 ? K[2] : K[3], b = Math.round(Math.sin(u * 3.1) * 1.4); px.rect(x + i, y, 1, h + b, c); px.set(x + i, y + h + b - 1, K[3]); if (i % 4 === 1) px.rect(x + i, y - 2, 1, 2, C.wood3); } for (let j = y + 10; j < y + h - 8; j += 16) px.hline(x + 1 + Math.floor(r() * 3), j + Math.floor(r() * 5), w - 4, K[2]); px.rect(x, y, w, 2, K[2]); }
export function rod(px, x, y, w) { px.rect(x, y, w, 3, C.wood1); px.rect(x, y, w, 1, C.wood0); px.rect(x, y + 2, w, 1, C.wood3); px.rect(x - 3, y - 1, 4, 5, C.wood1); px.rect(x + w - 1, y - 1, 4, 5, C.wood1); px.rect(x - 3, y + 3, 4, 1, C.wood3); px.rect(x + w - 1, y + 3, 4, 1, C.wood3); }
export function lampcord(px, x, y, n) { px.rect(x - 4, y, 9, 2, W[2]); px.vline(x, y + 2, n, C.wall4); px.rect(x - 2, y + n + 2, 5, 4, C.wall3); px.disc(x, y + n + 9, 4.2, C.wall3); px.disc(x, y + n + 9, 3.2, W[0]); px.set(x - 1, y + n + 8, C.lem0); }
/** Stairs in a removal-empty house: white risers, plum treads, a rail with one spindle missing. */
export function stairs(px, x0, y0, x1, y1) {
  const n = Math.round((y0 - y1) / 9.8), sw = (x1 - x0) / n, sh = (y0 - y1) / n;
  for (let k = 0; k < n; k++) { const x = Math.round(x0 + k * sw), y = Math.round(y0 - (k + 1) * sh + sh * 0.5), e = Math.round(x0 + (k + 1) * sw); px.rect(x, y, e - x + 1, 14, W[1]); px.rect(x, y + 3, 1, 10, W[3]); px.rect(x - 1, y, e - x + 3, 3, PLUM[1]); px.rect(x - 1, y, e - x + 3, 1, C.plum0); px.rect(x - 1, y + 2, e - x + 3, 1, PLUM[3]); }
  for (let x = Math.round(x0); x < x1; x++) { const y = Math.round(y0 - ((x - x0) / (x1 - x0)) * (y0 - y1)) + 14; px.rect(x, y, 1, 3, W[2]); px.set(x, y + 3, W[3]); }
  relight(px, Math.round(x0), Math.round(y1), Math.round(x1), Math.round(y0) + 30, (x, y) => (y > y0 - ((x - x0) / (x1 - x0)) * (y0 - y1) + 17 ? 0.8 - (y - (y0 - ((x - x0) / (x1 - x0)) * (y0 - y1))) / 90 : 0), DOWN);
  for (let k = 0; k < n; k += 1) { if (k === 4) continue; const x = Math.round(x0 + (k + 0.5) * sw), y = Math.round(y0 - (k + 1) * sh + 4); px.rect(x, y - 30, 2, 29, W[0]); px.rect(x + 1, y - 30, 1, 29, W[2]); }
  for (let x = Math.round(x0); x < x1 + 4; x++) { const y = Math.round(y0 - ((x - x0) / (x1 - x0)) * (y0 - y1)) - 32; px.rect(x, y, 1, 3, C.wood1); px.set(x, y, C.wood0); px.set(x, y + 3, C.wood3); } px.rect(Math.round(x0) - 4, Math.round(y0) - 40, 5, 42, W[0]); px.rect(Math.round(x0), Math.round(y0) - 40, 1, 42, W[3]); px.disc(Math.round(x0) - 2, Math.round(y0) - 43, 3.4, C.wood1); px.set(Math.round(x0) - 3, Math.round(y0) - 45, C.wood0);
}
export function bath(px, x0, x1, y, yf) { // a tub on lion feet, still full: somebody was in a hurry
  const H = yf - y - 5, in_ = (v) => Math.round(13 * Math.pow(v, 2.4)); // straight at the rim, round underneath
  for (let j = 0; j < H; j++) { const v = j / H, a = x0 + in_(v), b = x1 - in_(v), n = b - a; for (let x = a; x < b; x++) { const u = (x - a) / n, s = 0.25 + v * 1.7 + Math.max(0, u - 0.62) * 3 + Math.max(0, 0.05 - u) * 14 - (u > 0.1 && u < 0.2 ? 0.7 : 0), k = clamp(Math.floor(s) + (band(s % 1, x, y + j) ? 1 : 0), 0, 3); px.set(x, y + j, W[k]); } px.set(a, y + j, W[3]); px.set(b - 1, y + j, W[3]); }
  for (let x = x0 + 3; x < x1 - 3; x++) { px.set(x, y + 13, C.aqua1); px.set(x, y + 14, C.aqua2); if ((x - x0) % 9 === 4) px.rect(x - 1, y + 9, 3, 3, C.aqua1); } px.rect(x0 + in_(1), yf - 6, x1 - x0 - 2 * in_(1), 1, W[3]);
  px.rect(x0 - 4, y - 4, x1 - x0 + 8, 6, W[0]); px.rect(x0 - 4, y, x1 - x0 + 8, 2, W[1]); px.rect(x0 - 3, y + 2, x1 - x0 + 6, 1, W[3]); for (const q of [x0 - 5, x1 + 4]) { px.rect(q, y - 3, 1, 4, W[3]); } px.rect(x0 - 4, y - 4, 1, 1, W[2]); px.rect(x1 + 3, y - 4, 1, 1, W[2]);
  for (const [q, d] of [[x0 + 15, -1], [x1 - 16, 1]]) { px.poly([[q - 4, yf - 9], [q + 5, yf - 9], [q + 3 + d * 2, yf - 1], [q - 2 + d * 2, yf - 1]], C.brass1); px.rect(q - 3 + d * 3, yf - 3, 7, 3, C.brass1); px.rect(q - 3 + d * 3, yf - 3, 7, 1, C.brass0); px.rect(q - 3, yf - 8, 3, 1, C.brass0); }
}
export function loo(px, x, yf) { // the other white thing
  px.rect(x + 17, yf - 54, 14, 21, W[0]); px.rect(x + 27, yf - 52, 4, 19, W[1]); px.rect(x + 16, yf - 57, 16, 4, W[0]); px.rect(x + 16, yf - 54, 16, 1, W[2]); px.rect(x + 14, yf - 51, 4, 2, C.brass1); px.rect(x + 14, yf - 51, 4, 1, C.brass0); px.rect(x + 20, yf - 34, 9, 8, W[1]);
  for (let j = 0; j < 16; j++) { const a = x + Math.round(9 * Math.pow(j / 16, 1.6)), b = x + 28 - Math.round(j * 0.32); for (let q = a; q < b; q++) px.set(q, yf - 26 + j, q > b - 6 || j > 11 ? W[2] : q < a + 1 ? W[3] : q > b - 11 ? W[1] : W[0]); } px.rect(x + 9, yf - 10, 15, 10, W[1]); px.rect(x + 18, yf - 10, 6, 10, W[2]); px.rect(x + 7, yf - 3, 19, 3, W[0]); px.rect(x + 7, yf - 1, 19, 1, W[3]);
  px.rect(x - 2, yf - 29, 29, 3, C.wood1); px.rect(x - 2, yf - 29, 29, 1, C.wood0); px.rect(x - 1, yf - 26, 27, 1, C.wood3);
}
export function jars(px, x, y, n, seed) { const r = rng(seed); for (let k = 0; k < n; k++) { const h = 8 + Math.floor(r() * 5), c = [[C.curt1, C.curt2], [C.potTeal, C.potTeal2], [C.potLem, C.potLem2], [C.blue2, C.blue3]][Math.floor(r() * 4)], q = x + k * 11; px.rect(q, y - h, 8, h, W[0]); px.rect(q + 1, y - h + 4, 6, h - 5, c[0]); px.rect(q + 5, y - h + 4, 2, h - 5, c[1]); px.rect(q, y - h - 2, 8, 3, C.zinc2); px.rect(q, y - h - 2, 8, 1, C.zinc0); px.rect(q, y - 1, 8, 1, W[3]); } }
/** Under the floor: joists, a pipe, the dark that is not quite dark. */
export function cellar(px, x0, x1, y0, y1) { px.rect(x0, y0, x1 - x0, y1 - y0, PLUM[4]); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (band(clamp(1 - (y - y0) / 34, 0, 1), x, y)) px.set(x, y, PLUM[3]); for (let x = x0 + 8; x < x1; x += 34) { px.rect(x, y0, 8, 9, PLUM[3]); px.rect(x, y0, 8, 1, PLUM[2]); px.rect(x + 7, y0, 1, 9, PLUM[4]); } px.rect(x0, y0 + 20, x1 - x0, 4, C.zinc3); px.rect(x0, y0 + 20, x1 - x0, 1, C.zinc1); px.rect(x0, y0 + 23, x1 - x0, 1, C.zinc4); for (let x = x0 + 21; x < x1; x += 47) { px.rect(x, y0 + 19, 5, 6, C.zinc2); px.rect(x, y0 + 19, 5, 1, C.zinc0); } }
/** Close to the eye: what the movers left by the door, soft and dark at the edges of the picture. */
export function front(Wd, H, spots) {
  const w = Math.ceil(VW + (Wd - VW) * 1.55) + 4, h = VH + 60, px = new Pix(w, h), D = [C.plum3, C.plum4, C.curt3];
  for (const [wx, k] of spots) { const x = Math.round(wx * 1.55 - 88), b = h; if (k === 'box') { px.rect(x, b - 58, 64, 58, D[1]); px.rect(x, b - 58, 64, 3, D[0]); px.poly([[x, b - 58], [x - 14, b - 72], [x + 14, b - 74], [x + 30, b - 58]], D[0]); px.rect(x + 28, b - 58, 9, 20, D[2]); } else if (k === 'lamp') { px.rect(x, 0, 2, 26, D[1]); px.poly([[x - 9, 26], [x + 11, 26], [x + 19, 42], [x - 17, 42]], D[0]); px.rect(x - 17, 41, 36, 2, D[1]); } else if (k === 'plant') { const r = rng(wx); for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.26, n = 34 + r() * 22; for (let q = 0; q < n; q++) { const X = x + Math.cos(a) * q, Y = b - 24 + Math.sin(a) * q + (q * q) / 110; px.rect(Math.round(X) - 1, Math.round(Y), 4, 3, i % 2 ? C.leaf4 : C.tree3); } } px.rect(x - 15, b - 28, 30, 28, D[2]); px.rect(x - 17, b - 32, 34, 6, C.curt2); } else if (k === 'rail') for (let i = 0; i < 5; i++) { px.rect(x + i * 20, b - 50, 6, 50, D[1]); px.rect(x + i * 20, b - 50, 2, 50, D[0]); if (!i) px.rect(x - 6, b - 56, 100, 8, D[0]); } }
  return px.toCanvas();
}
void noise1; void band;
