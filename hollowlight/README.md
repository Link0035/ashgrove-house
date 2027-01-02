# Hollowlight

A 16-bit style JRPG for the browser: HTML5 Canvas, Web Audio, plain JavaScript modules, no build step and no image or sound files. Built in phases: **Phase 1** is the engine, data format and first town; **Phase 2** is the battle system, equipment and first boss; **Phase 3** is the world map, riding birds, the airship and the pixel-art sprites.

## Run it

The game loads JSON, so it needs a web server (opening `index.html` directly will not work):

```
npx serve hollowlight
```

Arrows or WASD move, **Z** confirms and talks, **X** cancels or runs, **C** opens the menu, **M** the world map (arrows step through the places you know). Gamepads and touch work too.

## What you can play

Talk to Osric in Wickhollow, leave by the south path, follow the road east over the river, go north to Cinder Cave, take the stairs down, and bring what you find back to him. Something is guarding it. What you say to him changes your reward and his later lines. The town well restores the party.

The story has eleven chapters, listed under **Map** in the menu, and all eleven can be played, from the first lamp to the credits. Chapter 1 is on foot. Its end earns striders: press **Z** on open ground to whistle for them, hold **X** to gallop, **Z** to get off. They cross rivers and never meet monsters. Chapter 5 ends with the airship: **Z** beside it to board, **Up** flies, **Left** and **Right** turn, **Z** lands on open ground.

## How it fits together

| File | Job |
| --- | --- |
| `js/engine.js` | Canvas, fixed 60 updates per second, state machine, screen fades |
| `js/overworld.js` | `OVERWORLD`: grid movement, collision, NPCs, followers, transitions, encounters |
| `js/dialogue.js` | `DIALOGUE`: branching node graphs, typewriter text, choices |
| `js/battle.js` | `BATTLE`: the flow of a fight, player choices, rewards |
| `js/battle-rules.js` | Turn order, damage, statuses, enemy and boss decisions |
| `js/battle-view.js` | Draws the battle and the turn-order strip |
| `js/menu.js` | `MENU`: party, equipment, items, magic, map, tales, errands, save, sound |
| `js/shop.js` | `SHOP`: buying, selling and learning spells |
| `js/mechanics.js` | Each hero's passive and special command |
| `js/data.js` | Loads and checks all JSON |
| `js/party.js` | Everything in a save file, levelling, story flags |
| `js/story.js` | Chapters, known places, directions in dialogue |
| `js/flight.js` | The airship's Mode 7 view and landing |
| `js/tiles.js` | Procedural terrain, props and backdrops |
| `js/art/` | Letter grids for every character, creature, vehicle and shop fitting |
| `js/sprites.js`, `monsters.js`, `vehicles.js` | Stamp those grids onto 1x canvases |
| `js/audio.js` | Synthesised sound effects and music |
| `js/input.js`, `ui.js` | Virtual pad; font, windows and lists |

States stack: `machine.push(State.DIALOGUE, {...})` opens one over the current state, `machine.pop(result)` closes it, and `machine.change(...)` replaces everything.

## Battle rules

- **Turn order.** Each unit waits `1000 / speed`, times the `delay` of its last action. Defend is 0.6, items 0.8, a normal action 1. The strip at the top shows the coming turns and updates as you move the cursor.
- **Party.** Exactly four heroes. Each has one passive and one special command, chosen by name in `characters.json` and tuned by numbers there:

| Hero | Passive | Special command |
| --- | --- | --- |
| Wren, Fighter | Momentum: attacks in a row hit harder | **Finisher** spends it; three stacks push the enemy's turn back |
| Sable, Red Mage | Two Schools: a black spell makes the next white one free, and back | **Dualcast** casts one of each in a turn |
| Bram, Paladin | Cover: protects allies below a third of their HP | **Oath** takes every single hit and strikes back |
| Maeve, Sage | Foresight: shows what enemies will do | **Rewrite** erases an enemy's plan and delays it |

- **Equipment.** Three slots: `weapon`, `armor`, `accessory`. Pieces add stats and may set the attack `element`, `resist` elements or make the wearer `immune` to poison.
- **Statuses.** `poison`, `guard` (half damage) and `cover`, counted in the target's own turns.
- **Bosses.** Set `boss: true` and list `phases`. A phase lasts until HP falls to its `until` fraction and can change stats, weaknesses and actions. `pattern` loops through actions in order; without one they are picked by `weight`.

## Towns, shops and inns

Every town has four buildings, marked by the sign beside the door: equipment, items, magic and an inn.

- **Shops** are listed in `data/shops.json`: a `name`, a `kind` (`gear`, `item` or `magic`), the `stock`, and `later` stock that arrives with a story flag. Prices sit on the goods themselves (`price` in `items.json`, `equipment.json` and `abilities.json`). Shops buy at half price; anything without a price cannot be sold.
- **Magic shops** teach an ability to one hero. `for` lists who can learn it, and the save keeps it in `learned`. Healing spells also work from the menu.
- **Inns** restore HP and MP, and the party wakes there after a defeat. A party that cannot pay is let in free. Wells restore HP only.
- **Counters.** A tile with `"counter": true` lets the player talk to whoever stands behind it.

## The heroes' tales

Each hero has a story of their own, tracked under **Tales** in the menu and listed in `data/tales.json`: three `steps` (a `goal`, the flags that finish it, a `place` for the map, and an `if` for when it opens) and two `paths`. The dialogue is in `data/dialogues/` under the hero's name. The last choice sets `<hero>_path`, and that path changes the hero's special command for good. Sable's, Bram's and Maeve's tales finish chapters 6, 7 and 8.

Every tale ends in a fight with its own rule, set on the `battle` trigger of the map or on the enemy:

| Tale | Rule | Where |
| --- | --- | --- |
| Wren | `"party": ["wren"]`: she fights alone. Pushing the turn back breaks a `breakable` action | trigger, enemy action |
| Sable | `"studies": true`: the same action twice in a row does a fifth of the damage | enemy |
| Bram | `"hold": { "turns": 12, ... }`: won by lasting that many enemy turns | trigger |
| Maeve | `"doom": { "lines": 9, ... }`: lost when the enemy has taken that many turns; Rewrite wins two back | trigger |

`retry` on a battle trigger puts the party back at a given spot after a defeat, rested and with their gold.

## Cheats

**Cheats** in the menu multiplies the EXP and the gold from fights and thankful people by 2, 4, 8, 10 or 20, each on its own (`times` in `js/party.js`). It is kept in the save file, and `x 1` is the game as it was balanced. Chests and selling stay the same.

## Saving

Maps with `"save": true` (every town with its houses, and the overworld) let the party save from the menu at any time, also while riding or flying. Everywhere else it takes a save lamp: a `savelamp` prop with `"dialogue": "signs#save"`. There is one in each town square and one before each big dungeon fight. In dialogue, a node with `"save": true` writes the save file.

## The finale

Hollow Spire opens once Wren's tale and chapters 6 to 10 are done. The first two floors, the landing and the top are the maps `spire_1` to `spire_top`, with their words in `data/dialogues/spire.json`; between them are seven more, `sp_*`, with theirs in `data/dialogues/crown.json`. Four of those are walked by one hero alone (`"alone": "wren"`), and two end with a guardian, the Snuffer and the Stairwright, each of whom opens a stair back down to the door. In a watched room (`"watch": {"flag", "start", "area", "keep", "at", "dialogue"}`) the figures at `at` take a step for every step of hers, unless they are in front of her; being caught starts the room again, and every third time there is one fewer. Things that can be pushed slide on `ice`. At the top, and the last fight uses one more rule: `"mend": true` on a boss phase. That form cannot be hurt: Attack becomes Look, and the fight ends after as many looks as the phase asks for (`looks`), with the text in `won`. A phase may also change the boss's `art`. The seven lamps are lit on the way up and have no effect on the fight.

## Sprites

Every sprite is a letter grid: one letter is one pixel, coloured by an indexed palette of at most 15 colours. The start-up check rejects larger palettes, uneven rows and pure black.

- **Characters** (`js/art/people.js`): 16x24 frames made of a head, a body and legs, plus battle stances. `data/sprites.json` picks the head, body and colours; give each colour set as shadow, middle, light, moving from cool to warm. Weapons are separate sprites with their own palette.
- **Creatures and the airship** (`js/art/creatures.js`): 64 to 96 pixels wide for enemies, up to 128 x 120 for the great beasts (`tools/beasts.mjs`). An entry may have several palettes, chosen by `colors` in `enemies.json`. The grids were laid out with `tools/draw-monsters.mjs`; edit letters by hand, or change the layout and run that script, which overwrites the file. Recoloured enemies take their palettes from `tools/recolours.mjs`, where one line names the colour ramps. A new design also needs its face position in `js/monsters.js`.

## Enemies

There are 252: 24 story bosses, 27 bosses of side stories and the hunt for the four weapons, 12 great beasts and 24 creatures of the Unlit Shore (both below), and 165 regular ones. Two of those, the Deckhand and the Lodger, live only in the Buried Sea, and the wasps, wax men, puppets and audiences of Waxcombe and Motley are 4 designs in 14 colours, and the drowned, toads, coats, tents and tallymen of the well, the far bank and the eighth camp 5 designs in 17, and the sheets, dolls, bears and teeth of the Sleeping Hill 4 designs in 12 (`tools/bedtime.mjs`); the others are 7 designs in up to 18 colours, one for every step of the journey, each stronger than the last: Wickhollow, Cinder Cave, Fernreach, Saltmere, the lighthouse, Millrace, Emberholt, the foundry, the Conclave's lands, the northern snow, Oathkeep, the library, the glassworks, the Buried Sea, and the two floors of the Hollow Spire. `enemies.json` lists each design from weakest to strongest area by area, and `tests/check-data.mjs` checks that order and that every enemy is met somewhere.

## Errands

Twenty-six side stories, tracked under **Errands** in the menu and listed in `data/errands.json`. None of them is ever needed for the main story, and `check-data.mjs` makes sure of it. Somebody who wants help has a small speech bubble (an NPC with `"errand": "<id>"`), and places with something left to do get a green dot on the map.

| Errand | Who, and where | Opens after |
| --- | --- | --- |
| Nine Letters, Late | Nell, Wickhollow; one letter in each of eight towns | chapter 1 |
| The Ones Not Home Yet | Hob, Fernreach | the striders |
| The Wrong Light | Dell, Saltmere (`sl_*`) | the lighthouse |
| Holes | Liss, Millrace (`mr_store`) | the mill |
| A Bridge, As Asked | Corin, Emberholt (`eb_*`) | the airship |
| Six Goats, and Gerald | Anni, Hearthmoor (`hm_*`) | the airship |
| Tomorrow, in His Own Hand | Ambrose, Dustwell (`db_*`) | chapter 7 |
| The Town in the Marble | Tilly, Glassford (`gm_town`) | the glassworks |
| To Whoever Is Still Up | Nell again (`dl_*`) | the first eight |
| The Queen Who Forgot Summer | Linnet, Waxcombe (`hv_*`) | the striders |
| The Long Third Act | Fenella, Motley (`ps_*`) | chapter 5 |
| A Boat for Nobody | Hesper, Glassford (`bt_*`) | the glassworks |
| What the Well Says | Nila, Dustwell (`wl_*`) | the Buried Sea |
| The Eighth Camp | the guide, Last Light (`ec_*`) | the glassworks |
| The Hill That Could Not Sleep | Clem, Softly (`sg_*`) | chapter 6 |
| The Third Room | Perrin, the inn at Wickhollow (`rt_*`) | the striders |
| The Strider Cup | Bex, Fernreach (races on the world map) | the striders |
| Eight Corners | Marl, the inn at Saltmere (`tv_store`) | chapter 3 |
| The Hunter's List | Dagny, Emberholt (`hl_den`) | the airship |
| Question Nine | the clerk, the Conclave (`qn_cellar`) | chapter 5 |
| The Whole Night | Jory, Oathkeep (`nw_wall`) | chapter 7 |
| The four weapons, and Four Who Never Came | Marrow, Last Light (`un_*`, `ux_*`, `ur_under`) | the glassworks |

An errand has an `if` for when it opens, the flag that means it was `took`, a suggested `level`, and `steps`. Each step has a `goal`, the flags that finish it (`done`) and its `places`: one for all of them, or one for each flag. `"slay": {"art", "count"}` counts beaten enemies of one kind instead. The words are in `dialogues/favours.json`, `post.json` and `rounds.json`, and the new bosses in `tools/strays.mjs` and `tools/nobodies.mjs`.

**Waxcombe and Motley** are two towns off the story's road, each with a large dungeon of its own, its own wild monsters round about, and shops a step better than the towns before. Their words are in `dialogues/shows.json`, their monsters in `tools/combstage.mjs`. *Waxcombe* (south of Emberholt, by strider) keeps bees, and the bees have sealed themselves in: the Great Hive has six floors, where a lit taper melts doors of wax. *Motley* (north-east, beyond Lamp's End) is a fair whose Playhouse has been in its third act for a year: ropes change the scenery, and with it which holes have a bridge; then a marionette that mirrors you, ushers who move behind your back, trunks to push, and the Prompter. How the play ends is the player's choice (`play_end`), and the town talks about it.

**Softly and the Sleeping Hill** fill the middle of the eastern continent. Nobody in the town raises their voice, because the hill next door is a boy asleep, and since the lamps went out he has had a bad dream. The way in is his mouth: two rooms where his breath carries the party over the gullet, then the dream itself, a bedroom where drops make the party small and cake makes them big, and a landing with both. How he is put back to sleep is the player's choice (`tump_end`). The words are in `dialogues/hush.json`.

**The ultimate weapons and armour.** Each hero has one of both. The weapon lies under a secret place, behind a trial that the hero walks alone (`"alone"`) and a boss that all four fight: Wren under the Lone Isle (a maze with hardly any light), Sable under the Glass Isle (a twin), Bram under the Sealed Valley (shields to push), Maeve Where It Fell (ice). The armour is in a `relic` box that opens for whoever carries the weapon: in the bell loft at Saltmere, the Closed Stacks, the old barracks and the library's returns room. With all four weapons there is one more fight, under the Ring of Nine, against four at once.

**Races.** `races` in `world.json` lists `flags` to reach in order, within a number of `steps`, and what is said when it is `won`, `lost` or may not `stop`. A dialogue node with `"race": "<id>"` starts one and travels to its starting line. `check-data.mjs` finds the best route and makes sure that the limit is fair. The code is in `js/race.js`. A node with `"flip": ["flag"]` turns flags over, which is how the lamps of the third room change their neighbours.

## The three continents

The story begins on the western continent and ends on the eastern one, which is about nine tenths as large. `tools/build-world.mjs` builds the west first and then grows the east around its old coast (`growEast`), so the west never changes. Glassford, Hearthmoor and Dustwell are the eastern towns: each has an inn, shops with stronger gear than Emberholt's, and new lessons. Three secret places lie between them: the Ring of Nine, the Salt Cellar and Where It Fell.

**The older dungeons** have grown. The maps are `cinder_galleries`, `cinder_works`, `fern_gate`, `fern_wood_1` to `_4`, `fern_glade`, `fern_choir`, `light_t1` to `_t3` and `light_bell`; what is said in them is in `deep.json`, and their three guardians are drawn in `tools/wardens.mjs`.

- Cinder Cave: the Smoke Galleries (two live coals for three braziers; roots draw back from the brazier with the same number of notches) and the Ore Works (two levers send one cart to four places).
- Fern Hollow: a tune to ring backwards, then a wood where only the path with a gold feather leads on. One wrong path is worth taking.
- Saltmere Light: three floors around one stair. Every red wheel turns it on all three at once. After the Lantern Angler a short way down opens.

- The Old Foundry (`fy_belts`, `fy_sort`, `fy_moulds`): belts carry the party along, and levers turn them round. Copper, tin and a wax pattern make the key to the lower floors.
- The Conclave (`cn_rooms`, `cn_mirror_1` to `_3`, `cn_stacks`, `cn_prize`): three questions whose answers are on the shelves, then mirror halls where the reflection walks the other way round. Stand on both seals at once. The third hall is optional and has a prize.

The words for these two are in `works.json`, and their guardians in `tools/masters.mjs`. A `belt` prop runs the way its `state` says (`up`, `down`, `left` or `right`). A map with `"twin": {"at", "axis": "x" or "xy", "flag", "seals": [yours, the reflection's]}` is a mirror room; `flag` is set when both stand on their seals.

**The stilled mill**, near the weaving town of Millrace, comes before the airship and has six floors: the yard, the Sluice Halls (one river for three basins: a full one floats its boards, an empty one can be walked), the Weaving Floor (every cord swaps red cloth for blue), the Drying Loft (mind the hole), three brakes under the wheel, and the Wheel Pit, with two bosses (`tools/mill.mjs`) and seventeen chests. Millrace and the mill were added after the west was finished: `LATER` in `tools/build-world.mjs` holds their places and roads. A chapter's `passed` flag in `story.json` keeps older saves that are already further on from being sent back.

**Oathkeep and the library** go down as well. Under Oathkeep are two floors of ice and the old barracks (`ok_*`), which hold two of the three loads of wood and the Muster. Behind the library's three bolts are two trolley rooms, the Early Drafts and the Bindery (`lb_*`), with the Unbound. Their words are in `data/dialogues/cold.json`. Two things are new for maps: on the tile `ice` (`i`) the party keeps going until something stops it, and `"push": {"type": "trolley", "flag": "...", "at": [[x, y]], "plates": [[x, y]]}` puts things in a room that can be pushed but not pulled. The flag is set once every plate has one. Give such a room a cord that sends the party back to its entrance, which puts everything back.

**The glassworks**, outside Glassford, has five floors: a yard, the Cooling Halls (turn mirrors until daylight reaches the door), the Mirror Gallery (only an honest mirror lets you through), the Sand Cellars (three levers, one right order) and the Great Furnace, with two bosses (`tools/glassworks.mjs`) and eleven chests. The Spire stays shut until its lantern has clear glass, and oil.

**The Buried Sea**, under a pier in the desert by Dustwell, has eight floors (`lh_*`): the Dry Pier, two stretches of old sea bed, the ship Patience (four bells, one right order), Fog on Deck (a shanty gives the way), the drowned town of Low Harbour with an inn and a shop, the Long Ebb and the Harbour Light, with two bosses (`tools/harbour.mjs`) and nineteen chests. Its words are in `data/dialogues/harbour.json`. A map with `"tide": {"dry", "wet", "flag", "dialogue"}` has a tide: the tile `seabed` (`l`) is bare for `dry` steps and under water for `wet`, over and over, until the flag is set. Whoever is still out there when it comes in is put back on the last high ground. Each step taken counts, and so does leaning on the water. A gap in such a map can be crossed if it is no more than `dry` steps from rock to rock.

Regular enemies in the east were made about two and a half times as strong in attack and half as tough again when this chapter was added, and most fights in the open there are against two or three. At the right level a party now needs a rest after about a dozen.

The third, the **Unlit Shore**, lies to the south and is only for training: the story never needs it, and only the airship reaches it. `tools/unlit-shore.mjs` grows it in 128 new rows below the older map, so nothing else moves. It has one town, Last Light (bone gear, star tonics, three new lessons), and seven hunting grounds. Each has its own ground tile, its own enemies and a camp with a lamp to save at, a free bed and two chests:

| Ground | Camp | Level |
| --- | --- | --- |
| Grey ash | Cinder Camp | 15 |
| Moss under glowing caps | Gallows Camp | 21 |
| White bones | Camp of Ribs | 28 |
| Burning rock | Slag Camp | 36 |
| Black water | Drowned Camp | 45 |
| Blue ground without a sky | Camp Without Stars | 56 |
| Red earth, behind the black glass | The Last Fire | 70 |

At the level given, eight to ten fights earn a level and the party needs a rest after about a dozen. About eight levels too early, the first few fights usually end it. Its twelve designs are in `tools/unlit.mjs`; each returns deeper in with its `dread` palette.

## The great beasts

Twelve optional bosses wait in hidden caves, six on each side of the sea. A wanted board in every town names some of them, with a level and a direction. The fight asks first, cannot be fled, and gives about two levels' worth of EXP, a lot of gold, and a treasure behind the beast. Their art is in `tools/beasts.mjs`, their caves are the maps `lair_*`, their words `data/dialogues/hunts.json`, and their places `LAIRS` in `tools/build-world.mjs`. A dialogue node with `"leave": true` before a battle calls it off.

| Beast | Level | Beast | Level |
| --- | --- | --- | --- |
| Old Mossjaw | 14 | Judge Nobody | 27 |
| Lady Thistle | 16 | The Winter Marshal | 30 |
| The Toll Taker | 18 | The Second Draft | 33 |
| The Salt Widow | 20 | Verdigris | 36 |
| Kiln Heart | 22 | The Glass Queen | 40 |
| Moonjaw | 24 | The First Shadow | 45 |

In simulated fights a sensible party loses at four levels below, wins about half the time at the listed level, and wins at five above.

## The gloom

Seven patches of dead, violet ground on the world map are optional danger zones (`glooms` in `world.json`, code in `js/gloom.js`). Enemies come from areas further on and are stronger than their kind (`power`), running away is harder, and striders do not stop there. In return fights give `bonus` times the EXP up to `level` (the party's average); each level above takes .35 off, down to a fifth, so no patch can be farmed for ever.

| Patch | Where | By | Level |
| --- | --- | --- | --- |
| Snuffed Field | south-east of Wickhollow | foot | 6 |
| Weeping Fen | west of Fern Hollow | foot | 8 |
| Drowned Meadow | south-west of Saltmere | strider | 10 |
| Cold Hearth | south of Emberholt | strider | 12 |
| Unlit Wood | east of the Conclave | airship | 14 |
| Lamp's End | beside the Hollow Spire | airship | 20 |
| The Long Dark | south-west of Softly | airship | 24 |

The strengths were set so that a well-played party of the right level wins about six fights in a row on one bag of supplies, and one three levels short wins one or two. To move a patch, change its `at` and run `node tools/build-world.mjs`, which paints the ground.

## The world map

`node tools/build-world.mjs` grows the 512x384 world (the first 256 rows from its `SEED`, then the Unlit Shore): moving plates raise ranges and open seas, coasts are warped, wind from the west leaves rain shadows, and rivers run downhill to the sea. It then sets out the towns, roads and landmarks and updates every map that leads to them. It refuses a world where the story cannot be finished with the travel it has granted. `--search 1 200` lists seeds that work.

- A tile with `"pass": ["bird"]` can be crossed by striders; `"land": true` lets riders get off and the airship land.
- `data/story.json` lists the chapters: `done` flag, target place and the travel each one `grants`. The data check proves the airship arrives near the middle of the story.
- `{way:wickhollow:saltmere}` in dialogue becomes a real direction, so text stays right when the world changes.
- World encounter zones use `near` to pick monsters by the closest landmark. A `talk` trigger starts a conversation when stepped on.

## Adding content

Content lives in `data/`. New maps and dialogue files must also be listed in `data/game.json`. The files in `data/schema/` are JSON Schemas for the party, abilities, equipment and enemies; editors such as VS Code use them for hints. Bad references show up on the title screen and in `node tests/check-data.mjs`.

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

`triggers` fire when stepped on (`kind`: `door`, `cave`, `stairs` or `edge`). A `battle` trigger runs a scripted fight once: see the end of `cinder_depths.json`. Props and triggers may carry an `if`. `spots` are invisible things to examine. Enemy groups hold one to three enemies, and a scripted fight up to four.

**Echoes, stones and doors that count** (`js/rooms.js`). Three kinds of room share their rules with the tests, and `check-data.mjs` solves every one of them (`ROOMS=1` prints the answers).
- `"echo": {"delay": 8}`: the party's own steps follow them, that many steps late. An `echogate` has `"hold": [[x, y]]`, the `echoplate` that keeps it open, and a `flag`, set once somebody has gone through. With two plates, both must be pressed at the same moment. It only works if the walk from plate to gate has the right length, and odd or even matters.
- `"stones": {"flag", "start", "facing", "dialogue"}`: each `stepstone` tile (`&`) sinks when it is left. Using all of them in one walk sets the flag; running out of stones starts again from `start`.
- `"stand": [{"at": [[x, y], ...], "flag"}]`: the whole party must cover these `footmark`s at once. `"fifth": {...}` is a condition: while it holds, somebody else walks at the end of the line.

**Breath and size** (also in `js/rooms.js`, and solved by `check-data.mjs`, which also proves that no step leaves the party stuck).
- `"breath": {"in": "up", "every": 5, "pull": 3, "start", "dialogue"}`: every fifth step a breath comes, in and then out by turns, and carries the party up to three tiles, also over the `gullet` (`2`). Whoever stops over it starts again from `start`.
- `"grow": true`: the party comes in big. `drops` make it small and `cake` big again. A `mousehole` (`5`) is only for small people and a `widegap` (`6`) only for big ones; a `weighplate` needs somebody big and sets its `flag`, which opens a `toygate`. The wind does not move big people.

**A flame to carry.** A map with `"taper": {"steps": 26, "first", "draught", "burnt"}` (the last three are dialogues, each shown once) lets the leader take a light from a `tapers` prop. It burns for that many steps, and a `draught` prop puts it out. Any prop with `"melt": "<flag>"` and a `dialogue` for cold hands needs the flame, such as a `waxdoor` or a cold `brazier`. `check-data.mjs` makes sure that every one of them is near enough to a light (`TAPER=1` prints the distances). A tile with `"slick": true` keeps people sliding, and `watch.type` names the prop that the watchers look like.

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

Nodes may also use `take`, `give: {"gold": 40, "exp": 100}`, `heal: true` (or `"hp"`), `pay: 20`, `rest: true` (a night's sleep), `shop: "wick_item"` (opens it, then follows `goto`), `travel: {"map", "at", "facing"}`, `dark: true` (a night scene), `sfx`, and `branch` (a silent list of `if`/`goto`). A `goto` may name another file, as in `"bram#night"`. Props, people, spots and triggers can all carry an `if`. An `if` compares story flags; `"item:herb": true` asks about the bag and `"gold:20": true` about the purse. A choice with `"gold": true` shows the party's gold.

**Abilities, items, equipment, enemies, sprites** are one JSON entry each; copy a neighbour. New class mechanics go in `js/mechanics.js`; new passives and commands also need their name in `characters.schema.json`. New tiles need an entry in `tiles.json` plus a painter in `js/tiles.js`.

## Tests

```
node tests/check-data.mjs                                   # schemas, references and reachability
python3 -m http.server 8123 & node tests/play.cjs http://localhost:8123/    # plays the game (needs Playwright)
```

`ONLY=airship` runs matching scenarios; `SHOTS=folder` saves screenshots.
