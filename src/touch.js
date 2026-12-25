// Two thumbs, lying sideways. The left one is a stick with four arrows, the right one has a big arrow up (jump), a paw (paw) and
// a small talking cat (meow). Drawn in the game's own pixels on a second canvas that fills the glass, so they sit under the thumbs
// and not in the picture. When a hint wants something, its button glows: nobody has to read.
import { drawTextO, textWidth } from 'kit/font.js';
import { CAT as K, BASE } from './pal/common.js';
const ICON = {
  jump: ['......#......', '.....###.....', '....#####....', '...#######...', '..#########..', '.....###.....', '.....###.....', '.....###.....', '.....###.....', '.............', '.###########.'],
  act: ['...##...##...', '..####.####..', '..####.####..', '...##...##...', '##..#####..##', '##.#######.##', '##.#######.##', '..#########..', '..#########..', '...###.###...'],
  meow: ['#...#.....#..', '##.##..#...#.', '#####...#..#.', '#.#.#...#..#.', '#####...#..#.', '.###...#...#.', '..........#..'],
  pause: ['###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###'],
};
export const KEYOF = { SPACE: 'jump', X: 'act', C: 'meow', ESC: 'pause', ENTER: 'jump', '^': 'up', _: 'down', '<': 'left', '>': 'right' };
const glyph = (g, rows, cx, cy, c) => { g.fillStyle = c; const x = Math.round(cx - rows[0].length / 2), y = Math.round(cy - rows.length / 2); rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') g.fillRect(x + i, y + j, 1, 1); }); };
const disc = (g, cx, cy, r, c) => { g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r + r * 0.8 - y * y)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } };
const caps = {};
/** The same button, small, for a hint or a line of text. */
export function touchCap(key) { const k = KEYOF[key]; if (!ICON[k]) return null; if (caps[k]) return caps[k]; const c = caps[k] = document.createElement('canvas'); c.width = 17; c.height = 17; const g = c.getContext('2d'); disc(g, 8, 8, 8, BASE.ink); disc(g, 8, 8, 7, BASE.ui); glyph(g, ICON[k], 8.5, 8.5, BASE.ink); return c; }

const R = 25;
export class Pads {
  constructor(shell) {
    this.shell = shell; this.on = false; this.fingers = new Map(); this.keys = new Set(); this.edges = new Set(); this.ax = 1; this.stick = null; this.t = 0; this.anyway = false; this.glow = [];
    this.cv = document.createElement('canvas'); this.cv.id = 'pads'; this.cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(this.cv); this.g = this.cv.getContext('2d');
    try { this.on = matchMedia('(hover: none) and (pointer: coarse)').matches; } catch { /* an old browser */ }
    const opt = { passive: false }; addEventListener('pointermove', (e) => this.move(e), opt); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => this.up(e), opt);
    for (const k of ['contextmenu', 'gesturestart', 'touchmove', 'dblclick']) addEventListener(k, (e) => { if (this.on) e.preventDefault(); }, opt);
    this.size(); addEventListener('resize', () => this.size()); addEventListener('orientationchange', () => setTimeout(() => { this.size(); shell._resize(); }, 260));
  }
  size() {
    const w = innerWidth, h = innerHeight, s = getComputedStyle(document.documentElement), safe = (k) => parseFloat(s.getPropertyValue('--safe-' + k)) || 0; const u = this.u = Math.max(1, Math.round(Math.min(w, h) / 185 * 2) / 2); this.W = Math.ceil(w / u); this.H = Math.ceil(h / u); this.cv.width = this.W; this.cv.height = this.H; this.cv.style.width = this.W * u + 'px'; this.cv.style.height = this.H * u + 'px';
    const L = safe('left') / u, T = safe('top') / u, B = this.H - Math.max(6, safe('bottom') / u), X = this.W - safe('right') / u; this.home = { x: Math.round(L + R + 9), y: Math.round(B - R - 7) };
    this.btn = { jump: { x: Math.round(X - 25), y: Math.round(B - 27), r: 18 }, act: { x: Math.round(X - 62), y: Math.round(B - 19), r: 15 }, meow: { x: Math.round(X - 53), y: Math.round(B - 53), r: 11 }, pause: { x: Math.round(X - 15), y: Math.round(T + 15), r: 10 } };
    this.upright = h > w * 1.05; if (!this.upright) this.anyway = false; if (this.fingers) { this.fingers.clear(); this.feel(); }
  }
  /** Held upright: the game waits, and says so kindly. */
  get asks() { return this.on && this.upright && !this.anyway; }
  get playing() { const s = this.shell.scene; return !s.scr && s.state !== 'title'; }
  at(e) { return { x: e.clientX / this.u, y: e.clientY / this.u }; }
  button(p, slack = 1.45) { let best = null, bd = 1e9; for (const [k, b] of Object.entries(this.btn)) { const d = Math.hypot(p.x - b.x, p.y - b.y) / b.r; if (d < slack && d < bd) { bd = d; best = k; } } return best; }
  /** A finger comes down. True: it was for the buttons, not for the picture. */
  down(e) {
    this.on = true; const p = this.at(e); if (this.asks) { this.anyway = this.t > 0.6; return true; }
    const k = this.button(p); if (k === 'pause' && this.shell.scene.state !== 'title' && (this.playing || this.shell.scene.scr.id === 'map')) { this.edges.add('pause'); return true; } if (!this.playing) return false;
    if (k) { this.fingers.set(e.pointerId, { k }); this.edges.add(k); } else if (p.x < this.W * 0.46) { for (const [id, f] of this.fingers) if (f.o) this.fingers.delete(id); const h = this.home, near = Math.hypot(p.x - h.x, p.y - h.y) < R * 1.5; this.fingers.set(e.pointerId, { o: near ? { ...h } : { ...p }, p }); }
    else { const j = p.y < this.H * 0.3 ? null : 'jump'; if (j) { this.fingers.set(e.pointerId, { k: j }); this.edges.add(j); } } // anywhere else on the right half: the most likely wish
    this.feel(); return true;
  }
  move(e) { const f = this.fingers.get(e.pointerId); if (!f) return; const p = this.at(e); if (f.o) { f.p = p; const dx = p.x - f.o.x, dy = p.y - f.o.y, d = Math.hypot(dx, dy), m = R * 1.15; if (d > m) { f.o.x += dx * (1 - m / d); f.o.y += dy * (1 - m / d); } } else { const k = this.button(p, 1.15); if (k && k !== f.k && k !== 'pause') { f.k = k; this.edges.add(k); } } this.feel(); }
  up(e) { if (this.fingers.delete(e.pointerId)) this.feel(); }
  feel() {
    const was = new Set(this.keys); this.keys.clear(); this.ax = 1; this.stick = null;
    for (const f of this.fingers.values()) { if (f.k) { this.keys.add(f.k); continue; } const dx = (f.p.x - f.o.x) / R, dy = (f.p.y - f.o.y) / R; this.stick = { ...f.o, dx, dy }; if (Math.abs(dx) > 0.24) { this.keys.add(dx < 0 ? 'left' : 'right'); if (Math.abs(dx) < 0.44) this.ax = 0.45; } if (dy > 0.56) this.keys.add('down'); if (dy < -0.5) this.keys.add('up'); }
    for (const k of this.keys) if (!was.has(k)) this.edges.add(k);
  }
  clear() { this.fingers.clear(); this.keys.clear(); this.edges.clear(); this.stick = null; }
  draw(dt = 1 / 60) {
    const g = this.g; g.imageSmoothingEnabled = false; g.clearRect(0, 0, this.W, this.H); this.t += dt; if (!this.on) return; if (this.asks) return this.turn(g); this.t = Math.max(this.t, 1);
    const S = this.shell.scene, pulse = Math.sin(this.t * 7) > 0, lit = (k) => this.keys.has(k), want = (k) => pulse && this.glow.includes(k); if (S.wipe && S.wipe.busy) return;
    const round = (k, b) => { g.globalAlpha = lit(k) ? 0.95 : want(k) ? 0.95 : 0.62; const y = b.y + (lit(k) ? 1 : 0); disc(g, b.x, y, b.r, BASE.ink); disc(g, b.x, y, b.r - 1, want(k) || lit(k) ? BASE.uiGold : BASE.ui); disc(g, b.x, y - 1, b.r - 3, want(k) ? K.bell : lit(k) ? K.cream : BASE.ui); const ic = ICON[k], big = b.r > 13; if (big) { g.save(); g.translate(b.x + 0.5, y + 0.5); g.scale(b.r > 16 ? 2 : 1.5, b.r > 16 ? 2 : 1.5); glyph(g, ic, 0, 0, BASE.ink); g.restore(); } else glyph(g, ic, b.x + 0.5, y + 0.5, BASE.ink); g.globalAlpha = 1; };
    if (S.scr) { if (S.scr.id === 'map') round('pause', this.btn.pause); return; } if (S.state === 'title') return;
    const o = this.stick || this.home, x = Math.round(o.x), y = Math.round(o.y); g.globalAlpha = this.stick ? 0.7 : 0.5; disc(g, x, y, R + 2, BASE.ink); g.globalAlpha = 0.62; disc(g, x, y, R, BASE.ink2); g.globalAlpha = 0.95;
    for (const [k, ax, ay] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) { g.fillStyle = lit(k) || want(k) ? BASE.uiGold : BASE.ui; for (let i = 0; i < 6; i++) { const q = R - 4 - i, w = i; if (ax) g.fillRect(x + ax * q, y - w, 1, w * 2 + 1); else g.fillRect(x - w, y + ay * q, w * 2 + 1, 1); } }
    const m = this.stick ? Math.min(1, R * 0.62 / (R * Math.hypot(this.stick.dx, this.stick.dy) || 1)) : 0, nx = Math.round(x + (this.stick ? this.stick.dx * R * m : 0)), ny = Math.round(y + (this.stick ? this.stick.dy * R * m : 0)); disc(g, nx, ny, 9, BASE.ink); disc(g, nx, ny, 8, K.cat); disc(g, nx, ny - 1, 6, K.cream); g.globalAlpha = 1;
    for (const k of ['jump', 'act', 'meow', 'pause']) round(k, this.btn[k]);
  }
  /** Upright: a phone lies down, and the cat in it has room. */
  turn(g) {
    const W = this.W, H = this.H, cx = W >> 1, cy = (H >> 1) - 26, u = Math.min(1, Math.max(0, (this.t % 3.2 - 0.7) / 0.7)), a = -(1 - u * u * (3 - 2 * u)) * Math.PI / 2; g.fillStyle = BASE.ink; g.fillRect(0, 0, W, H);
    g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = K.collar; g.fillRect(-43, -25, 86, 50); g.fillStyle = BASE.ui; g.fillRect(-41, -23, 82, 46); g.fillStyle = K.sky || '#8fd0f0'; g.fillRect(-35, -20, 70, 40); g.fillStyle = K.collar; g.fillRect(-39, -4, 2, 8); g.restore();
    this.shell.scene.drawCatAt(g, cx, cy + 18, 1, u > 0.98 ? 'sit' : 'loaf', this.t); const line = (s, y, c) => { const w = textWidth(s), k = W > w * 2 + 12 ? 2 : 1; g.save(); g.translate(cx, y); g.scale(k, k); drawTextO(g, s, 0, 0, c, 0.5, BASE.ink); g.restore(); };
    line('PLEASE TURN ME', cy + 60, BASE.uiGold); line('THE CAT NEEDS MORE ROOM', cy + 82, BASE.ui); if (Math.floor(this.t * 1.5) % 4) line('OR TAP TO PLAY LIKE THIS', H - 34, BASE.uiDim);
  }
}
