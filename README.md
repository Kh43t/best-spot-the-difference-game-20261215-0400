# Twin Postcards — a spot-the-difference journey

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Kh43t/best-spot-the-difference-game-20261215-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Kh43t/best-spot-the-difference-game-20261215-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Five journeys, two postcards each. The twins look almost identical — but
seven details have quietly changed between them. A lighthouse swaps its
stripes, a cat slips off the dock, the moon fills in over the night market.
Find every difference before the clock and your misclicks eat your score.

![Twin Postcards gameplay](screenshots/2-harbor.jpg)

## The five postcards

1. **Dawn Harbor** — sailboats, a striped lighthouse and a dock cat under a peach sky.
2. **Lantern Night Market** — striped awnings, steam, shoppers and a runaway balloon.
3. **Snowbound Village** — cabins, chimney smoke, skaters and a well-dressed snowman.
4. **Desert Oasis** — palms, a camel with a bright saddle and flowers by the pond.
5. **Sakura Garden** — a pagoda, an arched bridge, koi, ducks and drifting petals.

Every scene is painted procedurally on canvas at runtime — layered skies,
landmarks, water, plants, animals and tiny people. There are no image
files, no libraries and no network requests; the whole game is three
hand-written files under `game/`.

## How to play

- Click (or tap) a difference on **either** postcard. A coral ring and a
  green tick mark it on both twins, and the counter up top drops.
- The big counter always shows how many of the 7 differences remain,
  with progress dots underneath.
- Wrong clicks cost 5 seconds and 50 points and break your combo.
  Chained finds build a combo worth bonus points.
- Three hints per postcard glow a dashed ring around a hiding difference.
- A magnifying lens follows your mouse for close inspection (toggle `Z`).
- Finish a postcard to earn 1–3 stars for speed and accuracy; stars and
  the sound setting are remembered between visits.

## Controls

| Input | Action |
| --- | --- |
| Mouse / touch | Mark a difference, press buttons |
| Arrow keys / WASD | Move the aim cursor |
| Enter / Space | Mark at the aim cursor |
| Q / Tab | Switch the aim cursor between postcards |
| H | Use a hint |
| Z | Toggle the magnifier |
| R | Restart the postcard |
| Esc / P | Pause |
| M | Mute |

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts        # then visit the printed localhost address
```

The hand-in program copies the game and screenshots and writes the
judging dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell
- `game/style.css` — the desk the postcards rest on
- `game/scenes.js` — the five procedural scene painters and the
  difference catalogue (35 differences, 7 per postcard)
- `game/game.js` — state, input, HUD, markers, magnifier, synth sound
- `main.ts` — dossier hand-in, using `vendor/makefun-game.ts` from the kit
- `screenshots/` — real renders of the game

## License

MIT — see [LICENSE](LICENSE). Built for the make.fun competition
"Make the best spot the difference game".
