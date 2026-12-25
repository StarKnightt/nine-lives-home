// Life in the world: small things that move on their own so the scene is never a still
// painting. Rules (tested): something moves somewhere on screen at all times; creatures react to
// the hero (flee, wave, follow) inside 24-40 px; ambient events come every 4-9 s, never in sync.
import { Pix, rng } from './pix.js';

/** Bake ASCII frames once. frames: { name: rows[] }, map: { ch: '#hex' }; edge: optional outline. */
export function bakeFrames(frames, map, edge = null) {
  const out = {};
  for (const [k, rows] of Object.entries(frames)) {
    const pad = edge ? 1 : 0, px = new Pix(rows[0].length + pad * 2, rows.length + pad * 2);
    px.sprite(rows, map, pad, pad);
    if (edge) px.outline(edge);
    const f = px.clone(), r = new Pix(px.w, px.h);
    r.blit(f, 0, 0, true);
    out[k] = { r: px.toCanvas(), l: r.toCanvas(), w: px.w, h: px.h };
  }
  return out;
}

/** Whole-pixel bob for things that float or breathe. Returns an integer offset. */
export const bob = (t, amp = 1, rate = 1, ph = 0) => Math.round(Math.sin(t * rate * Math.PI * 2 + ph) * amp);

/**
 * A perching creature (bird, pigeon, gull, crow, moth on a lamp): sits, pecks, looks round; flies
 * off when the hero comes within `fear` px, arcs away and comes back to the same perch after
 * `away` s. Frames needed: sit, peck, up, down (wings), facing right.
 */
export class Perch {
  constructor(x, y, art, { fear = 28, away = 6, seed = 1, face = 1 } = {}) {
    Object.assign(this, { hx: x, hy: y, x, y, art, fear, away, face });
    this.r = rng(seed); this.st = 'sit'; this.t = this.r() * 3; this.vx = 0; this.vy = 0;
  }
  update(dt, heroX, heroY, onFlee) {
    this.t += dt;
    if (this.st === 'sit') {
      if (Math.abs(heroX - this.x) < this.fear && Math.abs(heroY - this.y) < 50) {
        this.st = 'fly'; this.t = 0; this.face = heroX < this.x ? 1 : -1;
        this.vx = this.face * (50 + this.r() * 30); this.vy = -60 - this.r() * 30;
        if (onFlee) onFlee(this);
      } else if (this.t > 2 + this.r() * 3) { this.t = 0; if (this.r() < 0.3) this.face = -this.face; }
    } else if (this.st === 'fly') {
      this.vy += (this.t < 0.6 ? -40 : 10) * dt; this.x += this.vx * dt; this.y += this.vy * dt;
      if (this.t > this.away) { this.st = 'back'; this.t = 0; }
    } else if (this.st === 'back') {
      const dx = this.hx - this.x, dy = this.hy - this.y, d = Math.hypot(dx, dy);
      if (d < 2 || (Math.abs(heroX - this.hx) < this.fear * 1.6 && d < 30)) {
        if (Math.abs(heroX - this.hx) < this.fear * 1.6) { this.vx = -dx * 0.2; this.vy = -20; this.st = 'fly'; this.t = this.away * 0.5; return; }
        this.x = this.hx; this.y = this.hy; this.st = 'sit'; this.t = 0; return;
      }
      const sp = Math.min(70, d * 2.2);
      this.x += (dx / d) * sp * dt; this.y += (dy / d) * sp * dt; this.face = dx > 0 ? 1 : -1;
    }
  }
  frame() {
    if (this.st === 'sit') return Math.sin(this.t * 3.1) > 0.92 ? 'peck' : 'sit';
    return Math.floor(this.t * 12) % 2 ? 'up' : 'down';
  }
  draw(g, camX) {
    const f = this.art[this.frame()], s = this.face > 0 ? f.r : f.l;
    g.drawImage(s, Math.round(this.x - camX - f.w / 2), Math.round(this.y - f.h));
  }
}

/** Something crossing the sky or the water now and then: a bird, a bat, a far boat, a train. */
export class Flyby {
  constructor({ art, frames = ['a', 'b'], y = 30, speed = 30, every = [8, 16], f = 0.3, VW = 320, fps = 6, seed = 3, bobAmp = 2 }) {
    Object.assign(this, { art, frames, y0: y, speed, every, f, VW, fps, bobAmp });
    this.r = rng(seed); this.next = every[0] * this.r(); this.on = false; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    if (!this.on) { this.next -= dt; if (this.next <= 0) { this.on = true; this.dir = this.r() < 0.5 ? 1 : -1; this.sx = this.dir > 0 ? -20 : this.VW + 20; this.y = this.y0 + (this.r() - 0.5) * 16; } return; }
    this.sx += this.dir * this.speed * dt;
    if (this.sx < -30 || this.sx > this.VW + 30) { this.on = false; this.next = this.every[0] + this.r() * (this.every[1] - this.every[0]); }
  }
  draw(g) {
    if (!this.on) return;
    const fr = this.art[this.frames[Math.floor(this.t * this.fps) % this.frames.length]];
    g.drawImage(this.dir > 0 ? fr.r : fr.l, Math.round(this.sx), Math.round(this.y + Math.sin(this.t * 2) * this.bobAmp));
  }
}

/**
 * An ambient scheduler: runs one of `events` every [min, max] s, never the same one twice in a
 * row. events: [fn(t)]. Use it for a far dog bark, a window lighting, a fish jumping, a shooting star.
 */
export class Ambient {
  constructor(events, min = 4, max = 9, seed = 7) { this.events = events; this.min = min; this.max = max; this.r = rng(seed); this.next = min * 0.5; this.last = -1; this.t = 0; }
  update(dt) {
    this.t += dt; this.next -= dt;
    if (this.next > 0 || !this.events.length) return;
    let i = Math.floor(this.r() * this.events.length);
    if (i === this.last && this.events.length > 1) i = (i + 1) % this.events.length;
    this.last = i; this.events[i](this.t);
    this.next = this.min + this.r() * (this.max - this.min);
  }
}

/**
 * Lights that come and go (windows in a far city, lanterns on a hill): each one flips state at
 * its own random interval. Draw with on(i).
 */
export class Blinkers {
  constructor(n, { onShare = 0.6, hold = [3, 14], seed = 5 } = {}) {
    this.r = rng(seed); this.hold = hold;
    this.s = Array.from({ length: n }, () => ({ on: this.r() < onShare, t: hold[0] + this.r() * (hold[1] - hold[0]) }));
    this.share = onShare;
  }
  update(dt) {
    for (const s of this.s) { s.t -= dt; if (s.t <= 0) { s.on = this.r() < this.share; s.t = this.hold[0] + this.r() * (this.hold[1] - this.hold[0]); } }
  }
  on(i) { return this.s[i % this.s.length].on; }
}

/**
 * A character who lives here: idles through frames with random holds, turns to face the hero,
 * and waves (frame 'wave') when the hero is within `near` px. Frames: idle, blink, wave (+ any).
 */
export class Npc {
  constructor(x, y, art, { near = 36, seed = 9, face = 1 } = {}) { Object.assign(this, { x, y, art, near, face }); this.r = rng(seed); this.t = 0; this.blink = 2; this.greeted = false; }
  update(dt, heroX, onGreet) {
    this.t += dt; this.blink -= dt;
    if (this.blink < -0.12) this.blink = 2 + this.r() * 3;
    const close = Math.abs(heroX - this.x) < this.near;
    if (close) { this.face = heroX < this.x ? -1 : 1; if (!this.greeted) { this.greeted = true; this.waveT = 1.4; if (onGreet) onGreet(this); } }
    if (!close && Math.abs(heroX - this.x) > this.near * 2.5) this.greeted = false;
    this.waveT = Math.max(0, (this.waveT || 0) - dt);
  }
  frame() { return this.waveT > 0 ? (Math.floor(this.t * 6) % 2 ? 'wave' : 'idle') : this.blink < 0 ? 'blink' : 'idle'; }
  draw(g, camX) {
    const f = this.art[this.frame()] || this.art.idle, s = this.face > 0 ? f.r : f.l;
    g.drawImage(s, Math.round(this.x - camX - f.w / 2), Math.round(this.y - f.h));
  }
}
