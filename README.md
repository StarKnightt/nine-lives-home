# Nine Lives Home

A family moves house. The cat is asleep in the last cardboard box, and the box falls off the truck.
A small round orange cat crosses a whole city to get home.

![The truck drives away without the cat](docs/og.png)

<p align="center">
  <a href="https://starknightt.github.io/nine-lives-home/"><img src="https://img.shields.io/badge/play_it-live-f08a24" alt="Play it live"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-f08a24" alt="MIT license"></a>
  <a href="https://github.com/StarKnightt/nine-lives-home/stargazers"><img src="https://img.shields.io/github/stars/StarKnightt/nine-lives-home?style=flat&color=f08a24" alt="GitHub stars"></a>
</p>

<p align="center">
  <a href="https://buymeacoffee.com/prasenx"><img src="https://raw.githubusercontent.com/StarKnightt/StarKnightt/main/assets/support/bmc-button.png" alt="Buy me a coffee" height="44"></a>&nbsp;&nbsp;<a href="https://github.com/sponsors/StarKnightt"><img src="https://raw.githubusercontent.com/StarKnightt/StarKnightt/main/assets/support/github-sponsor.svg" alt="Sponsor on GitHub" height="44"></a>
</p>

**Read the brief it was built from: [PROMPT.md](PROMPT.md).** Unedited.
A funny little pixel-art platform game for the browser: five levels, five bosses, fifteen hidden boxes and an ending. About fifteen minutes the first time. There are no words in the story, and nobody gets hurt. Some are offended.

Everything is code. Every picture is drawn, every step is animated and every note is played by the program itself: no image, sound, font or model files. One `index.html`.

| | |
|---|---|
| ![Riding a sheet over the rooftops](stills/05-sheet-ride.png) | ![Under a basket in the fish market](stills/09-basket.png) |
| ![Flat on the train in the tunnel](stills/11-tunnel.png) | ![The cat and its very big shadow](stills/13-tiger.png) |

## How to play

| | keyboard | gamepad |
|---|---|---|
| run | arrows, or A and D | stick or d-pad |
| jump (hold for higher) | Space | A |
| paw; in the air, a dive | X | X |
| meow | C | B |
| lie low, squeeze, hold on | Down | down |
| the big jump | hold Down, then Space | down, then A |
| climb | Up | up |
| pause | Esc | Start |
| hide everything but the picture | H | |
| sound off | M | |

On a phone, hold it sideways: a stick under the left thumb, jump, paw and meow under the right one. Only level 1 has been tested with touch so far.

- The nine bells on the collar are the nine lives. Lose them all and you wake at the last scratching post with nine new ones.
- Fish give a bell back.
- Every level hides three cardboard boxes. A cat has to sit in a box. All fifteen change the ending a little.
- The game remembers where you were, your boxes and your best times, in this browser only.

## Run it here

```
pnpm install
pnpm dev        a local page that reloads
pnpm build      makes dist/index.html, which is the whole game
```

`dist/index.html` works from a file, from any web server and from GitHub Pages.

## Test it

```
node tools/play.mjs full                    a bot plays from the title to the credits
node tools/play.mjs l3                      a bot plays one level
node tools/all.mjs                          every bot, every level, the menus, the picture checks
```

The tools need Google Chrome and a real graphics card, and stop if they only get a software one.
The `.mjs` tools drive a real browser with [Playwright](https://playwright.dev). `PROGRESS.md` is the building diary, faults included.

## How it was built

Claude Opus 5.6 built it in Claude Code from the brief in [PROMPT.md](PROMPT.md), using the
[pixel-taste](https://github.com/StarKnightt/pixel-taste) skill for the look, with notes from Prasenjit after playing it. Bots play every level and the whole game;
separate agents that had built nothing reviewed it. The last review still found faults, which were fixed afterwards and not reviewed again.
The building diary is in [PROGRESS.md](PROGRESS.md).

## Licence

MIT. See [LICENSE](LICENSE).

Built by [Prasenjit Nayak](https://prasen.dev) ([@prasenx](https://x.com/prasenx)).