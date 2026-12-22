# Sunset Kart Grand Prix

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/sw897636-web/sunset-kart-grand-prix/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/sw897636-web/sunset-kart-grand-prix/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

An original kart racer built for the make.fun bounty
[Make the best kart racer game](https://make.fun/c/best-kart-racer-game-20261222-1600).
Eight karts, five laps around Sunset Bay Circuit, item boxes with
comeback-weighted pickups, drift mini-turbos, boost pads and one risky
dirt shortcut at the west hairpin.

## Play

Open `game/index.html` in a desktop browser, or serve the `game/` folder
with any static HTTP server. No build step and no network requests.

- Arrows / WASD: drive
- Mouse: steer, click to use an item
- Shift / Space: drift (hold through a corner, release for a mini-turbo)
- E: use item (Turbo Rocket, Homing Bubble, Banana Peel, Star Shield)
- R: restart
- Touch buttons appear on coarse-pointer devices; landscape works best

## Layout

- `game/` — the static game, split by job: track layout, kart physics,
  item system, lap timing, AI drivers, input map, world/kart rendering, HUD
- `screenshots/` — four real renders of the game, cover first
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`

## License

MIT. See `LICENSE`.
