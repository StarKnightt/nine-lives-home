// The game's shell: the kit's loop (320x180, whole-number scale, fixed 120 Hz, one render per display
// frame, the window.__pixel test API) with this game's own keys, a gamepad, and pause owned by the game.
import { Shell } from 'kit/loop.js';
import { MouseKeeper } from './mouse.js';
import { Pads } from './touch.js';

export const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyZ: 'jump', KeyK: 'jump', KeyX: 'act', KeyJ: 'act', KeyE: 'act', KeyC: 'meow', KeyL: 'meow', KeyQ: 'meow',
  Enter: 'start', Escape: 'pause', KeyP: 'pause', KeyH: 'hide', KeyM: 'mute', KeyR: 'retry',
};
const NAMES = ['left', 'right', 'up', 'down', 'jump', 'act', 'meow', 'start', 'pause', 'hide', 'mute', 'retry'];
const PAD = { 0: 'jump', 1: 'meow', 2: 'act', 3: 'meow', 9: 'pause', 8: 'hide', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

/** A phone that can: the whole glass, and lying down. One that cannot is not asked twice. */
const big = () => { try { const d = document.documentElement; if (d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch { /* fine as it is */ } };

export class GameInput {
  constructor(el, pads) {
    this.pads = pads; this.codes = new Set(); this.edges = new Set(); this.pad = new Set(); this.ax = 0; this.onFirst = null; this.device = pads.on ? 'touch' : 'keys'; this.mouse = { x: -1, y: -1, moved: false, click: false, seen: 0 };
    const at = (e) => { const r = el.getBoundingClientRect(); this.mouse.x = ((e.clientX - r.left) / r.width) * 320; this.mouse.y = ((e.clientY - r.top) / r.height) * 180; };
    el.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; at(e); this.mouse.moved = true; });
    addEventListener('keydown', (e) => {
      const k = KEYS[e.code];
      if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault(); this.device = 'keys'; pads.on = false; pads.clear();
      if (this.onFirst) this.onFirst();
      if (e.repeat || (e.code === 'Escape' && performance.now() < (this.quiet || 0))) return; // the Esc that gave the mouse back is not a second Esc
      this.codes.add(e.code); this.edges.add(k);
    });
    addEventListener('keyup', (e) => this.codes.delete(e.code));
    addEventListener('blur', () => { this.codes.clear(); pads.clear(); });
    addEventListener('pointerdown', (e) => {
      if (this.onFirst) this.onFirst(); if (e.pointerType === 'touch') { this.device = 'touch'; e.preventDefault(); if (pads.down(e)) return; } else if (e.target !== el) return; at(e); this.mouse.click = true;
    }, { passive: false });
    let first = true; addEventListener('pointerup', (e) => { if (this.onFirst) this.onFirst(); if (e.pointerType !== 'touch' || !first) return; first = false; big(); }); // phones only open the sound, and the whole glass, when the finger comes up
  }
  poll() {
    let pads; try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch { return; }
    const now = new Set(); this.ax = 0;
    for (const p of pads) {
      if (!p || !p.connected) continue;
      p.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) now.add(PAD[i]); });
      const x = p.axes[0] || 0, y = p.axes[1] || 0;
      if (Math.abs(x) > 0.3) { now.add(x < 0 ? 'left' : 'right'); this.ax = Math.min(1, Math.abs(x)); }
      if (y > 0.55) now.add('down'); if (y < -0.55) now.add('up');
    }
    for (const k of now) if (!this.pad.has(k)) { this.edges.add(k); this.device = 'pad'; if (this.onFirst) this.onFirst(); }
    this.pad = now;
  }
  held(k) { if (this.pad.has(k)) return true; for (const c of this.codes) if (KEYS[c] === k) return true; return this.pads.keys.has(k); }
  read() {
    this.poll(); for (const k of this.pads.edges) this.edges.add(k); this.pads.edges.clear();
    const o = { ax: this.pad.size && this.ax ? this.ax : this.pads.ax };
    for (const k of NAMES) { o[k] = this.held(k); o[k + 'Pressed'] = this.edges.has(k); }
    this.edges.clear(); o.mouse = { ...this.mouse }; this.mouse.moved = this.mouse.click = false; o.device = this.device;
    return o;
  }
}

export class GameShell extends Shell {
  constructor(o) {
    super(o);
    this.pads = new Pads(this); this.input = new GameInput(o.canvas, this.pads); // the kit's own Input stays idle: tick() below never reads it
    this.input.onFirst = () => { if (this.scene.sound) this.scene.sound.init(); };
    // Esc belongs to the browser while it holds the mouse: the page only hears that the mouse is gone. So that is what opens the pause menu
    this.mouse = new MouseKeeper(o.canvas, () => { this.input.edges.delete('pause'); this.input.codes.clear(); this.input.quiet = performance.now() + 350; if (!this.manual && this.scene.interrupt) this.scene.interrupt(); }); this.moved = 0; addEventListener('pointermove', () => { this.moved = performance.now(); });
  }
  /** Is the cat being played, with a mouse lying next to it? */
  keep() { const S = this.scene, touch = this.input.device === 'touch', play = !S.scr && S.state !== 'title' && !touch && (!this.manual || this.testMouse), film = !!S.scr && (S.scr.id === 'ending' || S.scr.id === 'credits') && performance.now() - this.moved > 1600; this.mouse.set(play, play || film); }
  _virtual() {
    const v = this.vin, o = { ax: v.ax || 1 };
    o.mouse = v.mouse || null; o.device = 'keys'; for (const k of NAMES) { o[k] = !!v[k]; o[k + 'Pressed'] = !!v[k] && !this._prev[k]; }
    this._prev = { ...v };
    return o;
  }
  // the page went to the background: the game opens its own pause menu
  setPaused(v) { if (v && this.scene.autoPause) this.scene.autoPause(); }
  tick(dt) {
    if (this.pads.asks && !this.vin) { this.input.read(); return; } // held upright: wait
    const inp = this.vin ? this._virtual() : this.input.read();    if (inp.device === 'touch') { const c = this.scene.cat; if (!this.scene.scr && c && c.state !== 'climb' && !c.touching(c.world.climbs, 3)) inp.up = inp.upPressed = false; } // a thumb that drifts up is not a jump
    if (inp.hidePressed) this.ui = !this.ui;
    if (inp.mutePressed && this.scene.sound) this.scene.sound.toggleMute();
    this.t += dt;
    this.scene.update(dt, inp); this.keep();
  }
  render(opts = {}) { this.scene.asked = []; this.scene.render(this.g, opts); this.pads.glow = this.scene.asked; this.pads.draw(); }
}

export function boot(scene) {
  const shell = new GameShell({ canvas: document.getElementById('game'), scene });
  window.__pixel = shell.api();
  shell.start();
  return shell;
}
