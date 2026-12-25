// Painters for the play layer that were learned the hard way in the gallery builds.
import { bayer } from './pix.js';

/**
 * A crown of leaves that reads as FOLIAGE, not as a blob. cols: [lit, mid, dark] from the
 * scene's palette. Overlapping discs in three tones (dark below, lit toward the light), then leaf
 * clumps of 2-3 px scattered inside, then a ragged edge: tufts outward (30 %), notches inward (18 %).
 * Smooth discs alone read as cotton wool at 1x (autumn river build, first pass).
 *   light: +1 lit from the right, -1 from the left
 */
export function foliage(px, x, y, r, cols, rnd, { light = 1, blobs = 7, clumps = 0.35, tuft = 0.3, notch = 0.18 } = {}) {
  const B = [];
  for (let k = 0; k < blobs; k++) B.push([x + (rnd() - 0.5) * r * 1.4, y + (rnd() - 0.5) * r * 0.9, r * (0.45 + rnd() * 0.35)]);
  for (const [bx, by, br] of B) px.disc(bx, by + 1, br, cols[2]);
  for (const [bx, by, br] of B) px.disc(bx + light, by - 1, br - 1.2, cols[1]);
  for (const [bx, by, br] of B) if (br > 3) px.disc(bx + 2 * light, by - 2, br - 3, cols[0]);
  const inside = (i, j) => { for (const [bx, by, br] of B) if ((i - bx) ** 2 + (j - by - 1) ** 2 <= br * br) return true; return false; };
  for (let k = 0; k < r * r * clumps; k++) {
    const i = Math.round(x + (rnd() - 0.5) * r * 2.4), j = Math.round(y + (rnd() - 0.5) * r * 1.8);
    if (!inside(i, j)) continue;
    const lit = (i - x) * light - (j - y) > r * 0.2, c = lit ? cols[0] : rnd() < 0.5 ? cols[2] : cols[1];
    px.set(i, j, c); px.set(i + 1, j, c); if (rnd() < 0.5) px.set(i, j + 1, c);
  }
  const add = [], cut = [];
  const x0 = Math.floor(x - r * 1.6), x1 = Math.ceil(x + r * 1.6), y0 = Math.floor(y - r * 1.3), y1 = Math.ceil(y + r * 1.3);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const v = inside(i, j), n = inside(i - 1, j) || inside(i + 1, j) || inside(i, j - 1) || inside(i, j + 1);
    if (!v && n && rnd() < tuft) add.push([i, j]);
    if (v && !(inside(i - 1, j) && inside(i + 1, j) && inside(i, j - 1) && inside(i, j + 1)) && rnd() < notch) cut.push([i, j]);
  }
  for (const [i, j] of add) px.set(i, j, j < y ? cols[1] : cols[2]);
  for (const [i, j] of cut) if (i >= 0 && j >= 0 && i < px.w && j < px.h) px.d[j * px.w + i] = 0;
}

/**
 * A cast shadow on the ground: a dithered strip that falls AWAY from the light and fades with
 * distance. Paints only over pixels already filled (the ground), rows gy..gy+rows.
 *   x0..x1: the object's footprint; len: how far it reaches past the footprint (8-22 px for a sun
 *   or moon 20-35 degrees up, 40-60 px at the horizon, 2-4 px at noon); dir: -1 shadow to the left
 *   (light on the right), +1 to the right.
 *   colors: [edge row, body] from the ground's own ramp, two steps darker.
 */
export function castShadow(px, x0, x1, gy, { len = 14, dir = 1, rows = 5, colors, density = 0.72 }) {
  const a = dir > 0 ? x0 : x0 - len, b = dir > 0 ? x1 + len : x1;
  for (let x = a; x < b; x++) for (let y = gy; y < gy + rows; y++) {
    const past = dir > 0 ? x - x1 : x0 - x, fade = past > 0 ? 1 - past / len : 1;
    if (px.has(x, y) && bayer(x, y) < density * fade - (y - gy) * 0.07) px.set(x, y, y === gy ? colors[0] : colors[1]);
  }
}

/** A contact line: the row of ground right under an object, one step darker. Nothing floats. */
export function contact(px, x0, x1, gy, color) { for (let x = x0; x < x1; x++) if (px.has(x, gy)) px.set(x, gy, color); }
