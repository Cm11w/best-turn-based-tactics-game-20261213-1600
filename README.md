# HIVEFRONT — swarm-link bees defend the giant hive

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Cm11w/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Cm11w/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A bright meadow tactics game built around one formation: **the Swarm
Link.** Bees standing side by side link with a thick gold line, and every
link adds +2 damage and +1 defence. Hold the formation and the swarm hits
like a hammer; break it to chase a wasp and you sting alone.

- **5 bee classes**, each with its own silhouette: Guard (shield tank),
  Lancer (range 2 pierce), Scout (move 6, acts first), Pollen Medic
  (heals and cleanses), Bumble (AoE slam). **5 wasp kinds** answer them:
  Raider, Spitter (range 3), Brute, Venom (poison), and the crowned
  **Queen Hornet** boss, who ring-stings crowds and calls fresh raiders.
- **12 abilities**: two per class plus two shared hive powers paid in
  pollen, Honey Surge and Pollen Burst. Cooldowns, poison, sticky honey,
  stun, shields and marked prey all resolve on the board.
- **Initiative activations**: units act one at a time in speed order,
  exactly as the turn-order bar shows. Blue tiles are movement, red tiles
  are sting range, and hovering a wasp previews exact damage, hit chance,
  cover and Swarm Link bonus before you commit. Misses say why.
- **Terrain that changes the plan**: blooming flowers heal and pay pollen
  on alternating rounds, sticky honey costs double movement, tall leaves
  give cover, rocks block, and the giant hive has its own HP to defend.
- **6 campaign missions** (rout, defend the hive, kill the Queen),
  **Skirmish** on a seeded meadow, and a **Daily Seed** battle that is the
  same for everyone all day. Enemy AI scores every reachable tile and
  target: spitters keep distance, venom hunts the medic, raiders rush the
  hive on defend maps.

## How to play

| Input | Action |
| --- | --- |
| Click blue tile | Move the active bee |
| Hover / click a wasp | Damage preview / sting |
| Click ability, then target | Use one of 4 abilities |
| Arrows / WASD | Move the cursor |
| Enter / Space | Confirm tile |
| Tab | Preview the next bee |
| 1–4 | Choose ability |
| E | Wait / end turn |
| Esc | Cancel targeting |
| H / M / R | Help / mute / restart |

## Run it

Static files, no build step, no network. Serve the folder and open the game:

```sh
node serve.ts
# then open http://localhost:8080
```

Hand the entry in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`,
which copies `game/` and `screenshots/` out and writes the dossier.
Deterministic seeds work via `?seed=`; screenshot states via
`?shot=cover|battle|missions|victory`.

## Structure

The source is split one job per file under `game/src/`: `config` (layout),
`rng` (seeded randomness), `maps` (6 missions and the skirmish generator),
`units` (5 bee classes, 5 wasp kinds), `terrain`, `pathfinding`
(Dijkstra over terrain costs), `combat` (Swarm Link and damage preview),
`abilities` (all 12), `ai` (wasp target scoring), `state` (initiative
flow), `render-board`, `render-units`, `render-hud` and `render-screens`
(painters), plus `input`, `audio`, `shots` and `main`. All art is drawn in
canvas, all sound is generated with WebAudio, and there are no external
assets, fonts or libraries.

The four screenshots show a linked formation mid-battle with move and
sting overlays and a lethal damage preview, the Queen Hornet ring-stinging
the swarm, the campaign map with all six missions and five bee classes,
and the victory screen with mission statistics.

MIT licensed. An original game: its own swarm, meadow, art and sounds.
