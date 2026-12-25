// Level 1, NOBODY HOME: the empty house, cut open. In at the cat flap, up through everything, out at the roof window.
// Its one idea: things on edges. Push them, and they turn into the way on.
import { Pix, clamp, lerp, rng, easeOut } from 'kit/pix.js';
import { Weather } from 'kit/fx.js';
import { Flyby, bakeFrames } from 'kit/life.js';
import * as A from './l1art.js';
import { Level, S } from './level.js';
import { PAL as C } from '../pal/l1.js';
import { drawCloth, Flock, Fish, CardBox, Pot, fishArt, boxArt, smallArt } from '../things.js';
import { Post, postArt } from '../post.js';
import { Plank, Drop, Tower, Door, Mouse, JackBox, Bucket, MouseFamily, Frogs, mouseArt, frogArt, ART } from './l1things.js';
import { Marcher } from './l1boss.js';

const W = 1620, H = 584, X0 = 340, X1 = 1400, ATT = 210, FST = 364, GND = 518, CEL = 566, TOP = 70, P = A.PAPER;
const STAIR = { a: 1236, b: 1376 }, stairY = (x) => Math.max(FST, GND - ((STAIR.b - x) / (STAIR.b - STAIR.a - 9)) * (GND - FST));
const slope = (x) => (x < 440 ? 190 - ((x - 340) / 100) * 120 : x > 1308 ? TOP + ((x - 1308) / 92) * 120 : TOP);
const SILLS = [[376, 480, 30], [690, 480, 42], [764, 480, 42], [1058, 431, 40], [1330, 447, 32], [1330, 326, 34], [1010, 291, 54], [690, 326, 46], [850, 326, 40], [470, 326, 40], [540, 145, 38], [1040, 145, 38], [800, 143, 44]]; // [x of the glass, top of the sill, width of the glass]
const BATH = { x: 990, r: 1120, y: 326 };

export class EmptyHouse extends Level {
  constructor() {
    super(); this.id = 1; this.name = 'NOBODY HOME'; this.W = W; this.H = H; this.C = C; this.song = 'l1'; this.indoors = true;
    this.start = { x: 128, y: GND }; this.minX = 108; this.maxX = W - 10; this.anchorY = 0.76; this.arenaY = 73; this.amb = { wind: 0.15, hum: 0.2, birds: 0.5 };
    this.base = [
      S(-20, GND, 360, 90, 'street', 'plaster'), S(X0, GND, 334, 14, 'floor', 'wood'), S(674, GND, 22, 14, 'floor', 'wood', { id: 'loose' }), S(696, GND, 510, 14, 'floor', 'wood'), S(1228, GND, 172, 14, 'floor', 'wood'), S(X1, GND, 240, 90, 'garden', 'plaster'),
      S(X0, CEL, 1060, 30, 'cellar', 'plaster'), S(X0, 532, 260, 34, 'earth'), S(1250, 532, 150, 34, 'earth'),
      S(X0, FST, 896, 14, 'floor', 'wood'), S(1300, FST, 100, 14, 'floor', 'wood'), S(576, FST, 344, 14, 'wax', 'wood', { slip: true }),
      S(X0, ATT, 24, 14, 'floor', 'wood'), S(388, ATT, 1012, 14, 'floor', 'wood'), S(440, TOP, 740, 8, 'roof', 'tile', { roof: 1 }), S(1212, TOP, 96, 8, 'roof', 'tile', { roof: 1 }),
      S(X0, 190, 8, 312, 'wall'), S(1392, 190, 8, 328, 'wall'), S(1374, -80, 26, 289, 'wall'), S(560, 378, 8, 90, 'wall'), S(920, 378, 8, 90, 'wall'), S(1190, 378, 8, 90, 'wall'), S(560, 224, 8, 131, 'wall'), S(920, 224, 8, 90, 'wall'), S(1190, 224, 8, 90, 'wall'),
      S(430, GND - 22, 24, 22, 'box', 'card'), S(500, GND - 44, 26, 44, 'box', 'card'), S(826, GND - 72, 40, 72, 'box', 'card'), S(990, 484, 104, 34, 'counter', 'wood'), S(1190, 468, 8, 50, 'door', 'wood', { id: 'door' }),
      S(BATH.x, BATH.y, 14, 38, 'rim', 'metal'), S(BATH.r - 14, BATH.y, 14, 38, 'rim', 'metal'), S(BATH.x + 14, 350, 102, 14, 'tub', 'metal'), S(424, FST - 66, 24, 66, 'box', 'card', { id: 'tower' }),
    ];
    this.basePlats = [
      { x: 574, y: 424, w: 86, kind: 'shelf', snd: 'wood' }, { x: 1004, y: 450, w: 36, kind: 'shelf', snd: 'wood' }, { x: 1116, y: 424, w: 64, kind: 'shelf', snd: 'wood' }, { x: 1206, y: GND, w: 22, kind: 'grate', snd: 'metal' },
      { x: STAIR.a, y: FST, w: STAIR.b - STAIR.a, f: stairY, kind: 'stairs', snd: 'wood' }, { x: 1130, y: 290, w: 54, kind: 'shelf', snd: 'wood' }, { x: 770, y: 280, w: 46, kind: 'wardrobe', snd: 'wood' },
      { x: 664, y: 178, w: 28, kind: 'shelf', snd: 'wood' }, { x: 948, y: 178, w: 28, kind: 'shelf', snd: 'wood' }, { x: 704, y: 148, w: 56, kind: 'shelf', snd: 'wood' }, { x: 880, y: 148, w: 56, kind: 'shelf', snd: 'wood' },
      // everything a cat would sit on can be sat on: window sills, the fridge, trunks, crates, curtain rods, the fence, the letter box
      ...SILLS.map(([x, y, w]) => ({ x: x - 7, y, w: w + 14, kind: 'sill', snd: 'wood' })), ...[[486, 180, 40, 'trunk'], [1016, 184, 34, 'trunk'], [1060, 170, 26, 'trunk'], [1112, 186, 44, 'trunk'], [400, 192, 26, 'box'], [1250, 184, 36, 'box'], [1290, 192, 24, 'box'], [1256, 164, 24, 'box'], [948, 450, 30, 'fridge'], [942, 335, 20, 'loo'], [959, 307, 18, 'loo'], [656, 394, 156, 'rod'], [742, 254, 28, 'rod'], [188, 494, 110, 'fence'], [146, 487, 20, 'letterbox'], [256, 471, 31, 'sign'], [558, 33, 26, 'chimney'], [878, 41, 26, 'chimney']].map(([x, y, w, kind]) => ({ x, y, w, kind, snd: kind === 'box' ? 'card' : kind === 'fridge' ? 'metal' : 'wood' })),
      { x: 340, y: TOP, w: 100, f: slope, slip: true, slope: -1.1, kind: 'slope', snd: 'tile' },
    ];
    this.solids = this.base; this.plats = this.basePlats;
    this.climbs = [{ x: 663, y: 424, w: 14, h: 78, kind: 'curtain' }, { x: 752, y: 280, w: 14, h: 66, kind: 'curtain' }, { x: 368, y: ATT, w: 14, h: 80, kind: 'curtain' }, { x: 1190, y: TOP, w: 13, h: 138, kind: 'ladder', grabby: false }];
    this.A = { small: smallArt(C), fish: fishArt(C), box: boxArt(C), post: postArt(C), mouse: mouseArt(), frog: frogArt(), iron: ART.iron(), pan: ART.pan(), duck: ART.duck(), bucket: ART.bucket(), books: ART.books(), stack: [0, 1, 2].map(ART.box) };
    this.motes = new Weather('petals', { VW: 320, VH: 180, slant: 0.05, layers: [{ n: 16, f: 0.7, v: 5, size: 1, sway: 10, colors: [C.lem0] }, { n: 12, f: 1, v: 6, size: 1, sway: 14, colors: [C.lem0, C.wall0] }, { n: 3, f: 1.3, v: 6, size: 1, sway: 14, colors: [C.lem0] }] });
    this.meta = { sky: [C.sky0, C.sky1, C.sky2, C.sky3, C.sky4], subject: { name: 'the empty house', x: [0, W] }, feel: { flatX: 460, ledge: { x: 520, y: GND - 44, plat: 'box' } } };
    this.birds = new Flyby({ art: bakeFrames({ a: ['b...b', '.b.b.', '..b..'], b: ['.....', 'bb.bb', '..b..'] }, { b: C.far2 }), y: 40, speed: 18, every: [3, 8], fps: 5 }); this.far = { on: false, x: 0 }; this.groundAt = () => CEL;
    const G = 'none:30;start;none:12;start;none:170;', at = (x, y, s = '') => G + 'warp:' + x + ',' + y + ';none:40' + (s && ';' + s);
    this.route = G + 'to:400;none:20'; this.shots = [{ name: '1-title', steps: 'none:150', title: true }, { name: '2-hall', steps: at(420, GND) }, { name: '3-living', steps: at(720, GND) }, { name: '4-kitchen', steps: at(1060, 484) }, { name: '5-stairs', steps: at(1310, GND) }, { name: '6-bath', steps: at(1112, 326) }, { name: '7-bedroom', steps: at(820, FST) }, { name: '8-child', steps: at(470, FST) }, { name: '9-attic', steps: at(730, 148, 'none:120') }, { name: '10-roof', steps: at(620, TOP) }];
  }
  populate() {
    const { mouse, frog, fish, box, post, iron, pan, duck, bucket, books, stack } = this.A;
    for (const s of this.base) if (s.id) s.off = false; this.solids = [...this.base]; this.plats = [...this.basePlats]; this.hole = 0; this.arena = null; this.far.on = false; this.floatY = 324;
    this.posts = [new Post(1216, FST, post), new Post(608, ATT, post)];
    this.pots = [new Pot(513, GND - 44, 'geranium', C, [500, 526]), new Pot(1012, 484, 'can', C, [990, 1094])];
    this.plank = new Plank(744, GND, 824, GND - 72, this);
    this.books = new Drop(646, 424, { art: books, to: [685, GND], T: 0.42, after: (g, o) => { o.st = 'gone'; const s = this.solids.find((q) => q.id === 'loose'); s.off = true; this.hole = 1; g.sound.crash(1); g.shake(0.6); for (let i = 0; i < 14; i++) g.parts.dot(676 + Math.random() * 18, GND, [C.plum1, C.plum2, C.plum3][i % 3], 0.7, (Math.random() - 0.5) * 120, -60 - Math.random() * 110, 420); g.parts.puff(685, GND, 8, { power: 1, colors: [C.wall0, C.wall2] }); } });
    this.pan = new Drop(1032, 450, { art: pan, reach: 34, to: [1074, 484], T: 0.34, after: (g) => { this.solids.push(S(1057, 462, 34, 22, 'pan', 'metal')); g.sound.bong(); g.sound.crash(0.4); } });
    this.door = new Door(1190, GND, 50, this);
    this.iron = new Drop(1160, 424, { art: iron, need: 1, to: [1179, 495], T: 0.4, lift: 6, after: (g) => { g.sound.bong(); this.door.go(g); } });
    this.duck = new Drop(1142, 290, { art: duck, need: -1, to: [1055, 336], T: 0.5, clipY: 329, after: (g) => { this.floatOn(); g.sound.wiggle(1); g.sound.flap(1); for (let i = 0; i < 16; i++) g.parts.dot(1055 + (Math.random() - 0.5) * 30, 324, i % 3 ? C.water1 : C.wall0, 0.6, (Math.random() - 0.5) * 120, -60 - Math.random() * 90, 420); } });
    this.extras = [this.door, this.plank, this.books, this.pan, this.iron, this.duck, new Tower(424, FST, stack, this, -1), new JackBox(640, FST), new Mouse(812, 900, FST, mouse), new Mouse(684, 742, FST, mouse), new Mouse(444, 540, ATT, mouse), new Bucket(746, 148, 1, ATT, bucket), new Bucket(894, 148, -1, ATT, bucket), new MouseFamily(880, CEL), new Frogs([1262, 1284, 1300, 1318, 1340], GND, 1234, 1384, frog)];
    this.boss = new Marcher(900, ATT, { arena: [660, 980], from: (c) => c.x > 712 && c.x < 980 && c.y > 120 && c.y < 220 && c.onGround });
    this.flocks = [new Flock([[700, TOP], [716, TOP], [741, TOP], [820, TOP], [838, TOP], [1010, TOP], [1026, TOP]], C, this.A.small, 7), new Flock([[210, GND], [226, GND]], C, this.A.small, 5)];
    this.fishes = [new Fish(1344, 350, fish), new Fish(793, 266, fish), new Fish(1150, 552, fish), new Fish(930, 56, fish)];
    this.boxes = [new CardBox(592, 424, 0, box), new CardBox(1046, CEL, 1, box), new CardBox(470, TOP, 2, box)];
    const T = this.extras[6];
    this.hints = [
      { id: 'jump', x: () => 420, y: 470, r: 40, keys: () => ['SPACE'], done: (g) => g.cat.y < 505 }, { id: 'act', x: () => 738, y: 396, r: 34, ry: 140, keys: () => ['X'], done: () => !this.plank.live }, { id: 'up', x: () => 670, y: 404, r: 30, ry: 140, keys: () => ['^'], done: (g) => g.cat.state === 'climb' },
      { id: 'low', x: () => 582, y: 318, r: 30, keys: () => ['_', '<'], done: (g) => g.cat.x < 562 && g.cat.y > 340 && g.cat.y < 366 }, { id: 'act2', x: () => 436, y: 280, r: 40, ry: 140, keys: () => ['X'], done: () => !T.live },
      { id: 'pan', x: () => 1030, y: 416, r: 160, ry: 110, keys: () => ['X'], done: () => !this.pan.live }, { id: 'iron', x: () => 1158, y: 392, r: 40, ry: 60, keys: () => ['X'], done: () => !this.iron.live }, { id: 'duck', x: () => 1142, y: 252, r: 130, ry: 130, keys: () => ['X'], done: () => !this.duck.live },
      { id: 'loft', x: () => 1197, y: 150, r: 60, ry: 70, keys: () => ['^'], done: (g) => g.cat.state === 'climb' && g.cat.x > 1180 },
    ];
  }
  prey() { return [...this.pots, ...this.extras.filter((o) => o.hit && !(o instanceof Drop) && !(o instanceof Bucket) && !(o instanceof Plank)), ...(this.boss.live && (this.boss.st === 'dizzy') ? [this.boss] : [])]; }
  floatOn() { this.raft = { x: 1042, y: 324, w: 27, kind: 'duck', snd: 'plaster', dy: 0, kindUnsafe: true }; this.plats.push(this.raft); }
  arrive(at) { if (at > 1) { this.duck.st = 'down'; this.duck.x = 1055; this.duck.y = 336; this.floatOn(); } }
  finished(game) { const c = game.cat; return c.onGround && c.y < 90 && c.x > 1272; }
  /** On the roof at last. There goes the truck. Oh. */
  farewell(c, t, game) {
    if (!this.far.on) { this.far = { on: true, x: 96 }; this.lookX = 78; } const at = (s, k) => t > s && game.beat < k && ((game.beat = k), true);
    if (t < 1.6) game.setFace({ eyes: 'open' }, 0.1); else if (t < 3.4) game.setFace({ eyes: 'wide' }, 0.1); else if (t < 4) game.setFace({ eyes: 'shut', mouth: 'open', ears: 'back' }, 0.1); else if (t < 5.4) game.setFace({ view: 'front', ears: 'plane', eyes: t > 4.8 && t < 5 ? 'shut' : 'open' }, 0.1);
    if (at(3.4, 1)) game.sound.cat('mew', 0.9); return t > 6;
  }
  meowed(game) { if (this.boss.st === 'wait' && Math.abs(game.cat.x - 900) < 200 && game.cat.y < 220) this.boss.key = 1; }

  // ------------------------------------------------------------------ how it begins: six seconds, no words
  storyStart(game) { this.sty = { t: 0, x: 130, v: 0, box: { x: 143, y: GND - 14, vy: 0, on: true }, k: 0 }; game.gone = true; this.lookX = 116; game.cat.x = 128; game.cam.snap(260); }
  story(dt, inp, game) {
    const s = this.sty, c = game.cat, b = s.box, at = (q, k) => s.t > q && s.k < k && ((s.k = k), true); s.t += dt;
    if (at(0.5, 1)) { game.sound.creakLine(); game.shake(0.12); } if (s.t > 1) s.v = Math.min(210, s.v + (s.t < 1.3 ? 90 : 150) * dt); s.x += s.v * dt; if (s.t > 0.9 && s.t < 3.4 && Math.floor(s.t * 9) !== s.p) { s.p = Math.floor(s.t * 9); game.parts.puff(s.x + 6, GND + 14, 2, { power: 0.8, colors: [C.wall0, C.wall2] }); }
    if (b.on && s.x + 13 > b.x + 11) { b.on = false; b.vy = -70; game.sound.cardboard(); }
    if (!b.on && !b.down) { b.vy += 620 * dt; b.y += b.vy * dt; b.x -= 26 * dt; if (b.y >= GND) { b.y = GND; b.down = true; b.wob = 0.6; game.sound.cardboard(); game.sound.land(0.7); game.shake(0.3); game.parts.puff(b.x, GND, 6, { power: 0.8, colors: [C.wall0, C.wall2] }); } } b.wob = Math.max(0, (b.wob || 0) - dt);
    if (at(3.7, 2)) { game.gone = false; c.x = b.x; c.y = GND - 5; c.face = 1; game.sq.hit(0.7, 1.35); game.sound.cat('mrrp', 0.9); game.sound.hop(false); s.pop = true; game.sprite.name = 'sit'; b.wob = 0.3; }
    c.state = 'script'; c.scriptPose = s.t > 5.1 ? 'meow' : 'sit'; if (s.pop) game.setFace(s.t < 4.9 ? { eyes: 'wide', ears: 'up' } : s.t < 5.6 ? { eyes: 'open' } : { view: 'front', eyes: 'open' }, 0.1);
    if (at(5.1, 3)) game.sound.cat('ask', 0.9);
    const skip = s.t > 0.3 && (inp.jumpPressed || inp.startPressed || inp.actPressed);
    if (s.t > 6.1 || skip) { b.x = Math.min(b.x, 128); b.y = GND; b.down = true; b.on = false; s.over = true; game.gone = false; this.lookX = 0; c.x = b.x; c.y = GND - 5; return true; } return false;
  }
  update(dt, game) {
    this.t += dt; const c = game.cat; this.motes.update(dt, 0.25); this.birds.update(dt); if (this.sty && this.sty.over && this.sty.x < 900) { this.sty.v = Math.max(this.sty.v, 200); this.sty.x += this.sty.v * dt; }
    if (this.far.on) this.far.x += (9 + game.st * 1.6) * dt;
    if (this.raft && this.plats.includes(this.raft)) { const on = c.plat === this.raft, y = 324 + (on ? 2 : 0) + Math.sin(this.t * 2.2) * 1.2, oy = this.raft.y; this.raft.y += (y - this.raft.y) * 8 * dt; this.raft.dy = this.raft.y - oy; this.duck.y = this.raft.y + 12; if (on && !this.quack) { game.sound.boing(false); this.duck.wob = 0.3; } this.quack = on; }
    if (c.x > BATH.x + 10 && c.x < BATH.r - 10 && c.y > 331 && c.y < 352 && game.state === 'play') { // cats and baths
      game.sound.flap(1.2); game.sound.crash(0.2); for (let i = 0; i < 22; i++) game.parts.dot(c.x + (Math.random() - 0.5) * 20, 322, i % 3 ? C.water0 : C.wall0, 0.8, (Math.random() - 0.5) * 150, -90 - Math.random() * 130, 420); this.soap = 3; game.lose('fall', 1, { free: true, to: { x: this.raft && this.plats.includes(this.raft) ? 976 : 1150, y: FST } });
    }
    this.soap = Math.max(0, (this.soap || 0) - dt); const flap = Math.abs(c.x - (X0 + 4)) < 11 && c.y > GND - 20; this.flapA = clamp((this.flapA || 0) + (flap ? 9 : -4) * dt, 0, 1); if (flap && !this.flapW) game.sound.scrape(); this.flapW = flap;
  }

  // ------------------------------------------------------------------ painting
  paint() {
    this.sky = A.sky(H).toCanvas(); this.town = A.town(W, H); this.garden = A.garden(W, H); this.front = A.front(W, H, [[250, 'plant'], [1320, 'rail']]);
    const px = new Pix(W, H), r = rng(11), wl = P.wall;
    // the street
    px.rect(0, GND, X0, H - GND, C.wall1); px.rect(0, GND, X0, 2, C.wall0); for (let x = 7; x < X0; x += 31) px.vline(x, GND + 2, 11, C.wall2); px.rect(0, GND + 13, X0, 3, C.wall0); px.rect(0, GND + 16, X0, 2, C.wall3); px.rect(0, GND + 18, X0, H, C.blue3); for (let x = 10; x < X0; x += 44) px.rect(x, GND + 42, 22, 3, C.blue1);
    for (let x = 190; x < 294; x += 7) { px.rect(x, GND - 24, 5, 24, wl[0]); px.set(x, GND - 24, 0); px.set(x + 4, GND - 24, 0); px.rect(x + 4, GND - 23, 1, 23, wl[2]); } px.rect(188, GND - 18, 109, 2, wl[1]); px.rect(188, GND - 8, 109, 2, wl[1]); /* open towards the cat flap: nobody is led past it along the top */
    px.rect(60, GND - 86, 3, 86, C.tin3); px.rect(60, GND - 86, 1, 86, C.tin2); px.rect(57, GND - 5, 9, 5, C.tin3); px.poly([[54, GND - 86], [69, GND - 86], [66, GND - 98], [57, GND - 98]], C.lem1); px.rect(53, GND - 100, 17, 3, C.tin3); px.rect(154, GND - 21, 3, 21, C.wood2); px.rect(148, GND - 31, 16, 11, C.curt1); px.rect(148, GND - 31, 16, 2, C.curt0); px.rect(148, GND - 21, 16, 1, C.curt2); px.rect(161, GND - 38, 2, 9, C.potLem); px.rect(270, GND - 44, 3, 44, C.wood2); px.rect(258, GND - 47, 27, 19, wl[0]); px.rect(258, GND - 29, 27, 1, wl[3]); for (let k = 0; k < 6; k++) px.hline(271 - k, GND - 44 + k, 1 + k * 2, C.curt1); px.rect(267, GND - 38, 9, 7, C.curt1); px.rect(270, GND - 35, 3, 4, wl[0]); px.line(259, GND - 31, 283, GND - 45, C.tin3); px.line(259, GND - 30, 283, GND - 44, C.tin3); // the house is not theirs any more
    px.rect(X1, GND, W - X1, H - GND, C.tree2); px.rect(X1, GND, W - X1, 2, C.tree0);
    // rooms: ground, first, attic
    const room = (a, b, yf, p, k, s, o) => A.room(px, a, b, yf - 140, yf, p, k, s, o);
    room(348, 560, GND, P.mint, 'leaf', 1); room(568, 920, GND, P.lem, 'stripe', 2); room(928, 1190, GND, P.aqua, 'tile', 3, { dado: 0 }); room(1198, 1392, GND, P.blue, 'dot', 4);
    room(1198, 1392, FST, P.blue, 'dot', 5); room(928, 1190, FST, P.mint, 'tile', 6, { dado: 0 }); room(568, 920, FST, P.rose, 'dot', 7); room(348, 560, FST, P.blue, 'star', 8);
    A.room(px, 348, 1392, TOP + 8, ATT, [wl[1], wl[2], wl[3], wl[3], wl[4]], 'stripe', 9, { dado: 0 });
    for (let x = 452; x < 1300; x += 96) for (const [dx, dy] of [[1, 1], [-1, 1]]) for (let k = 0; k < 26; k++) { px.rect(x + 20 + dx * k, TOP + 20 + dy * k, 4, 1, C.wood2); px.set(x + 20 + dx * k, TOP + 20 + dy * k, C.wood1); px.set(x + 23 + dx * k, TOP + 20 + dy * k, C.wood3); }
    for (const x of [348, 460, 652, 984, 1100, 1300]) if (x > 440) { px.rect(x, TOP + 18, 7, 118, C.wood2); px.rect(x, TOP + 18, 2, 118, C.wood1); px.rect(x + 6, TOP + 18, 1, 118, C.wood3); }
    for (let y = 0; y < 191; y++) for (const [a, b] of [[X0, 460], [1300, X1]]) for (let x = a; x < b; x++) if (y < slope(x)) px.d[y * W + x] = 0; // the roof leans in
    for (let x = 470; x < 1300; x += 96) { px.rect(x, TOP + 8, 5, 10, C.wood2); px.rect(x, TOP + 8, 1, 10, C.wood1); px.rect(x - 14, TOP + 14, 33, 4, C.wood2); px.rect(x - 14, TOP + 14, 33, 1, C.wood1); } px.rect(440, TOP + 18, 868, 5, C.wood2); px.rect(440, TOP + 18, 868, 1, C.wood1); px.rect(440, TOP + 22, 868, 1, C.wood3);
    // windows and the morning in them
    const win = (x, y, w, h, yf, o) => { A.pane(px, x, y, w, h, o); A.beam(px, x, y, w, h, yf); };
    win(376, 408, 30, 69, GND); win(690, 402, 42, 75, GND); win(764, 402, 42, 75, GND); win(1058, 396, 40, 32, GND, {}); win(1330, 404, 32, 40, GND); win(1330, 244, 34, 79, FST); win(1010, 246, 54, 42, FST); win(690, 246, 46, 77, FST); win(850, 246, 40, 77, FST); win(470, 246, 40, 77, FST); win(540, 104, 38, 38, ATT); win(1040, 104, 38, 38, ATT); win(800, 100, 44, 40, ATT, { quiet: true }); for (const [x, w, h, k] of [[486, 40, 30, 0], [1016, 34, 26, 1], [1060, 26, 40, 0], [1112, 44, 24, 1]]) { px.rect(x, ATT - h, w, h, [C.blue2, C.rose2][k]); px.rect(x, ATT - h, w, 3, [C.blue1, C.rose1][k]); px.rect(x + w - 5, ATT - h + 3, 5, h - 3, [C.blue3, C.rose3][k]); px.rect(x + 3, ATT - h + 8, w - 10, 1, [C.blue3, C.rose3][k]); for (let q = x + 5; q < x + w - 8; q += 9) px.rect(q, ATT - h + 12, 5, 3, [C.blue1, C.rose1][k]); }
    // what hung here
    A.ghost(px, 466, 416, 30, 24, P.mint); A.ghost(px, 532, 420, 16, 22, P.mint); A.ghost(px, 604, 446, 34, 24, P.lem); A.ghost(px, 880, 424, 24, 32, P.lem); A.ghost(px, 1232, 408, 20, 26, P.blue); A.ghost(px, 600, 252, 24, 30, P.rose); A.ghost(px, 640, 262, 30, 22, P.rose); A.ghost(px, 380 + 24, 256, 22, 18, P.blue); A.ghost(px, 1222, 250, 26, 34, P.blue);
    for (const [x, y] of [[530, GND], [890, GND]]) { px.ellipse(x, y - 34, 11, 6, P[x < 560 ? 'mint' : 'lem'][2]); px.disc(x + 8, y - 43, 5, P[x < 560 ? 'mint' : 'lem'][2]); px.rect(x + 4, y - 50, 2, 4, P[x < 560 ? 'mint' : 'lem'][2]); px.rect(x + 10, y - 50, 2, 4, P[x < 560 ? 'mint' : 'lem'][2]); } // two places where somebody always sat
    
    // floors
    A.boards(px, X0, X1, GND, 14, 21); A.tiles(px, 928, 1190, GND, 14, P.aqua); A.boards(px, X0, 1236, FST, 14, 22); A.boards(px, 1300, X1, FST, 14, 23); A.boards(px, 568, 920, FST, 14, 24, { wax: true }); A.tiles(px, 928, 1190, FST, 14, P.mint); A.boards(px, X0, 364, ATT, 14, 25); A.boards(px, 388, X1, ATT, 14, 26);
    A.cellar(px, 600, 1250, GND + 14, CEL); px.rect(X0, GND + 14, 260, H, C.plum4); px.rect(1250, GND + 14, 150, H, C.plum4); px.rect(X0, CEL, X1 - X0, H - CEL, C.plum3); px.rect(600, CEL, 650, 2, C.plum2); for (let k = 0; k < 60; k++) px.rect(X0 + 4 + Math.floor(r() * 1040), CEL + 4 + Math.floor(r() * 12), 3, 1, C.plum2);
    for (let x = 1207; x < 1228; x += 4) px.rect(x, GND, 2, 13, C.zinc1); px.rect(1206, GND, 22, 2, C.zinc0); px.rect(1206, GND + 6, 22, 1, C.zinc2);
    // walls
    for (const x of [560, 920, 1190]) px.rect(x, 468, 8, 50, wl[2]); for (const x of [920, 1190]) px.rect(x, 314, 8, 50, wl[2]); px.rect(560, 355, 8, 9, C.blue4); px.rect(364, ATT, 24, 14, C.plum4); px.rect(1236, FST, 64, 14, C.plum4);
    for (const x of [560, 920, 1190]) A.wall(px, x, 378, GND, 468); for (const x of [920, 1190]) A.wall(px, x, 224, FST, 314); A.wall(px, 560, 224, FST, 355); px.rect(554, 306, 20, 49, C.blue1); px.rect(554, 306, 20, 1, C.blue0); px.rect(573, 306, 1, 49, C.blue3); px.rect(554, 354, 20, 1, C.blue3); px.rect(558, 312, 12, 15, C.blue2); px.rect(558, 332, 12, 17, C.blue2); px.rect(570, 330, 2, 3, C.brass1);
    for (const [x, d] of [[X0, 1], [1392, -1]]) { px.rect(x, 186, 8, GND - 186 - (d > 0 ? 16 : 0), C.rose1); px.rect(x, 186, 1, 316, C.rose0); px.rect(x + 7, 186, 1, 316, C.rose3); for (let y = 196; y < 500; y += 8) px.rect(x + (y % 16 ? 2 : 4), y, 3, 1, C.rose2); }
    px.rect(X0 - 8, 454, 10, 3, wl[0]); px.rect(X0 - 8, 457, 10, 1, wl[3]); px.rect(X0 - 3, 458, 4, 44, C.tin2); px.rect(X0 - 3, 458, 1, 44, C.tin1); px.rect(X0 - 5, 480, 2, 3, C.brass1); px.rect(X0 - 14, GND - 3, 14, 3, wl[0]); px.rect(X0 - 14, GND - 1, 14, 1, wl[3]);
    // the roof
    for (let x = X0 - 8; x < X1 + 8; x++) { const y = Math.round(slope(clamp(x, X0, X1))), q = [C.tile0, C.tile1, C.tile2, C.tile3]; if (x >= 1180 && x < 1212) continue; px.rect(x, y, 1, 9, q[1]); px.set(x, y, q[0]); px.set(x, y + 1, q[0]); px.rect(x, y + 6, 1, 2, q[2]); px.set(x, y + 8, q[3]); if (x % 7 === 0) px.rect(x, y + 1, 1, 6, q[2]); }
    px.rect(1176, TOP - 3, 4, 13, wl[0]); px.rect(1212, TOP - 3, 4, 13, wl[0]); px.rect(1176, TOP + 9, 40, 1, wl[3]); px.poly([[1213, TOP - 2], [1226, TOP - 26], [1229, TOP - 25], [1216, TOP - 1]], C.sky2); px.line(1213, TOP - 2, 1226, TOP - 26, wl[0]); // propped open
    for (const [x, h] of [[560, 34], [880, 26]]) { px.rect(x, TOP - h, 22, h, C.rose1); px.rect(x + 15, TOP - h, 7, h, C.rose2); for (let j = TOP - h + 6; j < TOP - 3; j += 5) px.hline(x + (j % 2) * 3, j, 14, C.rose2); px.rect(x - 2, TOP - h - 3, 26, 4, wl[0]); px.rect(x - 2, TOP - h, 26, 1, wl[3]); px.rect(x + 3, TOP - h - 9, 5, 6, C.tile1); px.rect(x + 13, TOP - h - 9, 5, 6, C.tile1); px.rect(x + 6, TOP - h - 9, 2, 6, C.tile3); px.rect(x + 16, TOP - h - 9, 2, 6, C.tile3); }
    // furniture nobody wanted
    A.crate(px, 430, GND - 22, 24, 22, { mark: 'arrows' }); A.crate(px, 500, GND - 22, 26, 22, { mark: 'house' }); A.crate(px, 501, GND - 44, 24, 22, {}); A.crate(px, 826, GND - 40, 40, 40, { mark: 'house' }); A.crate(px, 828, GND - 72, 36, 32, { mark: 'arrows' });
    A.rod(px, 656, 394, 156);  A.shelf(px, 574, 424, 86); A.shelf(px, 1004, 450, 36); A.shelf(px, 1116, 424, 64); A.jars(px, 1118, 424, 2, 3);
    px.rect(990, 484, 104, 34, wl[1]); px.rect(988, 482, 108, 4, C.aqua4); px.rect(988, 482, 108, 1, C.aqua1); for (let x = 994; x < 1090; x += 33) { px.rect(x, 490, 29, 24, wl[0]); px.rect(x, 513, 29, 1, wl[3]); px.rect(x + 28, 490, 1, 24, wl[2]); px.rect(x + 12, 493, 5, 2, C.zinc3); } px.rect(948, 450, 30, 68, wl[0]); px.rect(972, 450, 6, 68, wl[2]); px.rect(948, 474, 30, 1, wl[3]); px.rect(970, 462, 2, 8, C.zinc3); px.rect(970, 480, 2, 12, C.zinc3); px.rect(955, 456, 5, 4, C.curt1); px.rect(961, 457, 5, 4, C.potLem);
    { const n = STAIR.b - STAIR.a, q = new Pix(n + 40, 230); A.stairs(q, 20, 212, 20 + n, 212 - (GND - FST)); for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) { const v = q.d[y * q.w + x]; const X = STAIR.b + 20 - x - 1, Y = GND - 212 + y; if (v && Y < GND && px.has(X, Y)) px.d[Y * W + X] = v; } }
    A.shelf(px, 1130, 290, 54); A.bath(px, BATH.x, BATH.r, BATH.y, FST); px.rect(1126, 306, 2, 20, C.zinc2); px.rect(1112, 304, 16, 3, C.zinc1); px.rect(1112, 304, 3, 7, C.zinc2); A.loo(px, 944, FST);
    px.rect(770, 280, 46, 84, C.mint2); px.rect(768, 277, 50, 5, C.mint1); px.rect(768, 281, 50, 1, C.mint4); px.rect(773, 286, 19, 68, C.mint1); px.rect(794, 286, 19, 68, C.mint1); px.rect(791, 286, 1, 68, C.mint3); px.rect(812, 286, 1, 68, C.mint3); px.rect(788, 316, 2, 6, C.brass1); px.rect(796, 316, 2, 6, C.brass1); px.rect(770, 358, 46, 6, C.mint3); A.rod(px, 742, 254, 28);
     px.rect(364, ATT, 24, 3, C.wood2);
    for (const [x, y, w] of [[664, 178, 28], [948, 178, 28], [704, 148, 56], [880, 148, 56]]) A.shelf(px, x, y, w);
    for (let y = TOP + 6; y < ATT; y += 9) { px.rect(1190, y, 13, 2, C.wood1); px.rect(1190, y + 2, 13, 1, C.wood3); } for (const x of [1188, 1203]) { px.rect(x, TOP + 2, 3, ATT - TOP - 2, C.wood1); px.rect(x + 2, TOP + 2, 1, ATT - TOP - 2, C.wood3); }
    A.crate(px, 400, ATT - 18, 26, 18, {}); A.crate(px, 1250, ATT - 26, 36, 26, { mark: 'house' }); A.crate(px, 1290, ATT - 18, 24, 18, {}); A.crate(px, 1256, ATT - 46, 24, 20, { mark: 'arrows' });
    this.world = px.toCanvas(); this.dim = A.shade(px); this.cloud = A.clouds(); this.lamp = (() => { const q = new Pix(12, 34); A.lampcord(q, 5, 0, 10); return q.toCanvas(); })(); const cr = rng(77);
    this.cloths = [[A.cloth(15, 104, undefined, 1), 662, 396], [A.cloth(11, 88, undefined, 5), 800, 396], [A.cloth(16, 90, [C.blue0, C.blue1, C.blue2, C.blue4], 9), 751, 256], [A.cloth(16, 68, undefined, 3), 367, ATT + 12]];
    this.dapple = A.beams.flatMap((b) => Array.from({ length: 16 }, () => { const j = b.y + b.h * 0.7 + cr() * (b.yf - b.y - b.h * 0.7); return { x: b.x + (j - b.y) * 0.62 + 3 + cr() * (b.w - 10), y: j, p: cr() * 6, w: 3 + Math.floor(cr() * 4), h: 2 + Math.floor(cr() * 2) }; })).filter((d) => ![[820, 440, 52, 80], [764, 270, 58, 96], [550, 300, 28, 66], [984, 478, 116, 42], [944, 446, 38, 74], [940, 304, 40, 62], [986, 318, 140, 48]].some(([x, y, w, h]) => d.x > x - 6 && d.x < x + w && d.y > y && d.y < y + h)); this.bubbles = Array.from({ length: 7 }, (_, i) => ({ p: i / 7, x: 1000 + i * 15, s: 2 + (i % 3) })); this.van = truckArt();
    const hp = new Pix(26, 16); hp.rect(0, 0, 26, 16, C.plum4); hp.rect(0, 0, 3, 14, C.plum2); hp.rect(23, 0, 3, 14, C.plum2); hp.poly([[2, 0], [8, 0], [3, 9]], C.plum1); hp.poly([[17, 0], [24, 0], [22, 10]], C.plum1); hp.poly([[10, 0], [14, 0], [12, 4]], C.plum1); this.holeArt = hp.toCanvas();
  }
  drawFar(g, cx, cy) {
    g.drawImage(this.sky, 0, 0); { const d = Math.floor(this.t * 5 + cx * 0.04) % 480; for (const o of [-d, 480 - d]) g.drawImage(this.cloud, o, 4); } this.birds.draw(g); g.drawImage(this.town, -Math.round(cx * 0.08), 0); if (this.far.on) { const x = Math.round(this.far.x) + 90, y = A.ROAD; { const u = (this.far.x - 118) / 60; if (u > 0) { const k = Math.min(1, u), by = y - 14 + Math.round(12 * k * k - Math.sin(k * Math.PI) * 9), bx = 90 + 118 + 4 - Math.round(k * 6); g.fillStyle = C.ink; g.fillRect(bx - 1, by - 1, 7, 6); g.fillStyle = C.card0; g.fillRect(bx, by, 5, 4); g.fillStyle = C.card2; g.fillRect(bx, by + 3, 5, 1); } } const R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); }; R(C.truck, 0, -10, 15, 9); R(C.truck2, 0, -3, 15, 2); R(C.cloudLit, 3, -8, 8, 3); R(C.truck, 16, -8, 6, 7); R(C.sky2, 18, -7, 3, 3); R(C.blue4, 2, -2, 3, 3); R(C.blue4, 16, -2, 3, 3); R(C.curt1, 1, -13, 7, 3); R(C.potLem, 9, -13, 4, 3); }
    g.drawImage(this.garden, -Math.round(cx * 0.3), 34 - Math.round((cy - 340) * 0.3)); this.motes.draw(g, 0, cx);
  }
  drawBack(g, cx, cy, game) {
    g.drawImage(this.world, -cx, -cy); if (this.hole) g.drawImage(this.holeArt, 672 - cx, GND - cy);
    { const T = this.t, seen = (x, y) => x > cx - 20 && x < cx + 340 && y > cy - 20 && y < cy + 200;
      for (const d of this.dapple) if (seen(d.x, d.y)) { const x = Math.round(d.x + Math.sin(T * 1.7 + d.p) * 2.6 + Math.sin(T * 0.6 + d.x) * 2), y = Math.round(d.y + Math.cos(T * 1.3 + d.p) * 1.4), w = d.w + 2 + (Math.sin(T * 2.3 + d.p) > 0 ? 1 : 0), h = d.h + 2; for (let j = 0; j < h; j++) { const i = Math.round(Math.abs(j - (h - 1) / 2) * 1.3), sh = Math.round((j - h / 2) * 0.6); g.drawImage(this.dim, x + i + sh, y + j, w - i * 2, 1, x + i + sh - cx, y + j - cy, w - i * 2, 1); } }
      for (const [im, x, y] of this.cloths) if (seen(x, y + 60)) drawCloth(g, im, x - cx, y - cy, Math.sin(T * 0.9 + x) * 2.4 + 0.8, T * 0.5, x);
      for (const [x, y] of [[451, 378], [775, 378], [1104, 378], [966, 224], [1263, 224], [515, 224]]) if (seen(x, y)) drawCloth(g, this.lamp, x - cx, y - cy, Math.sin(T * 1.5 + x) * 2.2, 0, 0);
      for (const b of this.bubbles) { const u = (T * 0.11 + b.p) % 1, x = Math.round(b.x + Math.sin(T * 1.4 + b.x) * 5) - cx, y = Math.round(322 - u * 84) - cy; if (u < 0.94) { const s = b.s + 2; g.fillStyle = C.aqua0; g.fillRect(x + 1, y + 1, s - 2, s - 2); g.fillStyle = C.aqua2; g.fillRect(x + 1, y, s - 2, 1); g.fillRect(x + 1, y + s - 1, s - 2, 1); g.fillRect(x, y + 1, 1, s - 2); g.fillRect(x + s - 1, y + 1, 1, s - 2); g.fillStyle = C.wall0; g.fillRect(x + 1, y + 1, 1, 1); } } }
    for (const f of this.flocks) f.draw(g, cx, cy);
    { const a = this.flapA || 0, x = X0 - cx, y = GND - 16 - cy; for (let j = 0; j < 14; j++) { const q = Math.round(a * j * 0.75) * (game.cat.vx < 0 ? -1 : 1); g.fillStyle = C.tin3; g.fillRect(x - 1 + q, y + j, 4, 1); g.fillStyle = j < 2 ? C.tin0 : C.tin1; g.fillRect(x + q, y + j, 2, 1); } }
    // foam: it breathes, and it keeps the shape of whoever fell in
    for (let i = 0; i < 16; i++) { const x = BATH.x + 16 + i * 6, q = (i * 7) % 5, y = BATH.y - 3 - Math.round(q * 0.7 + Math.sin(this.t * 1.4 + i * 1.9) * 1.2 + (this.soap > 0 ? Math.sin(this.t * 14 + i) * 1.5 : 0)), n = 4 + (q % 3); g.fillStyle = C.aqua2; g.fillRect(x - 1 - cx, y - 1 - cy, n + 2, BATH.y - y); g.fillStyle = C.wall0; g.fillRect(x - cx, y - cy, n, BATH.y - y); g.fillStyle = C.aqua1; g.fillRect(x + n - 1 - cx, y + 1 - cy, 1, 2); }
    if (this.sty && (this.sty.box.down || this.sty.box.on || this.sty.box.y)) this.storyBox(g, cx, cy, game, 0); else this.box0(g, cx, cy);
  }
  box0(g, cx, cy) { const a = this.A.box; g.drawImage(a.back, 128 + a.ox - cx, GND + a.oy - cy); g.drawImage(a.front, 128 + a.ox - cx, GND + a.oy - cy); }
  storyBox(g, cx, cy, game, layer) {
    const s = this.sty, b = s.box, a = this.A.box, w = b.wob > 0 ? Math.round(Math.sin(b.wob * 46) * 1.5) : 0, x = Math.round(b.x) + a.ox + w - cx, y = Math.round(b.y) + a.oy - cy; if (!b.down !== !!layer) return;
    g.drawImage(a.back, x, y); if (!s.pop && !s.over) { g.save(); g.beginPath(); g.rect(0, 0, 320, Math.round(b.y) - 7 - cy); g.clip(); game.drawCatAt(g, Math.round(b.x) - cx, Math.round(b.y) - 6 - cy, 1, 'sleep', s.t); g.restore(); } if (!s.pop || s.over) g.drawImage(a.front, x, y);
  }
  drawFront(g, cx, cy) { this.motes.draw(g, 1, cx); const s = this.sty; if (s && s.pop && !s.over) { const a = this.A.box, w = s.box.wob > 0 ? Math.round(Math.sin(s.box.wob * 46) * 1.5) : 0; g.drawImage(a.front, Math.round(s.box.x) + a.ox + w - cx, GND + a.oy - cy); } }
  drawNear(g, cx, cy, game) {
    const s = this.sty; if (s && s.x < 900) { const b = Math.floor(s.t * 8) % 2 && s.t > 0.4 && s.v < 170 ? 1 : 0; g.drawImage(this.van, Math.round(s.x) - cx, GND + 20 - this.van.height - b - cy); this.storyBox(g, cx, cy, game, 1); }
    if (!s || s.over) g.drawImage(this.front, -Math.round(cx * 1.55), -24 + Math.round((381 - cy) * 1.4)); this.motes.draw(g, 2, cx);
  }
}
/** The removal truck, close to: too much on it, tied with one rope. */
function truckArt() {
  const p = new Pix(132, 84), T = C.truck, U = C.truck2, y = 70;
  p.rect(4, y - 16, 82, 10, U); p.rect(2, y - 20, 86, 5, T); p.rect(2, y - 20, 86, 1, C.wall0); // the open back, and a little shelf of it left for one box
  p.rect(30, y - 52, 26, 32, C.mint2); p.rect(30, y - 52, 26, 2, C.mint0); p.rect(52, y - 50, 4, 30, C.mint3); p.rect(42, y - 48, 1, 26, C.mint4); p.rect(39, y - 36, 2, 4, C.brass1); // a wardrobe
  p.rect(57, y - 38, 27, 18, C.curt1); p.rect(57, y - 38, 27, 3, C.curt0); p.rect(57, y - 26, 27, 6, C.curt2); p.rect(59, y - 47, 22, 9, C.blue2); p.rect(59, y - 47, 22, 2, C.blue0); // a sofa, a mattress
  p.poly([[34, y - 52], [38, y - 64], [50, y - 64], [54, y - 52]], C.potLem); p.rect(43, y - 52, 3, 2, C.brass2); p.rect(66, y - 57, 3, 10, C.wood2); p.rect(74, y - 57, 3, 10, C.wood2); p.rect(64, y - 59, 15, 3, C.wood1); // a lamp, a chair upside down
  for (let k = 0; k < 54; k++) p.set(30 + k, y - 40 + Math.round(Math.sin((k / 54) * Math.PI) * 7), C.wall0);
  p.rect(90, y - 38, 34, 32, T); p.rect(90, y - 38, 34, 2, C.wall0); p.rect(90, y - 12, 34, 6, U); p.rect(97, y - 34, 22, 14, C.sky2); p.rect(97, y - 34, 22, 2, C.sky4); p.disc(104, y - 25, 4, C.pig1); p.rect(100, y - 21, 9, 2, C.blue3); p.disc(113, y - 23, 3, C.wood2); p.rect(110, y - 21, 7, 2, C.curt1); p.rect(108, y - 34, 1, 14, T); p.rect(121, y - 16, 5, 5, C.glow); p.rect(121, y - 7, 8, 3, C.zinc2); p.rect(94, y - 18, 5, 2, C.zinc2);
  for (const x of [20, 74, 106]) { p.disc(x, y + 1, 9, C.blue4); p.disc(x, y + 1, 5, C.wall2); p.disc(x, y + 1, 2, C.blue4); }
  p.outline(C.ink); return p.toCanvas();
}
void lerp; void easeOut;
