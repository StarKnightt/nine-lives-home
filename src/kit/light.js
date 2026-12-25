// Light that multiplies instead of adds.
//
// A glow added on top of a scene only ever makes it paler: orange added to blue is white. Real
// light multiplies what it lands on. So the finished painting is RE-LIT pixel by pixel wherever a
// light reaches: the channels the light lacks drain out, the ones it has lift, and the texture
// underneath survives. The falloff is quantised to 6 steps through the Bayer matrix, so light is
// stepped and dithered like the rest of the art.
//
// Glow in the AIR (a halo round a lamp) is painted in rings of the light's colour and drawn
// source-over, never added. Additive blending is kept for small coloured lights on the dark.
import { mk, bayer, band, clamp } from './pix.js';
import { rgb } from './color.js';

// No default light colour: a default would be one world's lamp (the first one was the Christmas fox
// build's window gold), and every build that forgot to pass a colour would quietly inherit it.
function needColour(fn) { throw new Error(`light.js ${fn}(): pass the light's colour from your palette`); }

const STEPS = 6;

/**
 * Per-channel coefficients for a light colour. For warm #ffc468 this gives the tested numbers from
 * the Christmas fox build: red x(1+0.2k)+30k, green x(1+0.2k)(1-0.18k)+20k, blue x(1+0.2k)(1-0.46k)+7k.
 */
export function tint(color) {
  const L = rgb(color).map((v) => v / 255);
  return { drain: L.map((l) => 0.78 * (1 - l)), add: L.map((l) => 30 * Math.pow(l, 1.6)) };
}

function litPixel(s, i, d, o, k, T) {
  const m = 1 + 0.2 * k;
  d[o] = Math.min(255, s[i] * m * (1 - T.drain[0] * k) + T.add[0] * k);
  d[o + 1] = Math.min(255, s[i + 1] * m * (1 - T.drain[1] * k) + T.add[1] * k);
  d[o + 2] = Math.min(255, s[i + 2] * m * (1 - T.drain[2] * k) + T.add[2] * k);
  d[o + 3] = 255;
}

const quant = (k, x, y) => { const q = clamp(k, 0, 1) * STEPS, lo = Math.floor(q); return (lo + (band(q - lo, x, y, 2) ? 1 : 0)) / STEPS; };

/**
 * Bake lights into a painted canvas, in place. lights = [{ field(x, y) -> 0..1, color: '#hex' }].
 * Where several overlap, the strongest one's colour wins and strengths combine as 1 - prod(1 - k).
 * x0..: the rectangle to touch (defaults to the whole canvas). Coordinates are the canvas's own.
 */
export function bake(canvas, lights, x0 = 0, y0 = 0, w = canvas.width, h = canvas.height) {
  const g = canvas.getContext('2d');
  x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0));
  w = Math.min(w, canvas.width - x0); h = Math.min(h, canvas.height - y0);
  if (w <= 0 || h <= 0) return;
  const img = g.getImageData(x0, y0, w, h), s = img.data;
  const src = new Uint8ClampedArray(s);
  const T = lights.map((l) => tint(l.color || needColour('bake')));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3] < 200) continue;
      const wx = x0 + x, wy = y0 + y;
      let best = -1, bk = 0, keep = 1;
      for (let n = 0; n < lights.length; n++) {
        const k = lights[n].field(wx, wy);
        if (k <= 0) continue;
        keep *= 1 - clamp(k, 0, 1);
        if (k > bk) { bk = k; best = n; }
      }
      if (best < 0) continue;
      const k = quant(1 - keep, wx, wy);
      if (k > 0) litPixel(src, i, s, i, k, T[best]);
    }
  g.putImageData(img, x0, y0);
}

/**
 * A re-lit overlay of part of a painting, for a light that switches on: only the pixels this light
 * reaches are kept, so it can be faded in with globalAlpha. src is ImageData of the whole painting.
 * Returns { c, x, y } with c a canvas to draw at (x, y) in the painting's space.
 */
export function overlay(src, x0, y0, w, h, field, color = needColour('overlay')) {
  x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0));
  w = Math.min(w, src.width - x0); h = Math.min(h, src.height - y0);
  const [c, g] = mk(Math.max(1, w), Math.max(1, h));
  const out = g.createImageData(Math.max(1, w), Math.max(1, h));
  const s = src.data, d = out.data, W = src.width, T = tint(color);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const wx = x0 + x, wy = y0 + y, i = (wy * W + wx) * 4;
      if (s[i + 3] < 200) continue;
      const raw = field(wx, wy);
      if (raw <= 0.03) continue;
      const k = quant(raw, wx, wy);
      if (k > 0) litPixel(s, i, d, (y * w + x) * 4, k, T);
    }
  g.putImageData(out, 0, 0);
  return { c, x: x0, y: y0 };
}

// ---------------------------------------------------------------- light shapes
// Every field returns 0..1. Shapes are what make it read as light and not as a decal: a ball round
// the source that is weaker above a cap, an ellipse on the ground, a cone below, a wedge from a door.
export const shape = {
  /** Ball of light round a source. cap: pixels above cy - cap get 40 %, as under a lamp's hood. */
  ball(cx, cy, r, { power = 1.25, peak = 0.8, cap = null } = {}) {
    return (x, y) => {
      const d = Math.hypot(x - cx, y - cy);
      if (d >= r) return 0;
      let a = Math.pow(1 - d / r, power) * peak;
      if (cap !== null && y < cy - cap) a *= 0.4;
      return a;
    };
  },
  /** Ellipse pool on the ground (rx wide, ry deep), strongest at its centre. Ground pixels only if ground(x) is given. */
  pool(cx, cy, rx, ry, { power = 0.85, peak = 1, ground = null } = {}) {
    return (x, y) => {
      if (ground && y < ground(x) - 1) return 0;
      const e = Math.hypot((x - cx) / rx, (y - cy) / ry);
      return e < 1 ? Math.pow(1 - e, power) * peak : 0;
    };
  },
  /** Glow round a rectangle (a window): reach px of falloff from its edge. */
  rect(rx, ry, rw, rh, reach = 8, { power = 1.4, peak = 0.5 } = {}) {
    return (x, y) => {
      const dx = Math.max(rx - x, 0, x - (rx + rw - 1)), dy = Math.max(ry - y, 0, y - (ry + rh - 1));
      const d = Math.hypot(dx, dy);
      return d < reach ? Math.pow(1 - d / reach, power) * peak : 0;
    };
  },
  /** Downward cone from (cx, top): w0 wide at the top, w1 at the bottom, h tall. */
  cone(cx, top, h, w0, w1, { peak = 0.6 } = {}) {
    return (x, y) => {
      const t = (y - top) / h;
      if (t < 0 || t > 1) return 0;
      const half = (w0 + (w1 - w0) * t) / 2, d = Math.abs(x - cx) / half;
      return d < 1 ? peak * (1 - t * 0.75) * (1 - d * d) : 0;
    };
  },
  max(...fs) { return (x, y) => { let k = 0; for (const f of fs) { const v = f(x, y); if (v > k) k = v; } return k; }; },
  scale(f, s) { return (x, y) => f(x, y) * s; },
};

// ---------------------------------------------------------------- glow in the air
/**
 * A halo painted in rings and drawn source-over. stops: [[radius 0..1, opacity, '#hex'], ...] from
 * the centre out. Alpha and colour both step (5 steps, Bayer at each edge) so the rings stay distinct.
 * Ring colours: the inner rings lighter than the sky they sit on (per sky). The faint OUTER ring must
 * not average to grey: when the light is across the wheel from the sky (warm light on a teal or blue
 * night) make it a dark, saturated colour near the sky's lightness on the light's side (a deep plum),
 * never the light's own colour at low opacity (SKILL.md law 8, references/light.md).
 * dither: true makes every pixel either fully the ring colour or empty (opacity becomes a Bayer
 * density); at r > 8 it reads as glitter. ditherBelow dithers only the faint fringe; it stops the grey
 * but reads as a dotted ring at r >= 12. For warm light on a teal or blue-green sky prefer a dark,
 * saturated outer colour near the sky's lightness (see references/light.md).
 */
export function halo(r, stops, steps = 5, { dither = false, ditherBelow = 0 } = {}) {
  const size = r * 2;
  const [c, g] = mk(size, size);
  const img = g.createImageData(size, size);
  const st = stops.map(([d, a, col]) => [d, a, rgb(col)]);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
      if (d >= 1) continue;
      let k = 0;
      while (k < st.length - 2 && d > st[k + 1][0]) k++;
      const [d0, a0, c0] = st[k], [d1, a1, c1] = st[k + 1];
      const u = clamp((d - d0) / (d1 - d0), 0, 1);
      let a = a0 + (a1 - a0) * u;
      const q = a * steps, lo = Math.floor(q);
      a = (lo + (q - lo > bayer(x, y) ? 1 : 0)) / steps;
      const cu = u > bayer(x + 2, y + 1) ? c1 : c0;
      const i = (y * size + x) * 4;
      img.data[i] = cu[0]; img.data[i + 1] = cu[1]; img.data[i + 2] = cu[2];
      const raw = a0 + (a1 - a0) * u;
      // dither: every pixel opaque or empty. ditherBelow: only the faint fringe (opacity under the
      // value) is dithered, so it cannot blend toward grey; the bright core stays smooth.
      img.data[i + 3] = dither || raw < ditherBelow ? (raw / (dither ? 1 : Math.max(ditherBelow, 0.001)) * 0.5 > bayer(x + 1, y + 3) ? 255 : 0) : Math.round(clamp(a, 0, 1) * 255);
    }
  g.putImageData(img, 0, 0);
  return c;
}

/** A dithered wedge of light (door spill, window shaft, lamp cone). Returns { c, ox } where ox is the top centre. */
export function wedge(w0, w1, h, { skew = 0, peak = 0.35, color = needColour('wedge') } = {}) {
  const W2 = Math.ceil(Math.max(w0, w1) + Math.abs(skew) + 2);
  const [c, g] = mk(W2, h);
  const img = g.createImageData(W2, h);
  const [R, G, B] = rgb(color);
  const x0 = skew < 0 ? -skew : 0;
  for (let y = 0; y < h; y++) {
    const t = y / Math.max(1, h - 1);
    const half = (w0 + (w1 - w0) * t) / 2, cx = x0 + Math.max(w0, w1) / 2 + skew * t;
    for (let x = 0; x < W2; x++) {
      const d = Math.abs(x + 0.5 - cx) / half;
      if (d >= 1) continue;
      let a = peak * (1 - t * 0.75) * (1 - d * d);
      const q = a * 5, lo = Math.floor(q);
      a = (lo + (q - lo > bayer(x, y) ? 1 : 0)) / 5;
      const i = (y * W2 + x) * 4;
      img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = Math.round(clamp(a, 0, 1) * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return { c, ox: x0 + Math.max(w0, w1) / 2 };
}

/**
 * Whole-frame grade: multiply by a pale tint, then add a little colour. Cheap (two fillRects).
 * Measure it: check.mjs and stills.mjs print the average colour of the top and bottom fifth of each
 * shot (avg top / bottom); a grade nobody can see is not a grade. Typical: mul '#ffe9cc' at up to 0.85, add '#ffa640' at up to 0.09.
 */
export function grade(g, w, h, { mul = null, mulA = 0, add = null, addA = 0 } = {}) {
  if (mul && mulA > 0.001) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = mulA; g.fillStyle = mul; g.fillRect(0, 0, w, h); }
  if (add && addA > 0.001) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = addA; g.fillStyle = add; g.fillRect(0, 0, w, h); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
