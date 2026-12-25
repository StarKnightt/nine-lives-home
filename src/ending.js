// The end. A new room, three people who fell asleep between boxes they were too tired to open, and one cat, late.
// Nobody says anything. Fifteen found boxes put fifteen small things on the shelf.
import { Pix, clamp, lerp, easeInOut, band } from 'kit/pix.js';
import { VW, VH, big, drawDisplay, strip } from './ui.js';
import { PAL as C } from './pal/l5.js';
import { CAT as K } from './pal/common.js';
import { pile, lampStand } from './levels/l5art.js';
import { dogPic } from './levels/l5things.js';
const W = 560, FY = 152, BED = 342, LAY = 137, WIN = [186, 34, 78, 78], BAR = 240 / 66;
const O = [ // what was in the boxes, five levels, three each: small enough for a shelf
  (p, x, y) => { p.ellipse(x + 6, y - 4, 5, 4, C.dog2); p.rect(x + 9, y - 9, 3, 3, C.mag0); p.rect(x + 9, y - 5, 1, 1, C.ink); p.rect(x, y - 2, 2, 1, C.mag1); },
  (p, x, y) => { p.rect(x + 1, y - 7, 10, 7, C.mag1); p.rect(x + 8, y - 7, 3, 7, C.mag2); p.rect(x + 5, y - 10, 2, 3, C.cv1); p.disc(x + 6, y - 12, 2, C.cv0); p.rect(x + 4, y - 4, 3, 3, C.sun1); },
  (p, x, y) => { p.ellipse(x + 6, y - 3, 5, 3, C.sun1); p.disc(x + 8, y - 8, 3, C.sun1); p.rect(x + 11, y - 8, 2, 1, C.mag1); p.rect(x + 8, y - 9, 1, 1, C.ink); p.rect(x + 2, y - 2, 7, 1, C.win2); },
  (p, x, y) => { p.rect(x + 3, y - 5, 7, 5, C.potTeal); p.rect(x + 2, y - 6, 9, 2, C.potTeal2); p.rect(x + 5, y - 13, 3, 7, C.hed2); p.rect(x + 3, y - 11, 2, 1, C.hed2); p.rect(x + 8, y - 10, 2, 1, C.hed2); p.rect(x + 5, y - 14, 3, 1, C.mag0); },
  (p, x, y) => { p.rect(x + 1, y - 3, 10, 3, C.sun1); for (const i of [1, 5, 9]) { p.rect(x + i, y - 6, 2, 3, C.sun1); p.rect(x + i, y - 7, 2, 1, C.mag0); } p.rect(x + 1, y - 1, 10, 1, C.win2); },
  (p, x, y) => { p.rect(x + 3, y - 12, 6, 12, C.clothMint); p.rect(x + 3, y - 4, 9, 4, C.clothMint); p.rect(x + 3, y - 12, 6, 2, C.mag1); p.rect(x + 9, y - 3, 3, 3, C.mag1); },
  (p, x, y) => { p.rect(x, y - 6, 12, 6, C.zinc1); p.rect(x, y - 6, 12, 1, C.zinc0); p.rect(x + 2, y - 4, 8, 3, C.vac1); p.rect(x + 3, y - 3, 4, 1, C.cv0); },
  (p, x, y) => { for (let i = 0; i < 9; i++) p.rect(x + 1 + i, y - 2 - Math.round(Math.sin((i / 8) * 3.14) * 6), 1, 2 + Math.round(Math.sin((i / 8) * 3.14) * 6), i % 2 ? C.ros0 : C.ros1); p.rect(x + 4, y - 1, 3, 1, C.ros2); },
  (p, x, y) => { p.rect(x + 5, y - 11, 1, 11, C.wood2); for (let j = 0; j < 5; j++) p.rect(x + 5 - j, y - 13 + j, 3 + j * 2 - 1, 1, j % 2 ? C.cv0 : C.mag1); },
  (p, x, y) => { p.rect(x, y - 8, 12, 8, C.sea2); p.rect(x, y - 8, 12, 1, C.sea1); p.rect(x + 2, y - 8, 1, 8, C.wood2); p.rect(x + 9, y - 8, 1, 8, C.wood2); p.rect(x + 4, y - 10, 4, 2, C.wood2); },
  (p, x, y) => { p.rect(x + 1, y - 7, 10, 4, C.vac2); p.rect(x + 1, y - 7, 10, 1, C.vac1); p.rect(x, y - 3, 12, 3, C.vac4); p.rect(x + 5, y - 5, 2, 2, C.sun1); },
  (p, x, y) => { p.disc(x + 6, y - 5, 5, C.mag1); p.line(x + 2, y - 7, x + 9, y - 3, C.mag0); p.line(x + 3, y - 3, x + 9, y - 7, C.mag3); p.rect(x + 9, y - 1, 3, 1, C.mag1); },
  (p, x, y) => { p.rect(x + 1, y - 3, 10, 2, C.vac1); p.rect(x + 2, y - 1, 8, 1, C.vac3); p.rect(x + 5, y - 12, 1, 9, C.wood2); p.poly([[x + 7, y - 11], [x + 11, y - 4], [x + 7, y - 4]], C.cv0); p.poly([[x + 4, y - 10], [x + 4, y - 4], [x, y - 4]], C.mag0); },
  (p, x, y) => { p.rect(x + 3, y - 4, 6, 2, C.cv0); for (const [a, b] of [[1, -6], [1, -3], [9, -6], [9, -3]]) p.rect(x + a, y + b, 3, 3, C.cv0); p.rect(x + 3, y - 2, 6, 1, C.cv2); },
  (p, x, y) => { p.rect(x + 4, y - 4, 4, 4, C.zinc3); p.rect(x + 2, y - 5, 8, 1, C.zinc1); p.rect(x + 3, y - 12, 6, 7, C.win0); p.rect(x + 7, y - 12, 2, 7, C.sun1); p.rect(x + 2, y - 13, 8, 1, C.zinc1); },
];
const cats = (p, x, y, k) => { // a cat, from memory, by somebody who is six
  p.rect(x, y, 20, 16, C.cv0); p.rect(x, y + 15, 20, 1, C.cv2); p.rect(x + 19, y, 1, 16, C.cv1); p.rect(x + 8, y - 1, 4, 3, C.mag1); const o = K.cat;
  if (k === 0) { p.disc(x + 7, y + 7, 3, o); p.rect(x + 4, y + 3, 2, 2, o); p.rect(x + 9, y + 3, 2, 2, o); p.rect(x + 8, y + 8, 8, 3, o); for (const i of [8, 10, 12, 14, 16]) p.rect(x + i, y + 11, 1, 3, o); p.rect(x + 16, y + 5, 1, 4, o); p.set(x + 6, y + 6, C.ink); p.set(x + 8, y + 6, C.ink); p.rect(x + 5, y + 10, 4, 1, K.collar); }
  else if (k === 1) { p.disc(x + 10, y + 8, 5, o); p.rect(x + 5, y + 2, 3, 3, o); p.rect(x + 12, y + 2, 3, 3, o); p.set(x + 8, y + 7, C.ink); p.set(x + 12, y + 7, C.ink); p.rect(x + 9, y + 10, 3, 1, C.ink); for (const d of [-1, 1]) p.rect(x + 10 + d * 6 - 1, y + 9, 3, 1, C.ink); }
  else { for (const [a, h] of [[3, 8], [7, 9]]) { p.rect(x + a, y + 14 - h, 2, h, a < 5 ? C.vac1 : C.mag1); p.disc(x + a + 1, y + 13 - h, 1, C.skin1); } p.rect(x + 11, y + 10, 6, 3, o); p.rect(x + 15, y + 8, 3, 3, o); p.rect(x + 11, y + 13, 1, 2, o); p.rect(x + 16, y + 13, 1, 2, o); p.rect(x + 1, y + 14, 18, 1, C.hed1); p.disc(x + 16, y + 3, 1, C.sun1); } };
function room(found) {
  const p = new Pix(W, VH), B = [C.blu0, C.blu1, C.blu2, C.blu3];
  p.rect(0, 0, W, FY, B[1]); for (let y = 0; y < FY; y++) for (let x = 0; x < W; x++) { const l = clamp(1 - Math.hypot((x - 452) / 150, (y - 74) / 96), 0, 1) + clamp(0.5 - Math.abs(x - 300 - (y - 60) * 0.7) / 70, 0, 0.4) * (y > 40 ? 1 : 0), s = clamp(0.34 - y / 90, 0, 0.3) + clamp((x - 508) / 90, 0, 0.5); if (l > 0.12 && band(l * 0.9, x, y)) p.set(x, y, B[0]); else if (band(s, x, y)) p.set(x, y, B[2]); if (x % 22 === 6 && y % 22 === 9) p.rect(x, y, 2, 2, B[0]); else if (x % 22 === 17 && y % 22 === 20) p.rect(x, y, 2, 2, B[0]); }
  p.rect(0, FY - 9, W, 9, C.cv0); p.rect(0, FY - 9, W, 1, C.cv1); p.rect(0, FY - 2, W, 2, C.cv2); p.rect(0, FY, W, VH - FY, C.wood1); for (let j = 0, y = FY; y < VH; j++, y += 4 + j * 2) { p.rect(0, y, W, 1, C.wood2); for (let x = (j * 57) % 90; x < W; x += 90 + j * 12) p.rect(x, y, 1, 4 + j * 2, C.wood2); } for (let y = FY + 1; y < VH; y++) for (let x = 0; x < W; x++) { const a = x - 236 - (y - FY) * 1.3; if (a > 0 && a < 96 && Math.abs(a - 48) > 2 && band(0.62, x, y)) p.set(x, y, C.ros0); }
  // the door the cat came in by
  p.rect(0, 40, 26, FY - 40, C.win1); p.rect(0, 40, 26, 34, C.win0); p.rect(24, 36, 5, FY - 36, C.cv0); p.rect(28, 36, 1, FY - 36, C.cv2); p.rect(0, 36, 29, 4, C.cv0); for (let i = 0; i < 40; i++) for (let y = FY; y < VH; y++) if (i < 24 + (y - FY) && band(0.7 - i / 60, i, y)) p.set(i, y, C.win0);
  // the window: the same evening, a little further on
  const [wx, wy, ww, wh] = WIN; p.rect(wx - 5, wy - 5, ww + 10, wh + 10, C.cv0); p.rect(wx - 5, wy + wh + 3, ww + 10, 2, C.cv2); p.rect(wx + ww + 4, wy - 5, 1, wh + 10, C.cv2); for (let y = 0; y < wh; y++) for (let x = 0; x < ww; x++) p.set(wx + x, wy + y, 0);
  // drawings of somebody
  cats(p, 78, 74, 0); cats(p, 104, 66, 1); cats(p, 130, 76, 2); cats(p, 104, 90, 0); pile(p, 74, FY, [[0, 0, 40, 22, 1], [44, 0, 34, 26, 2], [6, 22, 28, 18, 0]]); p.rect(122, FY - 29, 22, 3, C.cv0); p.rect(123, FY - 31, 20, 2, C.cv1); p.rect(128, FY - 31, 8, 1, K.cat); p.rect(121, FY - 26, 24, 1, C.cv2);
  // a bowl. It has been full since they got here
  p.ellipse(166, FY + 3, 11, 4, C.mag2); p.rect(156, FY - 1, 21, 4, C.mag1); p.ellipse(166, FY - 1, 10, 3, C.mag0); p.ellipse(166, FY - 1, 7, 2, C.fish1); p.rect(162, FY - 4, 8, 2, C.fish0); p.rect(170, FY - 5, 2, 4, C.fish0);
  pile(p, 500, FY, [[0, 0, 46, 28, 1], [6, 28, 34, 20, 2], [-26, 0, 24, 16, 0]]); lampStand(p, 413, FY);
  // the shelf: what the cat found, on the way
  for (let j = 0; j < 3; j++) { const y = 62 + j * 20; p.rect(430, y, 76, 3, C.wood1); p.rect(430, y, 76, 1, C.wood0); p.rect(430, y + 3, 76, 1, C.blu2); for (const x of [436, 496]) p.rect(x, y + 3, 2, 4, C.wood3); } O.forEach((f, i) => { if (!found[i]) return; const q = new Pix(20, 22); f(q, 4, 20); q.outline(C.ink); blit(p, q, 428 + (i % 5) * 15, 42 + Math.floor(i / 5) * 20); });
  return p.toCanvas();
}
const blit = (p, q, X, Y) => { for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (q.has(x, y)) p.d[(Y + y) * p.w + X + x] = q.d[y * q.w + x]; };
function outside() { const p = new Pix(WIN[2] + 24, WIN[3] + 10); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const u = y / 62 * 3.6, i = Math.min(3, Math.floor(u)); p.set(x, y, [C.sky0, C.sky1, C.sky2, C.sky3, C.sky4][i + (band(u - i, x, y) ? 1 : 0)]); } p.disc(78, 14, 1, C.cv0); const roof = (x, w, y, k) => { p.rect(x, y, w, 90, k); for (let j = 0; j < w / 2; j++) p.rect(x - 2 + j, y - j * 0.8, w + 4 - j * 2, 1, C.bk3); }; roof(4, 26, 52, C.bk1); roof(36, 30, 46, C.bk2); roof(72, 30, 54, C.bk1); for (const [x, y] of [[10, 58], [20, 58], [42, 54], [54, 54], [54, 64], [80, 60], [10, 70]]) p.rect(x, y, 4, 6, C.win1); return p.toCanvas(); }
function people() { // three of them, under one blanket, seen from the feet
  const p = new Pix(150, 70), X = 75, head = (x, y, r, skin, hair, f) => { p.ellipse(x, y + 5, r + 8, 6, C.cv0); p.ellipse(x, y + 7, r + 8, 5, C.cv1); p.ellipse(x, y - 1, r + 1.5, r + 1, hair[0]); p.ellipse(x, y + 1, r, r, skin[0]); p.ellipse(x + r * 0.45, y + 2, r * 0.5, r * 0.7, skin[1]); p.ellipse(x - 1, y + 1, r * 0.8, r * 0.85, skin[0]); f(x, y); };
  const eyes = (x, y, d) => { for (const e of [-d, d]) { p.rect(x + e - 1, y + 2, 3, 1, C.dark2); p.set(x + e - 2, y + 1, C.dark2); p.set(x + e + 2, y + 1, C.dark2); } };
  head(X - 40, 20, 10, [C.skin0, C.skin1], [C.dark1, C.dark2], (x, y) => { p.ellipse(x, y - 8, 10, 4, C.dark1); p.rect(x - 9, y - 7, 5, 3, C.dark1); p.ellipse(x - 2, y - 9, 5, 2, C.dark0); eyes(x, y, 4); p.rect(x - 4, y + 6, 9, 2, C.dark1); p.rect(x - 1, y + 9, 3, 2, C.mag2); });
  head(X + 40, 20, 10, [C.skin1, C.skin2], [C.mag2, C.mag3], (x, y) => { p.ellipse(x, y - 7, 11, 5, C.mag2); p.ellipse(x - 3, y - 9, 6, 2, C.mag1); p.rect(x - 12, y - 4, 4, 14, C.mag2); p.rect(x + 9, y - 4, 4, 14, C.mag3); eyes(x, y, 4); p.rect(x - 1, y + 7, 4, 1, C.mag2); });
  head(X, 23, 8, [C.skin0, C.skin1], [C.sea3, C.sea4], (x, y) => { p.ellipse(x, y - 6, 8, 4, C.sea3); for (const i of [-6, -2, 3, 6]) p.rect(x + i, y - 11 + (i & 1), 2, 4, C.sea3); p.ellipse(x - 2, y - 7, 4, 1, C.sea2); eyes(x, y, 3); p.rect(x - 1, y + 6, 3, 1, C.mag2); p.rect(x - 6, y + 4, 2, 1, C.ros1); p.rect(x + 5, y + 4, 2, 1, C.ros1); });
  const top = (x) => 34 - 6 * Math.exp(-(((x - X + 40) / 17) ** 2)) - 2 * Math.exp(-(((x - X) / 13) ** 2)) - 6 * Math.exp(-(((x - X - 40) / 17) ** 2)), Q = [[C.vac0, C.vac1], [C.sea0, C.sea2], [C.sky2, C.slo1], [C.cv0, C.blu1], [C.ros0, C.ros2]];
  for (let x = 6; x < 144; x++) { const t = Math.round(top(x)), e = 64 - Math.round(((x - X) / 69) ** 4 * 6); for (let y = t; y < e; y++) { const v = (y - t) / 30, a = Math.floor((x - X + 200 + (x - X) * v * 0.06) / 13), b = Math.floor((y - t + 1) / 9), q = Q[(a * 2 + b * 3) % 5], slope = top(x + 2) - top(x - 2), sh = clamp(slope * 0.16 + (v - 0.55) * 0.9, 0, 1), sew = (y - t + 1) % 9 === 0 || Math.floor((x + 1 - X + 200 + (x + 1 - X) * v * 0.06) / 13) !== a; p.set(x, y, y === t || y === t + 1 ? C.cv0 : y < t + 5 ? (y === t + 4 ? C.cv2 : C.cv1) : sew && (x + y) % 2 ? q[1] : band(sh, x, y) ? q[1] : q[0]); } p.set(x, e, C.slo2); p.set(x, e - 1, C.slo1); }
  for (const [x, k] of [[X - 48, 0], [X - 36, 1]]) { p.ellipse(x, 62, 5, 6, k ? C.cv0 : C.mag1); p.rect(x - 4, 65, 9, 2, k ? C.cv2 : C.mag2); if (k) { p.disc(x, 58, 1, C.skin1); p.rect(x - 3, 61, 7, 1, C.vac1); } } p.ellipse(X + 44, 62, 5, 5, C.sun1); p.rect(X + 40, 65, 9, 2, C.win2);
  p.outline(C.ink); const h = p.toCanvas(); const m = new Pix(150, 30); m.rect(4, 6, 142, 20, C.cv1); m.rect(4, 6, 142, 2, C.cv0); for (let x = 8; x < 144; x += 9) m.rect(x, 8, 3, 18, C.ros1); m.rect(4, 23, 142, 3, C.cv2); m.outline(C.ink); return { h, m: m.toCanvas() };
}
export class Ending {
  constructor(game) {
    this.id = 'ending'; this.game = game; this.t = 0; this.st = 'walk'; this.T = 0; this.x = 12; this.y = FY; this.face = 1; this.quiet = 3; this.vx = 0; this.k = 0; this.cam = 0; this.arm = 0; this.titleT = 0; this.dog = 0; const found = []; for (let n = 1; n <= 5; n++) for (let i = 0; i < 3; i++) found.push(game.save.lv(n).boxes.includes(i)); this.found = found; this.all = found.every(Boolean);
    this.room = room(found); this.out = outside(); this.fam = people();
  }
  go(s) { this.st = s; this.T = 0; this.k = 0; }
  update(dt, inp) {
    const g = this.game, S = g.sound; this.t += dt; this.T += dt; const T = this.T, step = (s) => { this.d = (this.d || 0) + s; if (this.d > 13) { this.d = 0; S.paw('wood'); } };
    const any = inp.startPressed || inp.jumpPressed || inp.actPressed || (inp.mouse && inp.mouse.click); this.ask = Math.max(0, (this.ask || 0) - dt); if (inp.pausePressed && !this.ask) this.ask = 2.6; else if (inp.pausePressed || (any && this.titleT > 2.4)) { this.leave(); return; }
    if (this.st === 'walk') { // the last few steps are the player's, if they like
      let d = (inp.right ? 1 : 0) - (inp.left ? 1 : 0); if (d) this.quiet = 0; else this.quiet += dt; if (!d && this.quiet > 2.4) d = 1; if (inp.meowPressed) { S.cat('ask', 0.4); this.stir = 1.4; }
      this.vx += (d * 42 - this.vx) * Math.min(1, 9 * dt); if (d) this.face = d; this.x = clamp(this.x + this.vx * dt, 10, 270); if (Math.abs(this.vx) > 8) step(Math.abs(this.vx) * dt); if (this.x > 104 && !this.seen) { this.seen = true; this.go('look'); } if (this.x > 268) { this.go('up'); S.cat('mrrp', 0.35); }
    } else if (this.st === 'look') { this.vx = 0; if (T > 0.9 && !this.k) { this.k = 1; S.cat('ask', 0.35); } if (T > 2.3) this.go('walk'); }
    else if (this.st === 'up') { const u = clamp((T - 0.5) / 0.42, 0, 1); if (u > 0 && !this.k) { this.k = 1; S.hop(false); } this.x = lerp(269, 296, u); this.y = lerp(FY, LAY, u) - Math.sin(u * Math.PI) * 15; if (T > 1.1) { this.x = Math.min(BED, 296 + (T - 1.1) * 30); if (this.x >= BED) this.go('turn'); else if (Math.floor(T * 4) !== this.pk) { this.pk = Math.floor(T * 4); S.paw('cloth'); } } }
    else if (this.st === 'turn') { const n = Math.floor(T / 0.52); this.face = n % 2 ? -1 : 1; this.x = BED + Math.sin((T / 0.52) * Math.PI) * 5; if (n !== this.pk) { this.pk = n; S.paw('cloth'); } if (T > 0.52 * 6) { this.x = BED; this.face = 1; this.go('loaf'); g.sq1.hit(1.16, 0.84); } }
    else if (this.st === 'loaf') { if (T > 1.7) this.go('sleep'); }
    else { if (Math.floor(this.t / 1.15) !== this.pu) { this.pu = Math.floor(this.t / 1.15); S.purr(0.9, 0.9); } this.arm = clamp((T - 1.4) / 1.1, 0, 1); this.dog = clamp((T - 3.4) / 0.6, 0, 1); if (!this.titleT && T > 5 && this.t % BAR < 0.05) this.titleT = 0.001; if (T > 9.5 && !this.titleT) this.titleT = 0.001; }
    if (this.titleT) { this.titleT += dt; if (this.titleT > 11) this.leave(); } this.stir = Math.max(0, (this.stir || 0) - dt); g.sq1.update(dt);
    const to = clamp(this.x - 118, 0, W - VW - 48); this.cam += (to - this.cam) * Math.min(1, 1.9 * dt);
  }
  leave() { const g = this.game; if (this.left) return; this.left = true; g.wipe.go(() => g.toCredits(true), { at: [BED - this.cam, 120], close: 0.8 }); }
  draw(g) {
    const G = this.game, cx = Math.round(this.cam), t = this.t, br = Math.sin(t * 1.5) > 0.1 ? 1 : 0, [wx, wy, ww, wh] = WIN; g.save(); g.beginPath(); g.rect(wx - cx, wy, ww, wh); g.clip(); g.drawImage(this.out, wx - cx - 12 + Math.round(cx * 0.05), wy);
    // the whole street, at the window, pretending not to
    if (this.dog > 0) { const y = wy + wh + 26 - Math.round(easeInOut(this.dog) * 34); g.drawImage(dogPic('sit'), 0, 0, 34, 34, wx + 42 - cx, y - 14, 34, 34); }
    if (this.all) { const y = wy + wh, hop = (i) => (Math.sin(t * 2 + i * 1.8) > 0.93 ? 2 : 0), R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(a - cx, b, w, h); }; const q = y - 5 - hop(0); R(C.ink, wx + 7, q - 15, 14, 15); R(C.pig1, wx + 8, q - 10, 12, 10); R(C.pig2, wx + 8, q - 4, 12, 4); R(C.pig1, wx + 10, q - 14, 7, 5); R(C.neck, wx + 10, q - 10, 7, 2); R(C.eyeP, wx + 15, q - 13, 1, 1); R(C.beak, wx + 17, q - 12, 3, 2); R(C.sun1, wx + 10, q - 17, 7, 2); R(C.sun1, wx + 10, q - 19, 1, 2); R(C.sun1, wx + 13, q - 19, 1, 2); R(C.sun1, wx + 16, q - 19, 1, 2); const z = y - 4 - hop(1); R(C.ink, wx + 25, z - 9, 13, 9); R(C.mag1, wx + 26, z - 8, 11, 7); R(C.mag0, wx + 27, z - 8, 8, 2); R(C.cv0, wx + 28, z - 11, 3, 3); R(C.cv0, wx + 33, z - 11, 3, 3); R(C.ink, wx + 29, z - 10, 1, 1); R(C.ink, wx + 34, z - 10, 1, 1); }
    g.restore(); g.fillStyle = C.cv0; g.fillRect(wx + (ww >> 1) - 1 - cx, wy, 3, wh); g.fillRect(wx - cx, wy + 38, ww, 3);
    g.drawImage(this.room, -cx, 0); if (this.all) for (let i = 0; i < 22; i++) { const x = 268 + i * 8, y = 72 + Math.round(Math.sin((i / 21) * Math.PI) * 8); g.fillStyle = C.blu3; g.fillRect(x - 4 - cx, y - 1, 8, 1); g.fillStyle = [C.win0, C.mag0, C.sea1, C.sun1][(i + Math.floor(t * 1.4)) % 4]; g.fillRect(x - cx, y, 2, 3); }
    // dust, in the last of the light
    for (let i = 0; i < 18; i++) { const x = 250 + ((i * 37 + t * (3 + i % 3)) % 130), y = 60 + ((i * 29 + t * 4) % 92); g.fillStyle = C.win0; g.fillRect(Math.round(x + Math.sin(t + i) * 4) - cx, Math.round(y), 1, 1); }
    const bx = BED - 75 - cx; g.drawImage(this.fam.m, bx, 128); g.drawImage(this.fam.h, 0, 0, 150, 70, bx, 84 - br, 150, 70 + br);
    if (this.stir > 0) { g.fillStyle = C.skin0; g.fillRect(bx + 71, 109 - br, 4, 3); g.fillStyle = C.ink; g.fillRect(bx + 72, 109 - br, 2, 2); }
    const on = this.y < FY - 2, P = { walk: Math.abs(this.vx) > 6 ? 'walk' : 'idle', look: 'look', up: this.T < 0.5 ? 'wiggle' : this.T < 0.92 ? 'jump' : 'walk', turn: 'walk', loaf: 'loaf', sleep: 'sleep' }[this.st];
    G.drawCatAt(g, Math.round(this.x) - cx, Math.round(this.y) - (on ? br : 0), this.face, P, this.st === 'turn' ? this.T * 0.8 : this.t, this.st === 'look' && this.T > 0.5 ? { eyes: 'wide', ears: 'up' } : this.st === 'loaf' ? { eyes: this.T > 0.8 ? 'shut' : 'happy' } : null);
    if (this.arm > 0) { // somebody small has noticed, without waking up
      const u = easeInOut(this.arm), ax = bx + 60, ay = 120 - br, hx = lerp(ax - 8, bx + 70, u), hy = lerp(ay + 8, 122 - br, u); for (let i = 0; i <= 10; i++) { const v = i / 10, x = Math.round(lerp(ax - 7, hx, v)), y = Math.round(lerp(ay + 4, hy, v) - Math.sin(v * 3.14) * 4 * u); g.fillStyle = C.ink; g.fillRect(x - 3, y - 3, 7, 7); } for (let i = 0; i <= 10; i++) { const v = i / 10, x = Math.round(lerp(ax - 7, hx, v)), y = Math.round(lerp(ay + 4, hy, v) - Math.sin(v * 3.14) * 4 * u); g.fillStyle = v > 0.7 ? C.skin0 : i % 3 ? C.sea1 : C.cv0; g.fillRect(x - 2, y - 2, 5, 5); } }
    // sleep, in the only letters it needs
    for (const [x, y, o, s] of [[-40, 88, 0, 1], [40, 90, 1.3, 1], ...(this.st === 'sleep' && this.T > 1 ? [[14, 116, 0.6, 0]] : [])]) { const u = ((t * 0.42 + o) % 1.6) / 1.6, X = Math.round(BED + x + 9 + u * 9 + Math.sin(u * 7) * 2) - cx, Y = Math.round(y - u * 20); if (u > 0.9 || (this.titleT && Y < 70)) continue; g.fillStyle = C.blu4; const n = s ? 5 : 3; g.fillRect(X, Y, n, 1); g.fillRect(X, Y + n - 1, n, 1); for (let i = 0; i < n; i++) g.fillRect(X + n - 1 - i, Y + i, 1, 1); }
    if (this.ask) strip(g, [[['ESC'], 'AGAIN TO LEAVE']], VW / 2, VH - 14, G.device);
    if (this.titleT) { const q = this.titleT, drop = (o) => (i) => { const u = clamp(q * 1.1 - i * 0.05 - o, 0, 1); return { a: u > 0 ? 1 : 0, dy: Math.round((1 - easeInOut(u)) * -9) }; }; drawDisplay(g, big('NINE LIVES'), VW / 2 + 12, 10, drop(0)); drawDisplay(g, big('HOME'), VW / 2 + 12, 36, drop(0.7)); }
  }
}
