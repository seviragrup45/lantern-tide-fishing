[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/seviragrup45/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/seviragrup45/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Lantern Tide — A Fishing Day

Built for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

Three dusk days on a lantern-lit pier. Cast into the shallows, mid-water or
the deep, ignore the nibbles, strike on the bite, then reel against the line
tension — hold to pull, ease off when the fish surges. Every catch goes in
today's log; at day's end the log sells for coins to spend on better gear.
Beat the daily target on at least two of the three days to light the festival.

## How to play

- **Hold SPACE** (or mouse) to charge the cast, **release** to throw.
  Farther casts reach rarer, stronger fish. **↑ / ↓** adjust aim.
- Watch the bobber: `!?` is only a nibble. Strike with **SPACE** on the big `!`.
- **Hold** to reel in, **release** to ease tension. Keep the needle in the
  green: red snaps the line, slack lets the fish shake the hook.
- Nine species from Sun Perch to the legendary Golden Arowana, each with its
  own weight, value, rarity and fight pattern.
- Spend coins between days: Better Rod, Strong Line, Lucky Lure, Bigger Basket.
- **P** pause · **R** restart the day · `?seed=N` replays the same days.

## Run it

Static files, no build step, no network, no sound — pure canvas.

```sh
node serve.ts        # then open http://localhost:8080
```

Hand in the entry (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; loads only local ES modules.
- `game/src/world.js` — state and rules (casting, bites, fights, shop, days).
- `game/src/fish.js` — the nine species: look, value, bite zones, fight stats.
- `game/src/render.js` — dusk pier scene, geometric fish, HUD, log panel, screens.
- `game/src/input.js`, `game/src/ui.js` — keyboard/mouse and shared button layout.
- `game/src/shots.js` — `?shot=catch|cast|shop|fight` scenes for screenshots,
  built only from the game's own state functions.
- `main.ts` / `vendor/makefun-game.ts` — the make.fun courier and its library.
- `screenshots/` — real headless-Chrome renders of the game, 1280×720.
