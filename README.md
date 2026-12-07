# The Keeper's Light

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/wszc180/point-and-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/wszc180/point-and-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

An original 2D point-and-click adventure game, entered in the [make.fun "Make the best point and click game" bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000).

## The game

You are the keeper of a lighthouse on a storm night. The great lamp is dark, and the **SS Meridian** is out in the black water, steaming for the rocks. You have **8 minutes** of storm clock to light the lamp and turn the beam — or the ship is lost.

- **Explore four scenes** — the dock, the keeper's study, the cellar, and the lamp room — by clicking doors and stairs.
- **Click to investigate** anything: hotspots glow when you hover them, and a narration log records what you find.
- **Collect items** into your inventory: the brass key, the lens cloth, storm matches, the crank handle, and the oil can.
- **Combine items with the world**: select an inventory item, then click what to use it on — unlock the cellar with the key, fill the lamp with the oil can, clean the lens with the cloth, light the lamp with the matches, wind the mechanism with the crank.
- **Four endings**: light the lamp but leave the lens dirty and the Meridian strikes the rocks; light it clean and wound and she comes home; find all **three hidden shards of sea glass** for the golden ending; dawdle until the storm clock hits zero and the dark wins.
- **HUD**: storm countdown, score, sea-glass count, current objective, narration log, and inventory bar. Title screen and ending screen with a score breakdown (time bonus + golden-beam bonus).

The game is pure mouse: every puzzle is solved by clicking. There are no dead ends — every step can be done in any sensible order, and the journal in the study spells out the whole chain if you get stuck.

## Play it

No build step, no network: every file the game loads lives under `game/`.

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static file server.

## Screenshots

`?shot=start|play|end` stages a deterministic scene (fixed seed, scripted playthrough through the real rules) for screenshots — see `shots.json`. `?sim=gold|slow` runs a headless playthrough in the page and reports the result in `#sim-result` (gold: ending `gold`, score 834; slow: ending `lost`). `?scene=dock|study|cellar|lamp` is a debug hook that stages one scene mid-game.

## Verify it (no browser needed)

The world logic is DOM-free, so the whole game can be simulated in Node:

```sh
node tools-sim.mjs
# gold: ending gold, score 834, 3 sea glass — twice, identical
# slow: ending lost, score 0
```

## Layout

- `game/index.html` — page shell, canvas only
- `game/src/main.js` — boot + game loop + shot/sim modes
- `game/src/world.js` — scenes, hotspots, inventory, puzzles, endings (DOM-free)
- `game/src/render.js` — all drawing: dock, study, cellar, lamp room, HUD, title/end screens
- `game/src/input.js` — mouse input: hover, inventory selection, hotspot clicks
- `game/src/config.js` — tuning: storm clock, score values, scripted time costs
- `game/src/random.js` — seeded RNG for cosmetic details
- `game/src/audio.js` — synthesized WebAudio blips (no audio files)
- `game/src/shots.js` — deterministic demo scripts (`?shot`, `?sim`, `?scene`)

`main.ts` hands the game in (copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with the vendored `vendor/makefun-game.ts`).

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=wszc180&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
