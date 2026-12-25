// The scratching post: halfway through every level somebody has put one out. The cat cannot walk past it.
import { Pix } from 'kit/pix.js';
import { BASE, CAT as K } from './pal/common.js';
export function postArt(C) {
  const make = (done) => { const px = new Pix(22, 34), x = 6; px.rect(x - 5, 29, 20, 4, C.wood1); px.rect(x - 5, 29, 20, 1, C.wood0); px.rect(x - 5, 32, 20, 1, C.wood3); px.rect(x + 1, 6, 8, 23, C.card1); for (let y = 6; y < 29; y += 2) { px.rect(x + 1, y, 8, 1, C.card0); px.rect(x + 6, y, 3, 1, C.card2); } px.rect(x + 8, 6, 1, 23, C.card2); px.rect(x - 2, 2, 14, 4, C.wood1); px.rect(x - 2, 2, 14, 1, C.wood0); px.rect(x - 2, 5, 14, 1, C.wood3);
    if (done) for (const [a, b] of [[2, 11], [4, 9], [6, 12]]) for (let j = 0; j < 9; j++) px.set(x + a + (j > 5 ? 1 : 0), b + j, C.card3); px.outline(BASE.ink); return px.toCanvas(); };
  return { a: make(false), b: make(true) };
}
export class Post {
  constructor(x, y, art, o = {}) { Object.assign(this, { x, y, art, done: false, t: 0, swing: 0 }, o); }
  update(dt, game) {
    this.t += dt; this.swing *= 1 - 1.4 * dt; const c = game.cat;
    if (!this.done && game.state === 'play' && Math.abs(c.x - this.x) < 12 && Math.abs(c.y - this.y) < 12 && c.onGround) { this.done = true; this.swing = 1; game.checkpoint(this); }
  }
  draw(g, cx, cy) {
    if (this.quiet) return; const x = Math.round(this.x) - 11 - cx, y = Math.round(this.y) - 33 - cy; g.drawImage(this.done ? this.art.b : this.art.a, x, y);
    const s = Math.round(Math.sin(this.t * 9) * this.swing * 4), bx = x + 19 + s, by = y + 16; g.fillStyle = BASE.ink; g.fillRect(x + 18, y + 6, 1, 6); g.fillRect(x + 18 + Math.round(s / 2), y + 11, 1, 5); g.fillRect(bx - 2, by - 1, 6, 6); g.fillStyle = this.done ? K.bell : K.collar; g.fillRect(bx - 1, by, 4, 4); g.fillStyle = this.done ? K.cream : K.collarDk; g.fillRect(bx - 1, by, 1, 1);
  }
}
