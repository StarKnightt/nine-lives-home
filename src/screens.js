// The game around the game: title, options, controls, the way home (the map), pause, the card at the end of a level.
import { clamp, easeOut, easeBack, easeInOut, Pix, rng } from 'kit/pix.js';
import { textWidth } from 'kit/font.js';
import { VW, VH, cap, text, big, drawDisplay, strip, bell, boxIcon, Menu, panel, dim, paw } from './ui.js';
import { CAT as K, BASE } from './pal/common.js';
import { clock } from './save.js';

const LIST = [[['<', '>'], 'RUN'], [['SPACE'], 'JUMP'], [['^'], 'CLIMB'], [['_'], 'LOW'], [['X'], 'PAW'], [['C'], 'MEOW']];
export class Title {
  constructor(game) {
    this.id = 'title'; this.runs = true; this.game = game; this.t = 0; this.menu = null;
  }
  open() { // the list appears with the first key; before that it is only a picture
    const g = this.game, s = g.save, it = [];
    if (s.started) it.push({ label: 'CONTINUE', act: () => g.resume() });
    it.push({ label: 'NEW GAME', act: () => (s.started ? (g.scr = new Sure(g, this)) : g.newGame()) });
    if (s.started) it.push({ label: 'THE WAY HOME', act: () => g.wipe.go(() => g.toMap()) });
    it.push({ label: 'OPTIONS', act: () => (g.scr = new Options(g, this)) }, { label: 'CREDITS', act: () => g.wipe.go(() => g.toCredits(false)) });
    const wide = g.device === 'touch'; this.menu = new Menu(it, { x: 214, y: s.started || wide ? 72 : 78, gap: wide ? 17 : 12 }); // a finger needs more than an arrow does
    this.menu.pad = wide ? 4 : 0; this.menu.i = 0;
  }
  update(dt, inp) {
    this.t += dt; const g = this.game;
    if (!this.menu) { if (inp.startPressed || inp.jumpPressed || inp.actPressed || (inp.mouse && inp.mouse.click)) { g.sound.init(); if (g.solo) return g.play(g.solo); g.sound.cat('mrrp', 0.9); g.music('title'); this.open(); this.mt = 0; } return; }
    this.mt += dt; this.menu.update(dt, inp, g);
  }
  draw(g) {
    const t = this.t, drop = (o) => (i) => { const u = clamp(t * 1.8 - i * 0.05 - o, 0, 1); return { a: u > 0 ? 1 : 0, dy: Math.round((1 - easeBack(u)) * -26) }; };
    drawDisplay(g, big('NINE LIVES'), VW / 2, 12, drop(0)); drawDisplay(g, big('HOME'), VW / 2, 38, drop(0.4));
    if (this.menu) { panel(g, 156, 66, 116, this.menu.items.length * this.menu.gap + 12 - this.menu.pad, 0.82); this.menu.draw(g); } else { g.globalAlpha = 0.92 + 0.08 * Math.sin(t * 4); text(g, this.game.device === 'pad' ? 'PRESS A' : this.game.device === 'touch' ? 'TAP TO PLAY' : 'PRESS SPACE', VW / 2, 74); g.globalAlpha = 1; }
    g.fillStyle = BASE.ink; g.fillRect(0, VH - 18, VW, 18); g.fillStyle = K.collar; g.fillRect(0, VH - 18, VW, 1); strip(g, this.game.device === 'touch' ? LIST.filter(([k]) => 'SPACE X C'.includes(k[0]) && k[0].length) : LIST, VW / 2, VH - 15, this.game.device);
  }
}
/** Starting again throws the old way home away: ask once. */
class Sure {
  constructor(game, back) { this.id = 'sure'; this.runs = true; const no = () => (game.scr = back); this.menu = new Menu([{ label: 'NO, KEEP MY WAY HOME', act: no }, { label: 'YES, FROM THE START', act: () => { game.save.restart(); game.used = game.save.d.used; game.newGame(); } }], { y: 92, gap: 14, back: no }); this.game = game; }
  update(dt, inp) { this.menu.update(dt, inp, this.game); }
  draw(g) { dim(g, 0.35); panel(g, 60, 60, 200, 66); text(g, 'START AGAIN?', VW / 2, 72, BASE.uiGold); this.menu.draw(g); }
}
const bar = (n) => '-'.repeat(0) + n;
export class Options {
  constructor(game, back) {
    this.id = 'options'; this.game = game; this.back = back; this.runs = back.runs; const o = game.save.d.opt, lv = (k) => (d, wrap) => { o[k] = wrap && o[k] === 10 ? 0 : clamp(o[k] + d, 0, 10); game.applyOptions(); if (k === 'sfx') game.sound.cat('mew', 0.6); };
    const leave = () => { game.save.write(); game.scr = back; };
    this.menu = new Menu([
      { label: 'MUSIC', bar: () => o.music, turn: lv('music') }, { label: 'EFFECTS', bar: () => o.sfx, turn: lv('sfx') }, { label: 'SCREEN SHAKE', on: () => o.shake, turn: () => { o.shake = o.shake ? 0 : 1; game.applyOptions(); if (o.shake) game.cam.shake(0.8); } },
      { label: 'FULL SCREEN', on: () => !!document.fullscreenElement, turn: () => full() }, { label: 'CONTROLS', act: () => (game.scr = new Controls(game, this)) }, { label: 'BACK', act: leave },
    ], { x: 78, y: 50, gap: 15, align: 0, back: leave });
    this.menu.row = (k) => ({ x: 56, y: 47 + k * 15, w: 208, h: 15 });
  }
  update(dt, inp) { this.menu.update(dt, inp, this.game); }
  draw(g) {
    dim(g, 0.35); panel(g, 48, 26, 224, 122); text(g, 'OPTIONS', VW / 2, 34, BASE.uiGold); this.menu.draw(g);
    this.menu.items.forEach((it, k) => { const y = 50 + k * 15; if (it.bar) { const n = it.bar(); for (let i = 0; i < 10; i++) { g.fillStyle = BASE.ink2; g.fillRect(170 + i * 9, y, 7, 7); if (i < n) { g.fillStyle = k === this.menu.i ? BASE.uiGold : BASE.ui; g.fillRect(170 + i * 9, y + 6 - Math.round((i / 9) * 6), 7, 1 + Math.round((i / 9) * 6)); } } } if (it.on) text(g, it.on() ? 'ON' : 'OFF', 170, y, k === this.menu.i ? BASE.uiGold : BASE.ui, 0); });
    void bar;
  }
}
export function full() { try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else document.documentElement.requestFullscreen().catch(() => {}); } catch { /* the page may not allow it */ } }
class Controls {
  constructor(game, back) { this.id = 'controls'; this.game = game; this.back = back; this.runs = back.runs; this.t = 0; }
  update(dt, inp) { this.t += dt; if (this.t > 0.15 && (inp.startPressed || inp.jumpPressed || inp.actPressed || inp.pausePressed || inp.meowPressed || (inp.mouse && inp.mouse.click))) { this.game.sound.menu(false); this.game.scr = this.back; } }
  draw(g) {
    dim(g, 0.35); panel(g, 22, 14, 276, 150); text(g, 'CONTROLS', VW / 2, 21, BASE.uiGold); text(g, 'KEYS', 176, 33, BASE.uiDim); text(g, 'GAMEPAD', 258, 33, BASE.uiDim);
    if (this.game.device === 'touch') { g.fillStyle = BASE.ink; g.fillRect(140, 32, 150, 9); [['RUN, CLIMB, LOW', '< > ^ _', 'LEFT THUMB'], ['JUMP', 'SPACE', 'HOLD IT: HIGHER'], ['PAW', 'X', 'IN THE AIR: DIVE'], ['MEOW', 'C', ''], ['PAUSE', 'ESC', '']].forEach(([a, k, w], i) => { const y = 44 + i * 22; text(g, a, 34, y, BASE.ui, 0); if (k.length > 5) text(g, k, 176, y, BASE.uiGold); else g.drawImage(cap(k, 'touch'), 150, y - 5); text(g, w, k.length > 5 ? 214 : 176, y, BASE.uiDim, 0); }); return; }
    const rows = [['RUN', '< >   A D', 'STICK'], ['JUMP', 'SPACE', 'A'], ['BIG JUMP', 'HOLD _ THEN SPACE', 'SAME'], ['CLIMB', '^', 'UP'], ['LOW, SQUEEZE', '_', 'DOWN'], ['PAW', 'X', 'X'], ['DIVE', 'X IN THE AIR', 'X'], ['MEOW', 'C', 'B'], ['PAUSE', 'ESC', 'START'], ['HIDE ALL TEXT', 'H', 'BACK']];
    rows.forEach(([a, b, c], i) => { const y = 44 + i * 11; text(g, a, 34, y, BASE.ui, 0); text(g, b, 176, y, BASE.uiGold); text(g, c, 258, y, BASE.uiGold); });
  }
}
export class Pause {
  constructor(game) {
    this.id = 'paused'; this.game = game; const on = () => game.unpause();
    this.menu = new Menu([{ label: 'GO ON', act: on }, { label: 'START THIS LEVEL AGAIN', act: () => game.wipe.go(() => { game.scr = null; game.restart(true); }) }, { label: 'THE WAY HOME', act: () => game.wipe.go(() => game.toMap()) }, { label: 'OPTIONS', act: () => (game.scr = new Options(game, this)) }], { y: 74, gap: game.device === 'touch' ? 18 : 15, back: on });
  }
  update(dt, inp) { this.menu.update(dt, inp, this.game); }
  draw(g) {
    const G = this.game, L = G.level; dim(g, 0.45); panel(g, 62, 34, 196, this.menu.gap > 15 ? 112 : 106); text(g, L.name, VW / 2, 43, BASE.uiGold); const y = 55; bell(g, 104, y); text(g, String(G.bells), 111, y, BASE.ui, 0);
    for (let i = 0; i < 3; i++) boxIcon(g, 136 + i * 18, y - 3, G.save.lv(L.id).boxes.includes(i), L.C); text(g, clock(G.time), 214, y); this.menu.draw(g);
  }
}

// ------------------------------------------------------------------ the way home: one drawn street with five stops
export const NAMES = ['', 'NOBODY HOME', 'WASHING DAY', 'FISH DAY', 'THE TEN TO SIX', 'LAMPLIGHT'];
const STOPS = [null, [38, 116], [102, 70], [152, 120], [212, 76], [276, 112]];
let paper = null;
function drawPaper() { // a map somebody drew on the back of a removal box
  const px = new Pix(VW, VH), r = rng(12), P = { a: '#f4e3b2', b: '#e6cf98', c: '#c9ab7a', d: '#8f7183', river: '#8fc9e6', riverD: '#63a5cf', green: '#a9d480', greenD: '#6fae6e', roof: '#e07a9b', roofD: '#a94a7c', wall: '#fff6e0', wallD: '#d8c0c9' };
  px.rect(0, 0, VW, VH, P.a); for (let x = 0; x < VW; x += 4) px.vline(x, 0, VH, P.b); for (let i = 0; i < 90; i++) px.rect(Math.floor(r() * VW), Math.floor(r() * VH), 3 + Math.floor(r() * 8), 1, P.b);
  px.rect(0, 0, VW, 2, P.c); px.rect(0, VH - 2, VW, 2, P.c); px.rect(0, 0, 2, VH, P.c); px.rect(VW - 2, 0, 2, VH, P.c); for (let x = 30; x < 290; x += 1) if (Math.sin(x * 0.4) > -0.2) px.set(x, 32, P.c);
  for (let x = 0; x < VW; x++) { const y = 148 + Math.sin(x / 26) * 5 + Math.sin(x / 9) * 1.5; px.rect(x, Math.round(y), 1, 15, P.river); px.set(x, Math.round(y), P.riverD); px.set(x, Math.round(y) + 14, P.riverD); if (x % 17 < 7) px.set(x, Math.round(y) + 5 + (x % 3), P.wall); }
  const I = '#6b4a78', house = (x, y, w, h, k = 0) => { px.rect(x - 1, y, w + 2, h + 1, I); px.rect(x, y, w, h, P.wall); px.rect(x + w - 3, y, 3, h, P.wallD); const n = Math.ceil(w / 4) + 2; for (let j = 0; j < n; j++) { px.rect(x - 3 + j, y - 1 - j, w + 6 - j * 2, 1, I); px.rect(x - 2 + j, y - 1 - j, w + 4 - j * 2, 1, j < 2 ? P.roofD : (k ? P.green : P.roof)); } for (let i = x + 3; i < x + w - 5; i += 7) { px.rect(i, y + 4, 4, 5, I); px.rect(i + 1, y + 5, 2, 3, P.river); if (h > 20) { px.rect(i, y + 13, 4, 5, I); px.rect(i + 1, y + 14, 2, 3, P.b); } } };
  const tree = (x, y, q = 5) => { px.rect(x - 1, y + q - 1, 2, 5, I); px.disc(x, y, q + 0.7, I); px.disc(x, y, q - 0.3, P.greenD); px.disc(x - 1, y - 1, q - 1.6, P.green); };
  for (const [x, y, q] of [[14, 96, 5], [70, 112, 5], [122, 74, 6], [130, 80, 4], [184, 112, 5], [246, 60, 6], [255, 64, 4], [306, 96, 5], [68, 46, 4], [178, 60, 4], [104, 134, 5], [232, 128, 5], [240, 133, 4]]) tree(x, y, q);
  house(24, 80, 28, 24); px.rect(35, 94, 7, 10, I); px.rect(36, 95, 5, 9, P.roofD); // the old house
  house(76, 38, 14, 22, 1); house(94, 30, 15, 30); px.hline(90, 44, 4, I); house(113, 40, 12, 20); for (let x = 89; x < 95; x += 1) px.set(x, 40, I);
  for (let i = 0; i < 3; i++) { const x = 126 + i * 17; px.rect(x + 1, 88, 1, 21, I); px.rect(x + 14, 88, 1, 21, I); px.rect(x, 100, 16, 8, I); px.rect(x + 1, 101, 14, 6, i % 2 ? P.river : P.green); for (let k = 0; k < 4; k++) px.rect(x + k * 4, 86, 4, 6 + (k % 2), k % 2 ? P.wall : [P.roof, P.greenD, P.riverD][i]); px.rect(x - 1, 85, 18, 1, I); px.rect(x + 3, 98, 4, 2, P.wall); px.rect(x + 9, 98, 4, 2, P.riverD); } // the market
  px.rect(172, 64, 76, 1, I); for (let x = 173; x < 248; x += 6) px.rect(x, 63, 3, 4, I); for (let i = 0; i < 3; i++) { const x = 182 + i * 20; px.rect(x, 48, 18, 13, I); px.rect(x + 1, 49, 16, 11, i === 2 ? P.greenD : P.roofD); px.rect(x + 1, 49, 16, 2, i === 2 ? P.green : P.roof); for (let k = 0; k < 2; k++) px.rect(x + 3 + k * 7, 52, 5, 4, P.wall); px.disc(x + 4, 61, 2, I); px.disc(x + 13, 61, 2, I); if (i < 2) px.rect(x + 18, 58, 2, 1, I); } px.rect(236, 42, 3, 6, I); px.disc(238, 38, 3, P.wallD); px.disc(244, 34, 4, P.wall);
  house(262, 76, 26, 24); px.rect(271, 88, 8, 12, I); px.rect(272, 89, 6, 11, P.riverD); px.rect(294, 78, 2, 24, I); px.rect(292, 72, 6, 7, I); px.rect(293, 73, 4, 5, '#ffe36b'); // the new house, and its lamp
  for (const w of [' ']) void w; return { c: px.toCanvas(), P };
}
export class MapScreen {
  constructor(game, at = 0) { this.id = 'map'; this.game = game; paper = paper || drawPaper(); this.t = 0; this.i = clamp(at || game.save.d.last || 1, 1, game.save.open); this.x = STOPS[this.i][0]; this.from = this.i; this.u = 1; this.runD = 0; }
  path(a, b, u) { const p = STOPS[a], q = STOPS[b], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + (a < b === a % 2 ? -14 : 14)]; const v = 1 - u; return [v * v * p[0] + 2 * v * u * m[0] + u * u * q[0], v * v * p[1] + 2 * v * u * m[1] + u * u * q[1]]; }
  curve(a, b, u) { return a <= b ? this.path(a, b, u) : this.path(b, a, 1 - u); }
  hop(n) { if (n === this.i || n < 1 || n > this.game.save.open || this.u < 1) return this.game.sound.nope(); this.from = this.i; this.i = n; this.u = 0; this.game.sound.hop(false); }
  update(dt, inp) {
    this.t += dt; const g = this.game; if (this.u < 1) { this.u = Math.min(1, this.u + dt * 2.2 / Math.max(1, Math.abs(this.i - this.from))); this.runD += dt * 70; if (this.u >= 1) g.sound.land(0.15); return; }
    if (inp.rightPressed) this.hop(this.i + 1); else if (inp.leftPressed) this.hop(this.i - 1);
    const m = inp.mouse; if (m && m.click) for (let n = 1; n <= 5; n++) if (Math.hypot(m.x - STOPS[n][0], m.y - STOPS[n][1] + 8) < 20) { if (n === this.i) this.enter(); else this.hop(n); return; }
    if (inp.startPressed || inp.jumpPressed || inp.actPressed) this.enter(); else if (inp.pausePressed || inp.meowPressed) { g.sound.menu(false); g.wipe.go(() => g.toTitle(true)); }
  }
  enter() { const g = this.game; g.sound.cat('mrrp', 0.8); g.wipe.go(() => g.play(this.i, true), { at: [STOPS[this.i][0], STOPS[this.i][1] - 8] }); }
  draw(g, ui = true) {
    const G = this.game, s = G.save, P = paper.P; g.drawImage(paper.c, 0, 0); if (ui) drawDisplay(g, big('THE WAY HOME', 1), VW / 2, 12);
    for (let n = 1; n < 5; n++) { const open = s.open > n; for (let k = 1; k < 13; k++) { if (k % 2) continue; const [x, y] = this.path(n, n + 1, k / 13); g.fillStyle = open ? BASE.ink : P.d; g.fillRect(Math.round(x) - 2, Math.round(y) - 1, 5, 4); g.fillStyle = open ? P.roof : P.b; g.fillRect(Math.round(x) - 1, Math.round(y), 3, 2); } }
    for (let n = 1; n <= 5; n++) { const [x, y] = STOPS[n], open = n <= s.open; g.fillStyle = BASE.ink; g.fillRect(x - 6, y - 1, 13, 5); g.fillRect(x - 5, y - 2, 11, 7); g.fillStyle = s.has(n) ? K.bell : open ? BASE.ui : P.c; g.fillRect(x - 5, y - 1, 11, 5); g.fillStyle = BASE.ink; if (open) text(g, String(n), x + 0.5, y - 2, s.has(n) ? BASE.ui : BASE.uiGold); }
    const [cx, cy] = this.u < 1 ? this.curve(this.from, this.i, this.u) : STOPS[this.i]; G.drawCatAt(g, cx, cy - 1 - (this.u < 1 ? Math.abs(Math.sin(this.u * 9)) * 5 : 0), this.i >= this.from ? 1 : -1, this.u < 1 ? 'run' : 'sit', this.u < 1 ? this.runD / 44 * 0.4 : this.t);
    if (!ui) return;
    // the label: what you know about this stop
    const q = s.lv(this.i), w = 178, x = VW / 2 - w / 2, y = 134; panel(g, x, y, w, 40); text(g, NAMES[this.i], VW / 2, y + 7, BASE.uiGold); for (let i = 0; i < 3; i++) boxIcon(g, x + 12 + i * 17, y + 22, q.boxes.includes(i), G.level.C); bell(g, x + 82, y + 22); text(g, q.done ? String(q.bells) : '-', x + 90, y + 22, BASE.ui, 0); text(g, q.best ? clock(q.best) : '-:--', x + w - 14, y + 22, BASE.ui, 1); text(g, 'BEST', x + w - 42, y + 22, BASE.uiDim, 1);
    text(g, 'BOXES ' + s.boxes + '/15', VW - 8, 8, BASE.ui, 1); void textWidth; void easeInOut; void paw;
  }
}
/** The end of a level: what you kept, what you found, how long it took. Then on. */
export class Clear {
  constructor(game, news) { this.id = 'clear'; this.runs = true; this.game = game; this.news = news; this.t = 0; this.n = 0; }
  update(dt, inp) {
    this.t += dt; const g = this.game, k = Math.floor((this.t - 0.6) / 0.09); if (k > this.n && this.n < g.kept) { this.n++; g.sound.ding(['D6', 'E6', 'F#6', 'A6'][this.n % 4], 0.06); }
    if (this.t > 0.7 && (inp.startPressed || inp.jumpPressed || inp.actPressed || (inp.mouse && inp.mouse.click))) { g.sound.menu(true); g.next(); }
  }
  draw(g) {
    const G = this.game, L = G.level, u = easeOut(clamp(this.t * 2.4, 0, 1)), y = Math.round(18 - (1 - u) * 120); panel(g, 74, y, 172, 84); drawDisplay(g, big(L.name, 1), VW / 2, y + 9);
    for (let i = 0; i < 9; i++) { if (i < this.n) bell(g, 112 + i * 12, y + 28); else { g.fillStyle = BASE.ink2; g.fillRect(110 + i * 12, y + 29, 5, 4); } }
    for (let i = 0; i < 3; i++) boxIcon(g, 92 + i * 19, y + 46, this.t > 0.9 + i * 0.12 && G.save.lv(L.id).boxes.includes(i), L.C); text(g, clock(G.time), 226, y + 47, BASE.ui, 1); if (this.news.time && this.t > 1.2 && Math.floor(this.t * 4) % 4) text(g, 'BEST', 188, y + 47, BASE.uiGold, 1);
    if (this.t > 1.2) { g.globalAlpha = 0.85 + 0.15 * Math.sin(this.t * 5); strip(g, [[['SPACE'], 'ON WE GO']], VW / 2, y + 66, G.device); g.globalAlpha = 1; }
  }
}
