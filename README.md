# Starforge Salvage — the Kestrel Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/prisma-ui/starforge-salvage/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/prisma-ui/starforge-salvage/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An original space exploration game for the make.fun
[Best Space Exploration Game](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
bounty. Pilot the salvage ship *Kestrel* across the Kestrel Reach:
harvest six planets, strip three derelict wrecks, and bank 600 credits
before the 6:00 clock runs out — while fuel, asteroids and a solar
flare make every route a decision.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step.

- **WASD / arrow keys** — thrust (burns fuel; drifting is free)
- **SPACE** — scan for nearby sites and resources
- **E** (hold) — harvest a planet or strip a wreck when close
- **Click** — drop a nav ping on the map
- **P** — pause · **M** — mute · **R** — restart · **Enter** — launch

Dock at Waystation Halcyon to sell cargo, refuel and repair. Planets
hold three loads each; wrecks hold one-time salvage and fuel caches.
Asteroids damage the hull. The solar flare doubles fuel burn inside it.

## Handing it in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
kit's vendored `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` — the page; loads the game as ES modules
- `game/src/main.js` — boot, game loop, rules (scan, harvest, dock, win/lose)
- `game/src/sector.js` — the seeded sector: planets, station, wrecks, asteroids
- `game/src/ship.js` — ship physics, fuel, hull, cargo
- `game/src/render.js` — canvas drawing of the sector and the ship
- `game/src/hud.js` — HUD, captain's log, title / pause / end screens
- `game/src/input.js` — keyboard and mouse
- `game/src/log.js` — the captain's log
- `game/src/sound.js` — synthesised WebAudio bleeps, no audio files
- `game/src/shots.js` — deterministic `?shot=start|play|end` screenshot scenes
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — seeded random numbers
- `main.ts` — the hand-in program
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
