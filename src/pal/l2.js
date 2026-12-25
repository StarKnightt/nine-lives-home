// Level 2, the rooftops at noon. A high white sun: sky from azure to a bleached horizon, whitewashed walls
// with lilac shadows, rose and verdigris roofs, washing in clear flat colours. The cat owns orange, so the
// tiles go to raspberry rose, the wood to mauve, the pots to lemon and teal, and nothing here is terracotta.
import { CAT, BASE, HERO as H, HERO_WORN } from './common.js';
export const L2 = {
  sky0: '#3f9ae9', sky1: '#5eadee', sky2: '#7fc0f1', sky3: '#a0d0f3', sky4: '#c0e0f4', sky5: '#dceff2',
  cloudLit: '#fdfefc', cloud: '#e6f1fa', cloudSh: '#c3dbf3',
  // the hill town, almost sky
  far0: '#d7eaf6', far1: '#bdd8f0', far2: '#a3c5e9', farRoof: '#c4c4ec', farRoof2: '#abb0e2', farDome: '#a6dbe0',
  // the viaduct and its trees
  band0: '#bfd3f2', band1: '#9db8ea', band2: '#839fdd', bandTree: '#86c6bf', bandTree2: '#68aab2',
  // middle roofs
  mid0: '#ccd4f8', mid1: '#a4b0ec', midRoof0: '#d593c4', midRoof1: '#b073b4', midWin: '#7482d0', midDome0: '#8bd9cc', midDome1: '#5fb3b8',
  // the back row: cool and dark
  back0: '#8492de', back1: '#6b78cb', backRoof0: '#8d62b4', backRoof1: '#70499b', backWin: '#4b559f', backLit: '#a9b4f2', haze: '#b4c2f3',
  // whitewash and its pastel neighbours, lilac in the shade
  wall0: '#fffdf6', wall1: '#ece6fa', wall2: '#c9c1ee', wall3: '#918dd5', wall4: '#5f5fb0',
  mint0: '#dcf7e2', mint1: '#b4e6cf', mint2: '#83c3c0', mint3: '#5b93a8',
  lem0: '#fff9c4', lem1: '#f3eba0', lem2: '#c3c188', lem3: '#8f9163',
  pink0: '#ffe3ee', pink1: '#f9c1da', pink2: '#cf90c4', pink3: '#9665a8',
  // rose tiles
  tile0: '#ffb3c4', tile1: '#f0819f', tile2: '#d05b88', tile3: '#a03d76', tile4: '#6f2b62',
  // verdigris and zinc
  zinc0: '#dcfaf0', zinc1: '#a2e6da', zinc2: '#66c3c5', zinc3: '#3d97ae', zinc4: '#2c6890',
  // mauve wood
  wood0: '#e2b7c4', wood1: '#ba869c', wood2: '#8b5b7e', wood3: '#603d66',
  shut0: '#4fc0c8', shut1: '#2f93ab', shut2: '#256a8d',
  glass0: '#cdeefa', glass1: '#7fbde6', glass2: '#4f8bcb',
  leaf0: '#d3ee7c', leaf1: '#93d265', leaf2: '#52a862', leaf3: '#2f7d66', leaf4: '#245a5e',
  flower: '#e8439b', flower0: '#ff8cc6', flower2: '#8f63e0',
  // the washing
  cloth0: '#fffef8', clothSh: '#d3d3f3', clothMint: '#8fe3bf', clothMint2: '#5fb9ab', clothLem: '#fff06a', clothLem2: '#cfc65c', clothMag: '#ea5fa6', clothMag2: '#b03f92', clothVio: '#9a86ec', clothVio2: '#6d5cc4', clothSky: '#8ccdf6', clothSky2: '#5a9fdc',
  potLem: '#ffee7a', potLem2: '#d2c156', potTeal: '#4cc3bd', potTeal2: '#2c8f9c',
  card0: '#eedcae', card1: '#cfba8b', card2: '#a3907a', card3: '#74637a', tape: '#f7f0cf',
  pig0: '#cde1f8', pig1: '#97a5e0', pig2: '#6675c0', pig3: '#4c4894', neck: '#4fbfa2', neck2: '#b06fd6', beak: '#ffe98a', foot: '#f07aa0', eyeP: '#ffe45a',
  fish0: '#e6f6ff', fish1: '#93c6ee', fish2: '#5688cf',
  truck: '#3fb6b4', truck2: '#2a7f95',
};
export const PAL = { ...BASE, ...CAT, ...L2 };
export const HERO = H;
export const SHARED = HERO_WORN;
export const ALLOW = [];
export const RAMPS = {
  wall: ['wall0', 'wall1', 'wall2', 'wall3', 'wall4'], tile: ['tile0', 'tile1', 'tile2', 'tile3', 'tile4'], zinc: ['zinc0', 'zinc1', 'zinc2', 'zinc3', 'zinc4'],
  wood: ['wood0', 'wood1', 'wood2', 'wood3'], leaf: ['leaf0', 'leaf1', 'leaf2', 'leaf3', 'leaf4'], card: ['card0', 'card1', 'card2', 'card3'], pig: ['pig0', 'pig1', 'pig2', 'pig3'],
};
for (const k in RAMPS) RAMPS[k] = RAMPS[k].map((n) => PAL[n]);
