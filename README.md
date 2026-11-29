[![Bounty](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/kokorotomo51/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/kokorotomo51/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

# Tumbleworks Yard — a physics sandbox

[make.fun bounty page](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

Build towers, bridges and catapults from beams, ropes, balls and crates in a
2D verlet-physics yard, then knock them down again. Beams snap when stretched
too far, ropes only pull, and steel holds far longer than wood. Three goals
keep score beyond free play: reach the star, span the ditch with a bridge,
and topple all three gold targets.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080). Everything runs offline from the files in `game/` —
no network requests, no build step. The yard starts with a tower, a
catapult and the three gold targets already built, so the goals can be
attempted immediately; clearing the yard starts from an empty scene.

- **Drag** with the Beam, Steel or Rope tool to draw a part between two points.
- **Click** with Ball, Crate or Wreck to drop a piece.
- **Pin** anchors a joint in place; click it again to release it.
- **Erase** removes whole pieces. **Tower / Bridge / Catapult / Targets**
  spawn ready-made structures; **Clear** empties the yard.
- Keys: `1`–`8` select tools, `Space` pause, `G` gravity on/off, `T` tower,
  `B` bridge, `C` catapult, `R` targets, `X` clear, `H` toggle the help line.

## Goals

- **Reach the Star** — lift any part up to the star in the upper yard.
- **Bridge the Gap** — join the two banks of the ditch with unbroken beams.
- **Knock Them Down** — displace all three gold targets from their starting
  spots. A banner and chime mark each goal the first time it is completed.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/src/` — the game's own source, one job per file: `physics.js`
  (verlet particles, sticks, collisions, snapping), `structures.js`
  (piece and preset builders), `tools.js` (pointer actions and toolbar),
  `render.js` (all drawing), `challenges.js` (the three goals), `shots.js`
  (staged screenshot scenes), `input.js`, `particles.js` (dust and shake),
  `sound.js` (procedural WebAudio effects), `config.js`, `random.js`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — four real renders of the game's own code in a browser.

## Checks

- Syntax-check a game file with Node 22, for example
  `node --check game/src/physics.js` (no server or browser needed).
- Serve the game locally with `node serve.ts` (port 8080 by default,
  `node serve.ts --port 8081` for another port) and open the printed address.
- The staged screenshot scenes are selected with `?shot=cover`, `?shot=build`,
  `?shot=collapse` or `?shot=play` on the game URL; `?seed=N` fixes the
  scattered props for a repeatable scene.

## License

MIT — see `LICENSE`.
