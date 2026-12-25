// The hero's body: a side-view platform controller with the tested feel numbers, squash and
// stretch, and spring chains for the soft parts (tail, scarf, ears, cape, a carried thing).
// Units are internal pixels and seconds; the hero is about 12 px wide and under 20 px tall on a
// 180 px screen.
import { clamp, lerp } from './pix.js';

/** Tested numbers. Measure your own with scripts/feel.mjs before changing them. */
export const TUNE = {
  maxRun: 96,      // px/s: crosses a 320 px screen in 3.3 s
  accel: 1050,     // px/s2: 0 -> top in 6 frames (100 ms)
  friction: 1300,  // px/s2: top -> 0 in 5 frames, 3 px of slide
  turn: 2000,      // px/s2 when pushing against the motion: full reverse in 8 frames
  airAccel: 820, airDrag: 420,
  jumpV: 252,      // px/s
  gUp: 760, gDown: 1180,
  gCut: 2100,      // gravity once jump is released while rising: variable height without a velocity snap
  apexHang: 0.55,  // gravity x this while |vy| < apexBand: a short float at the top
  apexBand: 30,
  maxFall: 300,
  coyote: 0.10,    // s after leaving a ledge that a jump still works (6 frames)
  buffer: 0.13,    // s before landing that a jump press is remembered (7 frames)
  step: 4,         // px: a rise taller than this under the feet is a wall
};
// Measured with scripts/feel.mjs: full jump 41 px high, 39 frames in the air, 62 px of travel at a
// run; tap jump 17 px, 20 frames; 6 frames to top speed, 5 to stop, 8 to reverse.

/**
 * world: { groundAt(x) -> y of the surface (y grows down), minX, maxX, plats: [{ x, y, w, kind }] }
 * Platforms are one-way tops: the body lands on one only while falling and only if its feet were
 * at or above the top on the previous step, so nothing can trap it from below.
 */
export class Body {
  constructor(world, tune = TUNE) {
    this.world = world; this.T = tune;
    this.reset(world.startX ?? 40);
  }
  reset(x) {
    this.x = x; this.y = this.world.groundAt(x); this.vx = 0; this.vy = 0;
    this.onGround = true; this.plat = null; this.face = 1;
    this.coyote = 0; this.buffer = 0; this.held = false; this.control = true;
    this.anim = 'idle'; this.animT = 0; this.airT = 0; this.fallV = 0;
    this.events = [];
  }
  /** input: { left, right, jump (held), jumpPressed (edge) } */
  update(dt, input) {
    const T = this.T, ev = this.events;
    const L = this.control && input.left, R = this.control && input.right;
    const want = (R ? 1 : 0) - (L ? 1 : 0);
    if (want) this.face = want;
    // horizontal
    if (this.onGround) {
      if (want) {
        const against = Math.sign(this.vx) && Math.sign(this.vx) !== want;
        this.vx += want * (against ? T.turn : T.accel) * dt;
        if (against && Math.abs(this.vx) > 40 && Math.random() < 0.3) ev.push({ k: 'skid' });
      } else {
        const s = Math.sign(this.vx), dv = T.friction * dt;
        this.vx = Math.abs(this.vx) <= dv ? 0 : this.vx - s * dv;
      }
    } else {
      if (want) this.vx += want * T.airAccel * dt;
      else { const s = Math.sign(this.vx), dv = T.airDrag * dt; this.vx = Math.abs(this.vx) <= dv ? 0 : this.vx - s * dv; }
    }
    this.vx = clamp(this.vx, -T.maxRun, T.maxRun);
    // jump: coyote time and buffering
    this.coyote = this.onGround ? T.coyote : Math.max(0, this.coyote - dt);
    this.buffer = this.control && input.jumpPressed ? T.buffer : Math.max(0, this.buffer - dt);
    if (this.buffer > 0 && this.coyote > 0) {
      this.vy = -T.jumpV; this.onGround = false; this.plat = null; this.coyote = 0; this.buffer = 0; this.held = true;
      ev.push({ k: 'jump' });
    }
    if (!input.jump || !this.control) this.held = false;
    // gravity
    if (!this.onGround) {
      let gr = this.vy < 0 ? (this.held ? T.gUp : T.gCut) : T.gDown;
      if (Math.abs(this.vy) < T.apexBand) gr *= T.apexHang;
      this.vy = Math.min(T.maxFall, this.vy + gr * dt);
      this.airT += dt;
    }
    // move
    const prevY = this.y, prevX = this.x;
    this.x = clamp(this.x + this.vx * dt, this.world.minX, this.world.maxX);
    if (this.x <= this.world.minX || this.x >= this.world.maxX) this.vx = 0;
    // a rise of more than `step` px (4) under the feet is a wall, on the ground and in the air
    const rise = this.world.groundAt(this.x);
    if (rise < Math.min(this.y, this.world.groundAt(prevX)) - (this.T.step ?? 4) && !(this.onGround && this.plat)) { this.x = prevX; this.vx = 0; }
    if (!this.onGround) this.y += this.vy * dt;
    // collide
    const gy = this.world.groundAt(this.x);
    let landed = null;
    if (this.vy >= 0) {
      for (const p of this.world.plats || []) {
        if (this.x < p.x || this.x > p.x + p.w) continue;
        if (prevY <= p.y + 0.01 && this.y >= p.y) { if (!landed || p.y < landed.y) landed = p; }
      }
    }
    if (this.onGround) {
      if (this.plat) {
        const p = this.plat;
        if (this.x < p.x || this.x > p.x + p.w) { this.onGround = false; this.plat = null; this.vy = 0; this.airT = 0; ev.push({ k: 'leave' }); }
        else this.y = p.y;
      } else {
        // follow the ground; a step down of more than 3 px is a fall
        if (gy > this.y + 3) { this.onGround = false; this.vy = 0; this.airT = 0; ev.push({ k: 'leave' }); }
        else this.y = gy;
      }
    } else if (landed) {
      this._land(landed.y, landed);
    } else if (this.y >= gy) {
      this._land(gy, null);
    }
    // animation state (the scene maps these to poses)
    const prev = this.anim;
    if (!this.onGround) this.anim = this.vy < -40 ? 'jump' : this.vy > 40 ? 'fall' : 'apex';
    else if (Math.abs(this.vx) > 8) this.anim = 'run';
    else this.anim = 'idle';
    this.animT = prev === this.anim ? this.animT + dt : 0;
  }
  _land(y, plat) {
    this.fallV = this.vy;
    this.y = y; this.vy = 0; this.onGround = true; this.plat = plat; this.airT = 0;
    this.events.push({ k: 'land', power: clamp(this.fallV / this.T.maxFall, 0, 1) });
  }
  /** Take the events since the last call: jump, land {power}, leave, skid. */
  drain() { const e = this.events; this.events = []; return e; }
}

/**
 * Squash and stretch: a scale about the feet, eased back to 1 with a spring.
 * Tested: jump 0.78 x 1.26, land up to 1.3 x 0.7 scaled by fall speed. Only these short moments; a
 * held pose (sitting) is drawn as its own frame.
 */
export class Squash {
  constructor() { this.sx = 1; this.sy = 1; this.vx = 0; this.vy = 0; }
  hit(sx, sy) { this.sx = sx; this.sy = sy; }
  jump() { this.hit(0.78, 1.26); }
  land(power) { const p = 0.35 + 0.65 * power; this.hit(1 + 0.3 * p, 1 - 0.3 * p); }
  update(dt, k = 420, d = 22) {
    this.vx += ((1 - this.sx) * k - this.vx * d) * dt; this.sx += this.vx * dt;
    this.vy += ((1 - this.sy) * k - this.vy * d) * dt; this.sy += this.vy * dt;
  }
}

/**
 * A soft part as a short chain of points on springs that chase rest offsets (local, facing right).
 * Stiff at the root, loose at the tip, so it lags on a turn, lifts on a fall, settles after a landing.
 * rest: [[x, y], ...]; drag: how much velocity bends it (tail ~0.022, scarf ~0.03).
 */
export class Chain {
  constructor(rest, { kRoot = 520, kTip = 150, dRoot = 26, dTip = 13, drag = 0.022 } = {}) {
    this.pts = rest.map(([x, y]) => ({ x, y, vx: 0, vy: 0 }));
    Object.assign(this, { kRoot, kTip, dRoot, dTip, drag });
  }
  /** Mirror on a turn so it whips round instead of teleporting. */
  flip() { for (const p of this.pts) { p.x = -p.x * 0.6; p.vx = -p.vx; } }
  /** rest: target shape now; lvx/lvy: body velocity in facing space; wob(i, f) -> [dx, dy] extra motion. */
  update(dt, rest, lvx, lvy, wob = null) {
    const n = this.pts.length;
    for (let i = 0; i < n; i++) {
      const p = this.pts[i], f = (i + 1) / n;
      let tx = rest[i][0] - lvx * this.drag * f, ty = rest[i][1] - clamp(lvy, -220, 110) * this.drag * f;
      if (wob) { const [a, b] = wob(i, f); tx += a; ty += b; }
      const k = lerp(this.kRoot, this.kTip, f), d = lerp(this.dRoot, this.dTip, f);
      p.vx += ((tx - p.x) * k - p.vx * d) * dt; p.vy += ((ty - p.y) * k - p.vy * d) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }
}

/**
 * Draw a posed sprite (facing right, feet at ax, ay) at world (x, y), squashed about the feet,
 * mirrored for face < 0 so the anchor column stays on the same screen column (no 1 px pop on a turn).
 * Squash draws the source scaled with smoothing off at an integer size: it lasts a few frames,
 * and nobody sees the uneven rows.
 */
export function drawPosed(g, src, x, y, ax, ay, face, sq = null) {
  const sx = sq ? sq.sx : 1, sy = sq ? sq.sy : 1;
  const w = Math.max(1, Math.round(src.width * sx)), h = Math.max(1, Math.round(src.height * sy));
  const axs = Math.round((ax * w) / src.width), ays = Math.round((ay * h) / src.height);
  const X = Math.round(x), Y = Math.round(y);
  if (face >= 0) g.drawImage(src, X - axs, Y - ays, w, h);
  else { g.save(); g.scale(-1, 1); g.drawImage(src, -(X + 1 + axs), Y - ays, w, h); g.restore(); }
}
