// Depth: the sky and the parallax layers behind and in front of the play layer. Each layer is
// painted ONCE at load into a canvas wide enough for its own scroll, then drawn every frame at a
// whole-pixel offset: x = -round(camX * factor).
//
// Default depth stack (tested): sky 0 (clouds drift) | far ridge 0.05 | far band 0.12 |
// mid band 0.26 | near band 0.55 | play layer 1.0 | foreground 1.55.
import { Pix, bayer, band, clamp, rng, tri } from './pix.js';
import { oklab } from './color.js';

/** Width a layer needs so it never runs out while the camera crosses a world worldW wide. */
export const layerWidth = (VW, worldW, f) => Math.ceil(VW + Math.max(0, worldW - VW) * f) + 4;

/**
 * A banded sky: flat bands of the given colours, top to bottom, with a dithered seam between
 * neighbours. The seam is the share of each band the mix spreads over: 0.44 between two colours of
 * a dark or saturated sky; 0.2 between two pale ones (both OKLab L >= 0.8), where a wide 1 px mix
 * reads as screen-door stripes at 4-6x (the harbour's first sky). paintSky picks per pair unless
 * you pass `seam` (a number) to force one.
 * stops: [[y, colourIndex], ...] ascending; the last stop's colour runs to the bottom.
 */
export const seamFor = (a, b) => (oklab(a)[0] >= 0.8 && oklab(b)[0] >= 0.8 ? 0.2 : 0.44);
export function paintSky(w, h, colors, stops, { seam = 'auto' } = {}) {
  const px = new Pix(w, h);
  for (let y = 0; y < h; y++) {
    let k = 0;
    while (k < stops.length - 2 && y >= stops[k + 1][0]) k++;
    const [y0, i0] = stops[k], [y1, i1] = stops[Math.min(k + 1, stops.length - 1)];
    const f = y1 > y0 ? clamp((y - y0) / (y1 - y0), 0, 1) : 0;
    const c0 = colors[Math.min(colors.length - 1, i0)], c1 = colors[Math.min(colors.length - 1, i1)];
    const sm = seam === 'auto' ? seamFor(c0, c1) : seam, s0 = 0.5 - sm / 2;
    const t = clamp((f - s0) / sm, 0, 1);
    for (let x = 0; x < w; x++) px.set(x, y, colors[Math.min(colors.length - 1, t > bayer(x, y) ? i1 : i0)]);
  }
  return px;
}

/** Evenly spread stops for paintSky: n colours between y0 and y1, bands growing by `grow` toward the bottom. */
export function skyStops(n, y0, y1, grow = 1) {
  const out = [];
  let total = 0;
  const ws = [];
  for (let i = 0; i < n - 1; i++) { const wv = Math.pow(grow, i); ws.push(wv); total += wv; }
  let y = y0;
  out.push([Math.round(y), 0]);
  for (let i = 0; i < n - 1; i++) { y += ((y1 - y0) * ws[i]) / total; out.push([Math.round(y), i + 1]); }
  out.push([9999, n - 1]);
  return out;
}

/**
 * A sun or moon: a disc with a lit face, a soft terminator and dithered halo rings.
 * opts: body, lit, shade (terminator colour), marks (spots), haloIn/haloOut (a moon or sun halo: lighter than the sky
 * they sit on), haloR (ring width px), haloA (0..1), bars: [y offsets] of thin sky-coloured cuts
 * across the lower disc (a low sun behind cloud bars).
 */
export function paintDisc(px, cx, cy, r, o = {}) {
  const { body = '#fff3df', lit = '#fffaf0', shade = null, marks = null, haloIn = null, haloOut = null, haloR = 8, haloA = 0.6, bars = [], barColor = null } = o;
  if (haloIn) {
    for (let y = Math.floor(cy - r - haloR - 1); y <= cy + r + haloR + 1; y++)
      for (let x = Math.floor(cx - r - haloR - 1); x <= cx + r + haloR + 1; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d > r && d < r + haloR) {
          const a = 1 - (d - r) / haloR;
          if (a * haloA > bayer(x, y)) px.set(x, y, d < r + haloR * 0.38 ? haloIn : haloOut || haloIn);
        }
      }
  }
  px.disc(cx, cy, r, body);
  px.disc(cx - 1, cy - 1, r - 1.6, lit);
  if (shade) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const d = Math.hypot(x - cx, y - cy), e = Math.hypot(x - cx + r * 0.36, y - cy + r * 0.36);
        if (d <= r && e > r + 0.8) px.set(x, y, shade);
      }
  }
  if (marks) for (const [dx, dy] of [[2, 1], [3, 1], [2, 2], [-3, 3], [-2, -3], [1, -2]]) if (Math.hypot(dx, dy) < r - 1) px.set(cx + dx, cy + dy, marks);
  if (bars.length && barColor) for (const b of bars) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x - cx, b) <= r) px.set(x, Math.round(cy + b), barColor);
}

/**
 * Clouds: clusters of ellipses with a flat lit underside and a cooler crown.
 * banks: [[cx, cy, halfWidth, halfHeight], ...]; colors: { body, lit, top } (pick from the sky ramp:
 * body one step off the sky behind it, lit two steps toward the light).
 */
export function paintClouds(w, h, banks, colors, seed = 31) {
  const px = new Pix(w, h), r = rng(seed);
  for (const [cx, cy, hw, hh] of banks) {
    const c = typeof colors === 'function' ? colors(cy) : colors;
    // one mass per bank: overlapping ellipses for the body, puffs of different sizes along the top
    // (biggest near the middle), then a flat base, so it reads as a cloud and not a pill
    const b = new Pix(w, h);
    for (let k = 0; k < 7; k++) {
      const ox = (r() - 0.5) * hw * 1.5, rw = hw * (0.3 + r() * 0.4), rh = hh * (0.5 + r() * 0.5);
      b.ellipse(cx + ox, cy - r() * 2, rw, rh, c.body);
    }
    const n = 3 + Math.floor(hw / 16);
    for (let k = 0; k < n; k++) {
      const u = ((k + 0.5) / n) * 2 - 1, pr = Math.max(2, hh * (0.6 + r() * 0.7) * (1 - Math.abs(u) * 0.5));
      b.disc(cx + u * hw * 0.8 + (r() - 0.5) * 5, cy - hh * 0.35 - pr * 0.45, pr, c.body);
    }
    const base = Math.round(cy + hh * 0.55);
    for (let y = base + 1; y < h; y++) for (let x = Math.max(0, Math.floor(cx - hw * 1.6)); x < Math.min(w, cx + hw * 1.6); x++) b.d[y * w + x] = 0;
    px.blit(b, 0, 0);
    for (let x = Math.floor(cx - hw * 1.4); x < cx + hw * 1.4; x++) {
      let first = -1, last = -1;
      for (let y = Math.floor(cy - hh * 2); y < cy + hh * 2; y++) if (px.has(x, y)) { if (first < 0) first = y; last = y; }
      if (first < 0) continue;
      px.set(x, last, c.lit);
      if (last - first > 2) px.set(x, last - 1, bayer(x, last) < 0.5 ? c.lit : c.body);
      px.set(x, first, c.top);
    }
  }
  return px;
}

/**
 * Distant ridges with FACES, not columns: light or shade is decided from the broad shape
 * (`shape`), and the boundary leans as it comes down the slope, so faces are wedges. Shading each
 * column by its own slope makes vertical ghost stripes.
 * opts: base (y of the foot), shape(x) broad height, rough(x) small skyline detail,
 *   colors: { lit, shade, edgeLit, edgeShade, cap, capShade } (cap = snow/sand/grass crest, optional),
 *   capDepth(x) px of cap below the crest (default 0), lean (0.55), light: 1 = lit from the right, -1 left,
 *   haze: { y0, y1, near, far } - a narrow-band dither into the haze colours at the foot.
 */
export function paintRidge(w, h, o) {
  const { base, shape, rough = () => 0, colors: c, capDepth = () => 0, lean = 0.55, light = 1, haze = null, bottom = h } = o;
  const px = new Pix(w, h);
  for (let x = 0; x < w; x++) {
    const top = Math.round(base - shape(x) - rough(x));
    for (let y = Math.max(0, top); y < bottom; y++) {
      const d = y - top;
      const xs = x - d * lean * light + 2.5 * tri(y / 7 + x / 90);
      const lit = light > 0 ? shape(xs + 3) < shape(xs - 3) : shape(xs - 3) < shape(xs + 3);
      let col = lit ? c.lit : c.shade;
      const cd = capDepth(x);
      if (c.cap && d < cd) col = lit ? c.cap : (d < cd * 0.5 ? c.capShade || c.cap : c.shade);
      if (d === 0) col = lit ? c.edgeLit || col : c.edgeShade || col;
      if (haze) {
        const hz = clamp((y - haze.y0) / (haze.y1 - haze.y0), 0, 1);
        if (band(hz, x, y)) col = band(hz - 0.42, x + 2, y + 1) ? haze.far : haze.near;
      }
      px.set(x, y, col);
    }
  }
  return px;
}

/**
 * A band of packed tips (conifer forest, reeds, a far crowd of rooftops): a slow skyline plus
 * many small triangular tips. colors: { top, body, fleck }; haze as in paintRidge.
 */
export function paintTips(w, h, o) {
  const { base, shape = () => 0, tipW = [3, 6], tipH = [4, 11], colors: c, seed = 12, haze = null, bottom = h, round = false } = o;
  const px = new Pix(w, h), r = rng(seed);
  const tip = new Float32Array(w);
  for (let x = 0; x < w; x++) tip[x] = base - shape(x);
  let x = 0;
  while (x < w) {
    const tw = tipW[0] + Math.floor(r() * (tipW[1] - tipW[0] + 1)), th = tipH[0] + r() * (tipH[1] - tipH[0]);
    for (let i = 0; i < tw; i++) {
      if (x + i >= w) break;
      const u = Math.abs(i - (tw - 1) / 2) / (tw / 2);
      const f = round ? Math.sqrt(Math.max(0, 1 - u * u)) : 1 - u;
      tip[x + i] -= th * f;
    }
    x += tw - 1;
  }
  for (let xx = 0; xx < w; xx++) {
    const top = Math.round(tip[xx]);
    for (let y = Math.max(0, top); y < bottom; y++) {
      const d = y - top;
      let col = d < 3 ? c.top : c.body;
      if (c.fleck && d < 2 && bayer(xx, y) < 0.3) col = c.fleck;
      if (haze) { const hz = clamp((y - haze.y0) / (haze.y1 - haze.y0), 0, 1); if (band(hz, xx, y)) col = haze.near; }
      px.set(xx, y, col);
    }
  }
  return px;
}

/** Fill everything below top(x) with paint(x, y, depthBelowTop) -> colour (or 0 to skip). Hills, dunes, banks, water. */
export function fillBelow(px, top, paint, y1 = px.h) {
  for (let x = 0; x < px.w; x++) {
    const t = Math.round(top(x));
    for (let y = Math.max(0, t); y < y1; y++) { const c = paint(x, y, y - t); if (c) px.set(x, y, c); }
  }
  return px;
}

/**
 * The parallax stack. Layers are drawn in the order added. Offsets are rounded to whole pixels;
 * sub-pixel offsets are what make pixel art shimmer.
 *   add(name, canvas, f, { y, drift (px/s, wraps), wrap })
 */
export class Parallax {
  constructor() { this.layers = []; this.t = 0; }
  add(name, canvas, f, { y = 0, drift = 0, wrap = drift !== 0 } = {}) { this.layers.push({ name, canvas, f, y, drift, wrap }); return this; }
  get(name) { return this.layers.find((l) => l.name === name); }
  update(dt) { this.t += dt; }
  /** Draw layers [from..to] by name (inclusive); omit both to draw all. camY scrolls tall worlds too. */
  draw(g, camX, from = null, to = null, camY = 0) {
    let on = from === null;
    for (const L of this.layers) {
      if (!on && L.name === from) on = true;
      if (on) this._one(g, L, camX, camY);
      if (L.name === to) break;
    }
  }
  _one(g, L, camX, camY = 0) {
    let x = -Math.round(camX * L.f + L.drift * this.t);
    const y = L.y - Math.round(camY * L.f);
    if (L.wrap) {
      const w = L.canvas.width;
      x = ((x % w) + w) % w - w;
      for (; x < g.canvas.width; x += w) g.drawImage(L.canvas, x, y);
    } else g.drawImage(L.canvas, x, y);
  }
}
