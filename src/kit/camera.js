// Camera: exponential follow with look-ahead, clamped to the world, trauma shake. Always read
// camera.x (rounded) for drawing: a sub-pixel camera makes every layer shimmer.
import { clamp } from './pix.js';

export class Camera {
  /**
   * VW: view width; worldW: world width. rate: follow speed (/s, 7); look: look-ahead px (38);
   * lookRate: how fast the look-ahead swings (/s, 2.2). About 25 px of lead ends up on screen.
   * anchor: where the hero sits across the view, 0.5 = centre.
   */
  constructor({ VW = 320, VH = 180, worldW, worldH = VH, rate = 7, rateY = 5, look = 38, lookRate = 2.2, anchor = 0.5, anchorY = 0.6, maxShake = 2.2 } = {}) {
    Object.assign(this, { VW, VH, worldW, worldH, rate, rateY, lookAmt: look, lookRate, anchor, anchorY, maxShake });
    this.fx = 0; this.fy = 0; this.look = 0; this.trauma = 0; this.sx = 0; this.sy = 0; this.t = 0;
  }
  snap(x) { this.fx = clamp(x - this.VW * this.anchor, 0, Math.max(0, this.worldW - this.VW)); this.look = 0; }
  /** Add trauma 0..1. Offset = maxShake x trauma^2, decaying 1.6/s. Impacts only; never above 2 px at 320x180. */
  shake(t) { this.trauma = Math.min(1, this.trauma + t); }
  /** y: the hero's y; only used when worldH > VH (a tall level, a top-down map). */
  update(dt, x, face, moving = true, y = null) {
    this.t += dt;
    if (y !== null && this.worldH > this.VH) {
      const ty = clamp(y - this.VH * this.anchorY, 0, this.worldH - this.VH);
      this.fy += (ty - this.fy) * (1 - Math.exp(-this.rateY * dt));
    }
    this.look += ((moving ? face * this.lookAmt : this.look * 0.6) - this.look) * (1 - Math.exp(-this.lookRate * dt));
    const target = clamp(x + this.look - this.VW * this.anchor, 0, Math.max(0, this.worldW - this.VW));
    this.fx += (target - this.fx) * (1 - Math.exp(-this.rate * dt));
    this.trauma = Math.max(0, this.trauma - 1.6 * dt);
    const s = this.maxShake * this.trauma * this.trauma;
    this.sx = Math.round(Math.sin(this.t * 61) * s); this.sy = Math.round(Math.cos(this.t * 47) * s);
  }
  /** Whole-pixel scroll for drawing. */
  get x() { return Math.round(this.fx); }
  get y() { return Math.round(this.fy); }
}
