// Particles and weather. Everything is whole pixels: positions are rounded at draw time, sparks
// are single pixels or 3 px crosses, puffs are pre-drawn discs. Colours always come from the
// scene's palette; nothing here picks a colour of its own except the defaults you override.
import { Pix, rng, mk, bayer } from './pix.js';

const discCache = new Map();
function disc(r, color) {
  const key = r + color;
  let c = discCache.get(key);
  if (!c) { const s = Math.ceil(r * 2) + 1, px = new Pix(s, s); px.disc((s - 1) / 2, (s - 1) / 2, r, color); c = px.toCanvas(); discCache.set(key, c); }
  return c;
}

/**
 * Fading without translucency: a disc thins out through the 4x4 Bayer pattern in quarter steps,
 * a single-pixel particle blinks out at its own moment. Every pixel on screen stays a palette
 * colour (alpha over a different colour makes greys: the first desert's dust did).
 */
function ddisc(r, color, cover) {
  const q = Math.max(1, Math.min(4, Math.ceil(cover * 4 - 1e-6)));
  if (q === 4) return disc(r, color);
  const key = r + color + '/' + q;
  let c = discCache.get(key);
  if (!c) {
    const s = Math.ceil(r * 2) + 1, px = new Pix(s, s);
    px.disc((s - 1) / 2, (s - 1) / 2, r, color);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (bayer(x, y) >= q / 4) px.d[y * s + x] = 0;
    c = px.toCanvas(); discCache.set(key, c);
  }
  return c;
}
const keep = (p, a) => a >= 1 || (p.seed ??= Math.random()) < a;

/** Four-point twinkle. size 0: a pixel, 1: a small plus, 2: a long-armed star. core = centre colour. */
export function drawSparkle(g, x, y, size, color, alpha = 1, core = null) {
  g.globalAlpha = alpha;
  g.fillStyle = color;
  if (size <= 0) g.fillRect(x, y, 1, 1);
  else if (size === 1) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
  else { g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5); }
  if (size >= 1 && core) { g.fillStyle = core; g.fillRect(x, y, 1, 1); }
  g.globalAlpha = 1;
}

const HEART = ['.#.#.', '#####', '#####', '.###.', '..#..'];
const NOTE = ['..##', '..#.', '..#.', '###.', '##..'];

export class Particles {
  /** light: the palette's brightest highlight, used for spark cores. */
  constructor({ max = 900, light = '#fffaf0' } = {}) { this.list = []; this.max = max; this.light = light; this.wind = 0; this._spr = new Map(); }
  clear() { this.list.length = 0; }
  add(p) { p.age = 0; if (this.list.length < this.max) this.list.push(p); return p; }
  _sprite(rows, color, edge) {
    const key = rows.join() + color + edge;
    let c = this._spr.get(key);
    if (!c) { const px = new Pix(rows[0].length + 2, rows.length + 2); px.sprite(rows, { '#': color }, 1, 1); if (edge) px.outline(edge); c = px.toCanvas(); this._spr.set(key, c); }
    return c;
  }

  /** Dust, sand, spray or snow kicked up: n discs fanning upward. colors: [fresh, old]. */
  puff(x, y, n, { power = 1, dir = 0, colors } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / Math.max(1, n - 1)) * Math.PI + (Math.random() - 0.5) * 0.5, sp = (14 + Math.random() * 26) * power;
      this.add({ k: 'puff', x: x + (Math.random() - 0.5) * 4, y: y - 1, vx: Math.cos(a) * sp + dir * 14, vy: Math.sin(a) * sp * 0.55 - 6, life: 0.28 + Math.random() * 0.24, r: 1 + Math.random() * 1.6 * power, colors });
    }
  }
  /** Two grains thrown back from a footstep. */
  kick(x, y, dir, color) { for (let i = 0; i < 2; i++) this.add({ k: 'bit', x, y: y - 1, vx: -dir * (10 + Math.random() * 24), vy: -18 - Math.random() * 26, life: 0.3 + Math.random() * 0.15, color }); }
  sparkle(x, y, color, life = 0.5, vx = 0, vy = 0, g = 0) { this.add({ k: 'spark', x, y, vx, vy, life, color, g }); }
  /** One fading pixel: tails, fine dust, drips. */
  dot(x, y, color, life = 0.3, vx = 0, vy = 0, g = 0) { this.add({ k: 'dot', x, y, vx, vy, life, color, g }); }
  burst(x, y, n, colors, speed = 60) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3, sp = speed * (0.45 + Math.random() * 0.75);
      this.add({ k: 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.9 + Math.random() * 0.9, color: colors[i % colors.length], g: 26, drag: 2.2, tw: Math.random() * 6 });
    }
  }
  /** A firework: an even ring of sparks with tails. fat: 3 px crosses for the first half of life (reads on a bright sky). */
  ring(x, y, n, colors, speed = 60, fat = false) {
    const off = Math.random() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2, sp = speed * (0.93 + Math.random() * 0.14);
      this.add({ k: 'fw', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 + Math.random() * 0.5, color: colors[i % colors.length], g: 24, drag: 2.5, tw: Math.random() * 6, fat });
    }
  }
  /** Smoke or steam that rises, drifts with the wind and grows. colors: [body]; alpha ~0.36-0.5. */
  smoke(x, y, color, alpha = 0.4, rise = 1) { this.add({ k: 'smoke', x: x + (Math.random() - 0.5) * 3, y, vx: (Math.random() - 0.5) * 3, vy: (-9 - Math.random() * 6) * rise, life: 2.4 + Math.random() * 1.4, color, alpha }); }
  /** Sparks from a fire or lantern: rise, wobble, cool through colors [hot, warm, cool]. */
  ember(x, y, colors) { this.add({ k: 'ember', x: x + (Math.random() - 0.5) * 4, y, vx: (Math.random() - 0.5) * 8, vy: -16 - Math.random() * 14, life: 1.1 + Math.random() * 1.2, ph: Math.random() * 6, colors }); }
  heart(x, y, color, edge = null) { this.add({ k: 'icon', rows: HEART, x, y, vx: (Math.random() - 0.5) * 6, vy: -13 - Math.random() * 5, life: 1.5, color, edge, ph: Math.random() * 6 }); }
  note(x, y, color, edge = null) { this.add({ k: 'icon', rows: NOTE, x, y, vx: 4 + Math.random() * 4, vy: -11 - Math.random() * 4, life: 1.8, color, edge, ph: Math.random() * 6 }); }
  /** A leaf that tumbles down: 1-2 px, flutters side to side. */
  leaf(x, y, color, vx = 0) { this.add({ k: 'leaf', x, y, vx, vy: 8 + Math.random() * 8, life: 3 + Math.random() * 2, color, ph: Math.random() * 6 }); }
  /** Water drops thrown up that fall back. */
  splash(x, y, n, color, power = 1) { for (let i = 0; i < n; i++) this.add({ k: 'dot', x: x + (Math.random() - 0.5) * 3, y: y - 1, vx: (Math.random() - 0.5) * 50 * power, vy: (-40 - Math.random() * 50) * power, life: 0.45 + Math.random() * 0.2, color, g: 260 }); }
  /** An expanding flat ring on water: two pixels each side, widening. */
  ripple(x, y, color, size = 8) { this.add({ k: 'ripple', x, y, vx: 0, vy: 0, life: 0.9, color, size }); }

  update(dt, wind = 0) {
    this.wind = wind;
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.age += dt;
      if (p.age >= p.life) { L[i] = L[L.length - 1]; L.pop(); continue; }
      switch (p.k) {
        case 'puff': p.vx *= 1 - 3.5 * dt; p.vy = p.vy * (1 - 3 * dt) - 8 * dt; break;
        case 'bit': p.vy += 220 * dt; break;
        case 'fw': case 'star': p.vx *= 1 - p.drag * dt; p.vy = p.vy * (1 - p.drag * dt) + p.g * dt; break;
        case 'smoke': p.vx += (wind * 9 - p.vx) * 0.8 * dt; p.vy *= 1 - 0.25 * dt; break;
        case 'ember': p.vx += (wind * 14 - p.vx) * dt + Math.sin(p.age * 9 + p.ph) * 22 * dt; p.vy *= 1 - 0.5 * dt; break;
        case 'icon': p.vx = Math.sin(p.age * 5 + p.ph) * 7 + (p.rows === NOTE ? 5 : 0); break;
        case 'leaf': p.vx += (wind * 18 + Math.sin(p.age * 2.4 + p.ph) * 22 - p.vx) * 1.5 * dt; break;
        case 'spark': case 'dot': p.vy += (p.g || 0) * dt; break;
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }

  /** layer 'back' (smoke, embers, ripples: behind the hero) or 'front'. camX: world scroll. */
  draw(g, camX, layer, VW = g.canvas.width) {
    for (const p of this.list) {
      const back = p.k === 'smoke' || p.k === 'ember' || p.k === 'ripple';
      if ((layer === 'back') !== back) continue;
      const x = Math.round(p.x - camX), y = Math.round(p.y);
      if (x < -16 || x > VW + 16) continue;
      const t = p.age / p.life;
      switch (p.k) {
        case 'puff': {
          const r = Math.max(0.5, p.r * (1 - t * 0.7)), c = ddisc(Math.round(r * 2) / 2, t > 0.6 ? p.colors[1] : p.colors[0], t > 0.7 ? 0.5 : 1);
          g.drawImage(c, x - (c.width >> 1), y - (c.height >> 1)); break;
        }
        case 'bit': g.fillStyle = p.color; g.fillRect(x, y, 1, 1); break;
        case 'fw': {
          if (t > 0.72 && Math.sin(p.age * 44 + p.tw) < 0) break;
          if (!keep(p, t > 0.8 ? 1 - (t - 0.8) / 0.2 : 1)) break;
          const tx = Math.round(p.x - p.vx * 0.05 - camX), ty = Math.round(p.y - p.vy * 0.05);
          g.fillStyle = p.color;
          if (tx !== x || ty !== y) g.fillRect(tx, ty, 1, 1);
          if ((p.fat && t < 0.5) || t < 0.12) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
          g.fillStyle = t < 0.3 ? this.light : p.color; g.fillRect(x, y, 1, 1);
          break;
        }
        case 'dot': if (keep(p, 1 - t * 0.7)) { g.fillStyle = p.color; g.fillRect(x, y, 1, 1); } break;
        case 'smoke': {
          // solid puffs that grow, then thin out through the Bayer pattern over the last 40 % of their life
          const r = 1.2 + t * 3.2, cover = Math.min(1, p.alpha * 2.5) * (t < 0.1 ? 0.5 + t * 5 : t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1);
          if (cover < 0.13) break;
          const c = ddisc(Math.round(r * 2) / 2, p.color, cover);
          g.drawImage(c, x - (c.width >> 1), y - (c.height >> 1)); break;
        }
        case 'ember': {
          if (!keep(p, t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1)) break;
          g.fillStyle = p.colors[t < 0.3 ? 0 : t < 0.65 ? 1 : 2]; g.fillRect(x, y, 1, 1); break;
        }
        case 'icon': { if (t > 0.7 && Math.sin(p.age * 30) < (t - 0.7) / 0.3 * 2 - 1) break; const c = this._sprite(p.rows, p.color, p.edge); g.drawImage(c, x - (c.width >> 1), y - (c.height >> 1)); break; }
        case 'leaf': {
          if (!keep(p, t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1)) break;
          g.fillStyle = p.color;
          const f = Math.floor(p.age * 6 + p.ph) % 3;
          if (f === 0) g.fillRect(x, y, 2, 1); else if (f === 1) g.fillRect(x, y, 1, 2); else { g.fillRect(x, y, 1, 1); g.fillRect(x + 1, y + 1, 1, 1); }
          g.globalAlpha = 1; break;
        }
        case 'ripple': {
          const s = Math.round(2 + t * p.size);
          if (!keep(p, 1 - t)) break;
          g.fillStyle = p.color;
          g.fillRect(x - s - 1, y, 2, 1); g.fillRect(x + s, y, 2, 1);
          if (t < 0.5) { g.fillRect(x - Math.round(s * 0.5), y + 1, 1, 1); g.fillRect(x + Math.round(s * 0.5), y + 1, 1, 1); }
          break;
        }
        case 'spark': case 'star': {
          const tw = p.k === 'star' ? 0.5 + 0.5 * Math.sin(p.age * 18 + p.tw) : Math.sin(t * Math.PI);
          const s = p.k === 'star' ? (t > 0.75 ? 0 : tw > 0.6 ? 2 : 1) : tw > 0.8 ? 2 : tw > 0.35 ? 1 : 0;
          if (keep(p, t > 0.8 ? 1 - (t - 0.8) / 0.2 : 1)) drawSparkle(g, x, y, s, p.color, 1, this.light);
          break;
        }
      }
    }
  }
}

/**
 * Weather in three depths (behind the near band, in front of the play layer, in front of
 * everything), each with its own size, speed and parallax, wrapping round the screen.
 * kind: 'rain' | 'snow' | 'leaves' | 'dust' | 'petals' | 'fireflies'
 * layers: [{ n, f (parallax), v (fall px/s), size, colors: [..] }] x3, far to near.
 */
export class Weather {
  constructor(kind, { VW = 320, VH = 180, layers, seed = 1225, slant = 0.25 }) {
    this.kind = kind; this.VW = VW; this.VH = VH; this.t = 0; this.slant = slant;
    this.on = 1; // 0..1: the share of drops drawn (easing rain thins out, it does not fade)
    const r = rng(seed);
    this.rand = r;
    this.layers = layers.map((L) => ({ ...L, fl: Array.from({ length: L.n }, () => ({ x: r() * (VW + 40), y: r() * (VH + 20), v: L.v * (0.7 + r() * 0.6), ph: r() * 6.28, sw: (L.sway ?? 6) * (0.5 + r()), tw: r(), c: L.colors[Math.floor(r() * L.colors.length)] })) }));
    this.splashes = [];
  }
  update(dt, wind = 0) {
    this.t += dt;
    for (const L of this.layers)
      for (const f of L.fl) {
        if (this.kind === 'fireflies') {
          f.x += Math.sin(this.t * 0.7 + f.ph) * 9 * dt + wind * 4 * dt;
          f.y += Math.cos(this.t * 0.9 + f.ph * 1.7) * 6 * dt;
          if (L.y0 !== undefined && f.y < L.y0) f.y += 12 * dt;
          if (L.y1 !== undefined && f.y > L.y1) f.y -= 12 * dt;
          continue;
        }
        f.y += f.v * dt;
        const sway = this.kind === 'rain' ? 0 : Math.sin(this.t * 1.3 + f.ph) * f.sw;
        f.x += (wind * 16 * (0.4 + L.f) + sway + (this.kind === 'rain' ? f.v * this.slant : 0)) * dt;
        if (f.y > this.VH + 6) { f.y = -6 - this.rand() * 10; f.x = this.rand() * (this.VW + 40); }
      }
    for (let i = this.splashes.length - 1; i >= 0; i--) { const s = this.splashes[i]; s.t += dt; if (s.t > 0.16) this.splashes.splice(i, 1); }
  }
  /** i: depth 0..2. ground(sx) -> screen y of the surface at screen x (rain splashes there), optional. */
  draw(g, i, camX, { ground = null, alpha = 1 } = {}) {
    const L = this.layers[i], span = this.VW + 40;
    if (!L || this.on <= 0) return;
    g.globalAlpha = alpha;
    const shown = Math.ceil(L.fl.length * Math.min(1, this.on));
    for (let fi = 0; fi < shown; fi++) {
      const f = L.fl[fi];
      let x = (f.x - camX * L.f) % span;
      if (x < 0) x += span;
      x = Math.round(x - 20);
      const y = Math.round(f.y);
      switch (this.kind) {
        case 'rain': {
          const len = L.size;
          g.fillStyle = f.c;
          for (let k = 0; k < len; k++) g.fillRect(Math.round(x - k * this.slant), y - k, 1, 1);
          if (ground && i > 0) { const gy = ground(x); if (gy !== null && y >= gy && y < gy + f.v / 60 + 2 && this.splashes.length < 160) this.splashes.push({ x, y: gy, t: 0, c: f.c }); }
          break;
        }
        case 'snow': g.fillStyle = f.c; if (L.size === 2) { g.fillRect(x, y, 2, 2); } else g.fillRect(x, y, 1, 1); break;
        case 'leaves': { g.fillStyle = f.c; const fr = Math.floor(this.t * 5 + f.ph) % 3; if (fr === 0) g.fillRect(x, y, L.size, 1); else if (fr === 1) g.fillRect(x, y, 1, L.size); else { g.fillRect(x, y, 1, 1); g.fillRect(x + 1, y + 1, 1, 1); } break; }
        case 'petals': g.fillStyle = f.c; g.fillRect(x, y, L.size, 1); if (Math.sin(this.t * 3 + f.ph) > 0.3) g.fillRect(x + 1, y - 1, 1, 1); break;
        case 'dust': { const a = 0.5 + 0.5 * Math.sin(this.t * 1.7 + f.ph * 3); if (a > f.tw * 0.7) { g.fillStyle = f.c; g.fillRect(x, y, 1, 1); } break; } // twinkles on and off, never translucent
        case 'fireflies': {
          const b = Math.sin(this.t * (1.4 + f.tw) + f.ph * 4);
          if (b < -0.2) break;
          g.fillStyle = f.c; g.fillRect(x, y, 1, 1);
          if (b > 0.75 && L.size > 1) { g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1); g.fillRect(x, y - 1, 1, 1); g.fillRect(x, y + 1, 1, 1); } // a plus at the peak
          break;
        }
      }
    }
    if (this.kind === 'rain' && i > 0) for (const s of this.splashes) { g.fillStyle = s.c; const w = s.t < 0.08 ? 1 : 2; g.fillRect(s.x - w, s.y - 1, 1, 1); g.fillRect(s.x + w, s.y - 1, 1, 1); }
    g.globalAlpha = 1;
  }
}
