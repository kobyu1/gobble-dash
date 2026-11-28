# Gobble Dash — a turkey escape game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/kobyu1/gobble-dash/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/kobyu1/gobble-dash/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

The turkey is NOT becoming Thanksgiving dinner. Outrun the farmer across
three stages — the farmyard, the barn, the kitchen — dodge the glowing oven
and the sweeping carving knives, grab the corn, and reach the green EXIT
gate. If the farmer spots you he chases; if you slip into a haystack he
loses your trail and searches nearby instead.

## How to play

- **WASD / Arrow keys** — run
- **Shift / Space** — Feather Burst dash (3 s cooldown, leaves a feather trail)
- **E** — hide in a nearby haystack (the farmer cannot see you; move to slip out)
- **P** — pause, **M** — mute, **R** — restart from an end screen
- Mouse: click the START / NEXT STAGE / PLAY AGAIN buttons

## Rules

- 3 lives. The farmer catching you, the oven, or a carving knife each cost
  one life; a feather pickup restores one. Lose all three and you are CAUGHT.
- Corn is worth 10 points; clearing a stage pays 250 plus a time bonus.
- Each stage has a 75-second clock. When it runs out the farmer gets
  enraged and faster — hiding is safe, but the clock keeps ticking.
- The farmer patrols waypoints, gets suspicious at a dash he hears, chases
  when he sees you (vision cone shown on the ground), and searches your
  last known spot when he loses you. He speeds up near the gate to corner you.

## Stages

1. The Farmyard — learn the ropes, 3 knives, no oven
2. The Barn — 5 knives, 1 oven, faster farmer
3. The Kitchen — 6 knives, 2 ovens, fastest farmer; reach the back door to ESCAPE

## Tech

Pure JavaScript, no libraries, no network requests, no audio files — all
sound is synthesized with WebAudio, all art is drawn on canvas in code.
`game/src/` splits the game by job: `config.js` (tuning), `random.js`
(seeded RNG), `input.js`, `audio.js`, `world.js` (stage layouts),
`player.js`, `farmer.js` (patrol / chase / search AI), `hazards.js`,
`render.js`, `shots.js` (deterministic screenshot scenes), `main.js`
(loop and state machine).

## Screenshots

Deterministic scenes via URL query (fixed seed): `?shot=start`,
`?shot=play`, `?shot=hide`, `?shot=end`, each with `&seed=N`.
See `shots.json`.

## Play locally

```
node serve.ts
```

then open http://localhost:8080.
