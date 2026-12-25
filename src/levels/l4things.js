// Who rides the ten to six: ducks who know the line, luggage that does not, a tea trolley, a ball of wool, and the evening paper.
import { Pix, clamp, lerp } from 'kit/pix.js';
import { bakeFrames } from 'kit/life.js';
import { PAL as C } from '../pal/l4.js';
import { ROOF, FLOOR } from './l4art.js';
const lazy = (f) => { let v; return () => v || (v = f()); };

// ------------------------------------------------------------------ ducks. They duck.
const DUCK = {
  a: ['......www..', '.....wwwww.', '.....wwewBB', '.....wwwwbb', 'w....www...', 'ww.wwwwww..', 'wwwsswwwww.', '.wwwssswww.', '.swwwwwwws.', '..sswwwss..', '....f.f....', '....ff.ff..'],
  b: ['...........', '......www..', '.....wwwww.', '.....wwewBB', '.....wwwwbb', 'w....www...', 'wwwwwwwww..', 'wwwsswwwww.', '.wwwssswww.', '.sswwwwss..', '....f.f....', '....ff.ff..'],
  down: ['...............', 'w..............', 'ww.wwwwww......', 'wwwsswwwwwwww..', '.wwwssswwwwewBB', '.sswwwwwswwwwbb'],
  fly: ['..ww.......', '..www.www..', '..wwwwwwww.', '...wwwwewBB', '...wwwwwwbb', 'w..wwwww...', 'wwwwwwwww..', '.wwwwwwww..', '..swwwws...', '....f..f...'],
};
const duckArt = lazy(() => bakeFrames(DUCK, { w: C.duc0, s: C.duc1, e: C.ink, B: C.bill, b: C.sun2, f: C.bill }, C.ink));
export class Duck {
  constructor(x, y, i = 0, o = {}) { Object.assign(this, { x, y, y0: y, x0: x, i, st: 'sit', t: i * 0.37, face: i % 3 === 1 ? -1 : 1, kind: 'duck', follow: false, a: x - 200, b: x + 200 }, o); }
  get live() { return this.st === 'sit'; } get box() { return { x: this.x - 6, y: this.y - 12, w: 12, h: 12 }; }
  hit(dir, game) { if (this.st !== 'sit') return false; this.st = 'fly'; this.t = 0; this.vx = dir * 40; this.vy = -150; this.face = dir; game.sound.quack(1.2); game.sound.wings(0.6); game.met('duck'); return true; }
  update(dt, game) {
    this.t += dt; const L = game.level, c = game.cat, warn = L.soon(this.x) && (L.ev.st !== 'warn' || L.ev.t > 0.35 + this.i * 0.13);
    if (this.st === 'fly') { this.vy += 520 * dt; this.x = clamp(this.x + this.vx * dt, this.a, this.b); this.y += this.vy * dt; if (this.vy > 0 && this.y >= this.y0) { this.y = this.y0; this.st = 'sit'; this.t = 0; game.sound.quack(0.5, 0.8); } return; }
    if (warn && this.st === 'sit') { this.st = 'down'; this.t = 0; this.ducked = true; if (this.i % 2 === 0) game.sound.quack(0.5, 1.1); game.met('duck'); }
    else if (this.st === 'down' && !warn && this.t > 0.3 + this.i * 0.16) { this.st = 'sit'; this.t = 0; if (this.ducked) this.follow = true; if (this.i === 0) game.sound.quack(0.7, 1); }
    // once they have seen how well you duck, they come along
    if (this.follow && this.st === 'sit' && game.state === 'play' && Math.abs(c.y - this.y0) < 50 && c.x > this.a - 60 && c.x < this.b + 60) { const to = clamp(c.x - c.face * 0 - 24 - this.i * 15, this.a, this.b), d = to - this.x; if (Math.abs(d) > 5) { this.x += Math.sign(d) * Math.min(74, Math.abs(d) * 4) * dt; this.face = Math.sign(d); this.wad = true; if (Math.floor(this.t * 7) !== this.k) { this.k = Math.floor(this.t * 7); if (this.k % 2 && this.i === 0) game.sound.paw('metal'); } } else { this.wad = false; this.face = 1; } } else this.wad = false;
  }
  draw(g, cx, cy) { const a = duckArt(), f = this.st === 'down' ? a.down : this.st === 'fly' ? a.fly : this.wad ? (Math.floor(this.t * 9) % 2 ? a.a : a.b) : this.t % 5 > 4.6 ? a.b : a.a, x = Math.round(this.x) - (f.w >> 1) - cx, y = Math.round(this.y) - f.h + 1 - cy; g.drawImage(this.face > 0 ? f.r : f.l, x, y); }
}

// ------------------------------------------------------------------ somebody's suitcase
const caseArt = lazy(() => [[C.mag1, C.mag2, C.mag0], [C.zinc2, C.zinc3, C.zinc1], [C.lav1, C.lav2, C.lav0]].map(([a, b, l]) => { const p = new Pix(26, 21); p.rect(2, 5, 22, 14, a); p.rect(2, 5, 22, 2, l); p.rect(2, 16, 22, 3, b); p.rect(6, 5, 2, 14, b); p.rect(18, 5, 2, 14, b); p.rect(10, 2, 6, 1, b); p.rect(9, 2, 1, 3, b); p.rect(16, 2, 1, 3, b); p.rect(11, 9, 4, 4, C.sun1); p.rect(20, 9, 3, 3, C.cv0); p.rect(3, 12, 3, 3, C.sun1); p.outline(C.ink); return p.toCanvas(); }));
export class Case {
  constructor(x, k, min) { Object.assign(this, { x, y: ROOF, k, min, vx: -60, vy: 0, t: 0, st: 'slide', kind: 'case', w: 22 }); }
  get live() { return this.st === 'slide'; } get box() { return { x: this.x - 10, y: this.y - 14, w: 20, h: 14 }; }
  hit(dir, game) { if (!this.live) return false; this.st = 'gone'; game.sound.crash(0.5); game.sound.flap(1.4); game.shake(0.3); game.met('case'); const cs = [C.cloth0, C.clothMag, C.clothMint, C.clothLem, C.clothSky]; for (let i = 0; i < 10; i++) game.level.wash.push({ x: this.x, y: this.y - 8, vx: -60 - Math.random() * 130, vy: -50 - Math.random() * 90, t: 0, c: cs[i % 5], k: i % 3 }); return true; }
  update(dt, game) {
    this.t += dt; if (this.st === 'gone') return; const c = game.cat; this.vx += (-138 - this.vx) * 3 * dt; this.x += this.vx * dt; if (Math.floor(this.t * 9) !== this.q) { this.q = Math.floor(this.t * 9); if (Math.abs(c.x - this.x) < 200) game.sound.scrape(); }
    if (this.x < this.min) { this.vy += 700 * dt; this.y += this.vy * dt; if (this.y > 260) this.st = 'gone'; return; }
    const B = this.box, q = c.box; if (c.state === 'free' && q.x < B.x + B.w && q.x + q.w > B.x && q.y < B.y + B.h && q.y + q.h > B.y) { if (c.pounce > 0 || (c.vy > 30 && c.y < this.y - 6 && !c.onGround)) { this.hit(c.face, game); c.bounceOff(230); } else if (c.invul <= 0) { game.lose('bonk', -1, { bits: 0 }); this.vx = 20; } }
  }
  draw(g, cx, cy) { if (this.st === 'gone') return; const h = Math.floor(this.t * 9) % 2; g.drawImage(caseArt()[this.k % 3], Math.round(this.x) - 13 - cx, Math.round(this.y) - 20 - h + 1 - cy); }
}

// ------------------------------------------------------------------ the evening paper, delivered to the face
const paperArt = lazy(() => [0, 1].map((k) => { const p = new Pix(22, 18); p.poly(k ? [[2, 4], [19, 1], [20, 13], [4, 16]] : [[1, 2], [18, 4], [20, 15], [3, 12]], C.cv0); for (let i = 0; i < 4; i++) p.line(5, 6 + i * 2 + (k ? 0 : -1), 16, 5 + i * 2 + (k ? -1 : 1), i ? C.cv2 : C.mag1); p.outline(C.ink); return p.toCanvas(); }));
export class Paper {
  constructor(x, y) { Object.assign(this, { x, y, t: 0, st: 'fly', late: true, kind: 'paper' }); }
  update(dt, game) {
    this.t += dt; const c = game.cat; if (this.st === 'fly') { this.x -= 168 * dt; this.y += Math.sin(this.t * 6) * 26 * dt; if (Math.abs(c.x + 6 * c.face - this.x) < 9 && Math.abs(c.y - 14 - this.y) < 11 && !c.low && game.state === 'play' && c.state === 'free') { this.st = 'face'; this.t = 0; game.sound.flap(1); game.sound.cat('ask', 0.8); game.met('paper'); } }
    else if (this.st === 'face') { this.x = c.x; this.y = c.y; if (this.t > 2.6 || c.swatT > 0 || c.meowT > 0.4 || game.state !== 'play') { this.st = 'fly'; this.t = 9; this.x = c.x - 14; this.y = c.y - 20; game.sound.flap(0.7); if (this.t === 9) game.sound.cat('huff', 0.7); } }
  }
  draw(g, cx, cy, game) { const im = paperArt()[Math.floor(this.t * 8) % 2], c = game.cat; if (this.st === 'face') g.drawImage(im, Math.round(c.x) + c.face * 8 - 11 - cx, Math.round(c.y) - (c.low ? 17 : 25) - cy); else g.drawImage(im, Math.round(this.x) - 11 - cx, Math.round(this.y) - 9 - cy); }
}

// ------------------------------------------------------------------ the tea trolley
const trolleyArt = lazy(() => { const p = new Pix(40, 34); for (const y of [8, 19]) { p.rect(3, y, 33, 3, C.zinc1); p.rect(3, y, 33, 1, C.zinc0); p.rect(3, y + 2, 33, 1, C.zinc3); } for (const x of [4, 33]) { p.rect(x, 5, 2, 23, C.zinc2); p.rect(x + 1, 5, 1, 23, C.zinc3); } p.rect(33, 4, 5, 2, C.zinc2); for (const x of [8, 30]) { p.disc(x, 29, 3, C.tr3); p.disc(x, 29, 1, C.zinc1); } p.disc(12, 15, 3.6, C.sun1); p.rect(10, 11, 5, 2, C.sun2); p.rect(16, 14, 3, 1, C.sun1); for (const x of [21, 27]) { p.rect(x, 15, 5, 4, C.cv0); p.rect(x, 15, 5, 1, C.mag1); } return p.outline(C.ink).toCanvas(); });
export class Trolley {
  constructor(x, a, b) { Object.assign(this, { x, x0: (a + b) / 2, r: (b - a) / 2, t: 1.2, st: 'roll', kind: 'trolley', vx: 0, dx: 0, w: 32 }); this.plat = { x: x - 16, y: FLOOR - 23, w: 32, kind: 'trolley', snd: 'metal', vx: 0.001, dx: 0, nograb: true }; }
  get live() { return this.st === 'roll'; } get box() { return { x: this.x - 16, y: FLOOR - 21, w: 32, h: 21 }; }
  hit(dir, game) { game.sound.bong(); this.wob = 0.4; return true; }
  update(dt, game) {
    const c = game.cat, old = this.x; this.wob = Math.max(0, (this.wob || 0) - dt); if (this.st === 'roll') { this.t += dt; this.x = this.x0 + Math.sin(this.t * 0.8) * this.r; if (Math.floor(this.x / 7) !== this.k && Math.abs(c.x - this.x) < 170 && c.y > ROOF + 10) { this.k = Math.floor(this.x / 7); if (this.k % 3 === 0) game.sound.paw('metal'); } }
    this.dx = this.x - old; this.vx = this.dx / dt; this.plat.x = this.x - 16; this.plat.dx = this.dx; this.plat.vx = this.vx || 0.001;
    const B = this.box, q = c.box; if (c.state === 'free' && c.y > B.y + 3 && q.x < B.x + B.w && q.x + q.w > B.x && q.y < B.y + B.h) { const s = Math.sign(c.x - this.x) || 1; if (this.st === 'roll' && this.vx * s > 24 && c.invul <= 0) { game.lose('bonk', s, { bits: 0 }); game.sound.bong(); } else { c.x = this.x + s * (16 + 5.2); if (c.vx * s < 0) c.vx = 0; } }
  }
  draw(g, cx, cy) { const j = this.wob ? Math.round(Math.sin(this.wob * 60)) : 0, x = Math.round(this.x) - 20 - cx + j, y = FLOOR - 32 - cy; g.drawImage(trolleyArt(), x, y); if (this.st === 'tied') { for (let i = 0; i < 22; i++) { g.fillStyle = i % 3 ? C.mag1 : C.mag0; const u = i / 21; g.fillRect(x + 3 + Math.round(u * 32), y + 9 + ((i * 7) % 19), 5, 1); g.fillRect(x + 4 + ((i * 11) % 30), y + 9 + Math.round(u * 18), 1, 4); } } }
}
/** Wool. It goes where wool goes. */
export class Wool {
  constructor(x, trolley) { Object.assign(this, { x, x0: x - 12, y: FLOOR, vx: 0, t: 0, st: 'rest', kind: 'wool', trolley, r: 5 }); }
  get live() { return this.st !== 'spent'; } get box() { return { x: this.x - 6, y: FLOOR - 11, w: 12, h: 11 }; }
  hit(dir, game) { if (!this.live) return false; this.vx = dir * 190; this.st = 'roll'; game.sound.paw('cloth'); game.sound.cat('mrrp', 0.5); game.met('wool'); return true; }
  update(dt, game) {
    this.t += dt; if (this.st !== 'roll') return; this.x += this.vx * dt; this.vx *= 1 - 0.45 * dt; this.t += Math.abs(this.vx) * dt * 0.1; const T = this.trolley; if (this.x < this.x0 - 30) { this.x = this.x0 - 30; this.vx *= -0.6; } this.r = Math.max(3, 5 - (this.x - this.x0) / 110);
    if (T.st === 'roll' && this.x > this.x0 + 10 && Math.abs(this.x - T.x) < 20) { this.st = 'spent'; T.st = 'tied'; T.wob = 0.8; this.x = T.x - 14; game.sound.boing(false); game.sound.bong(); game.shake(0.35); game.knocked(this); } else if (Math.abs(this.vx) < 12 || this.x > T.x0 + T.r + 60) { this.vx = 0; this.st = 'rest'; }
  }
  draw(g, cx, cy) { const y = FLOOR - cy; if (this.x > this.x0 + 6 || this.st === 'spent') for (let x = Math.round(this.x0); x < this.x; x++) { g.fillStyle = x % 4 ? C.mag1 : C.mag2; g.fillRect(x - cx, y - 1 - (Math.sin(x * 0.13) > 0.5 ? 1 : 0), 1, 1); } g.fillStyle = C.mag1; g.fillRect(Math.round(this.x0) - cx, y - 17, 1, 16); if (this.st === 'spent') return; const x = Math.round(this.x) - cx, r = Math.round(this.r); g.fillStyle = C.ink; g.fillRect(x - r, y - r * 2, r * 2 + 1, r * 2); g.fillRect(x - r + 1, y - r * 2 - 1, r * 2 - 1, r * 2 + 2); g.fillStyle = C.mag1; g.fillRect(x - r + 1, y - r * 2, r * 2 - 1, r * 2); g.fillStyle = C.mag0; const k = Math.floor(this.t * 5) % 4; for (let i = 0; i < 3; i++) g.fillRect(x - r + 2 + ((i * 3 + k) % (r * 2 - 2)), y - r * 2 + 1 + i * 2, 3, 1); g.fillStyle = C.mag2; g.fillRect(x - r + 2, y - 2, r * 2 - 3, 1); }
}

// ------------------------------------------------------------------ how the cat gets back: hooked up with the mail
export function hook(g, x, y, open) { x = Math.round(x); y = Math.round(y); g.fillStyle = C.ink; g.fillRect(x - 2, y - 200, 5, 186); g.fillRect(x - 16, y - 17, 33, 7); g.fillStyle = C.sun1; g.fillRect(x - 1, y - 200, 3, 185); g.fillRect(x - 15, y - 16, 31, 5); g.fillStyle = C.sun2; g.fillRect(x + 1, y - 200, 1, 185); g.fillRect(x - 15, y - 12, 31, 1); if (!open) { g.fillStyle = C.ink; g.fillRect(x - 3, y - 12, 7, 11); g.fillStyle = C.cv0; g.fillRect(x - 2, y - 11, 5, 9); } }
export { lerp };
