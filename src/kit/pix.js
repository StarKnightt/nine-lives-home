// The software pixel buffer and the small maths the whole kit leans on.
// Static art is painted into Pix buffers once, at load, and turned into canvases; a frame is then
// a few dozen drawImage calls. Every pixel is placed by code, so nothing is ever smoothed.
import { u32 } from './color.js';

// ---------------------------------------------------------------- dither
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Ordered (4x4 Bayer) threshold in 0..1 for pixel (x, y). Random noise reads as dirt; this reads as craft. */
export const bayer = (x, y) => (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
/**
 * Narrow-band dither test for a ramp. v = wanted density 0..1. Only the middle of the ramp is
 * checkered; the rest is flat colour. A whole field of 1 px checker reads as a screen door once
 * the picture is scaled 4-6x. k = 3.2 keeps the mix to about the middle 30 % of the ramp.
 */
export const band = (v, x, y, k = 3.2) => (v - 0.5) * k + 0.5 > bayer(x, y);

// ---------------------------------------------------------------- numbers
/** Seeded random (mulberry32). Every painter takes a seed, so the world is the same on every load. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const easeOut = (t) => { t = clamp(t, 0, 1); return 1 - (1 - t) ** 3; };
export const easeIn = (t) => { t = clamp(t, 0, 1); return t * t * t; };
export const easeInOut = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeBack = (t) => { t = clamp(t, 0, 1); const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
/** Triangle wave 0..1..0 with period 1: cheap, readable ridgelines. */
export const tri = (x) => 1 - Math.abs((((x % 1) + 1) % 1) * 2 - 1);
/** Smooth 1D value noise, deterministic per seed. */
export function noise1(seed = 1) {
  const r = rng(seed), T = new Float32Array(256);
  for (let i = 0; i < 256; i++) T[i] = r();
  return (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return T[i & 255] * (1 - u) + T[(i + 1) & 255] * u; };
}

export function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [c, g];
}

const col = (c) => (typeof c === 'string' ? u32(c) : c);

// ---------------------------------------------------------------- the buffer
export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  clear() { this.d.fill(0); return this; }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[y * this.w + x]; }
  has(x, y) { return this.get(x, y) !== 0; }
  set(x, y, c) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d[y * this.w + x] = col(c);
  }
  rect(x, y, w, h, c) {
    c = col(c); x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h);
    for (let j = y0; j < y1; j++) this.d.fill(c, j * this.w + x0, j * this.w + Math.max(x0, x1));
  }
  hline(x, y, len, c) { this.rect(x, y, len, 1, c); }
  vline(x, y, len, c) { this.rect(x, y, 1, len, c); }
  /** Bresenham: one pixel per step, no doubled corners. */
  line(x0, y0, x1, y1, c) {
    c = col(c);
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  /** Filled disc. Fractional radii (2.5, 3.5) give the hand-placed pixel circles. */
  disc(cx, cy, r, c) {
    c = col(c);
    const r2 = r * r;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const dx = x - cx, dy = y - cy; if (dx * dx + dy * dy <= r2) this.set(x, y, c); }
  }
  ellipse(cx, cy, rx, ry, c) {
    c = col(c);
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const dx = (x - cx) / rx, dy = (y - cy) / ry; if (dx * dx + dy * dy <= 1) this.set(x, y, c); }
  }
  /** Scanline polygon fill. pts = [[x, y], ...] */
  poly(pts, c) {
    c = col(c);
    let minY = Infinity, maxY = -Infinity;
    for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const xs = [], sy = y + 0.5;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) xs.push(a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) { const xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]); this.rect(xa, y, xb - xa, 1, c); }
    }
  }
  /** ASCII sprite: rows = ['..ab', ...], map = { a: '#hex' }; '.' and ' ' are empty. */
  sprite(rows, map, x, y, flip = false) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        const ch = row[flip ? row.length - 1 - i : i];
        if (ch === '.' || ch === ' ') continue;
        const c = map[ch];
        if (c) this.set(x + i, y + j, c);
      }
    }
  }
  blit(src, x, y, flip = false) {
    for (let j = 0; j < src.h; j++)
      for (let i = 0; i < src.w; i++) { const c = src.d[j * src.w + (flip ? src.w - 1 - i : i)]; if (c) this.set(x + i, y + j, c); }
  }
  /** Paint c on every empty pixel touching a filled one: the keyline. Use the palette's ink, never black. */
  outline(c, diag = false) {
    c = col(c);
    const { w, h, d } = this, out = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (d[y * w + x]) continue;
        let n = this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1);
        if (!n && diag) n = this.get(x - 1, y - 1) || this.get(x + 1, y - 1) || this.get(x - 1, y + 1) || this.get(x + 1, y + 1);
        if (n) out.push(y * w + x);
      }
    for (const i of out) d[i] = c;
    return this;
  }
  /**
   * Rim light: recolour the filled pixels whose neighbour toward the light (dx, dy) is empty.
   * One pixel of a pale, warm colour on the lit side is what makes a small sprite read.
   */
  rim(c, dx = 1, dy = -1, only = null) {
    c = col(c);
    const { w, h, d } = this, hit = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = d[y * w + x];
        if (!v || (only && !only.includes(v))) continue;
        if (!this.get(x + dx, y) || !this.get(x, y + dy)) hit.push(y * w + x);
      }
    for (const i of hit) d[i] = c;
    return this;
  }
  /** Ordered dither of colour c into a rect at a density 0..1. */
  dither(x, y, w, h, c, density) {
    c = col(c);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (bayer(i, j) < density) this.set(i, j, c);
  }
  swap(a, b) { a = col(a); b = col(b); const d = this.d; for (let i = 0; i < d.length; i++) if (d[i] === a) d[i] = b; return this; }
  /** Paint only where the buffer is already filled (shading inside a shape). */
  over(x, y, c) { if (this.has(x, y)) this.set(x, y, c); }
  clone() { const p = new Pix(this.w, this.h); p.d.set(this.d); return p; }
  toCanvas() {
    const [c, g] = mk(this.w, this.h);
    g.putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer.slice(0)), this.w, this.h), 0, 0);
    return c;
  }
  /** Write into an existing context every frame without allocating (animated sprites). */
  put(g, x = 0, y = 0) {
    if (!this._img) this._img = new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h);
    g.putImageData(this._img, x, y);
  }
}

/** Scale2x (EPX): doubles a buffer and rounds its diagonals, so big lettering can be authored small. */
export function scale2x(src) {
  const out = new Pix(src.w * 2, src.h * 2);
  for (let y = 0; y < src.h; y++)
    for (let x = 0; x < src.w; x++) {
      const p = src.get(x, y), a = src.get(x, y - 1), b = src.get(x + 1, y), c = src.get(x - 1, y), d = src.get(x, y + 1);
      let e0 = p, e1 = p, e2 = p, e3 = p;
      if (c === a && c !== d && a !== b) e0 = a;
      if (a === b && a !== c && b !== d) e1 = b;
      if (d === c && d !== b && c !== a) e2 = c;
      if (b === d && b !== a && d !== c) e3 = d;
      const i = y * 2 * out.w + x * 2;
      out.d[i] = e0; out.d[i + 1] = e1; out.d[i + out.w] = e2; out.d[i + out.w + 1] = e3;
    }
  return out;
}

/**
 * A pixel glow for ADDITIVE use (small coloured lights against the dark, where a white core is
 * right): radial falloff quantised to a few alpha steps, dithered at each step edge.
 */
export function glowCanvas(r, color, power = 1.6, peak = 1, steps = 6) {
  const size = r * 2;
  const [c, g] = mk(size, size);
  const img = g.createImageData(size, size);
  const n = parseInt(color.slice(1), 16), R = (n >> 16) & 255, G = (n >> 8) & 255, B = n & 255;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dist = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
      let a = dist >= 1 ? 0 : Math.pow(1 - dist, power) * peak;
      const q = a * steps, lo = Math.floor(q);
      a = (lo + (q - lo > bayer(x, y) ? 1 : 0)) / steps;
      const i = (y * size + x) * 4;
      img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = Math.round(clamp(a, 0, 1) * 255);
    }
  g.putImageData(img, 0, 0);
  return c;
}

/** Pre-draw a sprite at several sizes instead of scaling one: a scaled dithered sprite shows seams. */
export function sizes(list, paint) { return list.map((s) => paint(s)); }
