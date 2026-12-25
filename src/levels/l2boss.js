// THE KING OF THE PIGEONS: enormous, round, wears a bottle top. Struts, charges into the washing, falls out of the sky
// and gets stuck in the roof. Every time he loses, he is wearing something else.
import { Pix, clamp, lerp } from 'kit/pix.js';
import { Boss } from '../boss.js';
import { PAL as C } from '../pal/l2.js';
const W = 72, H = 64, FX = 36, FY = 58, cache = new Map();
function draw(leg, wing, puff, look, shut) {
  const k = [leg, wing, puff, look, shut].join(); let c = cache.get(k); if (c) return c; const p = new Pix(W, H), up = leg === 1 || leg === 3 ? 1 : 0, cy = FY - 21 - up, q = puff ? 2 : 0;
  for (const [x, s] of [[-8, leg === 1 ? 3 : 0], [5, leg === 3 ? 3 : 0]]) { p.rect(FX + x, FY - 9 - s, 3, 8, C.foot); p.rect(FX + x - 3, FY - 2 - s, 10, 2, C.foot); p.rect(FX + x + 2, FY - 9 - s, 1, 8, C.flower); }
  p.poly([[FX - 15, cy + 2], [FX - 29, cy + 3 - q], [FX - 31, cy + 8], [FX - 27, cy + 12], [FX - 12, cy + 11]], C.pig3); p.poly([[FX - 15, cy + 3], [FX - 27, cy + 4], [FX - 14, cy + 8]], C.pig2); // tail
  p.ellipse(FX, cy, 19 + q, 16 + q, C.pig1); for (let y = -18; y <= 18; y++) for (let x = -21; x <= 21; x++) if ((x / (19 + q)) ** 2 + (y / (16 + q)) ** 2 < 1 && x > -6 && y > -x * 0.35 - 2) p.set(FX + x, cy + y, C.pig0); // the great pale chest
  for (let i = 0; i < 9; i++) p.rect(FX - 2 + ((i * 7) % 17), cy + 1 + ((i * 5) % 12), 3, 1, C.pig1);
  const nx = FX + 7 + look, ny = cy - 17 - q; p.ellipse(nx - 1, cy - 11 - q, 10 + q, 7, C.neck); for (let i = 0; i < 16; i++) p.set(nx - 9 + i, cy - 9 - q + (i % 3), C.neck2); for (let i = 0; i < 13; i++) p.set(nx - 7 + i, cy - 13 - q + ((i * 2) % 3), C.neck2);
  p.ellipse(nx, ny, 8, 7.4, C.pig2); p.rect(nx - 5, ny - 5, 6, 1, C.pig1); p.poly([[nx + 7, ny - 1], [nx + 15, ny + 2], [nx + 7, ny + 4]], C.beak); p.rect(nx + 7, ny - 2, 4, 2, C.wall0); p.rect(nx + 8, ny + 3, 5, 1, C.potLem2);
  if (shut) { p.rect(nx + 1, ny - 1, 5, 1, C.ink); p.set(nx + 1, ny, C.ink); p.set(nx + 5, ny, C.ink); } else { p.disc(nx + 3, ny - 1, 2.6, C.eyeP); p.rect(nx + 3, ny - 1, 2, 2, C.ink); p.rect(nx, ny - 4, 6, 1, C.pig3); p.set(nx + 6, ny - 3, C.pig3); }
  if (wing === 0) { p.poly([[FX - 12, cy - 8], [FX + 2, cy - 5], [FX - 2, cy + 6], [FX - 20, cy + 9]], C.pig2); p.line(FX - 14, cy, FX - 3, cy + 3, C.pig3); p.line(FX - 17, cy + 5, FX - 5, cy + 6, C.pig3); p.rect(FX - 11, cy - 6, 9, 2, C.pig1); }
  else if (wing === 1) { p.poly([[FX - 9, cy - 6], [FX + 4, cy - 6], [FX - 6, cy - 34], [FX - 14, cy - 36], [FX - 22, cy - 30], [FX - 26, cy - 22]], C.pig2); for (let i = 0; i < 4; i++) p.line(FX - 8 + i, cy - 8, FX - 24 + i * 6, cy - 24 - i * 3, C.pig3); p.line(FX, cy - 7, FX - 8, cy - 32, C.pig1); }
  else { p.poly([[FX - 9, cy - 5], [FX + 4, cy - 4], [FX - 5, cy + 19], [FX - 13, cy + 21], [FX - 23, cy + 16]], C.pig2); for (let i = 0; i < 3; i++) p.line(FX - 6 + i, cy, FX - 18 + i * 6, cy + 16 + i, C.pig3); }
  p.outline(C.ink); c = { c: p.toCanvas(), hx: nx - FX, hy: ny - FY }; cache.set(k, c); return c;
}
const CROWN = (() => { let c; return () => { if (c) return c; const p = new Pix(18, 12); p.rect(2, 4, 13, 6, C.potLem); p.rect(2, 4, 13, 1, C.wall0); p.rect(2, 9, 13, 1, C.potLem2); for (let i = 0; i < 5; i++) { p.rect(2 + i * 3, 2, 1, 2, C.potLem); p.set(3 + i * 3, 3, C.potLem2); } p.rect(7, 5, 4, 3, C.clothMag); p.outline(C.ink); c = p.toCanvas(); return c; }; })();
export class King extends Boss {
  constructor(x, y, o) { super({ max: 8, pip: C.clothMag, name: 'THE KING OF THE PIGEONS', ...o }); Object.assign(this, { x, y, kind: 'boss', prey: true, gy: o.gy, vx: 0, vy: 0, leg: 0, wing: 0, puff: 0, flip: false, worn: [], n: 0, small: [], crown: true }); }
  get box() { if (this.st === 'charge') return { x: this.x - 14, y: this.y - 26, w: 28, h: 24 }; return this.st === 'stuck' ? { x: this.x - 16, y: this.y - 34, w: 32, h: 34 } : { x: this.x - 16, y: this.y - 40, w: 32, h: 38 }; }
  get open() { return this.st === 'tangle' || this.st === 'stuck'; }
  hit(dir, game, hard) {
    if (!this.live) return false; if (this.open || (hard && this.st === 'hover')) { this.lose1(game); return true; }
    if (this.st === 'flee' || this.st === 'slam') return false; if (hard) { game.sound.boing(true); return true; } game.sound.boing(false); game.cat.shove(Math.sign(game.cat.x - this.x) || 1); return true; // a belly like that gives it all back
  }
  lose1(game) { game.feathers(this.x, this.y - 24, 14); game.sound.coo(1.6, 1.5); game.sound.flap(1.2); if (this.cloth) { this.worn.push(this.cloth); this.cloth = null; } this.flip = false; if (!this.hurt(game)) { this.go('flee'); const [a, b] = this.arena; this.fx = this.x; this.fy = this.y; this.to = this.x < (a + b) / 2 ? b - 70 : a + 70; } }
  steps(dt, r) { this.lt = (this.lt || 0) + dt * r; this.leg = Math.floor(this.lt) % 4; }
  idle(dt, game) { this.wing = 0; this.shut = Math.sin(this.T + performance.now() / 900) > -0.6; void dt; void game; }
  flap(game, r = 9) { const k = Math.floor(this.T * r); this.wing = k % 2 ? 1 : 2; if (k !== this.fk) { this.fk = k; if (k % 2) game.sound.wings(0.8); } }
  think(dt, game) {
    const c = game.cat, t = this.t, A = this.anger, G = this.gy, [a, b] = this.arena; this.puff = 0; this.shut = false; this.look = 0;
    for (const s of this.small) { s.x += s.v * dt; s.t += dt; s.y = s.y0 + Math.sin(s.t * 7) * 2; if (this.live && c.state === 'free' && Math.abs(c.x - s.x) < 9 && Math.abs(c.y - 6 - s.y) < 11) { if (c.pounce > 0) { s.v *= -1; s.y0 -= 30; c.bounceOff(); game.sound.smack(); } else game.lose('bonk', Math.sign(s.v)); } } this.small = this.small.filter((s) => s.t < 5);
    switch (this.st) {
      case 'enter': if (t < 0.7) { this.look = 1; this.puff = t > 0.35 ? 1 : 0; } else if (t < 1.7) { const u = (t - 0.7) / 1; this.x = lerp(this.x0 ?? (this.x0 = this.x), b - 80, u); this.y = lerp(this.y0 ?? (this.y0 = this.y), G, u) - Math.sin(u * Math.PI) * 34; this.flap(game); this.face = 1; } else { this.y = G; this.wing = 0; this.face = -1; if (!this.boomed) { this.boomed = true; game.shake(0.8); game.sound.crash(0.5); game.parts.puff(this.x, G, 12, { power: 1.2, colors: [C.tile0, C.tile2] }); } this.puff = t < 2.7 ? 1 : 0; if (t > 1.95 && !this.said) { this.said = true; game.sound.coo(2, 0.5); game.shake(0.3); } if (t > 2.9) { this.live = true; this.go('strut'); } } return;
      case 'strut': this.wing = 0; this.y = G; this.face = Math.sign(c.x - this.x) || this.face; this.steps(dt, 5); this.x = clamp(this.x + this.face * (20 + A * 8) * dt, a + 24, b - 24); if (Math.floor(t * 1.7) !== this.ck) { this.ck = Math.floor(t * 1.7); game.sound.coo(0.8, 0.6); }
        if (t > 1.3 - A * 0.25) { const k = this.n++ % (A ? 5 : 2); this.go(k === 0 || k === 3 ? 'swell' : k === 2 ? 'call' : 'rise'); if (this.st === 'swell') game.sound.coo(1.6, 0.5); } break;
      case 'swell': this.puff = t > 0.12 ? 1 : 0; this.leg = 0; if (t < 0.05 && !this.again) this.face = Math.sign(c.x - this.x) || this.face; if (t > 0.85 - A * 0.12) { this.go('charge'); game.sound.wings(1); } break;
      case 'charge': { this.steps(dt, 20); this.x += this.face * (150 + A * 22) * dt; if (Math.floor(t * 16) !== this.pk) { this.pk = Math.floor(t * 16); game.parts.puff(this.x - this.face * 16, G, 1, { power: 0.7, colors: [C.tile0, C.tile2] }); } const end = this.face > 0 ? b - 40 : a + 40; if ((this.x - end) * this.face > 0 && A > 1 && !this.again) { this.again = true; this.x = end; this.face = -this.face; this.go('swell'); this.t = 0.4; game.sound.coo(1.6, 0.7); game.shake(0.3); break; } if ((this.x - end) * this.face > 0) { this.again = false; this.x = end; const L = this.face > 0 ? this.lines[1] : this.lines[0]; const it = L.items.length ? L.items.splice(Math.floor(L.items.length / 2), 1)[0].cloth : this.spare; this.cloth = it; L.pluck(this.x, 260); this.go('tangle'); game.shake(0.6); game.sound.flap(1.6); game.sound.smack(); } break; }
      case 'tangle': this.steps(dt, 9); this.x = clamp(this.x + Math.sin(t * 4.3) * 46 * dt - this.face * 10 * dt, a + 24, b - 24); this.flap(game, 5); if (t > 2.7 - A * 0.35) { this.worn.length < 5 && this.cloth && (this.cloth = null); this.go('strut'); this.wing = 0; } break;
      case 'rise': this.flap(game); this.y = G - 62 * Math.min(1, t / 0.6); this.x += clamp(c.x - this.x, -90, 90) * 1.5 * dt; if (t > 0.6) this.go('hover'); break;
      case 'hover': this.flap(game, 11); this.y = G - 62 + Math.sin(t * 6) * 2; if (t < 0.9 - A * 0.15) this.x = clamp(this.x + clamp((c.x - this.x) * 5, -115, 115) * dt, a + 24, b - 24); this.look = -1; if (t > 1.25 - A * 0.2) { this.go('slam'); this.vy = 60; this.wing = 0; game.sound.swish(); } break;
      case 'slam': this.flip = true; this.vy += 1500 * dt; this.y += this.vy * dt; if (this.y >= G) { this.y = G; this.go('stuck'); game.shake(1); game.stop(0.05); game.sound.crash(1); for (let i = 0; i < 12; i++) game.parts.dot(this.x + (Math.random() - 0.5) * 24, G - 2, [C.tile0, C.tile1, C.tile3][i % 3], 0.7, (Math.random() - 0.5) * 160, -70 - Math.random() * 110, 420); if (Math.abs(c.x - this.x) < 34 && c.onGround && Math.abs(c.x - this.x) > 16) c.shove(Math.sign(c.x - this.x)); } break;
      case 'stuck': this.flip = true; this.steps(dt, 14); if (Math.floor(t * 4) !== this.sk) { this.sk = Math.floor(t * 4); game.sound.scrape(); } if (t > 2.2 - A * 0.3) { this.flip = false; this.go('strut'); game.sound.boing(true); game.parts.puff(this.x, G, 6, { power: 0.8, colors: [C.tile0, C.tile2] }); } break;
      case 'call': this.leg = 0; this.wing = Math.floor(t * 6) % 2 ? 1 : 0; this.puff = 1; if (Math.floor(t * 3) !== this.cl && t < 1) { this.cl = Math.floor(t * 3); game.sound.coo(1.2, 0.7 + this.cl * 0.15); } if (t > 1 && !this.sent) { this.sent = true; const d = c.x < (a + b) / 2 ? -1 : 1, n = 2 + A; for (let i = 0; i < n; i++) this.small.push({ x: d < 0 ? b + 30 + i * 78 : a - 30 - i * 78, y0: G - 9 - (i % 2 && A > 1 ? 26 : 0), y: G, v: d * 118, t: 0 }); game.sound.wings(1.3); } if (t > 2.4 && (!this.small.some((s) => (this.x < 0 ? 0 : 1) && s.x > a - 20 && s.x < b + 20) || t > 4.4)) { this.sent = false; this.go('strut'); } break;
      case 'flee': { const u = Math.min(1, t / 0.95); this.flap(game, 12); this.x = lerp(this.fx, this.to, u); this.y = lerp(this.fy, G, u) - Math.sin(u * Math.PI) * 62; this.face = Math.sign(this.to - this.fx) || 1; if (u >= 1) { this.go('strut'); this.wing = 0; } return; }
      case 'beaten': { this.flip = false; this.wing = t < 0.8 ? (Math.floor(t * 12) % 2 ? 1 : 2) : 0; this.y += (G - this.y) * 8 * dt; this.leg = 0; if (this.crown && t > 0.5) { this.crown = false; this.cr = { x: this.x + this.face * 8, y: this.y - 50, vx: -this.face * 30, vy: -120, a: 0 }; } if (this.cr) { const k = this.cr; k.vy += 500 * dt; k.x += k.vx * dt; k.y += k.vy * dt; if (k.y > G) { k.y = G; k.vy *= -0.45; if (Math.abs(k.vy) > 20) game.sound.jingle(0.7); k.vx *= 0.7; } } this.shut = t > 1.6; if (t > 1.6 && !this.sat) { this.sat = true; game.sound.coo(0.9, 0.45); game.cat.lookT = 1.2; } return; }
    }
    if (!this.live || c.state === 'script' || this.st === 'flee') return; const top = this.box.y;
    if (this.hits(c) || (this.st === 'charge' && this.hits(c, { x: this.x - 17, y: this.y - 42, w: 34, h: 18 }))) {
      if (c.bonkT > 0 || (this.open && c.invul > 0.9)) return; // a cat that has just been thrown is not an attack
      if (this.open || this.st === 'hover') { if (c.pounce > 0 || (c.vy > 30 && !c.onGround && this.open)) { c.bounceOff(230); this.lose1(game); return; } if (this.open) return; }
      if (((c.vy > 20 && c.y < top + 16) || (this.st === 'charge' && c.y < this.y - 17 && !c.onGround)) && this.st !== 'slam') { c.bounceOff(318); game.sound.boing(true); this.puff = 1; game.sq.hit(0.75, 1.3); }
      else if (this.st === 'charge' || this.st === 'slam') game.lose('bonk', Math.sign(c.x - this.x) || -this.face); else if (c.invul <= 0) { c.shove(Math.sign(c.x - this.x) || -1); game.sound.coo(1.1, 0.6); }
    }
  }
  draw(g, cx, cy, game) {
    const G = this.gy, x = Math.round(this.x + (this.hurtT > 0.4 ? Math.sin(this.t * 60) * 2 : 0)) - cx, y = Math.round(this.y) - cy;
    if (['rise', 'hover', 'slam'].includes(this.st)) { const k = Math.round(8 + clamp(1 - (G - this.y) / 90, 0, 1) * 12); g.fillStyle = C.tile4; g.fillRect(x - k, G - cy, k * 2, 2); g.fillRect(x - k + 4, G - 1 - cy, k * 2 - 8, 1); }
    const f = draw(this.leg, this.wing, this.puff, this.look || 0, this.shut || (this.st === 'beaten' && this.t > 1.6)), s = this.st === 'swell' && this.t > 0.3 ? Math.round(Math.sin(this.t * 70)) : 0, sink = this.st === 'stuck' ? 9 : 0;
    g.save(); if (sink) { g.beginPath(); g.rect(0, 0, 320, G - cy); g.clip(); } g.translate(x + s, y + sink); g.scale(this.face, this.flip ? -1 : 1); if (this.flip) g.translate(0, 44); g.drawImage(f.c, -FX, -FY);
    const hx = f.hx, hy = f.hy; [[-2, 3], [-14, 12], [-9, 6], [2, 9], [-16, 16]].forEach(([dx, dy], i) => { const w = this.worn[i]; if (w) g.drawImage(w, Math.round((i ? 0 : hx) + dx - (i ? 0 : w.width / 2)), Math.round(i ? hy + dy + 6 : hy - 9)); });
    if (this.cloth) g.drawImage(this.cloth, Math.round(hx - this.cloth.width / 2), hy - 8); if (this.crown) { const b = this.st === 'strut' ? this.leg % 2 : 0; g.drawImage(CROWN(), hx - 9, hy - 17 - b - (this.worn[0] || this.cloth ? 3 : 0)); }
    g.restore(); if (this.cr) g.drawImage(CROWN(), Math.round(this.cr.x) - 9 - cx, Math.round(this.cr.y) - 11 - cy);
    const art = game.level.A.small; for (const q of this.small) { const m = art[Math.floor(q.t * 15) % 2 ? 'up' : 'down']; g.drawImage(q.v > 0 ? m.r : m.l, Math.round(q.x) - 4 - cx, Math.round(q.y) - 5 - cy); }
    if (this.open && Math.floor(this.t * 4) % 2) { g.fillStyle = C.wall0; for (const d of [-24, 22]) { g.fillRect(x + d, y - 30, 3, 1); g.fillRect(x + d + 1, y - 34, 1, 3); } }
  }
}
