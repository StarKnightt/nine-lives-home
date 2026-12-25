// Hear one thing by itself: renders a snippet of the game's synth offline and draws what it sounds like.
//   node tools/listen.mjs out.wav "s.cat('meow',1)" [--seconds=2]     s = the game's sound
//   node tools/listen.mjs song.wav "song:3" --seconds=62              the level's music at that level of parts
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { harness, positional, opt, PROJECT } from './lib.mjs';
const [out = 'check/listen.wav', what = "s.cat('meow',1)"] = positional(), seconds = +opt('seconds', 2);
const h = await harness(); await h.open(opt('query', ''));
const b64 = await h.page.evaluate(async ([what, seconds]) => {
  window.__pixel.setManual(true); const s = window.__pixel.scene.sound; s.startRec(seconds);
  if (what.startsWith('song')) { s.startMusic(); s.setLevel(+what.split(':')[1] || 0); for (const k of Object.keys(s.ambNodes)) s.ambience(k, 0); for (let i = 0; i < seconds * 120; i++) s.tick(1 / 120); }
  else { for (const k of Object.keys(s.ambNodes)) s.ambience(k, 0); s.recT = 0.05; new Function('s', what)(s); }
  return s.stopRec();
}, [what, seconds]);
const f = path.resolve(PROJECT, out); fs.writeFileSync(f, Buffer.from(b64, 'base64'));
spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-lavfi', 'aformat=channel_layouts=mono,showspectrumpic=s=900x400:legend=1:scale=log:fscale=lin:stop=8000', '-frames:v', '1', f.replace('.wav', '.png')]);
console.log(spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.split('\n').filter((l) => /mean_vol|max_vol/.test(l)).map((l) => l.replace(/^.*\] /, '')).join(' '), out);
if (h.errors.length) console.error(h.errors); await h.bye(h.errors.length ? 1 : 0);
