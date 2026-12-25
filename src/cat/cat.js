// How the cat moves. One body, one fixed step, and a small set of ways of being a cat: on its feet, in
// the air, on a wall by its claws, bouncing on a washing line, hanging from a sheet, scrambling over an
// edge it nearly missed. The level hands in a world; the game reads the events and answers them.
import { clamp } from 'kit/pix.js';

export const TUNE = {
  maxRun: 108, accel: 1200, friction: 1300, turn: 2200, airAccel: 860, airDrag: 420, stalk: 42,
  jumpV: 254, bigV: 326, gUp: 760, gDown: 1180, gCut: 1500, minHold: 0.11 /* however short the press, the jump is worth making */, apexHang: 0.55, apexBand: 30, maxFall: 300,
  coyote: 0.14, buffer: 0.18, step: 5, climb: 66, lineV: 336,
  charge: 0.3,          // s of crouching before the bum has finished wiggling
  pounceV: 214, pounceUp: 74, swat: 0.3, swatHit: [0.04, 0.13],
  slipAccel: 420, slipFriction: 150, // smooth floors
};
const HW = 5, TALL = 13, LOW = 7;

export class Cat {
  constructor(world) { this.T = TUNE; this.setWorld(world); }
  setWorld(w) { this.world = w; this.spawn(w.start.x, w.start.y); }
  spawn(x, y) {
    Object.assign(this, { x, y, vx: 0, vy: 0, face: 1, onGround: false, plat: null, state: 'free', stateT: 0, h: TALL, control: true, coyote: 0, buf: 0, held: false,
      chargeT: 0, swatT: -1, swatDone: false, pounce: 0, pounced: false, airT: 0, landT: 0, landHard: 0, idleT: 0, grabCd: 0, meowT: 0, eager: false, lookT: 0, bonkT: 0, invul: 0, runD: 0, climbD: 0,
      wall: null, line: null, sheet: null, low: false, big: false, skidT: 0, sliding: false, safe: { x, y }, safeT: 0, anim: 'idle', animT: 0, events: [], tight: false, gx: 0, push: 0, eagerT: 0 });
  }
  ev(k, o = {}) { this.events.push({ k, ...o }); }
  drain() { const e = this.events; this.events = []; return e; }
  get box() { return { x: this.x - HW, y: this.y - this.h, w: HW * 2, h: this.h }; }

  hitSolid(x, y, h, foot = 0.01) {
    for (const s of this.world.solids) if (!s.off && x + HW > s.x && x - HW < s.x + s.w && y - foot > s.y && y - h < s.y + s.h) return s;
    return null;
  }
  /** Walking surfaces: solid tops, one-way tops (flat, sloped or moving), washing lines at rest. */
  surfaceAt(x, lo, hi) {
    let best = null, by = 1e9;
    const test = (p, y) => { if (y >= lo && y <= hi && y < by) { by = y; best = p; } };
    for (const s of this.world.solids) if (!s.off && x + 3 > s.x && x - 3 < s.x + s.w) test(s, s.y);
    for (const p of this.world.plats) if (!p.off && x + 3 > p.x && x - 3 < p.x + p.w) test(p, p.f ? p.f(clamp(x, p.x, p.x + p.w)) : p.y);
    for (const l of this.world.lines) if (x > l.x0 + 2 && x < l.x1 - 2) test(l, l.surf(x));
    return best ? { p: best, y: by } : null;
  }
  touching(list, pad = 0) { const b = this.box; return list.find((c) => !c.off && b.x + b.w + pad > c.x && b.x - pad < c.x + c.w && b.y + b.h > c.y && b.y < c.y + c.h) || null; }
  set(state) { this.state = state; this.stateT = 0; }

  update(dt, inp) {
    const T = this.T, c = this.control && this.bonkT <= 0, no = {};
    const I = c ? inp : no;
    this.stateT += dt; this.grabCd = Math.max(0, this.grabCd - dt); this.landT = Math.max(0, this.landT - dt); this.invul = Math.max(0, this.invul - dt);
    this.meowT = Math.max(0, this.meowT - dt); this.lookT = Math.max(0, this.lookT - dt); this.skidT = Math.max(0, this.skidT - dt);
    if (this.bonkT > 0) { this.bonkT -= dt; if (this.bonkT <= 0) this.ev('recovered'); }
    // up jumps too, unless there is something to climb
    const climb = this.touching(this.world.climbs), jumpP = I.jumpPressed || (I.upPressed && !climb && this.state === 'free'), jumpH = I.jump || (I.up && !climb);
    this.buf = jumpP ? T.buffer : Math.max(0, this.buf - dt);
    if (I.meowPressed && this.meowT <= 0) { this.meowT = 0.55; this.idleT = 0; this.ev('meow'); }
    if (I.left || I.right || I.up || I.down || I.jumpPressed || I.actPressed) this.idleT = 0; else this.idleT += dt;
    if (this.state === 'free') this.free(dt, I, jumpH, climb);
    else if (this.state === 'climb') this.climbing(dt, I);
    else if (this.state === 'line') this.bouncing(dt, I, jumpH);
    else if (this.state === 'ride') this.riding(dt, I);
    else if (this.state === 'mantle') this.mantling(dt);
    // 'script': the game moves the cat (carried home, sitting in a box)
    if (this.swatT >= 0) { this.swatT += dt; if (!this.swatDone && this.swatT > T.swatHit[0]) { this.swatDone = true; this.ev('swat', { x: this.x + this.face * 11, y: this.y - 8 }); } if (this.swatT > T.swat) this.swatT = -1; }
    this.pose(dt, I);
  }

  free(dt, I, jumpH, climb) {
    const T = this.T, W = this.world;
    let want = (I.right ? 1 : 0) - (I.left ? 1 : 0); if ((this.shoveT = Math.max(0, (this.shoveT || 0) - dt)) > 0) want = 0;
    const slip = this.onGround && this.plat && this.plat.slip;
    // low: by choice, or because the ceiling says so
    const roof = this.h < TALL && !!this.hitSolid(this.x, this.y, TALL);
    this.tight = roof;
    // looking up at something just too high, a cat sits back on its heels all by itself; jump now and it is the big one
    if (this.onGround && !want && !I.down && this.idleT > 0.55 && W.eager && W.eager(this)) this.eager = true; else if (want || !this.onGround || I.down) this.eager = false;
    const down = (!!I.down || this.eager) && this.onGround;
    this.low = down || (roof && this.onGround);
    this.h = this.low || roof ? LOW : TALL;
    if (this.pounce > 0) { if (this.prey && this.prey.live && !this.onGround) { const d = this.prey.x - this.x; if (Math.abs(d) < 80) this.vx += (clamp(d * 7, -240, 240) - this.vx) * 9 * dt; } // eyes on it all the way down
      this.pounce -= dt; want = this.pounce > 0.12 ? 0 : want; }
    if (want && this.swatT < 0) this.face = want;
    const top = (this.low ? T.stalk : T.maxRun * (want ? I.ax || 1 : 1)) * (this.swatT >= 0 && this.onGround ? 0.45 : 1);
    if (this.onGround) {
      const ac = slip ? T.slipAccel : T.accel, fr = slip ? T.slipFriction : T.friction;
      if (slip && this.plat.slope) this.vx += this.plat.slope * 420 * dt;
      if (want) {
        const against = this.vx * want < -1;
        if (Math.abs(this.vx) > top && !against && !slip) this.vx -= Math.sign(this.vx) * fr * dt;
        else this.vx += want * (against ? (slip ? ac * 1.3 : T.turn) : ac) * dt;
        if (against && Math.abs(this.vx) > 60 && this.skidT <= 0) { this.skidT = 0.12; this.ev('skid'); }
        if (Math.abs(this.vx) > top && Math.sign(this.vx) === want && !slip && Math.abs(this.vx) < top + 14) this.vx = want * top;
      } else { const dv = fr * dt; this.vx = Math.abs(this.vx) <= dv ? 0 : this.vx - Math.sign(this.vx) * dv; }
      this.vx = clamp(this.vx, -(slip ? 190 : 230), slip ? 190 : 230);
      this.sliding = !!slip && Math.abs(this.vx) > 40 && (!want || this.vx * want < 0 || Math.abs(this.vx) > T.maxRun + 8);
    } else {
      this.sliding = false;
      const cap = Math.max(T.maxRun, Math.abs(this.vx) - 160 * dt);
      if (want) this.vx = clamp(this.vx + want * T.airAccel * dt, -cap, cap);
      else if (this.pounce <= 0) { const dv = T.airDrag * dt; this.vx = Math.abs(this.vx) <= dv ? 0 : this.vx - Math.sign(this.vx) * dv; }
    }
    // the wiggle: crouch and stay, and the big jump loads
    if (down && !want && Math.abs(this.vx) < 14 && !roof) { const was = this.chargeT; this.chargeT += dt; if (was < T.charge && this.chargeT >= T.charge) this.ev('ready'); }
    else if (!down) this.chargeT = 0; else if (want) this.chargeT = 0;
    // jump
    this.coyote = this.onGround ? T.coyote : Math.max(0, this.coyote - dt);
    if (this.buf > 0 && this.coyote > 0 && !roof) {
      this.big = this.chargeT >= T.charge;
      const onLine = this.plat && this.plat.kind === 'line';
      this.vy = -(this.big ? T.bigV : onLine ? T.jumpV + 34 : T.jumpV);
      if (this.plat && this.plat.vx) this.vx += this.plat.vx;
      if (onLine) this.plat.pluck(this.x, 90);
      this.onGround = false; this.plat = null; this.coyote = 0; this.buf = 0; this.held = true; this.chargeT = 0; this.airT = 0; this.h = TALL; this.pounced = false; this.tap = true;
      this.ev('jump', { big: this.big });
    }
    if (!jumpH && !(this.tap && !this.onGround && this.airT < T.minHold)) this.held = false;
    // the paw, or in the air the dive
    if (I.actPressed) {
      if (this.onGround) { if (this.swatT < 0 || this.swatT > 0.16) { this.swatT = 0; this.swatDone = false; this.ev('swing'); } }
      else if (!this.pounced) this.dive();
    }
    if (!this.onGround) {
      if (this.vy >= 0) this.thrown = false; let g = this.vy < 0 ? (this.held || this.thrown ? T.gUp : T.gCut) : T.gDown;
      if (this.big && this.vy < 0) g = this.held ? T.gUp : T.gUp * 1.6;
      if (Math.abs(this.vy) < T.apexBand) g *= T.apexHang;
      if (this.pounce > 0) g *= 0.6;
      this.vy = Math.min(T.maxFall, this.vy + g * dt); this.airT += dt;
    }
    this.move(dt, want);
    // a paw short of the shelf above: the claws do the rest
    if (this.tap && !this.onGround && this.state === 'free' && this.pounce <= 0 && Math.abs(this.vy) < 40) for (const q of W.plats) {
      const up = this.y - q.y; if (q.off || q.f || q.vx || q.nograb || up <= 0 || up > 8 || this.x < q.x || this.x > q.x + q.w || this.hitSolid(this.x, q.y, TALL)) continue;
      this.mantle(q, this.face, q.y); this.mx = this.x; break;
    }
    // claws: up on something climbable, or just jump at it
    if (climb && this.grabCd <= 0 && this.pounce <= 0 && (I.up || (!this.onGround && want && this.vy > -120 && climb.grabby !== false))) { if (!(this.onGround && !I.up)) this.grab(climb); }
    if (!this.onGround && this.state === 'free' && this.grabCd <= 0 && this.vy > -190) {
      const s = this.touching(W.sheets || []);
      if (s) { this.set('ride'); this.sheet = s; this.gx = clamp(this.x - s.x, 6, s.w - 6); this.gy = clamp(this.y - 14 - s.y, 6, s.h - 6); s.take(this); this.pounce = 0; this.pounced = false; this.ev('grab', { what: 'cloth' }); }
    }
    if (this.onGround && this.plat && !this.plat.vx && !this.plat.kindUnsafe && this.plat.kind !== 'line' && this.state === 'free') { this.safeT += dt; if (this.safeT > 0.25 && this.bonkT <= 0) this.safe = { x: this.x, y: this.y, p: this.plat }; } else this.safeT = 0;
  }
  dive() {
    const T = this.T; this.pounced = true; this.pounce = 0.34; this.held = false; this.thrown = false;
    this.vx = this.face * T.pounceV; this.vy = Math.min(this.vy, 0) * 0.2 - T.pounceUp;
    const t = this.world.targets ? this.world.targets(this) : null; // something worth diving on: aim a little
    this.prey = t && t.o; if (t) { const dx = t.x - this.x, dy = t.y - this.y, d = Math.max(0.12, Math.min(0.42, Math.abs(dx) / T.pounceV)); this.vy = clamp((dy - 0.5 * T.gDown * 0.6 * d * d) / d, -170, 220); this.vx = clamp(dx / d, -240, 240); if (dx) this.face = Math.sign(dx); }
    this.ev('pounce');
  }
  /** The dive landed on something: bounce off it, pleased. */
  bounceOff(v = 212) { this.vy = -v; this.tap = false; this.thrown = v > 250; this.big = false; this.vx *= 0.45; this.onGround = false; this.plat = null; this.pounce = 0; this.pounced = false; this.held = true; this.airT = 0; if (this.state !== 'free') this.set('free'); }
  /** Pushed aside by something round. No bell lost, some dignity. */
  shove(dir) { this.vx = dir * 165; this.vy = -105; this.onGround = false; this.plat = null; this.pounce = 0; this.swatT = -1; this.held = false; this.shoveT = 0.22; this.ev('bump'); }
  bonk(dir) { // shoved: the cat is never hurt, only offended
    if (this.invul > 0) return false;
    this.vx = dir * 120; this.vy = -150; this.onGround = false; this.plat = null; this.bonkT = 0.75; this.invul = 2.8; this.pounce = 0; this.swatT = -1; this.held = false; this.h = TALL;
    if (this.state === 'ride' && this.sheet) this.sheet.cat = null;
    if (this.state === 'line') this.line = null;
    this.set('free'); this.ev('bonk'); return true;
  }

  move(dt, want) {
    const T = this.T, W = this.world, px = this.x, py = this.y;
    if (this.onGround && this.plat && this.plat.dx) { const nx = this.x + this.plat.dx; if (!this.hitSolid(nx, this.y, this.h)) this.x = nx; }
    const go = (this.vx + (this.push || 0)) * dt; let nx = clamp(this.x + go, W.minX, W.maxX);
    if (nx !== this.x + go) this.vx = 0;
    let s = this.hitSolid(nx, this.y, this.h);
    if (s) {
      if (this.onGround && s.y >= this.y - T.step && !this.hitSolid(nx, s.y, this.h)) { this.y = s.y; this.plat = s; }
      else {
        // nearly made it: catch the edge and scramble
        const rise = this.y - s.y;
        if (!this.onGround && want && this.vy > -130 && rise > 1 && rise < 24 && !this.hitSolid(s.x + (want > 0 ? 5 : s.w - 5), s.y, TALL)) { this.mantle(s, want, s.y); return; }
        if (this.onGround && Math.abs(this.vx) > 90) this.ev('bump');
        nx = this.x; this.vx = 0;
      }
    }
    this.x = nx;
    if (this.onGround) {
      const p = this.plat, inside = p && !p.off && (p.kind === 'line' ? this.x > p.x0 + 2 && this.x < p.x1 - 2 : this.x + 3 > p.x && this.x - 3 < p.x + p.w);
      if (inside) this.y = p.kind === 'line' ? p.surf(this.x) : p.f ? p.f(clamp(this.x, p.x, p.x + p.w)) : p.y;
      const n = this.surfaceAt(this.x, this.y - T.step, this.y + (inside ? 0 : T.step + Math.abs(this.vx) * 0.02));
      if (n) { this.plat = n.p; this.y = n.y; if (n.p.kind === 'line') n.p.rest(this.x); }
      else if (!inside) { this.onGround = false; this.plat = null; this.vy = 0; this.airT = 0; this.ev('leave'); }
      return;
    }
    this.y += this.vy * dt;
    if (this.vy < 0) {
      s = this.hitSolid(this.x, this.y, this.h);
      if (s) { // heads slide round corners up to 4 px
        for (const d of [1, 2, 3, 4, -1, -2, -3, -4]) if (!this.hitSolid(this.x + d, this.y, this.h)) { this.x += d; s = null; break; }
        if (s) { this.y = s.y + s.h + this.h; this.vy = 0; this.ev('head'); }
      }
      return;
    }
    let land = null, ly = 1e9;
    const test = (p, a, b) => { if (py <= a + 0.6 && this.y >= b && b < ly) { land = p; ly = b; } };
    for (const q of W.solids) if (!q.off && this.x + HW > q.x + 0.5 && this.x - HW < q.x + q.w - 0.5) test(q, q.y, q.y);
    for (const q of W.plats) if (!q.off && this.x + 3 > q.x && this.x - 3 < q.x + q.w) { if (q.f) test(q, q.f(clamp(px, q.x, q.x + q.w)) + 1, q.f(clamp(this.x, q.x, q.x + q.w))); else test(q, q.y + (q.dy > 0 ? 0 : 1), q.y); }
    for (const q of W.lines) if (this.x > q.x0 + 1 && this.x < q.x1 - 1) { const b = q.surf(this.x); test(q, Math.max(q.surf(px), b), b); }
    if (land) {
      const v = this.vy;
      if (land.kind === 'line' && v > 90) { this.set('line'); this.line = land; land.hit(this.x, v); this.landV = v; this.boost = this.buf > 0; this.buf = 0; this.pounce = 0; this.pounced = false; this.ev('sag', { v }); return; }
      this.y = ly; this.vy = 0; this.onGround = true; this.plat = land; this.airT = 0; this.pounced = false; this.big = false;
      const power = clamp(v / T.maxFall, 0, 1); this.landT = power > 0.75 ? 0.13 : 0.06; this.landHard = power;
      if (this.pounce > 0) { this.pounce = 0; this.skidT = 0.18; }
      this.ev('land', { power, p: land });
      return;
    }
    // the same courtesy for one-way edges
    if (want && this.vy > -20) for (const q of W.plats) {
      if (q.off || q.f || q.vx || q.nograb) continue;
      const ex = want > 0 ? q.x : q.x + q.w, rise = this.y - q.y;
      if (rise > 1 && rise < 19 && Math.abs(this.x + want * 6 - ex) < 7) { this.mantle(q, want, q.y); return; }
    }
  }
  mantle(p, dir, y) { this.set('mantle'); this.mp = p; this.face = dir; this.mx = (dir > 0 ? p.x : p.x + p.w) + dir * 5; this.my = y; this.fromX = this.x; this.fromY = Math.max(this.y, y + 4); this.vx = 0; this.vy = 0; this.pounce = 0; this.ev('scramble'); }
  mantling() {
    const d = 0.2, u = clamp(this.stateT / d, 0, 1);
    this.y = this.fromY + (this.my - this.fromY) * Math.min(1, u * 1.25); this.x = this.fromX + (this.mx - this.fromX) * clamp(u * 1.6 - 0.6, 0, 1);
    if (u >= 1) { this.x = this.mx; this.y = this.my; this.set('free'); this.onGround = true; this.plat = this.mp; this.pounced = false; this.vx = this.face * 40; this.ev('land', { power: 0.2, p: this.mp }); }
  }

  grab(c) { this.set('climb'); this.holdDir = this.face; this.edgeT = 0; this.wall = c; this.onGround = false; this.plat = null; this.vx = 0; this.vy = 0; this.pounce = 0; this.pounced = false; this.h = TALL; this.ev('grab', { what: c.kind || 'ivy' }); }
  climbing(dt, I) {
    const T = this.T, c = this.wall, ux = (I.right ? 1 : 0) - (I.left ? 1 : 0); let uy = (I.down ? 1 : 0) - (I.up ? 1 : 0);
    if (!uy && ux && this.hitSolid(this.x + ux * 8, this.y, this.h)) uy = -1; // pushing at a wall means over it
    if (ux) this.face = ux;
    if (this.buf > 0) { this.set('free'); this.vy = -218; this.vx = ux * 96; this.buf = 0; this.held = true; this.grabCd = 0.24; this.airT = 0; this.big = false; this.ev('jump', { wall: true }); return; }
    const ox = this.x, oy = this.y;
    // step off sideways: a fresh push past the edge lets go, unless there is a wall there
    if (ux !== this.holdDir) this.holdDir = 0;
    this.edgeT = ux && !this.holdDir && !uy && (ux > 0 ? this.x > c.x + c.w - 2.5 : this.x < c.x + 2.5) && !this.hitSolid(this.x + ux * 8, this.y, this.h) ? this.edgeT + dt : 0;
    if (this.edgeT > 0.12) { this.set('free'); this.vx = ux * 70; this.vy = -40; this.grabCd = 0.45; this.airT = 0; return; }
    const nx = clamp(this.x + ux * T.climb * 0.8 * dt, c.x + 1, c.x + c.w - 1); if (!this.hitSolid(nx, this.y, this.h)) this.x = nx;
    const ny = this.y + uy * T.climb * dt;
    if (uy < 0 && ny - 12 < c.y) { // over the top
      let s = null, side = 0;
      for (const d of [0, this.face * 7, -this.face * 7, this.face * 14, -this.face * 14]) { s = this.surfaceAt(this.x + d, c.y - 6, c.y + 6); if (s) { side = Math.sign(d); break; } }
      if (s) { this.mantle(s.p, side || this.face, s.y); this.mx = side ? clamp(this.x + side * 11, s.p.x + 5, s.p.x + s.p.w - 5) : this.x; this.fromY = this.y; return; }
    } else if (!this.hitSolid(this.x, ny, this.h)) this.y = ny;
    if (this.y > c.y + c.h + 6) { this.set('free'); this.grabCd = 0.2; }
    if (uy > 0) { const s = this.surfaceAt(this.x, oy - 1, this.y + 1); if (s) { this.y = s.y; this.set('free'); this.onGround = true; this.plat = s.p; this.grabCd = 0.15; } }
    this.climbD += Math.abs(this.y - oy) + Math.abs(this.x - ox);
    if (this.climbD > 9) { this.climbD = 0; this.ev('claw', { what: c.kind }); }
  }

  /** On the washing line: down with it, and up with it. Jump at any moment of the sag for the big one. */
  bouncing(dt, I, jumpH) {
    const T = this.T, L = this.line, want = (I.right ? 1 : 0) - (I.left ? 1 : 0);
    if (want) { this.face = want; this.vx = clamp(this.vx + want * T.airAccel * 0.7 * dt, -T.maxRun, T.maxRun); } else this.vx *= 1 - 5 * dt;
    if (jumpH && (this.buf > 0 || this.stateT > 0.02)) this.boost = true;
    const nx = this.x + this.vx * dt;
    if (nx > L.x0 + 4 && nx < L.x1 - 4 && !this.hitSolid(nx, this.y, this.h)) this.x = nx; else this.vx = 0;
    L.carry(this.x);
    this.y = L.at(this.x);
    if (L.d <= 0.5 && L.v < 0) {
      const calm = this.landV * 0.74;
      this.set('free'); this.line = null; this.airT = 0; this.held = jumpH; this.big = this.boost; L.d = 0; L.v = -60; // the line lets go of the cat and only shivers
      if (!this.boost && calm < 130) { this.onGround = true; this.plat = L; this.vy = 0; L.v = 0; L.d = 0; this.ev('settle'); return; }
      this.vy = -(this.boost ? T.lineV : calm); this.held = true; this.ev('boing', { big: this.boost }); this.buf = 0;
    }
  }

  riding(dt, I) {
    const s = this.sheet, uy = (I.down ? 1 : 0) - (I.up ? 1 : 0), ux = (I.right ? 1 : 0) - (I.left ? 1 : 0);
    if (ux) this.face = ux;
    this.gy = clamp(this.gy + uy * 50 * dt, 4, s.h - 2);
    // the end of the rope: claws, cloth, gravity. It goes slowly, and then it goes
    if (s.x >= s.x1 - 2 && this.stateT > 0.8) { this.gy += (6 + (this.stateT % 0.5 < 0.25 ? 26 : 0)) * dt; if (this.gy > s.h - 3) { s.cat = null; this.set('free'); this.vx = 40; this.vy = 20; this.grabCd = 0.8; this.airT = 0; return; } }
    s.slid = Math.max(s.slid || 0, this.gy); this.x = s.x + this.gx + s.lean(this.gy); this.y = s.y + this.gy + 14; this.vx = s.v; this.vy = 0;
    if (this.buf > 0 || !s.on) { s.cat = null; this.set('free'); this.vy = -236; this.vx = clamp(s.v * 0.9 + ux * 70, -190, 190); this.held = true; this.buf = 0; this.grabCd = 0.45; this.big = false; this.airT = 0; this.ev('jump', { wall: true }); }
  }

  /** Which drawing, and where in it. */
  pose(dt, I) {
    const v = Math.abs(this.vx); let a;
    this.runD += v * dt; this.frightT = Math.max(0, (this.frightT || 0) - dt);
    const still = this.onGround && v < 6;
    if (this.state === 'script') a = this.scriptPose || 'idle';
    else if (this.frightT > 0 && !this.onGround) a = 'fright';
    else if (this.bonkT > 0) a = this.onGround ? 'offended' : 'bonk';
    else if (this.state === 'climb') a = 'climb';
    else if (this.state === 'ride') a = 'dangle';
    else if (this.state === 'mantle') a = 'scramble';
    else if (this.state === 'line') a = 'land';
    else if (this.pounce > 0 && !this.onGround) a = 'pounce';
    else if (this.swatT >= 0) a = this.swatT < 0.04 ? 'swat0' : this.swatT < 0.15 ? 'swat1' : 'swat2';
    else if (!this.onGround) a = this.vy < -50 ? 'jump' : this.vy < 70 ? 'apex' : 'fall';
    else if (this.sliding) a = 'slide';
    else if (this.tight) a = 'squeeze';
    else if (this.landT > 0 && v < 60) a = 'land';
    else if (this.skidT > 0) a = 'skid';
    else if (this.low) a = v > 6 ? 'stalk' : this.chargeT > 0.1 ? 'wiggle' : 'crouch';
    else if (this.meowT > 0 && v < 60) a = 'meow';
    else if (!still) a = v > 62 ? 'run' : 'walk';
    else if (this.lookT > 0) a = 'look';
    else { const t = this.idleT; a = t < 3.2 ? 'idle' : t < 5 ? 'sit' : t < 12 ? 'wash' : t < 19 ? 'loaf' : 'sleep'; }
    if (a !== this.anim) { this.anim = a; this.animT = 0; } else this.animT += dt;
    // legs run on distance, not on the clock; claws on height
    this.poseT = a === 'run' ? (this.runD / 44) * 0.4 : a === 'walk' ? (this.runD / 20) / 1.9 : a === 'stalk' ? (this.runD / 24) / 1.35 : a === 'squeeze' ? (v > 4 ? this.runD / 20 / 1.6 : this.animT * 0.2) : a === 'climb' ? this.y / 60 + this.x / 80 : this.animT;
  }
}
