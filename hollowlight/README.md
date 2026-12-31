# Hollowlight

A 16-bit style JRPG for the browser: HTML5 Canvas, Web Audio, plain JavaScript modules, no build step and no image or sound files. **This is Phase 1: the core engine, the data schema and a short playable slice.**

## Run it

The game loads JSON, so it needs a web server (opening `index.html` directly will not work):

```
npx serve hollowlight
```

Arrows or WASD move, **Z** confirms and talks, **X** cancels or runs, **C** opens the menu. Gamepads and touch work too.

## Phase 1 slice

Talk to Osric in Wickhollow, leave by the south path, follow the road east over the river, go north to Cinder Cave, and bring what you find back to him. What you say to him changes your reward and his later lines. The town well restores the party.

## How it fits together

| File | Job |
| --- | --- |
| `js/engine.js` | Canvas, fixed 60 updates per second, state machine, screen fades |
| `js/overworld.js` | `OVERWORLD`: grid movement, collision, NPCs, followers, transitions, encounters |
| `js/dialogue.js` | `DIALOGUE`: branching node graphs, typewriter text, choices |
| `js/battle.js` | `BATTLE`: speed-ordered rounds, abilities, items, rewards |
| `js/menu.js` | `MENU`: party, items, save, sound |
| `js/mechanics.js` | One battle mechanic per class |
| `js/data.js` | Loads and checks all JSON |
| `js/party.js` | Everything in a save file, levelling, story flags |
| `js/tiles.js`, `sprites.js`, `monsters.js` | Procedural art |
| `js/audio.js` | Synthesised sound effects and music |
| `js/input.js`, `ui.js` | Virtual pad; font, windows and lists |

States stack: `machine.push(State.DIALOGUE, {...})` opens one over the current state, `machine.pop(result)` closes it, and `machine.change(...)` replaces everything.

## Adding content

Content lives in `data/`. New maps and dialogue files must also be listed in `data/game.json`. Bad references show up on the title screen and in `node tests/check-data.mjs`.

**A map** (`data/maps/<id>.json`). `rows` is drawn with the characters in `data/tiles.json`; any size works. Positions are `[column, row]` from 0.

```json
{
  "id": "old_mill", "name": "The Old Mill", "music": "cave",
  "rows": ["#####", "#___#", "##_##"],
  "light": [{ "ambient": "#4c4c6c" }], "lantern": 66,
  "props": [{ "type": "chest", "at": [1, 1], "item": "herb", "count": 1, "flag": "chest_mill" }],
  "npcs": [{ "id": "osric", "sprite": "osric", "at": [3, 1], "facing": "left", "wander": 0, "dialogue": "osric" }],
  "spots": [{ "at": [2, 0], "dialogue": "signs#locked" }],
  "triggers": [{ "kind": "door", "at": [2, 2], "to": { "map": "world", "at": [20, 28], "facing": "down" } }],
  "encounters": [{ "tiles": ["cavefloor"], "rate": 0.06, "backdrop": "cave", "groups": [["duskbat", "gloop"]] }]
}
```

`triggers` fire when stepped on (`kind`: `door`, `cave`, `stairs` or `edge`). `spots` are invisible things to examine. Enemy groups hold one to three enemies.

**A dialogue** (`data/dialogues/<id>.json`). The first `start` entry whose `if` holds is used. Maps can jump to a node with `"id#node"`.

```json
{
  "id": "miller",
  "start": [{ "if": { "met_miller": true }, "goto": "again" }, { "goto": "hello" }],
  "nodes": {
    "hello": { "speaker": "Miller", "portrait": "osric", "text": ["Page one.", "Page two."], "set": { "met_miller": true },
      "choices": [{ "text": "Need help?", "goto": "help" }, { "text": "We know.", "goto": "again", "if": { "lamp_lit": true } }] },
    "help": { "text": ["Take this."], "give": { "item": "herb", "count": 1 }, "goto": "again" },
    "again": { "text": ["Mind the wheel."] }
  }
}
```

Nodes may also use `take`, `give: {"gold": 40}`, `heal: true`, `sfx`, and `branch` (a silent list of `if`/`goto`). An `if` compares story flags; `"item:herb": true` asks about the bag.

**Characters, abilities, items, enemies, sprites** are one JSON entry each; copy a neighbour. New class mechanics go in `js/mechanics.js`, new monster art in `js/monsters.js`, and new tiles need an entry in `tiles.json` plus a painter in `js/tiles.js`.

## Tests

```
node tests/check-data.mjs                                   # data and reachability
python3 -m http.server 8123 & node tests/play.cjs http://localhost:8123/    # plays the game (needs Playwright)
```
