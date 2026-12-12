# emberdeck-roguelike

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/yutostore-ind/emberdeck-roguelike/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/yutostore-ind/emberdeck-roguelike/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberdeck — Climb of the Ash Tower.** A complete roguelike deckbuilder in
the browser: climb 14 floors of branching rooms, draft a deck card by card,
read every enemy's intent before it hits, and face Vesskar, the Ash Wyrm.

Combat is the full loop: 3 Energy a turn, draw 5, Block that fades, Poison
that ticks, Weak and Vulnerable, Strength and Dexterity, powers, exhaust,
potions, and an End Turn button that totals the incoming damage against
your Block. Between fights you choose your road on the map — fights, elites
(relic rewards), rest sites (heal or upgrade), a shop (cards, relics,
potions, card removal), strange events and treasure rooms. 30 original
cards with upgrades, 9 original creatures with readable intents, 10 relics,
6 potions, seeded runs, run stats, and synthesized WebAudio sound. All art
is hand-drawn SVG in code; the game runs offline from static files with no
build step and no network.

Played with mouse (click a card, then a target) and keyboard (1–9 play a
card, E end turn, D deck, M map, Esc cancel).

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Hand-in check (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source layout, one job per file: `game/src/combat-engine.js` is the pure
turn logic (node-testable), `card-library.js` / `enemy-bestiary.js` /
`relic-vault.js` are the data, `map-generator.js` grows the branching
tower, `render-views.js` draws every screen and creature, `audio-synth.js`
makes every sound, `seeded-random.js` makes runs reproducible, and
`main.js` runs the climb.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
