// Every song in the game. Each level has its own tune, key, tempo and band, and hides the cat's theme somewhere:
// in the break, in the bass, stretched over a railway line. Bosses take their level's song and put a cloud over it.
import { sec, move, broad, cut, glue, minor, compile } from './compose.js';
import { HANDLE, TIPTOE, LULLABY, audition } from './themes.js';
const T = HANDLE;

// ------------------------------------------------------------------ the title, and home
const TITLE = {
  bpm: 104, vol: 1.15, swing: 0.2, low: 40, mid: 62, reverb: 0.34, form: ['I', 'A', { k: 'B', lead: 'flute', harm: 'clar', kit: 'soft', arp: 'harp', arpV: 0.028 }, { k: 'A', harm: 'clar', second: 'vibes', double: 'glock' }], sections: { I: { ...cut(T.A, 0, 4), lead: 'kalimba', leadV: 0.13, comp: null, kit: 'none', bass: null, arp: null }, A: T.A, B: T.B },
  play: { lead: 'clar', leadV: 0.16, bass: 'pizz', bassLine: 'two', bassV: 0.24, comp: 'uke', compLine: 'off', compV: 0.055, kit: 'shuffle', kitV: 1.1, pad: 'strings', padV: 0.014, harmV: 0.075, secondV: 0.08, fill: 'soft', arp: 'kalimba', arpV: 0.018 },
};
// ------------------------------------------------------------------ 1. nobody home: morning in an empty house, G
const HOME_A = sec('D5:1 r:1 G5:1 r:1 B5:1 A5:1 G5:2 | E5:3 r:1 D5:3 r:1 | C5:1 r:1 E5:1 r:1 A5:1 G5:1 F#5:2 | D5:4 r:4 | D5:1 r:1 G5:1 r:1 B5:1 C6:1 D6:2 | B5:3 r:1 G5:3 r:1 | A5:2 F#5:1 D5:1 E5:2 F#5:2 | G5:4 r:4', 'G | C G | Am D7 | G D7 | G | Em | A7 D7 | G',
  { ans: 'r:8 | r:4 r:1 B4:1 A4:1 G4:1 | r:8 | r:4 F#4:1 A4:1 C5:2 | r:8 | r:4 r:1 E4:1 G4:1 B4:1 | r:8 | r:4 D5:1 B4:1 G4:2' });
const HOME_B = sec('E5:2 G5:2 C6:3 B5:1 | B5:2 A5:1 G5:1 D5:4 | E5:2 G5:2 C6:2 D6:2 | B5:6 r:2 | C6:2 B5:2 A5:2 G5:2 | B5:2 A5:2 G5:2 E5:2 | A5:3 B5:1 A5:2 F#5:2 | D5:6 r:2', 'C | G | C D | Em | Am | Em | A7 | D7',
  { ans: 'G4:4 E4:4 | r:4 r:1 B4:1 C5:1 B4:1 | G4:4 A4:4 | r:2 B4:1 A4:1 G4:2 E4:2 | E4:4 C5:4 | G4:4 B4:4 | C#5:4 E4:4 | r:2 F#4:2 A4:2 C5:2' });
const HOME_K = move(T.A, -5); // the theme, small, in a music box somebody left behind
const L1 = {
  bpm: 100, vol: 1.15, swing: 0.24, low: 40, mid: 62, reverb: 0.4, form: [{ k: 'A', kit: 'brush', pad: null }, { k: 'A', harm: 'clar', second: 'vibes' }, 'B', { k: 'A', harm: 'clar', second: 'vibes', arp: 'harp' }, 'K', { k: 'B', harm: 'clar', arp: 'harp' }, { k: 'A', harm: 'flute', second: 'vibes', arp: 'harp', double: 'glock' }],
  sections: { A: HOME_A, B: { ...HOME_B, lead: 'flute', second: 'clar', kit: 'soft', comp: 'vibes', compLine: 'half', compV: 0.035 }, K: { ...HOME_K, lead: 'musicbox', leadV: 0.12, oct: 1, kit: 'tip', kitV: 0.6, bass: null, comp: null, pad: 'strings', padV: 0.022, fill: 'no' } },
  play: { lead: 'marimba', leadV: 0.21, bass: 'pizz', bassLine: 'two', bassV: 0.22, comp: 'uke', compLine: 'oom', compV: 0.06, kit: 'soft', kitV: 1.5, pad: 'strings', padV: 0.012, harmV: 0.07, secondV: 0.075, arpV: 0.02, fill: 'soft' },
};
// ------------------------------------------------------------------ 2. washing day: rooftops at noon, D
const WASH_A = sec('A5:1 r:1 F#5:1 A5:1 D6:2 A5:2 | B5:1 r:1 G5:1 B5:1 A5:4 | A5:1 r:1 F#5:1 A5:1 D6:2 E6:2 | C#6:3 B5:1 A5:4 | B5:1 r:1 G5:1 B5:1 E6:2 D6:2 | C#6:1 r:1 A5:1 C#6:1 F#5:4 | G5:2 B5:2 A5:2 C#5:2 | D5:4 r:4', 'D | G D | D | A | Em | F#m | Em A7 | D',
  { ans: 'r:8 | r:4 r:1 F#4:1 G4:1 A4:1 | r:8 | r:4 r:1 E5:1 D5:1 C#5:1 | r:8 | r:4 A4:1 B4:1 C#5:2 | r:8 | r:3 A4:1 D5:1 E5:1 F#5:2' });
const WASH_K = sec('D6:1 C#6:1 B5:1 A5:1 F#5:2 r:2 | r:8 | E6:1 D6:1 C#6:1 B5:1 A5:2 r:2 | r:8 | D6:1 C#6:1 B5:1 A5:1 F#5:1 A5:1 B5:2 | G5:1 A5:1 B5:1 D6:1 E6:2 D6:2 | C#6:2 E6:2 A5:2 C#6:2 | D6:2 r:2 A5:2 r:2', 'D | D | A7 | A7 | Bm | G | A7 | D A7',
  { ans: 'r:8 | r:1 A4:1 D5:1 F#5:1 E5:1 D5:1 A4:2 | r:8 | r:1 A4:1 C#5:1 G5:1 E5:1 C#5:1 A4:2 | r:8 | r:8 | r:8 | r:8' });
const L2 = {
  bpm: 126, swing: 0.16, low: 38, mid: 62, reverb: 0.24, form: ['A', { k: 'A', harm: 'clar', second: 'whistle' }, 'B', { k: 'A', harm: 'clar', arp: 'banjo', second: 'whistle' }, 'K', { k: 'B', harm: 'whistle', double: 'glock' }],
  sections: { A: WASH_A, B: { ...move(T.A, 2), lead: 'clar', second: 'mando', kit: 'bounce', bassLine: 'bounce', arp: 'uke', crash: true }, K: { ...WASH_K, lead: 'mando', leadV: 0.13, second: 'clar', secondV: 0.12, kit: 'clap', comp: null, bassLine: 'tip', harm: null } },
  play: { lead: 'clar', leadV: 0.17, bass: 'pizz', bassLine: 'walk', bassV: 0.26, comp: 'mando', compLine: 'off', compV: 0.032, kit: 'shuffle', kitV: 0.9, harmV: 0.08, secondV: 0.1, arpV: 0.026, pad: 'strings', padV: 0.008, fillEvery: 4 },
};
// ------------------------------------------------------------------ 3. hide and fish: the market, A minor and C, a sly habanera
const MKT_A = sec('A4:2 C5:1 E5:1 D#5:1 E5:3 | D5:2 C5:1 B4:1 A4:4 | B4:2 D5:1 F5:1 E5:1 F5:3 | E5:6 r:2 | A5:2 G#5:1 A5:1 F5:1 E5:1 D5:2 | F5:2 E5:1 F5:1 D5:1 C5:1 B4:2 | C5:1 B4:1 A4:1 C5:1 B4:2 G#4:2 | A4:4 r:4', 'Am | Dm Am | Bdim | E7 | Dm | Dm E7 | Am E7 | Am',
  { ans: 'r:8 | r:4 r:1 E4:1 G#4:1 A4:1 | r:8 | r:2 E5:1 D5:1 B4:1 G#4:1 E4:2 | r:8 | r:8 | r:8 | r:2 E5:1 D#5:1 E5:1 C5:1 A4:2' });
const MKT_B = sec('E5:1 G5:1 C6:2 B5:1 A5:1 G5:2 | A5:3 G5:1 E5:4 | F5:1 A5:1 D6:2 C6:1 B5:1 A5:2 | G5:6 r:2 | E5:1 G5:1 C6:2 B5:1 A5:1 G5:2 | A5:3 B5:1 C6:4 | B5:2 A5:2 G#5:2 B5:2 | A5:4 r:4', 'C | F C | Dm | G7 | C | F Am | E7 | Am',
  { ans: 'G4:4 E4:4 | r:4 r:1 C5:1 B4:1 G4:1 | A4:4 F4:4 | r:2 B4:1 D5:1 F5:2 D5:2 | G4:4 E4:4 | C5:4 E5:4 | G#4:4 D5:4 | r:2 C5:1 B4:1 A4:4' });
const MKT_K = sec('D#5:1 E5:1 A5:2 C6:3 r:1 | B5:1 C6:1 B5:1 A5:1 E5:3 r:1 | D#5:1 E5:1 A5:2 B5:3 r:1 | A5:1 B5:1 A5:1 G#5:1 E5:3 r:1 | D#5:1 E5:1 A5:2 C6:3 r:1 | D6:1 C6:1 A5:2 F5:3 r:1 | E5:1 r:1 D5:1 r:1 C5:1 r:1 B4:1 r:1 | A4:2 r:6', 'Am | E7 Am | Am E7 | Am E7 | Am | Dm | Am E7 | Am'); // the theme on tiptoe, in the tuba
const L3 = {
  bpm: 108, swing: 0.1, low: 40, mid: 60, reverb: 0.22, form: ['A', { k: 'A', harm: 'clar', second: 'whistle' }, 'B', { k: 'A', harm: 'clar', second: 'whistle', arp: 'uke' }, 'K', { k: 'B', harm: 'accord', double: 'glock', arp: 'uke' }],
  sections: { A: MKT_A, B: { ...MKT_B, lead: 'clar', leadV: 0.16, second: 'accord', secondV: 0.1, kit: 'market', bassLine: 'two', compLine: 'off' }, K: { ...MKT_K, lead: 'tuba', leadV: 0.24, oct: -2, leg: 0.6, kit: 'tip', bass: null, comp: 'uke', compLine: 'oom', compV: 0.03, fill: 'no' } },
  play: { lead: 'accord', leadV: 0.26, bass: 'tuba', bassLine: 'haba', bassV: 0.17, comp: 'uke', compLine: 'tango', compV: 0.042, kit: 'haba', kitV: 0.9, harmV: 0.07, secondV: 0.09, arpV: 0.02, fillEvery: 4, fill: 'soft' },
};
// ------------------------------------------------------------------ 4. the golden express: E, a train that never stops
const RAIL_A = sec('B4:2 E5:2 G#5:3 F#5:1 | E5:2 G#5:1 F#5:1 C#5:4 | A4:2 C#5:2 E5:3 F#5:1 | G#5:2 E5:2 F#5:4 | B4:2 E5:2 G#5:3 A5:1 | C#6:2 B5:1 A5:1 E5:4 | G#5:2 E5:1 G#5:1 F#5:2 D#5:2 | E5:6 r:2', 'E | C#m | A | E B | E | A | E/B B7 | E',
  { ans: 'G#4:4 B4:4 | r:4 r:1 E4:1 G#4:1 C#5:1 | A4:4 C#5:4 | B4:4 D#5:4 | G#4:4 B4:4 | r:4 A4:2 C#5:2 | B4:4 A4:4 | r:2 G#4:2 B4:2 E5:2' });
const RAIL_B = sec('C#6:6 B5:2 | A5:4 E5:4 | B5:6 A5:2 | G#5:4 E5:4 | C#6:6 B5:2 | A5:2 B5:2 C#6:2 E6:2 | D#6:4 B5:4 | B5:6 r:2', 'A | A | E | C#m | A | F#m | B | B7',
  { ans: 'r:2 E5:2 A5:2 E5:2 | r:2 C#5:2 E5:2 A4:2 | r:2 G#4:2 B4:2 E5:2 | r:2 G#4:2 C#5:2 E5:2 | r:2 E5:2 A5:2 E5:2 | r:2 C#5:2 F#5:2 A5:2 | r:2 F#4:2 B4:2 D#5:2 | r:1 B4:1 C#5:1 D#5:1 F#5:1 A5:1 F#5:2' });
const L4 = {
  bpm: 144, swing: 0.06, low: 40, mid: 62, reverb: 0.26, form: ['A', { k: 'A', harm: 'clar', second: 'strings' }, { k: 'B', harm: 'harmonica' }, { k: 'A', harm: 'clar', second: 'strings', double: 'whistle' }, 'K', { k: 'B', harm: 'strings', double: 'whistle', doubleOct: 0 }, { k: 'A', harm: 'clar', second: 'strings', crash: true }],
  sections: { A: RAIL_A, B: { ...RAIL_B, second: 'banjo', secondV: 0.07, pad: 'strings', padV: 0.024 }, K: { ...broad(move(cut(T.A, 0, 4), 4)), lead: 'strings', leadV: 0.075, leg: 1, kit: 'rail', kitV: 0.7, bassLine: 'tip', comp: null, arp: 'banjo', arpV: 0.05, fill: 'no' } }, // a tunnel: the theme, twice as long as itself
  play: { lead: 'harmonica', leadV: 0.27, bass: 'pizz', bassLine: 'train', bassV: 0.22, comp: 'uke', compLine: 'off', compV: 0.034, kit: 'train', kitV: 1, arp: 'banjo', arpLine: 'banjo', arpV: 0.042, harmV: 0.06, secondV: 0.045, pad: 'strings', padV: 0.012, fillEvery: 8, fill: 'soft' },
};
// ------------------------------------------------------------------ 5. lamplight: the new street, F, slow and warm
const LAMP_A = sec('C5:2 F5:2 A5:3 G5:1 | A5:2 G5:1 F5:1 D5:4 | D5:2 F5:2 Bb5:3 A5:1 | G5:6 r:2 | C5:2 F5:2 A5:3 C6:1 | Bb5:2 A5:1 G5:1 D5:4 | A5:2 F5:2 G5:2 E5:2 | F5:6 r:2', 'F | Dm7 | Bb | C7 | F | Gm7 | F C7 | F',
  { ans: 'r:8 | r:4 r:1 A4:1 C5:1 D5:1 | r:8 | r:2 E5:1 G5:1 Bb5:2 G5:2 | r:8 | r:4 r:1 Bb4:1 D5:1 F5:1 | r:8 | r:2 A4:1 C5:1 F5:2 E5:2' });
const HOOK = (s, by, a = 0) => cut(move(s, by), a, a + 2);
const MEMORY = glue(HOOK(HOME_A, -2), HOOK(WASH_A, -9), HOOK(minor(MKT_B, 'C'), 5 - 12), HOOK(RAIL_A, 1)); // two bars from everywhere the cat has been
const L5 = {
  bpm: 86, swing: 0.3, low: 41, mid: 62, reverb: 0.36, form: ['A', { k: 'A', harm: 'flute', second: 'vibes' }, 'B', 'K', { k: 'A', harm: 'clar', second: 'vibes', arp: 'harp' }, { k: 'B', harm: 'flute', double: 'glock', doubleV: 0.03 }],
  sections: { A: LAMP_A, B: { ...move(T.A, 5), lead: 'whistle', leadV: 0.1, second: 'clar', secondV: 0.09, oct: 0, pad: 'strings', padV: 0.022 }, K: { ...MEMORY, lead: 'kalimba', leadV: 0.13, kit: 'soft', kitV: 0.5, comp: 'vibes', compLine: 'pad', compV: 0.03, bassLine: 'long', bassV: 0.16, fill: 'no' } },
  play: { lead: 'clar', leadV: 0.16, bass: 'sub', bassLine: 'lazy', bassV: 0.17, comp: 'epiano', compLine: 'lofi', compV: 0.045, compN: 4, kit: 'lofi', kitV: 1.5, harmV: 0.07, secondV: 0.055, arpV: 0.022, fill: 'soft' },
};
// ------------------------------------------------------------------ bosses: the same street, the sky gone dark
/** Faster, minor, a bass that will not sit down. x1 joins with the second act, x2 and x3 when it is really angry. */
const boss = (key, A, B, o = {}) => ({
  swing: 0, low: 38, mid: 60, reverb: 0.2, echo: 0.7, form: ['A', { k: 'A', harm: o.harm || 'accord', second: o.second || 'clar' }, 'B', { k: 'A', harm: o.harm || 'accord', second: o.second || 'clar', crash: true }], sections: { A: minor(A, key), B: { ...minor(B, key), lead: o.leadB || o.lead || 'clar', ...(o.B || {}) } }, ...o,
  play: { lead: 'clar', leadV: 0.17, bass: 'growl', bassLine: 'pulse', bassV: 0.13, comp: 'stac', compLine: 'stab', compV: 0.04, kit: 'drive', kitV: 0.95, harmV: 0.07, secondV: 0.08, fillEvery: 4, crash: true, pad: 'strings', padV: 0.028, padL: 'x1', arp: 'stac', arpLine: 'up', arpV: 0.026, arpL: 'x2', arpFast: true, arpD: 0.6,
    more: [{ i: 'd:T', v: 0.8, l: 'x1', line: [[6, 'r', 1], [7, 'r', 1]], every: 2 }, { i: 'brass', v: 0.085, l: 'x3', at: 50, line: [[0, 'r', 1.2], [3, 'r', 0.8], [6, '5', 1]] }, { i: 'd:t', v: 0.7, l: 'x3', line: [[1, 'r', 1], [3, 'r', 1], [5, 'r', 1]] }], ...(o.play || {}) },
});
const B1 = boss('G', HOME_A, HOME_B, { bpm: 138, play: { lead: 'marimba', leadV: 0.22, comp: 'uke', compV: 0.06, kit: 'drive', bass: 'pizz', bassV: 0.26 }, harm: 'clar', second: 'glock', leadB: 'clar' }); // clockwork
const B2 = boss('D', WASH_A, move(T.A, 2), { bpm: 158, harm: 'whistle', second: 'mando', play: { comp: 'mando', compV: 0.035 } });
const B3 = boss('A', MKT_A, MKT_B, { bpm: 142, play: { lead: 'accord', leadV: 0.26, bass: 'tuba', bassV: 0.17, kit: 'market' }, harm: 'clar', second: 'whistle' });
const B4 = boss('E', RAIL_A, RAIL_B, { bpm: 168, play: { lead: 'harmonica', leadV: 0.26, kit: 'train', compLine: 'off', compV: 0.03 }, harm: 'strings', second: 'strings', B: { kit: 'drive' } });
// ------------------------------------------------------------------ THE VACUUM CLEANER: D minor, everybody, nobody smiling
const VAC_A = sec('D5:3 A4:1 D5:1 E5:1 F5:2 | E5:3 C5:1 A4:4 | Bb4:3 A4:1 Bb4:1 C5:1 D5:2 | C#5:6 r:2 | D5:3 A4:1 D5:1 E5:1 F5:2 | G5:3 A5:1 Bb5:4 | A5:3 G5:1 F5:2 E5:2 | D5:6 r:2', 'Dm | Am | Bb | A7 | Dm | Gm | Dm/A A7 | Dm',
  { ans: 'r:4 r:2 A4:1 D5:1 | C5:4 E4:4 | D4:4 F4:4 | r:2 E4:2 G4:2 A4:2 | r:4 r:2 A4:1 D5:1 | D5:4 G4:4 | F4:4 C#5:4 | r:2 D4:2 F4:2 A4:2' });
const VAC_B = { ...minor(move(T.A, 2), 'D') }; // and there it is: the cat's own theme, with an orchestra on its back
const VAC_K = sec('D5:8 | F5:8 | E5:8 | A4:8 | Bb4:8 | D5:8 | C#5:8 | E5:4 A5:4', 'Dm | Bb | C | Am | Gm | Bb | A7 | A7');
const B5 = {
  bpm: 146, swing: 0, low: 38, mid: 57, reverb: 0.4, echo: 0.5, form: ['A', { k: 'A', harm: 'brass', second: 'strings' }, 'B', 'K', { k: 'A', harm: 'brass', second: 'strings', crash: true }, { k: 'B', harm: 'brass', double: 'strings', doubleOct: 1 }],
  sections: { A: VAC_A, B: { ...VAC_B, lead: 'brass', leadV: 0.2, pad: 'choir', padV: 0.03, padL: 'pad', kit: 'epic', crash: true }, K: { ...VAC_K, lead: 'choir', leadV: 0.055, leg: 1, kit: 'war', bassLine: 'gallop', bassV: 0.12, comp: null, fill: 'no', crash: true } },
  play: { lead: 'brass', leadV: 0.19, bass: 'growl', bassLine: 'gallop', bassV: 0.13, comp: 'stac', compLine: 'trem', compV: 0.026, kit: 'war', kitV: 1, harmV: 0.08, secondV: 0.04, fillEvery: 4, crash: true, pad: 'choir', padV: 0.022, padL: 'x1', arp: 'stac', arpLine: 'up', arpFast: true, arpD: 0.6, arpV: 0.026, arpL: 'x2',
    more: [{ i: 'd:T', v: 0.5, l: 'x2', line: [[0, 'r', 1], [3, 'r', 1], [6, 'r', 1]] }, { i: 'brass', v: 0.09, l: 'x3', at: 50, line: [[0, 'r', 2.4], [3, '5', 0.8], [4, 'o', 2.4]] }, { i: 'choir', v: 0.03, l: 'x3', at: 69, line: [[0, 2, 7.6]] }] },
};
// ------------------------------------------------------------------ the ending: the theme, slow, all of it
const ENDING = {
  bpm: 66, swing: 0.12, low: 41, mid: 60, reverb: 0.5, form: [{ k: 'A', comp: null, pad: null, arp: 'harp', arpV: 0.05, bass: null }, { k: 'B', lead: 'clar', leadV: 0.12 }, { k: 'A', harm: 'clar', second: 'vibes', double: 'flute', doubleOct: 0, doubleV: 0.03 }, 'Z'], sections: { A: move(T.A, 5), B: move(T.B, 5), Z: { ...sec('A5:8 | F5:8 | r:8 | r:8', 'Bb F | F | F | F'), lead: 'kalimba', bass: null, comp: null, arp: null } },
  play: { lead: 'epiano', leadV: 0.17, bass: 'sub', bassLine: 'long', bassV: 0.13, comp: 'epiano', compLine: 'half', compV: 0.032, pad: 'strings', padV: 0.03, arp: 'harp', arpV: 0.03, arpLine: 'wide', harmV: 0.06, secondV: 0.05, kit: 'none' },
};
const CREDITS = {
  bpm: 118, swing: 0.2, low: 40, mid: 62, reverb: 0.26, form: ['A', { k: 'A', harm: 'clar', second: 'vibes', arp: 'uke' }, { k: 'B', lead: 'flute', harm: 'clar', kit: 'soft' }, 'K1', 'K2', { k: 'A', harm: 'accord', second: 'whistle', double: 'glock', arp: 'banjo', crash: true }, { k: 'A', harm: 'strings', second: 'whistle', double: 'glock', arp: 'banjo', crash: true, kit: 'bounce' }],
  sections: { A: T.A, B: T.B, K1: { ...glue(cut(move(HOME_A, 5), 0, 4), cut(move(WASH_A, -2), 0, 4)), lead: 'marimba', leadV: 0.2 }, K2: { ...glue(cut(MKT_B, 0, 4), cut(move(RAIL_A, -4), 0, 4)), lead: 'harmonica', leadV: 0.24 } },
  play: { lead: 'clar', leadV: 0.17, bass: 'pizz', bassLine: 'walk', bassV: 0.26, comp: 'uke', compLine: 'off', compV: 0.045, kit: 'shuffle', kitV: 0.95, harmV: 0.08, secondV: 0.09, arpV: 0.024, pad: 'strings', padV: 0.014, fillEvery: 8 },
};
/** The level map: the theme as a walk, only its bones. */
const MAP = { ...TITLE, bpm: 92, vol: 1.35, form: [{ k: 'A', lead: 'kalimba', kit: 'tip', arp: null }, { k: 'B', lead: 'vibes', kit: 'brush', harm: null, arp: null }, { k: 'A', lead: 'whistle', leadV: 0.09, kit: 'soft', second: 'vibes', arp: null }] };

// ------------------------------------------------------------------ the film: 120 to the minute, a bar is two seconds, every cut sits on a beat
const REST = (n, ch = 'C') => sec(Array(n).fill('r:8').join(' | '), Array(n).fill(ch).join(' | ')), CLOUD = minor(T.A, 'C');
const TRAILER = {
  bpm: 120, vol: 1.2, swing: 0.16, low: 38, mid: 62, reverb: 0.3,
  form: [
    { k: 'Z', lead: 'tuba', leadV: 0.34 }, // 0 to 4: nothing, and at three seconds one tuba
    { k: 'K1', lead: 'kalimba', leadV: 0.17 }, { k: 'K2', lead: 'kalimba', leadV: 0.17, kit: 'tip', kitV: 1, bass: 'pizz', bassLine: 'tip', fill: 'yes' }, // 4: the reason. 8: the way
    { k: 'A1', lead: 'clar', leadV: 0.18, harm: 'clar', harmV: 0.08, bass: 'pizz', bassLine: 'walk', comp: 'uke', kit: 'shuffle', crash: true, double: 'glock', doubleV: 0.04, arp: 'uke' }, // 10
    { k: 'B1', lead: 'accord', leadV: 0.24, harm: 'clar', harmV: 0.08, bass: 'tuba', bassV: 0.17, bassLine: 'two', comp: 'uke', kit: 'market', crash: true, arp: 'banjo', arpLine: 'banjo', arpV: 0.05 }, // 18
    { k: 'B2', lead: 'whistle', leadV: 0.12, harm: 'clar', harmV: 0.09, double: 'clar', doubleOct: 0, doubleV: 0.1, bass: 'pizz', bassLine: 'train', comp: 'uke', kit: 'train', kitV: 1.1, arp: 'banjo', arpLine: 'banjo', arpV: 0.05, crash: true }, // 24
    { k: 'D1', bass: 'sub', bassLine: 'tip', bassV: 0.24, kit: 'brush', kitV: 1.4 }, { k: 'D2' }, { k: 'A2', lead: 'clar', leadV: 0.18, harm: 'clar', harmV: 0.08, second: 'whistle', bass: 'pizz', bassLine: 'walk', comp: 'uke', kit: 'shuffle', crash: true, fill: 'yes' }, // 28, 30, 32
    { k: 'F1', lead: 'marimba', leadV: 0.24, bass: 'growl', bassLine: 'pulse', bassV: 0.14, comp: 'uke', compLine: 'stab', compV: 0.07, kit: 'drive', crash: true }, // 34
    { k: 'F2', lead: 'marimba', leadV: 0.22, double: 'accord', doubleOct: 0, doubleV: 0.14, harm: 'brass', harmV: 0.08, bass: 'growl', bassLine: 'pulse', bassV: 0.14, comp: 'stac', compLine: 'stab', compV: 0.05, kit: 'drive', arp: 'stac', arpLine: 'up', arpFast: true, arpD: 0.6, arpV: 0.03, crash: true },
    { k: 'F3', lead: 'brass', leadV: 0.2, double: 'marimba', doubleOct: 0, doubleV: 0.12, harm: 'brass', harmV: 0.08, bass: 'growl', bassLine: 'gallop', bassV: 0.14, comp: 'stac', compLine: 'trem', compV: 0.03, kit: 'epic', kitV: 1.1, arp: 'stac', arpLine: 'up', arpFast: true, arpD: 0.6, arpV: 0.032, crash: true, fill: 'yes', pad: 'choir', padV: 0.03 },
    { k: 'Q' }, { k: 'E', lead: 'kalimba', leadV: 0.24, double: 'glock', doubleV: 0.06, pad: 'strings', padV: 0.02 }, // 44 to 52 nothing; then the last three notes, slowly
  ],
  sections: { Z: sec('r:8 | r:4 C3:3 r:1', 'C | C'), K1: cut(T.A, 0, 2), K2: cut(T.A, 2, 3), A1: cut(T.A, 0, 4), B1: cut(T.B, 0, 3), B2: cut(T.B, 3, 5), D1: REST(1, 'Am'), D2: REST(1, 'Am'), A2: cut(T.A, 5, 6), F1: cut(CLOUD, 0, 2), F2: cut(CLOUD, 2, 4), F3: cut(CLOUD, 5, 6), Q: REST(4), E: sec('r:4 E5:2 D5:2 | C5:7 r:1 | r:8', 'C | C | C') },
  play: { compV: 0.055, bassV: 0.26, kitV: 1, arpV: 0.024, fill: 'no', kit: 'none', secondV: 0.09 },
};
// ------------------------------------------------------------------ the short ones
const short = (bpm, mel, ch, play) => ({ bpm, vol: 1.45, swing: 0, low: 40, mid: 62, reverb: 0.35, form: ['A'], sections: { A: sec(mel, ch) }, play: { lead: 'clar', leadV: 0.17, bass: 'pizz', bassV: 0.22, bassLine: 'long', comp: 'uke', compLine: 'pad', compV: 0.05, harm: 'vibes', harmV: 0.07, fill: 'no', ...play } });
const JINGLE = {
  clear: short(132, 'D#5:1 E5:1 G5:2 C6:4 | D6:1 C6:1 A5:2 B5:2 D6:2 | C6:8', 'C | F G7 | C', { double: 'glock', doubleV: 0.05, second: 'mando', kit: 'bounce', crash: true, pad: 'strings', padV: 0.03 }),
  box: short(150, 'D#5:1 E5:1 G5:1 C6:3 r:2 | r:8', 'C | C', { lead: 'musicbox', leadV: 0.15, bass: 'pizz', bassLine: 'tip', comp: null, harm: 'kalimba' }),
  lost: short(140, 'E5:1 D#5:1 D5:2 G4:4 | r:8', 'G7 | C', { lead: 'clar', bass: 'tuba', bassLine: 'tip', bassV: 0.16, comp: null, harm: null }),
  won: short(126, 'G5:1 G5:1 G5:2 C6:3 B5:1 | C6:1 D6:1 C6:2 A5:2 C6:2 | D6:2 C6:1 B5:1 D6:4 | E6:8', 'C | F | G7 | C', { lead: 'brass', leadV: 0.17, double: 'glock', doubleOct: 0, doubleV: 0.05, harm: 'clar', kit: 'bounce', crash: true, bassLine: 'bounce', comp: 'mando', compLine: 'off', compV: 0.035, pad: 'strings', padV: 0.035 }),
};
const RAW = { title: TITLE, map: MAP, l1: L1, l2: L2, l3: L3, l4: L4, l5: L5, b1: B1, b2: B2, b3: B3, b4: B4, b5: B5, ending: ENDING, credits: CREDITS, trailer: TRAILER, theme1: audition(HANDLE), theme2: audition(TIPTOE), theme3: audition(LULLABY), ...Object.fromEntries(Object.entries(JINGLE).map(([k, v]) => ['j_' + k, v])) };
const made = {};
/** Songs are worked out the first time somebody asks for them. */
export const song = (k) => made[k] || (made[k] = { id: k, ...compile(RAW[k]) });
export const SONGS = Object.keys(RAW);
export const TUNES = { HOME_A, HOME_B, WASH_A, WASH_K, MKT_A, MKT_B, MKT_K, RAIL_A, RAIL_B, LAMP_A, VAC_A, VAC_B, VAC_K, themeA: T.A, themeB: T.B };
