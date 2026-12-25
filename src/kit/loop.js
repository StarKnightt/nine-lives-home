// The shell every build runs in: a 320x180 canvas scaled by a whole number, a fixed 120 Hz
// simulation with an accumulator (physics is the same at 60, 144 or 240 Hz), one render per
// display frame, input with edges, pause / mute / hide-UI keys, and a test API on window from
// day one. Every capture, film strip, feel measurement and bot run in scripts/ drives that API.
//
// Scene contract (all optional except update and render):
//   scene.init(shell)               once, after the shell exists
//   scene.update(dt, input)         dt = 1/120 s; input = { left, right, up, down, jump, act, start,
//                                   jumpPressed, actPressed, startPressed, upPressed, downPressed }
//   scene.render(g, { noHero })     draw one frame into the 320x180 context
//   scene.info()                    { x, y, vx, vy, onGround, plat, state, done, ... } for the tools
//   scene.warp(x)                   put the hero down at world x (captures, tests)
//   scene.sound                     a Sound (audio.js), so M mutes and the check can meter it
//   scene.meta                      { name, level: { minX, maxX, groundAt }, shots, route, feel, pace }
//   scene.renderPause(g)            draw the pause card (a default dim is used otherwise)

const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyZ: 'jump', KeyK: 'jump',
  KeyE: 'act', KeyX: 'act', KeyJ: 'act', Enter: 'start',
  KeyH: 'hide', KeyM: 'mute', Escape: 'pause', KeyP: 'pause',
};
const HELD = ['left', 'right', 'up', 'down', 'jump', 'act', 'start'];

export class Input {
  constructor(el) {
    this.codes = new Set(); this.touch = new Map(); this.edges = new Set(); this.onFirst = null;
    window.addEventListener('keydown', (e) => {
      const k = KEYS[e.code];
      if (!k) return;
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      if (this.onFirst) this.onFirst();
      if (e.repeat) return;
      this.codes.add(e.code); this.edges.add(k);
      if (k === 'up') this.edges.add('jump');
      if (k === 'jump' || k === 'act') this.edges.add('start');
    });
    window.addEventListener('keyup', (e) => this.codes.delete(e.code));
    window.addEventListener('blur', () => { this.codes.clear(); this.touch.clear(); });
    // touch: hold the left or right third to walk, tap the middle to jump; any tap starts
    const zone = (e) => { const r = el.getBoundingClientRect(), u = (e.clientX - r.left) / r.width; return u < 0.34 ? 'left' : u > 0.66 ? 'right' : 'jump'; };
    el.addEventListener('pointerdown', (e) => {
      if (this.onFirst) this.onFirst();
      this.edges.add('start');
      if (e.pointerType !== 'touch') return;
      const z = zone(e); this.touch.set(e.pointerId, z); this.edges.add(z);
    });
    const up = (e) => this.touch.delete(e.pointerId);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  held(k) {
    for (const c of this.codes) { const m = KEYS[c]; if (m === k || (k === 'jump' && m === 'up')) return true; }
    for (const z of this.touch.values()) if (z === k) return true;
    return false;
  }
  /** One simulation step's input. Edges are consumed by the first step that reads them. */
  read() {
    const o = {};
    for (const k of HELD) { o[k] = this.held(k); o[k + 'Pressed'] = this.edges.has(k); }
    o.hide = this.edges.has('hide'); o.mute = this.edges.has('mute'); o.pause = this.edges.has('pause');
    this.edges.clear();
    return o;
  }
}

export class Shell {
  constructor({ canvas, scene, VW = 320, VH = 180, step = 1 / 120, params = new URLSearchParams(location.search) }) {
    Object.assign(this, { canvas, scene, VW, VH, step, params });
    canvas.width = VW; canvas.height = VH;
    this.g = canvas.getContext('2d', { alpha: false });
    this.g.imageSmoothingEnabled = false;
    this.clean = params.has('clean');
    this.ui = !this.clean;
    this.paused = false; this.manual = false; this.vin = null; this._prev = {};
    this.frames = []; this.cpu = []; this.t = 0; this.acc = 0; this.last = 0;
    this.input = new Input(canvas);
    this.input.onFirst = () => { if (!this.paused && this.scene.sound) this.scene.sound.init(); };
    scene.shell = this;
    if (scene.init) scene.init(this);
    this._resize();
    window.addEventListener('resize', () => this._resize());
    document.addEventListener('visibilitychange', () => {
      this.last = 0; this.acc = 0;
      if (document.hidden && !this.manual) this.setPaused(true);
    });
  }

  setPaused(v) {
    if (this.paused === v) return;
    this.paused = v;
    const s = this.scene.sound;
    if (s) { if (v) s.pause(); else s.resume(); }
  }

  _virtual() {
    const v = this.vin, o = {};
    for (const k of HELD) { o[k] = !!v[k]; o[k + 'Pressed'] = !!v[k] && !this._prev[k]; }
    if (v.up) { o.jump = true; o.jumpPressed = o.jumpPressed || (!this._prev.up && !this._prev.jump); }
    this._prev = { ...v };
    return o;
  }

  tick(dt) {
    const inp = this.vin ? this._virtual() : this.input.read();
    if (inp.hide) this.ui = !this.ui;
    if (inp.mute && this.scene.sound) this.scene.sound.toggleMute();
    if (inp.pause) this.setPaused(!this.paused);
    if (this.paused) { if (inp.startPressed || inp.jumpPressed) this.setPaused(false); return; }
    this.t += dt;
    this.scene.update(dt, inp);
  }

  render(opts = {}) {
    this.scene.render(this.g, opts);
    if (this.paused) {
      if (this.scene.renderPause) this.scene.renderPause(this.g);
      else { this.g.globalAlpha = 0.55; this.g.fillStyle = this.scene.meta?.ink || '#1f1b3a'; this.g.fillRect(0, 0, this.VW, this.VH); this.g.globalAlpha = 1; }
    }
  }

  start() {
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (!this.last) this.last = now;
      const real = Math.min(0.1, (now - this.last) / 1000);
      this.frames.push(now - this.last); if (this.frames.length > 600) this.frames.shift();
      this.last = now;
      const c0 = performance.now();
      // in manual mode the tools own the frame: advance() and redraw() draw it, the loop does not
      if (this.manual) return;
      this.acc += real;
      let n = 0;
      while (this.acc >= this.step && n < 12) { this.tick(this.step); this.acc -= this.step; n++; }
      if (n === 12) this.acc = 0;
      this.render();
      this.cpu.push(performance.now() - c0); if (this.cpu.length > 600) this.cpu.shift();
    };
    requestAnimationFrame(loop);
  }

  /** Largest whole-number scale that fits (device pixels), so every game pixel is a clean square. */
  _resize() {
    const dpr = window.devicePixelRatio || 1;
    const fit = Math.min((window.innerWidth * dpr) / this.VW, (window.innerHeight * dpr) / this.VH);
    const s = (fit >= 1 ? Math.floor(fit) : fit) / dpr;
    this.scale = s;
    this.canvas.style.width = this.VW * s + 'px';
    this.canvas.style.height = this.VH * s + 'px';
  }

  /** The test API. scripts/ only ever talk to the build through this. */
  api() {
    const sh = this, sc = this.scene;
    const api = {
      shell: sh, scene: sc, meta: sc.meta || {},
      /** Manual stepping: the loop stops simulating; advance() drives it. Audio is not started while manual. */
      setManual(v) {
        sh.manual = v; sh.vin = v ? {} : null; sh._prev = {};
        if (!v) { sh.last = 0; sh.acc = 0; sh.frames.length = 0; sh.cpu.length = 0; if (sc.sound) sc.sound.init(); }
      },
      /** Advance n display frames (1/60 s each = two fixed steps) with keys held, then draw once. */
      advance(n, keys = {}) {
        sh.vin = keys;
        for (let i = 0; i < n * 2; i++) sh.tick(sh.step);
        sh.render();
        return api.info();
      },
      info() {
        const i = sc.info ? sc.info() : {};
        return { ...i, t: +sh.t.toFixed(3), paused: sh.paused, ui: sh.ui, camX: sc.cam ? sc.cam.x : 0 };
      },
      warp(x, y = null) { if (sc.warp) sc.warp(x, y); return api.advance(30, {}); },
      /** Draw the current state again, optionally without the hero (the check uses this to find the hero's pixels). */
      redraw(opts = {}) { sh.render(opts); },
      stats() {
        const fr = sh.frames.slice(-300).filter((v) => v > 0), cp = sh.cpu.slice(-300);
        const avg = (a) => a.reduce((p, q) => p + q, 0) / Math.max(1, a.length);
        const sorted = fr.slice().sort((a, b) => a - b);
        return {
          fps: +(1000 / avg(fr)).toFixed(1), p95: +(sorted[Math.floor(sorted.length * 0.95)] || 0).toFixed(2), worst: +(sorted[sorted.length - 1] || 0).toFixed(2),
          late: fr.filter((v) => v > 1000 / 60 + 1.5).length, n: fr.length,
          cpuAvg: +avg(cp).toFixed(3), cpuMax: +Math.max(0, ...cp).toFixed(3), cpuLate: cp.filter((v) => v > 1000 / 60).length,
        };
      },
      audio() { const s = sc.sound; const m = s && s.meter ? s.meter() : null; return m ? { ...m, level: s.level, beat: +s.beat.toFixed(2) } : null; },
    };
    return api;
  }
}

/** Boot a scene: build the shell, expose window.__pixel, start the loop. */
export function boot(scene, opts = {}) {
  const canvas = opts.canvas || document.getElementById('game');
  const shell = new Shell({ canvas, scene, ...opts });
  window.__pixel = shell.api();
  shell.start();
  return shell;
}
