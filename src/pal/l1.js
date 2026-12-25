// Level 1, the empty house at eight in the morning. Low lemon sun through bare windows onto mint, rose and pale
// blue wallpaper; the floors are plum, the trim is white with lilac shade. The cat owns orange: no honey wood here.
import { CAT, BASE, HERO as H, HERO_WORN } from './common.js';
import { L2 } from './l2.js';
const keep = (...k) => Object.fromEntries(k.map((n) => [n, L2[n]]));
export const L1 = {
  ...keep('wall0', 'wall1', 'wall2', 'wall3', 'wall4', 'card0', 'card1', 'card2', 'card3', 'tape', 'pig0', 'pig1', 'pig2', 'pig3', 'neck', 'neck2', 'beak', 'foot', 'eyeP', 'fish0', 'fish1', 'fish2', 'wood0', 'wood1', 'wood2', 'wood3', 'zinc0', 'zinc1', 'zinc2', 'zinc3', 'zinc4', 'leaf0', 'leaf1', 'leaf2', 'leaf3', 'leaf4', 'flower', 'flower0', 'potLem', 'potLem2', 'potTeal', 'potTeal2', 'tile0', 'tile1', 'tile2', 'tile3', 'tile4', 'cloudLit', 'cloudSh', 'cloud', 'truck', 'truck2'),
  sky0: '#5fb8ea', sky1: '#86cdee', sky2: '#aee0ee', sky3: '#d2efe4', sky4: '#f1f8d0', far0: '#c3e4e6', far1: '#9dcfdc', far2: '#7fb7d3', tree0: '#c4e88a', tree1: '#8fcf83', tree2: '#5fae8a', tree3: '#3f8590',
  mint0: '#e4fae0', mint1: '#c2ecd0', mint2: '#93d1bd', mint3: '#62a7a8', mint4: '#41758f',
  lem0: '#fffbd6', lem1: '#f8f0ae', lem2: '#d3d190', lem3: '#9fa57c', lem4: '#548878',
  rose0: '#ffeaf2', rose1: '#fbcfe2', rose2: '#d9a0cb', rose3: '#a273b0', rose4: '#6f5092',
  blue0: '#e2f1ff', blue1: '#bcdafb', blue2: '#8fb4ec', blue3: '#6488cf', blue4: '#475fa6',
  aqua0: '#e0fbf8', aqua1: '#b5ecec', aqua2: '#7fcbd8', aqua3: '#4f9cbc', aqua4: '#386d98',
  plum0: '#f0c9d8', plum1: '#d3a0be', plum2: '#aa76a3', plum3: '#7d5188', plum4: '#54366a',
  curt0: '#ffb3cd', curt1: '#ee6c9d', curt2: '#c04386', curt3: '#85306f',
  tin0: '#d5f7ef', tin1: '#8fe0d6', tin2: '#4fb5bb', tin3: '#31809c', tin4: '#284f79', tinR: '#e8508c', tinR2: '#a83278', brass0: '#fff3a0', brass1: '#e9cf52', brass2: '#a99a45', glow: '#fff9a8',
  water0: '#d8f8ff', water1: '#8fdcf2', water2: '#54b4e0', duck: '#fff06a', duck2: '#d3cb52', duckB: '#ee5f8f',
};
export const PAL = { ...BASE, ...CAT, ...L1 };
export const HERO = H, SHARED = HERO_WORN, ALLOW = [];
export const RAMPS = {};
for (const k of ['mint', 'lem', 'rose', 'blue', 'aqua', 'plum', 'wall', 'tile', 'zinc']) RAMPS[k] = [0, 1, 2, 3, 4].map((i) => PAL[k + i]);
RAMPS.curt = [0, 1, 2, 3].map((i) => PAL['curt' + i]); RAMPS.tin = [0, 1, 2, 3, 4].map((i) => PAL['tin' + i]);
