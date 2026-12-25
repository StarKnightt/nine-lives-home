// The credits: the cat walks home once more, and everybody it met has come out to be looked at.
import { clamp } from 'kit/pix.js';
import { textWidth } from 'kit/font.js';
import { VW, VH, text, big, drawDisplay, strip, panel } from './ui.js';
import { CAT as K, BASE } from './pal/common.js';
import { NAMES } from './screens.js';
import { Ending } from './ending.js';
const GY = 146, URL = 'https://github.com/StarKnightt/nine-lives-home', PW = 128, PH = 76;
/** For every level: where to hold the camera for the postcard, where the cat sits in it, and who comes out. */
const CAST = [null,
  { at: 1060, y: 484, crop: [96, 78], cat: [56, 484], who: [['mouse', 'CLOCKWORK MOUSE', (L) => L.all.find((o) => o.kind === 'mouse'), 34], ['frog', 'TIN FROGS', (L) => L.all.find((o) => o.all && o.art && o.a !== undefined), 60], ['jack', 'JACK', (L) => { const o = L.all.find((q) => q.kind === 'jack'); if (o) { o.st = 'out'; o.t = 1; } return o; }, 40], ['mice', 'THE FAMILY DOWNSTAIRS', (L) => L.all.find((o) => o.stare !== undefined && o.was === undefined), 100], ['boss1', 'THE TIN MARCHER', (L) => L.boss, 90]] },
  { at: 1590, y: 84, crop: [96, 34], cat: [60, 84, 1, 'loaf'], who: [['pigeon', 'PIGEON', (L) => L.pigs[0], 34], ['flock', 'MORE PIGEONS', (L) => { const f = L.flocks[0]; f.birds.forEach((b, i) => { b.x = b.hx = i * 15; b.y = b.hy = 0; }); f.birds = f.birds.slice(0, 4); f.mx = 22; f.x = 22; f.y = 0; return f; }, 76], ['boss2', 'THE KING OF THE ROOF', (L) => L.boss, 100]] },
  { at: 1120, y: 206, crop: [40, 70], cat: [70, 206, -1, 'crouch'], who: [['crab', 'CRAB', (L) => L.all.find((o) => o.kind === 'crab'), 34], ['octopus', 'OCTOPUS', (L) => L.all.find((o) => o.kind === 'octo'), 64], ['seller', 'FISH SELLER', (L) => { const o = L.sellers[0]; o.y = 170; o.gx = o.x; return o; }, 78], ['boss3', 'THE CRAB UNDER THE CLOTH', (L) => { const b = L.boss; b.crate = null; b.lift = 0; b.cloth = false; b.on = true; return b; }, 130]] },
  { at: 560, y: 118, crop: [96, 60], cat: [40, 118, -1, 'stalk'], who: [['duck', 'DUCK', (L) => L.all.find((o) => o.kind === 'duck'), 34], ['trolley', 'TEA TROLLEY', (L) => { const o = L.all.find((q) => q.kind === 'trolley'); if (o) o.y = 190; return o; }, 56], ['wool', 'WOOL', (L) => L.all.find((o) => o.kind === 'wool'), 30], ['boss4', 'THE TICKET MACHINE', (L) => L.boss, 110]] },
  { at: 508, y: 196, crop: [80, 74], cat: [70, 196, 1, 'meow'], who: [['dog', 'THE DOG', (L) => L.dogs[0], 60], ['blower', 'THE MAN WITH THE LEAVES', (L) => L.blowers[0], 80], ['boss5', 'THE VACUUM CLEANER', (L) => L.boss, 300]] },
];
export class Credits {
  constructor(game, after) { this.id = 'credits'; this.game = game; this.after = after; this.t = 0; this.x = 0; this.v = 0; this.n = 0; this.ch = []; this.ends = 0; this.w = 330; this.stars = 0; }
  /** One level at a time, while the first card stands still: nothing is seen to load. */
  prepare() {
    const n = ++this.n, G = this.game, L = G.get(n), D = CAST[n]; L.populate(); const card = document.createElement('canvas'); card.width = PW; card.height = PH; { const s = document.createElement('canvas'); s.width = VW; s.height = VH; const g = s.getContext('2d'); g.imageSmoothingEnabled = false; const cx = clamp(D.at - 160, 0, L.W - VW), cy = clamp(Math.round(D.y - VH * (L.anchorY ?? 0.62)), 0, L.H - VH); try { L.drawFar(g, cx, cy, G); L.drawBack(g, cx, cy, G); for (const b of L.boxes) b.drawBack(g, cx, cy); for (const o of L.all) if (o.draw && !o.late && !o.drawFront && o.kind !== 'boss') o.draw(g, cx, cy, G); G.drawCatAt(g, D.crop[0] + D.cat[0], D.cat[1] - cy, D.cat[2] || 1, D.cat[3] || 'sit', 1); for (const b of L.boxes) b.drawFront(g, cx, cy); L.drawFront(g, cx, cy, G); } catch (e) { console.error('postcard ' + n + ' ' + e.message); } card.getContext('2d').drawImage(s, D.crop ? D.crop[0] : 0, D.crop ? D.crop[1] : 0, PW, PH, 0, 0, PW, PH); }
    const x0 = this.w; let x = x0 + 190; const who = []; for (const [k, name, pick, w] of D.who) { const o = pick(L); if (!o) { console.error('nobody called ' + name); continue; } const nm = o.kind === 'boss' ? o.name : name, W = Math.max(w, textWidth(nm)) + 26; who.push({ k, name: nm, o, x: x + W / 2, w, L, met: !!G.used['m_' + k] || !!this.everyone }); x += W; } this.w = x + 60; this.ch.push({ n, L, card, x0, x1: this.w, who, C: L.C });
  }
  update(dt, inp) {
    this.t += dt; const G = this.game; if (this.n < 5 && this.t > 0.7 + this.n * 0.3 && !G.wipe.st) this.prepare(); const go = this.n >= 5 && this.t > 2.8, end = this.w - 40; if (inp.pausePressed) return this.leave();
    this.v += ((go && !this.ends ? (inp.right || inp.jump ? 190 : 54) : 0) - this.v) * Math.min(1, 5 * dt); this.x += this.v * dt; if (go && this.x > end) { this.x = end; if (!this.ends) { G.sound.cat('mrrp', 0.7); } this.ends += dt; }
    this.d = (this.d || 0) + this.v * dt; if (this.d > 15) { this.d = 0; if (Math.floor(this.t) % 2) G.sound.paw('stone'); } for (const c of this.ch) for (const w of c.who) if (w.o.t !== undefined && w.k !== 'jack') w.o.t += dt;
    if (this.ends > 0.8) { if (inp.actPressed && this.after) { G.sound.chime(['A5', 'D6', 'F#6'], 0.1); this.stars = 1; try { window.open(URL, '_blank', 'noopener'); } catch { /* not allowed here: the address is on the screen */ } } else if (inp.startPressed || inp.jumpPressed || (inp.mouse && inp.mouse.click)) this.leave(); }
  }
  leave() { const G = this.game; if (this.left) return; this.left = true; G.sound.menu(false); G.wipe.go(() => G.toTitle(true)); }
  draw(g) {
    const G = this.game, X = Math.round(this.x), CX = 74; g.fillStyle = BASE.ink; g.fillRect(0, 0, VW, VH);
    const zone = (L, a, b) => { a = Math.max(0, a); b = Math.min(VW, b); if (b <= a) return; g.save(); g.beginPath(); g.rect(a, 0, b - a, GY); g.clip(); L.drawFar(g, X * 0.5 + 200, clamp(L.H - 180, 0, 56), G); g.restore(); const C = L.C, id = L.id, S = { 1: ['wall0', 'wall1', 'wall3'], 2: ['wall0', 'wall2', 'wall3'], 3: ['cv0', 'cv1', 'cv2'], 4: ['zinc0', 'zinc2', 'zinc3'], 5: ['str0', 'str2', 'str4'] }[id]; g.fillStyle = C[S[1]]; g.fillRect(a, GY, b - a, VH - GY); g.fillStyle = C[S[0]]; g.fillRect(a, GY, b - a, 3); g.fillStyle = C[S[2]]; g.fillRect(a, GY + 3, b - a, 1); for (let q = Math.floor((a + X) / 24); q * 24 - X < b; q++) { const m = q * 24 - X; if (m >= a) g.fillRect(m, GY + 4, 1, 6); } };
    const z = this.ch; if (!z.length) { G.level.drawFar(g, 200, clamp(G.level.H - 180, 0, 56), G); g.fillStyle = BASE.ink2; g.fillRect(0, GY, VW, VH - GY); } else z.forEach((c, i) => zone(c.L, (i ? c.x0 : -999) - X, (i === z.length - 1 ? 1e6 : c.x1) - X));
    for (const c of z) if (c.x0 - X > -10 && c.x0 - X < VW) { g.fillStyle = K.cream; g.fillRect(c.x0 - X - 2, 0, 3, GY); g.fillStyle = BASE.ink; g.fillRect(c.x0 - X + 1, 0, 1, GY); }
    // a line, and the pictures on it
    drawDisplay(g, big('NINE LIVES HOME', 1), 200 - X, 40); text(g, 'MADE BY', 200 - X, 66, BASE.uiDim); text(g, 'PRASENJIT NAYAK', 200 - X, 77, BASE.uiGold); text(g, 'WITH CLAUDE OPUS 5.6', 200 - X, 90, BASE.ui); text(g, 'EVERY PICTURE AND EVERY NOTE IS CODE', 200 - X, 108, BASE.uiDim);
    for (const c of z) {
      const x = c.x0 + 30 - X, s = Math.round(Math.sin(this.t * 1.3 + c.n) * 1); if (x < VW + 20 && x > -PW - 40) { g.fillStyle = BASE.ink; g.fillRect(x - 30, 18, PW + 60, 1); g.fillRect(x - 5 + s, 21, PW + 10, PH + 22); g.fillStyle = K.cream; g.fillRect(x - 4 + s, 22, PW + 8, PH + 20); g.drawImage(c.card, x + s, 26); g.fillStyle = K.collar; for (const q of [12, PW - 14]) { g.fillStyle = BASE.ink; g.fillRect(x + q - 1, 14, 5, 12); g.fillStyle = c.C.card1 || K.collar; g.fillRect(x + q, 15, 3, 10); } text(g, c.n + '  ' + NAMES[c.n], x + PW / 2 + s, 26 + PH + 5, BASE.ui); }
      for (const w of c.who) { const wx = Math.round(w.x) - X; if (wx < -w.w - 30 || wx > VW + w.w) continue; this.stand(g, w, wx); const d = Math.abs(wx - CX - 30); text(g, w.met ? w.name : '?', wx, 158, d < 60 ? BASE.uiGold : BASE.ui); }
    }
    const run = this.v > 100, still = this.v < 8; G.drawCatAt(g, CX, GY + 1, 1, still ? (this.ends > 1.2 && this.ends < 2 ? 'meow' : 'sit') : run ? 'run' : 'walk', this.t);
    if (this.ends) { const u = this.ends; drawDisplay(g, big('THANK YOU'), 180, 34, (i) => { const q = clamp(u * 2 - i * 0.06, 0, 1); return { a: q > 0 ? 1 : 0, dy: Math.round((1 - q) * -20) }; }); if (u > 0.9) { panel(g, 78, 58, 204, this.after ? 56 : 48, 0.86); text(g, 'FOR BRINGING THE CAT HOME', 180, 64, BASE.ui); if (this.after) { text(g, this.stars ? 'THE CAT PRETENDS NOT TO CARE' : 'IF YOU LIKED THE CAT, LEAVE A STAR', 180, 86, BASE.uiGold); strip(g, [[['X'], 'A STAR ON GITHUB'], [['SPACE'], 'TITLE']], 180, 100, G.device); } else strip(g, [[['SPACE'], 'TITLE']], 180, 90, G.device); } }
    else if (this.t < 6 && this.n >= 5) strip(g, [[['>'], 'FASTER'], [['ESC'], 'LEAVE']], VW - 62, VH - 13, G.device);
  }
  /** A creature, drawn by itself, on this stage. Anybody not met yet is only a shape. */
  stand(g, w, x) {
    const o = w.o, G = this.game, y = (o.y0 !== undefined && w.k === 'crab' ? o.y0 : o.y) ?? 0, ox = Math.round(o.x ?? o.mx ?? (o.all ? o.all.reduce((a, q) => a + q.x, 0) / o.all.length : 0)), cx = ox - x, cy = Math.round(y) - GY;
    const half = Math.ceil(w.w / 2) + 8; const paint = (q, ax, ay) => { try { o.draw(q, ax, ay, G); if (o.drawHead) o.drawHead(q, ax, ay, G); } catch (e) { if (!w.bad) { w.bad = true; console.error('credits: ' + w.name + ' ' + e.message); } } };
    if (w.met) { g.save(); g.beginPath(); g.rect(x - half, 0, half * 2, w.k === 'mice' ? VH : GY + 4); g.clip(); paint(g, cx, cy); g.restore(); return; }
    if (!w.dark) { const c = document.createElement('canvas'); c.width = VW; c.height = VH; const q = c.getContext('2d'); q.save(); q.beginPath(); q.rect(160 - half, 0, half * 2, GY + 2); q.clip(); paint(q, ox - 160, cy); q.restore(); q.globalCompositeOperation = 'source-in'; q.fillStyle = BASE.ink2; q.fillRect(0, 0, VW, VH); w.dark = c; } g.drawImage(w.dark, x - 160, 0);
  }
}
/** What the game asks for when level five is over. */
export const install = (G) => {
  G.prototype.ending = function () { this.scr = new Ending(this); this.state = 'ending'; this.music('ending', { fade: 0.3 }); this.sound.resume(); };
  G.prototype.credits = function (after) { this.scr = new Credits(this, !!after); this.state = 'credits'; this.music('credits', { fade: 0.4 }); this.sound.resume(); };
};
