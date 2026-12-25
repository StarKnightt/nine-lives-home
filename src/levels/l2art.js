// Level 2, painted once at load: a hill town at noon, a viaduct, middle roofs, a cool back row, and the
// houses you run on. Sun straight overhead: tops are lit, every eave throws a short lilac shadow down.
import { Pix, bayer, band, rng, noise1, clamp } from 'kit/pix.js';
import { paintSky, paintClouds, layerWidth } from 'kit/layers.js';
import { foliage } from 'kit/paint.js';
import { PAL as C } from '../pal/l2.js';

export const VW = 320, VH = 180;
const lh = (H, f) => Math.ceil(VH + (H - VH) * f) + 2;
export const WALLS = { white: [C.wall0, C.wall1, C.wall2, C.wall3], mint: [C.mint0, C.mint1, C.mint2, C.mint3], lemon: [C.lem0, C.lem1, C.lem2, C.lem3], pink: [C.pink0, C.pink1, C.pink2, C.pink3] };
const ROSE = [C.tile0, C.tile1, C.tile2, C.tile3, C.tile4], ZINC = [C.zinc0, C.zinc1, C.zinc2, C.zinc3, C.zinc4];

// ------------------------------------------------------------------ far away
export function sky(H) { return paintSky(VW, lh(H, 0), [C.sky0, C.sky1, C.sky2, C.sky3, C.sky4, C.sky5], [[0, 0], [16, 0], [44, 1], [76, 2], [104, 3], [132, 4], [156, 5], [999, 5]]); }
export function clouds() {
  const px = new Pix(480, 120), far = new Pix(480, 120);
  const c = { body: C.cloud, lit: C.cloudSh, top: C.cloudLit };
  px.blit(paintClouds(480, 120, [[60, 66, 46, 15], [104, 74, 30, 9]], c, 5), 0, 0);
  px.blit(paintClouds(480, 120, [[300, 40, 34, 10], [336, 47, 24, 7]], c, 11), 0, 0);
  px.blit(paintClouds(480, 120, [[424, 84, 30, 8]], c, 3), 0, 0);
  px.blit(paintClouds(480, 120, [[258, 20, 20, 5]], c, 8), 0, 0);
  const src = px.clone(); for (let y = 1; y < 120; y++) for (let x = 0; x < 480; x++) if (src.has(x, y) && src.get(x, y - 1) && src.get(x, y - 2) && px.d[y * 480 + x] === src.d[y * 480 + x] && isLit(src, x, y)) px.set(x, y, C.cloud); // no highlights left hanging inside the cloud
  far.blit(paintClouds(480, 120, [[70, 96, 26, 5], [104, 100, 18, 4]], c, 21), 0, 0); far.blit(paintClouds(480, 120, [[236, 78, 20, 4]], c, 24), 0, 0); far.blit(paintClouds(480, 120, [[372, 92, 30, 5], [404, 97, 16, 3]], c, 27), 0, 0);
  return [px.toCanvas(), far.toCanvas()];
}
/** A little house for the distance: lit front, shaded side, a roof line. */
function hut(px, x, y, w, h, c, r) {
  px.rect(x, y, w, h, c.face); px.rect(x, y, Math.max(2, Math.round(w * 0.6)), h, c.lit); px.rect(x - 1, y - 1, w + 2, 1, c.roof);
  if (h > 5 && r() < 0.8) for (let i = x + 1; i < x + w - 1; i += 2 + Math.floor(r() * 3)) if (r() < 0.6) px.set(i, y + 2 + Math.floor(r() * (h - 4)), c.win);
}
export function hill(W, H) {
  const f = 0.05, w = layerWidth(VW, W, f), h = lh(H, f), px = new Pix(w, h), r = rng(21), n = noise1(8);
  const top = (x) => 150 - 82 * Math.exp(-(((x - 196) / 92) ** 2)) - 22 * Math.exp(-(((x - 352) / 60) ** 2)) - 16 * Math.exp(-(((x - 20) / 50) ** 2)) - n(x / 14) * 5;
  for (let x = 0; x < w; x++) for (let y = Math.round(top(x)); y < h; y++) px.set(x, y, band(clamp((y - top(x)) / 60, 0, 1), x, y) ? C.far1 : C.far2);
  const c = { lit: C.far0, face: C.far1, roof: C.farRoof, win: C.far2 }, c2 = { lit: C.far1, face: C.far2, roof: C.farRoof2, win: C.farRoof2 };
  for (let row = 0; row < 15; row++) for (let x = Math.floor(r() * 8); x < w; ) {
    const bw = 5 + Math.floor(r() * 8), y = Math.round(top(x + bw / 2) + row * 5.4 + r() * 3 - 3);
    // the town grows in five quarters, with a stair street and trees between them
    const quarter = Math.sin((x - 14 + row * 3.2) * 0.083 + Math.sin(row * 0.55) * 0.7), gap = quarter > 0.86, green = quarter > 0.5 && quarter < 0.8 && r() < 0.42;
    if (y < 158 && !gap) { if (green) { const q = 2 + Math.floor(r() * 2); px.disc(x + 3, y + 4, q + 0.6, C.farDome); px.disc(x + 2, y + 3, q - 0.6, C.far0); px.vline(x + 3, y + 5, 3, C.farRoof2); } else { const tall = quarter < -0.6; hut(px, x, y - (tall ? 3 : 0), bw + (tall ? 2 : 0), 6 + Math.floor(r() * 5) + (tall ? 4 : 0), quarter > 0 === r() < 0.8 ? c : c2, r); if (tall && r() < 0.5) for (let k = 0; k < 3; k++) px.rect(x + k, y - 4 - k, bw + 2 - k * 2, 1, C.farRoof2); } }
    else if (y < 158 && row % 2) px.rect(x, y + 3, 4, 1, C.cloudLit);
    x += gap ? 5 : bw + (r() < 0.25 ? 2 + Math.floor(r() * 4) : 0);
  }
  hillPlan(px, top, r, c, c2, w);
  // the cathedral on the summit: a dome and a tall bell tower beside it
  const cx = 190, cy = Math.round(top(190));
  px.rect(cx - 14, cy - 8, 28, 14, C.far1); px.rect(cx - 14, cy - 8, 15, 14, C.far0);
  for (let y = -13; y <= 0; y++) for (let x = -12; x <= 12; x++) if ((x / 12) ** 2 + (y / 13) ** 2 <= 1) px.set(cx + x, cy - 9 + y, x < 2 ? C.farDome : C.far2);
  for (const q of [-7, -1, 5]) for (let y = -11; y < 0; y++) if (Math.abs(q) / 12 < Math.sqrt(1 - (y / 13) ** 2)) px.set(cx + q, cy - 9 + y, C.far1);
  px.rect(cx - 2, cy - 27, 4, 6, C.far0); px.rect(cx + 1, cy - 27, 1, 6, C.far2); px.rect(cx - 1, cy - 30, 2, 3, C.farDome); px.vline(cx, cy - 33, 3, C.far2);
  px.rect(cx - 33, cy - 30, 8, 42, C.far0); px.rect(cx - 27, cy - 30, 2, 42, C.far2); px.rect(cx - 34, cy - 31, 10, 1, C.farRoof2); px.rect(cx - 35, cy + 6, 12, 5, C.far1); px.rect(cx - 35, cy + 5, 12, 1, C.farRoof); hut(px, cx - 41, cy + 9, 11, 9, c, r); hut(px, cx - 31, cy + 11, 9, 9, c2, r); hut(px, cx - 23, cy + 8, 10, 10, c, r);
  px.rect(cx - 31, cy - 27, 3, 6, C.far2); for (let k = 0; k < 7; k++) px.rect(cx - 33 + Math.floor(k / 2), cy - 32 - k, 8 - 2 * Math.floor(k / 2), 1, C.farRoof);
  hillThings(px);
  for (let x = 0; x < w; x++) for (let y = 128; y < h; y++) if (band(clamp((y - 128) / 34, 0, 1), x, y)) px.set(x, y, C.sky5);
  return px.toCanvas();
}
export const ROAD_Y = 118; // where the truck drives, on the 0.12 layer
export function viaduct(W, H) {
  const f = 0.12, w = layerWidth(VW, W, f), h = lh(H, f), px = new Pix(w, h), r = rng(4), n = noise1(3);
  for (let x = 0; x < w; x++) { const t = 146 - n(x / 26) * 20; for (let y = Math.round(t); y < h; y++) px.set(x, y, y - t < 3 ? C.bandTree : C.bandTree2); }
  for (let x = 6; x < w; x += 9 + Math.floor(r() * 26)) { // cypresses, never two alike
    const hh = 12 + Math.floor(r() * 16), b = Math.round(146 - n(x / 26) * 20) + 3; for (let y = 0; y < hh; y++) { const q = Math.min(2.4, 0.4 + y * 0.24); px.rect(x - Math.round(q), b - hh + y, Math.round(q * 2) + 1, 1, C.bandTree2); px.set(x - Math.round(q), b - hh + y, C.bandTree); }
  }
  px.rect(0, ROAD_Y, w, 8, C.band1); px.rect(0, ROAD_Y, w, 1, C.band0); px.rect(0, ROAD_Y + 3, w, 1, C.band2); px.rect(0, ROAD_Y - 3, w, 1, C.band0);
  for (let x = 2; x < w; x += 5) px.rect(x, ROAD_Y - 3, 1, 3, C.band0);
  let x = -6; while (x < w) { // arches of three widths
    const aw = 14 + Math.floor(r() * 3) * 3, foot = 158;
    px.rect(x, ROAD_Y + 8, 5, h, C.band1); px.rect(x, ROAD_Y + 8, 2, h, C.band0); px.rect(x + 4, ROAD_Y + 8, 1, h, C.band2);
    for (let i = 0; i < aw; i++) { const u = (i + 0.5) / aw * 2 - 1, d = Math.round((1 - Math.sqrt(1 - u * u)) * aw * 0.5); px.rect(x + 5 + i, ROAD_Y + 8, 1, d + 1, C.band1); px.set(x + 5 + i, ROAD_Y + 8 + d + 1, C.band2); }
    x += aw + 5; void foot;
  }
  for (let y = 140; y < h; y++) for (let i = 0; i < w; i++) if (band(clamp((y - 136) / 40, 0, 1) * 0.9, i, y)) px.set(i, y, C.sky5);
  return px.toCanvas();
}
/** A row of town houses for a middle layer. Every house picks its own roof, width and windows. */
function row(px, w, h, r, o) {
  const { c, y0, dy, wd, gap, win = 0.4 } = o, spots = [];
  let x = o.x0 ?? -8, last = -1;
  while (x < w) {
    const bw = wd[0] + Math.floor(r() * (wd[1] - wd[0])), y = y0 + Math.floor((r() - 0.5) * 2 * dy); let k = Math.floor(r() * 4); if (k === last) k = (k + 1) % 4; last = k;
    px.rect(x, y, bw, h, c.wall); px.rect(x, y, Math.round(bw * 0.18), h, c.lit); px.rect(x + bw - Math.round(bw * 0.26), y, Math.round(bw * 0.26), h, c.shade);
    if (k === 0) { const rh = Math.round(bw * 0.28); for (let j = 0; j < rh; j++) { const q = Math.round((j / rh) * (bw / 2 + 2)); px.rect(x + bw / 2 - q, y - rh + j, q, 1, c.roof0); px.rect(x + bw / 2, y - rh + j, q, 1, c.roof1); } }
    else if (k === 1) { px.rect(x - 2, y - 5, bw + 4, 5, c.roof0); px.rect(x - 2, y - 1, bw + 4, 1, c.roof1); for (let i = x; i < x + bw; i += 4) px.set(i, y - 3, c.roof1); }
    else if (k === 2) { px.rect(x - 1, y - 2, bw + 2, 2, c.lit); px.rect(x - 1, y, bw + 2, 1, c.shade); const tx = x + 4 + Math.floor(r() * (bw - 16)); px.rect(tx, y - 12, 9, 7, c.roof1); px.rect(tx, y - 12, 3, 7, c.roof0); px.vline(tx + 1, y - 5, 3, c.shade); px.vline(tx + 7, y - 5, 3, c.shade); }
    else if (c.dome0) { const q = Math.round(bw * 0.3), cx = x + Math.round(bw / 2); for (let j = -q; j <= 0; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= q * q) px.set(cx + i, y + j, i < q * 0.2 ? c.dome0 : c.dome1); px.vline(cx, y - q - 4, 4, c.shade); }
    else { px.rect(x - 1, y - 2, bw + 2, 2, c.roof0); px.vline(x + Math.round(bw * 0.7), y - 15, 13, c.shade); px.hline(x + Math.round(bw * 0.7) - 4, y - 13, 9, c.shade); px.hline(x + Math.round(bw * 0.7) - 2, y - 10, 5, c.shade); }
    if (k !== 3) { const q = x + 3 + Math.floor(r() * (bw - 10)), t = k === 0 ? Math.round(bw * 0.28) - 1 : 5; px.rect(q, y - t - 5, 4, t + 3, c.wall); px.rect(q - 1, y - t - 6, 6, 1, c.shade); }
    const pw = 3 + Math.floor(r() * 2), ph = 4 + Math.floor(r() * 3); let wy = y + 6 + Math.floor(r() * 4);
    while (wy < h - 8) { if (r() < 0.82) for (let i = x + 4 + Math.floor(r() * 3); i < x + bw - pw - 3; i += pw + 4 + Math.floor(r() * 5)) if (r() < 0.72) { px.rect(i, wy, pw, ph, r() < win ? c.glow : c.win); px.rect(i - 1, wy + ph, pw + 2, 1, c.lit); } wy += ph + 7 + Math.floor(r() * 5); }
    spots.push([x, y, bw]);
    x += bw + gap(r);
  }
  return spots;
}
export function middle(W, H) {
  const f = 0.26, w = layerWidth(VW, W, f), h = lh(H, f), px = new Pix(w, h), r = rng(77);
  const c = { wall: C.mid1, lit: C.mid0, shade: C.band2, roof0: C.midRoof0, roof1: C.midRoof1, win: C.midWin, glow: C.sky4, dome0: C.midDome0, dome1: C.midDome1 };
  row(px, w, h, r, { c, y0: 138, dy: 13, wd: [30, 58], gap: (q) => (q() < 0.5 ? 0 : 5 + Math.floor(q() * 16)) });
  landmarks(px, [[116, 124, 'gas'], [336, 128, 'opera'], [560, 122, 'spires'], [742, 132, 'crane'], [900, 130, 'opera'], [1064, 126, 'spires'], [1190, 122, 'gas']]);
  for (let y = 158; y < h; y++) for (let i = 0; i < w; i++) if (px.has(i, y) && band(clamp((y - 154) / 46, 0, 1), i, y)) px.set(i, y, C.haze);
  return px.toCanvas();
}
export function back(W, H) {
  const f = 0.55, w = layerWidth(VW, W, f), h = lh(H, f), px = new Pix(w, h), r = rng(9);
  const c = { wall: C.back0, lit: C.backLit, shade: C.back1, roof0: C.backRoof0, roof1: C.backRoof1, win: C.backWin, glow: C.haze };
  row(px, w, h, r, { c, y0: 166, dy: 14, wd: [36, 66], win: 0.15, gap: (q) => 24 + Math.floor(q() * 44), x0: 22 });
  for (let y = 176; y < h; y++) for (let i = 0; i < w; i++) if (band(clamp((y - 172) / 44, 0, 1), i, y)) px.set(i, y, C.haze); // the street, bright with noon
  return px.toCanvas();
}
/** The near edge: bunting and wires from above the frame, pots and rails below the feet line. */
/** The nearest things of all, dark and out of the way: flags strung above the frame, plants and aerials below it.
 *  Drawn 40 px taller than the view at both ends, so it can drift when the camera climbs without showing its roots. */
export const FRONT_PAD = 40;
export function front(W, H, clear) {
  const f = 1.55, w = layerWidth(VW, W, f), T = FRONT_PAD, h = VH + T * 2, px = new Pix(w, h), r = rng(31); void H;
  const free = (x) => clear.some(([a, b]) => x / f > a - 200 && x / f < b + 40);
  let x = 440; while (x < w - 200) {
    const L = 150 + Math.floor(r() * 120);
    if (!free(x) && !free(x + L)) {
      const low = T + 5 + r() * 5, y = (i) => 14 + Math.sin((i / L) * Math.PI) * (low - 14); let px0 = x, py0 = y(0);
      for (let i = 2; i <= L; i += 2) { px.line(px0, py0, x + i, y(i), C.ink2); px0 = x + i; py0 = y(i); }
      for (let i = 8 + Math.floor(r() * 6); i < L - 6; i += 11 + Math.floor(r() * 6)) { const yy = Math.round(y(i)) + 1, q = r() < 0.5 ? C.backRoof1 : C.back1, s = 6 + Math.floor(r() * 2); for (let j = 0; j < s; j++) px.rect(x + i - Math.floor((s - j) / 2), yy + j, Math.max(1, s - j), 1, q); }
    }
    x += L + 120 + Math.floor(r() * 240);
  }
  x = 400; while (x < w - 60) {
    if (!free(x)) { const k = Math.floor(r() * 4), b = VH + T, s = 11 + Math.floor(r() * 6);
      if (k < 3) for (let q = 0; q < 1 + (k & 1); q++) { const xx = x + q * (s + 9); foliage(px, xx, b - 4 - q * 3, s - q * 3, [C.leaf3, C.leaf4, C.ink2], r, { light: 0, blobs: 7 }); px.rect(xx - 6, b + 5, 13, T, C.backRoof1); px.rect(xx - 7, b + 4, 15, 2, C.back1); }
      else { px.rect(x - 1, b - 16, 2, T + 16, C.ink2); px.hline(x - 9, b - 13, 19, C.ink2); px.hline(x - 6, b - 8, 13, C.ink2); px.hline(x - 9, b - 14, 1, C.ink2); }
    }
    x += 80 + Math.floor(r() * 180);
  }
  return px.toCanvas();
}

// ------------------------------------------------------------------ the houses you run on
/** Rows of round tiles. The eye reads the wobble: some tiles are newer, a few have slipped. */
export function tiles(px, x0, x1, y0, rows, R = ROSE, seed = 1, topOf = null) {
  const r = rng(seed);
  for (let j = 0; j < rows; j++) {
    let x = x0 - (j % 2 ? 3 : 0) - Math.floor(r() * 2);
    while (x < x1) {
      const w = r() < 0.22 ? 5 : 6, q = r(), s = q < 0.035 ? 1 : q < 0.08 ? -1 : 0, y = y0 + j * 5 + (r() < 0.04 ? 1 : 0), k = (i) => R[clamp(i + s, 0, R.length - 1)];
      for (let i = 0; i < w; i++) { const xx = x + i; if (xx < x0 || xx >= x1) continue; const yy = topOf ? y + topOf(xx) : y;
        for (let d = 0; d < 5; d++) { const lip = d === 4 && (i <= 1 || i >= w - 1), bow = d === 3 && (i === 0 || i === w - 1); px.set(xx, yy + d, lip ? k(4) : bow || i === 0 ? k(3) : d === 4 ? k(2) : i === w - 1 ? k(2) : i === 2 && d > 0 && d < 3 ? k(0) : k(1)); } }
      x += w;
    }
  }
}
export function wall(px, x0, x1, y0, y1, Wc, seed, { edge = true } = {}) {
  const r = rng(seed), n = noise1(seed + 5);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) px.set(x, y, band(clamp((y - 196) / 52, 0, 0.82), x, y) ? Wc[1] : Wc[0]);
  for (let k = 0; k < (x1 - x0) / 34; k++) { // patches where the plaster has aged, a few bricks showing
    const cx = x0 + 8 + r() * (x1 - x0 - 16), cy = y0 + 16 + r() * (y1 - y0 - 24), rw = 5 + r() * 9, rh = 3 + r() * 4;
    for (let y = -7; y <= 7; y++) for (let x = -15; x <= 15; x++) if ((x / rw) ** 2 + (y / rh) ** 2 < 0.65 + n((x + cx) / 3 + y) * 0.6 && px.has(cx + x, cy + y)) px.set(cx + x, cy + y, Wc[1]);
    if (r() < 0.6) for (let j = 0; j < 2; j++) for (let i = 0; i < 2 - j; i++) px.rect(cx - 5 + i * 7 + j * 3, cy - 1 + j * 3, 5, 2, Wc[2]);
  }
  // noon: the eave's shadow falls straight down, with a soft lower edge
  for (let x = x0; x < x1; x++) for (let d = 0; d < 7; d++) if (d < 4 || band(1 - (d - 3) / 4, x, y0 + d)) px.set(x, y0 + d, Wc[2]);
  if (edge) { px.rect(x0, y0, 1, y1 - y0, Wc[3]); px.rect(x1 - 1, y0, 1, y1 - y0, Wc[3]); px.rect(x1 - 4, y0, 3, y1 - y0, Wc[2]); for (let y = y0; y < y1; y++) if (bayer(x1 - 5, y) < 0.5) px.set(x1 - 5, y, Wc[2]); }
}
export function windowAt(px, x, y, w, h, kind, Wc, r) {
  const arch = kind === 'arch', F = Wc[3];
  px.rect(x - 1, y - 1, w + 2, h + 2, F); px.rect(x, y, w, h, C.glass2);
  if (arch) { px.set(x - 1, y - 1, Wc[0]); px.set(x + w, y - 1, Wc[0]); }
  px.rect(x, y, w, 2, C.wall4); // the reveal's shadow
  for (let i = 0; i < h - 3; i++) { const q = w - 2 - Math.floor(i * 0.7); if (q >= 0) { px.set(x + q, y + 2 + i, C.glass0); if (q > 0) px.set(x + q - 1, y + 2 + i, C.glass1); } }
  px.vline(x + Math.floor(w / 2), y + 1, h - 1, C.wall0); px.hline(x, y + Math.floor(h * 0.45), w, C.wall0);
  if (kind === 'shut' || kind === 'half') for (const s of kind === 'half' ? [1] : [0, 1]) { const sx = s ? x + w + 1 : x - 6; px.rect(sx, y - 1, 5, h + 2, C.shut1); px.rect(sx, y - 1, 5, 1, C.shut0); for (let j = y + 1; j < y + h; j += 2) px.rect(sx + 1, j, 3, 1, C.shut2); px.rect(sx + 4, y, 1, h + 1, C.shut2); }
  if (kind === 'closed') { px.rect(x, y, w, h, C.shut1); for (let j = y + 1; j < y + h; j += 2) px.rect(x + 1, j, w - 2, 1, C.shut2); px.vline(x + Math.floor(w / 2), y, h, C.shut2); px.hline(x, y, w, C.shut0); }
  px.rect(x - 2, y + h + 1, w + 4, 2, Wc[0]); px.rect(x - 2, y + h + 3, w + 4, 1, Wc[2]); px.rect(x - 1, y + h + 4, w + 2, 1, Wc[2]);
  if (r() < 0.5 && kind !== 'closed') { // a window box, never the same twice
    px.rect(x - 1, y + h - 1, w + 2, 3, r() < 0.5 ? C.potTeal2 : C.wood2); px.rect(x - 1, y + h - 1, w + 2, 1, C.wood1);
    for (let i = x - 1; i < x + w + 1; i++) { const t = 1 + Math.floor(r() * 3); for (let j = 0; j < t; j++) px.set(i, y + h - 2 - j, r() < 0.4 ? C.leaf1 : C.leaf2); if (r() < 0.4) px.set(i, y + h - 2 - t, r() < 0.6 ? C.flower : C.flower0); }
  }
}
export function facade(px, x0, x1, y0, H, col, seed, o = {}) {
  const Wc = WALLS[col], r = rng(seed * 7 + 3);
  wall(px, x0, x1, y0, H, Wc, seed);
  let y = y0 + 15 + Math.floor(r() * 4);
  while (y < H - 6) {
    let x = x0 + 12 + Math.floor(r() * 10); const hh = 13 + Math.floor(r() * 4);
    while (x < x1 - 22) {
      const w = 8 + Math.floor(r() * 4), q = r();
      const blocked = (o.keep || []).some(([a, b, t, bt]) => x + w + 6 > a && x - 7 < b && y + hh > t && y < bt);
      if (!blocked) { if (q < 0.3) windowAt(px, x, y, w, hh, 'shut', Wc, r); else if (q < 0.48) windowAt(px, x, y, w, hh, 'half', Wc, r); else if (q < 0.62) windowAt(px, x, y, w, hh, 'closed', Wc, r); else if (q < 0.8) windowAt(px, x, y, w, hh, 'arch', Wc, r); else if (q < 0.9) { px.rect(x, y + 3, 6, 6, Wc[3]); for (let i = 0; i < 6; i += 2) px.rect(x + i, y + 4, 1, 4, Wc[1]); } }
      x += w + 22 + Math.floor(r() * 20);
    }
    y += hh + 20 + Math.floor(r() * 8);
  }
  if (!o.flush) { px.rect(x0, y0, x1 - x0, 3, Wc[3]); for (let x = x0; x < x1; x++) if (bayer(x, y0 + 3) < 0.5) px.set(x, y0 + 3, Wc[3]); }
  if (o.pipe) { px.rect(o.pipe, y0, 2, H - y0, Wc[2]); px.rect(o.pipe, y0, 1, H - y0, Wc[1]); for (let j = y0 + 12; j < H; j += 23) px.rect(o.pipe - 1, j, 4, 2, Wc[3]); }
}
/** A roof edge you walk on: a row of ridge caps, then tiles leaning toward you, a gutter, and its shadow. */
export function eave(px, x0, x1, y, rows, R, seed) {
  const r = rng(seed); const yb = y + 4 + rows * 5;
  tiles(px, x0, x1, y + 4, rows, R, seed);
  for (let x = x0; x < x1; ) { const w = 7 + Math.floor(r() * 4); for (let i = 0; i < w && x + i < x1; i++) { px.set(x + i, y, i === 0 ? R[2] : R[0]); px.set(x + i, y + 1, i === 0 ? R[3] : R[0]); px.set(x + i, y + 2, i === 0 ? R[3] : R[1]); px.set(x + i, y + 3, i === 0 ? R[4] : R[3]); } x += w; }
  px.rect(x0 - 1, yb, x1 - x0 + 2, 1, C.zinc1); px.rect(x0 - 1, yb + 1, x1 - x0 + 2, 1, C.zinc3); px.rect(x0, yb + 2, x1 - x0, 1, C.zinc4);
  px.rect(x0, y, 1, yb - y, R[4]); px.rect(x1 - 1, y, 1, yb - y, R[4]);
  return yb + 3;
}
/** A flat terrace: a whitewashed parapet with a stone coping. */
export function parapet(px, x0, x1, y, Wc, seed) {
  const r = rng(seed);
  px.rect(x0 - 2, y, x1 - x0 + 4, 5, Wc[1]); px.rect(x0 - 2, y, x1 - x0 + 4, 2, C.wall0); px.rect(x0 - 2, y + 4, x1 - x0 + 4, 1, Wc[2]); px.rect(x0 - 2, y + 5, x1 - x0 + 4, 1, Wc[3]);
  for (let x = x0 + 9; x < x1 - 4; x += 15 + Math.floor(r() * 15)) px.rect(x, y + 1, 1, 4, Wc[2]);
  px.rect(x0 - 2, y, 1, 5, Wc[3]); px.rect(x1 + 1, y, 1, 5, Wc[3]);
  return y + 6;
}
/** A gable seen end-on: the walking line climbs to the ridge and comes down. y(x) is the roof line. */
export function gable(px, x0, x1, f, H, col, RL, RR, xr, seed) {
  const Wc = WALLS[col], low = Math.max(f(x0), f(x1));
  for (let x = x0 + 6; x < x1 - 6; x++) for (let y = Math.round(f(x)) + 5; y < low + 9; y++) px.set(x, y, Wc[0]);
  for (let x = x0 + 6; x < x1 - 6; x++) { const t = Math.round(f(x)) + 6; for (let d = 0; d < 7; d++) if (d < 4 || band(1 - (d - 3) / 4, x, t + d)) px.set(x, t + d, Wc[2]); }
  const r = rng(seed);
  for (let x = x0; x < x1; x++) { // the barge: tile ends one after the other up the slope
    const y = Math.round(f(x)), R = x < xr ? RL : RR, i = (x - x0) % 7;
    if (R === ZINC) { px.set(x, y, R[0]); px.set(x, y + 1, i === 0 ? R[2] : R[0]); px.set(x, y + 2, R[1]); px.set(x, y + 3, i === 0 ? R[3] : R[2]); px.set(x, y + 4, R[3]); px.set(x, y + 5, R[4]); }
    else { px.set(x, y, i === 0 ? R[2] : R[0]); px.set(x, y + 1, i === 0 ? R[3] : i < 3 ? R[0] : R[1]); px.set(x, y + 2, i === 0 ? R[3] : R[1]); px.set(x, y + 3, i === 0 ? R[4] : R[2]); px.set(x, y + 4, R[3]); px.set(x, y + 5, R[4]); }
  }
  void r;
  return low + 6;
}
export { ROSE, ZINC };

export function chimney(px, x, y, w, base, col = 'white', pots = 2) {
  const Wc = WALLS[col];
  px.rect(x, y + 4, w, base - y - 4, Wc[0]); px.rect(x + w - 3, y + 4, 3, base - y - 4, Wc[2]); px.rect(x, y + 4, w, 3, Wc[2]);
  px.rect(x, y + 4, 1, base - y - 4, Wc[3]); px.rect(x + w - 1, y + 4, 1, base - y - 4, Wc[3]);
  px.rect(x - 2, y, w + 4, 4, Wc[1]); px.rect(x - 2, y, w + 4, 1, C.wall0); px.rect(x - 2, y + 3, w + 4, 1, Wc[3]); px.rect(x - 2, y, 1, 4, Wc[3]); px.rect(x + w + 1, y, 1, 4, Wc[3]);
  px.rect(x + 3, y + 10, 5, 2, Wc[1]); px.rect(x + 5, y + 14, 4, 2, Wc[1]); void pots;
  px.rect(x - 2, base - 1, w + 4, 1, C.tile4);
}
export function pole(px, x, y, base, big = true) { px.rect(x - 1, y, 3, base - y, C.wood1); px.rect(x - 1, y, 1, base - y, C.wood0); px.rect(x + 1, y, 1, base - y, C.wood3); if (big) { px.rect(x - 5, y + 1, 11, 2, C.wood1); px.rect(x - 5, y + 1, 11, 1, C.wood0); px.rect(x - 5, y + 3, 11, 1, C.wood3); } px.rect(x - 1, y - 1, 3, 1, C.wood0); px.rect(x - 3, base - 1, 7, 1, C.wood3); }
/** The water tank: staves, hoops, a flat lid to stand on, four legs with a brace. */
export function tank(px, x, y, w, h, base) {
  for (const q of [x + 3, x + w - 6]) { px.rect(q, y + h, 3, base - y - h, C.wood2); px.rect(q, y + h, 1, base - y - h, C.wood1); }
  px.line(x + 5, y + h + 2, x + w - 6, base - 3, C.wood3); px.line(x + w - 6, y + h + 2, x + 5, base - 3, C.wood3);
  const R = [C.zinc0, C.zinc1, C.zinc2, C.zinc3, C.zinc4];
  for (let i = 0; i < w; i++) { const u = i / (w - 1), k = u < 0.06 ? 3 : u < 0.2 ? 2 : u < 0.42 ? 1 : u < 0.7 ? 2 : u < 0.9 ? 3 : 4; px.rect(x + i, y + 3, 1, h - 3, R[k]); }
  for (let i = 5; i < w - 2; i += 6) px.rect(x + i, y + 4, 1, h - 5, u5(i / w, R));
  for (const q of [0.28, 0.66]) { px.rect(x - 1, y + Math.round(h * q), w + 2, 2, C.wood2); px.rect(x - 1, y + Math.round(h * q), w + 2, 1, C.wood0); }
  px.rect(x - 2, y, w + 4, 3, C.zinc1); px.rect(x - 2, y, w + 4, 1, C.zinc0); px.rect(x - 2, y + 3, w + 4, 1, C.zinc4);
  px.rect(x + 1, y + 4, w - 2, 1, C.zinc3); px.rect(x, y + h, w, 1, C.zinc4);
  px.rect(x + w - 9, y + h, 2, 6, C.zinc3); px.rect(x + w - 11, y + h + 5, 4, 2, C.zinc2);
}
const u5 = (u, R) => (u < 0.42 ? R[2] : u < 0.8 ? R[3] : R[4]);
export function ivy(px, x, y, w, h, seed) {
  const r = rng(seed); for (let k = 0; k < 4; k++) { let ix = x + 2 + r() * (w - 4); for (let j = y + 2; j < y + h; j += 2) { ix = clamp(ix + (r() - 0.5) * 3, x + 1, x + w - 2); px.set(ix, j, C.leaf4); px.set(ix, j + 1, C.leaf4); } }
  for (let j = y; j < y + h; j += 3) for (let i = x; i < x + w; i += 3) { if (r() < 0.24 + Math.max(0, (j - y) / h - 0.7)) continue; const c = [C.leaf1, C.leaf2, C.leaf2, C.leaf3][Math.floor(r() * 4)], ox = Math.floor(r() * 3) - 1, oy = Math.floor(r() * 2); px.rect(i + ox, j + oy, 3, 2, c); px.set(i + ox + 1, j + oy + 2, C.leaf3); px.set(i + ox, j + oy, r() < 0.4 ? C.leaf0 : c); }
}
export function antenna(px, x, y, base) { px.vline(x, y, base - y, C.wall3); for (const [d, q] of [[0, 7], [4, 5], [8, 9]]) px.hline(x - q, y + d + 2, q * 2 + 1, C.wall3); px.line(x, y + 14, x - 6, base, C.wall2); px.line(x, y + 14, x + 6, base, C.wall2); }

/** Everything that stands gets a line of shadow under it: noon, so it is short. */
export function contact2(px, x0, x1, y) { for (let x = x0; x < x1; x++) if (px.has(x, y)) { px.set(x, y, C.tile3); if (bayer(x, y + 1) < 0.6) px.set(x, y + 1, C.tile3); } }
export function dormer(px, x, y, w, base) {
  const Wc = WALLS.white; px.rect(x + 2, y + 4, w - 4, base - y - 4, Wc[0]); px.rect(x + 2, y + 4, w - 4, 3, Wc[2]); px.rect(x + 2, y + 4, 1, base - y - 4, Wc[3]); px.rect(x + w - 3, y + 4, 1, base - y - 4, Wc[3]);
  px.disc(x + w / 2 - 0.5, y + 11, 4.4, Wc[3]); px.disc(x + w / 2 - 0.5, y + 11, 3.4, C.glass2); px.rect(x + w / 2 - 1, y + 9, 2, 2, C.glass0); px.set(x + w / 2 + 1, y + 11, C.glass1);
  px.rect(x, y, w, 4, C.zinc1); px.rect(x, y, w, 1, C.zinc0); px.rect(x, y + 3, w, 1, C.zinc4); for (let i = x + 6; i < x + w - 2; i += 8) px.rect(i, y + 1, 1, 2, C.zinc2); contact2(px, x, x + w, base);
}
export function oculus(px, x, y) { px.disc(x, y, 7.4, C.wall3); px.disc(x, y, 6.3, C.glass2); for (let i = -4; i < 3; i++) { px.over(x + i, y - 1 - i, C.glass0); px.over(x + i + 1, y - 1 - i, C.glass1); } px.vline(x, y - 6, 13, C.wall0); px.hline(x - 6, y, 13, C.wall0); px.hline(x - 5, y - 5, 11, C.wall4); }
export function ladder(px, x, y, base) { for (const q of [x, x + 11]) { px.rect(q, y - 3, 2, base - y + 3, C.wood1); px.rect(q, y - 3, 1, base - y + 3, C.wood0); px.rect(q + 1, y - 3, 1, base - y + 3, C.wood3); } for (let j = y + 4; j < base - 2; j += 7) { px.rect(x + 2, j, 9, 2, C.wood1); px.rect(x + 2, j, 9, 1, C.wood0); px.rect(x + 2, j + 2, 9, 1, C.wood3); } }
export function shelf(px, x, y, w, base) { const Wc = WALLS.white; px.rect(x + 1, y + 5, w - 2, base - y - 5, Wc[0]); px.rect(x + 1, y + 5, w - 2, 3, Wc[2]); for (let i = x + 6; i < x + w - 8; i += 11) { px.rect(i, y + 11, 6, base - y - 12, Wc[2]); px.rect(i, y + 11, 6, 1, Wc[3]); px.rect(i, y + 11, 1, base - y - 12, Wc[3]); } px.rect(x + 1, y + 5, 1, base - y - 5, Wc[3]); px.rect(x + w - 2, y + 5, 1, base - y - 5, Wc[3]); px.rect(x - 1, y, w + 2, 5, C.zinc2); px.rect(x - 1, y, w + 2, 1, C.zinc0); px.rect(x - 1, y + 1, w + 2, 1, C.zinc1); px.rect(x - 1, y + 4, w + 2, 1, C.zinc4); contact2(px, x, x + w, base); }
export function parasol(px, x, base) { px.rect(x, base - 28, 2, 28, C.wood2); px.rect(x, base - 28, 1, 28, C.wood0); for (let j = 0; j < 9; j++) { const q = Math.round(4 + j * 2.3); for (let i = -q; i <= q; i++) { const s = Math.floor((i / q) * 3 + 9) % 2; px.set(x + i, base - 37 + j, s ? (i > q * 0.4 ? C.clothMag2 : C.clothMag) : i > q * 0.4 ? C.clothSh : C.cloth0); } } px.rect(x - 1, base - 39, 3, 2, C.wood1); contact2(px, x - 8, x + 9, base); }
export function stack(px, x, y, w, H, col) { const Wc = WALLS[col]; px.rect(x + 1, y, w - 2, H - y, Wc[0]); px.rect(x + w - 5, y, 4, H - y, Wc[2]); px.rect(x + 1, y + 4, w - 2, 4, Wc[2]); px.rect(x, y, 1, H - y, Wc[3]); px.rect(x + w - 1, y, 1, H - y, Wc[3]); px.rect(x - 2, y, w + 4, 4, Wc[1]); px.rect(x - 2, y, w + 4, 1, C.wall0); px.rect(x - 2, y + 3, w + 4, 1, Wc[3]); const r = rng(x); for (let k = 0; k < 7; k++) px.rect(x + 2 + Math.floor(r() * 6), y + 14 + k * 11 + Math.floor(r() * 6), 5, 2, Wc[1]); for (let j = 196; j < H; j++) for (let i = x; i < x + w; i++) if (band(clamp((j - 190) / 60, 0, 0.8), i, j)) px.set(i, j, C.haze); }
export function chimneyBack(px, x, y, w, base) { chimney(px, x, y, w, base, 'pink'); px.rect(x + 3, y - 6, 5, 6, C.tile2); px.rect(x + 3, y - 6, 5, 1, C.tile0); px.rect(x + 12, y - 8, 5, 8, C.tile2); px.rect(x + 12, y - 8, 5, 1, C.tile0); px.rect(x + 7, y - 6, 1, 6, C.tile3); px.rect(x + 16, y - 8, 1, 8, C.tile3); }
/** The pigeon loft: what is inside, and the front that thins out when a cat gets in. */
export function hutInside(px, h) {
  const { x, y, w } = h; px.rect(x, y, w, h.h, C.wood3); for (let j = y + 6; j < y + h.h; j += 6) px.rect(x + 6, j, w - 12, 1, C.wall4);
  for (let i = x + 14; i < x + w - 6; i += 13) px.rect(i, y + 6, 1, h.h - 6, C.wall4);
  for (let j = 0; j < 14; j++) for (let i = 0; i < 9 + j; i++) if (bayer(i, j) < 0.55) px.set(x + 26 + i, y + 8 + j, C.wood1); // a shaft of light through the vent
  px.rect(x + 6, y + h.h - 2, w - 12, 2, C.wood2); px.rect(x + 6, y + h.h - 2, w - 12, 1, C.wood1); px.rect(x, y, 6, 20, C.wood2); px.rect(x + w - 6, y, 6, h.h, C.wood2);
}
export function hutFront(h) {
  const W = h.w + 8, H = h.h + 14, px = new Pix(W, H), x = 4, y = 14;
  px.rect(x, y + 4, h.w, h.h - 4, C.shut1); for (let i = x + 5; i < x + h.w; i += 6 + ((i * 7) % 3)) px.rect(i, y + 4, 1, h.h - 4, C.shut2); px.rect(x, y + 5, h.w, 3, C.shut2);
  for (let j = y + 9; j < y + h.h - 2; j += 7) for (let i = x + 1; i < x + h.w - 1; i += 1) if ((i * 5 + j) % 23 === 0) px.rect(i, j, 2, 1, C.shut0);
  px.rect(x + 25, y + 11, 13, 8, C.wood3); for (let i = 0; i < 13; i += 2) px.rect(x + 25 + i, y + 11, 1, 8, C.wood1); px.rect(x + 24, y + 10, 15, 1, C.wall0); px.rect(x + 24, y + 19, 15, 1, C.wall0);
  px.rect(x - 3, y, h.w + 6, 5, C.zinc1); px.rect(x - 3, y, h.w + 6, 1, C.zinc0); px.rect(x - 3, y + 4, h.w + 6, 1, C.zinc4); for (let i = x + 3; i < x + h.w; i += 9) px.rect(i, y + 1, 1, 3, C.zinc2);
  px.outline(C.ink); // the cat-sized gap at the foot, dark inside, a flap of cardboard showing
  for (let j = 0; j < 10; j++) for (let i = -2; i < 12; i++) if (!(j < 3 && (i < 0 + 2 - j || i > 11 - 2 + j - 2))) px.set(x + i, y + h.h - 10 + j, i > 7 && j > 6 ? C.card1 : C.ink2);
  for (let j = 0; j < 10; j++) px.d[(y + h.h - 10 + j) * W + x - 2] = 0;
  const out = [px.toCanvas()];
  for (const q of [0.75, 0.5, 0.25, 0]) { const p = px.clone(); for (let j = y + 6; j < H; j++) for (let i = 0; i < W; i++) if (bayer(i, j) >= q) p.d[j * W + i] = 0; out.unshift(p.toCanvas()); }
  return out;
}

function isLit(p, x, y) { const lit = new Pix(1, 1); lit.set(0, 0, C.cloudLit); return p.d[y * p.w + x] === lit.d[0]; }
/** A balcony: a tall door, an iron rail with a belly to it, and somebody's plants. */
export function balcony(px, x, y, col, seed) {
  const Wc = WALLS[col], r = rng(seed); px.rect(x + 9, y - 27, 16, 27, Wc[3]); px.rect(x + 10, y - 26, 14, 26, C.glass2); px.rect(x + 10, y - 26, 14, 2, C.wall4); for (let i = 0; i < 18; i++) { const q = 12 - Math.floor(i * 0.6); if (q > 0) { px.set(x + 10 + q, y - 22 + i, C.glass0); px.set(x + 9 + q, y - 22 + i, C.glass1); } } px.rect(x + 16, y - 25, 2, 25, C.wall0); px.rect(x + 10, y - 13, 14, 1, C.wall0);
  for (const sx of [x + 3, x + 26]) { px.rect(sx, y - 26, 5, 26, C.shut1); px.rect(sx, y - 26, 5, 1, C.shut0); for (let j = y - 24; j < y - 1; j += 2) px.rect(sx + 1, j, 3, 1, C.shut2); }
  px.rect(x, y, 34, 3, Wc[1]); px.rect(x, y, 34, 1, C.wall0); px.rect(x, y + 3, 34, 1, Wc[3]); for (const q of [4, 27]) { px.rect(x + q, y + 4, 3, 2, Wc[2]); px.rect(x + q, y + 6, 2, 1, Wc[2]); }
  px.rect(x, y - 11, 34, 1, C.wall4); for (let i = 0; i < 34; i += 3) { px.rect(x + i, y - 10, 1, 10, C.wall4); } px.rect(x, y - 3, 34, 1, C.wall4);
  for (const q of [3 + Math.floor(r() * 4), 22 + Math.floor(r() * 5)]) { px.rect(x + q, y - 5, 7, 5, r() < 0.5 ? C.potLem : C.potTeal); px.rect(x + q + 5, y - 5, 2, 5, C.potLem2); for (let i = -1; i < 8; i++) { const t = 3 + Math.floor(r() * 5); for (let j = 0; j < t; j++) px.set(x + q + i, y - 6 - j, r() < 0.45 ? C.leaf1 : C.leaf2); if (r() < 0.5) px.set(x + q + i, y - 6 - t, C.flower); } }
}
/** An old painted advertisement: a very large fish. The market is that way. */
export function mural(px, x, y, col) {
  const Wc = WALLS[col], w = 62, h = 30; const on = (a, b, c) => { if (bayer(a + 3, b) < 0.86) px.set(x + a, y + b, c); };
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) {
    const e = ((a - 26) / 21) ** 2 + ((b - 14) / 9) ** 2, tail = a > 44 && a < 59 && Math.abs(b - 14) < (a - 42) * 0.72 && Math.abs(b - 14) > (a - 52) * 0.6, fin = a > 18 && a < 34 && b > 2 && b < 7 && a - b > 14;
    if (e < 1 || tail || fin) on(a, b, e < 1 && a < 15 ? Wc[2] : (e < 1 && b > 15) || (a + b * 2) % 7 === 0 ? C.clothSky : C.clothSky2);
  }
  px.disc(x + 11, y + 11, 2.4, C.wall0); px.rect(x + 11, y + 11, 2, 2, C.wall4); for (let i = 0; i < 6; i++) px.set(x + 16 + (i === 0 || i === 5 ? 1 : 0), y + 9 + i * 2, Wc[3]);
  for (let a = 2; a < w - 4; a++) { on(a, h - 3 + Math.round(Math.sin(a * 0.5) * 1.2), Wc[2]); on(a, h + 1 + Math.round(Math.sin(a * 0.5 + 2) * 1.2), Wc[1]); }
}
export function skylight(px, x, y, w) { px.rect(x, y - 5, w, 6, C.zinc1); px.rect(x, y - 5, w, 1, C.zinc0); px.rect(x + 2, y - 3, w - 4, 3, C.glass1); for (let i = x + 4; i < x + w - 3; i += 7) px.rect(i, y - 3, 2, 3, C.glass0); px.rect(x, y, w, 1, C.zinc4); }

const RP = [WALLS.pink, WALLS.mint, WALLS.lemon, [C.wall0, C.wall1, C.wall2, C.wall3, C.wall4], ROSE, ZINC, [C.wood0, C.wood1, C.wood2, C.wood3], [C.clothSky, C.clothSky2, C.glass2]], DK = new Map(); for (const q of RP) for (let i = 0; i < q.length - 1; i++) { const k = new Pix(2, 1); k.set(0, 0, q[i]); k.set(1, 0, q[i + 1]); DK.set(k.d[0], k.d[1]); }
/** Shade: every colour goes one step down its own ramp. f(x, y) 0..1. */
export function shadeOn(px, x0, y0, x1, y1, f) { for (let y = Math.max(0, y0); y < Math.min(px.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(px.w, x1); x++) if (f(x, y) > bayer(x, y)) { const i = y * px.w + x, q = DK.get(px.d[i]); if (q) px.d[i] = q; } }
/** What stands on the terrace throws its shape down the front of the house, a little to the right. */
export function cast(px, x0, x1, y, len, lean = 0.55) { shadeOn(px, x0, y, x1 + Math.ceil(len * lean) + 2, y + len, (x, j) => { const o = (j - y) * lean, a = x0 + o, b = x1 + o; return x > a && x < b ? (j > y + len - 7 ? (y + len - j) / 7 : 1) : 0; }); }
export function awning(px, x, y, w, a, b, a2, b2) { for (let i = 0; i < w; i++) { const s = Math.floor(i / 7) % 2, h = 11 + (i % 7 === 3 || i % 7 === 2 || i % 7 === 4 ? 2 : 0); px.rect(x + i, y, 1, h, s ? a : b); px.rect(x + i, y + 8, 1, h - 8, s ? a2 : b2); } px.rect(x, y, w, 1, C.wall0); shadeOn(px, x + 3, y + 13, x + w + 8, y + 27, (i, j) => (j < y + 23 ? 1 : 0.5)); }
/** The town's own landmarks, on the middle layer: a gasholder, an opera with a big dome, twin spires, a crane. */
export function landmarks(px, spots) {
  const c = { w: C.mid1, l: C.mid0, s: C.band2, r: C.midRoof0, r2: C.midRoof1, d: C.midDome0, d2: C.midDome1, k: C.midWin };
  for (const [x, y, kind] of spots) {
    if (kind === 'gas') { px.rect(x, y, 50, 120, c.w); px.rect(x, y, 9, 120, c.l); px.rect(x + 36, y, 14, 120, c.s); for (let i = 0; i <= 50; i += 10) px.rect(x + i - 1, y - 26, 2, 146, c.r2); for (const j of [-26, -13, 0, 16, 32]) px.rect(x - 1, y + j, 53, 2, c.r); px.ellipse(x + 25, y, 25, 7, c.d); px.ellipse(x + 30, y + 1, 18, 5, c.d2); }
    else if (kind === 'opera') { for (let j = -26; j <= 0; j++) for (let i = -32; i <= 32; i++) if ((i / 32) ** 2 + (j / 26) ** 2 <= 1) px.set(x + 34 + i, y + j, i < -8 ? c.d : (i + 40) % 10 < 1 ? c.s : i < 14 ? c.d : c.d2); px.rect(x - 4, y, 76, 6, c.l); px.rect(x - 4, y + 5, 76, 1, c.s); px.rect(x, y + 6, 68, 120, c.w); for (let i = 4; i < 66; i += 11) { px.rect(x + i, y + 8, 5, 40, c.l); px.rect(x + i + 5, y + 8, 2, 40, c.s); } px.rect(x + 31, y - 38, 6, 12, c.l); px.rect(x + 35, y - 38, 2, 12, c.s); px.poly([[x + 29, y - 38], [x + 39, y - 38], [x + 34, y - 48]], c.r); }
    else if (kind === 'spires') { for (const [q, h] of [[0, 0], [30, 6]]) { px.rect(x + q, y + h, 14, 120, c.w); px.rect(x + q, y + h, 5, 120, c.l); px.rect(x + q + 10, y + h, 4, 120, c.s); for (let j = 0; j < 38; j++) { const v = Math.round(((38 - j) / 38) * 8); px.rect(x + q + 7 - v, y + h - j, v, 1, c.r); px.rect(x + q + 7, y + h - j, v, 1, c.r2); } px.vline(x + q + 6, y + h - 44, 7, c.s); px.rect(x + q + 5, y + h + 6, 4, 9, c.k); } px.rect(x + 13, y + 24, 18, 100, c.w); px.poly([[x + 12, y + 24], [x + 32, y + 24], [x + 22, y + 12]], c.r); px.disc(x + 22, y + 34, 5, c.k); px.disc(x + 22, y + 34, 3.4, C.sky4); }
    else if (kind === 'crane') { px.rect(x + 20, y - 46, 5, 170, c.r2); for (let j = y - 44; j < y + 90; j += 6) { px.line(x + 20, j, x + 24, j + 5, c.l); } px.rect(x - 22, y - 44, 86, 3, c.r); px.line(x + 22, y - 58, x + 62, y - 44, c.s); px.line(x + 22, y - 58, x - 20, y - 44, c.s); px.rect(x + 20, y - 58, 4, 14, c.r2); px.rect(x - 22, y - 42, 11, 8, c.s); px.vline(x + 52, y - 41, 30, c.s); px.rect(x + 46, y - 11, 13, 7, c.d2); }
  }
}
export const MILL = { x: 340, y: 116 };
/** On the hill: a windmill (its sails turn), a cable railway with one small car, a long flight of steps. */
export function hillThings(px) {
  const { x, y } = MILL; px.poly([[x - 5, y - 18], [x + 5, y - 18], [x + 8, y + 12], [x - 8, y + 12]], C.cloudLit); px.poly([[x + 1, y - 18], [x + 5, y - 18], [x + 8, y + 12], [x + 3, y + 12]], C.farRoof2); px.poly([[x - 6, y - 18], [x + 6, y - 18], [x, y - 26]], C.band1); px.rect(x - 1, y + 3, 3, 9, C.farRoof2);
  for (let k = 0; k <= 78; k++) { const X = 92 + k, Y = Math.round(146 - k * 0.72); px.set(X, Y, C.band1); px.set(X, Y + 1, C.far0); if (k % 5 === 0) px.rect(X, Y + 2, 1, 4, C.farRoof2); }
}

/** The far town was only rows of boxes. Now it has a plan: a wood under the summit, one bare slope with its terraces, two streets that climb, six buildings too big to be houses. */
function hillPlan(px, top, r, c, c2, w) {
  const T = (x) => Math.round(top(x));
  for (let x = 238; x < 322; x++) { const a = T(x) + 5, b = T(x) + 40 - Math.abs(x - 280) * 0.4; for (let y = a; y < b; y++) { const k = (y - a) % 8; px.set(x, y, k === 7 ? C.farRoof2 : k > 4 ? C.far1 : C.far0); } } for (let i = 0; i < 15; i++) { const x = 242 + i * 5.3 + (i % 3), y = T(x) + 8 + ((i * 11) % 30); px.disc(x, y, 1.8 + (i % 2), C.farDome); px.set(Math.round(x), Math.round(y) + 3, C.farRoof2); } // the bare slope: vines
  for (let x = 120; x < 236; x += 3) { const y = T(x) + 17 + Math.round(Math.sin(x * 0.21) * 2), q = 2.6 + ((x * 7) % 5) * 0.4; px.disc(x, y + 1, q, C.bandTree); px.disc(x - 1, y - 1, q - 1, C.farDome); } // the wood
  const road = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [d, e] = pts[i + 1], n = Math.max(Math.abs(d - a), Math.abs(e - b)); for (let k = 0; k <= n; k++) { const x = Math.round(a + ((d - a) * k) / n), y = Math.round(b + ((e - b) * k) / n); px.rect(x, y, 3, 2, C.cloudLit); px.rect(x, y + 2, 3, 1, C.farRoof2); } } }; road([[96, 156], [150, 139], [118, 124], [172, 104], [150, 96], [184, 82]]); road([[330, 156], [262, 140], [300, 128], [232, 112], [214, 90]]);
  for (const [x, dy, bw, h, k] of [[54, 14, 30, 15, 0], [128, 38, 34, 14, 1], [176, 46, 40, 18, 2], [226, 34, 26, 14, 1], [330, 12, 36, 14, 0], [388, 20, 30, 13, 2]]) { const y = T(x + bw / 2) + dy; if (x + bw > w) continue; px.rect(x, y, bw, h, c.lit); px.rect(x + Math.round(bw * 0.68), y, Math.round(bw * 0.32), h, c.face); if (k === 1) { px.rect(x - 1, y - 2, bw + 2, 3, C.farDome); for (let i = 3; i < bw - 3; i += 5) { px.rect(x + i, y + 5, 3, h - 5, c.win); px.set(x + i + 1, y + 4, c.win); } } else { for (let j = 0; j < 7; j++) px.rect(x - 1 + j, y - 1 - j, bw + 2 - j * 2, 1, j < 1 ? C.farRoof2 : C.farRoof); for (let i = 3; i < bw - 3; i += 5) for (let q = 3; q < h - 3; q += 6) px.rect(x + i, y + q, 2, 3, c.win); } if (k === 2) { px.rect(x + 4, y - 17, 7, 18, c.lit); px.rect(x + 9, y - 17, 2, 18, c.face); px.poly([[x + 3, y - 17], [x + 12, y - 17], [x + 7.5, y - 26]], C.farRoof2); } }
}
