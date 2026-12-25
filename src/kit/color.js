// Colour helpers: hex <-> numbers, mixing, OKLab/OKLCH, hue-shifting ramps and a palette audit.
// Plain ES, no DOM, so node can import it too (scripts/palette.mjs does).

const cache = new Map();
/** '#rrggbb' -> little-endian 0xAABBGGRR, the layout of a Uint32Array over ImageData. */
export function u32(hex, a = 255) {
  const key = hex + a;
  let v = cache.get(key);
  if (v === undefined) {
    const [r, g, b] = rgb(hex);
    v = ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
    cache.set(key, v);
  }
  return v;
}

export function rgb(hex) {
  const n = parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function hex(r, g, b) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b);
}

/** Straight sRGB mix; good enough for picking in-between ramp steps by hand. */
export function mix(a, b, t) {
  const A = rgb(a), B = rgb(b);
  return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}

export function rgba(h, a) {
  const [r, g, b] = rgb(h);
  return `rgba(${r},${g},${b},${a})`;
}

/** Perceived brightness 0..255. */
export function luma(h) {
  const [r, g, b] = rgb(h);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// ---------------------------------------------------------------- OKLab / OKLCH
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const gam = (c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

export function oklab(h) {
  const [r, g, b] = rgb(h).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function labToRgb(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** [L 0..1, C (0..~0.37), h degrees] */
export function oklch(h) {
  const [L, a, b] = oklab(h);
  return [L, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360];
}

/** OKLCH to hex. Chroma is pulled in until the colour fits in sRGB, so hue and lightness hold. */
export function fromOklch(L, C, H) {
  const hr = (H * Math.PI) / 180;
  let c = C;
  for (let i = 0; i < 24; i++) {
    const v = labToRgb(L, c * Math.cos(hr), c * Math.sin(hr));
    if (v.every((x) => x >= -0.0005 && x <= 1.0005)) return hex(...v.map((x) => gam(Math.min(1, Math.max(0, x)))));
    c *= 0.88;
  }
  const v = labToRgb(L, 0, 0);
  return hex(...v.map((x) => gam(Math.min(1, Math.max(0, x)))));
}

/** Perceptual distance (OKLab, x100). ~2 is just visible, 10 is clearly another colour. */
export function dist(a, b) {
  const A = oklab(a), B = oklab(b);
  return 100 * Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
}

const towardHue = (h, target, amt) => {
  let d = ((target - h + 540) % 360) - 180; // shortest way round
  const step = Math.sign(d) * Math.min(Math.abs(d), Math.abs(amt));
  return (h + step + 360) % 360;
};

/**
 * A ramp that shifts hue as it darkens, lightest first.
 *   ramp({ h: 140, c: 0.12, n: 6 })                      mint to deep teal style
 *   ramp({ h: 40, c: 0.1, n: 5, L: [0.86, 0.3], warm: 80, cool: 300, shift: 30 })
 * h, c: hue (degrees) and chroma of the middle step. L: lightest and darkest lightness.
 * Lights lean toward `warm` (the key light's hue), darks toward `cool` (the shadow's hue), by up to
 * `shift` degrees at the ends. Chroma peaks in the middle and falls at both ends by `ends`.
 */
export function ramp({ h, c = 0.1, n = 6, L = [0.9, 0.25], warm = 85, cool = 285, shift = 28, ends = 0.4 }) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const l = L[0] + (L[1] - L[0]) * t;
    const u = Math.abs(2 * t - 1);
    const hh = t < 0.5 ? towardHue(h, warm, shift * u) : towardHue(h, cool, shift * u);
    const cc = c * (1 - ends * Math.pow(u, 1.5));
    out.push(fromOklch(l, cc, hh));
  }
  return out;
}

/** Pull a colour toward the sky (or haze) colour: distance is desaturation toward the sky, not darkness. */
export function toward(colour, sky, t) {
  const A = oklab(colour), B = oklab(sky);
  const L = A[0] + (B[0] - A[0]) * t, a = A[1] + (B[1] - A[1]) * t, b = A[2] + (B[2] - A[2]) * t;
  const v = labToRgb(L, a, b);
  return hex(...v.map((x) => gam(Math.min(1, Math.max(0, x)))));
}

/**
 * Audit a palette against the style laws. Returns a list of plain-language problems (empty = pass).
 *   pal:   { name: '#hex', ... }
 *   hero:  names of the colours the hero owns, KEY colour first (then its rim and shade)
 *   shared: names exempt from the hero test (the hero's own skin, boots...), each with a reason in the palette file
 *   ramps: { name: ['#light', ..., '#dark'] }
 *   allow: names exempt from the grey/black test (e.g. a deliberately neutral UI shade)
 * Grey: chroma < 0.035 with 0.16 <= L < 0.85 (0.025 let through stones and greys a critic called grey).
 */
export function audit(pal, { hero = [], ramps = {}, allow = [], shared = [], heroGap = 12 } = {}) {
  const issues = [];
  for (const [k, v] of Object.entries(pal)) {
    if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) continue;
    if (allow.includes(k)) continue;
    const [L, C] = oklch(v);
    if (L < 0.16) issues.push(`${k} ${v}: too close to black (OKLab L ${L.toFixed(2)}); the darkest ink should be a deep hue, L >= 0.16`);
    if (C < 0.035 && L >= 0.16 && L < 0.85) issues.push(`${k} ${v}: reads grey (chroma ${C.toFixed(3)}); tint it toward the sky or the light, chroma >= 0.035`);
  }
  for (const [name, list] of Object.entries(ramps)) {
    if (list.length < 3) continue;
    const ls = list.map((c) => oklch(c));
    for (let i = 1; i < ls.length; i++) if (ls[i][0] >= ls[i - 1][0]) issues.push(`ramp ${name}: step ${i} is not darker than step ${i - 1}`);
    const hs = ls.filter((x) => x[1] > 0.02).map((x) => x[2]);
    if (hs.length >= 2) {
      const span = Math.abs((((hs[hs.length - 1] - hs[0]) + 540) % 360) - 180);
      if (span < 12) issues.push(`ramp ${name}: hue moves only ${span.toFixed(0)} degrees from light to dark; shift it (>= 12) so the darks are not just darker`);
    }
  }
  // The hero owns its colour. Distance alone misses the real failure (the Christmas fox build's
  // orange fox vanished on an orange-red brick 16 units away and sat fine on a dusty rose 12 away),
  // so a colour of the same family (hue within 22 degrees, both saturated, similar lightness) is
  // flagged too. Names in `shared` are allowed, with a reason, e.g. a light colour used only in glows.
  // hero[0] is the KEY colour (the big mass people recognise the hero by) and gets the full test;
  // the hero's other colours (rim, shade) only have to stay clearly apart (>= 6) from the world's.
  const heroSet = new Set(hero);
  hero.forEach((k, idx) => {
    const hc = pal[k];
    if (!hc) { issues.push(`hero colour ${k} is not in the palette`); return; }
    const [hL, hC, hH] = oklch(hc);
    for (const [o, v] of Object.entries(pal)) {
      if (heroSet.has(o) || shared.includes(o) || typeof v !== 'string' || !v.startsWith('#')) continue;
      const d = dist(hc, v);
      if (idx > 0) { if (d < 6) issues.push(`hero colour ${k} ${hc} is nearly the same as ${o} ${v} (${d.toFixed(1)} < 6)`); continue; }
      const [L, C, H] = oklch(v);
      const dh = Math.abs(((H - hH + 540) % 360) - 180);
      const family = hC > 0.07 && C > 0.07 && dh < 22 && Math.abs(L - hL) < 0.2;
      if (d < heroGap) issues.push(`hero key colour ${k} ${hc} is only ${d.toFixed(1)} from ${o} ${v} (needs >= ${heroGap}); the hero must own its colour`);
      else if (family) issues.push(`hero key colour ${k} ${hc} and ${o} ${v} are one colour family (hue ${dh.toFixed(0)} deg apart); move ${o} away or list it in SHARED with a reason`);
    }
  });
  return issues;
}
