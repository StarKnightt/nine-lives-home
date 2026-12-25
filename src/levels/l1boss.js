// THE MARCHER: a tin robot somebody wound up on the last day and forgot. It marches, it punches on a spring, it charges
// and meets the wall. The key in its back is what it is afraid for. A bucket on the head is what the shelves are for.
import { Pix, clamp } from 'kit/pix.js';
import { Boss } from '../boss.js';
import { PAL as C } from '../pal/l1.js';
const cache = new Map(), W = 76, H = 70, FX = 36, FY = 66;
/** One drawing of it, facing right. step 0-3, key 0-3, eyes, arm: rest|back|out, lean -1..1, hat */
function draw(step, key, eyes, arm, lean, hat) {
  const k = [step, key, eyes, arm, lean, hat].join(); let c = cache.get(k); if (c) return c; const p = new Pix(W, H), b = step % 2 ? -1 : 0, y0 = FY - 48 + b, L = (y) => Math.round(((FY - y) / 48) * lean * 5);
  for (const [x, s] of [[-11, step === 1 ? 4 : 0], [3, step === 3 ? 4 : 0]]) { p.rect(FX + x + 1, FY - 14 - s, 6, 11, C.tin3); p.rect(FX + x + 1, FY - 14 - s, 2, 11, C.tin2); p.rect(FX + x, FY - 8 - s, 8, 1, C.tin4); p.rect(FX + x - 1, FY - 4 - s, 11, 4, C.tinR); p.rect(FX + x - 1, FY - 4 - s, 11, 1, C.curt0); p.rect(FX + x - 1, FY - 1 - s, 11, 1, C.tinR2); }
  const bx = FX - 15 + L(FY - 26), by = y0 + 16; p.rect(bx, by, 29, 21, C.tin1); p.rect(bx, by, 7, 21, C.tin0); p.rect(bx + 22, by, 7, 21, C.tin2); p.rect(bx, by + 18, 29, 3, C.tin3); p.rect(bx, by, 29, 1, C.wall0); for (const [a, d] of [[2, 2], [25, 2], [2, 15], [25, 15]]) p.set(bx + a, by + d, C.tin4);
  p.rect(bx + 10, by + 4, 14, 10, C.tinR); p.rect(bx + 10, by + 4, 14, 1, C.curt0); p.rect(bx + 10, by + 13, 14, 1, C.tinR2); p.disc(bx + 16.5, by + 8.5, 3.4, C.wall0); p.rect(bx + 16, by + 6, 1, 3, C.ink); p.rect(bx + 16, by + 8, 3, 1, C.ink);
  const hx = FX - 11 + L(FY - 44), hy = y0; p.rect(hx + 7, hy + 13, 9, 4, C.tin3); p.rect(hx, hy, 24, 14, C.tin1); p.rect(hx, hy, 6, 14, C.tin0); p.rect(hx + 19, hy, 5, 14, C.tin2); p.rect(hx, hy, 24, 1, C.wall0); p.rect(hx, hy + 13, 24, 1, C.tin3); p.rect(hx + 11, hy - 5, 2, 5, C.tin3); p.disc(hx + 11.5, hy - 7, 2.4, eyes === 'red' ? C.tinR : C.brass1); p.rect(hx - 2, hy + 4, 2, 5, C.tinR);
  if (hat) { p.poly([[hx - 2, hy + 11], [hx + 25, hy + 11], [hx + 21, hy - 9], [hx + 2, hy - 9]], C.zinc2); p.poly([[hx - 2, hy + 11], [hx + 6, hy + 11], [hx + 8, hy - 9], [hx + 2, hy - 9]], C.zinc1); p.rect(hx - 3, hy + 9, 29, 3, C.zinc0); p.rect(hx - 3, hy + 11, 29, 1, C.zinc3); }
  else { for (const e of [9, 17]) { const col = eyes === 'off' ? C.tin3 : eyes === 'red' ? C.tinR : C.glow; p.rect(hx + e - 1, hy + 3, 6, 6, C.ink); p.rect(hx + e, hy + 4, 4, 4, col); if (eyes === 'on') p.rect(hx + e + 2, hy + 5, 2, 2, C.ink); if (eyes === 'x') { p.rect(hx + e, hy + 4, 4, 4, C.tin4); p.set(hx + e, hy + 4, C.glow); p.set(hx + e + 3, hy + 4, C.glow); p.set(hx + e, hy + 7, C.glow); p.set(hx + e + 3, hy + 7, C.glow); p.rect(hx + e + 1, hy + 5, 2, 2, C.glow); } } for (let i = 0; i < 5; i++) p.rect(hx + 10 + i * 2, hy + 10, 1, 2, C.tin4); }
  const kw = [7, 5, 2, 5][key], kx = bx - 8, ky = by + 9; p.rect(kx + 3, ky, 6, 3, C.brass2); p.rect(kx, ky - kw + 1, 4, kw * 2 + 1, C.brass1); p.rect(kx, ky - kw + 1, 1, kw * 2 + 1, C.brass0); if (kw > 4) { p.rect(kx + 1, ky - 4, 2, 2, C.ink); p.rect(kx + 1, ky + 5, 2, 2, C.ink); }
  if (arm !== 'out') { const ax = arm === 'back' ? bx + 2 : bx + 13, ay = by + 9 + (arm === 'back' ? -3 : (step === 1 ? 1 : 0)); p.rect(ax, ay, 12, 4, C.tin3); p.rect(ax, ay, 12, 1, C.tin2); p.rect(ax + (arm === 'back' ? -5 : 11), ay - 2, 8, 8, C.tinR); p.rect(ax + (arm === 'back' ? -5 : 11), ay - 2, 8, 2, C.curt0); p.rect(ax + (arm === 'back' ? -5 : 11), ay + 4, 8, 2, C.tinR2); }
  p.outline(C.ink); c = p.toCanvas(); cache.set(k, c); return c;
}
export class Marcher extends Boss {
  constructor(x, y, o) { super({ max: 8, pip: C.tinR, name: 'THE MARCHER', ...o }); Object.assign(this, { x, y, kind: 'boss', step: 0, stepT: 0, key: 0, eyes: 'off', arm: 'rest', lean: 0, reach: 0, safe: 0, n: 0 }); }
  get tall() { return this.st === 'dash' ? 38 : 48; }
  get box() { return { x: this.x - 13, y: this.y - this.tall, w: 26, h: this.tall }; }
  /** The paw. On the key it counts; on the chest it only rings. */
  hit(dir, game) {
    if (!this.live) return false; const c = game.cat, behind = (c.x - this.x) * this.face < 4;
    if (this.safe > 0) return false;
    if (behind || this.st === 'dizzy') { this.ouch(game, 1); return true; }
    this.clank(game); return true;
  }
  /** Tin. The paw stings, the bucket overhead swings, and the cat looks up at it. */
  clank(game) { const c = game.cat; if (this.clankT > 0) return; this.clankT = 0.5; c.shove(Math.sign(c.x - this.x) || -1); game.sound.bong(); game.shake(0.2); this.key = (this.key + 1) % 4; for (const b of game.level.extras) if (b.kind === 'bucket' && b.live) b.wob = 0.9; game.setFace({ eyes: 'wide', ears: 'plane' }, 0.7); for (let i = 0; i < 4; i++) game.parts.dot(c.x - c.face * -8, c.y - 12, C.brass0, 0.35, (Math.random() - 0.5) * 120, -40 - Math.random() * 50, 200); }
  ouch(game, n) { this.safe = 1.3; for (let i = 0; i < 8; i++) game.parts.dot(this.x - this.face * 16, this.y - 24, i % 2 ? C.brass0 : C.brass1, 0.5, (Math.random() - 0.5) * 120, -50 - Math.random() * 80, 300); game.sound.crash(0.4); game.sound.bong(); if (!this.hurt(game, n)) { this.go('spin'); } }
  /** Something came off the shelf. */
  onHead(game) { if (!this.live || this.st === 'blind') return false; this.safe = 0.4; game.sound.bong(); game.shake(0.7); game.stop(0.12); if (!this.hurt(game, 2)) { this.go('blind'); this.walk = 0; } return true; }
  march(dt, v, game) { this.stepT += dt * (v / 26); if (this.stepT > 0.21) { this.stepT = 0; this.step = (this.step + 1) % 4; if (this.step % 2 === 0) { game.sound.land(0.35); if (Math.abs(game.cat.x - this.x) < 200) game.shake(0.1); } } const [a, b] = this.arena; this.x += this.face * v * dt * (this.step % 2 ? 1.6 : 0.4); if (this.x < a + 22 || this.x > b - 22) { this.x = clamp(this.x, a + 22, b - 22); return true; } return false; }
  idle(dt) { this.key = 0; this.eyes = 'off'; void dt; }
  think(dt, game) {
    const c = game.cat, t = this.t, A = this.anger, tick = (r) => { const k = Math.floor(this.T * r); if (k !== this.kt) { this.kt = k; this.key = (this.key + 1) % 4; return true; } return false; }; this.safe = Math.max(0, this.safe - dt); this.clankT = Math.max(0, (this.clankT || 0) - dt); this.reach = Math.max(0, this.reach);
    switch (this.st) {
      case 'enter': if (t > 0.5 && t < 1.5 && tick(12)) game.sound.wiggle(this.key % 2); if (t > 1.5) this.eyes = t % 0.2 < 0.1 && t < 1.8 ? 'off' : 'on'; if (t > 2) { this.live = true; this.go('march'); this.face = Math.sign(c.x - this.x) || -1; } return;
      case 'march': tick(5); this.eyes = 'on'; this.arm = 'rest'; this.lean = 0;
        if (c.y < this.y - 44 && c.state === 'free') { const mid = (this.arena[0] + this.arena[1]) / 2, tx = c.x + (c.x < mid ? 28 : -28), d = tx - this.x; if (Math.abs(d) < 4) { this.face = Math.sign(c.x - this.x) || this.face; this.go('under'); } else { this.face = Math.sign(d); this.march(dt, 56 + A * 14, game); this.t = Math.min(this.t, 1); } break; } // you are up there? it will come and see
        if (this.march(dt, 26 + A * 9, game)) this.face = -this.face; if (t > 1.7 - A * 0.3) { this.n++; const near = Math.abs(c.x - this.x) < 120 && Math.abs(c.y - this.y) < 26; if ((c.x - this.x) * this.face < 0 && Math.abs(c.x - this.x) > 26) { this.go('turn'); } else if (near && this.n % 3 !== 0) { this.go('cock'); } else this.go('wind'); } break;
      case 'under': tick(3 + t * 6); this.step = 0; this.arm = t % 0.4 < 0.2 ? 'back' : 'rest'; this.eyes = t > 1.3 - A * 0.2 && Math.floor(t * 12) % 2 ? 'red' : 'on'; this.lean = -1; if (c.y > this.y - 40 && t > 0.3) { this.go('march'); break; } if (Math.floor(t * 2.5) !== this.un) { this.un = Math.floor(t * 2.5); game.sound.wiggle(1); } if (t > 2.1 - A * 0.3) { this.go('bang'); game.sound.crash(0.6); game.sound.bong(); game.shake(0.7); if (c.onGround && c.y < this.y - 44 && Math.abs(c.x - this.x) < 60) { c.shove(Math.sign(c.x - this.x) || 1); game.setFace({ eyes: 'wide', ears: 'plane' }, 0.6); } } break;
      case 'bang': this.arm = 'back'; this.lean = 1; if (t > 0.7) this.go('march'); break;
      case 'turn': if (t > 0.35) { this.face = -this.face; this.go('march'); this.t = 0.7; } break;
      case 'cock': this.arm = 'back'; this.eyes = Math.floor(t * 12) % 2 ? 'red' : 'on'; this.lean = -1; if (t < 0.05) game.sound.creakLine(); if (t > 0.72 - A * 0.12) { this.go('punch'); game.sound.boing(true); game.sound.swish(); } break;
      case 'punch': this.arm = 'out'; this.lean = 1; this.reach = t < 0.12 ? (t / 0.12) * 92 : t < 0.42 ? 92 : Math.max(0, 92 - (t - 0.42) * 190); if (t < 0.55 && c.state === 'free') { const f = { x: this.face > 0 ? this.x + 10 : this.x - 18 - this.reach, y: this.y - 24, w: this.reach + 8, h: 14 }; if (this.hits(c, f)) game.lose('bonk', this.face, { bits: 0 }); } if (t > 0.95) { this.reach = 0; if (A > 0 && !this.twice) { this.twice = true; this.go('cock'); this.t = 0.25; } else { this.twice = false; this.go('march'); } } break;
      case 'wind': this.eyes = 'red'; this.lean = -1; this.arm = 'rest'; if (tick(22)) game.sound.menu(this.key % 2); if (t < 0.02) this.face = Math.sign(c.x - this.x) || this.face; if (t > 0.95 - A * 0.15) { this.go('dash'); game.sound.gust(0.6); } break;
      case 'dash': this.lean = 1; tick(30); this.stepT = 0; this.step = Math.floor(t * 22) % 4; this.x += this.face * (200 + A * 18) * dt; if (Math.floor(t * 20) !== this.dk) { this.dk = Math.floor(t * 20); game.parts.puff(this.x - this.face * 14, this.y, 1, { power: 0.7, colors: [C.wall0, C.wall2] }); } { const [a, b] = this.arena; if (this.x < a + 20 || this.x > b - 20) { this.x = clamp(this.x, a + 20, b - 20); this.go('dizzy'); game.shake(0.9); game.sound.crash(0.8); game.sound.bong(); } } break;
      case 'dizzy': this.eyes = 'x'; this.lean = -0.6; this.step = 0; if (t > 2.5 - A * 0.3) { this.face = Math.sign(c.x - this.x) || this.face; this.go('march'); } break;
      case 'spin': this.eyes = 'x'; if (tick(26)) game.sound.wiggle(this.key % 2); if (Math.floor(t * 9) !== this.sp) { this.sp = Math.floor(t * 9); this.face = -this.face; } if (t > 0.9) { this.face = Math.sign(this.x - c.x) * -1 || 1; this.go('march'); } break;
      case 'blind': tick(6); this.walk += dt; if (this.march(dt, 48, game) || this.walk > 0.9) { this.face = -this.face; this.walk = 0; if (Math.abs(this.x - this.arena[0] - 22) < 3 || Math.abs(this.x - this.arena[1] + 22) < 3) game.sound.bong(); } if (t > 4) { this.go('march'); game.sound.bong(); } break;
      case 'beaten': { this.arm = 'rest'; const v = Math.max(0, 1 - t / 2.2); this.lean = t > 2.6 ? 0 : -0.3; if (v > 0) { this.stepT += dt * v; if (this.stepT > 0.24) { this.stepT = 0; this.step = (this.step + 1) % 4; if (this.step % 2 === 0) game.sound.land(0.25 * v); } if (Math.floor(this.T * 10 * v) !== this.kt) { this.kt = Math.floor(this.T * 10 * v); this.key = (this.key + 1) % 4; game.sound.wiggle(this.key % 2); } } this.eyes = t < 2.4 ? (Math.floor(t * 8) % 2 ? 'on' : 'off') : 'off'; if (t > 2.4 && !this.nod) { this.nod = true; game.sound.menu(false); this.step = 0; game.sound.cat('ask', 0.7); game.cat.lookT = 1.2; } return; }
    }
    if (!this.live || c.state !== 'free' || this.st === 'dizzy' || this.st === 'spin') return;
    if (this.hits(c)) { if (c.vy > 20 && c.y < this.y - this.tall + 14) { c.bounceOff(230); c.vx = Math.sign(c.x - this.x || 1) * 80; game.sound.bong(); this.lean = 0; } else if (this.st === 'dash') game.lose('bonk', Math.sign(c.x - this.x) || -this.face, { bits: 0 }); else if (c.invul <= 0) this.clank(game); }
  }
  draw(g, cx, cy) {
    const hat = this.st === 'blind', im = draw(this.step, this.key, this.eyes, this.arm, this.st === 'dizzy' ? Math.round(Math.sin(this.t * 5)) : this.lean, hat), x = Math.round(this.x + (this.hurtT > 0.4 ? Math.sin(this.t * 70) * 2 : 0)) - cx, y = Math.round(this.y) - cy;
    if (this.reach > 2) { const a = this.y - 19 - cy, n = Math.floor(this.reach / 5); for (let i = 0; i < n; i++) { const q = x + this.face * (12 + i * 5); g.fillStyle = C.ink; g.fillRect(q - 2, Math.round(a) + (i % 2 ? -1 : 3), 6, 4); g.fillStyle = C.zinc1; g.fillRect(q - 1, Math.round(a) + (i % 2 ? 0 : 4), 4, 2); } const q = x + this.face * (14 + this.reach); g.fillStyle = C.ink; g.fillRect(q - 7, Math.round(a) - 4, 14, 15); g.fillStyle = C.tinR; g.fillRect(q - 6, Math.round(a) - 3, 12, 13); g.fillStyle = C.curt0; g.fillRect(q - 6, Math.round(a) - 3, 12, 3); g.fillStyle = C.tinR2; g.fillRect(q - 6, Math.round(a) + 7, 12, 3); g.fillRect(q + this.face * 2 - 1, Math.round(a) + 2, 2, 4); }
    g.save(); g.translate(x, y); g.scale(this.face, 1); g.drawImage(im, -FX, -FY); g.restore();
    if (this.st === 'dizzy') for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.1; g.fillStyle = C.ink; g.fillRect(x + Math.round(Math.cos(a) * 16) - 1, y - 60 + Math.round(Math.sin(a) * 4) - 1, 5, 5); g.fillStyle = C.brass0; g.fillRect(x + Math.round(Math.cos(a) * 16), y - 60 + Math.round(Math.sin(a) * 4), 3, 3); }
    if (this.live && (this.st === 'dizzy' || this.st === 'blind') && Math.floor(this.t * 4) % 2) { const q = x - this.face * 23; g.fillStyle = C.brass0; g.fillRect(q - 5, y - 30, 2, 1); g.fillRect(q + 4, y - 30, 2, 1); g.fillRect(q, y - 37, 1, 2); }
  }
}
