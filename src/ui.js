// Everything that is not the world: the collar line, key pictures, menus, cards, and the cat-shaped wipe.
import { clamp, easeOut, easeInOut, mk } from 'kit/pix.js';
import { displayText, drawDisplay, drawTextO, keycap, textWidth } from 'kit/font.js';
import { CAT as K, BASE } from './pal/common.js';
import { touchCap, KEYOF } from './touch.js';
export { KEYOF };
export const VW = 320, VH = 180, GOLD = [K.cream, K.cream, '#ffe36b', '#ffe36b', '#e0a52e'];
export const CAPS = { face: BASE.ui, side: BASE.uiDim, ink: BASE.ink, shine: BASE.ui, edge: BASE.ink };
export const text = (g, s, x, y, c = BASE.ui, a = 0.5) => drawTextO(g, s, x, y, c, a, BASE.ink);
const disp = new Map();
/** Display lettering, kept. */
export const big = (s, scale = 2, ramp = GOLD) => { const k = s + scale + ramp[0]; if (!disp.has(k)) disp.set(k, displayText(s, { scale, ramp, ink: BASE.ink, shadow: BASE.ink2 })); return disp.get(k); };
export { drawDisplay };
const PADKEY = { SPACE: 'A', X: 'X', C: 'B', ENTER: 'START', ESC: 'START', '^': '^', _: '_', '<': '<', '>': '>', H: 'BACK' };
export const legend = (k, device) => (device === 'pad' ? PADKEY[k] || k : k);
/** The picture of a key: a key cap, or on a phone the button itself. */
export const cap = (k, device) => (device === 'touch' && touchCap(k)) || keycap(legend(k, device), CAPS);
/** A row of [keys, word] pairs, centred. */
export function strip(g, list, cx, y, device) {
  const caps = list.map(([q, w]) => [q.map((z) => cap(z, device)), w]), W = caps.reduce((a, [q, w]) => a + q.reduce((s, c) => s + c.width + 1, 0) + textWidth(w) + 9, -7); let x = Math.round(cx - W / 2);
  for (const [q, w] of caps) { for (const c of q) { g.drawImage(c, x, y - (c.height > 13 ? 3 : 0)); x += c.width + 1; } text(g, w, x + 2, y + 2, BASE.ui, 0); x += textWidth(w) + 9; }
}
export function bell(g, x, y) { g.fillStyle = BASE.ink; g.fillRect(x - 3, y, 7, 6); g.fillRect(x - 2, y - 1, 5, 8); g.fillStyle = K.bell; g.fillRect(x - 2, y + 1, 5, 4); g.fillRect(x - 1, y, 3, 1); g.fillStyle = K.bellDk; g.fillRect(x + 1, y + 1, 2, 3); g.fillRect(x - 2, y + 4, 5, 1); g.fillStyle = K.cream; g.fillRect(x - 1, y + 1, 1, 1); g.fillStyle = BASE.ink; g.fillRect(x, y + 3, 1, 2); }
/** Nine lives: nine small bells on a blue collar line. It comes when it matters, then slips away. */
export function collar(g, a, game) {
  const y0 = Math.round(6 - (1 - easeOut(a)) * 30 + (game.state === 'out' ? Math.max(0, game.st - 0.35) ** 2 * 420 : 0)), n = 9, sp = 10, y = (i) => y0 + Math.round(Math.sin(((i + 0.5) / n) * Math.PI) * 5);
  g.fillStyle = BASE.ink; for (let x = 0; x < n * sp + 2; x++) g.fillRect(6 + x, y(x / sp - 0.5) - 1, 1, 4);
  for (let x = 1; x < n * sp + 1; x++) { const q = y(x / sp - 0.5); g.fillStyle = K.collar; g.fillRect(6 + x, q, 1, 1); g.fillStyle = K.collarDk; g.fillRect(6 + x, q + 1, 1, 1); }
  for (let i = 0; i < n; i++) { const x = 6 + i * sp + 5, q = y(i) + 3; if (i < game.bells) bell(g, x + (game.hud > 2.9 && i === game.bells - 1 ? Math.round(Math.sin(game.t * 40)) : 0), q); else { g.fillStyle = BASE.ink; g.fillRect(x - 1, q - 1, 3, 2); g.fillStyle = K.collar; g.fillRect(x, q - 1, 1, 1); } }
  for (const d of game.dropped) bell(g, Math.round(6 + d.i * sp + 5 + d.x), Math.round(y(d.i) + 3 + d.y));
}
export function boxIcon(g, x, y, on, C) { g.fillStyle = BASE.ink; g.fillRect(x - 1, y - 1, 16, 13); g.fillStyle = on ? C.card1 : BASE.ink2; g.fillRect(x, y + 3, 14, 8); g.fillStyle = on ? C.card0 : BASE.ink2; g.fillRect(x, y, 6, 2); g.fillRect(x + 8, y, 6, 2); g.fillStyle = on ? C.tape : BASE.ink; g.fillRect(x + 6, y + 3, 3, 3); if (on) { g.fillStyle = K.cat; g.fillRect(x + 5, y - 1, 5, 4); g.fillRect(x + 4, y - 3, 2, 2); g.fillRect(x + 9, y - 3, 2, 2); } }
/** What is left of a boss: a short row of its own hearts, top middle. */
export function bossBar(g, b, t) { const n = b.max, w = n * 11 + 5, x = Math.round(VW / 2 - w / 2), y = Math.round(VH - 17 + (1 - easeOut(clamp(b.barT * 2, 0, 1))) * 24); g.fillStyle = BASE.ink; g.fillRect(x, y, w, 11); g.fillRect(x + 1, y - 1, w - 2, 13); for (let i = 0; i < n; i++) { const on = i < b.hp, q = x + 4 + i * 11 + (b.hurtT > 0 && i === b.hp ? Math.round(Math.sin(t * 60)) : 0); g.fillStyle = on || (b.hurtT > 0 && i === b.hp && Math.floor(t * 14) % 2) ? b.pip : BASE.ink2; g.fillRect(q, y + 2, 8, 5); g.fillRect(q + 1, y + 1, 6, 7); g.fillRect(q + 2, y + 1, 4, 8); if (on) { g.fillStyle = BASE.ui; g.fillRect(q + 2, y + 3, 2, 1); } } }

/** The head of the cat, as a hole in the dark. s: half its width. */
let mask = null;
export function catWipe(g, cx, cy, s) {
  if (!mask) mask = mk(VW, VH); const m = mask[1]; m.globalCompositeOperation = 'source-over'; m.fillStyle = BASE.ink; m.fillRect(0, 0, VW, VH);
  if (s > 0.5) { cx = Math.round(cx); cy = Math.round(cy); const ry = s * 0.8; for (let j = Math.max(0, Math.floor(cy - s * 1.7)); j < Math.min(VH, cy + ry + 1); j++) { const d = j - cy, w = 1 - (d / ry) ** 2; if (w > 0) { const h = Math.round(s * Math.sqrt(w)); m.clearRect(cx - h, j, h * 2, 1); }
    for (const e of [-1, 1]) { const u = (d + s * 1.32) / (s * 1.05); if (u >= 0 && u <= 1) { const a = s * 0.72, l = a - u * s * 0.62, r = a + u * s * 0.24; m.clearRect(Math.round(cx + (e > 0 ? l : -r)), j, Math.max(1, Math.round(r - l)), 1); } } } }
  g.drawImage(mask[0], 0, 0);
}
/** Two halves of one movement: close on the cat, do something in the dark, open on the cat. */
export class Wipe {
  constructor() { this.st = null; this.t = 0; }
  go(fn, { at = null, close = 0.42 } = {}) { if (this.st === 'shut') return false; this.st = 'shut'; this.t = 0; this.fn = fn; this.at = at; this.D = close; this.dark = 0; return true; }
  open() { this.st = 'open'; this.t = 0; this.D = 0.5; }
  get busy() { return this.st === 'shut'; }
  update(dt) { if (!this.st) return; this.t += dt; if (this.st === 'shut' && this.t >= this.D + 0.06) { const f = this.fn; this.fn = null; this.at = null; if (f) f(); this.open(); } else if (this.st === 'open' && this.t >= this.D) this.st = null; }
  draw(g, x, y) { if (!this.st) return; const u = clamp(this.t / this.D, 0, 1), k = this.st === 'shut' ? 1 - u : u, at = this.at || [x, y]; catWipe(g, clamp(at[0], 20, VW - 20), clamp(at[1], 20, VH - 20), k * k * 420); }
}

/** A list of things to choose from. Keys, pad and mouse all drive the same cursor. */
export class Menu {
  constructor(items, { x = VW / 2, y = 90, gap = 13, align = 0.5, back = null } = {}) { Object.assign(this, { items, x, y, gap, align, back, i: 0, t: 0, nudge: 0 }); while (items[this.i] && items[this.i].off) this.i++; }
  row(k) { const it = this.items[k], w = Math.max(60, textWidth(this.label(it)) + 26); return { x: this.x - w * this.align - (this.align ? 0 : 6), y: this.y + k * this.gap - 3, w, h: this.gap }; }
  label(it) { return typeof it.label === 'function' ? it.label() : it.label; }
  move(d, snd) { let n = 0; do { this.i = (this.i + d + this.items.length) % this.items.length; } while (this.items[this.i].off && n++ < 20); this.nudge = 1; snd.menu(false); }
  update(dt, inp, game) {
    this.t += dt; this.nudge = Math.max(0, this.nudge - dt * 7); const S = game.sound; let pick = false;
    if (inp.mouse && (inp.mouse.moved || inp.mouse.click)) for (let k = 0; k < this.items.length; k++) { const r = this.row(k); if (!this.items[k].off && inp.mouse.x >= r.x && inp.mouse.x < r.x + r.w && inp.mouse.y >= r.y && inp.mouse.y < r.y + r.h) { if (this.i !== k) { this.i = k; this.nudge = 1; S.menu(false); } if (inp.mouse.click) { const it = this.items[k]; if (it.turn) it.turn(inp.mouse.x > r.x + r.w / 2 ? 1 : -1); else pick = true; S.menu(true); } } }
    if (inp.upPressed) this.move(-1, S); if (inp.downPressed) this.move(1, S);
    const it = this.items[this.i]; if (it.turn && (inp.leftPressed || inp.rightPressed)) { it.turn(inp.rightPressed ? 1 : -1); this.nudge = 1; S.menu(true); }
    if (inp.startPressed || inp.jumpPressed || inp.actPressed) pick = true;
    if (pick) { this.nudge = 1; if (it.act) { S.menu(true); it.act(); } else if (it.turn && !(inp.mouse && inp.mouse.click)) { it.turn(1, true); S.menu(true); } }
    else if ((inp.pausePressed || inp.meowPressed) && this.back) { S.menu(false); this.back(); }
  }
  draw(g) {
    this.items.forEach((it, k) => { const on = k === this.i, s = this.label(it), y = this.y + k * this.gap, w = textWidth(s), x = Math.round(this.x - w * this.align); text(g, s, x, y, it.off ? BASE.uiDim : on ? BASE.uiGold : BASE.ui, 0); if (on) paw(g, x - 13 - Math.round(Math.abs(Math.sin(this.t * 4)) * 2 - this.nudge * 3), y - 1); });
  }
}
/** The cursor: a small cream paw with orange above it. */
export function paw(g, x, y) { g.fillStyle = BASE.ink; g.fillRect(x - 1, y, 11, 9); g.fillRect(x, y - 1, 9, 11); g.fillStyle = K.cat; g.fillRect(x, y + 1, 4, 7); g.fillStyle = K.catDk; g.fillRect(x, y + 6, 4, 2); g.fillStyle = K.cream; g.fillRect(x + 3, y, 5, 9); g.fillRect(x + 8, y + 1, 1, 7); g.fillStyle = K.creamSh; g.fillRect(x + 6, y + 3, 3, 1); g.fillRect(x + 6, y + 6, 3, 1); g.fillRect(x + 3, y + 8, 5, 1); }
/** A quiet panel of ink with a collar-blue edge. */
export function panel(g, x, y, w, h, a = 0.9) { g.globalAlpha = a; g.fillStyle = BASE.ink; g.fillRect(x + 1, y, w - 2, h); g.fillRect(x, y + 1, w, h - 2); g.globalAlpha = 1; g.fillStyle = K.collar; g.fillRect(x + 1, y, w - 2, 1); g.fillRect(x + 1, y + h - 1, w - 2, 1); g.fillRect(x, y + 1, 1, h - 2); g.fillRect(x + w - 1, y + 1, 1, h - 2); bell(g, x + (w >> 1), y - 1); }
export function dim(g, a = 0.5) { g.globalAlpha = a; g.fillStyle = BASE.ink; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
void easeInOut;
