// Three tunes that wanted to be the cat's. All eight bars, all a question and an answer. See music-check/.
import { sec } from './compose.js';

/** 1. The door handle: a blue-note climb and a leap, twice asked, once answered. */
export const HANDLE = {
  name: 'the door handle',
  A: sec(`D#5:1 E5:1 G5:2 C6:3 r:1 | A5:1 C6:1 A5:1 G5:1 E5:3 r:1 | D#5:1 E5:1 G5:2 A5:3 r:1 | G5:1 A5:1 G5:1 E5:1 D5:3 r:1 |
    D#5:1 E5:1 G5:2 C6:3 r:1 | D6:1 C6:1 A5:2 C6:3 r:1 | A5:1 G5:1 E5:1 C5:1 D5:2 E5:1 D5:1 | C5:4 r:4`, 'C | F C | Am D7 | G | C | F | C/G G7 | C',
  { ans: 'r:8 | r:4 r:1 G4:1 A4:1 B4:1 | C5:3 r:5 | r:4 r:1 B4:1 A4:1 G4:1 | E4:3 r:5 | r:4 r:1 F4:1 G4:1 A4:1 | G4:4 F4:4 | E4:2 G4:1 C5:1 E5:2 r:2' }),
  B: sec('A5:3 G5:1 F5:2 A5:2 | G5:3 F5:1 E5:4 | F5:3 E5:1 D5:2 F5:2 | E5:4 G5:4 | A5:3 B5:1 C6:2 A5:2 | B5:3 A5:1 G5:4 | A5:2 F#5:2 D5:2 A5:2 | G5:6 r:2', 'F | C/E | Dm | C | F | Em | D7 | G7',
  { ans: 'C5:4 A4:4 | r:4 r:1 C5:1 B4:1 A4:1 | A4:4 F4:4 | r:2 G4:1 A4:1 B4:2 C5:2 | C5:4 F4:4 | r:4 r:1 B4:1 A4:1 G4:1 | F#4:4 A4:4 | B4:2 A4:2 G4:2 F4:2' }),
};
/** 2. Tiptoe: minor, sly, on the front of its paws. */
export const TIPTOE = {
  name: 'tiptoe',
  A: sec('A4:1 C5:1 E5:2 D#5:1 E5:3 | D5:1 C5:1 A4:2 r:4 | D5:1 F5:1 A5:2 G#5:1 A5:3 | G5:1 F5:1 D5:2 r:4 | A4:1 C5:1 E5:2 D#5:1 E5:3 | G5:1 E5:1 C5:2 r:4 | F5:1 E5:1 D5:1 C5:1 B4:2 G#4:2 | A4:5 r:3', 'Am | Dm Am | Dm | G7 | Am | C | Dm E7 | Am',
    { ans: 'r:8 | r:4 E4:1 G4:1 A4:2 | r:8 | r:4 B4:1 A4:1 G4:2 | r:8 | r:4 E4:1 G4:1 C5:2 | A4:4 G#4:4 | r:3 E4:1 A4:2 r:2' }),
  B: sec('C6:3 B5:1 G5:4 | A5:3 G5:1 E5:4 | F5:2 A5:2 G5:2 E5:2 | D5:6 r:2 | C6:3 B5:1 G5:4 | A5:3 G5:1 E5:4 | F5:2 D5:2 E5:2 G#5:2 | A5:6 r:2', 'C | Am | F C | G | C | Am | Dm E7 | Am'),
};
/** 3. Lullaby for a box: one big step up, and slowly home again. */
export const LULLABY = {
  name: 'lullaby for a box',
  A: sec('C5:2 G5:4 E5:2 | F5:2 A5:4 G5:2 | E5:2 C6:4 B5:2 | A5:3 G5:1 D5:4 | C5:2 G5:4 E5:2 | F5:2 C6:4 A5:2 | G5:2 E5:2 F5:2 D5:2 | C5:6 r:2', 'C | F | C Em | D7 G | C | F | C G7 | C',
    { ans: 'E4:4 G4:4 | A4:4 C5:4 | G4:4 G4:4 | F#4:4 B4:4 | E4:4 G4:4 | A4:4 C5:4 | E4:4 B4:4 | E4:2 G4:2 C5:4' }),
  B: sec('A5:4 F5:4 | G5:4 E5:4 | F5:2 E5:2 D5:2 F5:2 | E5:6 r:2 | A5:4 C6:4 | B5:4 G5:4 | A5:2 G5:2 F#5:2 A5:2 | G5:6 r:2', 'F | C | Dm | C | F | Em | D7 | G'),
};
/** The same small band for all three, so only the tunes compete. */
export const audition = (T) => ({
  bpm: 116, swing: 0.2, low: 40, form: ['A', { k: 'A', harm: 'clar', second: 'vibes', arp: 'uke' }, { k: 'B', lead: 'flute', kit: 'soft', comp: 'vibes', compLine: 'half', harm: 'clar' }, { k: 'A', harm: 'clar', second: 'vibes', arp: 'uke', double: 'glock', crash: true }], sections: { A: T.A, B: T.B },
  play: { lead: 'clar', leadV: 0.17, bass: 'pizz', bassLine: 'walk', bassV: 0.26, comp: 'uke', compLine: 'off', compV: 0.05, kit: 'shuffle', kitV: 0.9, harmV: 0.08, secondV: 0.09, arpV: 0.022, pad: 'strings', padV: 0.012 },
});
