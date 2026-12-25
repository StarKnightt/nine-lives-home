# The kit

Plain ES modules, no dependencies, generalised from Christmas Eve Delivery and grown while the four
gallery worlds were built (halo options, the manual-mode render rule, `stamp`, the waltz bass and
`paint.js` came out of them). Each world carries a copy in `src/kit/`, re-synced to this folder. A build imports them as `kit/<module>.js` (the template's Vite config points
`kit` at `src/kit/`, where `scripts/new-build.mjs` copies this folder). MIT, see the repo's LICENSE.

| Module | What it gives you |
|---|---|
| `pix.js` | `Pix` buffer (set, rect, line, disc, ellipse, poly, ASCII `sprite`, `blit`, `outline`, `rim`, `dither`, `swap`, `over`, `toCanvas`, `put`), `bayer`, narrow-band `band`, seeded `rng`, `noise1`, `tri`, eases, `scale2x`, additive `glowCanvas`, `mk` |
| `color.js` | hex/rgb, `mix`, OKLab/OKLCH (`oklab`, `oklch`, `fromOklch`, `dist`), hue-shifting `ramp()`, `toward()` the sky, and `audit()`: no black, no grey, ramps that turn, a hero that owns its colour |
| `light.js` | `bake` (re-light a canvas in place), `overlay` (a re-lit patch for a light that switches on), `shape` fields (ball, pool, rect, cone, max, scale), `halo` rings (optionally dithered), `wedge` shafts, whole-frame `grade` |
| `layers.js` | `paintSky` + `skyStops`, `paintDisc` (sun, moon), `paintClouds`, `paintRidge` (faces, not columns), `paintTips`, `fillBelow`, `layerWidth`, `Parallax` (whole-pixel offsets, drifting wrap) |
| `paint.js` | `foliage` (crowns that read as leaves), `castShadow`, `contact` |
| `fx.js` | `Particles` (puff, kick, sparkle, dot, burst, firework ring, smoke, ember, heart, note, leaf, splash, ripple), `Weather` in three depths (rain with splashes, snow, leaves, dust, petals, fireflies), `drawSparkle` |
| `hero.js` | `TUNE` (the tested numbers), `Body` (platform controller: coyote, buffer, variable jump, apex hang, one-way platforms, walls), `Squash`, `Chain` (soft parts), `drawPosed` |
| `camera.js` | `Camera`: exponential follow, look-ahead, clamp, trauma shake, rounded `x` |
| `life.js` | `bakeFrames`, `bob`, `Perch` (flee and return), `Flyby`, `Ambient` (events every n-m s), `Blinkers` (far windows), `Npc` (idle, blink, wave) |
| `audio.js` | `Sound`: compressor and reverb, 12 voices, percussion, a song sequencer clocked by the game with parts that join by level, ambience beds and scheduled ambience, effects, a meter; `hz()` |
| `font.js` | 5x7 caps (`drawText`, `drawTextO`, `textWidth`, `stamp`), the 8x11 display face (`displayText`, `drawDisplay`), `keycap`, `bubble`, `plate` |
| `loop.js` | `Shell` (320x180, whole-number scale, fixed 120 Hz, input with edges, touch, pause, mute, hide UI, stats) and `boot(scene)`, which exposes `window.__pixel` |

## The scene contract

```js
class Scene {
  meta = { name, ink, hero: { key }, level: { minX, maxX, W, groundAt }, shots, route, feel, pace };
  sound = new Sound();                 // optional; M mutes, the check meters it
  update(dt, input) {}                 // dt = 1/120; input: left right up down jump act start + ...Pressed edges
  render(g, { noHero }) {}             // draw a 320x180 frame; noHero lets the tools find the hero's pixels
  info() { return { x, y, vx, vy, onGround, plat, ground, state, done, rcam }; }
  warp(x) {}                           // put the hero down at x
  renderPause(g) {}                    // optional
}
boot(new Scene());
```

`window.__pixel`: `setManual(on)`, `advance(frames, keys)`, `info()`, `warp(x)`, `redraw(opts)`,
`stats()` (fps, p95, worst, late frames, cpu per frame), `audio()` (peak, rms), `meta`, `scene`, `shell`.
