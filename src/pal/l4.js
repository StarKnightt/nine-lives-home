// Level 4, the ten to six: a blue train through ripe fields late in the afternoon. The light is lemon, the shade is violet,
// the train is the coolest thing in the picture. Wheat stays on the green side of gold, so the cat is still the only orange.
import { CAT, BASE, HERO as H, HERO_WORN } from './common.js';
import { L2 } from './l2.js';
import { L3 } from './l3.js';
const keep = (o, ...k) => Object.fromEntries(k.map((n) => [n, o[n]]));
export const L4 = {
  ...keep(L2, 'wall0', 'wall1', 'wall2', 'wall3', 'wall4', 'card0', 'card1', 'card2', 'card3', 'tape', 'pig0', 'pig1', 'pig2', 'pig3', 'neck', 'neck2', 'beak', 'foot', 'eyeP', 'fish0', 'fish1', 'fish2', 'wood0', 'wood1', 'wood2', 'wood3', 'zinc0', 'zinc1', 'zinc2', 'zinc3', 'zinc4', 'leaf0', 'leaf1', 'leaf2', 'leaf3', 'leaf4', 'flower', 'flower0', 'potLem', 'potLem2', 'potTeal', 'potTeal2', 'mint0', 'mint1', 'mint2', 'mint3', 'cloth0', 'clothSh', 'clothMint', 'clothMint2', 'clothLem', 'clothLem2', 'clothMag', 'clothMag2', 'clothVio', 'clothVio2', 'clothSky', 'clothSky2', 'truck', 'truck2'),
  ...keep(L3, 'mag0', 'mag1', 'mag2', 'mag3', 'sun0', 'sun1', 'sun2', 'sun3', 'cv0', 'cv1', 'cv2', 'skin0', 'skin1', 'skin2', 'dark0', 'dark1', 'dark2'),
  // late sky: aqua overhead, lemon where the land begins
  sky0: '#74bfd8', sky1: '#a9dcd2', sky2: '#dcecb6', sky3: '#f7efa0', sky4: '#ffe98c', sunny: '#fffcd6', cloudLit: '#fffde4', cloud: '#fbe3cc', cloudSh: '#e2b4d8',
  // mountains, almost sky
  mt1: '#f0cfdc', mt2: '#c3b2e6', mtS: '#ffe6e4',
  // hills: lilac, their lit side rose
  hil0: '#f0c9e2', hil1: '#cdaee6', hil2: '#a994da', hil3: '#8778c6',
  // fields: wheat, clover, lavender, a strip of poppies
  whe0: '#fdf49a', whe1: '#ecdf62', whe2: '#c2c04e', whe3: '#8aa054', gra0: '#cdea82', gra1: '#97cf66', gra2: '#5fae66', gra3: '#3c8a6c', gra4: '#2d6670', lav0: '#e0c1f6', lav1: '#b48ce4', lav2: '#8763c4', pop0: '#ff8fb6', pop1: '#df4c8c',
  // the train
  tr0: '#a8d6ff', tr1: '#4f80f2', tr2: '#3459c4', tr3: '#2b3c8e', tr4: '#2a2863', rf0: '#fffbd8', rf1: '#eee0b6', rf2: '#c2a8d2', rf3: '#8a76b8', gla0: '#fff6b0', gla1: '#bfe6e4', gla2: '#7db4dc', gla3: '#4a78c0',
  // the express
  ex0: '#dcfbd8', ex1: '#5fd0a0', ex2: '#2f9a8c', ex3: '#226478',
  // the tunnel, violet, never black
  tun0: '#d8c4f8', tun1: '#a992e4', tun2: '#7a6eca', tun3: '#5456a8', tun4: '#3c4484', sto0: '#ece2fb', sto1: '#c9b6ea', sto2: '#9d86cc',
  // ballast
  bal0: '#dccbe6', bal1: '#b29fce', bal2: '#8976b0', rail0: '#fdf6cc', rail1: '#7e8fd6',
  duc0: '#fffef0', duc1: '#e6e2f8', duc2: '#b8b0e4', bill: '#ffe24a',
};
export const PAL = { ...BASE, ...CAT, ...L4 };
export const HERO = H, SHARED = HERO_WORN, ALLOW = [];
const R = (k, n) => Array.from({ length: n }, (_, i) => PAL[k + i]);
export const RAMPS = { hil: R('hil', 4), whe: R('whe', 4), gra: R('gra', 5), lav: R('lav', 3), tr: R('tr', 5), rf: R('rf', 4), gla: R('gla', 4), ex: R('ex', 4), tun: R('tun', 5), zinc: R('zinc', 5), wood: R('wood', 4) };
