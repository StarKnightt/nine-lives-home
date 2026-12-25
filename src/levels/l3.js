// Level 3, FISH DAY: the market hall. One idea: do not be seen. Under a cloth, behind a skirt, inside a basket.
import { Pix, clamp } from 'kit/pix.js';
import { Weather } from 'kit/fx.js';
import * as A from './l3art.js';
import { GY } from './l3art.js';
import { Level, S } from './level.js';
import { PAL as C } from '../pal/l3.js';
import { Pot, Fish, CardBox, fishArt, boxArt } from '../things.js';
import { Post, postArt } from '../post.js';
import { Seller, Cloth, Walker, Basket, Crab, Octo, Lamp, Climber, hand } from './l3things.js';
import { Crabzilla } from './l3boss.js';

const W = 3060, H = 240, ARENA = [2320, 2640];
export class Market extends Level {
  constructor() {
    super(); this.id = 3; this.name = 'FISH DAY'; this.W = W; this.H = H; this.song = 'l3'; this.C = C; this.indoors = true; this.anchorY = 0.62; this.maxX = 2840; this.start = { x: 70, y: GY }; this.endX = 2796; this.amb = { crowd: 0.5 }; this.hand = hand;
    this.solids = [S(0, GY, W, 60, 'floor', 'tile'), S(438, GY - 52, 26, 52, 'crate', 'wood'), S(464, GY - 22, 24, 22, 'crate', 'wood'), S(1150, GY - 30, 56, 30, 'tank', 'metal'), S(1410, 122, 40, 84, 'crate', 'wood'), S(2130, 108, 30, 98, 'crate', 'wood'), S(2160, 160, 26, 46, 'crate', 'wood')];
    this.plats = [
      { x: 187, y: 170, w: 246, kind: 'counter', snd: 'wood' }, { x: 185, y: 98, w: 250, kind: 'awning', snd: 'cloth' }, { x: 657, y: 170, w: 156, kind: 'counter', snd: 'wood' }, { x: 655, y: 98, w: 160, kind: 'awning', snd: 'cloth' },
      { x: 1242, y: 170, w: 156, kind: 'counter', snd: 'wood' }, { x: 1240, y: 98, w: 160, kind: 'awning', snd: 'cloth' }, { x: 1290, y: 58, w: 190, kind: 'girder', snd: 'metal' }, { x: 1526, y: 58, w: 176, kind: 'girder', snd: 'metal' },
      { x: 1687, y: 170, w: 136, kind: 'counter', snd: 'wood' }, { x: 1685, y: 98, w: 140, kind: 'awning', snd: 'cloth' }, { x: 1950, y: 66, w: 250, kind: 'girder', snd: 'metal' }, { x: 2366, y: 174, w: 74, kind: 'table', snd: 'wood' }, { x: 2522, y: 174, w: 74, kind: 'table', snd: 'wood' },
      { x: 19, y: GY - 32, w: 24, kind: 'barrel', snd: 'wood' }, { x: 1979, y: GY - 32, w: 24, kind: 'barrel', snd: 'wood' }, { x: -6, y: GY - 24, w: 24, kind: 'crate', snd: 'wood' }, { x: 818, y: 134, w: 26, kind: 'crate', snd: 'wood' }, { x: 440, y: 134, w: 22, kind: 'crate', snd: 'wood' }, { x: 1828, y: 134, w: 26, kind: 'crate', snd: 'wood' },
    ];
    this.climbs = [{ x: 2106, y: 66, w: 24, h: 136, kind: 'cloth' }];
    this.A = { fish: fishArt(C), box: boxArt(C), post: postArt(C) };
    { const p = new Pix(62, 44); A.box(p, 1, 8, 60, 35, 'wood'); for (let i = 0; i < 60; i++) { const t = 3 + ((i * 7) % 4); p.rect(1 + i, 9 - t, 1, t, C.ice1); p.set(1 + i, 9 - t, C.ice0); } p.outline(C.ink); this.A.crate = p.toCanvas(); }
    this.motes = new Weather('petals', { VW: 320, VH: 180, slant: 0.05, layers: [{ n: 9, f: 0.5, v: 4, size: 1, sway: 12, colors: [C.ice0] }, { n: 6, f: 1, v: 6, size: 1, sway: 10, colors: [C.cv0, C.sun0] }] });
    this.hints = [{ id: 'boop', x: () => (this.boss.st === 'peek' && this.boss.t > 0.5 ? this.boss.px : -999), y: 150, r: 80, keys: () => ['X'], done: () => this.boss.boops > 0 }];
    this.meta = { sky: [C.sky0, C.sky1, C.sky2, C.sky3], subject: { name: 'the market hall and its stalls', x: [0, W] }, feel: { flatX: 1120, ledge: { x: 1120, y: GY, plat: 'floor' } } };
    const G = 'none:30;start;none:60;', at = (x, y, s = '') => G + 'warp:' + x + ',' + y + ';none:40' + s; this.route = G + 'to:150;none:20'; this.shots = [{ name: '1-title', steps: 'none:150', title: true }, { name: '2-stall', steps: at(150, GY) }, { name: '3-cloth', steps: at(384, GY) }, { name: '4-crowd', steps: at(700, GY) }, { name: '5-octopus', steps: at(1120, GY) }, { name: '6-girder', steps: at(1400, 58) }, { name: '7-square', steps: at(1600, GY) }, { name: '8-net', steps: at(2020, GY) }, { name: '9-crab', steps: at(2420, GY, ';none:200') }, { name: '10-gate', steps: at(2760, GY) }];
  }
  populate() {
    const { fish, box, post } = this.A; this.found3 = false; this.arm = null; this.arena = null;
    this.sellers = [new Seller({ x: 310, reach: 102, work: 3, look: 2.6, out: 140 }), new Seller({ x: 735, reach: 150, work: 3.2, look: 3, out: 545 }), new Seller({ x: 1755, reach: 186, work: 3, look: 3.1, out: 1480 })];
    this.cloths = [new Cloth(196, 80, 'mag'), new Cloth(344, 80, 'mag'), new Cloth(2371, 64, 'sun'), new Cloth(2527, 64, 'ult'), new Cloth(1726, 60, 'iron')]; this.tables = this.cloths.slice(2, 4);
    this.walkers = Array.from({ length: 5 }, (_, i) => new Walker(500 + i * 112, 500, 1060, 36, [0, 3, 1, 2, 0][i]));
    this.basket = new Basket(1510); this.octo = new Octo(1178, GY - 30);
    this.crabs = [new Crab(1300, 1236, 1396), new Crab(2020, 1996, 2050), new Crab(2166, 2142, 2190, 66), new Crab(2208, 2192, 2224)];
    this.pots = [new Pot(320, 170, 'can', C, [188, 432]), new Pot(1300, 170, 'can', C, [1244, 1396]), new Pot(1372, 170, 'cactus', C, [1244, 1396])];
    this.fishes = [new Fish(236, 160, fish), new Fish(735, 160, fish), new Fish(1510, GY - 6, fish), new Fish(1560, 48, fish), new Fish(1748, 88, fish), new Fish(2286, 196, fish)]; this.boxes = [new CardBox(236, 98, 0, box), new CardBox(1664, 58, 1, box), new CardBox(1972, 66, 2, box)];
    this.posts = [new Post(1092, GY, post), new Post(2262, GY, post)]; this.kind = false; this.eyes = { late: true, kind: 'eyes', update() {}, draw: (g, cx, cy, game) => this.boss.lateEyes(g, cx, cy, game) }; this.extras = [new Climber(2118, 84, 200), this.octo, ...this.crabs, new Lamp(1440, 0, 26), new Lamp(1600, 0, 22), new Lamp(2230, 0, 56), new Lamp(560, 0, 60), new Lamp(880, 0, 46), ...this.cloths, this.eyes, this.basket, ...this.walkers];
    this.boss = new Crabzilla(2481, { arena: ARENA, from: (c) => c.x > 2376 && c.onGround }); this.train = null; this.lookX = 0;
  }
  arrive() {}
  update(dt, game) {
    this.t += dt; const c = game.cat; this.motes.update(dt, 0.2); for (const s of this.sellers) s.update(dt, game);
    game.hidden = this.cloths.some((q) => q.hides(c)) || this.walkers.some((q) => q.hides(c)) || this.basket.hides(c);
    for (const f of this.fishes) if (f.got && !f.told) { f.told = true; for (const s of this.sellers) if (Math.abs(f.x - s.x0) < 130 && f.y > 100) s.hear(c.x); }
    if (this.train) { this.train.x += this.train.v * dt; if (Math.floor(this.train.x / 34) !== this.tk) { this.tk = Math.floor(this.train.x / 34); game.sound.land(0.35); } }
  }
  gift(x) { const f = new Fish(x, GY - 6, this.A.fish); this.fishes.push(f); return f; }
  meowed(game) { for (const s of this.sellers) s.hear(game.cat.x); }
  finished(game) { return !this.arena && super.finished(game); }
  /** The five past twelve, going the right way. */
  farewell(c, t, game) {
    if (!this.train) { this.train = { x: 2540, v: 96 }; this.lookX = 24; game.sound.hey(); }
    const T = this.train, top = 141; T.v = t < 1.4 ? 96 : t < 5 ? 40 : 40 + (t - 5) * 90;
    if (t < 1.9) game.setFace({ eyes: t > 1 ? 'wide' : 'open' }, 0.1); else if (t < 2.35) { c.scriptPose = 'wiggle'; c.face = 1; }
    else if (t < 2.95) { const u = (t - 2.35) / 0.6; if (!this.hopY) { this.hopY = c.y; this.hopX = c.x; game.sound.hop(true); game.sound.cat('mrrp', 0.8); } c.scriptPose = u < 0.5 ? 'jump' : 'fall'; c.x = this.hopX + u * 46; c.y = this.hopY + (top - this.hopY) * u - Math.sin(u * Math.PI) * 34; this.off = T.x - c.x; }
    else { if (!this.sat) { this.sat = true; game.sq.hit(1.2, 0.8); game.sound.land(0.6); } c.scriptPose = 'sit'; c.y = top; c.x = T.x - this.off; if (t > 3.8) game.setFace({ view: 'front', eyes: t > 4.4 && t < 4.7 ? 'shut' : 'open' }, 0.1); }
    return t > 6.6;
  }
  paint() {
    this.farHall = A.hall(680, 180); this.ironRow = A.iron(1700, H); this.wagon = A.wagon(); const back = new Pix(W, H), px = new Pix(W, H), fr = new Pix(W, H);
    const ST = [[190, 240, 'mag', 5], [660, 150, 'sun', 9], [1245, 150, 'ult', 14], [1690, 130, 'iron', 21]]; for (const [x, w, k, s] of ST) A.stall(back, x, w, k, s);
    A.yard(back, 2700, W, H);
    A.floor(px, 0, W, GY, H - GY); for (const [x, w, k, s] of ST) { A.counter(px, x, w, s); A.stallFront(px, x, w, k); }
    A.box(px, 280, GY - 32, 28, 32, 'blue', {}); A.box(px, 309, GY - 20, 28, 20, 'wood', { ice: true }); // between the two cloths: no cover
    A.barrel(px, 668, GY); A.barrel(px, 692, GY); A.box(px, 722, GY - 20, 34, 20, 'teal', { ice: true }); A.box(px, 762, GY - 30, 40, 30, 'wood');
    A.box(px, 1250, GY - 20, 32, 20, 'blue', { ice: true }); A.barrel(px, 1290, GY); A.box(px, 1320, GY - 32, 36, 32, 'wood'); A.barrel(px, 1366, GY, 22, 26); A.box(px, 1694, GY - 32, 30, 32, 'teal'); A.box(px, 1788, GY - 20, 30, 20, 'wood', { ice: true });
    A.box(px, 464, GY - 22, 24, 22, 'blue'); A.box(px, 438, GY - 26, 26, 26, 'wood'); A.box(px, 438, GY - 52, 26, 26, 'teal'); A.box(px, 440, 134, 22, 20, 'blue', { ice: true }); A.tank(px, 1150, GY, 56, 38); for (let j = 0; j < 4; j++) A.box(px, 1410, 122 + j * 21, 40, 21, ['teal', 'wood', 'blue', 'wood'][j], j ? {} : { ice: true });
    for (let j = 0; j < 4; j++) A.box(px, 2130, 108 + j * 24.5 | 0, 30, 25, ['wood', 'blue', 'teal', 'wood'][j]); A.box(px, 2160, 160, 26, 23, 'blue'); A.box(px, 2160, 183, 26, 23, 'wood');
    A.girder(px, 1290, 58, 190); A.girder(px, 1526, 58, 176); A.girder(px, 1950, 66, 250); for (const x of [1296, 1470, 1532, 1692, 1956, 2190]) px.rect(x, 0, 2, x < 1900 ? 58 : 66, C.iron3); A.net(px, 2106, 68, 24, 134);
    for (const x of [2366, 2522]) { px.rect(x, 174, 74, 3, C.wood1); px.rect(x, 174, 74, 1, C.wood0); px.rect(x, 176, 74, 1, C.wood3); for (const q of [x + 6, x + 65]) px.rect(q, 177, 3, GY - 177, C.wood2); px.rect(x + 6, 188, 62, 2, C.wood3); }
    for (const x of [818, 1828]) for (let j = 0; j < 3; j++) A.box(px, x, 134 + j * 24, 26, 24, ['wood', 'teal', 'blue'][j]); /* a way up to the awning */ A.barrel(px, 20, GY); A.box(px, -6, GY - 24, 24, 24, 'wood'); A.barrel(px, 1980, GY); A.gate(px, 2692, GY, 116); A.fence(px, 2706, W, GY);
    // light comes down through the roof in long panes, and lies on the tiles
    const lit = new Pix(1, 1); void lit; A.shade(px, 0, GY - 1, W, GY, () => 0); A.mirror(px, GY, H - GY);
    // two towers of boxes close to the eye: people come out from behind one and go in behind the other
    for (const x of [474, 1040]) { for (let j = 0; j < 5; j++) A.box(fr, x + (j % 2) * 3, GY + 6 - 26 * (j + 1), 46, 26, ['blue', 'wood', 'teal', 'blue', 'wood'][j], j === 4 ? { ice: true } : {}); A.shade(fr, x, 0, x + 50, GY + 8, (X) => (X - x) / 60); }
    this.back = back.toCanvas(); this.world = px.toCanvas(); this.front = fr.toCanvas();
  }
  drawFar(g, cx, cy) { const o = -Math.round(cx * 0.12); g.drawImage(this.farHall, o, 0); g.drawImage(this.ironRow, -Math.round(cx * 0.5), 14 - Math.round((cy - 60) * 0.4)); this.motes.draw(g, 0, cx);
    // the other customers never stand still
    for (let i = 0; i < 9; i++) { const v = i % 2 ? 7 : -6, X = ((((i * 71 + this.t * v - cx * 0.12) % 400) + 400) % 400) - 40, y = 113 + (i % 3) * 2 - (Math.floor(this.t * 3 + i) % 2); g.fillStyle = C.hall2; g.fillRect(Math.round(X) + 1, y - 5, 4, 5); g.fillStyle = i % 3 ? C.hall4 : C.hMag; g.fillRect(Math.round(X), y, 7, 20); g.fillStyle = C.hall5; g.fillRect(Math.round(X) + (Math.floor(this.t * 3 + i) % 2 ? 1 : 3), y + 20, 2, 11); } }
  drawBack(g, cx, cy) {
    g.drawImage(this.back, -cx, -cy); if (this.train) for (let k = 0; k < 6; k++) { const x = Math.round(this.train.x - k * 134) - cx; if (x > -140 && x < 330) { g.save(); g.beginPath(); g.rect(2700 - cx, 0, 400, 180); g.clip(); g.drawImage(this.wagon, x, 139 - cy); g.restore(); } }
    for (const s of this.sellers) s.draw(g, cx, cy); g.drawImage(this.world, -cx, -cy); for (const s of this.sellers) s.gaze(g, cx, cy);
  }
  drawFront(g, cx, cy) { g.drawImage(this.front, -cx, -cy); if (this.arm) { const { x, y, open, fish } = this.arm; hand(g, x - cx, y - cy, open); if (fish) g.drawImage(this.A.fish.a.r, Math.round(x) - 7 - cx, Math.round(y) - cy); } void clamp; }
  drawNear(g, cx) { this.motes.draw(g, 1, cx); }
}
