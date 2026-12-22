# Timber Tycoon

A first-person 3D logging game for **mouse and keyboard**. Walk a low-poly mountain valley,
fell trees with an axe or chainsaw, buck them into logs, haul them by hand or drive a horse,
ATV, skidder, forwarder or log truck, then run the sawmill and sell boards on a changing market.
Clear all six tracts, buy small upgrades, and find what an old logger hid in the trees.

**Play:** https://jackipconran.github.io/timber-tycoon/ (or double-click `index.html`).

## Controls
WASD walk or drive · mouse look · left button swing / cut / grab · E use · F set logs down ·
Tab office · Esc pause.

## How the code is laid out
No build step and nothing to install: it is plain HTML, CSS and JavaScript, with
[three.js](https://threejs.org) r160 loaded from a CDN.

| File | What's in it |
|---|---|
| `index.html` | The page: title screen, HUD and office markup, and the list of scripts |
| `css/style.css` | All styling |
| `js/core.js` | Helpers, game data (tools, rigs, mills, species, tracts, seasons, upgrades, keepsakes, goals), money |
| `js/sound.js` | Sound effects (made in code with WebAudio) |
| `js/world.js` | 3D scene, terrain, trees, yard, particles and weather, logs on the ground |
| `js/work.js` | Felling, clearing tracts, the machines |
| `js/player.js` | Walking, aiming, the sawmill, the hired crew |
| `js/ui.js` | Clock and seasons, the HUD, the office screens |
| `js/main.js` | Input, saving/loading, the main loop and start-up |

The scripts are ordinary `<script>` tags loaded in that order and **share one scope**: a name
declared at the top of one file is visible in all the others. Code that runs while a file loads
can only use things from files above it; code inside functions can use anything.

## Working together
No branches or pull requests: you both work straight on `main`.

1. Before you start: `git pull` to get the other person's latest changes.
2. Change, play-test (open `index.html`), run the tests.
3. Commit: `git add` the files you changed, then `git commit -m "what and why"`.
4. `git pull` again (in case they pushed meanwhile), then `git push`.

Try not to both rework the same file at the same time; say who's on what.

Codex and Claude Code both follow the rules in `AGENTS.md` (Claude Code reads it through
`CLAUDE.md`). Change the rules in `AGENTS.md` only.

## Tests
Needs [Node](https://nodejs.org) 22 or newer and Google Chrome. Each script opens the game in a
hidden Chrome, plays part of it and prints what happened; `PASS`/`FAIL` lines and an `ERRORS`
line at the end (`ERRORS none` is good). Screenshots go to `tests/shots/`.

```
node tests/felling.mjs
node tests/yard-and-mill.mjs
node tests/rigs-crew-save.mjs
node tests/crew-paths.mjs
node tests/pace-and-events.mjs
node tests/fall-guide.mjs
node tests/clearing-upgrades-ending.mjs
```

If Chrome isn't found, set `CHROME` to its path first.

## Saves
The game saves in the browser (localStorage key `timberTycoon.fp1`). Each browser and each
web address keeps its own save, so the play link, a local copy and the claude.ai version
don't share progress.
