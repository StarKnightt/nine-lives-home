// What the game remembers. The page may forbid storage, lose it, or hold somebody else's rubbish: the game never minds.
const KEY = 'nine-lives-home', fresh = () => ({ v: 2, opt: { music: 8, sfx: 8, shake: 1 }, lv: {}, last: 0, ended: false, used: {} });
const int = (v, a, b, d) => (Number.isFinite(+v) ? Math.max(a, Math.min(b, Math.round(+v))) : d);
export class Save {
  constructor() { this.d = fresh(); this.ok = true; try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && raw.v === 2) this.take(raw); } catch { this.ok = false; } }
  take(r) { // only what we understand, one field at a time
    const o = r.opt || {}; this.d.opt = { music: int(o.music, 0, 10, 8), sfx: int(o.sfx, 0, 10, 8), shake: o.shake === 0 ? 0 : 1 }; this.d.last = int(r.last, 0, 5, 0); this.d.ended = !!r.ended; if (r.used && typeof r.used === 'object') this.d.used = { ...r.used };
    for (let n = 1; n <= 5; n++) { const q = r.lv && r.lv[n]; if (q && typeof q === 'object') this.d.lv[n] = { done: !!q.done, best: Number.isFinite(q.best) ? q.best : 0, bells: int(q.bells, 0, 9, 0), boxes: Array.isArray(q.boxes) ? [...new Set(q.boxes.filter((x) => x === 0 || x === 1 || x === 2))] : [], check: int(q.check, 0, 9, 0), ct: Number.isFinite(q.ct) && q.ct > 0 ? q.ct : 0, co: int(q.co, 0, 99, 0) }; }
  }
  write() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); this.ok = true; } catch { this.ok = false; } }
  lv(n) { return this.d.lv[n] || (this.d.lv[n] = { done: false, best: 0, bells: 0, boxes: [], check: 0 }); }
  has(n) { return !!(this.d.lv[n] && this.d.lv[n].done); }
  get started() { return this.d.last > 0; }
  /** The furthest place the cat may go. */
  get open() { let n = Math.max(1, this.d.last); for (let i = 1; i <= 5; i++) if (this.has(i)) n = Math.max(n, Math.min(5, i + 1)); return n; }
  get boxes() { let n = 0; for (const k in this.d.lv) n += this.d.lv[k].boxes.length; return n; }
  restart() { const o = this.d.opt; this.d = fresh(); this.d.opt = o; this.write(); }
  clear(n, time, bells) { const q = this.lv(n), news = { time: !q.best || time < q.best, bells: bells > q.bells }; q.done = true; if (news.time) q.best = time; q.bells = Math.max(q.bells, bells); q.check = q.ct = q.co = 0; this.d.last = Math.max(this.d.last, Math.min(5, n + 1)); this.write(); return news; }
}
export const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
