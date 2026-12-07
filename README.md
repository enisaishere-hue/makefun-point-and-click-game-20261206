[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/enisaishere-hue/makefun-point-and-click-game-20261206/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/enisaishere-hue/makefun-point-and-click-game-20261206/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# The Last Ferry Bell — a point-and-click mystery

One painted harbour room at dusk. The fog is closing in, the last ferry of
the season is somewhere out on the water, and the great brass bell that
should call her in has lost its clapper. You are the last passenger. Mara,
the keeper, has kept this room for forty years — and she remembers
everything you do in it.

A complete point-and-click game in static files: no build step, no network
requests, every pixel and sound drawn and synthesized by the game's own
code (Canvas 2D + WebAudio, vanilla JavaScript).

## How to play

- **Click** a hotspot — the bell, the lantern, the tide ledger, the rain
  barrel, Mara herself — and you walk there and use it.
- **Right-click** (or the **Look** verb, key `L`) to examine; **Talk**
  (`T`) to Mara or Biscuit the cat; **Walk** (`W`) to move freely.
- Click an **inventory item** to arm it, then click a hotspot to use it
  there. Number keys `1`–`4` arm items; `Space` advances dialogue;
  arrow keys walk.

The puzzle is a story, not a combination lock: light the lantern so you
can read, read Mara's ledger to learn where the clapper fell, fish it out
of the rain barrel with the boat hook, fit it back into the bell — and
ring the ferry home through the fog. Try the shortcuts first if you like;
Mara will remember, and she will mention it.

## Run it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

Or open `game/index.html` directly from disk — the game makes no network
requests at all.

## Structure

- `game/index.html` — the page and stage
- `game/src/config.js` — stage geometry, palette, verb and strip layout
- `game/src/world.js` — the room, its hotspots, Mara's memory, the puzzle
- `game/src/render.js` — the painted scene, characters, dialogue bar, strip
- `game/src/dialogue.js` — spoken-line queue with typewriter reveal
- `game/src/inventory.js` — carried objects and the armed-item state
- `game/src/input.js` — mouse and keyboard, classified into intentions
- `game/src/audio.js` — synthesized clicks, harbour ambience, the bell toll
- `game/src/shots.js` — deterministic staging for the maker's screenshots
- `game/src/main.js` — boot, frame loop, walk-then-act sequencing
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four real screenshots of the game, cover first

## License

MIT — see `LICENSE`.
