// What the family left behind: a plank, a flat iron, a cooking pot, a duck, wind-up toys. Everything falls the way a cat wants it to.
import { Pix, clamp, lerp } from 'kit/pix.js';
import { bakeFrames } from 'kit/life.js';
import { PAL as C } from '../pal/l1.js';
import { BASE } from '../pal/common.js';

/** Stands on its end until somebody touches it. Then it is a ramp. */
export class Plank {
  constructor(x, y, tx, ty, level) { Object.assign(this, { x, y, tx, ty, level, st: 'up', t: 0, a: -Math.PI / 2 + 0.13, len: Math.hypot(tx - x, ty - y), end: Math.atan2(ty - y, tx - x), kind: 'plank' }); }
  get live() { return this.st === 'up'; }
  get box() { return { x: this.x - 5, y: this.y - 40, w: 10, h: 40 }; }
  hit(dir, game) { if (dir < 0) { this.wob = 0.4; game.sound.scrape(); return true; } this.st = 'tip'; this.t = 0; game.sound.creakLine(); return true; }
  update(dt, game) {
    this.t += dt; this.wob = Math.max(0, (this.wob || 0) - dt); { const c = game.cat; if (this.st === 'up' && this.wob <= 0 && Math.abs(c.x - this.x) < 16 && Math.abs(c.y - this.y) < 12 && Math.abs(c.vx) > 20) { this.wob = 0.9; game.sound.creakLine(); } } if (this.st !== 'tip') return; const u = Math.min(1, this.t / 0.62); this.a = lerp(-Math.PI / 2 + 0.13, this.end, u * u * u);
    if (u >= 1) { this.st = 'down'; const { x, y, tx, ty } = this; this.level.plats.push({ x, y: ty, w: tx - x, f: (q) => y + ((ty - y) * (q - x)) / (tx - x), kind: 'plank', snd: 'wood' }); game.sound.crash(0.5); game.sound.land(0.6); game.shake(0.35); game.knocked(); for (let i = 0; i < 8; i++) game.parts.puff(tx - 4 + Math.random() * 8, ty, 1, { power: 0.8, colors: [C.wall0, C.wall2] }); }
  }
  draw(g, cx, cy) { const a = this.a + (this.wob ? Math.sin(this.wob * 22) * 0.07 * this.wob : 0), dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx; for (const [k, c] of [[-1, C.ink], [5, C.ink], [0, C.wall0], [1, C.potLem], [2, C.potLem], [3, C.potLem2], [4, C.potLem2]]) { g.fillStyle = c; for (let i = 0; i <= this.len; i += 0.7) g.fillRect(Math.round(this.x + dx * i + nx * k) - cx, Math.round(this.y + dy * i + ny * k) - cy, 1, 1); } }
}
/** One push and it goes exactly where it is needed. o: { art, to: [x, y], T, after(game), ring } */
export class Drop {
  constructor(x, y, o) { Object.assign(this, { x, y, x0: x, y0: y, st: 'sit', t: 0, kind: 'drop', T: 0.6, dir: 1 }, o); this.w = this.art.width; this.h = this.art.height; }
  get live() { return this.st === 'sit'; }
  get box() { return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h + (this.reach || 0) }; }
  hit(dir, game, hard) { if (!this.live) return false; if (this.need && dir !== this.need) { this.wob = 0.3; game.sound.scrape(); return true; } if (!hard && !this.easy && !(this.push > 0)) { this.push = 1; this.wob = 0.35; this.x += dir * 4; game.sound.scrape(); return true; } this.st = 'fall'; this.t = 0; this.x0 = this.x; game.sound.scrape(); return true; }
  update(dt, game) {
    this.t += dt; this.wob = Math.max(0, (this.wob || 0) - dt); if (this.st === 'sit' && !this.wob && Math.abs(game.cat.x - this.x) < 100 && Math.abs(game.cat.y - this.y) < 80 && this.t > 1.7) { this.t = 0; this.wob = 0.32; game.sound.scrape(0.4); } if (this.st !== 'fall') return; const u = Math.min(1, this.t / this.T), [tx, ty] = this.to; this.x = lerp(this.x0, tx, u); const H = this.lift ?? 12; this.y = lerp(this.y0, ty, u * u) - Math.sin(u * Math.PI) * H;
    if (u >= 1) { this.st = 'down'; game.shake(0.3); game.knocked(); this.after?.(game, this); }
  }
  draw(g, cx, cy) { if (this.st === 'gone') return; const w = this.wob > 0 ? Math.round(Math.sin(this.wob * 50)) : 0; const im = this.st === 'down' && this.artDown || this.art, X = Math.round(this.x - this.w / 2) + w - cx, Y = Math.round(this.y - this.h) + (this.sink || 0) - cy, n = this.clipY ? Math.min(this.h, Math.round(this.clipY - cy - Y)) : this.h; if (n > 0) g.drawImage(im, 0, 0, this.w, n, X, Y, this.w, n); }
}
/** Three boxes on top of each other. Paw them, and they sort themselves into stairs. */
export class Tower {
  constructor(x, y, art, level, dir = 1) { Object.assign(this, { x, y, art, level, dir, st: 'up', t: 0, kind: 'tower' }); this.solid = level.solids.find((s) => s.id === 'tower'); }
  get live() { return this.st === 'up'; }
  get box() { return { x: this.x, y: this.y - 66, w: 24, h: 66 }; }
  hit(dir, game) { this.wob = 0.4; game.sound.cardboard(); if (dir !== this.dir) return true; this.st = 'tip'; this.t = 0; this.solid.off = true; return true; }
  pos(k) { if (this.st === 'up') return [this.x, this.y - 22 * k]; if (k === 0) return [this.x, this.y]; const u = this.st === 'down' ? 1 : clamp((this.t - (2 - k) * 0.12) / 0.5, 0, 1); return [lerp(this.x, this.x + 25 * this.dir, Math.min(1, u * 1.6)), lerp(this.y - 22 * k, this.y - 22 * (k - 1), u * u)]; }
  update(dt, game) { this.t += dt; this.wob = Math.max(0, (this.wob || 0) - dt); if (this.st === 'tip' && this.t > 0.64) { this.st = 'down'; const { x, y } = this; this.level.solids.push({ x, y: y - 22, w: 24, h: 22, kind: 'box', snd: 'card', tmp: 1 }, { x: x + 25 * this.dir, y: y - 44, w: 24, h: 44, kind: 'box', snd: 'card', tmp: 1 }); game.sound.cardboard(); game.sound.land(0.6); game.shake(0.3); game.knocked(); const c = game.cat, s = x + 25 * this.dir; if (c.x > s - 5 && c.x < s + 29 && c.y > y - 44) c.y = y - 44; else if (c.x > x - 5 && c.x < x + 29 && c.y > y - 22) c.y = y - 22; } }
  draw(g, cx, cy) { for (let k = 0; k < 3; k++) { const [x, y] = this.pos(k), w = this.wob > 0 ? Math.round(Math.sin(this.wob * 45) * k) : 0; g.drawImage(this.art[k], Math.round(x) + w - 1 - cx, Math.round(y) - 23 - cy); } }
}
export class Door {
  constructor(x, y, h, level) { Object.assign(this, { x, y, h, open: 0, st: 'shut', t: 0, rattle: 0 }); this.solid = level.solids.find((s) => s.id === 'door'); this.solid.off = false; }
  get live() { return this.st === 'shut'; }
  get box() { return { x: this.x - 6, y: this.y - this.h, w: 12, h: this.h }; }
  /** Locked. The handle jumps, and so does the heavy thing on the shelf above it. */
  hit(dir, game) { this.rattle = 0.5; const i = game.level.iron; if (i && i.live) { if ((this.knocks = (this.knocks || 0) + 1) > 2 && i.st === 'sit') i.hit(1, game, true); /* three knocks bring it down by themselves: nobody is kept in the kitchen */ i.wob = 0.8; game.parts.puff(i.x, i.y, 3, { power: 0.5, colors: [C.wall0, C.wall2] }); game.cat.lookT = 0.9; } game.sound.scrape(); game.sound.bong(); return true; }
  go(game) { this.st = 'open'; this.t = 0; this.solid.off = true; game.sound.creakLine(); game.sound.chime(['D6', 'A6'], 0.09); }
  update(dt, game) { this.t += dt; this.rattle = Math.max(0, this.rattle - dt); if (this.st === 'open') this.open = clamp(this.t / 0.5, 0, 1); else if (Math.abs(game.cat.x - this.x) < 12 && game.cat.vx > 20 && this.rattle <= 0) { this.hit(1, game); } }
  draw(g, cx, cy) {
    const u = this.open, w = Math.round(8 + u * 30), x = this.x - cx, y = this.y - this.h - cy, r = this.rattle > 0 ? Math.round(Math.sin(this.rattle * 60)) : 0; g.fillStyle = C.ink; g.fillRect(x - 1, y, w + 2, this.h); g.fillStyle = C.blue1; g.fillRect(x, y, w, this.h - 1); g.fillStyle = C.blue0; g.fillRect(x, y, 1, this.h - 1); g.fillStyle = C.blue2; g.fillRect(x + w - 2, y, 2, this.h - 1);
    if (w > 20) { g.fillStyle = C.blue2; for (const [a, b] of [[6, 22], [34, 22]]) { g.fillRect(x + 6, y + a, w - 14, b); g.fillStyle = C.blue0; g.fillRect(x + 7, y + a + 1, w - 15, b - 1); g.fillStyle = C.blue1; g.fillRect(x + 7, y + a + 1, w - 16, b - 2); g.fillStyle = C.blue2; } }
    const hy = y + 26 + (u > 0 || this.st === 'open' ? 5 : 0) + r; g.fillStyle = C.ink; g.fillRect(x - 8, hy - 1, 11, 5); g.fillStyle = C.brass1; g.fillRect(x - 7, hy, 9, 3); g.fillStyle = C.brass0; g.fillRect(x - 7, hy, 9, 1);
  }
}
const M = { r: C.tinR, R: C.tinR2, t: C.tin1, T: C.tin2, D: C.tin3, y: C.brass0, Y: C.brass1, e: C.ink, w: C.wall0, g: C.leaf1, G: C.leaf2, k: C.curt0 };
const MOUSE = { a: ['y.......kk.....', '.y.....krrk....', 'yYy.tttrrrtt...', '.Y.tttttttttt..', '..ttTTttttettt.', 'k.tTTTTTttttttk', '.kDDDDDDDDDDD..', '...ww.....ww...'], b: ['..y.....kk.....', '..y....krrk....', 'yYy.tttrrrtt...', '.Y.tttttttttt..', 'k.ttTTttttettt.', '.ktTTTTTttttttk', '..DDDDDDDDDDD..', '...ww.....ww...'], up: ['...ww.....ww...', '..DDDDDDDDDDD..', 'k.tTTTTTttttttk', '.kttTTttttettt.', '...tttttttttt..', '.Y..tttrrrtt...', 'yYy....krrk....'], up2: ['..ww.....ww....', '..DDDDDDDDDDD..', '.ktTTTTTttttttk', 'k.ttTTttttettt.', '...tttttttttt..', '.Y..tttrrrtt...', 'yYy....krrk....'] };
export const mouseArt = () => bakeFrames(MOUSE, M, C.ink);
/** A clockwork mouse. Tick, tick, tick: then it runs. A paw puts it on its back, where it goes on running. */
export class Mouse {
  constructor(a, b, y, art) { Object.assign(this, { a, b, y, x: (a + b) / 2, art, st: 'wait', t: Math.random(), face: -1, kind: 'mouse', w: 14, h: 9 }); }
  get live() { return this.st !== 'flip'; }
  get box() { return { x: this.x - 7, y: this.y - 9, w: 14, h: 9 }; }
  hit(dir, game) { if (!this.live) return false; this.st = 'flip'; this.t = 0; this.vy = -120; this.vx = dir * 60; this.py = this.y; game.sound.bong(); game.sound.crash(0.3); game.met('mouse'); game.knocked(); return true; }
  update(dt, game) {
    this.t += dt; const c = game.cat; if (this.st === 'wait' && this.t > 1.5) { this.st = 'tick'; this.t = 0; this.face = Math.abs(c.x - this.x) < 90 ? Math.sign(c.x - this.x) || 1 : this.x < (this.a + this.b) / 2 ? 1 : -1; }
    else if (this.st === 'tick') { const k = Math.floor(this.t * 7); if (k !== this.k) { this.k = k; if (Math.abs(c.x - this.x) < 180) game.sound.wiggle(k % 2); } if (this.t > 0.6) { this.st = 'run'; this.t = 0; } }
    else if (this.st === 'run') { this.x += this.face * 88 * dt; if (this.x < this.a || this.x > this.b || this.t > 1.1) { this.x = clamp(this.x, this.a, this.b); this.st = 'wait'; this.t = 0; } }
    else if (this.st === 'flip') { if (this.vy !== 0) { this.vy += 600 * dt; this.y += this.vy * dt; this.x = clamp(this.x + this.vx * dt, this.a - 10, this.b + 10); if (this.y >= this.py) { this.y = this.py; this.vy = 0; } } return; }
    const B = this.box, q = c.box; if (c.state === 'free' && q.x < B.x + B.w && q.x + q.w > B.x && q.y < B.y + B.h && q.y + q.h > B.y) { if (c.pounce > 0 || (c.vy > 30 && !c.onGround)) { this.hit(c.face, game); c.bounceOff(); game.stop(0.05); game.sound.smack(); } else if (this.st === 'run') { if (game.lose('bonk', Math.sign(c.x - this.x) || 1, { bits: 0 })) { this.st = 'wait'; this.t = 0; } } else if (c.onGround && c.invul <= 0) { c.shove(Math.sign(c.x - this.x) || 1); game.sound.scrape(); } }
  }
  draw(g, cx, cy) { const f = this.art[this.st === 'flip' ? (Math.floor(this.T = (this.T || 0) + 0.2) % 2 ? 'up' : 'up2') : this.st === 'wait' ? 'a' : Math.floor(this.t * 16) % 2 ? 'a' : 'b'], j = this.st === 'tick' ? Math.round(Math.sin(this.t * 60)) : 0; g.drawImage(this.face > 0 ? f.r : f.l, Math.round(this.x) - 8 + j - cx, Math.round(this.y) - f.h + 1 - cy); }
}
const FROG = { sit: ['.....gg...', '....gwegg.', 'y...ggggg.', 'yYggggggr.', 'yGGgggrr..', '.GGGgggg..', 'GGgG..gg..'], peck: ['..........', '.....gg...', '....gwegg.', 'yYyGgggggg', 'yGGGggggr.', 'GGGGggrr..', 'GGGG..ggg.'], up: ['.....ggg..', '....gwegg.', '...gggggg.', '..Ggggrr..', '.GGgg.g...', 'GG....g...', 'G.....g...', 'G.........'], down: ['G....ggg..', 'GG..gwegg.', '.GGggggg..', '..Ggggrr..', '.....gg...', '......gg..'] };
export const frogArt = () => { const F = {}; for (const [k, r] of Object.entries(FROG)) F[k] = r.map((s) => [...s].reverse().join('')); return bakeFrames(F, M, C.ink); };
/** Wind-up frogs. They hop out of the way, all at once, in every direction. */
export class Frogs {
  constructor(xs, y, a, b, art) { this.y = y; this.a = a; this.b = b; this.art = art; this.kind = null; this.all = xs.map((x, i) => ({ x, y, vx: 0, vy: 0, t: i * 0.7, n: 0, f: i % 2 ? 1 : -1 })); }
  update(dt, game) {
    const c = game.cat, by = Math.abs(c.y - this.y) < 40; for (const o of this.all) { o.t += dt; const d = o.x - c.x, scared = by && Math.abs(d) < 34 && Math.abs(c.vx) > 30;
      if (o.y >= this.y) { if (scared && o.t > 0.12) o.n = 3; if (o.n > 0 && o.t > 0.16 || o.t > 2.2 + (o.x % 7) * 0.3) { if (o.n > 0) { o.n--; o.f = d > 0 ? 1 : -1; } else if ((o.x * 3) % 5 < 2) o.f = -o.f; if (o.x > this.b - 8) o.f = -1; if (o.x < this.a + 8) o.f = 1; o.vx = o.f * (o.n ? 74 : 30); o.vy = -(o.n ? 128 : 80); o.t = 0; if (Math.abs(d) < 150) game.sound.wiggle(o.n % 2); if (scared) game.met('frog'); } else o.vx = 0; }
      o.vy += 560 * dt; o.y += o.vy * dt; o.x = clamp(o.x + o.vx * dt, this.a, this.b); if (o.y > this.y) { o.y = this.y; if (o.vy > 40) o.t = 0; o.vy = 0; } }
  }
  draw(g, cx, cy) { for (const o of this.all) { const f = this.art[o.y < this.y - 1 ? (o.vy < 0 ? 'up' : 'down') : o.t % 1.7 > 1.5 ? 'peck' : 'sit']; g.drawImage(o.f > 0 ? f.r : f.l, Math.round(o.x) - 5 - cx, Math.round(o.y) - f.h + 1 - cy); } }
}
/** It has waited years for somebody to come close. */
export class JackBox {
  constructor(x, y) { Object.assign(this, { x, y, st: 'shut', t: 0, kind: 'jack', cool: 0 }); }
  get live() { return this.st === 'out'; }
  get box() { return { x: this.x - 8, y: this.y - 34, w: 16, h: 34 }; }
  hit(dir, game) { this.st = 'shut'; this.cool = 6; game.sound.cardboard(); game.sound.bong(); game.met('jack'); return true; }
  update(dt, game) {
    this.t += dt; this.cool = Math.max(0, this.cool - dt); const c = game.cat;
    if (this.st === 'shut' && this.cool <= 0 && Math.abs(c.x - this.x) < 26 && Math.abs(c.y - this.y) < 30 && c.onGround && game.state === 'play') { this.st = 'out'; this.t = 0; game.sound.boing(true); game.sound.cat('yowl', 0.6); c.vy = -230; c.vx = Math.sign(c.x - this.x || -1) * 62; c.frightT = 0.9; game.stop(0.06); c.onGround = false; c.plat = null; c.shoveT = 0.35; game.setFace({ eyes: 'wide', ears: 'plane', mouth: 'o' }, 0.8); game.sq.hit(0.7, 1.35); game.met('jack'); }
    if (this.st === 'out' && this.t > 7) { this.st = 'shut'; this.cool = 5; }
  }
  draw(g, cx, cy) {
    const x = Math.round(this.x) - cx, y = Math.round(this.y) - cy, R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
    if (this.st === 'out') { const s = Math.sin(this.t * 13) * 7 * Math.exp(-this.t * 1.1) + Math.sin(this.t * 2) * 1.5, n = 7; for (let i = 0; i < n; i++) { const q = Math.round((s * i) / n), w = i % 2 ? 7 : 5; R(C.ink, q - 4, -16 - i * 2, 9, 3); R(i % 2 ? C.zinc1 : C.zinc3, q - (w >> 1), -15 - i * 2, w, 1); } const q = Math.round(s), k = -31; R(C.ink, q - 6, k - 7, 13, 13); R(C.ink, q - 8, k - 11, 4, 5); R(C.ink, q + 5, k - 11, 4, 5); R(C.potLem, q - 7, k - 10, 2, 3); R(C.potLem, q + 6, k - 10, 2, 3); R(C.curt1, q - 5, k - 9, 5, 4); R(C.blue2, q + 1, k - 9, 5, 4); R(C.wall0, q - 5, k - 5, 11, 10); R(C.wall2, q + 4, k - 5, 2, 10); R(C.ink, q - 3, k - 3, 2, 3); R(C.ink, q + 2, k - 3, 2, 3); R(C.tinR, q - 1, k - 1, 3, 3); R(C.ink, q - 3, k + 2, 7, 1); R(C.ink, q - 3, k + 1, 1, 1); R(C.ink, q + 3, k + 1, 1, 1); }
    const j = this.st === 'shut' && this.cool <= 0 && Math.floor(this.t * 9) % 14 === 0 ? 1 : 0; R(C.ink, -9, -16, 18, 16); R(C.curt1, -8, -15, 16, 14); for (let i = 0; i < 4; i++) R(C.potLem, -8 + i * 4, -15 + (i % 2) * 7, 4, 7); R(C.curt2, 6, -15, 2, 14); R(C.ink, 9, -9, 4, 2); R(C.brass1, 12, -11, 2, 3); if (this.st === 'shut') { R(C.ink, -10, -19 - j, 20, 4); R(C.curt0, -9, -18 - j, 18, 2); } else { R(C.ink, 7, -24, 4, 9); R(C.curt0, 8, -23, 2, 7); }
  }
}
/** A bucket on a string from the rafters. Over the edge it goes; a moment later the string winds it up again. */
export class Bucket {
  constructor(x, y, dir, floor, art) { Object.assign(this, { x, y, x0: x, y0: y, dir, floor, art, st: 'sit', t: 0, kind: 'bucket', w: 24, h: 20 }); }
  get live() { return this.st === 'sit'; }
  get box() { return { x: this.x - 11, y: this.y - 19, w: 22, h: 19 }; }
  hit(dir, game) { if (!this.live) return false; if (dir !== this.dir) { this.wob = 0.35; game.sound.bong(); return true; } this.st = 'fall'; this.t = 0; this.vy = -60; game.sound.scrape(); return true; }
  update(dt, game) {
    this.t += dt; this.wob = Math.max(0, (this.wob || 0) - dt); const b = game.level.boss;
    if (this.st === 'fall') {
      this.vy += 800 * dt; this.y += this.vy * dt; this.x = this.x0 + this.dir * Math.min(24, this.t * 110);
      if (b && b.live && Math.abs(b.x - this.x) < 25 && this.y > b.y - b.tall - 2 && this.y < b.y - 6 && b.onHead(game)) { this.st = 'worn'; this.t = 0; return; }
      if (this.y >= this.floor) { this.y = this.floor; this.st = 'down'; this.t = 0; game.sound.bong(); game.sound.crash(0.4); game.shake(0.25); game.knocked(); }
    } else if (this.st === 'worn') { this.x = b.x; this.y = b.y - 40; if (b.st !== 'blind') { this.st = 'down'; this.t = 1; } }
    else if (this.st === 'down' && this.t > 2) { this.st = 'up'; this.t = 0; this.fx = this.x; this.fy = this.y; }
    else if (this.st === 'up') { const u = Math.min(1, this.t / 3.4); this.x = lerp(this.fx, this.x0, u * u); this.y = lerp(this.fy, this.y0, u) - Math.sin(u * Math.PI) * 10; if (Math.floor(this.t * 9) !== this.k) { this.k = Math.floor(this.t * 9); if (Math.abs(game.cat.x - this.x) < 170) game.sound.wiggle(this.k % 2); } if (u >= 1) { this.x = this.x0; this.y = this.y0; this.st = 'sit'; } }
  }
  draw(g, cx, cy) {
    const x = Math.round(this.x + (this.wob > 0 ? Math.sin(this.wob * 50) * 1.4 : 0)) - cx, y = Math.round(this.y) - cy, top = 84 - cy; if (this.st !== 'worn') { g.fillStyle = C.wall4; const sx = Math.round(this.x0) - cx, n = Math.max(1, y - 18 - top); for (let j = 0; j < n; j += 1) g.fillRect(Math.round(lerp(sx, x, j / n)), top + j, 1, 1); g.drawImage(this.art, x - 12, y - 19); }
  }
}
/** Under the floor there is another house. Its family is at breakfast, on the things that went missing. */
export class MouseFamily {
  constructor(x, y) { Object.assign(this, { x, y, t: 0, stare: 0 }); }
  update(dt, game) { this.t += dt; const near = Math.abs(game.cat.x - this.x) < 66 && Math.abs(game.cat.y - this.y) < 30; if (near && !this.was) { game.sound.cat('mrrp', 0.4); game.met('mice'); } this.was = near; this.stare = clamp(this.stare + (near ? 5 : -1.5) * dt, 0, 1); }
  draw(g, cx, cy) {
    const X = Math.round(this.x) - cx, Y = Math.round(this.y) - cy, R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(X + a, Y + b, w, h); }, still = this.stare > 0.4;
    R(C.curt2, -40, -1, 82, 1); for (let i = 0; i < 20; i++) R(i % 2 ? C.curt0 : C.lem1, -39 + i * 4, -1, 2, 1); // a sock for a carpet
    R(C.ink, -13, -10, 27, 4); R(C.potLem, -12, -9, 25, 2); R(C.potLem2, -12, -8, 25, 1); R(C.ink, -2, -6, 5, 6); R(C.brass2, -1, -6, 3, 5); // a cotton reel and a coin
    R(C.wall0, -6, -12, 3, 2); R(C.tinR, 4, -12, 4, 2); R(C.wall0, 5, -13, 2, 1); if (!still) { const k = Math.floor(this.t * 2) % 3; R(C.wall1, -5 + (k % 2), -15 - k, 1, 1); }
    for (const [a, h, f, c] of [[-20, 11, 1, C.pig1], [18, 10, -1, C.pig0], [27, 7, -1, C.pig1]]) { const up = !still && Math.floor(this.t * 3 + a) % 4 === 0 ? 1 : 0, y = -h - up; R(C.ink, a - 3, y - 1, 8, h + up + 1); R(c, a - 2, y + 4, 6, h + up - 4); R(c, a - 2, y, 6, 5); R(C.ink, a - 4, y - 3, 4, 4); R(C.curt0, a - 3, y - 2, 2, 2); R(C.ink, a + 2, y - 3, 4, 4); R(C.curt0, a + 3, y - 2, 2, 2); R(C.ink, a + (still ? 0 : f > 0 ? 2 : -1), y + 2, 1, still ? 2 : 1); if (still) R(C.ink, a + 3, y + 2, 1, 2); R(C.curt1, a + (still ? 1 : f > 0 ? 4 : -2), y + 3, 1, 1); R(C.pig3, a - f * 5, -2, 3, 1); }
    R(C.ink, -41, -20, 13, 20); R(C.blue1, -40, -19, 11, 18); R(C.blue0, -40, -19, 11, 2); R(C.lem0, -39, -9, 9, 3); R(C.curt1, -39, -6, 9, 5); // a matchbox bed
    R(C.ink, 36, -23, 1, 22); R(C.lem0, 33, -27, 7, 4); R(C.brass1, 33, -23, 7, 1); if (still) { R(C.ui || C.wall0, 1, -24, 1, 4); R(C.ui || C.wall0, 1, -19, 1, 1); }
  }
}
// ------------------------------------------------------------------ small still lifes
const mk = (w, h, f) => { const p = new Pix(w, h); f(p); p.outline(BASE.ink); return p.toCanvas(); };
export const ART = {
  iron: () => mk(20, 15, (p) => { p.poly([[2, 13], [17, 13], [17, 11], [12, 7], [4, 7]], C.zinc2); p.rect(2, 11, 16, 1, C.zinc1); p.rect(2, 12, 16, 2, C.zinc4); p.rect(4, 3, 10, 2, C.curt1); p.rect(4, 3, 10, 1, C.curt0); p.rect(4, 5, 2, 3, C.zinc3); p.rect(12, 5, 2, 3, C.zinc3); }),
  pan: () => mk(38, 22, (p) => { p.rect(4, 3, 30, 17, C.tin2); p.rect(4, 3, 9, 17, C.tin1); p.rect(6, 3, 3, 17, C.tin0); p.rect(28, 3, 6, 17, C.tin3); p.rect(2, 2, 34, 2, C.tin0); p.rect(2, 4, 34, 1, C.tin3); p.rect(1, 7, 3, 5, C.tin3); p.rect(34, 7, 3, 5, C.tin3); for (const [x, y] of [[12, 9], [20, 13], [25, 8], [15, 15]]) p.rect(x, y, 2, 2, C.wall0); }),
  duck: () => mk(30, 24, (p) => { p.ellipse(13, 17, 11, 6, C.duck); p.disc(20, 9, 6, C.duck); p.rect(3, 19, 19, 3, C.duck2); p.ellipse(11, 16, 6, 3, C.duck2); p.ellipse(11, 15, 5.5, 2.4, C.duck); p.rect(24, 9, 5, 2, C.duckB); p.rect(24, 11, 4, 1, C.curt2); p.rect(21, 6, 2, 3, C.ink); p.set(21, 6, C.wall0); p.poly([[1, 9], [5, 13], [3, 16]], C.duck); p.rect(16, 5, 3, 1, C.wall0); }),
  bucket: () => mk(24, 20, (p) => { p.poly([[2, 4], [21, 4], [18, 18], [5, 18]], C.zinc2); p.poly([[2, 4], [8, 4], [9, 18], [5, 18]], C.zinc1); p.rect(1, 2, 22, 3, C.zinc0); p.rect(1, 4, 22, 1, C.zinc3); p.rect(5, 9, 14, 1, C.zinc3); p.rect(16, 5, 2, 13, C.zinc3); }),
  books: () => mk(26, 19, (p) => { [[C.curt1, C.curt2, 22, 1], [C.blue2, C.blue3, 20, 3], [C.leaf1, C.leaf2, 23, 0]].forEach(([a, b, w, o], i) => { const y = 1 + i * 6; p.rect(1 + o, y, w, 5, a); p.rect(1 + o, y + 4, w, 1, b); p.rect(w + o - 1, y + 1, 2, 3, C.wall0); p.rect(4 + o, y, 2, 5, b); }); }),
  box: (k) => mk(26, 24, (p) => { p.rect(1, 1, 24, 22, C.card1); p.rect(1, 1, 24, 2, C.card0); p.rect(21, 3, 4, 20, C.card2); p.rect(1, 21, 24, 2, C.card2); p.rect(10, 1, 5, 7, C.tape); if (k === 0) { p.rect(5, 13, 9, 1, C.card3); p.rect(5, 16, 6, 1, C.card3); } else if (k === 1) for (const [a, b] of [[6, 13], [8, 13], [5, 15], [6, 16], [7, 16], [8, 15], [9, 14], [5, 14]]) p.set(a, b, C.tinR); else { p.rect(6, 12, 1, 7, C.card3); p.rect(5, 13, 3, 1, C.card3); p.rect(11, 12, 1, 7, C.card3); p.rect(10, 13, 3, 1, C.card3); } }),
};
