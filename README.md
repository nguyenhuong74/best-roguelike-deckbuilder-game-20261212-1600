[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/nguyenhuong74/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/nguyenhuong74/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Emberdeep Delve

A roguelike deckbuilder in the lantern-lit deep. You are **Wren, Lantern Keeper**,
descending 12 floors of an old ember mine to face **the Hollow King**.

## How to play

- **Fight turn-based battles**: play cards from your hand. Each card costs energy
  (you get 3 per turn, +1 on the first turn from your Lantern Charm). Attacks deal
  damage, skills grant block or draw cards, powers stay for the whole fight.
- **Read enemy intents**: every enemy shows what it will do next — attack, block,
  buff, or a nasty debuff — so plan your turn before you end it.
- **Win a fight** to choose 1 of 3 new cards and earn gold, then pick your next
  room on the branching map: combat, elite, rest site (heal or upgrade a card),
  shop (buy cards and relics, or remove a card), and finally the boss.
- **Build combos**: Vulnerable makes enemies take 50% more damage, Burn ticks
  every turn, Weak softens their attacks, and Strength grows your own hits.
  Relics (Lantern Charm, Stone Charm, Lucky Coal, Ember Shard) change how runs play.
- **Lose all HP and the run ends.** Beat the Hollow King on floor 12 to win.

## Contents

- **24 original cards** across attack / skill / power, **9 enemy types** (6 normal,
  2 elites, 1 boss), 4 relics, and a 12-floor branching map.
- Synthesized WebAudio sound effects — no audio files, no network, no libraries.
  Static files only: open `game/index.html` from any static server and play offline.

## Controls

- **Mouse**: click a card to select it, click again (or click an enemy) to play it.
  Click map nodes, reward cards, and shop buttons.
- **Keyboard**: `1`–`7` select / play a card, `Space` or `E` ends the turn,
  `Esc` opens the deck view, `Enter` starts a new run after victory or defeat.
- **M**: the speaker icon in the top bar toggles sound.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

## Source layout

- `game/src/state.js` — run state (hero, deck, piles, relics, map)
- `game/src/cards.js` — the 24-card pool, rewards, shop stock, relics
- `game/src/enemies.js` — 9 enemy types and their intent tables
- `game/src/combat.js` — turn rules, damage, intents, rewards
- `game/src/map.js` — branching node map generation
- `game/src/render.js` — all canvas drawing
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — WebAudio synth effects
- `game/src/shots.js` — deterministic `?shot=` states for screenshots
- `game/src/main.js` — bootstrap and frame loop
