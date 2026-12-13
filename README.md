# Emberline Wardens — a turn-based tactics game

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wx123ai/emberline-wardens/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wx123ai/emberline-wardens/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

The emberline is dark. Four wardens walk east across **three maps** — Ember
Ford, Pine Hollow, and the Keeper's Gate, where the map ends — to defeat the
Ashen Keeper and light it again.

An original entry for the make.fun
["Make the best turn-based tactics game"](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
bounty.

## How to play

- The first screen is the battle: an 11×8 **grid**, your wardens and the
  enemy force on it, blue **move tiles** and red-hatched **weapon range**
  already drawn for the active unit, and the **TURN ORDER** bar across the
  top showing exactly who activates next.
- Units activate one at a time in **speed order**. On an activation a unit
  may **move once and act once**, in either order: attack, heal, use its
  ability, or wait.
- Click a glowing enemy to see the **forecast** — damage, hit chance, a
  killing blow, and the counter you would take — then click again to
  confirm. Terrain is in the numbers: forest +2 defence and −15% to be hit,
  hills give ranged units +1 range and +2 damage, rocks block shots, rivers
  block everyone except wraiths, and ember shrines mend 4.
- Four wardens, four jobs: **Wren** the Bladewarden (Cinder Arc hits every
  adjacent enemy), **Pip** the Longbow (range 2–3, Pinning Shot roots),
  **Sable** the Embermage (splash damage, Nova blast), **June** the Lantern
  Cleric (heals 10, Dawn Bell mends everyone).
- Five enemy kinds with real AI: husks, poison spitters, a slag brute,
  flying tide wraiths that hunt your softest warden, and the Ashen Keeper,
  whose Gate Slam punishes wardens who crowd it. Enemies pick tiles by
  expected damage, kills, terrain and danger — they will take the forest
  and shoot your cleric.
- Clear a map to rest, mend, and choose 1 of 3 **blessings** that last the
  campaign. Clear the Keeper's Gate to win; lose every warden to fall.
- Mouse, or keyboard: arrows/WASD cursor, Enter confirms, Tab cycles
  enemies, 1 attack · 2 ability · 3 heal · 4 wait, E ends the activation,
  Esc cancels, H help, M mute, R restart. `?seed=` replays a run exactly.

## Play it

```sh
node serve.ts
# open http://localhost:8080 in a desktop browser
```

No build step, no network: `game/` is plain static files
(`game/index.html`, `game/style.css`, ES modules under `game/src/`),
all art is hand-drawn inline SVG, all sound is synthesized with WebAudio.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the kit's `vendor/makefun-game.ts`.

## Files

- `game/index.html` — the page shell: turn-order bar, board, side panel.
- `game/style.css` — parchment board, move/range overlays, unit plates.
- `game/src/data.js` — unit classes, terrain, the three maps, blessings.
- `game/src/state.js` — the rules: speed-order activations, Dijkstra
  movement over terrain costs, forecasts with counters, abilities, enemy AI.
- `game/src/render.js` — grid, overlays, turn order, unit card, forecast, log.
- `game/src/art.js` — inline SVG wardens, enemies and terrain marks.
- `game/src/audio.js` — synthesized WebAudio sound effects.
- `game/src/main.js` — mouse/keyboard input, enemy animation, overlays,
  deterministic `?shot=` screenshot scenes.
- `game/src/rng.js` — seeded RNG so runs and screenshots replay exactly.
