// Level 2, THE ROOFTOPS: layout and life. Its one idea: the city's washing. Lines throw you, and a sheet
// with the wind in it carries you across the whole square.
import { Pix, clamp, rng } from 'kit/pix.js';
import { Weather } from 'kit/fx.js';
import { Flyby, bakeFrames } from 'kit/life.js';
import * as A from './l2art.js';
import { Level, S } from './level.js';
import { PAL as C } from '../pal/l2.js';
import { Line, Sheet, Pot, FatPigeon, Flock, Teacher, Neighbour, Fish, CardBox, clothes, pigArt, smallArt, fishArt, boxArt } from '../things.js';

import { Post, postArt } from '../post.js';
import { King } from './l2boss.js';

const W = 3560, H = 240;
const ridge = (x) => (x < 430 ? 172 - ((x - 338) / 92) * 44 : 128 + ((x - 430) / 94) * 44);
const MOTES_ARGS = ['petals', { VW: 320, VH: 180, slant: 0.2, layers: [
      { n: 7, f: 0.3, v: 9, size: 1, sway: 9, colors: [C.cloudLit] }, { n: 6, f: 1, v: 14, size: 2, sway: 12, colors: [C.flower0, C.cloth0] }, { n: 3, f: 1.4, v: 20, size: 2, sway: 14, colors: [C.cloth0] }] }];
const HUT = { x: 766, y: 98, w: 54, h: 30 };

/** A pigeon that has met the washing. It shows what a shirt on the head does to a bird, one roof before it matters. */
class Tangled {
  constructor(x, y, C, art, cloth) { Object.assign(this, { x, y, x0: x, C, art, cloth, st: 'lost', t: 0, d: 1, kind: 'tangled' }); }
  get live() { return this.st === 'lost'; } get box() { return { x: this.x - 8, y: this.y - 18, w: 16, h: 18 }; }
  hit(dir, game) { this.st = 'fly'; this.t = 0; this.d = dir; this.vy = -120; this.cy = this.y - 16; this.cv = -60; game.sound.wings(1.2); game.sound.coo(1, 1.5); game.feathers(this.x, this.y - 8, 8); return true; }
  update(dt, game) {
    this.t += dt; if (this.st === 'fly') { this.x += this.d * 90 * dt; this.vy += (this.t < 0.25 ? 260 : -170) * dt; this.y += this.vy * dt; this.cv += 160 * dt; this.cy = Math.min(this.C ? 128 : 0, this.cy + this.cv * dt); return; }
    this.x += this.d * 26 * dt; if (Math.abs(this.x - this.x0) > 11) { this.d = this.x > this.x0 ? -1 : 1; if (Math.abs(game.cat.x - this.x) < 150) { game.sound.land(0.3); game.sound.coo(0.6, 1.3); } } const c = game.cat; if (c.pounce > 0 || c.vy > 30) { const B = this.box, q = c.box; if (q.x < B.x + B.w && q.x + q.w > B.x && q.y < B.y + B.h && q.y + q.h > B.y) { this.hit(c.face, game); c.bounceOff(); } }
  }
  draw(g, cx, cy) { const fly = this.st === 'fly', f = this.art[fly ? (Math.floor(this.t * 16) % 2 ? 'up' : 'down') : Math.floor(this.t * 9) % 2 ? 'a' : 'b'], x = Math.round(this.x) - cx, y = Math.round(this.y) - f.h + 1 - cy; if (!(fly && this.t > 4)) g.drawImage(this.d > 0 ? f.r : f.l, x - (f.w >> 1), y); if (fly) g.drawImage(this.cloth, Math.round(this.x0) - 9 - cx, Math.round(this.cy) - 16 - cy); else g.drawImage(this.cloth, x - 9 + this.d * 3, y - 5 + (Math.floor(this.t * 9) % 2)); }
}
/** A long striped sock, worn as a hat by nobody's decision: the foot hangs over one ear. */
function sockHat(C) {
  const p = new Pix(28, 24); for (let y = 1; y < 18; y++) { const k = Math.floor((17 - y) / 3); p.rect(5 + (y < 5 ? 1 : 0), y, 8, 1, k === 0 ? C.cloth0 : k % 2 ? C.clothMag : C.cloth0); }
  p.disc(12, 4, 3.6, C.clothMag); p.rect(12, 1, 8, 7, C.cloth0); for (let i = 0; i < 9; i++) p.rect(17 + (i >> 2), 3 + i, 6, 2, Math.floor(i / 3) % 2 ? C.cloth0 : C.clothMag); p.disc(22, 14, 3.4, C.clothMag); p.rect(4, 15, 10, 3, C.clothMag); p.outline(C.wall4); return p.toCanvas();
}
export class Rooftops extends Level {
  constructor() {
    super(); this.id = 2; this.name = 'WASHING DAY'; this.W = W; this.H = H; this.C = C; this.song = 'l2';
    this.start = { x: 104, y: 176 }; this.minX = 8; this.maxX = W - 10; this.endX = 3380;
    this.amb = { wind: 0.8, hum: 0.35, birds: 0.35 };
    this.solids = [
      S(-20, 176, 256, 90, 'roof', 'tile'), S(126, 154, 18, 24, 'chimney', 'plaster'), S(184, 160, 30, 18, 'dormer', 'metal'),
      S(640, 128, 196, 140, 'roof', 'plaster'), S(HUT.x, HUT.y, 6, 20, 'hut', 'metal'), S(HUT.x, HUT.y, HUT.w, 6, 'hut', 'metal'), S(HUT.x + HUT.w - 6, HUT.y, 6, HUT.h, 'hut', 'metal'),
      S(1124, 152, 206, 120, 'roof', 'tile'), S(1186, 102, 42, 51, 'shelf', 'plaster'),
      S(1395, 150, 16, 120, 'stack', 'plaster'), S(1475, 128, 16, 140, 'stack', 'plaster'),
      S(1560, 84, 326, 200, 'roof', 'tile'),
      S(2010, 176, 102, 100, 'low', 'metal'), S(2112, 100, 16, 180, 'stack', 'plaster'), S(2366, 150, 250, 130, 'roof', 'tile'), S(2700, 128, 420, 150, 'roof', 'plaster'), S(3184, 100, 256, 180, 'roof', 'tile'),
    ];
    this.plats = [
      { x: 14, y: 124, w: 42, kind: 'tank', snd: 'metal' }, { x: 338, y: 128, w: 92, f: ridge, kind: 'gable', snd: 'tile' }, { x: 430, y: 128, w: 94, f: ridge, slip: true, slope: 0.468, kind: 'zinc', snd: 'metal' },
      { x: 688, y: 62, w: 48, kind: 'tank', snd: 'metal' },
      { x: 1886, y: 158, w: 40, kind: 'balcony', snd: 'plaster' }, { x: 2500, y: 62, w: 48, kind: 'tank', snd: 'metal' }, { x: 2580, y: 40, w: 36, kind: 'tank', snd: 'metal' },
      { x: 62, y: 154, w: 18, kind: 'chimney', snd: 'plaster' }, { x: 1598, y: 60, w: 26, kind: 'chimney', snd: 'plaster' }, { x: 2887, y: 92, w: 26, kind: 'chimney', snd: 'plaster' }, { x: 3204, y: 76, w: 26, kind: 'chimney', snd: 'plaster' }, { x: 1274, y: 117, w: 34, kind: 'parasol', snd: 'cloth' },
    ];
    this.climbs = [{ x: 625, y: 128, w: 15, h: 92, kind: 'ivy' }, { x: 704, y: 62, w: 16, h: 66, kind: 'ladder' }, { x: 1886, y: 84, w: 14, h: 74, kind: 'ivy', grabby: false }, { x: 2098, y: 100, w: 14, h: 76, kind: 'ivy' }];
    this.eager = (c) => c.y > 150 && c.x > 1136 && c.x < 1187;
    this.K = clothes(C); this.A = { pig: pigArt(C), small: smallArt(C), fish: fishArt(C), box: boxArt(C), post: postArt(C) };
    this.motes = new Weather(...MOTES_ARGS);
    { const G0 = 'none:30;start;none:60;', q = (x, y, s = '') => G0 + 'warp:' + x + ',' + y + ';none:40' + s; this.route = G0 + 'to:200;none:20'; this.shots = [{ name: '1-title', steps: 'none:150', title: true }, { name: '2-start', steps: q(110, 176) }, { name: '3-gable', steps: q(500, 160) }, { name: '4-tank', steps: q(700, 128) }, { name: '5-terrace', steps: q(1230, 152) }, { name: '6-lines', steps: q(1590, 84) }, { name: '7-square', steps: q(2030, 176) }, { name: '8-tower', steps: q(2450, 150) }, { name: '9-king', steps: q(2860, 128, ';none:200') }, { name: '10-end', steps: q(3300, 100) }]; }
    this.meta = {
      sky: [C.sky0, C.sky1, C.sky2, C.sky3, C.sky4, C.sky5], subject: { name: 'the rooftops and their washing', x: [0, W] },
      feel: { flatX: 1720, ledge: { x: 222, y: 172, plat: 'roof' } },
    };
    this.truckX = 60; this.t = 0; this.hutA = 1;
    this.birds = new Flyby({ art: bakeFrames({ a: ['b...b', '.b.b.', '..b..'], b: ['.....', 'bb.bb', '..b..'] }, { b: C.farRoof2 }), y: 34, speed: 16, every: [5, 11], fps: 5 });
  }
  get all() { return [...super.all, this.tangled]; }
  /** Everything that can be knocked over, eaten, chased or sat in: put back where it was. */
  populate() {
    this.fall = null; const K = this.K, { pig, small, fish, box } = this.A;
    this.lines = [
      new Line(235, 339, 152, 152, [[0.2, K.towelW], [0.4, K.shirtM], [0.57, K.sockM], [0.66, K.sockM], [0.83, K.jeans]]),
      new Line(527, 639, 190, 186, [[0.16, K.shirtL], [0.38, K.pants], [0.6, K.towelS], [0.8, K.dress]]),
      new Line(1331, 1396, 148, 146, [[0.35, K.slacks], [0.7, K.shirtS]], { sag: 4 }), new Line(1410, 1476, 130, 126, [[0.28, K.sockV], [0.42, K.sockM], [0.7, K.dressL]], { sag: 4 }), new Line(1490, 1561, 108, 104, [[0.3, K.towelP], [0.68, K.shirtM]], { sag: 4 }),
      new Line(1927, 2010, 188, 178, [[0.2, K.sockM], [0.42, K.shirtS], [0.74, K.towelS]], { sag: 4 }), new Line(2400, 2494, 114, 112, [[0.18, K.pants], [0.44, K.jeans], [0.7, K.towelP], [0.88, K.sockV]], { sag: 4 }), new Line(2616, 2701, 144, 130, [[0.3, K.dressL], [0.66, K.sockM]], { sag: 4 }),
      new Line(2751, 2831, 92, 92, [[0.16, K.sockM], [0.36, K.pants], [0.6, K.shirtL], [0.84, K.sockV]], { sag: 4 }), new Line(2969, 3049, 92, 92, [[0.14, K.towelS], [0.38, K.dress], [0.62, K.shirtM], [0.84, K.pants]], { sag: 4 }), new Line(3120, 3185, 130, 118, [[0.35, K.shirtL], [0.7, K.sockM]], { sag: 4 }), new Line(1684, 1786, 62, 60, [[0.16, K.sockV], [0.34, K.pants], [0.58, K.shirtS], [0.82, K.towelP]], { sag: 4 }),
    ];
    this.decor = [new Line(1606, 1672, 134, 134, [[0.2, K.sockV], [0.36, K.towelS], [0.62, K.shirtL], [0.85, K.sockM]], { sag: 4 }), new Line(700, 768, 190, 190, [[0.18, K.towelP], [0.46, K.shirtS], [0.78, K.slacks]], { sag: 4 }), new Line(1214, 1270, 208, 208, [[0.3, K.towelW], [0.7, K.sockV]], { sag: 3 })];
    this.sheets = [new Sheet({ x0: 846, x1: 1084, y0: 76, y1: 92 }, C), new Sheet({ x0: 1898, x1: 2060, y0: 22, y1: 48 }, C), new Sheet({ x0: 2134, x1: 2322, y0: 54, y1: 104 }, C)];
    this.pots = [new Pot(204, 160, 'geranium', C, [184, 214]), new Pot(229, 176, 'can', C, [-20, 236]), new Pot(1196, 102, 'geranium', C, [1186, 1228]), new Pot(1208, 102, 'cactus', C, [1186, 1228]), new Pot(1220, 102, 'geranium', C, [1186, 1228])];
    this.pigs = [new FatPigeon(664, 752, 128, C, pig), new FatPigeon(1240, 1316, 152, C, pig), new FatPigeon(2434, 2474, 115, C, pig)]; this.tangled = new Tangled(2738, 128, C, pig, K.shirtL);
    this.flocks = [new Flock([[414, 134], [423, 130], [431, 127], [441, 132], [453, 138]], C, small, 3), new Flock([[1470, 128], [1486, 128]], C, small, 6),
      new Flock([1726, 1735, 1747, 1756, 1769, 1777, 1788, 1800, 1808, 1822].map((x) => [x, 84]), C, small, 9), new Flock([[20, 124], [31, 124], [48, 124]], C, small, 12), new Flock([[2030, 176], [2044, 176], [2076, 176]], C, small, 5), new Flock([3232, 3244, 3260, 3271, 3290, 3304].map((x) => [x, 100]), C, small, 8)];
    this.fishes = [new Fish(712, 48, fish), new Fish(34, 108, fish), new Fish(1908, 142, fish), new Fish(2524, 46, fish), new Fish(2716, 104, fish), new Fish(1736, 12, fish)];
    this.boxes = [new CardBox(796, 128, 0, box), new CardBox(2058, 176, 1, box), new CardBox(2598, 40, 2, box)];
    this.posts = [new Post(1138, 152, this.A.post), new Post(1640, 84, this.A.post), new Post(2716, 128, this.A.post)];
    this.boss = new King(2900, 92, { arena: [2740, 3060], from: (c) => c.x > 2792 && c.onGround && c.y > 120, gy: 128 }); this.boss.lines = this.lines.slice(8, 10); this.boss.spare = K.sockM; this.arena = null;
    this.extras = [new Teacher(1166, 152, 1191, 102, small), new Neighbour(1722, 141, C), new Neighbour(3268, 157, C)];
    const pigs = this.pigs;
    this.hints = [
      { id: 'act', x: () => 204, y: 138, r: 34, keys: () => ['X'], done: (g) => !g.level.pots[0].live },
      { id: 'boing', x: () => 286, y: 122, r: 70, keys: () => ['SPACE'], done: (g) => g.cat.vy < -290 },
      { id: 'dive', x: () => pigs[0].x, y: 100, r: 74, keys: (g) => (g.cat.onGround ? ['SPACE'] : ['X']), done: () => !pigs[0].live },
      { id: 'up', x: () => 712, y: 84, r: 26, keys: () => ['^'], done: (g) => g.cat.state === 'climb' },
      { id: 'low', x: () => 757, y: 100, r: 24, keys: () => ['_', '>'], done: (g) => g.state === 'box' },
      { id: 'big', x: () => 1160, y: 112, r: 34, keys: (g) => (g.cat.chargeT >= 0.3 ? ['SPACE'] : ['_']), done: (g) => g.cat.x > 1186 },
    ];
  }
  /** Ears up; the truck goes; somebody's sock comes down, slowly, on exactly one head. It is not mentioned. */
  farewell(c, t, game) {
    const at = (s, k) => t > s && game.beat < k && ((game.beat = k), true);
    if (t < 1.4) game.setFace({ eyes: 'open' }, 0.1); else if (t < 3.5) game.setFace({ eyes: 'wide' }, 0.1); else if (t < 3.9) game.setFace({ eyes: 'squeeze', ears: 'plane' }, 0.1); else if (t < 4.5) game.setFace({ eyes: 'open', ears: 'plane' }, 0.1); else if (t < 7.2) game.setFace({ view: 'front', eyes: t > 5.5 && t < 5.7 ? 'shut' : 'open', ears: 'plane' }, 0.1); this.fall = { t: Math.max(0, t - 1.5), c, game };
    if (at(3.5, 1)) { game.sound.flap(0.7); game.sq.hit(1.12, 0.88); } if (at(5, 2)) game.sound.cat('ask', 0.5);
    return t > 7;
  }
  dust(snd) { return snd === 'metal' ? [C.zinc0, C.zinc2] : snd === 'plaster' ? [C.wall0, C.wall2] : [C.tile0, C.tile2]; }

  paint() {
    this.sky = A.sky(H).toCanvas(); this.cloud = A.clouds();
    this.layers = [[A.hill(W, H), 0.05], [A.viaduct(W, H), 0.12], [A.middle(W, H), 0.26], [A.back(W, H), 0.55]];
    this.front = A.front(W, H, [[0, 260], [460, 660], [1340, 1560], [1830, 1960], [2090, 2150], [2690, 3140], [3330, W]]);
    const px = new Pix(W, H), r = rng(5);
    // house 1: mint walls, rose tiles, a water tank, a chimney, a dormer
    let y = A.eave(px, 0, 236, 176, 4, A.ROSE, 2); A.facade(px, 0, 236, y, H, 'lemon', 4, { pipe: 224 });
    A.tank(px, 14, 124, 42, 30, 176); A.contact2(px, 12, 58, 176); A.chimney(px, 64, 154, 14, 176, 'pink');
    A.chimney(px, 128, 154, 14, 176, 'white'); A.dormer(px, 184, 160, 30, 176);
    A.antenna(px, 88, 134, 176);
    A.pole(px, 234, 147, 178);
    // house 2: a gable, rose on the near slope and slippery zinc on the far one
    const low = A.gable(px, 338, 524, ridge, H, 'white', A.ROSE, A.ZINC, 430, 6); A.facade(px, 344, 518, low, H, 'white', 9, { flush: true }); A.oculus(px, 431, 156);
    A.pole(px, 340, 147, 176); A.pole(px, 527, 183, 214, false); px.rect(518, 212, 11, 3, C.wood2);
    // house 3: tall, pink, with a terrace on top
    y = A.parapet(px, 640, 836, 128, A.WALLS.pink, 3); A.facade(px, 640, 836, y, H, 'pink', 12, { keep: [[640, 656, 128, 230], [700, 774, 176, H], [776, 836, 140, 206]] });
    A.mural(px, 768, 152, 'pink'); A.awning(px, 690, 156, 70, C.clothMint, C.cloth0, C.clothMint2, C.clothSh); { const Q = A.WALLS.pink; px.rect(700, 170, 50, H - 170, Q[3]); px.rect(702, 172, 46, H - 172, C.glass2); for (const i of [704, 720, 735]) px.rect(i, 174, 12, H - 174, C.glass1); for (const i of [706, 722, 737]) px.rect(i, 176, 4, 30, C.glass0); } A.pole(px, 638, 180, 200, false); A.ivy(px, 626, 129, 15, 90, 7);
    A.tank(px, 690, 62, 44, 32, 128); A.ladder(px, 706, 62, 128); A.contact2(px, 690, 736, 128);
    A.hutInside(px, HUT);
    // noon has edges: the tank, the hut and the pole lay their shapes down the front of the house
    A.cast(px, 688, 738, 137, 26); A.cast(px, 764, 822, 137, 20); A.shadeOn(px, 640, 134, 836, H, (x, y) => (x > 806 ? (x - 806) / 34 : x < 652 ? (652 - x) / 16 : 0) + Math.max(0, y - 206) / 60);
    A.pole(px, 834, 68, 128); A.pole(px, 1126, 84, 152);
    // house 4: the terrace of pots
    y = A.eave(px, 1124, 1330, 152, 3, A.ROSE, 8); A.facade(px, 1124, 1330, y, H, 'mint', 21, { pipe: 1136 });
    A.shelf(px, 1186, 102, 42, 152); A.antenna(px, 1160, 112, 152); A.parasol(px, 1290, 152);
    A.pole(px, 1329, 141, 154);
    // two chimney stacks standing in the gap
    A.stack(px, 1395, 150, 16, H, 'white'); A.stack(px, 1475, 128, 16, H, 'pink');
    // house 5: the long roof with the view
    y = A.eave(px, 1560, 1886, 84, 3, A.ROSE, 14); A.facade(px, 1560, 1886, y, H, 'white', 33, { pipe: 1580, keep: [[1604, 1676, 120, 176], [1700, 1740, 112, 160], [1806, 1846, 112, 160]] }); A.balcony(px, 1702, 152, 'white', 3); A.balcony(px, 1808, 152, 'white', 8); A.skylight(px, 1690, 84, 24);
    A.pole(px, 1561, 100, 118, false); A.chimneyBack(px, 1600, 60, 22, 84); A.antenna(px, 1868, 50, 84);
    // the terrace throws its shapes down the front too
    A.cast(px, 1186, 1228, 176, 40); A.cast(px, 1284, 1314, 176, 26); A.shadeOn(px, 1124, 176, 1330, H, (x, q) => (x > 1300 ? (x - 1300) / 34 : 0) + Math.max(0, q - 206) / 60);
    // the square: two sheets, and for whoever looks down, a row of balconies
    A.balcony(px, 1889, 158, 'white', 5); A.ivy(px, 1886, 86, 12, 70, 3); A.pole(px, 1884, 12, 84);
    y = A.parapet(px, 2010, 2112, 176, A.WALLS.lemon, 5); A.facade(px, 2010, 2112, y, H, 'lemon', 44, {}); A.ivy(px, 2099, 101, 13, 74, 9); A.stack(px, 2112, 100, 16, H, 'white'); A.pole(px, 2120, 38, 100, false);
    // house 6: the drying tower
    y = A.eave(px, 2366, 2616, 150, 3, A.ROSE, 23); A.facade(px, 2366, 2616, y, H, 'lemon', 51, { pipe: 2604 }); A.pole(px, 2370, 94, 150); A.pole(px, 2399, 109, 150); A.tank(px, 2502, 62, 44, 32, 150); A.tank(px, 2582, 40, 32, 28, 150); A.contact2(px, 2500, 2548, 150); A.contact2(px, 2580, 2616, 150); A.pole(px, 2495, 107, 150, false);
    A.cast(px, 2502, 2546, 176, 24); A.cast(px, 2582, 2612, 176, 30); A.pole(px, 2615, 142, 154); A.pole(px, 2702, 132, 142, false);
    // house 7: the king's terrace
    y = A.parapet(px, 2700, 3120, 128, A.WALLS.mint, 7); A.facade(px, 2700, 3120, y, H, 'mint', 63, { keep: [[2860, 2944, 150, H]] }); A.awning(px, 2866, 158, 70, C.clothMag, C.cloth0, C.clothMag2, C.clothSh); px.rect(2872, 172, 58, H - 172, A.WALLS.mint[3]); px.rect(2874, 174, 54, H - 174, C.glass2); for (const i of [2877, 2895, 2912]) { px.rect(i, 176, 14, H - 176, C.glass1); px.rect(i + 2, 178, 4, 26, C.glass0); }
    for (const q of [2750, 2832, 2968, 3050]) A.pole(px, q, 88, 128); A.chimneyBack(px, 2889, 92, 22, 128); A.cast(px, 2887, 2913, 137, 40); for (const q of [2750, 2832, 2968, 3050]) A.cast(px, q, q + 4, 137, 30); A.shadeOn(px, 2700, 134, 3120, H, (x, q) => (x > 3084 ? (x - 3084) / 40 : 0) + Math.max(0, q - 206) / 60);
    A.pole(px, 3119, 126, 142, false);
    // house 8: the long roof, and the view
    y = A.eave(px, 3184, 3440, 100, 3, A.ROSE, 34); A.facade(px, 3184, 3440, y, H, 'pink', 73, { pipe: 3200, keep: [[3246, 3290, 126, 178], [3380, 3424, 126, 178]] }); A.shadeOn(px, 3184, 122, 3440, H, (x, q) => (x > 3404 ? (x - 3404) / 40 : 0) + Math.max(0, q - 206) / 60); A.cast(px, 3206, 3228, 122, 26); A.balcony(px, 3248, 168, 'pink', 6); A.balcony(px, 3384, 168, 'pink', 2); A.skylight(px, 3324, 100, 24); A.pole(px, 3185, 114, 132, false); A.pole(px, 1683, 58, 84); A.pole(px, 1787, 56, 84, false); A.antenna(px, 3424, 66, 100); A.chimneyBack(px, 3206, 76, 22, 100);
    void r; this.world = px.toCanvas();
    this.cover = A.hutFront(HUT);
  }

  update(dt, game) {
    this.t += dt; const c = game.cat;
    for (const l of this.lines) l.update(dt); for (const l of this.decor) l.update(dt);
    for (const s of this.sheets) s.update(dt, game);
    // the truck is always a little ahead: it creeps when you stop, hurries when you run, and never waits for long
    const lead = game.cam.x * 0.12 + clamp(c.x - game.cam.x + 84, 90, 262), gap = lead - this.truckX; this.truckV = (this.truckV || 0) + ((game.state === 'end' || game.state === 'clear' ? 16 + game.st * 15 : gap < -70 ? 0 : clamp(4 + gap * 1.1, 2, 60)) - (this.truckV || 0)) * 2.5 * dt; this.truckX += this.truckV * dt; if (gap > 200 || gap < -260 && game.state !== 'end' && game.state !== 'clear') this.truckX = lead;
    { const p = this.pigs[2], q = this.lines[6]; if (p.live) { p.y = q.at(p.x) + 1; if (c.state === 'line' && c.line === q) { p.fly(p.x > c.x ? 1 : -1, game); p.vy = -300; } } }
    const inside = c.x > HUT.x - 2 && c.x < HUT.x + HUT.w && c.y > HUT.y + 8 && c.y <= HUT.y + HUT.h + 1;
    this.hutA = clamp(this.hutA + (inside ? -4 : 3) * dt, 0, 1);
    this.motes.update(dt, 0.4 + game.wind * 1.6); this.birds.update(dt);
    if (Math.random() < dt * 0.6) { const f = this.flocks[Math.floor(Math.random() * this.flocks.length)]; if (Math.abs(f.mx - c.x) < 200) game.sound.coo(0.35, 0.9 + Math.random() * 0.3); }
  }
  drawFar(g, cx, cy, game) {
    g.drawImage(this.sky, 0, 0);
    for (const [i, v, f] of [[1, 1.1, 0.03], [0, 2.4, 0.09]]) { const d = Math.floor(this.t * v + cx * f) % 480; for (const o of [-d, 480 - d]) g.drawImage(this.cloud[i], o, i ? 0 : -Math.round(cy * 0.05)); }
    this.layers.forEach(([c, f], i) => {
      const lx = -Math.round(cx * f), ly = -Math.round(cy * f);
      g.drawImage(c, lx, ly);
      if (i === 0) { this.birds.draw(g); const { x, y } = A.MILL, a0 = this.t * 0.7; for (let k = 0; k < 4; k++) { const a = a0 + (k * Math.PI) / 2, dx = Math.cos(a), dy = Math.sin(a); for (let q = 1; q < 14; q++) { g.fillStyle = q % 3 ? C.cloudLit : C.farRoof2; g.fillRect(Math.round(x + dx * q) + lx, Math.round(y - 19 + dy * q) + ly, 1, 1); if (q > 4) { g.fillStyle = C.cloudLit; g.fillRect(Math.round(x + dx * q - dy * 2) + lx, Math.round(y - 19 + dy * q + dx * 2) + ly, 1, 1); } } } const u = Math.abs(((this.t * 0.045) % 2) - 1), k = u * 74 + 2; g.fillStyle = C.farRoof2; g.fillRect(Math.round(91 + k) + lx, Math.round(141 - k * 0.72) + ly, 6, 5); g.fillStyle = C.cloudLit; g.fillRect(Math.round(92 + k) + lx, Math.round(142 - k * 0.72) + ly, 4, 2); }
      if (i === 1) this.truck(g, Math.round(this.truckX) + lx, A.ROAD_Y + ly);
      if (i === 2) for (const [wx, wy, k] of [[46, 112, 0], [168, 120, 1], [262, 108, 2], [402, 118, 0], [560, 110, 1], [688, 118, 2]]) { const q = [C.midRoof0, C.midDome0, C.cloud][k], s = Math.round(Math.sin(this.t * 3.2 + wx) * 1 + game.wind * 2); g.fillStyle = C.band2; g.fillRect(wx + lx, wy + ly, 1, 14); g.fillStyle = q; for (let j = 0; j < 5; j++) g.fillRect(wx + 1 + lx, wy + 1 + j + ly + (j % 2 ? 0 : 0), 7 + (j % 3) + s, 1); }
    });
    this.motes.draw(g, 0, cx);
  }
  /** The removal truck, far away, with the family's life tied on top. It is always a little ahead of you. */
  truck(g, x, y) {
    const b = Math.floor(this.t * 6) % 9 === 0 ? 1 : 0; y -= b;
    const R = (c, a, d, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + d, w, h); };
    R(C.truck, 0, -10, 15, 9); R(C.truck2, 0, -3, 15, 2); R(C.cloudLit, 3, -8, 8, 3); R(C.truck, 16, -8, 6, 7); R(C.glass0, 18, -7, 3, 3); R(C.truck2, 16, -2, 6, 1); R(C.backWin, 2, -2 + b, 3, 3); R(C.backWin, 16, -2 + b, 3, 3);
    R(C.midRoof1, 1, -13, 7, 3); R(C.midRoof0, 1, -15, 2, 3); R(C.cloudLit, 9, -13, 4, 3); R(C.midWin, 12, -16, 1, 4); R(C.clothLem, 11, -18, 3, 2);
  }
  drawBack(g, cx, cy, game) {
    g.drawImage(this.world, -cx, -cy);
    for (const l of this.decor) { l.drawBack(g, cx, cy, C, game.wind * 0.6); l.drawRope(g, cx, cy, C); }
    for (const l of this.lines) l.drawBack(g, cx, cy, C, game.wind);
    const S3 = this.sheets, rails = [[834, 1126], [1884, 2120], [2120, 2370]]; for (let i = 0; i < 3; i++) if (rails[i][0] < cx + 330 && rails[i][1] > cx - 10) { S3[i].drawRail(g, cx, cy, C, ...rails[i]); S3[i].draw(g, cx, cy, C); }
    for (const f of this.flocks) f.draw(g, cx, cy);
    // terrace flag and steam: something always moves
    const wx = 1290, s = Math.round(Math.sin(this.t * 2) * 1); g.fillStyle = C.clothMag; for (let i = 0; i < 7; i++) g.fillRect(wx - 19 + i * 6 - cx, 124 - cy + (i % 2 ? 1 : 0) + s * (i % 2), 5, 2);
  }
  drawFront(g, cx, cy) {
    if (this.fall && this.fall.t > 0) { const { t, c, game } = this.fall, w = game.sprite.where, u = Math.min(1, t / 2), X = c.x + (w[0] - 34) * c.face, Y = c.y + w[1] - 46 - 13, im = this.sockA || (this.sockA = sockHat(C)), sw = (1 - u) * Math.sin(t * 5) * 16; g.drawImage(im, Math.round(X + sw) - 8 - cx, Math.round(Y - (1 - u) * 110) - 9 - cy); }
    for (const l of this.lines) l.drawRope(g, cx, cy, C);
    { const k = this.cover[Math.min(4, Math.ceil(this.hutA * 4))]; g.drawImage(k, HUT.x - 4 - cx, HUT.y - 14 - cy); }
    this.motes.draw(g, 1, cx);
  }
  drawNear(g, cx, cy) { g.drawImage(this.front, -Math.round(cx * 1.55), -A.FRONT_PAD - Math.round((cy - 30) * 0.35)); this.motes.draw(g, 2, cx); }
}
