# soccer-game

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/gilbwert/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/gilbwert/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Azure vs Ember** — an original five-a-side soccer game that runs in a desktop browser from static files, no build step and no network. You play Azure (blue) against Ember (orange): pass, press, shoot and manage stamina over two timed halves, with AI teammates who make support runs, opponents who press the carrier and can tackle, goalkeepers who sweep and distribute, throw-ins, corners and goal kicks, and a seeded crowd that bounces all match and erupts — confetti included — when the ball crosses the line.

Controls: WASD or arrow keys to move, Shift to sprint, J or a mouse click to pass (aimed at the pointer), K or Space to shoot. Enter or a click starts the match.

The game's own source is split by job under `game/src/` — `pitch.js` draws the ground, `players.js` is the footballers and their AI, `ball.js` the ball and every kick, `match.js` the phases, clock and restarts, `crowd.js` the stands, `render.js` everything on screen, and `shots.js` the deterministic scenes the screenshots were taken from. `main.ts` hands the game in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored kit library.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts   # hand the game in to out/
# to play: open game/index.html in any desktop browser (it plays offline as-is)
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=dr98bygg&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
