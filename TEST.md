# Emberline Wardens — test notes

## Logic simulation (headless, state.js only)

A greedy bot (best move+attack combo by expected damage, heals when a
warden drops under 55%, abilities when useful, first blessing offered)
played 60 seeded full campaigns across all three maps: 30 won / 30 lost /
0 stuck. A human reading forecasts, holding forests and hills, and
choosing blessings deliberately does better; the campaign is completable
and never soft-locks. An earlier balance pass (weaker wardens, one-tile
ford) went 2/60 with ford stalemates; the ford was widened and stats
retuned to reach the numbers above.

## Browser test (headless Chromium via playwright-core, 1280×820)

- First screen: 88 grid tiles, 17 blue move tiles and 11 red range tiles
  drawn for the active warden, 9 turn-order chips, objective naming the
  map, the enemy count and where the campaign ends.
- Clicking a move tile moves the warden (battle log confirms); ending
  activations advances through wardens into animated enemy turns, with
  enemy attacks, poison and a counterattack all resolving in the log.
- No console errors, no page errors, no external network requests
  (all requests are the game's own static files).

## Screenshots (real renders, `?shot=` scenes in game/src/main.js)

1. `1-cover.jpg` — Ember Ford mid-battle: grid, blue move tiles, red
   weapon-range hatch, TURN ORDER bar, five labeled enemies, forecast
   panel open (8 damage at 88%, no counter).
2. `2-nova.jpg` — Pine Hollow: Sable's Nova forecast on the Slag Brute,
   wraiths across the river, turn order showing enemy speed.
3. `3-boss.jpg` — The Keeper's Gate: the Ashen Keeper inspected, Wren's
   move tiles and range drawn, objective stating where the map ends.
4. `4-blessing.jpg` — map cleared: choose 1 of 3 campaign blessings.

## Hand-in

`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes game/,
screenshots/ and dossier.json without refusal; two runs are byte-identical.
