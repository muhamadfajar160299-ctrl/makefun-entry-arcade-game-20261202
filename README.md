# Void Harvest

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/muhamadfajar160299-ctrl/makefun-entry-arcade-game-20261202/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/muhamadfajar160299-ctrl/makefun-entry-arcade-game-20261202/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An arcade game for [make.fun's best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

**The void eats everything. Harvest it first.** Pilot a harvest ship through
the void: collect glowing shards to build your combo, dodge homing mines and
sweeping void storms, grab shields, magnets and double-points power-ups, and
survive the escalating waves. Three lives. One rule learned in ten seconds,
a hundred rounds to master.

## Play

Open `game/index.html` in a desktop browser — no build step, no network.

- **Mouse or WASD / arrow keys** — fly the ship
- **Space or click** — dash (brief invulnerability, short cooldown)
- **P** — pause, **R** — instant restart

## How it is built

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output`
  and writes `dossier.json` with the kit's dossier library.
- `game/src/` — the game itself, one file per job: `config` (tuning),
  `random` (seeded RNG), `input` (keyboard/mouse/touch), `audio` (WebAudio
  synth, no sound files), `world` (entities, waves, collisions, scoring),
  `render` (all drawing, including the HUD), `main` (loop and states).
- `game/index.html` — the page shell; every file it loads lives under `game/`.
- `screenshots/` — four real renders of the game's own code, taken while
  playing it with a real mouse: peak action, void storm, mid-action, game over.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

License: MIT.
