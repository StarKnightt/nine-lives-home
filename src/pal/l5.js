// Level 5, lamplight: a new street at the end of a warm day. The sky goes from cornflower to rose, every window is lemon,
// the shade is plum and the hedges are bottle green. Nothing here is amber or gold: the cat keeps the orange to the very end.
import { CAT, BASE, HERO as H, HERO_WORN } from './common.js';
import { L2 } from './l2.js';
import { L3 } from './l3.js';
const keep = (o, ...k) => Object.fromEntries(k.map((n) => [n, o[n]]));
export const L5 = {
  ...keep(L2, 'wall0', 'wall1', 'wall2', 'wall3', 'wall4', 'card0', 'card1', 'card2', 'card3', 'tape', 'pig0', 'pig1', 'pig2', 'pig3', 'neck', 'neck2', 'beak', 'foot', 'eyeP', 'fish0', 'fish1', 'fish2', 'wood0', 'wood1', 'wood2', 'wood3', 'zinc0', 'zinc1', 'zinc2', 'zinc3', 'zinc4', 'leaf0', 'leaf1', 'leaf2', 'leaf3', 'leaf4', 'flower', 'flower0', 'potLem', 'potLem2', 'potTeal', 'potTeal2', 'cloth0', 'clothSh', 'clothMint', 'clothMint2', 'clothLem', 'clothLem2', 'clothMag', 'clothMag2', 'clothVio', 'clothVio2', 'clothSky', 'clothSky2', 'truck', 'truck2'),
  ...keep(L3, 'mag0', 'mag1', 'mag2', 'mag3', 'sun0', 'sun1', 'sun2', 'sun3', 'cv0', 'cv1', 'cv2', 'skin0', 'skin1', 'skin2', 'dark0', 'dark1', 'dark2'),
  sky0: '#7a9cec', sky1: '#a3a4f0', sky2: '#d2aeea', sky3: '#f7bfda', sky4: '#ffe2d2', sunny: '#fffbdc', cloudLit: '#ffeef0', cloud: '#f4c8e2', cloudSh: '#b9a0e4',
  // the town behind, nearly sky, then the backs of the next street
  far0: '#e6b8e2', far1: '#c9a2e2', far2: '#a98fdc', far3: '#8b7ccf', lit: '#fff3b4',
  bk0: '#a48ad6', bk1: '#8270c4', bk2: '#6759ac', bk3: '#4f4892', bk4: '#403b7a',
  // four house fronts: rose, butter, sea, bluebell
  ros0: '#ffdfe8', ros1: '#fbb8cf', ros2: '#d98cbd', ros3: '#a567a8', ros4: '#744a8e',
  but0: '#fffbd6', but1: '#f6ecb0', but2: '#d6c1a8', but3: '#a58bac', but4: '#74619c',
  sea0: '#dcfae4', sea1: '#a9e6cf', sea2: '#72c0c0', sea3: '#4b8fae', sea4: '#3b6592',
  blu0: '#dcecff', blu1: '#aec8fb', blu2: '#8a90e6', blu3: '#6a68c2', blu4: '#4f4b98',
  // roofs and paving
  slo0: '#d8b6f0', slo1: '#9c84d8', slo2: '#7561b8', slo3: '#554790',
  str0: '#ffe6ee', str1: '#e6bfe0', str2: '#b995cf', str3: '#8b72b6', str4: '#645696', str5: '#4a4279',
  win0: '#fffbd0', win1: '#ffec80', win2: '#cfc96a', win3: '#7f9a78',
  hed0: '#cdef92', hed1: '#88d183', hed2: '#46a582', hed3: '#2b7a7e', hed4: '#28546f',
  wat0: '#e4f8ff', wat1: '#a6dcf6', wat2: '#6fb0ea', wat3: '#5180cc',
  dog0: '#fffaff', dog1: '#dccff6', dog2: '#a996e0', dog3: '#7664b8', dog4: '#4f4488',
  // the new room
  pap0: '#eefadb', pap1: '#c8ecc8', pap2: '#93cab8', pap3: '#6596a8', pla0: '#fff1ea', pla1: '#efd2de', pla2: '#c5a2cc', pla3: '#9577b4',
  // the machine
  vac0: '#a8d0ff', vac1: '#6284f0', vac2: '#4b4cc0', vac3: '#393690', vac4: '#2e2968', shd: '#4a3f8e', shl: '#c98fd6',
};
export const PAL = { ...BASE, ...CAT, ...L5 };
export const HERO = H, SHARED = HERO_WORN, ALLOW = [];
const R = (k, n) => Array.from({ length: n }, (_, i) => PAL[k + i]);
export const RAMPS = { bk: R('bk', 5), ros: R('ros', 5), but: R('but', 5), sea: R('sea', 5), blu: R('blu', 5), slo: R('slo', 4), str: R('str', 6), win: R('win', 4), hed: R('hed', 5), wat: R('wat', 4), dog: R('dog', 5), pap: R('pap', 4), pla: R('pla', 4), vac: R('vac', 5) };
