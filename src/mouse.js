// Whose mouse is it? While the cat runs it belongs to the game: not in the picture, not able to wander off to another window.
// In every menu, and whenever anything at all is wrong, it belongs to the person. The rules, in order:
//   1. never keep it: a menu, Esc, another window, a hidden page, an error or a stopped game all let go at once;
//   2. take it back without a fight: Chrome says no for a second and a quarter after Esc, and wants a fresh key or click,
//      so a refusal is not an answer: ask again on the next key, the next click and in between, quietly;
//   3. where the browser will not lend it at all, at least do not draw it over the picture.
export class MouseKeeper {
  constructor(el, lost) {
    Object.assign(this, { el, lost, want: false, had: false, asking: false, next: 0, lostAt: -1e9, seen: performance.now() });
    document.addEventListener('pointerlockchange', () => { const has = this.has; if (this.had && !has) { this.had = false; if (this.want) { this.lostAt = performance.now(); this.show(true); this.lost(); } return; } this.had = has; if (has && !this.want) this.free(); });
    for (const k of ['keydown', 'pointerdown', 'pointerup', 'click']) addEventListener(k, (e) => { if (e.pointerType !== 'touch' && e.code !== 'Escape') setTimeout(() => this.ask(true), 0); });
    addEventListener('blur', () => { if (this.want) { this.show(true); this.free(); this.lost(); } });
    for (const k of ['pagehide', 'error', 'unhandledrejection']) addEventListener(k, () => { this.free(); this.show(true); });
    setInterval(() => { if (performance.now() - this.seen > 1500 && (this.has || this.want)) { this.want = false; this.free(); this.show(true); } }, 500); // the game has stopped: nobody is left without a mouse
  }
  get has() { return document.pointerLockElement === this.el; }
  /** Every step: is the cat being played right now? */
  set(want, hide = want) {
    this.seen = performance.now(); if (this.hidden !== hide) this.show(!hide);
    if (want !== this.want) { this.want = want; if (want) this.ask(true); else this.free(); } else if (want && !this.has) this.ask();
  }
  show(v) { this.hidden = !v; document.documentElement.classList.toggle('playing', !v); }
  free() { if (this.has) try { document.exitPointerLock(); } catch { /* it is free already */ } }
  ask(now = false) {
    const t = performance.now(), u = navigator.userActivation; if (!this.want || this.has || this.asking || !this.el.requestPointerLock || (!now && t < this.next) || !document.hasFocus() || (u && !u.isActive)) return;
    this.asking = true; this.next = t + 140; const done = () => { this.asking = false; };
    try { const p = this.el.requestPointerLock(); if (p && p.then) p.then(done, done); else setTimeout(done, 120); } catch { done(); }
  }
}
