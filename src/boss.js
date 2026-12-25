// What all five bosses agree on: a trigger, an entrance, a row of hearts, a temper, and no hard feelings.
import { clamp } from 'kit/pix.js';
export class Boss {
  /** o: { max, pip, name, arena: [x0, x1], from: where the cat wakes it } */
  constructor(o) { Object.assign(this, { hp: o.max, st: 'wait', t: 0, T: 0, live: false, on: false, barT: 0, hurtT: 0, beaten: false, face: -1, ...o }); }
  get anger() { return clamp(Math.floor(((this.max - this.hp) / this.max) * 3.01), 0, 2); }
  go(st) { this.st = st; this.t = 0; }
  wake(game) { this.on = true; this.go('enter'); game.bossOn(this); }
  /** One off. Returns true when that was the last. */
  hurt(game, n = 1) { this.hp = Math.max(0, this.hp - n); this.hurtT = 0.7; game.bossHurt(this); if (this.hp <= 0) { this.live = false; this.beaten = true; this.go('beaten'); game.bossDown(this); return true; } return false; }
  update(dt, game) {
    this.t += dt; this.T += dt; this.hurtT = Math.max(0, this.hurtT - dt); if (this.on) this.barT += dt;
    if (this.st === 'wait') { if (game.state === 'play' && (typeof this.from === 'function' ? this.from(game.cat) : game.cat.x > this.from)) this.wake(game); else { this.idle?.(dt, game); return; } }
    this.think(dt, game);
  }
  think() {}
  /** Box against box. */
  hits(c, b = this.box) { const q = c.box; return q.x < b.x + b.w && q.x + q.w > b.x && q.y < b.y + b.h && q.y + q.h > b.y; }
  /** Falling on it, or diving at it. */
  stomp(c, b = this.box) { return this.hits(c, b) && (c.pounce > 0 || (c.vy > 30 && c.y < b.y + b.h * 0.55 && !c.onGround)); }
}
