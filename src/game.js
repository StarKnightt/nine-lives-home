// The game: it owns the cat, the level that is open, the nine bells, the camera, the music and the doors between places.
import { clamp, easeOut, easeInOut, lerp } from 'kit/pix.js';
import { Camera } from 'kit/camera.js';
import { Particles } from 'kit/fx.js';
import { Squash, drawPosed } from 'kit/hero.js';
import { Cat } from './cat/cat.js';
import { CatSprite, AX, AY } from './cat/sprite.js';
import { GameSound } from './sound.js';
import { CAT as K, BASE } from './pal/common.js';
import { song } from './music/songs.js';
import { Save } from './save.js';
import { VW, VH, cap, KEYOF, collar, boxIcon, bossBar, Wipe, big, drawDisplay, text } from './ui.js';
import { Title, Pause, MapScreen, Clear } from './screens.js';
import { LEVELS } from './levels/index.js';
import { smallArt } from './things.js';

const CALM = { lead: 0.75, drums: 0.12, arp: 0.5, more: 0.3, chords: 0.7, second: 0.6 }, BOXED = { lead: 0.6, drums: 0, arp: 0, more: 0, chords: 0.55, bass: 0.5, second: 0.5 }, HID = { lead: 0.35, drums: 0, arp: 0, more: 0, chords: 0.5, second: 0.3 }, LOW = { lead: 0.3, drums: 0.1, arp: 0.2, more: 0, chords: 0.3, bass: 0.35, second: 0.2, pad: 0.4, x1: 0.2, x2: 0.2, x3: 0.2 }, FULL = {};

export class Game {
  constructor() {
    this.save = new Save(); this.sound = new GameSound(); this.sprite = new CatSprite(); this.mini = new CatSprite(); this.sq = new Squash(); this.sq1 = new Squash(); this.parts = new Particles({ light: K.cream }); this.wipe = new Wipe(); this.t = 0; this.device = 'keys'; this.scr = null; this.made = {}; this.used = this.save.d.used; this.bells = 9; this.time = 0; this.outs = 0;
    let q = 0; try { q = +new URLSearchParams(location.search).get('level') || 0; } catch { /* no address */ } this.solo = LEVELS[q] ? q : 0; // ?level=3 opens one level alone, for the bots
    this.applyOptions(); this.toTitle();
    this.meta = { ...this.meta, shots: this.level.shots || SHOTS, route: this.level.route || ROUTE };
  }
  applyOptions() { const o = this.save.d.opt; this.sound.setVol('music', (o.music / 8) ** 1.5); this.sound.setVol('sfx', (o.sfx / 8) ** 1.5); this.shakeOn = o.shake; }
  /** Levels are painted once, the first time somebody goes there. */
  get(n) { if (!this.made[n]) { const L = new LEVELS[n](); L.paint(); this.made[n] = L; } return this.made[n]; }
  load(n) {
    const L = this.level = this.get(n), c = L.C; if (!this.cat) this.body = this.cat = new Cat(L);
    this.cam = new Camera({ VW, VH, worldW: L.W, worldH: L.H, anchorY: L.anchorY ?? 0.62, rateY: 4.5 }); this.C = c;
    this.meta = {
      name: 'Nine Lives Home', ink: BASE.ink, hero: { key: K.cat }, ...L.meta, shots: this.meta?.shots, route: this.meta?.route, pace: { target: 62, tol: 18 },
      level: { minX: L.minX, maxX: L.maxX, W: L.W, groundAt: L.groundAt || ((x) => { let y = 1e9; for (const s of L.solids) if (!s.off && !s.roof && x > s.x && x < s.x + s.w) y = Math.min(y, s.y); for (const p of L.plats) if (!p.vx && !p.off && x > p.x && x < p.x + p.w) y = Math.min(y, p.f ? p.f(x) : p.y); return y; }) },
    };
    for (const k in this.sound.ambLv) if (!(k in L.amb)) this.sound.ambience(k, 0); for (const [k, v] of Object.entries(L.amb)) this.sound.ambience(k, v);
    this.porter = smallArt(c); this.sound.band.bank.make(song(L.song));
  }
  /** Put everything back, and the cat at the start or at the last scratching post. */
  reset(at = 0) {
    const L = this.level, c = this.cat; L.lookX = 0; L.arena = null; L.populate(); c.setWorld(L); this.at = at; const p = at ? L.posts[at - 1] : null; if (p) { c.spawn(p.x, p.y); for (let i = 0; i < at; i++) L.posts[i].done = true; if (L.arrive) L.arrive(at, this); }
    this.sprite.name = 'idle'; this.sprite.settle(); this.bells = 9; this.hud = 0; this.boxHud = 0; this.iris = null; this.leave = null; this.box = null; this.litter = []; this.dropped = []; this.wind = 0.3; this.gustT = 3; this.gustA = 0; this.freeze = 0; this.startle = 0; this.stepD = 0; this.overFace = null; this.over = 0; this.boss = null; this.sound.band.anger = 0; this.hidden = false; this.held = null;
    this.found = this.save.lv(L.id).boxes.length; for (const b of L.boxes) if (this.save.lv(L.id).boxes.includes(b.id)) b.st = 'done';
    this.things = L.all; this.parts.clear(); this.cam.snap(c.x); this.cam.fy = clamp(c.y - VH * this.cam.anchorY, 0, L.H - VH);
  }

  // ------------------------------------------------------------------ doors
  music(k, o) { this.sound.band.play(song(k), o); }
  toTitle(menu = false) { this.load(this.solo || (LEVELS[2] ? 2 : 1)); this.reset(); this.state = 'title'; this.st = 0; const c = this.cat; c.control = false; c.state = 'script'; c.scriptPose = 'sit'; this.act = 0; this.scr = new Title(this); if (menu) { this.scr.open(); this.scr.mt = 0; this.scr.t = 3; } this.music('title', { fade: 0.8 }); }
  toMap(at = 0) { this.scr = new MapScreen(this, at); this.state = 'map'; this.music('map', { fade: 0.8 }); this.sound.resume(); }
  toCredits(after) { if (this.credits) this.credits(after); else this.toTitle(true); }
  newGame() { this.save.d.last = 1; this.save.write(); if (this.solo) return this.play(this.solo); this.wipe.go(() => { this.play(1); if (this.level.story) { this.state = 'story'; this.st = 0; this.cardT = 9; this.hud = 0; this.level.storyStart(this); } }); }
  resume() { this.wipe.go(() => this.play(clamp(this.save.d.last, 1, 5), true)); }
  /** Into a level. back: pick up at the scratching post the cat reached last time. */
  play(n, back = false) {
    n = LEVELS[n] ? n : LEVELS.length - 1; this.load(n); this.save.d.last = Math.max(1, n); this.save.write(); this.reset(back ? Math.min(this.save.lv(n).check, this.level.posts.length || 9) : 0); const c = this.cat;
    this.gone = false; if (this.level.sty) this.level.sty = null; this.level.lookX = 0; this.scr = null; this.state = 'play'; this.st = 0; { const q = this.save.lv(n); if (!this.at) q.ct = q.co = 0; this.time = q.ct || 0; this.outs = q.co || 0; } c.state = 'free'; c.control = true; this.hud = 3; this.cardT = 0; this.sound.init(); this.sound.resume(); this.music(this.level.song); this.sound.cat('mrrp', 0.7); if (this.level.enter) this.level.enter(this);
  }
  /** Again: from the top of the level, or from the last post. */
  restart(top = false) { const at = top ? 0 : this.at, q = this.save.lv(this.level.id); this.gone = false; if (this.level.sty) this.level.sty = null; if (top) { q.check = q.ct = q.co = 0; this.outs = 0; } this.reset(at); this.state = 'play'; this.st = 0; if (top) { this.time = 0; this.cardT = 0; } this.cat.state = 'free'; this.cat.control = true; this.hud = 3.4; this.music(this.level.song); this.sound.resume(); }
  checkpoint(p) { const i = this.level.posts.indexOf(p) + 1; if (i <= this.at) return; this.at = i; { const q = this.save.lv(this.level.id); q.check = i; q.ct = this.time; q.co = this.outs; } this.save.write(); if (p.quiet) return; const c = this.cat; this.sound.claw(); setTimeout(() => this.sound.claw(), 90); this.sound.chime(['A5', 'D6', 'F#6'], 0.1); c.swatT = 0; c.swatDone = true; for (let i = 0; i < 6; i++) this.parts.sparkle(p.x + (Math.random() - 0.5) * 18, p.y - 8 - Math.random() * 22, K.bell, 0.6, 0, -10); if (this.bells < 9) { this.bells++; this.hud = 3.2; } }
  pause() { if (this.state === 'title' || this.scr || this.wipe.busy) return; this.was = this.state; this.wasT = this.st; this.state = 'paused'; this.st = 0; this.scr = new Pause(this); this.sound.menu(false); }
  unpause() { this.state = this.was; this.st = this.wasT; this.scr = null; this.sound.resume(); }
  /** The mouse was taken away (Esc, another window): stop, and give the person a menu. */
  interrupt() { if (this.state !== 'title' && !this.scr && !this.wipe.busy) this.pause(); }
  autoPause() { if (this.state !== 'title' && !this.scr) this.pause(); this.sound.pause(); this.slept = true; }
  /** The level is over. A small tune, a small card. */
  clear() { if (this.scr) return; const n = this.level.id, news = this.save.clear(n, this.time, this.kept); this.scr = new Clear(this, news); this.sound.band.jingle(song('j_clear'), { duck: 0.05 }); this.state = 'clear'; }
  /** Bells that came back because all nine were gone do not count as kept: every time costs three. */
  get kept() { return this.outs ? clamp(Math.min(this.bells, 9 - this.outs * 3), 1, 9) : this.bells; }
  next() { const n = this.level.id; this.wipe.go(() => { if (this.solo) { this.scr = null; this.toTitle(true); } else if (n >= 5) { this.save.d.ended = true; this.save.write(); if (this.ending) this.ending(); else this.toCredits(true); } else if (LEVELS[n + 1]) this.toMapThen(n + 1); else this.toTitle(true); }); }
  toMapThen(n) { this.toMap(n - 1); const m = this.scr; m.i = n - 1; setTimeout(() => 0); m.hop(n); m.auto = 1; }

  // ------------------------------------------------------------------ what the world can ask for
  shake(v) { if (this.shakeOn) this.cam.shake(v); }
  stop(s) { this.freeze = Math.max(this.freeze, s); }
  /** A pot has started to go: whoever lives below comes to see. */
  wobbling(pot, dir) { for (const p of this.level.pigs) { const x = (dir > 0 ? pot.ledge[1] : pot.ledge[0]) + dir * 14; if (p.y > pot.y + 12 && Math.abs(p.x - x) < 110) p.peek(x); } this.used.act = true; }
  gust() { this.gustA = 1; this.gustT = 2.2; this.sound.gust(1); }
  jolt() { this.shake(0.3); this.sound.smack(); this.sound.flap(1.2); this.cat.meowT = 0; }
  feathers(x, y, n) { const C = this.C; for (let i = 0; i < n; i++) this.parts.add({ k: 'leaf', x: x + (Math.random() - 0.5) * 12, y: y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 60, vy: 9 + Math.random() * 9, life: 1.3 + Math.random() * 1.2, color: i % 3 ? C.pig0 : C.pig1, ph: Math.random() * 6 }); }
  met(k) { if (this.used['m_' + k]) return; this.used['m_' + k] = true; }
  /** Something went over the edge. The cat looks straight at you. It was like that already. */
  knocked() { this.sound.jingle(0.6); if (this.cat.onGround && Math.abs(this.cat.vx) < 40) this.cat.lookT = 1.1; }
  fish(f) { const had = this.bells; this.bells = Math.min(9, this.bells + 1); this.hud = 3.2; this.sound.bellBack(); this.sound.cat('mrrp', 0.8); for (let i = 0; i < 5; i++) this.parts.sparkle(f.x + (Math.random() - 0.5) * 16, f.y - 4 + (Math.random() - 0.5) * 12, this.C.fish0, 0.5 + Math.random() * 0.3, 0, -14); if (had === 9) this.parts.heart(f.x, f.y - 8, K.nose, BASE.ink); this.setFace({ eyes: 'happy' }, 0.8); }
  setFace(f, s) { this.overFace = f; this.over = s; }
  /** A bell off the collar. kind: bonk (shoved), fall (off the world), or anything a level wants to stage itself. */
  lose(kind, dir = -1, o = {}) {
    const c = this.cat;
    if (this.state !== 'play' || (kind === 'bonk' && !c.bonk(dir))) return false;
    if (!o.free) this.bells = Math.max(0, this.bells - 1); this.hud = 3.4; if (!o.free) this.sound.bellLost(); if (!o.free) this.dropped.push({ i: this.bells, x: 0, y: 0, vx: 12 + Math.random() * 14, vy: -70, t: 0 });
    if (kind === 'bonk') { this.stop(0.07); this.shake(0.35); this.sound.smack(); this.sound.cat('mew', 0.9); if (o.bits !== 0) this.feathers(c.x, c.y - 10, o.bits ?? 3); this.parts.burst(c.x, c.y - 12, 5, [K.bell, K.cream], 50); }
    else { this.state = 'carry'; this.st = 0; c.state = 'script'; c.scriptPose = 'carried'; c.vx = c.vy = 0; const s = o.to || c.safe; this.to = s; c.x = s.x; c.y = this.cam.y - 60; this.sound.cat('yowl', 0.7); }
    return true;
  }
  enterBox(b) { const c = this.cat; this.state = 'box'; this.st = 0; this.box = b; c.state = 'script'; c.scriptPose = 'jump'; this.bx = c.x; this.by = c.y; c.vx = c.vy = 0; this.sound.hop(false); }
  bossOn(b) { this.boss = b; this.music('b' + this.level.id, { fade: 0.1 }); this.sound.band.anger = 0; const L = this.level; if (b.arena) { L.arena = b.arena; } this.bossCard = 0; }
  bossHurt(b) { this.sound.band.anger = b.anger; this.stop(0.09); this.shake(0.5); this.sound.smack(); }
  bossDown(b) { const L = this.level; L.arena = null; this.sound.band.jingle(song('j_won'), { duck: 0 }); this.sound.band.anger = 0; this.shake(0.8); this.met('boss' + L.id); this.save.lv(L.id); if (b.after) b.after(this); setTimeout(() => { if (this.level === L && this.state !== 'title' && !this.wipe.busy && (!this.scr || this.scr.id === 'paused')) this.music(L.song); }, 5200); }

  // ------------------------------------------------------------------ one step
  update(dt, inp) {
    this.t += dt; if (inp.device) this.device = inp.device; if (this.slept && (inp.startPressed || inp.jumpPressed || inp.actPressed || inp.mouse?.click || inp.mouse?.moved)) { this.slept = false; this.sound.resume(); }
    this.wipe.update(dt); if (this.wipe.busy) inp = {};
    const c = this.cat, L = this.level, S = this.scr;
    this.mood(); this.sound.tick(dt);
    if (S) { S.update(dt, inp); if (this.scr !== S && !this.scr) return; if (S.auto && S.u >= 1) { S.auto += dt; if (S.auto > 1.35) { S.auto = 0; S.enter(); } } if (!S.runs) return; }
    this.st += dt; if (this.cardT !== undefined) this.cardT += dt;
    if (!S && inp.pausePressed && this.state !== 'out') return this.pause();
    if (this.freeze > 0) { this.freeze -= dt; return; }
    // the wind breathes; a gust comes through every few seconds
    this.gustT -= dt; if (this.gustT < 0) { this.gustT = 6 + Math.random() * 5; this.gustA = 0.6; if (!L.indoors) this.sound.gust(0.45); }
    this.gustA = Math.max(0, this.gustA - dt * 0.4); this.wind += (0.25 + Math.sin(this.t * 0.7) * 0.12 + this.gustA * 1.3 - this.wind) * 3 * dt;
    if (!L.indoors && this.gustA > 0.25 && Math.random() < dt * 34) { const x = this.cam.x - 10 + Math.random() * 300, y = this.cam.y + 14 + Math.random() * 130; for (let i = 0; i < 9; i++) this.parts.dot(x + i, y, L.C.cloudLit || K.cream, 0.24 + i * 0.012, 230, 0); }
    this.startle = Math.max(0, this.startle - dt);
    if (this.state === 'play') this.time += dt;
    L.update(dt, this);
    if (this.state === 'play') c.update(dt, inp); else if (this.state === 'end') c.update(dt, {}); else { if (this.state === 'title') this.idleShow(dt); c.pose(dt, {}); c.idleT += dt; }
    if (L.arena) { c.x = clamp(c.x, L.arena[0] + 7, L.arena[1] - 7); }
    this.events(c); this.things.forEach((o) => o.update(dt, this)); L.flocks.forEach((f) => f.update(dt, this));
    if (this.state === 'out') { // the last bell. The cat looks at you as if you had done it
      if (this.st > 1.5 && !this.wipe.st) { this.outs++; this.save.lv(L.id).co = this.outs; this.sound.cat('huff', 1); this.wipe.go(() => { this.restart(); this.sound.chime(['A5', 'D6', 'F#6']); }, { close: 0.5 }); }
    }
    if (this.state === 'play') {
      if (this.bells <= 0 && c.onGround && c.bonkT <= 0) { this.state = 'out'; this.st = 0; this.hud = 9; c.vx = 0; c.state = 'script'; c.scriptPose = 'offended'; this.sound.bellLost(); this.sound.cat('ask', 0.8); this.sound.band.jingle(song('j_lost')); }
      if (c.y > L.H + 26) this.lose('fall');
      if (L.finished(this)) { this.state = 'end'; this.st = 0; c.lookT = 0; c.idleT = 3; c.state = 'script'; c.scriptPose = 'sit'; c.face = 1; this.beat = 0; this.sound.band.mix = CALM; }
    } else if (this.state === 'end' && !S) { if (!this.wipe.st && (!L.farewell || L.farewell(c, this.st, this))) { if (L.id >= 5 && !this.solo && this.ending) { this.save.clear(L.id, this.time, this.kept); this.next(); } else this.clear(); } }
    else if (this.state === 'story') { if (L.story(dt, inp, this)) { this.state = 'play'; this.st = 0; this.cardT = 0; this.hud = 3; c.set('free'); c.vy = -190; c.vx = 60; c.held = true; c.onGround = false; c.plat = null; this.sound.hop(false); } }
    else if (this.state === 'carry') this.carry(dt, inp);
    else if (this.state === 'box') this.boxed(dt, inp);
    this.sq.update(dt); this.over = Math.max(0, this.over - dt); if (!this.over) this.overFace = null;
    if (c.face !== this.lastFace) { this.sprite.flip(); this.lastFace = c.face; }
    this.sprite.sim(dt, c.anim, c.poseT || 0, c.vx * c.face, c.vy);
    this.parts.update(dt, this.wind); this.hud = Math.max(0, this.hud - dt); this.boxHud = Math.max(0, this.boxHud - dt);
    for (const d of this.dropped) { d.t += dt; d.vy += 420 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > 46 && d.vy > 0 && !d.b) { d.vy *= -0.4; d.b = 1; this.sound.jingle(1); } } this.dropped = this.dropped.filter((d) => d.t < 1.6);
    if (this.state !== 'carry') this.cam.update(dt, c.x + (c.state === 'ride' ? 34 : 0) + (L.lookX || 0), c.face, Math.abs(c.vx) > 10, Math.min(c.y, L.H - 40) + (L.lookY || 0));
    if (L.arena) { const m = this.cam, lo = L.arena[0], hi = Math.max(lo, L.arena[1] - VW); m.fx += (clamp(m.fx, lo, hi) - m.fx) * Math.min(1, 9 * dt); if (L.arenaY !== undefined) m.fy += (L.arenaY - m.fy) * Math.min(1, 12 * dt); }
  }
  /** The band listens: it plays under its breath when the cat naps, loses its drums in a box, holds its breath when the cat hides. */
  mood() { const c = this.cat, s = this.state, m = s === 'paused' || (this.scr && this.scr.id === 'options') ? LOW : s === 'box' ? BOXED : this.hidden ? HID : s === 'play' && c.idleT > 4 && !this.boss ? CALM : s === 'end' || s === 'clear' ? CALM : FULL; if (this.sound.band.mix !== m) this.sound.band.setMix(m); }
  /** On the title the cat does what cats do when nobody has pressed anything. */
  idleShow(dt) {
    const c = this.cat; this.actT = (this.actT ?? 4) - dt; if (this.actT > 0) return; const A = [['wash', 5.5], ['sit', 3], ['look', 1.4], ['loaf', 6], ['sleep', 8], ['look', 1.2], ['idle', 2], ['wiggle', 1.1], ['meow', 0.7], ['sit', 4], ['offended', 3], ['sit', 2]]; const [p, d] = A[this.act++ % A.length]; c.scriptPose = p; c.animT = 0; this.actT = d; c.face = p === 'offended' ? -1 : 1; if (p === 'meow') this.sound.cat('ask', 0.5); if (p === 'loaf') this.sq.hit(1.12, 0.88);
  }
  events(c) {
    const S = this.sound, C = this.C, snd = (c.plat && c.plat.snd) || 'tile', dust = this.level.dust(snd);
    for (const e of c.drain()) switch (e.k) {
      case 'jump': this.sq.hit(e.big ? 0.7 : 0.8, e.big ? 1.34 : 1.22); S.hop(e.big); S.jingle(0.7); if (!e.wall) this.parts.puff(c.x, c.y, e.big ? 8 : 4, { power: e.big ? 1 : 0.6, colors: dust }); break;
      case 'land': if (e.power > 0.15) { const p = 0.3 + 0.55 * e.power; this.sq.hit(1 + 0.26 * p, 1 - 0.26 * p); S.land(0.12 + e.power * 0.4); S.paw(e.p && e.p.snd); if (e.power > 0.5) this.parts.puff(c.x, c.y, 5, { power: 0.5 + e.power * 0.5, colors: dust }); } if (e.p && e.p.onLand) e.p.onLand(this, e); break;
      case 'skid': S.skid(); this.parts.puff(c.x + c.face * -4, c.y, 3, { power: 0.5, colors: dust }); break;
      case 'swing': S.swish(); break;
      case 'swat': this.swat(e); break;
      case 'pounce': S.hop(false); S.swish(); this.sq.hit(1.24, 0.82); break;
      case 'meow': S.meow(); this.startle = 0.25; if (this.level.meowed) this.level.meowed(this); for (let i = 0; i < 3; i++) this.parts.dot(c.x + c.face * (13 + i * 2), c.y - 14 - i * 3, K.cream, 0.4, c.face * 26, -10 - i * 7); break;
      case 'ready': S.ready(); this.parts.sparkle(c.x - c.face * 6, c.y - 16, K.bell, 0.35); break;
      case 'grab': e.what === 'cloth' ? (S.flap(1), S.claw()) : S.claw(); break;
      case 'claw': S.claw(); if (e.what === 'ivy') this.parts.leaf(c.x + 3, c.y - 8, C.leaf1, 4); break;
      case 'scramble': S.claw(); S.claw(); this.parts.kick(c.x + c.face * 6, c.y, c.face, dust[1]); break;
      case 'sag': S.flap(0.8); S.creakLine(); break;
      case 'boing': S.boing(e.big); this.sq.hit(0.72, 1.32); if (e.big) S.jingle(1); break;
      case 'bump': S.land(0.25); this.sq.hit(0.86, 1.1); break;
      case 'recovered': S.cat('huff', 1); break;
    }
    if (c.onGround && c.state === 'free' && Math.abs(c.vx) > 16) { this.stepD += Math.abs(c.vx) * 1 / 120; const st = c.low ? 11 : 14; if (this.stepD > st) { this.stepD = 0; if (c.sliding) { S.paw('metal'); this.parts.kick(c.x, c.y, c.face, dust[0]); } else { if (!c.low || Math.random() < 0.4) S.paw(snd); if (Math.abs(c.vx) > 90) this.parts.kick(c.x - c.face * 5, c.y, c.face, dust[0]); } } }
    if (c.anim === 'wiggle' && Math.floor(c.animT * 13) !== this.wig) { this.wig = Math.floor(c.animT * 13); S.wiggle(this.wig % 2); }
    if ((c.anim === 'sleep' || c.anim === 'loaf') && Math.floor(this.t * 0.9) !== this.pur) { this.pur = Math.floor(this.t * 0.9); S.purr(0.8, c.anim === 'sleep' ? 0.8 : 0.5); }
    if (c.pounce > 0 && this.level.swept && this.level.swept(this, c.box)) { c.bounceOff(190); S.smack(); }
    if (c.pounce > 0) for (const o of this.things) if (o.hit && o.live !== false && o.box) { const B = o.box, q = c.box; if (q.x - 3 < B.x + B.w && q.x + q.w + 3 > B.x && q.y - 2 < B.y + B.h && q.y + q.h + 4 > B.y && o.kind && o.hit(c.face, this, true)) { c.bounceOff(190); this.stop(0.04); S.smack(); break; } }
  }
  swat(e) {
    const c = this.cat, A = { x: c.face > 0 ? c.x - 2 : c.x - 21, y: c.y - 22, w: 23, h: 24 }; let any = false;
    for (const o of this.things) { if (!o.hit || !o.live) continue; const B = o.box; if (A.x < B.x + B.w && A.x + A.w > B.x && A.y < B.y + B.h && A.y + A.h > B.y) { if (o.hit(c.face, this, false)) any = true; } }
    if (this.level.swept && this.level.swept(this, A)) any = true;
    if (any) { this.stop(0.045); this.shake(0.16); this.sound.smack(); this.parts.burst(e.x + c.face * 3, e.y, 4, [K.cream, K.bell], 46); }
  }
  /** Back from wherever that was: two pigeons, one scruff, no comment. */
  carry(dt, inp) {
    const c = this.cat, s = this.to, D = 1.05;
    if (inp.jumpPressed && this.st > 0.25 && this.st < 0.45 + D) this.st = Math.max(this.st, 0.45 + D * 0.8);
    const u = clamp((this.st - 0.4) / D, 0, 1), top = this.cam.y - 34, a = this.level.arena, tx = clamp(s.x - VW / 2, a ? a[0] : 0, (a ? a[1] : this.level.W) - VW), ty = clamp(s.y - VH * this.cam.anchorY, 0, this.level.H - VH);
    this.cam.fx += (tx - this.cam.fx) * 5 * dt; this.cam.fy += (ty - this.cam.fy) * 5 * dt; this.cam.look = 0;
    c.x = s.x + Math.sin(this.st * 3) * 3 * (1 - u); c.y = lerp(top, s.y - 15, easeOut(u));
    if (this.st > 0.4 && Math.floor(this.st * 6) !== this.fl) { this.fl = Math.floor(this.st * 6); if (!this.level.hand) this.sound.wings(0.4); }
    if (u >= 1) { this.state = 'play'; this.st = 0; c.state = 'free'; c.vy = 30; c.onGround = false; c.bonkT = 0.6; c.invul = 1.6; c.plat = null; this.leave = { x: c.x, y: c.y - 26, t: 0 }; if (!this.level.hand) this.sound.coo(0.8); }
  }
  boxed(dt, inp) {
    const c = this.cat, b = this.box, t = this.st;
    if (t < 0.3) { const u = t / 0.3; c.x = lerp(this.bx, b.x, u); c.y = lerp(this.by, b.y - 5, u) - Math.sin(u * Math.PI) * 20; c.scriptPose = u < 0.5 ? 'jump' : 'fall'; }
    else {
      if (!b.sat) { b.sat = true; b.wob = 0.5; this.sound.cardboard(); this.sq.hit(1.2, 0.78); this.sprite.name = 'sit'; const q = this.save.lv(this.level.id).boxes; if (!q.includes(b.id)) q.push(b.id); this.found = q.length; this.save.write(); this.boxHud = 4; b.st = 'done'; this.sound.band.jingle(song('j_box'), { duck: 0.35 }); }
      c.x = b.x; c.y = b.y - 5; c.scriptPose = 'sit'; c.face = 1; this.setFace({ eyes: t < 0.75 ? 'open' : t < 0.95 ? 'side' : 'happy' }, 0.2);
      const k = Math.floor((t - 0.9) / 0.42); if (k >= 0 && k !== this.bk && k < 4) { this.bk = k; this.parts.heart(b.x + (k % 2 ? 9 : -8), b.y - 28, K.nose, BASE.ink); this.sound.purr(0.5, 1); }
      if (t > 2.7 || (t > 1.2 && inp.jumpPressed)) { this.state = 'play'; this.st = 0; this.bk = -1; c.state = 'free'; c.vy = -200; c.vx = 0; c.held = true; c.onGround = false; c.plat = null; c.grabCd = 0.2; this.sound.hop(false); this.sound.cardboard(); b.wob = 0.3; this.setFace(null, 0); }
    }
  }

  // ------------------------------------------------------------------ one frame
  render(g, { noHero = false } = {}) {
    const S = this.scr, c = this.cat, ui = !this.shell || this.shell.ui; g.imageSmoothingEnabled = false;
    if (S && S.id === 'map' || S && S.full) { S.draw(g, ui); this.wipe.draw(g, VW / 2, VH / 2); return; }
    const cx = this.cam.x + this.cam.sx, cy = this.cam.y + this.cam.sy, L = this.level, C = this.C;
    L.drawFar(g, cx, cy, this); L.drawBack(g, cx, cy, this);
    for (const l of this.litter) { g.fillStyle = l.k === 'can' ? C.zinc2 : C.leaf2; g.fillRect(l.x - 4 - cx, l.y - 2 - cy, 8, 2); g.fillStyle = l.k === 'can' ? C.zinc0 : C.flower; g.fillRect(l.x - 2 - cx, l.y - 3 - cy, 2, 1); g.fillRect(l.x + 2 - cx, l.y - 3 - cy, 2, 1); }
    g.save(); g.translate(0, -cy); this.parts.draw(g, cx, 'back'); g.restore();
    for (const b of L.boxes) b.drawBack(g, cx, cy);
    for (const o of this.things) if (!o.drawFront && !o.late) o.draw(g, cx, cy, this);
    if (this.state === 'carry' || this.leave) this.porters(g, cx, cy);
    if (!noHero && !this.gone) {
      const im = this.sprite.compose({ over: this.overFace, pale: c.invul > 0 && c.bonkT <= 0 && this.state === 'play' && Math.floor(this.t * 10) % 2 === 1 });
      const clip = this.state === 'box' && this.st > 0.3; if (clip) { g.save(); g.beginPath(); g.rect(0, 0, VW, this.box.y - 6 - cy); g.clip(); }
      drawPosed(g, im, c.x - cx, c.y - cy, AX, AY, c.face, this.sq);
      if (clip) g.restore();
    }
    for (const o of this.things) if (o.late) o.draw(g, cx, cy, this);
    for (const b of L.boxes) { b.drawFront(g, cx, cy); if (this.box === b && this.state === 'box' && this.st > 0.55 && !noHero) for (const q of [-7, 3]) { const x = b.x + q + b.at(1) - cx, y = b.y - 15 - cy; g.fillStyle = BASE.ink; g.fillRect(x - 1, y - 1, 6, 5); g.fillStyle = K.cream; g.fillRect(x, y, 4, 3); g.fillStyle = K.creamSh; g.fillRect(x + 1, y + 2, 1, 1); g.fillRect(x + 3, y + 2, 1, 1); } }
    L.drawFront(g, cx, cy, this);
    g.save(); g.translate(0, -cy); this.parts.draw(g, cx, 'front'); g.restore();
    L.drawNear(g, cx, cy, this);
    if (ui) this.ui(g);
    this.wipe.draw(g, c.x - cx, c.y - 10 - cy);
  }
  /** The cat somewhere that is not a level: on the map, in the credits. */
  drawCatAt(g, x, y, face, pose, t, over = null) { const m = this.mini, n = this.t; m.sim(Math.min(0.05, Math.max(0, n - (this.mt || n))), pose, t, 0, 0); this.mt = n; drawPosed(g, m.compose({ over }), x, y, AX, AY, face, this.sq1); }
  porters(g, cx, cy) { // the two pigeons who carry the cat
    const c = this.cat, art = this.porter; if (this.level.hand) { if (this.state === 'carry') { if (this.st >= 0.4) this.level.hand(g, c.x - cx + c.face, c.y - 14 - cy, false); } else { this.leave.t += 1 / 60; this.level.hand(g, this.leave.x - cx, this.leave.y + 12 - this.leave.t * 150 - cy, true); if (this.leave.t > 1.2) this.leave = null; } return; } let x = c.x, y = c.y - 31;
    if (this.state !== 'carry') { const l = this.leave; l.t += 1 / 60; x = l.x; y = l.y - l.t * 90 - 6; if (l.t > 1.4) { this.leave = null; return; } } else if (this.st < 0.4) return;
    const f = art[Math.floor(this.t * 15) % 2 ? 'up' : 'down'], o = this.leave ? 10 + this.leave.t * 60 : 7;
    g.drawImage(f.l, Math.round(x + o - 4) - cx, Math.round(y - 3) - cy); g.drawImage(f.r, Math.round(x - o - 6) - cx, Math.round(y - 3) - cy);
  }
  ui(g) {
    if (this.state !== 'title') {
      if (this.state === 'play') this.uiHints(g);
      if (this.hud > 0 || (this.boss && this.boss.live)) collar(g, this.boss && this.boss.live ? 1 : Math.min(1, this.hud * 2.5), this);
      if (this.boss && (this.boss.live || this.boss.hurtT > 0)) bossBar(g, this.boss, this.t);
      if (this.boxHud > 0) { const y = Math.round(8 - 24 * easeInOut(clamp(1 - this.boxHud * 2, 0, 1))), q = this.save.lv(this.level.id).boxes; for (let i = 0; i < 3; i++) boxIcon(g, VW - 22 - i * 18, y, q.includes(2 - i), this.C); }
      this.card(g);
    }
    if (this.scr) this.scr.draw(g);
  }
  /** Where we are: it slides past while the cat is already moving. */
  card(g) {
    const t = this.cardT ?? 9; if (t > 2.7 || this.state === 'paused') return; const u = t < 0.45 ? 1 - easeOut(t / 0.45) : t > 2.2 ? -easeInOut((t - 2.2) / 0.5) : 0, x = Math.round(VW / 2 + u * 300), y = 34;
    g.fillStyle = BASE.ink; g.fillRect(0, y - 6, VW, 33); g.fillStyle = K.collar; g.fillRect(0, y - 6, VW, 1); g.fillRect(0, y + 26, VW, 1); drawDisplay(g, big(this.level.name, 1), x, y + 1); text(g, 'NUMBER ' + this.level.id + ' OF 5', VW / 2 - Math.round(u * 300), y + 17, BASE.uiDim);
  }
  /** No words: a key, where it helps, until it has been used once. */
  uiHints(g) {
    const c = this.cat;
    for (const h of this.level.hints || []) {
      if (this.used[h.id] || Math.abs(c.x - h.x()) > h.r || Math.abs(c.y - h.y) > (h.ry || 70)) continue; if (h.done(this)) { this.used[h.id] = true; continue; }
      const want = h.keys(this); if (this.asked) this.asked.push(...want.map((q) => KEYOF[q])); const caps = want.map((q) => cap(q, this.device)), w = caps.reduce((a, q) => a + q.width + 1, -1); let x = Math.round(h.x() - this.cam.x - w / 2); const y = Math.round(h.y - this.cam.y) + (Math.floor(this.t * 2.4) % 2);
      for (const q of caps) { g.drawImage(q, x, y); x += q.width + 1; }
    }
  }

  // ------------------------------------------------------------------ for the tools
  info() {
    const c = this.cat, L = this.level, b = this.boss;
    return { state: this.scr ? this.scr.id : this.state, level: L.id, x: +c.x.toFixed(2), y: +c.y.toFixed(2), vx: +c.vx.toFixed(1), vy: +c.vy.toFixed(1), onGround: c.onGround, plat: c.plat ? c.plat.kind : null, anim: c.anim, mode: c.state, face: c.face, bells: this.bells, boxes: this.found, boss: b ? b.hp + ' ' + b.st : null, time: +this.time.toFixed(1), done: !!this.scr && this.scr.id === 'clear', rcam: this.cam.x, rcamY: this.cam.y };
  }
  warp(x, y = null) { const c = this.cat, L = this.level; if (y === null) { y = this.meta.level.groundAt(x); y = y > 1e8 ? 100 : y; } c.x = x; c.y = y - 2; c.vx = c.vy = 0; c.set('free'); c.onGround = false; c.plat = null; this.cam.snap(x); this.cam.fy = clamp(c.y - VH * this.cam.anchorY, 0, L.H - VH); }
}
const GO = 'none:30;start;none:12;start;none:90';
export const SHOTS = [{ name: '1-title', steps: 'none:150', title: true }], ROUTE = GO + ';none:30';
export { GO };
