// What every level is made of. A level fills in the lists; the game does the rest.
export const S = (x, y, w, h, kind, snd, o) => ({ x, y, w, h, kind, snd, ...o });
export class Level {
  constructor() { Object.assign(this, { minX: 8, solids: [], plats: [], climbs: [], lines: [], sheets: [], pots: [], pigs: [], flocks: [], fishes: [], boxes: [], extras: [], posts: [], hints: [], boss: null, arena: null, t: 0, amb: {} }); }
  populate() {}
  get all() { return [...this.posts, ...this.pots, ...this.pigs, ...this.fishes, ...this.boxes, ...this.extras, ...(this.boss ? [this.boss] : [])]; }
  /** Has the cat got to the end of it? */
  finished(game) { return this.endX !== undefined && game.cat.x > this.endX && game.cat.onGround; }
  /** The nearest thing worth diving on: in front, and not too far down. */
  targets(c) { let best = null, bd = 96; for (const o of this.prey()) { if (!o.live) continue; const dx = (o.x - c.x) * c.face, top = o.top ?? o.y - 7, dy = top - c.y; if (dx > 6 && dx < bd && dy > -14 && dy < 80) { bd = dx; best = { x: o.x, y: top + 3, o }; } } return best; }
  prey() { return [...this.pots, ...this.pigs, ...(this.boss && this.boss.prey ? [this.boss] : [])]; }
  dust(snd) { const C = this.C; return snd === 'metal' ? [C.zinc0 || C.fish0, C.zinc2 || C.fish1] : [C.wall0 || C.ui, C.wall2 || C.uiDim]; }
  update() {} drawFar() {} drawBack() {} drawFront() {} drawNear() {}
}
