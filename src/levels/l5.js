// Level 5, LAMPLIGHT: the new street, and the new house at the end of it. Everything the cat has learned, together,
// and one new thing: in front of a lamp even a small cat has a very large shadow.
import { Pix, clamp } from 'kit/pix.js';
import * as A from './l5art.js';
import { GY, IN, CEIL } from './l5art.js';
import { Level, S } from './level.js';
import { PAL as C } from '../pal/l5.js';
import { Fish, CardBox, Line, Pot, fishArt, boxArt, clothes } from '../things.js';
import { Post, postArt } from '../post.js';
import { warm, Spot, Dog, Hiding, Lamp, Sprinkler, Boat, Blower, tramp, drawTramp, catShadow } from './l5things.js';
import { Vacuum } from './l5boss.js';

const W = 3480, H = 236, ARENA = [3002, 3236], POND = [1524, 1790];
const GATES = [[636, 44, 78], [2082, 44, 78]];
export class Lamplight extends Level {
  constructor() {
    super(); this.id = 5; this.name = 'LAMPLIGHT'; this.W = W; this.H = H; this.song = 'l5'; this.C = C; this.anchorY = 0.66; this.maxX = 3440; this.start = { x: 50, y: GY }; this.endX = 3418; this.amb = { wind: 0.12 }; this.boxK = 1;
    this.solids = [S(-20, GY, POND[0] + 20, 60, 'street', 'stone'), S(POND[1], GY, W - POND[1] + 20, 60, 'street', 'stone'), S(POND[0], GY + 24, POND[1] - POND[0], 40, 'pond', 'stone'), ...GATES.map(([x, w, t]) => S(x, t, w, GY - 44 - t, 'gate', 'stone')), S(956, GY - 26, 6, 26, 'fence', 'wood'), S(1286, GY - 26, 6, 26, 'fence', 'wood'),
      S(2250, GY - 20, 16, 20, 'bin', 'metal'), S(2336, GY - 20, 16, 20, 'bin', 'metal'), S(IN, CEIL - 34, 8, GY - 9 - CEIL + 34, 'house', 'wood'), S(IN, CEIL - 34, W - IN, 34, 'house', 'wood'), S(3446, CEIL, 12, GY - CEIL - 46, 'wall', 'wood')];
    this.hull = [S(3240, GY - 44, 156, 44, 'vacuum', 'metal', { off: true }), S(3278, GY - 76, 96, 40, 'vacuum', 'cloth', { off: true }), S(3158, GY - 22, 62, 22, 'vacuum', 'metal', { off: true })]; this.solids.push(...this.hull);
    this.tramp = tramp(806, 50);
    this.basePlats = [this.tramp, ...[[12, 150, 68], [85, 146, 30], [149, 174, 36], [211, 146, 30], [293, 184, 34], [385, 146, 30], [1889, 178, 56], [2193, 146, 30], [2223, 162, 56], [2305, 176, 40], [2367, 146, 30]].map(([x, y, w]) => ({ x, y, w, kind: 'sill', snd: 'stone' })), ...[[1378, GY - 26, 140], [1798, GY - 22, 56], [2378, GY - 26, 54], [2608, GY - 20, 36]].map(([x, y, w]) => ({ x, y, w, kind: 'hedge', snd: 'cloth' })), { x: 1200, y: GY - 12, w: 34, kind: 'bench', snd: 'wood' }, { x: 300, y: 148, w: 90, kind: 'balcony', snd: 'metal' }, { x: 872, y: 106, w: 84, kind: 'tree', snd: 'wood' }, { x: 1074, y: GY - 25, w: 46, kind: 'table', snd: 'wood', dry: true }, { x: 1186, y: 146, w: 60, kind: 'parasol', snd: 'cloth', dry: true }, { x: 1316, y: GY - 28, w: 46, kind: 'kennel', snd: 'wood' }, { x: 1636, y: 152, w: 62, kind: 'bridge', snd: 'wood' }, { x: 2432, y: GY - 28, w: 42, kind: 'tail', snd: 'metal' }, { x: 2474, y: GY - 74, w: 96, kind: 'truck', snd: 'metal' }, { x: 2571, y: GY - 54, w: 32, kind: 'cab', snd: 'metal' }, { x: 2846, y: GY - 34, w: 44, kind: 'pile', snd: 'cloth' }];
    this.K = clothes(C); this.A = { fish: fishArt(C), box: boxArt(C), post: postArt(C) }; this.stage = 0; this.hutA = 1;
    const G = 'none:30;start;none:60;', at = (x, y, s = '') => G + 'warp:' + x + ',' + y + ';none:40' + s; this.route = G + 'to:200;none:20';
    this.shots = [{ name: '1-title', steps: 'none:150', title: true }, { name: '2-street', steps: at(200, GY) }, { name: '3-shadow', steps: at(508, GY), sky: false }, { name: '4-garden', steps: at(880, GY) }, { name: '5-water', steps: at(1096, GY, ';none:60') }, { name: '6-pond', steps: at(1545, GY - 2) }, { name: '7-leaves', steps: at(2290, GY, ';none:60') }, { name: '8-home', steps: at(2620, GY) }, { name: '9-hall', steps: at(2880, GY) }, { name: '10-vacuum', steps: at(3126, GY, ';none:290') }, { name: '11-phase', steps: at(3126, GY, ';none:520') }];
    this.meta = { sky: [C.sky0, C.sky1, C.sky2, C.sky3, C.sky4], subject: { name: 'the new street', x: [0, W] }, feel: { flatX: 250, ledge: { x: 636, y: GY, plat: 'street' } } };
    this.hints = [{ id: 'tiger', x: () => (this.spots.some((q, i) => i < 2 && q.k >= 3 && !this.dogs[i].gone) ? this.cx : -999), y: 134, r: 80, ry: 90, keys: () => ['C'], done: () => this.said }, { id: 'tiger2', x: () => (this.boss && this.boss.st === 'stare' && this.boss.lit && this.boss.t > 1.1 ? this.cx : -999), y: 134, r: 80, ry: 90, keys: () => ['C'], done: () => this.boss.woke }, { id: 'plug', x: () => (this.boss && this.boss.st === 'last' ? 3020 : -999), y: 140, r: 260, ry: 90, keys: () => ['X'], done: () => this.boss.beaten }, { id: 'turn3', x: () => 2632, y: 150, r: 70, keys: () => ['X'], done: () => this.spots[2].face > 0 }, { id: 'turn', x: () => 1990, y: 150, r: 60, keys: () => ['X'], done: () => this.spots[1].face > 0 }, { id: 'hold5', x: () => (this.pull > 0 || (this.air && this.air.st === 'on') ? this.cx : -999), y: 150, r: 70, ry: 90, keys: () => ['_'], done: (g) => this.heldOn > 0.6 && g.cat.x > POND[1] }, { id: 'flap', x: () => IN - 14, y: 156, r: 26, keys: () => ['_', '>'], done: (g) => g.cat.x > IN + 6 }, { id: 'cable', x: () => (this.boss && this.boss.weak ? this.cx : -999), y: 134, r: 80, ry: 90, keys: () => ['X'], done: () => this.boss.hp < 8 }];
    this.eager = (c) => Math.abs(c.x - IN) < 12 && c.y > GY - 4 && this.dogs[2].gone;
  }
  populate() {
    const { fish, box, post } = this.A, K = this.K; this.stage = 0; this.soaks = 0; warm(); this.pull = 0; this.air = null; this.airT = 0; this.said = 0; this.heldOn = 0; this.puffV = 0; for (const s of this.hull) s.off = true;
    this.lamps = [120, 420, 752, 1410, 1880, 2436, 2660].map((x) => new Lamp(x)); this.spots = [new Spot(484, 1), new Spot(1990, -1, { turn: true }), new Spot(2632, -1, { turn: true })];
    this.dogs = [new Dog(658, { act: 1, to: 1340 }), new Dog(2104, { act: 2, to: 2560 }), new Dog(2724, { act: 3, to: 9999 })]; this.sprinklers = [new Sprinkler(1030, 0), new Sprinkler(1150, 1.9), new Sprinkler(1258, 0.4)];
    this.boat = new Boat(1553, 1553, 1760); this.blowers = [new Blower(1496, 1), new Blower(2446, -1, GY - 24)]; this.plats = [...this.basePlats, this.boat.plat];
    this.lines = [new Line(952, 1188, 98, 102, [[0.14, K.sockV], [0.27, K.shirtM], [0.42, K.pants], [0.6, K.dress], [0.76, K.towelS], [0.88, K.sockM]], { sag: 8 })];
    this.pots = [new Pot(318, 148, 'geranium', C, [302, 388]), new Pot(340, 148, 'cactus', C, [302, 388]), new Pot(366, 148, 'geranium', C, [302, 388]), new Pot(60, 150, 'cactus', C, [14, 78])];
    this.fishes = [new Fish(345, 108, fish), new Fish(740, 170, fish), new Fish(1070, 74, fish), new Fish(1097, GY - 12, fish), new Fish(1216, 122, fish), new Fish(1660, 178, fish), new Fish(2300, 150, fish), new Fish(2930, 128, fish)];
    this.spare = [new Fish(3064, 152, fish), new Fish(3170, 152, fish)]; for (const f of this.spare) f.got = true; this.fishes.push(...this.spare);
    this.boxes = [new CardBox(934, 106, 0, box), new CardBox(1668, 152, 1, box), new CardBox(2540, GY - 74, 2, box)]; this.posts = [new Post(1462, GY, post), new Post(2170, GY, post), new Post(2826, GY, post)];
    this.hides = [new Hiding(1339, GY - 27, () => this.dogs[0].st === 'gone' && !(this.dogs[1].st !== 'guard' && this.cx > 1900)), new Hiding(2404, GY - 22, () => this.dogs[1].st === 'gone' && this.dogs[2].st === 'guard')];
    this.extras = [...this.lamps, ...this.hides, ...this.spots, ...this.dogs, ...this.sprinklers, this.boat, ...this.blowers]; this.boss = new Vacuum({ arena: ARENA, from: (c) => c.x > 3118 && c.x < 3230 && c.y > GY - 8 && c.onGround });
  }
  get all() { return [...super.all, { kind: 'head', late: true, live: false, update() {}, draw: (g, cx, cy, game) => { if (cx > 2700 && !(this.boss.st === 'beaten' && this.boss.t > 3)) this.boss.drawHead(g, cx, cy, game); } }]; }
  /** The second and third time round, the dogs that have already met the cat stay met. */
  arrive(at) { if (at > 0) { this.dogs[0].st = 'gone'; } if (at > 1) { this.dogs[1].st = 'gone'; } if (at > 2) this.dogs[2].st = 'gone'; }
  finished(game) { return this.boss.open && game.cat.x > this.endX && game.cat.onGround; }
  lit(s, c) { return s.k >= 3 && (c.x - s.x) * s.face > 0; }
  meowed(game) {
    const c = game.cat; if (this.boss.live) { this.boss.startled(game); if (this.boss.st === 'recoil') this.said = 1; return; }
    const S3 = this.spots[2]; if (Math.abs(c.x - S3.x) < 110 && S3.face < 0) { S3.wob = 0.6; game.sound.creakLine(); }
    for (const s of this.spots) if (this.lit(s, c)) { this.said = 1; game.sound.roar(0.8); game.shake(0.4); game.setFace({ eyes: 'shut', mouth: 'open' }, 0.5); for (const d of this.dogs) if ((d.x - c.x) * s.face > 0 && Math.abs(d.x - s.x) < 210) d.scare(game); }
  }
  update(dt, game) {
    this.t += dt; const c = game.cat; this.cx = c.x; const B = this.boss; let push = 0;
    this.indoors = c.x > IN; const inn = c.x > IN + 3; this.hutA = clamp(this.hutA + (inn ? -3 : 3) * dt, 0, 1); for (const l of this.lines) l.update(dt);
    // the neighbours and their leaves
    const Q = this.blowers, on = c.x > POND[0] - 24 && c.x < POND[1] - 6 && c.y > 140 ? Q[0] : c.x > 2140 && c.x < 2420 ? Q[1] : null; this.airT -= dt; const E = this.air;
    if (!E && on && this.airT <= 0 && game.state === 'play') { this.air = { of: on, st: 'warn', t: 0 }; this.air_of = on.face; game.sound.motor(true, 0.6, 0.35); } if (E) { E.t += dt; if (E.st === 'warn' && E.t > 0.8) { E.st = 'on'; E.t = 0; game.sound.rush(1, 2.2); } else if (E.st === 'on' && E.t > 2.5) { this.air = null; this.airT = this.air_of < 0 ? 0.8 : 1.4; } }
    this.puffV = 0; if (this.air && this.air.st === 'on') { const f = this.air.of.face, u = Math.min(1, this.air.t / 0.25) * Math.min(1, (2.5 - this.air.t) / 0.3); push = f * (f > 0 ? 88 : 156) * u; if (f > 0) { this.puffV = push; if (c.x < POND[0] - 4) push = 0; } const bin = f < 0 && this.solids.some((s) => s.kind === 'bin' && s.x > c.x && s.x - c.x < 26 && c.y > s.y); if (bin) push = 0; }
    // the machine breathes in
    if (this.pull) { push = c.onGround ? this.pull : this.pull * 0.8; } if (push && c.low && c.onGround) { push = 0; this.heldOn += dt; } if (c.state !== 'free' || (c.y < 120 && !this.pull)) push = 0; c.push = game.state === 'play' ? push : 0; if (push && c.onGround) game.setFace({ eyes: 'squeeze', ears: 'plane' }, 0.12);
    // water is wet
    if (game.state === 'play' && c.x > POND[0] && c.x < POND[1] && c.y > GY + 11) { game.sound.splash(1.2); for (let i = 0; i < 18; i++) game.parts.dot(c.x + (Math.random() - 0.5) * 14, GY + 3, i % 2 ? C.wat0 : C.wat1, 0.7, (Math.random() - 0.5) * 160, -80 - Math.random() * 120, 420); this.soaks = (this.soaks || 0) + 1; this.air = null; this.airT = 2.2; c.push = 0; game.lose('soak', -1, { free: true, to: { x: 1484, y: GY } }); game.met('pond'); this.boat.x = Math.min(this.boat.x, 1600); }
    { const s = this.spots[1]; if (s.face < 0 && Math.abs(c.x - s.x) < 90 && !this.dogs[1].gone && Math.floor(this.t / 1.6) !== this.nag) { this.nag = Math.floor(this.t / 1.6); s.wob = 0.45; game.sound.creakLine(); } }
    // the third time the lamp is for the dog
    { const d = this.dogs[2], s = this.spots[2]; this.dogK = d.gone ? 0 : s.size(d.x); if (this.dogK && ['guard', 'growl', 'bark'].includes(d.st)) { this.dogT = (this.dogT || 0) + dt; if (this.dogT > 0.6 && !d.odd) { d.odd = true; game.sound.yelp(0.35); } if (this.dogT > 1.9) { d.st = 'guard'; d.odd = false; d.scare(game); d.back = true; game.sound.roar(0.3); } } else this.dogT = 0; if (d.back && d.st === 'run') { d.face = -1; d.x -= 380 * dt; if (d.x < game.cam.x - 40) d.st = 'gone'; } }
    if (B.beaten) for (const s of this.hull) s.off = B.t < 3.2; if (B.beaten && B.t < 3.4 && c.x > 3150) c.x = Math.max(3150, c.x - 90 * dt);
    if (this.boss.st === 'enter' && B.t < 0.1) this.stage = 0;
  }
  farewell(c, t, game) { c.scriptPose = 'walk'; if (t < 1.1) { c.x += 26 * dt60; c.face = 1; if (Math.floor(t * 4) !== this.fs) { this.fs = Math.floor(t * 4); game.sound.paw('wood'); } } else c.scriptPose = 'look'; return t > 1.5; }
  // ------------------------------------------------------------------ paint
  paint() {
    this.sky = A.sky(320, 180); this.cl = A.clouds(700, 80); this.fr = A.far(760, 190); this.bk = A.backs(1560, 240); const px = new Pix(W, H);
    A.pave(px, 0, 700); A.lawn(px, 700, POND[0]); A.pond(px, POND[0], POND[1], GY + 6); A.lawn(px, POND[1], 2130); A.pave(px, 2130, IN);
    // the street: every front has its own idea of an evening
    A.house(px, -14, 144, 64, 'blu', { tex: 'board', win: [[24, 84, 24, 28, 1], [82, 84, 24, 28, 4], [30, 122, 60, 26, 3]], door: [104, 'mag1', 'mag2'], chim: 30 });
    A.house(px, 136, 128, 78, 'ros', { tex: 'brick', gable: 46, attic: 2, win: [[18, 96, 26, 30, 5], [82, 96, 26, 30, 1], [16, 146, 30, 26, 6]], door: [80, 'zinc2', 'zinc3'], chim: 92 });
    A.house(px, 278, 150, 54, 'sea', { tex: 'board', win: [[24, 72, 22, 26, 2], [64, 72, 22, 26, 1], [104, 72, 22, 26, -1], [28, 112, 74, 32, 5], [18, 160, 28, 22, 3]], door: [112, 'vac1', 'vac2'], chim: 110 });
    A.house(px, 444, 236, 62, 'but', { tex: 'plain', win: [[14, 82, 20, 24, 1], [190, 76, 0, 0, -1]].slice(0, 1), chim: 150 }); px.rect(296, 146, 98, 3, C.wood2); for (let i = 298; i < 394; i += 6) px.rect(i, 134, 1, 13, C.sea4); px.rect(296, 133, 98, 2, C.sea4);
    for (const [x, w, t] of GATES) A.gate(px, x, w, t); A.shade(px, 430, 60, 446, GY, () => 0.7);
    // the gardens
    A.house(px, 1392, 118, 92, 'blu', { tex: 'brick', gable: 40, win: [[16, 112, 24, 28, 4], [70, 112, 24, 28, 2], [44, 152, 26, 24, 1]], chim: 20 });
    A.fence(px, 700, 956, 156, 40); A.fence(px, 962, 1286, 156, 40, 'sea'); A.fence(px, 1292, 1392, 156, 40); for (const x of [956, 1286]) { px.rect(x, GY - 28, 6, 28, C.cv0); px.rect(x + 4, GY - 28, 2, 28, C.cv2); px.rect(x - 1, GY - 30, 8, 3, C.cv0); }
    A.hedge(px, 1376, GY - 24, 144, 24, 3); A.tree(px, 912, GY, 74, 34, 5); px.rect(870, 106, 88, 5, C.wood1); px.rect(870, 106, 88, 1, C.wood0); px.rect(870, 110, 88, 1, C.wood3); for (const x of [876, 950]) for (let j = 0; j < 26; j++) px.rect(x + (x < 900 ? j : -j) * 0.7, 111 + j, 3, 1, C.wood3); px.rect(872, 88, 2, 18, C.wood2); px.rect(904, 88, 2, 18, C.wood2); px.rect(872, 88, 34, 2, C.wood1);
    px.rect(1187, 98, 3, 98, C.wood2); px.rect(1187, 98, 1, 98, C.wood0); { const X = 1216; px.rect(X - 1, 146, 3, 50, C.cv2); px.rect(X - 1, 146, 1, 50, C.cv0); for (let j = 0; j < 14; j++) { const w = Math.round(30 * Math.sqrt((j + 1) / 14)); for (let i = -w; i <= w; i++) px.set(X + i, 142 + j, Math.floor((i / w) * 2.5 + 8) % 2 ? (i > w * 0.4 ? C.mag2 : C.mag1) : i > w * 0.4 ? C.cv1 : C.cv0); } for (let i = -30; i < 30; i += 6) px.rect(X + i, 156, 5, 2, C.mag2); px.rect(1200, GY - 12, 34, 3, C.wood1); px.rect(1200, GY - 12, 34, 1, C.wood0); for (const q of [1202, 1229]) px.rect(q, GY - 9, 3, 9, C.wood3); }
    px.rect(1074, GY - 25, 46, 4, C.wood1); px.rect(1074, GY - 25, 46, 1, C.wood0); for (const q of [1078, 1113]) { px.rect(q, GY - 21, 3, 21, C.wood2); } for (let i = 0; i < 46; i++) { const h = 5 + (Math.floor(i / 6) % 2) * 2; px.rect(1074 + i, GY - 25, 1, h, Math.floor(i / 4) % 2 ? C.cv0 : C.zinc1); } px.rect(1084, GY - 31, 6, 6, C.zinc2); px.rect(1098, GY - 29, 8, 4, C.mag1);
    px.rect(1318, GY - 24, 42, 24, C.mag1); px.rect(1354, GY - 24, 6, 24, C.mag2); for (let j = 0; j < 9; j++) px.rect(1313 + j, GY - 24 - j * 0.5, 52 - j * 2, 2, C.slo2); px.rect(1312, GY - 28, 54, 5, C.slo2); px.rect(1312, GY - 28, 54, 1, C.slo0); px.ellipse(1339, GY - 8, 11, 12, C.vac4); px.rect(1326, GY, 26, 3, C.hed3); px.rect(1329, GY - 24, 20, 5, C.cv0); // the kennel, with a small sign that says nothing
    for (const s of [1030, 1150, 1258]) for (let x = s - 58; x < s + 58; x++) { const dry = (x > 1072 && x < 1122) || (x > 1184 && x < 1248); if (!dry && Math.sin(x * 0.7) > -0.5) { px.set(x, GY, C.wat1); if (Math.sin(x * 0.31) > 0.2) px.set(x, GY + 1, C.wat2); } } // wet, and not wet
    // the pond, what is left of the bridge
    px.rect(1634, 152, 66, 5, C.wood1); px.rect(1634, 152, 66, 1, C.wood0); px.rect(1634, 156, 66, 1, C.wood3); for (const x of [1642, 1688]) { px.rect(x, 157, 4, 50, C.wood2); px.rect(x, 157, 1, 50, C.wood0); } for (const [x, s] of [[1634, -1], [1700, 1]]) for (let j = 0; j < 7; j++) px.rect(x + s * j - (s < 0 ? 1 : 0), 152 + (j >> 1), 1, 5 - (j >> 1), C.wood2); px.rect(1638, 134, 2, 18, C.wood2); px.rect(1694, 134, 2, 18, C.wood2); for (let i = 0; i < 56; i++) px.set(1639 + i, 137 + Math.round(Math.sin((i / 56) * 3.14) * 5), C.cv0);
    for (const x of [1716, 1726, 1782, 1530]) { px.rect(x, 168, 2, 36, C.hed2); px.rect(x - 1, 164, 4, 9, C.wood2); px.rect(x + 3, 178, 1, 26, C.hed3); }
    A.tree(px, 1838, GY, 92, 30, 9); A.hedge(px, 1796, GY - 20, 60, 20, 6); A.house(px, 1862, 118, 84, 'sea', { tex: 'board', gable: 44, attic: 4, win: [[14, 104, 24, 28, 2], [76, 104, 24, 28, 3], [30, 150, 50, 26, 6]], chim: 84 }); A.house(px, 1980, 104, 84, 'but', { tex: 'plain' });
    A.house(px, 2126, 66, 84, 'but', { tex: 'plain' }); A.house(px, 2192, 96, 62, 'ros', { tex: 'board', win: [[12, 80, 24, 28, 5], [56, 80, 24, 28, 4], [34, 128, 50, 32, 2]], door: [6, 'vac1', 'vac2'], chim: 40 }); A.house(px, 2290, 130, 80, 'blu', { tex: 'brick', gable: 46, attic: 3, win: [[16, 100, 26, 28, 1], [86, 100, 26, 28, 6], [18, 146, 34, 28, 4]], door: [82, 'mag1', 'mag2'], chim: 96 }); for (const x of [2250, 2336]) A.bin(px, x, GY);
    A.hedge(px, 2376, GY - 24, 58, 24, 4); A.tree(px, 2470, GY, 78, 32, 14); A.truck(px, 2474, GY); px.rect(2432, GY - 28, 44, 3, C.zinc2); px.rect(2432, GY - 28, 44, 1, C.zinc0); for (let i = 0; i < 28; i += 2) px.rect(2442 + i * 0.3, GY - 26 + i, 3, 2, C.zinc3); A.hedge(px, 2606, GY - 18, 40, 18, 21); A.house(px, 2650, 112, 92, 'ros', { tex: 'board' }); px.rect(2698, GY - 2, 50, 2, C.mag2); px.rect(2700, GY - 2, 46, 1, C.mag0);
    // inside, four times: before, and after, and after, and after
    this.rooms = [0, 1, 2, 3].map((n) => { const q = new Pix(W - IN, H); const f = new Pix(W, H); A.inside(f, IN + 4, W, n); A.boards(f, IN + 4, W, n); A.hallThings(f); for (let y = 0; y < H; y++) for (let x = 0; x < W - IN; x++) q.d[y * q.w + x] = f.d[y * W + x + IN]; return q; });
    for (const q of this.rooms) { for (let y = CEIL; y < GY; y++) for (let x = 2992; x < 3000; x++) q.set(x - IN, y, y < 128 ? (x < 2994 ? C.cv0 : C.pap2) : 0); this.arch(q); } this.rooms = this.rooms.map((q) => q.toCanvas()); const pl = new Pix(W, H); A.pile(pl, 2846, GY, [[0, 0, 44, 20, 1], [4, 20, 34, 14, 2]]); A.pile(pl, 2872, GY, [[20, 0, 22, 16, 1]]); A.lampStand(pl, 3404, GY); this.piles = pl.toCanvas();
    const lp = px.clone(); for (const x of [120, 420, 752, 1410, 1880, 2436, 2660]) A.light(lp, x - 74, 88, x + 74, H, (a, b) => { const d = Math.hypot((a - x) / 74, (b - 108) / (b > GY ? 150 : 100)); return b < 92 ? 0 : 1.25 - d * 1.3; });
    this.litC = lp.toCanvas(); this.world = px.toCanvas(); const sh = new Pix(W, H); A.front(sh, IN, W); this.shell = sh.toCanvas();
  }
  /** Between the hall and the room there is only a frame: the family took the door off to get something large in. */
  arch(q) { for (let y = 128; y < GY; y++) for (let x = 2992; x < 3000; x++) q.set(x - IN, y, C.pap1); for (const x of [2990, 3000]) q.rect(x - IN, CEIL + 4, 2, GY - CEIL - 4, C.cv0); q.rect(3438 - IN, GY - 70, 8, 70, C.cv0); q.rect(3446 - IN, GY - 66, 40, 66, C.win1); q.rect(3446 - IN, GY - 66, 40, 22, C.win0); }
  loop(g, im, off, y) { const w = im.width, o = -(((Math.round(off) % w) + w) % w); g.drawImage(im, o, y); if (o + w < 320) g.drawImage(im, o + w, y); }
  drawFar(g, cx, cy) { if (!this.warm) { this.warm = true; for (const im of [this.world, this.litC, this.shell, this.piles, ...this.rooms]) g.drawImage(im, 0, 0, 1, 1, 0, 0, 1, 1); } g.drawImage(this.sky, 0, 0); this.loop(g, this.cl, cx * 0.03 + this.t * 1.6, 2); this.loop(g, this.fr, cx * 0.12, -Math.round(cy * 0.3)); this.loop(g, this.bk, cx * 0.36, 6 - Math.round(cy * 0.62));
    // the swifts are the last ones out
    for (let i = 0; i < 6; i++) { const u = this.t * 0.42 + i * 0.13, x = Math.round(((u * 210) % 520) - 90 + Math.sin(u * 5 + i) * 16), y = Math.round(34 + Math.sin(u * 3.1 + i * 0.7) * 16 + i * 3), f = Math.floor(this.t * 11 + i) % 3; g.fillStyle = C.bk3; g.fillRect(x, y, 3, 1); g.fillRect(x - 2, y - (f ? 1 : -1), 2, 1); g.fillRect(x + 3, y - (f ? 1 : -1), 2, 1); } }
  drawBack(g, cx, cy, game) {
    if (cx < IN) { g.drawImage(this.world, -cx, -cy); for (const l of this.lamps) if (l.u > 0.5) { const a = Math.max(0, l.x - 74 - cx), b = Math.min(320, l.x + 74 - cx); if (b > a) g.drawImage(this.litC, a + cx, 0, b - a, H, a, -cy, b - a, H); } }
    if (cx + 320 > IN && this.hutA < 1) { const B = this.boss, X = IN - cx, f = B.st === 'feast'; g.drawImage(this.rooms[this.stage], X, -cy); if (f) { const e = Math.round(B.eatX) - IN; if (e < W - IN) g.drawImage(this.rooms[B.stageTo], Math.max(0, e), 0, W - IN - e, H, X + Math.max(0, e), -cy, W - IN - e, H); } g.drawImage(this.piles, -cx, -cy); }
    if (cx < IN) { // somebody is watching something with a chase in it; and the trees are letting go of a few
      for (const [x, y, w, h] of [[155, 149, 24, 20], [1439, 155, 20, 18], [2309, 149, 28, 22]]) { const X = x - cx; if (X > -40 && X < 320) { const k = Math.floor(Math.sin(Math.floor(this.t * 6.5) * 12.9) * 43758) & 3; g.globalAlpha = [0.12, 0.3, 0.5, 0.36][k]; g.fillStyle = [C.sky0, C.vac0, C.cv0, C.sea0][k]; g.fillRect(X, y - cy, w, h); g.globalAlpha = 1; } }
      for (let i = 0; i < 12; i++) { const u = this.t * (13 + (i % 4) * 5) + i * 97, x = Math.round((((-cx * 1 + u) % 360) + 360) % 360) - 20, y = Math.round(20 + ((i * 53 + this.t * (7 + (i % 3) * 3)) % 158) + Math.sin(this.t * 1.7 + i) * 6), f = Math.floor(this.t * 5 + i) % 2; if (y + cy < GY) { g.fillStyle = [C.hed1, C.sun1, C.mag0][i % 3]; g.fillRect(x, y, f ? 3 : 2, f ? 1 : 2); } } }
    else if (this.stage < 3) for (let i = 0; i < 16; i++) { const x = Math.round((((i * 71 - cx + this.t * (3 + (i % 3))) % 330) + 330) % 330), y = Math.round(70 + ((i * 37 + this.t * 5) % 120) + Math.sin(this.t + i) * 5) - cy; g.fillStyle = C.win0; g.fillRect(x, y, 1 + (i % 2), 1); }
    if (this.shade > 0 && cx > 2700) this.looms(g, cx, cy, game);
    for (const l of this.lines) l.drawBack(g, cx, cy, C, game.wind); for (const l of this.lines) l.drawRope(g, cx, cy, C); drawTramp(g, this.tramp, cx, cy, 1 / 60);
    // shadows, on whatever is behind
    const c = game.cat; if (!this.indoors) for (const s of this.spots) { if (s.k) catShadow(g, game, c.x + s.face * (s.k >= 3 ? 46 : 26 + s.k * 13) - cx, GY - cy, s.k, c.face, [0, 0, 320, GY - cy], 0.5); }
    if (this.dogK) { const d = this.dogs[2]; this.dogShade(g, cx, cy, 0); }
  }
  /** Only for the trailer: the thing in the next room, as far as the wallpaper knows. shade 0-1: how far it has come up. */
  looms(g, cx, cy, game) {
    const c = this.lc || (this.lc = document.createElement('canvas')); c.width = 320; c.height = 180; const q = c.getContext('2d'), B = this.boss, on = B.lamp; B.draw(q, 3104, 4, game); B.drawHead(q, 3112, 118, game); q.globalCompositeOperation = 'source-in'; q.fillStyle = C.shl; q.fillRect(0, 0, 320, 180); if (on) { q.globalCompositeOperation = 'destination-out'; const X = Math.round(B.hx) - 3112, Y = Math.round(B.hy) - 118; for (const [e, f] of [[-20, 0], [2, -2]]) for (let j = -6; j <= 6; j++) { const w = Math.round(Math.sqrt(36 - j * j)); q.fillRect(X + e - w, Y - 17 + f + j, w * 2, 1); } }
    g.save(); g.beginPath(); g.rect(IN + 8 - cx, CEIL - cy, 224, GY - CEIL); g.clip(); g.globalCompositeOperation = 'multiply'; g.drawImage(c, 2808 - cx, Math.round((1 - this.shade) * 150)); g.restore();
  }
  /** Two times life size, ears and all. It does what he does. */
  dogShade(g, cx, cy, front) { const d = this.dogs[2]; d.shadowOn(g, d.x + 10 - cx, GY - cy, 2.2, front ? [IN - cx, 0, 200, GY - cy] : [0, 0, Math.max(0, IN - cx), GY - cy]); }
  drawFront(g, cx, cy) {
    if (cx + 320 > IN - 12 && this.hutA > 0) { g.globalAlpha = Math.round(this.hutA * 4) / 4; g.drawImage(this.shell, -cx, -cy); g.globalAlpha = 1; if (this.dogK && this.hutA > 0.9) this.dogShade(g, cx, cy, 1); }
    // the water is in front of whoever is in it
    if (cx < POND[1] && cx + 320 > POND[0]) { for (let x = Math.max(0, POND[0] - cx); x < Math.min(320, POND[1] - cx); x++) { const y = GY + 6 + Math.round(Math.sin((x + cx) * 0.12 + this.t * 2.4) * 0.8) - cy; g.fillStyle = C.wat0; g.fillRect(x, y, 1, 1); } g.fillStyle = C.wat2; for (let i = 0; i < 9; i++) { const x = POND[0] + ((i * 61 + Math.floor(this.t * 9)) % (POND[1] - POND[0] - 18)) - cx; g.fillRect(x, GY + 11 + (i * 5) % 17 - cy, 14, 1); } }
  }
}
const dt60 = 1 / 60;
