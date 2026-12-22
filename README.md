# makefun-kart-racer-20261222

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/andre26627659/makefun-kart-racer-20261222/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/andre26627659/makefun-kart-racer-20261222/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Lantern Harbor Kart** — a complete kart racer in the browser: 8 karts on a sunset harbor circuit, drift-boost cornering, item boxes with comeback-weighted loot (ember boost, bubble shield, homing spark shell, ink mine, magnet hook, lantern star), boost pads, a wooden-pier shortcut, 3 laps, live standings, minimap, synthesized engine/music, and a results podium. Static files, no network, keyboard + mouse.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Controls: WASD / arrows drive · Shift + steer drifts (release for turbo) · E or click fires your item · P pause · R restart · M mute.

## Layout

- `game/` — the playable game (`index.html` + ES modules in `game/src/`, one job per file: track, race simulation, road renderer, kart/scenery painters, HUD, input, audio, screenshot staging)
- `screenshots/` — real renders of the game (cover first)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
