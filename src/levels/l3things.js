// Who is at the market: the seller (who looks for you), the customers (who hide you without knowing), a basket on a stick,
// crabs with opinions, an octopus nobody has noticed.
import { Pix, clamp, lerp } from 'kit/pix.js';
import { PAL as C } from '../pal/l3.js';
import { GY, clothArt } from './l3art.js';

// ------------------------------------------------------------------ people. A cat comes up to their shins.
const person = (o) => { // feet at (30, 108); four steps; faces right
  const make = (k) => {
    const p = new Pix(60, 112), F = 108, b = k % 2 ? 0 : 1, up = -b, X = 30, sk = o.skin || C.skin0, s2 = o.skin2 || C.skin1, st = [6, 1, -6, 1][k], st2 = -st;
    if (o.skirt) { p.poly([[X - 8, 52 + up], [X + 9, 52 + up], [X + 15 + (st > 3 ? 1 : 0), F - 3], [X - 15 - (st < -3 ? 1 : 0), F - 3]], o.a); for (const [q, w] of [[-9, 2], [-2, 2], [5, 3], [11, 2]]) p.poly([[X + q * 0.6, 56], [X + q * 0.6 + 1, 56], [X + q + w, F - 3], [X + q, F - 3]], o.b); p.rect(X - 15, F - 8, 31, 2, o.trim || o.b); for (const q of [st, st2]) p.rect(X + Math.round(q * 0.7) - 3, F - 3, 8, 3, o.shoe || C.dark2); }
    else { for (const [q, c] of [[st2, o.b2 || o.b], [st, o.a2 || o.b]]) { p.poly([[X - 5, 60], [X + 5, 60], [X + 4 + q, F - 3], [X - 4 + q, F - 3]], c); p.rect(X + q - 4, F - 4, 11, 4, o.shoe || C.dark2); p.rect(X + q - 4, F - 4, 11, 1, C.dark1); } p.poly([[X - 9, 34 + up], [X + 9, 34 + up], [X + 12, o.coat || 66], [X - 12, o.coat || 66]], o.a); if (o.coat) { p.poly([[X + 5, 40], [X + 9, 40], [X + 12, o.coat], [X + 4, o.coat]], o.b); p.rect(X + 1, 40, 1, o.coat - 42, o.b); } }
    p.poly([[X - 10, 33 + up], [X - 6, 28 + up], [X + 6, 28 + up], [X + 10, 33 + up], [X + 10, 56 + up], [X - 9, 56 + up]], o.top || o.a); p.poly([[X + 5, 30 + up], [X + 10, 33 + up], [X + 10, 56 + up], [X + 6, 56 + up]], o.top2 || o.b); if (o.stripe) for (let y = 33; y < 55; y += 5) p.rect(X - 9, y + up, 17, 2, o.stripe); if (o.apron) { p.rect(X - 4, 42 + up, 13, 40, C.cv0); p.rect(X + 6, 42 + up, 3, 40, C.cv1); }
    const ax = X + 1, sw = o.carry ? 0 : Math.round(st * 0.6); p.poly([[ax - 5, 33 + up], [ax + 2, 33 + up], [ax + 2 + sw, 52 + up], [ax - 4 + sw, 52 + up]], o.arm || o.b); p.rect(ax - 3 + sw, 52 + up, 5, 5, sk); p.rect(ax + sw, 52 + up, 2, 5, s2);
    if (o.basket) { const y = 57 + up, x = ax - 9 + sw; p.rect(x + 1, y - 6, 1, 6, C.wood3); p.rect(x + 16, y - 6, 1, 6, C.wood3); p.rect(x + 2, y - 7, 14, 1, C.wood3); for (let j = 0; j < 10; j++) for (let i = 0; i < 18 - (j >> 2); i++) p.set(x + i, y + j, (i + (j >> 1) * 2) % 4 < 2 ? C.sun2 : C.sun3); p.rect(x - 1, y, 20, 2, C.sun1); if (o.basket === 'fish') { p.poly([[x + 4, y], [x + 8, y], [x + 7, y - 9], [x + 10, y - 13], [x + 3, y - 13], [x + 5, y - 9]], C.fish1); p.rect(x + 5, y - 9, 1, 8, C.fish0); } else { p.disc(x + 5, y - 2, 3, C.leaf1); p.disc(x + 11, y - 2, 3, C.red1); p.disc(x + 14, y - 1, 2, C.sun1); } }
    const hy = 18 + up; p.rect(X - 3, 24 + up, 6, 6, s2); p.ellipse(X, hy, 7, 8, sk); p.rect(X + 6, hy, 3, 3, sk); p.rect(X - 6, hy + 4, 3, 3, s2); p.rect(X + 3, hy - 2, 2, 2, C.ink); p.rect(X + 3, hy + 5, 4, 1, C.red2); p.rect(X + 1, hy + 2, 3, 2, C.mag0);
    if (o.hat === 'scarf') { p.poly([[X - 8, hy + 4], [X - 8, hy - 6], [X - 2, hy - 10], [X + 6, hy - 8], [X + 7, hy - 4], [X - 1, hy - 4], [X - 3, hy + 6], [X - 8, hy + 8]], o.h1); p.rect(X - 6, hy - 6, 3, 2, C.cv0); p.rect(X - 1, hy - 8, 3, 2, C.cv0); p.rect(X - 7, hy + 1, 3, 2, C.cv0); } else if (o.hat === 'cap') { p.poly([[X - 8, hy - 3], [X - 6, hy - 9], [X + 5, hy - 9], [X + 8, hy - 3]], o.h1); p.rect(X + 2, hy - 4, 10, 2, o.h2); p.rect(X - 8, hy - 1, 3, 5, C.dark2); } else if (o.hat === 'big') { p.ellipse(X, hy - 5, 16, 2.6, o.h1); p.ellipse(X, hy - 8, 7, 5, o.h1); p.rect(X - 7, hy - 7, 14, 2, o.h2); p.rect(X - 8, hy - 2, 4, 9, C.dark1); } else { p.ellipse(X - 2, hy - 5, 7, 5, o.h1 || C.dark2); p.disc(X - 8, hy, 4, o.h1 || C.dark2); }
    p.outline(C.ink); return p.toCanvas();
  }; const flip = (c) => { const q = new Pix(1, 1).toCanvas(); q.width = c.width; q.height = c.height; const g = q.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return q; }; const r = [0, 1, 2, 3].map(make); return { r, l: r.map(flip) };
};
let FOLK = null; export const folk = () => FOLK || (FOLK = [
  person({ skirt: true, a: C.mag1, b: C.mag2, trim: C.sun1, top: C.cv0, top2: C.cv1, arm: C.cv1, hat: 'scarf', h1: C.ult1, basket: 'veg' }),
  person({ a: C.ult1, b: C.ult2, coat: 92, a2: C.dark2, b2: C.dark1, hat: 'cap', h1: C.ult2, h2: C.ult3, basket: 'fish', skin: C.skin1, skin2: C.skin2 }),
  person({ skirt: true, a: C.iron2, b: C.iron3, trim: C.cv0, top: C.sun1, top2: C.sun2, arm: C.sun2, hat: 'big', h1: C.cv0, h2: C.mag1, skin: C.skin2, skin2: C.dark0, carry: true, basket: 'veg' }),
  person({ skirt: true, a: C.oct1, b: C.oct2, trim: C.oct0, top: C.oct1, top2: C.oct2, arm: C.oct2, hat: 'bun', h1: C.wall1, skin: C.skin1, skin2: C.skin2 }),
]);
/** Somebody going the same way. Stay behind the skirt. */
export class Walker {
  constructor(x, a, b, v, k) { Object.assign(this, { x, a, b, v, k, late: true, t: x % 7, wait: 0 }); }
  hides(c) { return Math.abs(c.x - this.x) < 13 && c.y > GY - 10; }
  update(dt, game) { this.t += dt; if (this.wait > 0) { this.wait -= dt; if (this.look && this.wait < 0.75 && !this.said) { this.said = true; game.sound.hm(); if (!game.level.kind) { game.level.kind = true; const f = game.level.gift(this.x + 16 * Math.sign(this.v)); game.things.push(f); game.sound.blup(); } } return; } this.look = false;
    this.by = this.hides(game.cat) && game.state === 'play' ? (this.by || 0) + dt : 0; if (this.by > 1.5 && !this.seen) { this.seen = true; this.look = true; this.said = false; this.wait = 1.5; } this.x += this.v * dt; if ((this.x - this.b) * this.v > 0) this.x = this.a; if (this.over && Math.abs(game.cat.x - this.x) > 15) this.over = false; }
  draw(g, cx, cy) { if (this.x < cx - 40 || this.x > cx + 360) return; const f = folk()[this.k][this.v > 0 ? 'r' : 'l'][this.wait > 0 ? 1 : Math.floor(this.t * Math.abs(this.v) / 9) % 4], X = Math.round(this.x) - 30 - cx, Y = GY + 2 - 108 - cy; if (!this.look) return g.drawImage(f, X, Y);
    const d = Math.sign(this.v), up = this.wait < 0.7 && this.wait > 0.35 ? -1 : 0; g.drawImage(f, 0, 27, 60, 85, X, Y + 27, 60, 85); g.drawImage(f, 0, 0, 60, 30, X - d * 3, Y + 3 + up, 60, 30); // looks down at the skirt, thinks about it, shrugs
    const bx = X + 30 + d * 16, by = Y - 2; g.fillStyle = C.ink; g.fillRect(bx - 1, by - 1, 15, 13); g.fillRect(bx + 3, by + 12, 3, 2); g.fillStyle = C.cv0; g.fillRect(bx, by, 13, 11); g.fillStyle = this.wait > 0.75 ? C.ult2 : C.mag1; if (this.wait > 0.75) for (const q of [2, 6, 10]) g.fillRect(bx + q - 1, by + 5, 2, 2); else for (const [q, w, n] of [[2, 3, 3], [7, 3, 3], [2, 4, 8], [3, 6, 6], [4, 7, 4], [5, 8, 2]]) g.fillRect(bx + q, by + w - 1, n, 1); }
}

// ------------------------------------------------------------------ the cloth in front of a stall
const BUMP = ['..x..........x..', '.xlx........xlx.', '.xlsx......xlsx.', 'xlllsxxxxxxllssx', 'xllllllllllllssx', 'xlllllllllllsssx', 'xlllllllllllsssx', 'x.lllllllllsss.x', 'x..llllllllss..x', '....llllllss....', '......ll.s......'];
export class Cloth {
  constructor(x, w, k, o = {}) { Object.assign(this, { x, w, k, late: true, art: clothArt(w, GY - 174 - 7, k), y: 174, in: 0, t: x % 5, gone: false }, o); }
  hides(c) { return !this.gone && c.x > this.x + 5 && c.x < this.x + this.w - 5 && c.y > GY - 8; }
  update(dt, game) { this.t += dt; if (this.fly) this.fly += dt; const h = this.hides(game.cat); if (h !== !!this.was) { game.sound.flap(0.5); this.sway = (game.cat.vx > 0 ? 1 : -1) * 4; } this.was = h; this.sway = (this.sway || 0) * (1 - 3 * dt); this.in += ((h ? 1 : 0) - this.in) * 10 * dt; }
  draw(g, cx, cy, game) {
    if (this.fly && this.fly < 1.6) { const u = this.fly; g.drawImage(this.art, Math.round(this.x + u * 210) - cx, Math.round(this.y - u * 230 + u * u * 190) - cy + (Math.floor(u * 20) % 2)); } if (this.gone || this.x > cx + 330 || this.x + this.w < cx - 10) return; const c = game.cat, X = Math.round(this.x) - cx, Y = this.y - cy, h = this.art.height;
    for (let j = 0; j < h; j++) { const u = j / h, dx = Math.round(Math.sin(this.t * 1.3 - j * 0.12 + this.x) * u * 0.8 + (this.sway || 0) * u * Math.cos(this.t * 9)); g.drawImage(this.art, 0, j, this.w, 1, X + dx, Y + j, this.w, 1); }
    if (this.in > 0.5) { const hx = Math.round(clamp(c.x + c.face * 5, this.x + 9, this.x + this.w - 9)) - cx, hy = GY - 21 - cy, dk = { mag: C.mag3, sun: C.sun3, ult: C.ult3, iron: C.iron3 }[this.k] || C.ink2; // a lump with two points
      BUMP.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const q = r[i]; if (q === '.') continue; g.fillStyle = q === 'x' ? dk : q === 'l' ? C.cv0 : C.cv1; g.fillRect(hx - 8 + i, hy + j, 1, 1); } }); } // two ears, under a tablecloth
  }
}

// ------------------------------------------------------------------ a basket, propped on a stick, with a fish under it
const basketArt = () => { const p = new Pix(32, 22); for (let j = 0; j < 17; j++) { const k = Math.round((1 - j / 17) ** 2 * 7); for (let i = k; i < 28 - k; i++) p.set(2 + i, 3 + j, (i + (j >> 1) * 2) % 4 < 2 ? C.sun1 : (i > 20 ? C.sun3 : C.sun2)); } p.rect(1, 17, 30, 3, C.sun1); p.rect(1, 19, 30, 1, C.sun3); p.rect(11, 1, 10, 2, C.sun2); p.outline(C.ink); return p.toCanvas(); };
export class Basket {
  constructor(x) { Object.assign(this, { x, x0: x, y: GY, st: 'trap', t: 0, late: true, kind: 'basket', vy: 0, art: basketArt() }); }
  get live() { return this.st === 'down'; } get box() { return { x: this.x - 13, y: this.y - 18, w: 26, h: 18 }; }
  hit(dir, game) { this.wob = 0.3; game.sound.cardboard(); return true; }
  hides(c) { return this.st === 'worn' && Math.abs(c.vx) < 9 && c.onGround; }
  update(dt, game) {
    this.t += dt; this.wob = Math.max(0, (this.wob || 0) - dt); const c = game.cat, at = Math.abs(c.x - this.x) < 7 && c.y > this.y - 6 && game.state === 'play' && c.state === 'free';
    if (this.st === 'trap' && at) { this.st = 'drop'; this.t = 0; game.sound.scrape(); }
    else if (this.st === 'drop') { if (this.t > 0.16) { this.st = 'worn'; this.t = 0; game.sound.cardboard(); game.sound.cat('ask', 0.7); game.sq.hit(1.2, 0.8); this.wob = 0.4; } this.x = c.x; }
    else if (this.st === 'worn') { this.x = c.x; this.y = c.y; if (!c.onGround || c.state !== 'free' || game.state !== 'play') { this.st = 'off'; this.t = 0; this.vy = -90; this.vx = -c.face * 26; game.sound.cardboard(); } else if (Math.abs(c.vx) > 9 && Math.floor(this.t * 9) !== this.k) { this.k = Math.floor(this.t * 9); if (this.k % 2) game.sound.paw('card'); } }
    else if (this.st === 'off') { this.vy += 500 * dt; this.y += this.vy * dt; this.x += this.vx * dt; if (this.y >= GY) { this.y = GY; this.st = 'down'; this.t = 0; game.sound.cardboard(); } }
    else if (this.st === 'down' && at && this.t > 0.7) { this.st = 'drop'; this.t = 0; }
  }
  draw(g, cx, cy, game) {
    const c = game.cat, x = Math.round(this.x) - 16 - cx + (this.wob ? Math.round(Math.sin(this.wob * 50)) : 0), y = Math.round(this.y) - 21 - cy, run = this.st === 'worn' && Math.abs(c.vx) > 9 ? Math.floor(this.t * 14) % 2 : 0;
    if (this.st === 'trap') { g.fillStyle = C.wood3; g.fillRect(x + 27, y + 7, 2, 14); g.save(); for (let i = 0; i < 32; i++) g.drawImage(this.art, i, 0, 1, 22, x + i, y - Math.round((i / 32) * 13) + 1, 1, 22); g.restore(); return; }
    g.drawImage(this.art, x, y - (this.st === 'worn' ? (Math.abs(c.vx) > 9 ? 4 + run : this.still > 0.25 ? 1 : 3) : 0)); if (Math.abs(c.vx) > 9) this.still = 0;
    if (this.st === 'worn' && !run) { if (run === 0) this.still = (this.still || 0) + 1 / 60; const e = this.still > 0.25 && this.t % 4 < 3.2 ? 1 : 3; g.fillStyle = C.ink; g.fillRect(x + 9, y + 8, 14, 5); g.fillStyle = C.eyeP; g.fillRect(x + 11, y + 9 + (3 - e), 3, e); g.fillRect(x + 18, y + 9 + (3 - e), 3, e); g.fillStyle = C.ink; g.fillRect(x + 12 + (c.face > 0 ? 1 : 0), y + 10, 1, 2); g.fillRect(x + 19 + (c.face > 0 ? 1 : 0), y + 10, 1, 2); }
  }
}

// ------------------------------------------------------------------ the fish seller
const SW = 74, SH = 96;
const sellerArt = (() => { const m = new Map(); return (pose, eye, k) => {
  const key = pose + eye + k; let c = m.get(key); if (c) return c; const p = new Pix(SW, SH), X = 36, up = pose === 'work' ? (k ? 2 : 0) : pose === 'hm' ? -1 : -3, Y = 40 + up;
  p.poly([[X - 24, SH], [X - 23, Y + 18], [X - 15, Y + 9], [X + 15, Y + 9], [X + 23, Y + 18], [X + 24, SH]], C.cv0); for (let y = Y + 13; y < SH; y += 7) p.rect(X - 23, y, 47, 3, C.ult1); // a striped jersey
  for (let y = 0; y < SH; y++) for (let x = X + 16; x < SW; x++) if (p.has(x, y)) p.set(x, y, y >= Y + 13 && (y - Y - 13) % 7 < 3 ? C.ult2 : C.cv1);
  for (let y = 0; y < SH; y++) for (const x of [X - 24, X - 23]) if (y < Y + 17) p.d[y * SW + x] = 0;
  p.poly([[X - 11, Y + 20], [X + 11, Y + 20], [X + 16, SH], [X - 16, SH]], C.iron1); p.rect(X - 11, Y + 20, 23, 2, C.iron0); p.poly([[X + 7, Y + 20], [X + 11, Y + 20], [X + 16, SH], [X + 10, SH]], C.iron2); p.line(X - 10, Y + 20, X - 7, Y + 9, C.iron2); p.line(X + 10, Y + 20, X + 7, Y + 9, C.iron2);
  p.rect(X - 6, Y + 4, 13, 7, C.skin1); p.ellipse(X, Y - 6, 13, 13, C.skin0); p.poly([[X + 7, Y - 15], [X + 12, Y - 10], [X + 12, Y], [X + 5, Y + 6]], C.skin1); for (const q of [-14, 13]) p.disc(X + q, Y - 4, 3, C.skin1); // a big round head
  const ey = Y - 7, L = { down: 0, l: -2, r: 2, c: 0, wide: 0 }[eye] ?? 0; if (eye === 'down') { p.rect(X - 8, ey + 1, 5, 1, C.ink); p.rect(X + 4, ey + 1, 5, 1, C.ink); } else for (const q of [-6, 6]) { p.disc(X + q, ey, 3.4, C.cv0); p.rect(X + q - 1 + L, ey - 1 + (eye === 'c' ? 1 : 0), 3, 3, C.ink); }
  const bw = eye === 'wide' ? -4 : eye === 'down' ? 0 : -1; for (const [q, s] of [[-10, 1], [3, -1]]) { p.rect(X + q, ey - 5 + bw, 8, 2, C.dark2); if (eye !== 'wide' && eye !== 'down') p.set(X + q + (s > 0 ? 7 : 0), ey - 3 + bw, C.dark2); }
  p.ellipse(X, Y - 1, 4, 3, C.mag0); p.poly([[X, Y + 1], [X - 8, Y + 1], [X - 16, Y + 5 - (pose === 'look' ? 3 : 0)], [X - 13, Y + 7], [X, Y + 6], [X + 13, Y + 7], [X + 16, Y + 5 - (pose === 'look' ? 3 : 0)], [X + 8, Y + 1]], C.dark2); p.rect(X - 7, Y + 2, 5, 1, C.dark1); p.rect(X + 3, Y + 2, 5, 1, C.dark1); // the moustache does most of the talking
  if (eye === 'wide') p.ellipse(X, Y + 8, 3, 2, C.red2);
  p.ellipse(X, Y - 16, 20, 3, C.sun1); p.rect(X - 11, Y - 25, 23, 9, C.sun1); p.rect(X - 11, Y - 19, 23, 3, C.mag1); p.rect(X + 7, Y - 25, 5, 6, C.sun2); p.rect(X - 11, Y - 25, 23, 1, C.sun0); p.ellipse(X + 4, Y - 14, 15, 1, C.sun2); // a straw hat
  const arm = (pts, hx, hy) => { p.poly(pts, C.ult1); p.disc(hx, hy, 4, C.skin0); }; if (pose === 'work') { arm([[X + 17, Y + 13], [X + 23, Y + 17], [X + 15, Y + 36 - k * 14], [X + 9, Y + 33 - k * 14]], X + 10, Y + 34 - k * 14); p.rect(X + 1, Y + 28 - k * 18, 10, 6, C.zinc1); p.rect(X + 1, Y + 33 - k * 18, 10, 1, C.zinc3); arm([[X - 23, Y + 17], [X - 17, Y + 13], [X - 9, Y + 33], [X - 15, Y + 37]], X - 10, Y + 36); } else if (pose === 'look') { arm([[X + 17, Y + 13], [X + 24, Y + 17], [X + 19, Y - 4], [X + 13, Y - 6]], X + 11, Y - 11); arm([[X - 23, Y + 17], [X - 17, Y + 13], [X - 20, Y + 36], [X - 27, Y + 34]], X - 22, Y + 37); } else { arm([[X + 17, Y + 13], [X + 24, Y + 18], [X + 12, Y + 24], [X + 8, Y + 19]], X + 7, Y + 14); arm([[X - 23, Y + 17], [X - 17, Y + 13], [X - 20, Y + 36], [X - 27, Y + 34]], X - 22, Y + 37); }
  p.outline(C.ink); c = p.toCanvas(); m.set(key, c); return c; }; })();
/** One seller, wherever you are. Chops; stops; looks. o: { x, reach, work, look } */
export class Seller {
  constructor(o) { Object.assign(this, { st: 'work', t: 0, reach: 86, work: 3, look: 2.4, sus: 0, gx: o.x, chop: 0, back: true, dir: -1 }, o); this.x0 = this.x; }
  near(c) { return Math.abs(c.x - this.x0) < this.reach + 90; }
  hear(x) { if (this.st === 'work' && Math.abs(x - this.x0) < 240) { this.go('hm'); this.gx = x; this.heard = x; } }
  go(s) { this.st = s; this.t = 0; }
  update(dt, game) {
    this.t += dt; const c = game.cat, L = game.level, near = this.near(c) && game.state === 'play';
    if (this.st === 'work') { this.noise = near && Math.abs(c.x - this.x0) < this.reach + 46 && Math.abs(c.vx) > 70 && c.onGround && c.y > 160 ? (this.noise || 0) + dt : Math.max(0, (this.noise || 0) - dt * 2); if (this.noise > 0.42) { this.noise = 0; this.hear(c.x); } this.sus = Math.max(0, this.sus - dt); const k = Math.floor(this.t * 2.6) % 2; if (k !== this.chop) { this.chop = k; if (!k && this.near(c)) { game.sound.paw('wood'); game.sound.land(0.3); } } if (this.t > this.work && near) { this.go('hm'); this.heard = null; game.sound.hm?.(); } }
    else if (this.st === 'hm') { if (this.t > 0.85) { this.go('look'); this.dir = -(Math.abs(c.vx) > 30 ? Math.sign(c.vx) : c.x < this.x ? 1 : -1); game.sound.creakLine(); } }
    else if (this.st === 'look') { const u = this.t / this.look; this.gx = this.x + this.dir * lerp(-this.reach, this.reach, clamp((u - 0.08) / 0.84, 0, 1));
      const sees = game.state === 'play' && c.state !== 'script' && Math.abs(c.x - this.gx) < 24 && c.y > 116 && !game.hidden && c.invul <= 0; if (sees) { this.sus += dt / (Math.abs(c.vx) > 50 ? 0.15 : 0.3); if (!this.q) { this.q = true; game.sound.menu(true); } } else { this.sus = Math.max(0, this.sus - dt * 1.5); if (!this.sus) this.q = false; }
      if (this.sus >= 1) { this.sus = 0; this.go('got'); game.sound.hey?.(); game.stop(0.12); game.setFace({ eyes: 'wide', ears: 'plane' }, 1); game.lose('caught', 1, { to: { x: this.out, y: GY } }); game.met('seller'); }
      else if (u >= 1) { this.go('work'); this.q = false; } }
    else if (this.st === 'got' && this.t > 1.8) this.go('work');
  }
  draw(g, cx, cy) {
    const x = Math.round(this.x) - 36 - cx, y = GY - 36 - 71 - cy; if (x > 330 || x < -90) return; const L = this.st, e = L === 'work' ? 'down' : L === 'hm' ? (Math.floor(this.t * 5) % 2 ? 'l' : 'r') : L === 'got' ? 'wide' : this.gx < this.x - 24 ? 'l' : this.gx > this.x + 24 ? 'r' : 'c', im = sellerArt(L === 'work' ? 'work' : L === 'hm' ? 'hm' : 'look', e, L === 'work' ? this.chop : 0);
    g.drawImage(im, 0, 0, SW, 71, x, y, SW, 71); if (L === 'hm') { g.fillStyle = C.ui; const q = x + 60, w = y + 4 - Math.floor(this.t * 5) % 2; g.fillStyle = C.ink; g.fillRect(q - 2, w - 2, 9, 12); g.fillStyle = C.ui; for (const [a, b, n] of [[0, 0, 4], [4, 1, 1], [3, 3, 1], [2, 4, 1], [2, 6, 1], [4, 2, 1]]) g.fillRect(q + a, w + b, n, 1); }
  }
  /** Where the eyes are: a soft wedge of light over the floor. */
  gaze(g, cx, cy) {
    if (this.st !== 'look') return; const ex = Math.round(this.x) - cx, ey = GY - 78 - cy, X = Math.round(this.gx) - cx, Y = GY - cy, hot = this.sus > 0.05; g.fillStyle = hot ? C.mag0 : C.sun1;
    for (let j = 34; j < Y - ey; j++) { const u = j / (Y - ey), m = lerp(ex, X, u), w = 3 + 21 * u; for (let x = Math.round(m - w); x < m + w; x++) if (((x + cx) * 2 + (ey + j + cy)) % 5 === 0) g.fillRect(x, ey + j, 1, 1); } g.fillRect(X - 24, Y, 48, 2); g.fillStyle = C.cv0; g.fillRect(X - 24 + Math.floor((this.t * 60) % 44), Y, 4, 1);
  }
}
/** The seller's hand, holding a cat by the scruff: comes from above, puts it down, dusts itself off. */
export function hand(g, x, y, open) { x = Math.round(x); y = Math.round(y); g.fillStyle = C.ink; g.fillRect(x - 10, y - 200, 20, 188); g.fillRect(x - 9, y - 14, 18, 15); g.fillStyle = C.cv0; g.fillRect(x - 9, y - 200, 18, 180); g.fillStyle = C.ult1; for (let j = y - 24; j > y - 200; j -= 8) g.fillRect(x - 9, j, 18, 4); g.fillStyle = C.cv2; g.fillRect(x + 6, y - 200, 3, 180); g.fillStyle = C.skin0; g.fillRect(x - 8, y - 19, 16, 14); g.fillStyle = C.skin1; g.fillRect(x + 4, y - 19, 4, 14); g.fillStyle = C.skin0; const d = open ? 4 : 0; g.fillRect(x - 8 - d, y - 7, 5, 8); g.fillRect(x + 3 + d, y - 7, 5, 8); g.fillRect(x - 3, y - 6, 5, 4); g.fillStyle = C.skin1; g.fillRect(x - 3, y - 3, 5, 1); }

// ------------------------------------------------------------------ small crabs
const crabRows = { a: ['.r.......r.', 'rR.w...w.Rr', 'RR.i...i.RR', '.RrrrrrrrR.', '.rrRrrrRrr.', '..RRRRRRR..', '.d.d...d.d.'], b: ['.r.......r.', 'rR.w...w.Rr', 'RR.i...i.RR', '.RrrrrrrrR.', '.rrRrrrRrr.', '..RRRRRRR..', 'd.d.....d.d'], up: ['rr.w...w.rr', 'R..i...i..R', 'RR.w...w.RR', '.RrrrrrrrR.', '.rrRrrrRrr.', '..RRRRRRR..', '.d.d...d.d.'], flip: ['.d.d...d.d.', '..rrrrrrr..', '.rwwwwwwwr.', '.RrrrrrrrR.', 'RR.R...R.RR', 'rr.......rr'] };
const crabArt = (() => { let a; return () => { if (a) return a; a = {}; const m = { r: C.red1, R: C.red2, w: C.cv0, i: C.ink, d: C.red3 }; for (const k in crabRows) { const p = new Pix(15, 11); crabRows[k].forEach((s, j) => [...s].forEach((q, i) => m[q] && p.set(i + 2, j + 2, m[q]))); for (let i = 5; i < 9; i++) p.has(i, 5) && k !== 'flip' && p.set(i, 5, C.red0); p.outline(C.ink); a[k] = p.toCanvas(); } return a; }; })();
export class Crab {
  constructor(x, a, b, y = GY) { Object.assign(this, { x, a, b, y, late: true, st: 'walk', t: x % 3, d: 1, kind: 'crab' }); }
  get live() { return this.st !== 'flip' && this.st !== 'gone'; } get box() { return { x: this.x - 7, y: this.y - 9, w: 14, h: 9 }; }
  hit(dir, game) { this.st = 'flip'; this.t = 0; this.vy = -130; this.vx = dir * 70; game.sound.smack(); game.met('crab'); return true; }
  update(dt, game) {
    this.t += dt; const c = game.cat, dx = c.x - this.x, close = Math.abs(c.y - this.y) < 12 && game.state === 'play' && !game.hidden;
    if (this.st === 'walk') { this.x += this.d * 16 * dt; if (this.x < this.a) this.d = 1; if (this.x > this.b) this.d = -1; if (close && Math.abs(dx) < 52 && c.invul <= 0) { this.st = 'arms'; this.t = 0; game.sound.wiggle(1); } }
    else if (this.st === 'arms') { if (Math.floor(this.t * 12) !== this.k) { this.k = Math.floor(this.t * 12); if (this.k % 2) game.sound.claw(); } if (this.t > 0.55) { this.st = 'rush'; this.t = 0; this.d = Math.sign(dx) || 1; } }
    else if (this.st === 'rush') { this.x = clamp(this.x + this.d * 96 * dt, this.a - 6, this.b + 6); if (this.t > 0.8) { this.st = 'rest'; this.t = 0; } }
    else if (this.st === 'rest') { if (this.t > 1.2) { this.st = 'walk'; this.t = 0; } }
    else if (this.st === 'flip') { this.vy += 500 * dt; this.y = Math.min(this.y0 ?? (this.y0 = this.y), this.y + this.vy * dt); this.x += this.vx * dt; if (this.y >= this.y0) this.vx *= 1 - 6 * dt; if (this.t > 3.4) { this.st = 'walk'; this.t = 0; this.y = this.y0; this.a = Math.min(this.a, this.x); this.b = Math.max(this.b, this.x); } }
    if (!this.live) return; const B = this.box, q = c.box; if (c.state === 'free' && q.x < B.x + B.w && q.x + q.w > B.x && q.y < B.y + B.h && q.y + q.h > B.y) { if (c.pounce > 0 || (c.vy > 30 && c.y < this.y - 3 && !c.onGround)) { this.hit(c.face, game); c.bounceOff(); } else if (this.st === 'rush' && c.invul <= 0 && !game.hidden) { game.lose('bonk', Math.sign(dx) || this.d, { bits: 0 }); this.st = 'rest'; this.t = 0; } }
  }
  draw(g, cx, cy) { const a = crabArt(), im = this.st === 'flip' ? a.flip : this.st === 'arms' || this.st === 'rush' ? (Math.floor(this.t * 14) % 2 ? a.up : a.b) : Math.floor(this.t * (this.st === 'rest' ? 0 : 7)) % 2 ? a.a : a.b; g.drawImage(im, Math.round(this.x) - 7 - cx + (this.st === 'arms' ? Math.round(Math.sin(this.t * 60)) : 0), Math.round(this.y) - 9 - cy); }
}

// ------------------------------------------------------------------ the octopus. A very good trampoline, and it knows
export class Octo {
  constructor(x, y) { Object.assign(this, { x, y, t: 0, sq: 0, hue: 0, kind: 'octo' }); this.art = [0, 1, 2].map((k) => { const A = [[C.oct0, C.oct1, C.oct2, C.oct3], [C.mag0, C.mag1, C.mag2, C.mag3], [C.sun0, C.sun1, C.sun2, C.sun3]][k], p = new Pix(52, 34), X = 26; for (const [q, w] of [[-20, 5], [-12, 6], [-3, 6], [6, 6], [14, 5]]) { p.poly([[X + q, 20], [X + q + w, 20], [X + q + w + (q > 0 ? 3 : -1), 31], [X + q + (q > 0 ? 1 : -4), 31]], A[1]); for (let j = 22; j < 31; j += 3) p.set(X + q + 1, j, A[0]); } p.ellipse(X, 13, 16, 11, A[1]); p.ellipse(X - 4, 8, 7, 4, A[0]); p.poly([[X + 9, 6], [X + 15, 11], [X + 13, 20], [X + 5, 23]], A[2]); if (k) for (const [a, b] of [[-9, 14], [-2, 18], [6, 12], [10, 17], [0, 5]]) p.rect(X + a, b, 3, 3, C.cv0); p.outline(C.ink); return p.toCanvas(); }); }
  update(dt, game) {
    this.t += dt; this.sq = Math.max(0, this.sq - dt); this.hue = Math.max(0, this.hue - dt); const c = game.cat; if (Math.floor(this.t * 0.7) !== this.b) { this.b = Math.floor(this.t * 0.7); if (Math.abs(c.x - this.x) < 160) game.parts.dot(this.x + 12, this.y - 24, C.ice0, 1, 2, -14); }
    if (c.state === 'free' && Math.abs(c.x - this.x) < 21 && c.vy > 20 && c.y > this.y - 22 && c.y < this.y - 6) { c.bounceOff(334); c.y = this.y - 23; c.vx = clamp(c.vx * 2, -90, 90); this.sq = 0.5; this.hue = 2.6; this.n = (this.n || 0) % 2 + 1; game.sound.boing(true); game.sq.hit(0.7, 1.36); game.met('octopus'); }
  }
  draw(g, cx, cy, game) {
    const im = this.art[this.hue > 0 ? this.n : 0], k = this.sq > 0 ? Math.sin(this.sq * 26) * this.sq : 0, h = Math.round(34 * (1 - k * 0.7)), w = Math.round(52 * (1 + k * 0.4)), x = Math.round(this.x) - (w >> 1) - cx, y = Math.round(this.y) - h + 8 - cy; g.drawImage(im, 0, 0, 52, 34, x, y, w, h);
    const c = game.cat, d = clamp(Math.round((c.x - this.x) / 26), -2, 2), u = clamp(Math.round((c.y - this.y) / 30), -1, 1), blink = this.t % 4 > 3.8 || this.sq > 0.2; for (const q of [-8, 4]) { const X = Math.round(this.x) + q - cx, Y = y + Math.round(h * 0.4); g.fillStyle = C.ink; g.fillRect(X - 1, Y - 1, 8, 7); g.fillStyle = C.cv0; if (blink) g.fillRect(X, Y + 2, 6, 1); else { g.fillRect(X, Y, 6, 5); g.fillStyle = C.ink; g.fillRect(X + 2 + d, Y + 2 + u, 3, 2); } }
  }
}
/** A net to climb, a lamp to pass, nothing to do. */
export class Lamp { constructor(x, y, n) { Object.assign(this, { x, y, n, t: x }); const p = new Pix(24, 14); p.poly([[9, 1], [14, 1], [21, 10], [2, 10]], C.iron2); p.poly([[9, 1], [11, 1], [6, 10], [2, 10]], C.iron1); p.rect(6, 10, 12, 3, C.sun1); p.rect(8, 11, 8, 1, C.sun0); p.outline(C.ink2); this.art = p.toCanvas(); }
  update(dt) { this.t += dt; } draw(g, cx, cy) { const s = Math.sin(this.t * 1.1) * 3, x = this.x - cx, y = this.y - cy; if (x < -30 || x > 350) return; g.fillStyle = C.ink2; for (let j = 0; j < this.n; j++) g.fillRect(Math.round(x + (s * j) / this.n), y + j, 1, 1); g.drawImage(this.art, Math.round(x + s) - 12, y + this.n - 1); } }

/** A small crab who takes the net to work: up, across, down again. It shows that a net is for climbing. */
export class Climber {
  constructor(x, y0, y1) { Object.assign(this, { x, y0, y1, y: y1, t: 0, d: -1, kind: 'climber' }); }
  update(dt) { this.t += dt; if (this.stop > 0) { this.stop -= dt; return; } this.y += this.d * 21 * dt; if (this.y < this.y0 || this.y > this.y1) { this.y = clamp(this.y, this.y0, this.y1); this.d *= -1; this.stop = 1.1; } }
  draw(g, cx, cy) { const a = crabArt(), im = Math.floor(this.t * 6) % 2 ? a.a : a.b; g.drawImage(im, Math.round(this.x) - 7 - cx + (this.stop > 0 ? 0 : Math.floor(this.t * 6) % 2), Math.round(this.y) - 10 - cy); }
}
