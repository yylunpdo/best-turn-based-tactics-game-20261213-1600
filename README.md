# Emberfall Banner — Command 4 Heroes on a Living Grid: Move, Flank & Strike Through 12 Battles with Skills, Gear & Boss Fights

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/yylunpdo/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/yylunpdo/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game in plain static files — no build step, no
libraries, no network. Open `game/index.html` in a desktop browser, or run
`node serve.ts` and visit http://localhost:8080.

## The game

Four heroes — **Bram** the Banner Knight, **Wren** the Gale Archer, **Sola**
the Ember Mage and **Mira** the Tide Cleric — fight the rust-born across
**12 hand-drawn battles** on a living 12×9 grid:

- **Move, flank, strike**: blue tiles preview movement (Dijkstra over
  terrain), red outlines mark attacks, and every strike shows its forecast
  first — hit %, damage, flanking bonus, counter-attack — so a miss always
  explains itself ("MISS — Pine Forest cover!").
- **Terrain that changes the plan**: pine forest cover, rivers and bridges,
  shallows, high hills (+range), old walls, ember shrines that mend.
- **Skills with cooldowns**: Shield Bash stuns, Piercing Gale skewers a
  line, Fireball blasts 3×3 and sets enemies burning, Mending Tide heals.
- **Enemy AI that plays to win**: each foe scores every reachable tile for
  kills, damage, cover and safety, then moves and attacks in an animated
  enemy phase. Turn order, HP bars, status icons and a battle log keep
  every round readable.
- **Campaign progression**: coins and stars (36 to earn) between battles buy
  8 permanent gear upgrades in the camp shop; mission 6 (Vex, the Rust
  Herald) and mission 12 (the Emberfall Engine) are boss fights.
- Keyboard + mouse (arrows/WASD + Enter, Tab next hero, F skill, E end
  turn), WebAudio sound, seeded deterministic battles (`?seed=N`), save
  data in localStorage.

## Source layout

- `game/src/data.js` — hero classes, enemy kinds, terrain rules, gear, 12 missions
- `game/src/engine.js` — pure tactics rules: movement, forecasts, skills, AI, scoring
- `game/src/render.js` — canvas painting: grid, overlays, unit silhouettes, panels, map, shop
- `game/src/main.js` — screens, input, enemy phase, feedback, staged screenshot states
- `game/src/audio.js` — WebAudio synth (no audio files)
- `game/src/rng.js` — seeded deterministic random
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`, writes the dossier

Entered in the make.fun bounty:
https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600
