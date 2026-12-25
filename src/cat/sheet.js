// Every drawing of the cat on one sheet, straight from the sprite the game uses (tools/poses.mjs reads it).
import { Pix } from 'kit/pix.js';
import { CatSprite, POSES, SW, SH } from './sprite.js';
export const SHEET = [
  ['idle', [0, 1.4]], ['look', [0.1, 0.5]], ['walk', [0, 1, 2, 3, 4, 5, 6, 7].map((v) => (v + 0.1) / 8 / 1.9)], ['run', [0, 1 / 15, 2 / 15, 3 / 15, 4 / 15, 5 / 15].map((v) => v + 0.01)],
  ['skid', [0]], ['slide', [0]], ['stalk', [0, 0.19, 0.37, 0.56]], ['crouch', [0]], ['wiggle', [0.09, 0.24]], ['jump', [0]], ['apex', [0]], ['fall', [0]], ['land', [0]],
  ['pounce', [0]], ['swat0', [0]], ['swat1', [0]], ['swat2', [0]], ['squeeze', [0.15, 0.47]], ['climb', [0, 0.12]], ['dangle', [0.2]], ['scramble', [0, 0.06]],
  ['meow', [0]], ['sit', [0]], ['wash', [0.1, 0.25, 1.5]], ['loaf', [0]], ['sleep', [0]], ['offended', [0.3]], ['bonk', [0]], ['carried', [0]],
];
export function catSheet(cols = 8, W = 60, H = 54, bg = '#9fd0ea', only = []) {
  const cells = SHEET.filter(([n]) => !only.length || only.includes(n)).flatMap(([n, ts]) => ts.map((t) => [n, t])), rows = Math.ceil(cells.length / cols);
  const out = new Pix(cols * W, rows * H); out.rect(0, 0, out.w, out.h, bg);
  cells.forEach(([n, t], i) => {
    const s = new CatSprite(); s.name = n; s.t = t; s.blink = 9; s.ear = 9; s.settle();
    s.compose(); out.blit({ w: SW, h: SH, d: s.px.d }, (i % cols) * W + (W >> 1) - 31, Math.floor(i / cols) * H + H - 11 - 46);
  });
  return { w: out.w, h: out.h, d: Array.from(new Uint8Array(out.d.buffer)), names: cells.map((c) => c[0]) };
}
