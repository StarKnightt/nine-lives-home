// Level 3, the fish market at ten: an iron hall with a glass roof. Emerald iron, ice blue light, striped canvas in
// raspberry, lemon and ultramarine, wet tiles that hold it all upside down. No orange fish: the cat is the only orange thing.
import { CAT, BASE, HERO as H, HERO_WORN } from './common.js';
import { L2 } from './l2.js';
const keep = (...k) => Object.fromEntries(k.map((n) => [n, L2[n]]));
export const L3 = {
  ...keep('wall0', 'wall1', 'wall2', 'wall3', 'wall4', 'card0', 'card1', 'card2', 'card3', 'tape', 'pig0', 'pig1', 'pig2', 'pig3', 'neck', 'neck2', 'beak', 'foot', 'eyeP', 'fish0', 'fish1', 'fish2', 'wood0', 'wood1', 'wood2', 'wood3', 'zinc0', 'zinc1', 'zinc2', 'zinc3', 'zinc4', 'leaf0', 'leaf1', 'leaf2', 'leaf3', 'leaf4', 'flower', 'flower0', 'potLem', 'potLem2', 'potTeal', 'potTeal2', 'cloudLit', 'cloudSh', 'cloud', 'truck', 'truck2'),
  sky0: '#6cc4f0', sky1: '#93d6f3', sky2: '#bbe7f6', sky3: '#ddf5f6',
  // the hall behind: ice blue into lilac, nearly air
  hall0: '#e8f6fb', hall1: '#cbe4f6', hall2: '#a9c9ee', hall3: '#86a7e0', hall4: '#6584cb', hall5: '#4b63ad',
  hMag: '#dba6d8', hLem: '#e6ecc0', hTeal: '#96d6d6',
  // emerald iron
  iron0: '#c4f7da', iron1: '#74dcae', iron2: '#35b08f', iron3: '#1f8080', iron4: '#1f5a6c',
  // canvas
  mag0: '#ff9fc9', mag1: '#ee4f96', mag2: '#b8337f', mag3: '#7d2467', sun0: '#fffbc2', sun1: '#ffee63', sun2: '#d5c852', sun3: '#7d9a62', ult0: '#9ccbff', ult1: '#5577ea', ult2: '#3a53b8', ult3: '#2c3a85', cv0: '#fffef6', cv1: '#d9e8f6', cv2: '#aeb2e3',
  // wet tiles
  flo0: '#d6f6ee', flo1: '#a3e0da', flo2: '#6fbfca', flo3: '#4791b3', flo4: '#346795', flo5: '#2c4577',
  ice0: '#f6feff', ice1: '#cdf0fb', ice2: '#96d4ee', ice3: '#5fa6d8',
  red0: '#ff8fae', red1: '#e63e74', red2: '#ab2768', red3: '#6f1f55', oct0: '#d9b6ff', oct1: '#a377ea', oct2: '#7450bd', oct3: '#4c3787',
  // people: rosy and plum, never sandy
  skin0: '#ffdcdc', skin1: '#eeb0b8', skin2: '#c07f97', dark0: '#a86a86', dark1: '#7f4b72', dark2: '#583560',
};
export const PAL = { ...BASE, ...CAT, ...L3 };
export const HERO = H, SHARED = HERO_WORN, ALLOW = [];
const R = (k, n) => Array.from({ length: n }, (_, i) => PAL[k + i]);
export const RAMPS = { hall: R('hall', 6), iron: R('iron', 5), mag: R('mag', 4), sun: R('sun', 4), ult: R('ult', 4), cv: R('cv', 3), flo: R('flo', 6), ice: R('ice', 4), red: R('red', 4), oct: R('oct', 4), wall: R('wall', 5) };
