[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/chrihh/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/chrihh/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# NEON SURGE

A fast neon arcade shooter. Fly the ship through a falling swarm of shards:
blast them apart (big shards split into smaller ones), chain kills inside the
combo window to raise the multiplier up to ×8, grab glowing cores for bonus
points and power-ups — triple spread shot, rapid fire, and a shield that eats
one hit. Clear a wave for a bonus; each wave throws faster, denser shards.

- **Controls:** arrows or WASD to fly, Space or click to fire, P to pause.
- **HUD:** score top-left, wave top-centre, lives top-right; combo and active
  power-ups shown at the edges.
- **Screens:** title with how-to-play, pause, and a game-over panel with the
  final score and best score. Instant restart with Space.
- **Sound:** all effects are synthesized in code with WebAudio — no audio files.
- **Tech:** plain static files under `game/`, no libraries, no network requests.
  `node serve.ts` serves it on http://localhost:8080.

## Layout

- `game/index.html` — the page and canvas
- `game/src/main.js` — boot, fixed-step loop, screens
- `game/src/world.js` — rules: ship, bolts, shards, pickups, waves, combo
- `game/src/render.js` — neon drawing, HUD, panels
- `game/src/shots.js` — deterministic screenshot scenes (?shot=…)
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — procedural WebAudio effects
- `game/src/config.js` — tuning and palette
- `game/src/random.js` — seeded RNG
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes the dossier
- `screenshots/` — 1-start, 2-play, 3-action, 4-end (taken from the live game)

## License

MIT — see `LICENSE`.
