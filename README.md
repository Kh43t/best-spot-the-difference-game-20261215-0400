# Twin Windows — Spot the Difference

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Kh43t/best-spot-the-difference-game-20261215-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Kh43t/best-spot-the-difference-game-20261215-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Two windows look onto the same small world, but the right-hand window is
quietly lying: eight details have changed. A cat has left the bridge, a
sail has changed colour, an owl has closed its hollow. Find all eight
before the clock embarrasses you.

Every picture is painted in code on a canvas — no image files, no
libraries, no network. Open `game/index.html` in a desktop browser and play.

## The four windows

1. **Canal at Dusk** — lamps waking over the water, a sailboat coming
   home, string lights on the arched bridge, and one cat who may or may
   not still be sitting there.
2. **Mushroom Forest** — a blossom-crowned deer, a fox on the path, a
   frog on a lily pad, and mushrooms that glow like street lamps.
3. **Floating Market** — fruit boats under a tropical morning, a parrot
   supervising, and a fish that cannot resist showing off.
4. **Pinewood Station** — the last little train, aurora over the peaks,
   a decorated pine, and a snowman with strong opinions about scarves.

Thirty-two differences in total, eight per scene.

## How to play

- Click either window where the two pictures disagree. A gold ring and a
  green tick mark the spot on both sides, and the big counter at the top
  tells you how many are left.
- A wrong click costs 5 seconds and 50 points. Fast, clean finds build a
  combo that pays extra.
- Three hints per scene ring one hiding difference in blue.
- A magnifying lens follows your pointer (toggle with **Z**).
- Finish a scene for one to three stars, based on time and accuracy.
  Stars are remembered between visits.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Mark a difference in either window |
| Arrow keys / WASD | Aim the reticle |
| Enter / Space | Mark at the reticle |
| Q | Swap the reticle to the other window |
| H | Hint |
| Z | Magnifying lens on/off |
| R | Restart the scene |
| Esc / P | Pause |
| M | Sound on/off |
| 1–4 on the title screen | Jump straight into a scene |

Sound is a small WebAudio synth — chimes for finds, a low thud for
mistakes, a little arpeggio when a scene is complete.

## Running it

- Play: open `game/index.html`, or serve the folder with
  `node serve.ts` and visit the printed address.
- Dossier: `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22) writes
  `out/dossier.json` using the vendored make.fun library in
  `vendor/makefun-game.ts`.

## Layout

- `game/index.html` + `game/style.css` — the plum-coloured room the
  windows hang in.
- `game/art.js` — the picture book: seeded painters for the four scenes
  and the catalogue of altered details. Each scene is drawn twice from
  the same recipe; only the listed details change.
- `game/engine.js` — game state, HUD, markers, lens, keyboard, sound,
  and the staged frames used for the screenshots in `screenshots/`.

## Licence

MIT — see `LICENSE`. The artwork, names, and sounds are original to this
entry; `vendor/makefun-game.ts` is the competition kit library, copied
unchanged as the rules require.
