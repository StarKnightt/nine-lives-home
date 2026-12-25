// The cut. Takes from check/film (tools/film.mjs), one music track, every cut on a beat of 120 to the minute (30 frames).
//   node tools/cut.mjs [--out=media/nine-lives-home.mp4]
// Enlarged by whole numbers only: 320 x 180 six times, 160 x 90 twelve times. Encoded by the RTX 4060 (h264_nvenc); fails if it cannot.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const arg = (k, d) => (process.argv.find((a) => a.startsWith('--' + k + '=')) || '').slice(k.length + 3) || d, D = 'check/film/', out = arg('out', 'media/nine-lives-home.mp4'), cuts = JSON.parse(fs.readFileSync(D + 'cuts.json'));
// [take, first frame, frames, loudness of its own sound, { card, near: [w, h, x, y] a smaller piece, enlarged by 8 or 12 instead of 6 }]
const EDL = [
  ['pot', 0, 240, 1.5], ['truck', 0, 90, 1, { near: [240, 135, 0, 38] }], ['box', 0, 150, 1.1], ['map', 0, 120, 0.6], // a cat, a pot, that look; they forgot somebody; a long way home
  ['plank', 0, 120, 0.7], ['frogs', 0, 120, 0.6], ['l2', 396, 120, 0.7], ['l2', 1490, 120, 0.7],
  ['l3', 490, 60, 0.7, { near: [240, 135, 0, 36] }], ['l3', 3040, 90, 0.6, { near: [160, 90, 64, 78] }], ['l3', 2172, 120, 0.7], ['l4', 915, 120, 0.7], ['l4', 2862, 60, 0.7], ['l4', 1400, 150, 0.7],
  ['tiger', 0, 300, 1], ['l5', 1188, 60, 0.6, { near: [160, 90, 72, 82] }], // 28 to 34
  ['l2', 3990, 90, 0.6, { card: 'card' }], ['l2', 4096, 60, 0.6], ['l1', 4304, 60, 0.7, { near: [240, 135, 40, 32] }], ['l4', 4036, 60, 0.6], ['l4', 4296, 60, 0.6], ['l2', 4366, 60, 0.7], ['l3', 6196, 60, 0.6, { near: [240, 135, 40, 40] }], ['l3', 6706, 60, 0.6, { near: [240, 135, 30, 40] }], ['l3', 8440, 90, 0.7], // 34 to 44
  ['loom', 14, 180, 1.4], ['pot2', 20, 250, 1.3], ['title', 0, 300, 1.2], // no music here, until the last three notes
];
const inp = [], fv = [], fa = []; let n = 0, at = 0; const push = (...a) => { inp.push(...a); return n++; }, total = EDL.reduce((a, e) => a + e[2], 0);
EDL.forEach(([take, from, len, vol, { card, near } = {}], i) => {
  const v = push('-ss', (from / 60).toFixed(5), '-t', (len / 60 + 0.05).toFixed(5), '-i', D + take + '.mkv'); let src = '[' + v + ':v]trim=end_frame=' + len + ',setpts=N/60/TB[c' + i + ']'; fv.push(src); let lab = 'c' + i; if (card) { const k = push('-loop', '1', '-framerate', '60', '-i', D + card + '.png'); fv.push('[' + lab + '][' + k + ':v]overlay=0:0:format=rgb:shortest=1[k' + i + ']'); lab = 'k' + i; }
  fv.push('[' + lab + ']' + (near ? 'crop=' + near.join(':') + ',' : '') + 'format=gbrp,scale=1920:1080:flags=neighbor,setsar=1[v' + i + ']');
  const reel = /^l\d$/.test(take) ? cuts[take].find(([a, b]) => from >= a && from + len <= b) : [0, 1e9]; if (!reel) throw new Error('no sound for ' + take + ' ' + from); const wav = D + take + (/^l\d$/.test(take) ? '-' + reel[0] : '') + '.wav', s = /^l\d$/.test(take) ? (from - reel[0] + 45) / 60 : from / 60, a = push('-i', wav), d = len / 60;
  fa.push('[' + a + ':a]atrim=' + s.toFixed(5) + ':' + (s + d).toFixed(5) + ',asetpts=PTS-STARTPTS,volume=' + vol + ',afade=t=in:d=0.006,afade=t=out:st=' + (d - 0.03).toFixed(4) + ':d=0.03,adelay=' + Math.round((at / 60) * 48000) + 'S:all=1[a' + i + ']'); at += len;
});
// the song stops dead at 44 s; its last three notes come back with the title, the first of them 21 frames after the cut to black
const m = push('-i', D + 'music.wav'), m2 = push('-i', D + 'music.wav'), tail = (total - 300 + 21) / 60 - 1; fa.push('[' + m + ":a]volume='if(lt(t,4),0.36,if(between(t,4,10),1.6,1))*if(gte(t,44.02),0,1)*if(between(t,30.92,31.98),0.35,1)':eval=frame,atrim=0:44.1[mus1]", '[' + m2 + ':a]atrim=52:58,asetpts=PTS-STARTPTS,volume=1.15,adelay=' + Math.round(tail * 48000) + 'S:all=1[mus2]', '[mus1][mus2]amix=inputs=2:normalize=0:duration=longest,atrim=0:' + total / 60 + '[mus]');
const g = [...fv, EDL.map((_, i) => '[v' + i + ']').join('') + 'concat=n=' + EDL.length + ':v=1:a=0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]', ...fa, EDL.map((_, i) => '[a' + i + ']').join('') + '[mus]amix=inputs=' + (EDL.length + 1) + ':normalize=0:duration=longest,atrim=0:' + total / 60 + '[mix]'];
fs.mkdirSync(path.dirname(out), { recursive: true }); const run = (a) => { const r = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'info', ...a], { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) { console.error(r.stderr.slice(-2500)); process.exit(1); } return r.stderr; };
// loudness first, measured on the whole mix, then one plain gain and a limiter: nothing pumps
const L = run([...inp, '-filter_complex', g.slice(fv.length + 1).join(';') + ';[mix]ebur128=peak=true[x]', '-map', '[x]', '-f', 'null', '-']), I = +/Integrated loudness:\s+I:\s+(-?[\d.]+)/.exec(L.slice(L.lastIndexOf('Summary')))[1], gain = Math.min(14, -14 - I);
const e = run([...inp, '-filter_complex', g.join(';') + ';[mix]volume=' + gain.toFixed(2) + 'dB,aresample=192000,alimiter=limit=0.84:attack=2:release=60:level=false,aresample=48000[a]', '-map', '[v]', '-map', '[a]', '-r', '60', '-c:v', 'h264_nvenc', '-preset', 'p7', '-tune', 'hq', '-profile:v', 'high', '-rc', 'constqp', '-qp', '10', '-g', '60', '-bf', '2', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', out]);
if (!/h264_nvenc/.test(e)) { console.error('not encoded by the card'); process.exit(1); } console.log('[cut]', out, (total / 60).toFixed(2) + ' s', EDL.length + ' shots', (fs.statSync(out).size / 1e6).toFixed(1) + ' MB', 'mix was ' + I + ' LUFS, gain ' + gain.toFixed(1) + ' dB'); let t = 0; for (const [k, f, len] of EDL) { console.log('  ' + (t / 60).toFixed(2).padStart(6), k, f); t += len; }
