// Numbers measured on a 320x180 frame, so a picture can be argued about with something
// better than adjectives. Used by check.mjs and stills.mjs.
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
export function oklab(r, g, b) {
  r = lin(r); g = lin(g); b = lin(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const hexRgb = (h) => { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const dist = (A, B) => 100 * Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);

/**
 * colours:   distinct colours in the frame (the gallery's frames: 80-650; the origin's, with its light
 *            blends, 540-3300). A symptom, not a target: top32 says more
 * top32:     share of pixels covered by the 32 commonest colours (low = smeared alpha or gradients)
 * blackGrey: share of pixels that are near-black (OKLab L < 0.16) or a mid grey (chroma < 0.035, L < 0.85;
 *            pale highlights are allowed to be nearly neutral)
 * lowChroma: share of pixels with chroma < 0.05 at mid lightness (0.2 < L < 0.8): large areas of nearly
 *            grey material. The Christmas fox stills measure 2-8 %; the first night market measured 24-38 %
 * sky:       share of pixels that are exactly a sky colour (scene.meta.sky): open sky. The fox's wide
 *            shots measure 26-38 %
 * avgTop/avgBottom: mean colour of the top and bottom fifth (measure a grade with these)
 * checker:   share of pixels in a 1 px checkerboard (differs from all 4 neighbours, equals all 4
 *            diagonals): above ~8 % the picture reads as a screen door once scaled up
 * lum:       mean brightness 0..255; lumTop/lumBottom: same for the top and bottom fifth
 * meanL, p10L, p90L: OKLab lightness of the frame: mean, darkest tenth, brightest tenth
 * dark:      share of pixels with OKLab L < 0.30 (mud). A night scene can be dark and still readable;
 *            mud is a frame whose darks swallow a third of it
 * common:    the 12 commonest colours with their share (to list a graded sky in meta.sky)
 * For the night profile (MOOD night or dark):
 * p99L:      lightness of the brightest 1 % (at night the lamps, windows and signs live here)
 * lit:       share of pixels at L >= 0.62: lamp glass, lit windows, signs, lit pools
 * skyL, skyMaxL: mean lightness of the open-sky pixels, and the lightest sky colour that covers
 *            >= 0.3 % of the frame (null when no listed sky colour is on screen)
 * wetLit:    share of the bottom fifth at L >= 0.55: lights reflected in wet ground (0.45 also counted
 *            a pale kerb row; title hints down there count too, so look at the play shots)
 * p50L:      the median lightness (night: the lights must stand clear of it, p99L - p50L)
 * warmCold:  hue angle between the lit pixels' mean colour and the sky's (or the top fifth's); a
 *            night reads warm against cold (the rainy-night ramen: lanterns on navy)
 */
export function frameStats(img, skyColours = []) {
  const { w, h, data } = img, counts = new Map();
  const sky = new Set(skyColours.map((c) => parseInt(c.slice(1, 7), 16)));
  let bg = 0, chk = 0, lum = 0, lumT = 0, lumB = 0, skyN = 0, low = 0, sumL = 0, dark = 0;
  let lit = 0, wet = 0, wetN = 0, skySumL = 0, skyA = 0, skyB = 0, litA = 0, litB = 0, topA = 0, topB = 0, topN = 0;
  const skyShare = new Map();
  const hist = new Uint32Array(101);
  const top = [0, 0, 0], bot = [0, 0, 0];
  const at = (x, y) => { x = Math.max(0, Math.min(w - 1, x)); y = Math.max(0, Math.min(h - 1, y)); const i = (y * w + x) * 4; return (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]; };
  const labCache = new Map();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, v = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
      counts.set(v, (counts.get(v) || 0) + 1);
      const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      lum += l;
      if (y < h / 5) { lumT += l; top[0] += data[i]; top[1] += data[i + 1]; top[2] += data[i + 2]; }
      if (y >= h - h / 5) { lumB += l; bot[0] += data[i]; bot[1] += data[i + 1]; bot[2] += data[i + 2]; }
      let L = labCache.get(v);
      if (!L) { L = oklab(data[i], data[i + 1], data[i + 2]); labCache.set(v, L); }
      if (sky.has(v)) { skyN++; skySumL += L[0]; skyA += L[1]; skyB += L[2]; skyShare.set(v, (skyShare.get(v) || 0) + 1); }
      if (L[0] >= 0.62) { lit++; litA += L[1]; litB += L[2]; }
      if (y < h / 5) { topA += L[1]; topB += L[2]; topN++; }
      if (y >= h - h / 5) { wetN++; if (L[0] >= 0.55) wet++; }
      const C = Math.hypot(L[1], L[2]);
      sumL += L[0]; hist[Math.max(0, Math.min(100, Math.floor(L[0] * 100)))]++; if (L[0] < 0.3) dark++;
      if (L[0] < 0.16 || (C < 0.035 && L[0] < 0.85)) bg++;
      if (L[0] > 0.2 && L[0] < 0.8 && C < 0.05) low++;
      if (x > 0 && y > 0 && x < w - 1 && y < h - 1) {
        const n = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)], d = [at(x - 1, y - 1), at(x + 1, y - 1), at(x - 1, y + 1), at(x + 1, y + 1)];
        if (n.every((q) => q !== v) && d.every((q) => q === v)) chk++;
      }
    }
  const N = w * h, sorted = [...counts.values()].sort((a, b) => b - a);
  const top32 = sorted.slice(0, 32).reduce((a, b) => a + b, 0) / N;
  const avg = (a) => '#' + a.map((v) => Math.round(v / (N / 5)).toString(16).padStart(2, '0')).join('');
  const pct = (q) => { let acc = 0; for (let i = 0; i <= 100; i++) { acc += hist[i]; if (acc >= q * N) return i / 100; } return 1; };
  let skyMaxL = null;
  for (const [v, n] of skyShare) if (n >= 0.003 * N) { const L = labCache.get(v)[0]; skyMaxL = Math.max(skyMaxL ?? 0, L); }
  const hue = (a, b) => (Math.atan2(b, a) * 180) / Math.PI;
  const [ca, cb] = skyN ? [skyA / skyN, skyB / skyN] : [topA / topN, topB / topN];
  const warmCold = lit && Math.hypot(litA / lit, litB / lit) > 0.02 && Math.hypot(ca, cb) > 0.02 ? Math.round(Math.abs(((hue(litA, litB) - hue(ca, cb) + 540) % 360) - 180)) : null;
  const common = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([v, n]) => '#' + v.toString(16).padStart(6, '0') + ' ' + (n * 100 / N).toFixed(1) + '%');
  return {
    meanL: +(sumL / N).toFixed(3), p10L: pct(0.1), p90L: pct(0.9), dark: +(dark / N).toFixed(3), common,
    p50L: pct(0.5), p99L: pct(0.99), lit: +(lit / N).toFixed(3), skyL: skyN ? +(skySumL / skyN).toFixed(3) : null, skyMaxL: skyMaxL === null ? null : +skyMaxL.toFixed(3),
    wetLit: +(wet / Math.max(1, wetN)).toFixed(3), warmCold,
    colours: counts.size, top32: +top32.toFixed(3), blackGrey: +(bg / N).toFixed(4), checker: +(chk / N).toFixed(4),
    sky: sky.size ? +(skyN / N).toFixed(3) : null, lowChroma: +(low / N).toFixed(3),
    lum: Math.round(lum / N), lumTop: Math.round(lumT / (N / 5)), lumBottom: Math.round(lumB / (N / 5)), avgTop: avg(top), avgBottom: avg(bot),
  };
}

/**
 * How well the hero reads. withHero / noHero: the same frame drawn with and without the hero.
 * pixels:  how many pixels the hero changes (its size on screen)
 * edge:    mean OKLab distance (x100) between the hero's outer pixels and what is behind them
 *          (under ~12 the hero melts into the scene)
 * leak:    share of the surroundings (hero box + 24 px) whose colour is within 10 of the hero's key
 *          colour: the hero must own its colour (above ~3 % something nearby wears it)
 */
export function heroStats(withHero, noHero, key) {
  const { w, h } = withHero, A = withHero.data, B = noHero.data;
  const mask = new Uint8Array(w * h);
  let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
  for (let i = 0; i < w * h; i++) if (A[i * 4] !== B[i * 4] || A[i * 4 + 1] !== B[i * 4 + 1] || A[i * 4 + 2] !== B[i * 4 + 2]) { mask[i] = 1; n++; const x = i % w, y = (i / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (!n) return { pixels: 0, edge: 0, leak: 0 };
  let es = 0, en = 0;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = y * w + x;
      if (!mask[i]) continue;
      const out = (x > 0 && !mask[i - 1]) || (x < w - 1 && !mask[i + 1]) || (y > 0 && !mask[i - w]) || (y < h - 1 && !mask[i + w]);
      if (!out) continue;
      es += dist(oklab(A[i * 4], A[i * 4 + 1], A[i * 4 + 2]), oklab(B[i * 4], B[i * 4 + 1], B[i * 4 + 2])); en++;
    }
  const K = key ? oklab(...hexRgb(key)) : null;
  let near = 0, tot = 0;
  if (K) {
    for (let y = Math.max(0, y0 - 24); y <= Math.min(h - 1, y1 + 24); y++)
      for (let x = Math.max(0, x0 - 24); x <= Math.min(w - 1, x1 + 24); x++) {
        const i = y * w + x;
        if (mask[i]) continue;
        tot++;
        if (dist(oklab(B[i * 4], B[i * 4 + 1], B[i * 4 + 2]), K) < 10) near++;
      }
  }
  return { pixels: n, box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1], edge: +(es / Math.max(1, en)).toFixed(1), leak: +(near / Math.max(1, tot)).toFixed(4) };
}

/**
 * The night profile's numbers (MOOD night or dark). A night cannot meet the day's lightness floor
 * honestly: asked to, the rainy-night ramen lit the whole world and read as a green dusk (mean L
 * 0.51-0.54, open sky 0.52-0.53, nothing darker than L 0.30). So at night the floor goes and readability
 * gates take its place: the frame is dark, its lights are the brightest things and cover a real share,
 * the sky is a night sky, the hero still stands out, the ink floor (L 0.16) and the chroma laws stay.
 * Calibrated on the blind test's two ramen streets: the one that read as night measured mean L
 * 0.34, sky 0.18, brightest 1 % at 0.96-0.98, 10-11 % lit, 0.5-1.7 % of the bottom fifth lit by
 * reflections (but 8.5 % crushed below L 0.16 and half its pixels grey, which this skill still fails).
 * A copy of the skill's street re-coloured for night (palette only) passed at mean 0.30-0.35, sky
 * 0.25, 3.5-8.7 % lit, brightest 1 % at 0.92-0.94, reflections 1.6-1.8 % in the play shots, hero
 * edge 17-42.
 */
export const NIGHT = {
  meanMax: 0.4, meanWarn: 0.34, meanLow: 0.2, // mean OKLab L: night reads at 0.18-0.34
  skyMax: 0.36, skyWarn: 0.3, skyBand: 0.55, // open-sky pixels' mean L; no sky band lighter than 0.55
  p99Min: 0.75, p99Warn: 0.82, // the brightest 1 %: lamps, windows, signs
  litMin: 0.03, litWarn: 0.05, // share at L >= 0.62
  darkMax: 0.8, darkWarn: 0.7, // share below L 0.30
  edgeMin: 12, edgeWarn: 16, // hero edge contrast
  wetMin: 0.005, wetWarn: 0.01, // share of the bottom fifth at L >= 0.55, with rain
  standOut: 0.45, // p99L - p50L: the lights stand clear of the frame (warning only)
  warmCold: 60, // degrees between the lights and the sky (warning only)
};

/**
 * Hard limits for a frame: a broken one fails the check. Set against the bar (the Christmas fox
 * stills) and STRICTER than it where it was weakest: its six stills measure black/grey 0.6-10 %,
 * low chroma 2-16 %, mean L 0.62-0.72, darkest tenth 0.33-0.51; its two ungraded wide shots 26 and
 * 38 % open sky. focus: the payoff's screen box [x, y, w, h] from info().focus, which the hero must
 * stay 6 px clear of. sky: false for a shot that shows no sky at all. mood: readMood() from lib.mjs;
 * the day profile (the default) is the lightness floor below, the night profile is NIGHT.
 */
export function failures(fs, hs, { title = false, focus = null, sky = true, mood = null } = {}) {
  const f = [], night = mood?.profile === 'night', N = NIGHT;
  if (!night) {
    if (fs.meanL < 0.38) f.push(`mean lightness ${fs.meanL} (limit 0.38; the bar measures 0.62-0.72): muddy, lift the darks and the big surfaces`);
    if (fs.p10L < 0.22) f.push(`the darkest tenth of the frame sits at L ${fs.p10L} (limit 0.22): the darks swallow detail`);
    if (fs.dark > 0.3) f.push(`${(fs.dark * 100).toFixed(0)} % of the frame is darker than L 0.30 (limit 30 %): mud`);
  } else {
    if (fs.meanL > N.meanMax) f.push(`mean lightness ${fs.meanL} (night limit ${N.meanMax}; night reads at 0.18-0.34): this is dusk, not night. Darken the sky and every unlit surface and let the lights carry the frame`);
    if (mood.mood === 'night' && sky !== false && fs.skyL !== null) {
      if (fs.skyL > N.skyMax) f.push(`the open sky averages L ${fs.skyL} (night limit ${N.skyMax}): a night sky is deep navy, blue-black, dark slate or indigo at L 0.18-0.30`);
      if (fs.skyMaxL !== null && fs.skyMaxL > N.skyBand) f.push(`a sky band sits at L ${fs.skyMaxL} (night limit ${N.skyBand}): a horizon that bright is dusk; keep a town glow under 0.5`);
    }
    if (fs.p99L < N.p99Min) f.push(`the brightest 1 % of the frame is at L ${fs.p99L} (night limit ${N.p99Min}): at night the lights are the brightest things; lamp glass, lit windows and signs at L 0.80-0.95`);
    if (fs.lit < N.litMin) f.push(`only ${(fs.lit * 100).toFixed(1)} % of the frame is lit (L >= 0.62; night limit ${N.litMin * 100} %): lit windows, signs, lamps and their pools should cover 5-15 %`);
    if (fs.dark > N.darkMax) f.push(`${(fs.dark * 100).toFixed(0)} % of the frame is darker than L 0.30 (night limit ${N.darkMax * 100} %): the unlit world still needs readable mid tones (walls, ground, silhouettes at L 0.30-0.45)`);
    if (mood.wet && fs.wetLit < N.wetMin) f.push(`wet ground reflects nothing: ${(fs.wetLit * 100).toFixed(1)} % of the bottom fifth is lit (L >= 0.55; night limit ${N.wetMin * 100} %): stretch each light's reflection down into the wet ground`);
  }
  if (fs.sky !== null && fs.sky < 0.01 && !title && sky !== false) f.push('meta.sky matches under 1 % of this shot: a grade moved the sky or the list is stale; list the sky colours as they are on screen (stills.mjs --colours) or mark the shot sky: false');
  if (focus && hs && hs.box) {
    const [hx, hy, hw, hh] = hs.box, [fx, fy, fw, fh] = focus, m = 6;
    if (hx < fx + fw + m && hx + hw > fx - m && hy < fy + fh + m && hy + hh > fy - m) f.push(`the hero (box ${hs.box.join(',')}) stands within 6 px of the payoff (focus ${focus.map(Math.round).join(',')}): move it clear`);
  }
  if (fs.blackGrey > 0.01) f.push(`${(fs.blackGrey * 100).toFixed(1)} % near-black or grey pixels (limit 1 %)`);
  if (fs.lowChroma > 0.15) f.push(`${(fs.lowChroma * 100).toFixed(1)} % of the frame is low-chroma material (limit 15 %; the bar's play stills measure 2-8 %): raise the chroma of the big surfaces`);
  if (fs.sky !== null && fs.sky > 0.45 && !title) f.push(`${(fs.sky * 100).toFixed(1)} % open sky (limit 45 %; the bar's ungraded wide shots measure 26-38 %): raise a big far shape into the upper half`);
  const edgeMin = night ? N.edgeMin : 10;
  if (hs && hs.pixels && hs.edge < edgeMin) f.push(`hero edge contrast ${hs.edge} (limit ${edgeMin}): the hero melts into the background`);
  if (hs && hs.pixels && hs.leak > 0.05) f.push(`${(hs.leak * 100).toFixed(1)} % of the hero's surroundings wear its colour (limit 5 %)`);
  return f;
}

/** Plain-language warnings for a frame, with the threshold that tripped. mood: as for failures(). */
export function warnings(fs, hs, { mood = null } = {}) {
  const w = [], night = mood?.profile === 'night', N = NIGHT;
  if (fs.sky !== null && fs.sky > 0.4) w.push(`${(fs.sky * 100).toFixed(1)} % open sky (> 40 %)`);
  if (fs.lowChroma > 0.1) w.push(`${(fs.lowChroma * 100).toFixed(1)} % low-chroma material (> 10 %)`);
  if (fs.blackGrey > 0.005) w.push(`${(fs.blackGrey * 100).toFixed(1)} % of pixels are near-black or grey (law: no pure black, no grey; tint toward the sky or the light)`);
  if (!night) {
    if (fs.meanL < 0.42) w.push(`mean lightness ${fs.meanL} (< 0.42): on the dark side, check it reads at 1x`);
    if (fs.dark > 0.2) w.push(`${(fs.dark * 100).toFixed(0)} % of the frame darker than L 0.30 (> 20 %)`);
  } else {
    if (fs.meanL > N.meanWarn && fs.meanL <= N.meanMax) w.push(`mean lightness ${fs.meanL} (> ${N.meanWarn}): on the bright side for night`);
    if (fs.meanL < N.meanLow) w.push(`mean lightness ${fs.meanL} (< ${N.meanLow}): very dark, check every important shape reads at 1x`);
    if (mood.mood === 'night' && fs.skyL !== null && fs.skyL > N.skyWarn && fs.skyL <= N.skyMax) w.push(`the open sky averages L ${fs.skyL} (> ${N.skyWarn}): light for a night sky`);
    if (fs.p99L >= N.p99Min && fs.p99L < N.p99Warn) w.push(`the brightest 1 % is at L ${fs.p99L} (< ${N.p99Warn}): the lights could be brighter`);
    if (fs.lit >= N.litMin && fs.lit < N.litWarn) w.push(`${(fs.lit * 100).toFixed(1)} % of the frame is lit (< ${N.litWarn * 100} %)`);
    if (fs.dark > N.darkWarn && fs.dark <= N.darkMax) w.push(`${(fs.dark * 100).toFixed(0)} % of the frame darker than L 0.30 (> ${N.darkWarn * 100} %)`);
    if (mood.wet && fs.wetLit >= N.wetMin && fs.wetLit < N.wetWarn) w.push(`${(fs.wetLit * 100).toFixed(1)} % of the bottom fifth is lit (< ${N.wetWarn * 100} %): thin reflections for wet ground`);
    if (fs.p99L - fs.p50L < N.standOut) w.push(`the brightest 1 % sits only ${(fs.p99L - fs.p50L).toFixed(2)} above the median (< ${N.standOut}): the lights do not stand clear of the frame`);
    if (fs.warmCold !== null && fs.warmCold < N.warmCold) w.push(`the lights and the sky sit ${fs.warmCold} degrees apart on the colour wheel (< ${N.warmCold}): night reads best warm against cold`);
  }
  if (!night && fs.p90L - fs.p10L < 0.3) w.push(`lightness range ${(fs.p90L - fs.p10L).toFixed(2)} between darkest and brightest tenth (< 0.30): flat, no light to read by`);
  if (fs.checker > 0.08) w.push(`${(fs.checker * 100).toFixed(1)} % of the frame is 1 px checker (screen door at 4-6x; keep dither to a narrow band)`);
  if (fs.top32 < 0.6) w.push(`the 32 commonest colours cover only ${(fs.top32 * 100).toFixed(0)} % (smeared alpha or gradients; use stepped light and flat colour)`);
  if (hs && hs.pixels) {
    const edgeWarn = night ? N.edgeWarn : 12, edgeMin = night ? N.edgeMin : 0;
    if (hs.edge < edgeWarn && hs.edge >= edgeMin) w.push(`hero edge contrast ${hs.edge} (< ${edgeWarn}): the hero melts into the background here`);
    if (hs.leak > 0.03) w.push(`${(hs.leak * 100).toFixed(1)} % of the hero's surroundings wear the hero's colour (> 3 %): the hero must own it`);
  }
  return w;
}

/**
 * The first frame: is the subject the brief names on screen, big, and (at night) the brightest thing?
 * box: the subject on screen [x0, x1] (or [x0, x1, y0, y1]) in frame pixels, from scene.meta.subject
 * (world x on the play layer) minus the camera. Returns:
 * cover:   share of the frame's width the subject spans (the rule: >= 0.35; the blind test's no-skill
 *          ramen shop spanned 0.57, the skill's street 0 because its ramen stall was 600 px away)
 * lit:     share of the frame's lit pixels (L >= 0.62) that sit on the subject (night: >= 0.5). The
 *          no-skill shop front held 62 %; the skill's street, with its shuttered tofu shop taken as the
 *          subject, 26 % (the vending machines and the street lamp carried the light)
 * peak, p99: the subject's brightest light (the L that its brightest 0.3 % of the frame's pixel
 *          count reach) and the frame's brightest 1 %. At night peak >= p99 - 0.02: the subject holds
 *          a light as bright as anything in the frame. A share of the brightest 1 % was tried first
 *          and failed a stall that plainly carried the frame, because one big cream window next
 *          door set the top 1 % on its own
 * lights:  separate lit shapes on the subject (8-connected patches of L >= 0.62, >= 6 px each): lit
 *          windows, signs, lanterns, lamps. A floor, not a score: rain caught by a light and dither
 *          that breaks a window into pieces both add to it (the no-skill shop front counts 51-58, the
 *          skill's stall with the start moved onto it 29)
 */
export const FIRST = { coverMin: 0.35, coverWarn: 0.45, litMin: 0.5, litWarn: 0.6, peakTol: 0.02, lightsMin: 4, lightsWarn: 6 };
export function subjectStats(img, box) {
  const { w, h, data } = img;
  const x0 = Math.max(0, Math.round(box[0])), x1 = Math.min(w, Math.round(box[1]));
  const y0 = Math.max(0, Math.round(box[2] ?? 0)), y1 = Math.min(h, Math.round(box[3] ?? h));
  const cover = Math.max(0, x1 - x0) / w;
  const L = new Float32Array(w * h), hist = new Uint32Array(101), cache = new Map();
  for (let i = 0; i < w * h; i++) {
    const v = (data[i * 4] << 16) | (data[i * 4 + 1] << 8) | data[i * 4 + 2];
    let l = cache.get(v);
    if (l === undefined) { l = oklab(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])[0]; cache.set(v, l); }
    L[i] = l; hist[Math.max(0, Math.min(100, Math.floor(l * 100)))]++;
  }
  // the brightest 1 %: walk down the histogram to the bucket that holds the 99th percentile
  let acc = 0, cut = 100;
  for (; cut > 0; cut--) { acc += hist[cut]; if (acc >= 0.01 * w * h) break; }
  const inBox = (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1;
  let lit = 0, litIn = 0;
  const mine = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const l = L[y * w + x], on = inBox(x, y);
    if (on) mine.push(l);
    if (l >= 0.62) { lit++; if (on) litIn++; }
  }
  mine.sort((a, b) => b - a);
  const peak = mine.length ? mine[Math.min(mine.length - 1, Math.floor(0.003 * w * h))] : 0;
  const seen = new Uint8Array(w * h);
  let lights = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const s = y * w + x;
    if (seen[s] || L[s] < 0.62) continue;
    let n = 0; const stack = [s]; seen[s] = 1;
    while (stack.length) {
      const p = stack.pop(), px = p % w, py = (p / w) | 0; n++;
      for (const [qx, qy] of [[px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1], [px - 1, py - 1], [px + 1, py - 1], [px - 1, py + 1], [px + 1, py + 1]]) {
        if (!inBox(qx, qy)) continue;
        const q = qy * w + qx;
        if (!seen[q] && L[q] >= 0.62) { seen[q] = 1; stack.push(q); }
      }
    }
    if (n >= 6) lights++;
  }
  return { cover: +cover.toFixed(3), lit: +(litIn / Math.max(1, lit)).toFixed(3), peak: +peak.toFixed(3), p99: cut / 100, lights, box: [x0, x1, y0, y1] };
}

/** The first-frame rule's failures and warnings (SKILL.md law 13). night: the MOOD's profile is night. */
export function firstFrame(ss, { night = false } = {}) {
  const f = [], w = [], F = FIRST;
  if (ss.cover < F.coverMin) f.push(`the subject spans ${(ss.cover * 100).toFixed(0)} % of the first frame's width (law 13: >= ${F.coverMin * 100} %): open on the thing the brief names; move the start camera or the hero start onto it`);
  else if (ss.cover < F.coverWarn) w.push(`the subject spans ${(ss.cover * 100).toFixed(0)} % of the first frame's width (< ${F.coverWarn * 100} %): a post shows this frame, let the subject fill it`);
  if (night && ss.cover > 0) {
    if (ss.lit < F.litMin) f.push(`only ${(ss.lit * 100).toFixed(0)} % of the first frame's lit pixels (L >= 0.62) sit on the subject (night limit ${F.litMin * 100} %): at night the subject carries the light (lit windows, signs, lanterns); dim what competes or move the camera onto it`);
    else if (ss.lit < F.litWarn) w.push(`${(ss.lit * 100).toFixed(0)} % of the first frame's lit pixels sit on the subject (< ${F.litWarn * 100} %)`);
    if (ss.peak < ss.p99 - F.peakTol) f.push(`the subject's brightest light is at L ${ss.peak}, under the frame's brightest 1 % (${ss.p99}): at night the subject holds the brightest light; something else outshines it`);
    if (ss.lights < F.lightsMin) f.push(`the subject shows ${ss.lights} separate lit shapes in the first frame (night limit ${F.lightsMin}; aim 6-12): lit windows, signs, lanterns, a lamp, figures against the glow`);
    else if (ss.lights < F.lightsWarn) w.push(`the subject shows ${ss.lights} separate lit shapes in the first frame (< ${F.lightsWarn})`);
  }
  return { fails: f, warns: w };
}

/**
 * The palette half of the night profile (palette.mjs and check.mjs run it beside the audit).
 * hero key: it must pop against dark blue, so warm (yellow, orange, red, pink) or pale (cream, white):
 * OKLab L >= 0.6, and not blue-to-violet (hue 200-320) unless it is nearly white (L >= 0.85). The
 * ramen's violet hero took the night's own colour and pushed the sky to teal and olive.
 * sky (MOOD night): keys starting "sky" are the sky; its darkest colour sits at L <= 0.32 and none is
 * lighter than 0.55.
 */
export function nightPalette(pal, hero = [], mood = null) {
  const out = [];
  if (mood?.profile !== 'night') return out;
  const lch = (hex) => { const [L, a, b] = oklab(...hexRgb(hex)); return [L, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360]; };
  const key = hero[0] && pal[hero[0]];
  if (key) {
    const [L, C, H] = lch(key);
    if (L < 0.6) out.push(`hero key ${hero[0]} ${key} is at L ${L.toFixed(2)}: at night the hero pops against the dark, key L >= 0.6 (warm yellow, orange, red, cream)`);
    else if (C > 0.04 && H >= 200 && H <= 320 && L < 0.85) out.push(`hero key ${hero[0]} ${key} is blue-to-violet (hue ${H.toFixed(0)}): that is the night's own range; pick warm yellow, orange, red or cream so the world keeps navy and indigo`);
  }
  if (mood.mood === 'night') {
    const sky = Object.entries(pal).filter(([k, v]) => /^sky/i.test(k) && typeof v === 'string' && v.startsWith('#')).map(([k, v]) => [k, lch(v)[0]]);
    if (sky.length) {
      const darkest = sky.reduce((a, b) => (b[1] < a[1] ? b : a)), light = sky.filter(([, L]) => L > 0.55);
      if (darkest[1] > 0.32) out.push(`the darkest sky colour (${darkest[0]}) is at L ${darkest[1].toFixed(2)}: a night sky's top is deep navy, blue-black, dark slate or indigo at L 0.18-0.30`);
      if (light.length) out.push(`sky colours ${light.map(([k, L]) => `${k} (L ${L.toFixed(2)})`).join(', ')} are lighter than 0.55: a band that bright is dusk, not night`);
    }
  }
  return out;
}
