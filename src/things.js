// The things a cat has opinions about: washing lines, sheets in the wind, pots on ledges, pigeons, fish
// and cardboard boxes. Each one updates itself, answers the paw and the pounce, and draws itself.
import { Pix, clamp, lerp, rng } from 'kit/pix.js';
import { bakeFrames } from 'kit/life.js';

// ------------------------------------------------------------------ cloth
/** Draw a cloth row by row: each row slides with the wind, more toward the hem; whole pixels only. */
export function drawCloth(g, c, x, y, sway, t, ph, lift = 0) {
  const h = c.height, w = c.width; let last = -999;
  for (let j = 0; j < h; j++) {
    const u = j / h, dx = Math.round(sway * u * u + Math.sin(t * 5.2 + ph - j * 0.23) * (0.5 + Math.abs(sway) * 0.13) * u), yy = Math.round(y + j - lift * u * u);
    if (yy === last) continue; last = yy;
    g.drawImage(c, 0, j, w, 1, Math.round(x) + dx, yy, w, 1);
  }
}
export function clothes(C) {
  const mk = (w, h, f) => { const p = new Pix(w + 2, h + 2); f(p); p.outline(C.wall4); return p.toCanvas(); };
  const fold = (p, a, b, at) => { for (const [x, y, n] of at) for (let j = 0; j < n; j++) if (p.has(x, y + j) && p.get(x, y + j)) p.set(x, y + j, b); void a; };
  const shirt = (a, b, stripe) => mk(17, 17, (p) => { p.poly([[5, 1], [13, 1], [18, 6], [15, 9], [13, 7], [13, 18], [5, 18], [5, 7], [3, 9], [0, 6]], a); p.rect(7, 1, 4, 2, b); if (stripe) for (let y = 5; y < 18; y += 4) p.rect(5, y, 8, 2, stripe); fold(p, a, b, [[12, 6, 12], [11, 11, 7], [6, 9, 5]]); });
  const trousers = (a, b) => mk(12, 21, (p) => { p.rect(1, 1, 11, 6, a); p.rect(1, 6, 5, 15, a); p.rect(7, 6, 5, 15, a); p.rect(1, 1, 11, 1, b); fold(p, a, b, [[5, 7, 14], [11, 5, 16], [9, 9, 6]]); });
  const sock = (a, b) => mk(7, 11, (p) => { p.rect(1, 1, 4, 8, a); p.rect(1, 7, 7, 3, a); p.rect(1, 1, 4, 2, b); p.rect(5, 9, 3, 1, b); });
  const towel = (a, b, w = 15, h = 19) => mk(w, h, (p) => { p.rect(1, 1, w, h, a); p.rect(1, h - 5, w, 2, b); p.rect(1, h - 2, w, 1, b); fold(p, a, b, [[w - 1, 2, h - 7], [w - 2, 8, 6], [5, 3, 6]]); });
  const pants = () => mk(19, 14, (p) => { p.poly([[1, 1], [20, 1], [20, 9], [13, 14], [10.5, 9], [8, 14], [1, 9]], C.cloth0); p.rect(1, 1, 19, 2, C.clothMag); for (const [x, y] of [[4, 6], [9, 5], [15, 6], [12, 9], [6, 10], [17, 9]]) p.rect(x, y, 2, 2, C.clothMag); });
  const dress = (a, b) => mk(16, 23, (p) => { p.poly([[5, 1], [7, 1], [7, 3], [11, 3], [11, 1], [13, 1], [13, 9], [17, 24], [1, 24], [5, 9]], a); p.rect(5, 9, 8, 1, b); fold(p, a, b, [[12, 12, 12], [8, 14, 10], [4, 18, 6], [14, 17, 7]]); });
  return { shirtS: shirt(C.cloth0, C.clothSh, C.clothSky2), shirtM: shirt(C.clothMint, C.clothMint2), shirtL: shirt(C.clothLem, C.clothLem2), jeans: trousers(C.clothSky2, C.pig2), slacks: trousers(C.clothVio, C.clothVio2), sockM: sock(C.clothMag, C.clothMag2), sockV: sock(C.clothMint, C.clothMint2), towelW: towel(C.cloth0, C.clothSh), towelS: towel(C.clothSky, C.clothSky2, 13, 16), towelP: towel(C.clothMag, C.clothMag2, 14, 17), pants: pants(), dress: dress(C.clothVio, C.clothVio2), dressL: dress(C.clothLem, C.clothLem2) };
}

// ------------------------------------------------------------------ a washing line you can bounce on
export class Line {
  constructor(x0, x1, y0, y1, items = [], o = {}) { Object.assign(this, { kind: 'line', x0, x1, y0, y1, sag: o.sag ?? 5, d: 0, v: 0, cx: (x0 + x1) / 2, held: false, resting: false, t: Math.abs(x0) % 7 }); this.items = items.map(([u, cloth]) => ({ u, cloth, s: 0, vs: 0, ph: u * 19 })); }
  base(x) { const u = clamp((x - this.x0) / (this.x1 - this.x0), 0, 1); return lerp(this.y0, this.y1, u) + this.sag * 4 * u * (1 - u); }
  at(x) { const a = this.cx - this.x0, b = this.x1 - this.cx; return this.base(x) + this.d * (x < this.cx ? clamp((x - this.x0) / Math.max(1, a), 0, 1) : clamp((this.x1 - x) / Math.max(1, b), 0, 1)); }
  /** Where paws meet the line: never above where it hangs, so a line on its way up cannot slip past a cat. */
  surf(x) { return this.base(x) + Math.max(0, this.at(x) - this.base(x)); }
  hit(x, v) { this.cx = x; this.d = 0.6; this.v = v; this.held = true; this.kick(v); }
  carry(x) { this.cx = x; this.held = true; }
  rest(x) { if (!this.resting && Math.abs(this.d) < 1) this.cx = x; this.cx += (x - this.cx) * 0.2; this.resting = true; }
  pluck(x, v) { this.v = v; this.kick(v * 2); }
  kick(v) { for (const i of this.items) i.vs += v * (0.5 + (i.ph % 1) * 0.5); }
  update(dt) {
    this.t += dt;
    const W2 = 15 * 15;
    if (this.held) this.v -= W2 * this.d * dt; else this.v += (-W2 * (this.d - (this.resting ? 3 : 0)) - 7 * this.v) * dt;
    this.d += this.v * dt; this.held = false; this.resting = false;
    for (const i of this.items) { i.vs += (-60 * i.s - 4.5 * i.vs) * dt; i.s += i.vs * dt; }
  }
  drawBack(g, cx, cy, C, wind) { for (const i of this.items) { const x = lerp(this.x0, this.x1, i.u); drawCloth(g, i.cloth, x - cx - i.cloth.width / 2, this.at(x) - cy, wind * 5, this.t, i.ph, clamp(-i.s * 0.28, -2, i.cloth.height * 0.55)); } void C; }
  drawRope(g, cx, cy, C) {
    let last = null;
    for (let x = this.x0; x <= this.x1; x++) { const y = Math.round(this.at(x)); const a = last === null ? y : Math.min(y, last), b = last === null ? y : Math.max(y, last); g.fillStyle = C.wall0; g.fillRect(x - cx, a - cy, 1, Math.max(1, b - a)); g.fillStyle = C.wall4; g.fillRect(x - cx, Math.max(1, b - a) + a - cy, 1, 1); last = y; }
    for (const i of this.items) { const w = i.cloth.width, x0 = lerp(this.x0, this.x1, i.u); for (const q of [-w / 2 + 3, w / 2 - 3]) { const x = Math.round(x0 + q); g.fillStyle = C.clothLem; g.fillRect(x - cx, Math.round(this.at(x)) - 1 - cy, 1, 3); } }
  }
}

// ------------------------------------------------------------------ a sheet on pulleys: claws in, and the wind does the rest
export class Sheet {
  constructor(o, C) {
    Object.assign(this, { x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, w: 46, h: 44, x: o.x0, y: o.y0, v: 0, cat: null, on: true, t: 0, heldT: 0, idle: 0, billow: 0 });
    const p = new Pix(this.w, this.h); p.rect(0, 0, this.w, this.h, C.cloth0);
    for (let x = 0; x < this.w; x++) { const k = Math.sin(x * 0.42) + Math.sin(x * 0.19 + 1); if (k > 1.05) p.rect(x, 3, 1, this.h - 3, C.clothSh); }
    for (const [y, h] of [[6, 3], [11, 1], [this.h - 12, 1], [this.h - 9, 4]]) p.rect(0, y, this.w, h, C.clothMag);
    for (let x = 0; x < this.w; x++) if (Math.sin(x * 0.42) + Math.sin(x * 0.19 + 1) > 1.05) for (const [y, h] of [[6, 3], [11, 1], [this.h - 12, 1], [this.h - 9, 4]]) p.rect(x, y, 1, h, C.clothMag2);
    p.rect(0, 0, this.w, 1, C.clothSh); p.rect(0, this.h - 1, this.w, 1, C.wall4); p.rect(0, 0, 1, this.h, C.wall3); p.rect(this.w - 1, 0, 1, this.h, C.wall3); this.c = p.toCanvas();
  }
  take(cat) { this.cat = cat; this.heldT = 0; this.g0 = cat.gy; this.gx = cat.gx; this.slid = cat.gy; this.marks = 1; }
  /** How far the cloth has blown sideways at height j: the cat hangs from the cloth, not from a box. */
  lean(j) { const u = clamp(j / this.h, 0, 1); return this.billow * Math.sin(u * 2.1) + (this.cat ? Math.sin(this.t * 6) * 1.4 * u : 0); }
  update(dt, game) {
    this.t += dt; const L = Math.hypot(this.x1 - this.x0, this.y1 - this.y0);
    if (this.cat) { this.heldT += dt; if (this.heldT - dt < 0.22 && this.heldT >= 0.22 && this.x < this.x1 - 8) game.gust(); const go = this.heldT > 0.22 ? 168 : 24; this.v += (go - this.v) * 2.6 * dt; this.idle = 0; if (game.sound && Math.floor(this.heldT * 5) !== Math.floor((this.heldT - dt) * 5) && this.v > 40) game.sound.creakLine(); }
    else { this.idle += dt; const back = this.idle > 1.2 && this.x > this.x0; this.v += ((back ? -78 : 0) - this.v) * 4 * dt; }
    this.x += (this.v * (this.x1 - this.x0) / L) * dt;
    if (this.x > this.x1) { if (this.v > 60) game.jolt(this); this.x = this.x1; this.v = 0; } if (this.x < this.x0) { this.x = this.x0; this.v = 0; }
    const u = (this.x - this.x0) / (this.x1 - this.x0); this.y = lerp(this.y0, this.y1, u) + 4 * u * (1 - u) * 7 + (this.cat ? 2 : 0);
    const want = this.cat ? 5 + this.v * 0.055 : game.wind * 7; this.billow += (want - this.billow) * 5 * dt;
  }
  draw(g, cx, cy, C) {
    const X = Math.round(this.x), Y = Math.round(this.y);
    for (let j = 0; j < this.h; j++) { const dx = Math.round(this.lean(j) + Math.sin(this.t * 7 - j * 0.3) * 0.9 * (j / this.h)); g.drawImage(this.c, 0, j, this.w, 1, X + dx - cx, Y + j - cy, this.w, 1); }
    if (this.marks) for (const q of [-6, -4, 4, 6]) for (let j = Math.max(1, Math.round(this.g0 - 12)); j < Math.min(this.h - 2, this.slid - 6); j++) { g.fillStyle = C.wall3; g.fillRect(X + Math.round(this.gx + q + this.lean(j)) - cx, Y + j - cy, 1, 1); } // four neat lines, forever
    if (this.cat) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const j = Math.round(this.gy0() - 7 + i * 0.7); g.fillStyle = C.clothSh; g.fillRect(X + Math.round(this.gx + s * (8 + i) + this.lean(j)) - cx, Y + j - cy, 2, 1); }
    for (const q of [4, this.w - 6]) { g.fillStyle = C.ink; g.fillRect(X + q - 1 - cx, Y - 5 - cy, 5, 5); g.fillStyle = C.zinc1; g.fillRect(X + q - cx, Y - 4 - cy, 3, 3); g.fillStyle = C.zinc4; g.fillRect(X + q + 1 - cx, Y - 3 - cy, 1, 1); g.fillStyle = C.wood3; g.fillRect(X + q + 1 - cx, Y - 1 - cy, 1, 3); }
  }
  gy0() { return this.cat ? this.cat.gy : 0; }
  drawRail(g, cx, cy, C, a, b) { // the rope runs from post to post
    for (let x = a; x <= b; x++) { const u = (x - this.x0 - this.w / 2) / (this.x1 - this.x0), y = Math.round(lerp(this.y0, this.y1, u) + 4 * u * (1 - u) * 7) - 5; g.fillStyle = C.wall0; g.fillRect(x - cx, y - cy, 1, 1); g.fillStyle = C.wall4; g.fillRect(x - cx, y + 1 - cy, 1, 1); }
  }
}

// ------------------------------------------------------------------ pots: one push to think about it, one to do it
const POTS = {
  geranium: ['..f.F.f..', '.ffLfFff.', 'fFfLLfFfL', '.LlLlLLl.', '..lLlLl..', '.PPPPPPP.', '.ppppppp.', '..ppppd..', '..ppppd..', '..pppd...'],
  cactus: ['....F....', '...LLl...', '.L.LLl...', '.L.LLl.l.', '.LLLLl.l.', '...LLlll.', '...LLl...', '.PPPPPPP.', '..ppppd..', '..ppppd..', '...ppd...'],
  can: ['......z..', '.zzzz.Z..', 'z...z.Z..', 'z.ZZZZZZ.', '.zZZzzzD.', '..ZZzzzD.', '..ZZzzzD.', '..ZZzzzD.'],
};
export class Pot {
  constructor(x, y, kind, C, ledge) {
    Object.assign(this, { x, y, kind, ledge, st: 'sit', vx: 0, vy: 0, t: 0, slide: 0, w: 9 });
    const teal = kind === 'cactus', m = { f: C.flower, F: C.flower0, L: C.leaf1, l: C.leaf2, P: teal ? C.potTeal : C.potLem, p: teal ? C.potTeal : C.potLem, d: teal ? C.potTeal2 : C.potLem2, z: C.zinc2, Z: C.zinc1, D: C.zinc3 };
    const rows = POTS[kind], tip = rows.map((r, j) => ' '.repeat(Math.floor((rows.length - j) / 4)) + r + ' '.repeat(3 - Math.min(3, Math.floor((rows.length - j) / 4)))); // leaning, drawn by shifting rows
    const side = Array.from({ length: 9 }, (_, i) => rows.map((r) => r[8 - i]).reverse().join('')); // lying down
    this.art = bakeFrames({ up: rows, tip, side }, m, C.ink); this.C = C; this.h = rows.length;
  }
  get live() { return this.st === 'sit' || this.st === 'slide'; }
  get box() { return { x: this.x - 5, y: this.y - this.h, w: 10, h: this.h }; }
  hit(dir, game, hard) {
    if (!this.live) return false;
    game.sound.scrape(); game.wobbling(this, dir); this.st = 'slide'; this.slide = dir * (hard ? 62 : 46); this.wob = 0.35; this.face = dir; return true;
  }
  update(dt, game) {
    this.t += dt; this.wob = Math.max(0, (this.wob || 0) - dt);
    if (this.st === 'slide') {
      this.x += this.slide * dt; this.slide *= 1 - 7 * dt;
      for (const o of game.level.pots) if (o !== this && o.live && o.ledge === this.ledge && (o.x - this.x) * this.face > 0 && Math.abs(o.x - this.x) < 10) { o.st = 'slide'; o.face = this.face; o.slide = this.slide * 1.05; o.wob = 0.3; this.x = o.x - this.face * 10; this.slide *= 0.35; game.sound.scrape(); } // shelf politics
      if (Math.abs(this.slide) < 3) this.st = 'sit';
      if (this.x < this.ledge[0] - 1 || this.x > this.ledge[1] + 1) { this.st = 'fall'; this.vx = this.face * 34; this.vy = -46; this.t = 0; }
    } else if (this.st === 'fall') {
      const py = this.y; this.vy = Math.min(300, this.vy + 900 * dt); this.x += this.vx * dt; this.y += this.vy * dt;
      for (const p of game.things) if (p.potted && Math.abs(p.x - this.x) < 19 && this.y > p.y - 16 && this.y < p.y + 2) { if (p.potted(this, game)) { this.st = 'gone'; return; } }
      if (this.t > 0.12) { const s = game.cat.surfaceAt(this.x, py, this.y + 1); if (s && this.vy > 0) this.smash(game, s.y); }
      if (this.y > game.level.H + 60) { this.st = 'gone'; game.sound.crash(0.5); game.knocked(this); }
    }
  }
  smash(game, y) {
    this.st = 'gone'; const C = this.C; game.sound.crash(1); if (this.kind === 'can') game.sound.bong(); game.shake(0.32); game.knocked(this);
    const cs = this.kind === 'cactus' ? [C.potTeal, C.potTeal2] : this.kind === 'can' ? [C.zinc1, C.zinc3] : [C.potLem, C.potLem2];
    for (let i = 0; i < 12; i++) game.parts.dot(this.x + (Math.random() - 0.5) * 8, y - 3, cs[i % 2], 0.5 + Math.random() * 0.3, (Math.random() - 0.5) * 130, -60 - Math.random() * 90, 420);
    for (let i = 0; i < 7; i++) game.parts.dot(this.x, y - 4, i % 2 ? C.leaf2 : C.flower, 0.6 + Math.random() * 0.4, (Math.random() - 0.5) * 80, -70 - Math.random() * 60, 380);
    game.parts.puff(this.x, y, 6, { power: 0.9, colors: [C.wall1, C.wall2] }); game.litter.push({ x: this.x, y, k: this.kind });
  }
  draw(g, cx, cy) {
    if (this.st === 'gone') return;
    const f = this.st === 'fall' ? (this.t < 0.13 ? this.art.tip : Math.floor(this.t * 9) % 2 ? this.art.side : this.art.up) : this.art.up, s = (this.face || 1) > 0 ? f.r : f.l, w = this.wob > 0 && this.st !== 'fall' ? Math.round(Math.sin(this.wob * 50)) : 0;
    g.drawImage(s, Math.round(this.x) - (f.w >> 1) + w - cx, Math.round(this.y) - f.h + 1 - cy);
  }
}

// ------------------------------------------------------------------ pigeons
const FAT = {
  a: ['......hhhh.....', '.....hhhhhh....', '.....hhhEehYY..', '.....hhhhhhy...', '....NnNnNnh....', '...bbNnNnNnb...', '..bbbbbblllll..', 'dbbDDbbblllllb.', 'ddbDDDbblllllb.', '.ddDDDDbllllb..', '..ddDDbbllll...', '....bbbbbb.....', '.....f..f......', '....ff.ff......'],
  b: ['...............', '.......hhhh....', '......hhhhhh...', '......hhhEehYY.', '....NnNhhhhhy..', '...bbNnNnNnb...', '..bbbbbblllll..', 'dbbDDbbblllllb.', 'ddbDDDbblllllb.', '.ddDDDDbllllb..', '..ddDDbbllll...', '....bbbbbb.....', '....f....f.....', '...ff...ff.....'],
  puff: ['.....hhhhh.....', '....hhhhhhh....', '...hhhhEehhYY..', '..NnhhhhhhhyN..', '.bNnNnNnNnNnNb.', 'bbbNnNnNnNnllb.', 'bbbbbbblllllllb', 'dbbDDbbllllllbb', 'dbDDDDbbllllllb', 'ddDDDDDblllllbb', '.ddDDDbblllllb.', '..bbbbbbbbbbb..', '.....f...f.....', '....ff..ff.....'],
  run: ['...............', '...............', '..........hhhh.', '.........hhhEeh', '.....NnNnhhhhYY', '..bbbbNnNnhhhy.', 'dbbDDbbblllhh..', 'ddDDDDbblllll..', '.dDDDDbbllllb..', '..ddDDbbllll...', '....bbbbbbb....', '....f...f......', '...ff....f.....', '..........f....'],
  up: ['..D....D.......', '..DD..DDD......', '.dDDDDDDDhhhh..', '..dDDDDDhhEehY.', '...bDDDNnhhhh..', 'dbbbbbNnNnb....', 'ddbbbbblllll...', '..bbbbblllll...', '....bbblll.....', '.....f.f.......'],
  down: ['..........hhhh.', '.........hhEehY', '...bbbbNnNhhh..', 'dbbbbbNnNnb....', 'ddbDDDblllll...', '..DDDDDbllll...', '..dDDDDbll.....', '...dDDd........', '....dd.f.......', '...............'],
};
export const pigArt = (C) => bakeFrames(FAT, { h: C.pig2, E: C.eyeP, e: C.ink, Y: C.beak, y: C.beak, N: C.neck, n: C.neck2, b: C.pig1, l: C.pig0, d: C.pig3, D: C.pig2, f: C.foot }, C.ink);
/** A pigeon who owns this roof. Struts, stops, swells, charges. Any paw at all sends it off in a fluster. */
export class FatPigeon {
  constructor(a, b, y, C, art) { Object.assign(this, { a, b, y, x: (a + b) / 2, C, art, face: -1, st: 'walk', t: 0, vx: 0, vy: 0, w: 14, h: 13, hat: null }); }
  get live() { return this.st === 'walk' || this.st === 'swell' || this.st === 'charge' || this.st === 'huff' || this.st === 'curious' || this.st === 'proud'; }
  get box() { return { x: this.x - 7, y: this.y - 14, w: 14, h: 14 }; }
  hit(dir, game) { if (!this.live) return false; this.fly(dir, game); return true; }
  fly(dir, game) { this.give(game); this.st = 'fly'; this.t = 0; this.face = dir; this.vx = dir * 95; this.vy = -130; game.sound.wings(1.2); game.sound.coo(1, 1.5); game.feathers(this.x, this.y - 8, 9); game.met('pigeon'); }
  /** Caught wearing it: the cat takes the bell back. */
  give(game) { if (!this.loot) return; this.loot = false; game.bells = Math.min(9, game.bells + 1); game.hud = 3.2; game.sound.bellBack(); for (let i = 0; i < 5; i++) game.parts.sparkle(this.x, this.y - 10, '#ffd84a', 0.6, (Math.random() - 0.5) * 60, -40); }
  potted(pot, game) { if (!this.live) return false; this.give(game); this.st = 'hat'; this.t = 0; this.hat = pot; game.sound.bong(); game.shake(0.25); game.feathers(this.x, this.y - 8, 5); game.knocked(pot); return true; }
  /** Something is moving on the shelf above. A pigeon has to know. */
  peek(x) { if (this.st !== 'walk' && this.st !== 'huff' && this.st !== 'curious') return; if (this.st !== 'curious') this.t = 0; this.st = 'curious'; this.tx = clamp(x, this.a - 6, this.b); }
  update(dt, game) {
    this.t += dt; this.shoveT = Math.max(0, (this.shoveT || 0) - dt); this.calm = Math.max(0, (this.calm || 0) - dt); const c = game.cat, dx = c.x - this.x, near = Math.abs(dx) < 88 && Math.abs(c.y - this.y) < 20;
    if (this.st === 'walk') {
      this.x += this.face * 17 * dt; if (this.x < this.a) { this.x = this.a; this.face = 1; } if (this.x > this.b) { this.x = this.b; this.face = -1; }
      if (near && this.t > 0.35 && !this.calm && c.invul <= 0 && game.state === 'play') { this.st = 'swell'; this.t = 0; this.face = dx > 0 ? 1 : -1; game.sound.coo(1.3, 0.8); }
    } else if (this.st === 'swell') { if (this.t > 0.75) { this.st = 'charge'; this.t = 0; game.sound.wings(0.6); } }
    else if (this.st === 'charge') { this.x = clamp(this.x + this.face * 82 * dt, this.a - 4, this.b + 4); if (this.t > 0.85 || this.x <= this.a - 4 || this.x >= this.b + 4) { this.st = 'huff'; this.t = 0; } }
    else if (this.st === 'curious') { const d = this.tx - this.x; if (Math.abs(d) > 2) { this.face = Math.sign(d); this.x += this.face * 46 * dt; } else if (this.t > 1.2 && Math.random() < dt) game.sound.coo(0.5, 1.4); if (this.t > 4.5) { this.st = 'walk'; this.t = 0; } }
    else if (this.st === 'proud') { // it has a bell now. It has always wanted a bell
      if (this.t < 0.7) this.face = 1; else { this.face = Math.sin(this.t * 2.6) > 0 ? 1 : -1; const k = Math.floor(this.t * 5); if (k !== this.jk) { this.jk = k; game.sound.jingle(0.8); } } if (this.t > 0.7 && this.t < 1.4 && c.onGround) c.lookT = Math.max(c.lookT, 0.3); if (this.t > 5) { this.st = 'walk'; this.t = 0; } }
    else if (this.st === 'huff') { if (this.t > 1.7) { this.st = 'walk'; this.t = 0; this.face = -this.face; } }
    else if (this.st === 'fly') { this.vy += (this.t < 0.25 ? 260 : -170) * dt; this.x += this.vx * dt; this.y += this.vy * dt; if (this.t > 4) this.st = 'gone'; }
    else if (this.st === 'hat') { this.x += this.face * 34 * dt * (Math.sin(this.t * 3) > -0.3 ? 1 : -0.4); if (this.x < this.a) this.face = 1; if (this.x > this.b) this.face = -1; if (this.t > 1 && Math.random() < dt * 0.5) game.sound.coo(0.6, 1.2); return; }
    if (!this.live) return;
    const B = this.box, q = c.box;
    if (c.state !== 'script' && q.x < B.x + B.w && q.x + q.w > B.x && q.y < B.y + B.h && q.y + q.h > B.y) {
      if (c.pounce > 0 || (c.vy > 30 && c.y < this.y - 5 && !c.onGround)) { this.fly(c.face, game); c.bounceOff(); game.stop(0.05); game.shake(0.2); game.sound.smack(); }
      else if (this.st === 'charge') { if (c.invul <= 0) { const got = game.lose('bonk', Math.sign(c.x - this.x) || -this.face); this.st = got ? 'proud' : 'huff'; this.t = 0; this.calm = 5; if (got) { this.loot = true; game.dropped.pop(); } } }
      else if (this.shoveT <= 0 && c.invul <= 0) { // a warning: chest out, one push
        const d = Math.sign(c.x - this.x) || -this.face; this.shoveT = 0.5; c.shove(d); game.sound.coo(1.2, 0.7); game.sound.wings(0.4); this.face = d; if (this.st !== 'swell' && !(this.calm > 0)) { this.st = 'swell'; this.t = 0; }
      }
    }
  }
  frame() { if (this.st === 'proud') return this.t < 0.7 ? 'b' : Math.floor(this.t * 5) % 2 ? 'puff' : 'a'; if (this.st === 'swell') return this.t < 0.1 ? 'a' : 'puff'; if (this.st === 'charge') return Math.floor(this.t * 14) % 2 ? 'run' : 'b'; if (this.st === 'fly') return Math.floor(this.t * 16) % 2 ? 'up' : 'down'; if (this.st === 'huff') return 'a'; if (this.st === 'curious') return Math.abs(this.tx - this.x) > 2 ? (Math.floor(this.t * 12) % 2 ? 'a' : 'b') : 'a'; return Math.floor(this.t * (this.st === 'hat' ? 9 : 5)) % 2 ? 'a' : 'b'; }
  draw(g, cx, cy) {
    if (this.st === 'gone') return;
    const f = this.art[this.frame()], s = this.face > 0 ? f.r : f.l, sh = this.st === 'swell' && this.t > 0.35 ? Math.round(Math.sin(this.t * 70)) : 0, x = Math.round(this.x) + sh - (f.w >> 1) - cx, y = Math.round(this.y) - f.h + 1 - cy;
    g.drawImage(s, x, y);
    if (this.hat) { const h = this.hat.art.up; g.save(); g.translate(Math.round(this.x) + this.face * 2 - cx, y + 9); g.scale(1, -1); g.drawImage(h.r, -(h.w >> 1), 0); g.restore(); }
    if (this.loot) { const sw = this.st === 'proud' && this.t > 0.7 ? Math.round(Math.sin(this.t * 15) * 2) : 0, bx = Math.round(this.x) + this.face * 3 - cx - 3 + sw, by = y + 9; g.fillStyle = '#2c6be0'; g.fillRect(bx - 3 - sw, by - 3, 13, 2); g.fillStyle = this.C.ink; g.fillRect(bx - 1, by - 2, 10, 8); g.fillRect(bx - 2, by + 5, 12, 4); g.fillStyle = '#ffc928'; g.fillRect(bx, by - 1, 8, 7); g.fillRect(bx - 1, by + 6, 10, 2); g.fillStyle = '#fff3b0'; g.fillRect(bx + 1, by - 1, 2, 6); g.fillStyle = '#d08a1c'; g.fillRect(bx + 6, by, 2, 6); g.fillStyle = this.C.ink; g.fillRect(bx + 3 + sw, by + 8, 2, 2); if (this.st === 'proud' && this.t > 0.7) { const k = Math.floor(this.t * 6) % 3; g.fillStyle = this.C.ui; for (const [a, b] of [[-9, 2], [10, 0], [-6, -7], [8, -8]]) if ((a + b + k) % 3 === 0) { g.fillRect(bx + a, by + b, 1, 3); g.fillRect(bx + a - 1, by + b + 1, 3, 1); } } }
    if (this.st === 'curious' && Math.abs(this.tx - this.x) <= 2) { g.fillStyle = this.C.ui; const qx = x + (f.w >> 1) - 2, qy = y - 9 - (Math.floor(this.t * 3) % 2); for (const [a, b, w] of [[0, 0, 3], [3, 1, 1], [2, 2, 1], [1, 3, 1], [1, 5, 1]]) g.fillRect(qx + a, qy + b, w, 1); }
    if (this.st === 'swell') { g.fillStyle = this.C.ui; const k = Math.floor(this.t * 12) % 2; g.fillRect(x + (f.w >> 1) - 1, y - 8 - k, 2, 4); g.fillRect(x + (f.w >> 1) - 1, y - 3 - k, 2, 1); }
  }
}
const SMALL = {
  sit: ['.hh....', 'Yhhn...', '.bnbb..', '.lbbDb.', '.lllDDd', '..ll...', '..f.f..'], peck: ['.......', '.......', '.bbbb..', '.lbbDb.', 'hhllDDd', 'Yh.l...', '..f.f..'],
  up: ['...DD..', '.hhDD..', 'YhhbDb.', '..lbbbd', '...ll..', '.......', '.......'], down: ['.......', '.hh....', 'Yhhbbb.', '..lDDbd', '...DD..', '...D...', '.......'],
};
export const smallArt = (C) => { const m = { h: C.pig2, Y: C.beak, n: C.neck, b: C.pig1, l: C.pig0, D: C.pig2, d: C.pig3, f: C.foot }, F = {}; for (const [k, r] of Object.entries(SMALL)) F[k] = r.map((s) => [...s].reverse().join('')); return bakeFrames(F, m, C.ink); };
/** A row of pigeons with one mind. Stalk and they let you come close; gallop and the sky is full of them. */
export class Flock {
  constructor(spots, C, art, seed = 1) { const r = rng(seed); this.C = C; this.art = art; this.birds = spots.map(([x, y]) => ({ hx: x, hy: y, x, y, st: 'sit', t: r() * 4, face: r() < 0.5 ? 1 : -1, vx: 0, vy: 0, r: r() })); this.mx = spots.reduce((a, s) => a + s[0], 0) / spots.length; }
  update(dt, game) {
    const c = game.cat, sneaky = c.low && c.onGround; let went = 0;
    for (const b of this.birds) {
      b.t += dt; const d = Math.abs(c.x - b.x);
      if (b.st === 'sit') {
        const near = Math.abs(c.y - b.y) < 46 && d < (sneaky ? 9 : Math.abs(c.vx) > 70 ? 34 + b.r * 22 : 24 + b.r * 8);
        if (near || (game.startle > 0 && d < 130) || (this.panic > 0 && b.r < this.panic * 6)) { b.st = 'fly'; b.t = 0; b.face = b.x > c.x ? 1 : -1; if (b.r < 0.25) b.face *= -1; b.vx = b.face * (46 + b.r * 58); b.vy = -92 - ((b.r * 7.3) % 1) * 66; went++; }
        else if (b.t > 3 + b.r * 3) { b.t = 0; if (b.r > 0.5) b.face = -b.face; }
      } else if (b.st === 'fly') { b.vy += (b.t < 0.5 ? 40 : -26) * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.t > 6 + b.r * 3) { b.st = 'back'; b.x = b.hx + b.face * 150; b.y = b.hy - 130; } }
      else { const ex = b.hx - b.x, ey = b.hy - b.y, q = Math.hypot(ex, ey); if (q < 2) { b.x = b.hx; b.y = b.hy; b.st = 'sit'; b.t = 0; } else { const s = Math.min(78, 14 + q * 2); b.x += (ex / q) * s * dt; b.y += (ey / q) * s * dt; b.face = ex > 0 ? 1 : -1; if (Math.abs(c.x - b.hx) < 60 && Math.abs(c.y - b.hy) < 50 && q < 50) { b.st = 'fly'; b.t = 2; b.vx = -b.face * 60; b.vy = -60; } } }
    }
    this.panic = Math.max(0, (this.panic || 0) - dt);
    if (went) { this.panic = 0.2; game.sound.wings(Math.min(1.3, 0.5 + went * 0.25)); game.feathers(c.x + c.face * 14, c.y - 12, Math.min(5, went * 2)); game.met('flock'); }
  }
  draw(g, cx, cy) { for (const b of this.birds) { const f = this.art[b.st === 'sit' ? (Math.sin(b.t * 3.1 + b.r * 9) > 0.8 ? 'peck' : 'sit') : Math.floor(b.t * 15 + b.r * 9) % 2 ? 'up' : 'down'], x = Math.round(b.x) - (f.w >> 1) - cx; if (x > -12 && x < 330) g.drawImage(b.face > 0 ? f.r : f.l, x, Math.round(b.y) - f.h + 1 - cy); } }
}

/** A small pigeon who practises. Bum down, wiggle, up on the ledge, down again. Watch it and you know how. */
export class Teacher {
  constructor(x, y, tx, ty, art) { Object.assign(this, { x0: x, y0: y, tx, ty, x, y, art, st: 'sit', t: 0, face: 1 }); }
  update(dt, game) {
    this.t += dt; const c = game.cat, seen = Math.abs(c.x - this.x0) < 150;
    if (this.st === 'sit' && this.t > 0.7 && seen) { this.st = 'wiggle'; this.t = 0; }
    else if (this.st === 'wiggle' && this.t > 1) { this.st = 'up'; this.t = 0; game.sound.wings(0.35); }
    else if (this.st === 'up') { const u = Math.min(1, this.t / 0.5); this.x = this.x0 + (this.tx - this.x0) * u; this.y = this.y0 + (this.ty - this.y0) * u - Math.sin(u * Math.PI) * 20; if (u >= 1) { this.st = 'top'; this.t = 0; } }
    else if (this.st === 'top' && this.t > 1.4) { this.st = 'down'; this.t = 0; this.face = -1; }
    else if (this.st === 'down') { const u = Math.min(1, this.t / 0.7); this.x = this.tx + (this.x0 - this.tx) * u; this.y = this.ty + (this.y0 - this.ty) * u * u - Math.sin(u * Math.PI) * 8; if (u >= 1) { this.st = 'sit'; this.t = 0; this.face = 1; } }
  }
  draw(g, cx, cy) { const w = this.st === 'wiggle', f = this.art[w ? 'peck' : this.st === 'up' || this.st === 'down' ? (Math.floor(this.t * 16) % 2 ? 'up' : 'down') : 'sit'], x = Math.round(this.x) + (w && this.t > 0.25 ? Math.round(Math.sin(this.t * 34)) : 0) - (f.w >> 1) - cx; g.drawImage(this.face > 0 ? f.r : f.l, x, Math.round(this.y) - f.h + 1 - cy); }
}
/** Somebody else's cat, at a window, with nowhere to be. It watches you go by. */
const NEIGHBOUR = ['.v...v........', '.vv.vvv.......', '.vvvvvvv......', '.veevveev.....', '.vevvvvev.....', '.vvcnncvv.....', '..vccccv......', '..vvccvvvvv...', '.vvcccvvvvvv..', '.vvcccvvvvvvv.', '.vvcccvvvvvvv.', '.cccvcccvvvvv.'];
export class Neighbour {
  constructor(x, y, C) { Object.assign(this, { x, y, C, t: 0 }); const m = { v: C.clothVio, c: C.cloth0, n: C.clothMag, e: C.clothLem, V: C.clothVio2 }; this.art = bakeFrames({ a: NEIGHBOUR, b: NEIGHBOUR.map((r, i) => (i === 3 ? '.vvvvvvvv.....' : r)) }, m, C.ink); }
  update(dt, game) { this.t += dt; this.face = game.cat.x < this.x ? -1 : 1; if (this.t > 5 && Math.abs(game.cat.x - this.x) < 60) { this.t = 0; } }
  draw(g, cx, cy) { const f = this.art[this.t % 3.4 < 0.16 ? 'b' : 'a'], x = Math.round(this.x) - 5 - cx, y = Math.round(this.y) - f.h + 1 - cy, C = this.C; g.drawImage(this.face > 0 ? f.l : f.r, x, y); const s = Math.round(Math.sin(this.t * 1.8) * 2), tx = this.face > 0 ? x + 1 : x + f.w - 2; for (let j = 0; j < 8; j++) { const q = tx + Math.round((s * j * j) / 50); g.fillStyle = C.ink; g.fillRect(q - 1, y + f.h - 2 + j, 4, 1); g.fillStyle = C.clothVio2; g.fillRect(q, y + f.h - 2 + j, 2, 1); } }
}

// ------------------------------------------------------------------ fish, and the box
const FISH = { a: ['...aa.......', '.aaaaab..b..', 'aeaaabbbbb..', 'aaaaabbbcb..', '.abbbbc..b..', '...cc.......'], b: ['...aa.......', '.aaaaab.b...', 'aeaaabbbbb..', 'aaaaabbbcc..', '.abbbbc...b.', '...cc.......'] };
export const fishArt = (C) => bakeFrames(FISH, { a: C.fish0, b: C.fish1, c: C.fish2, e: C.ink }, C.ink);
export class Fish {
  constructor(x, y, art) { Object.assign(this, { x, y, art, got: false, t: x % 5 }); }
  update(dt, game) { this.t += dt; if (this.got) return; const c = game.cat; if (Math.abs(c.x - this.x) < 13 && Math.abs(c.y - 8 - this.y) < 14) { this.got = true; game.fish(this); } }
  draw(g, cx, cy) { if (this.got) return; const f = this.art[Math.floor(this.t * 4) % 2]; const q = this.art[Math.floor(this.t * 4) % 2 ? 'a' : 'b']; g.drawImage(q.r, Math.round(this.x) - 7 - cx, Math.round(this.y - 3 + Math.sin(this.t * 2.6) * 1.6) - cy); void f; }
}
export function boxArt(C) {
  const W = 26, H = 16, back = new Pix(W + 10, H + 8), front = new Pix(W + 10, H + 8), x = 5, y = 7;
  back.rect(x, y, W, 5, C.card3); back.poly([[x, y], [x - 4, y - 5], [x + 8, y - 5], [x + 11, y]], C.card1); back.poly([[x + W, y], [x + W + 4, y - 4], [x + W - 8, y - 5], [x + W - 11, y]], C.card2); back.outline(C.ink);
  front.rect(x, y + 2, W, H - 3, C.card1); front.rect(x, y + 2, W, 1, C.card0); front.rect(x + W - 5, y + 3, 5, H - 4, C.card2); for (let j = y + 3; j < y + H - 1; j++) if (j % 2) front.set(x + W - 6, j, C.card2);
  front.rect(x + 9, y + 2, 5, 5, C.tape); front.rect(x + 9, y + 6, 5, 1, C.card0); front.rect(x, y + H - 2, W, 1, C.card2);
  front.poly([[x, y + 3], [x + W * 0.42, y + 3], [x + W * 0.36, y + 8], [x - 4, y + 7]], C.card0); front.line(x - 4, y + 7, x + Math.round(W * 0.36), y + 8, C.card2);
  for (const [a, b] of [[14, 9], [13, 10], [14, 10], [15, 10], [12, 11], [13, 11], [14, 11], [15, 11], [16, 11], [18, 9], [17, 10], [18, 10], [19, 10], [16, 11], [17, 11], [18, 11], [19, 11], [20, 11]]) front.set(x + a - 7, y + b, C.card3); for (const a of [14, 18]) front.rect(x + a - 7, y + 12, 1, 2, C.card3); front.rect(x + 5, y + 14, 9, 1, C.card3); // this way up
  front.outline(C.ink);
  return { back: back.toCanvas(), front: front.toCanvas(), ox: -(W / 2) - 5, oy: -(H + 6) };
}
export class CardBox {
  constructor(x, y, id, art) { Object.assign(this, { x, y, id, art, st: 'open', t: 0, wob: 0 }); }
  update(dt, game) {
    this.t += dt; this.wob = Math.max(0, this.wob - dt); const c = game.cat;
    if (this.st === 'open' && c.state === 'free' && Math.abs(c.x - this.x) < 13 && Math.abs(c.y - this.y) < 14 && game.state === 'play') { this.st = 'in'; this.t = 0; game.enterBox(this); }
  }
  at(k) { return this.wob > 0 ? Math.round(Math.sin(this.wob * 46) * 1.4) * k : 0; }
  drawBack(g, cx, cy) { g.drawImage(this.art.back, Math.round(this.x) + this.art.ox + this.at(1) - cx, Math.round(this.y) + this.art.oy - cy); }
  drawFront(g, cx, cy) { g.drawImage(this.art.front, Math.round(this.x) + this.art.ox + this.at(1) - cx, Math.round(this.y) + this.art.oy - cy); }
}
