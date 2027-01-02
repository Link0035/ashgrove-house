# Hollowlight for the Super Nintendo

`hollowlight.sfc` is a real SNES cartridge image (LoROM, FastROM, 4 MB, 8 KB battery RAM). It is being built in phases.

**Phase 2: all of Chapter 1, from the title to the relit lamp.** Wickhollow with its shops, inn and back room; the overworld around it, on foot; Cinder Cave on four floors with its braziers, levers and carts; turn-based fights with 37 kinds of enemy and both bosses; party, equipment, items, magic, story, save and cheats in the menu. **Phase 3** adds music and sound effects: the same tunes and effects as the web game, on the sound processor with its echo.

**Phase 4: Chapter 2 and the ridable birds.** Fernreach with its four shops, Fern Hollow with the bells and the singing wood, the Chorister and the moths. Afterwards the striders carry the party over rivers, twice as fast as on foot and without a single fight, and the whole western continent is open (256x256 squares). Towns and caves of later chapters are on the map, but nobody answers there yet.

**Phase 5: Chapter 3 and the map.** Saltmere with its inn and three shops, and the drowned lighthouse: the stair that turns a quarter at a time on three floors at once, the Old Keeper, the Lantern Angler, and the Tide Rose below the tide for those who go back down. The map page (menu, or **Select** while walking) shows the whole west, the places the party knows, where the story goes next, and where the party is.

**Phase 6: Chapter 4.** Millrace with its inn and three shops, and the Stilled Mill on six floors: three basins that share one river, the weaving floor with its red and blue cloths, the drying loft and its hole, three brakes, the Seamstress and the Undertow. Edda, when she is home, is met at the inn: a town map holds four people beside the party.

**Phase 7: Chapter 5.** Emberholt with its inn and three shops, and the Old Foundry: the belt hall and the sorting floor with belts that run and carry the party, levers that turn them round, a gate key to cast, the mould loft with the Founder, the heart with the Furnace Golem, and the finished airship.

**Phase 8: flying.** The Skylantern waits outside Emberholt. Mode 7 draws the whole world below her, all three continents and the sea between them (512x384 squares), with a turning sky, a small map and a tune of her own. She lands on any open ground that has room to step off, and stays where she was left. Menu, map and saving work in the air, and **Continue** flies on. East and south have their own ground, colours and strangers; their towns and caves say that they are still being drawn. With the ship, **A** turns the map page from the west to the whole world. After a lost fight she is back at Emberholt. To make room, pictures and maps are packed now.

**Phase 9: Chapter 6.** The Conclave in the north of the eastern continent: two schools to light, an examination that turns the floor over for a wrong answer, three halls of mirrors in which the reflection takes every step the other way round, the Closed Stacks with the Invigilator, and the hearing, where Sable fights alone against the Examiner. It remembers the last thing that was done to it, and the same thing twice in a row hardly hurts. Who loses there is rested and tries again at once. Her answer at the end turns Dualcast into Both Hands or Open Door. Her letters (Wickhollow, Saltmere) and her night at the Fog Bell, which lead up to it, are in as well.

**Phase 10: Chapter 7.** Oathkeep in the snow, with its frozen garrison: three loads of wood for the beacon, the cistern and the lower stores under ice (one goes on until something is in the way), the old barracks with the Muster, and the gate, which Bram holds alone for twelve turns against an armour that cannot be beaten. Who is beaten there is rested and tries again at once. His answer at the end turns Oath into Long Watch or Open Gate. Ilse, whom he meets in Fernreach and Emberholt before, and his night at the Perch are in as well. Fights for one hero alone now begin rested, as in the web version.

**Phase 11, this version: Chapter 8.** The Unwritten Library in the desert of the east: three open books that hold a door shut, two rooms of trolleys that can be pushed but not pulled, the early drafts, the bindery with the Unbound, and the Last Page, an enemy that is writing the end. After nine of its turns it gets there and the fight is lost; Maeve can strike out two lines at a time. Who loses is rested and tries again at once. Her answer at the end turns Rewrite into Strike Out or Four Hands. Her two books (Fernreach, Emberholt) and her night in Emberholt are in as well. Enemies that gather themselves for something big can now be thrown off it by a blow that pushes them back. To make room, there can now be 766 flags (the first 256 where they always were, the rest in a second part of the save) and any number of texts.

Not in yet: the towns and caves of the east and the south, side stories and errands, and everything from Chapter 9 on.

Controls: D-pad walks, **B** runs and cancels, **A** talks and confirms, and on open ground calls the striders or sends them away. Facing the airship, **A** goes aboard; in the air the D-pad steers and flies, **B** flies faster and **A** lands. On foot and in the air **Start** or **X** opens the menu, **Select** the map. Saving: at blue lamps, and from the menu in towns and on the overworld. Saves from phases 2 to 10 go on working; those from phase 1 do not.

## How it is made

| File | What it does |
| --- | --- |
| `ship.json` | What goes on the cartridge: maps, the continents, dialogue left for later |
| `saves.json` | What the numbers in a save stand for. The build adds to it and never reorders it, so old saves keep working; commit it |
| `export.cjs` | Runs the web game's own drawing code and dumps maps, world, enemies, heroes, font and dialogue |
| `build.py`, `tables.py` | Turn them into tiles, palettes, script bytes and C tables, then assemble, compile and link |
| `main.s` | The engine, in 65816 assembly: pictures, walking, scrolling world, dialogue, saving |
| `fly.s` | The airship: mode 7, steering, landing |
| `battle.c`, `menu.c`, `common.*` | Fights, menus and shops, in C (cc65), each in a bank of its own with a second one for its tables |
| `sound.cjs`, `sound.py` | Take songs and effects out of the web game's `js/audio.js` and make note lists and instruments for the sound processor |
| `sound.spc`, `spc.py` | The sound driver in SPC700 assembly, and a small assembler for it |
| `tests/sound.py` | Records every tune and effect and compares them with the web game's notes |
| `tests/play.py`, `tests/drive.py` | Play the eight chapters in a real emulator core and check what happens |

Build: `node export.cjs && python3 build.py` (needs Playwright, Python with numpy and Pillow, and cc65).
Test: `python3 tests/play.py snes9x`, then the parts `town`, `mine`, `queen`, `fern`, `hollow`, `ride`, `salt`, `tower`, `race`, `sluice`, `wheel`, `ember`, `coil`, `fly`, `letters`, `conclave`, `court`, `ilse`, `keep`, `gate`, `wen`, `books`, `page`, `map`, `moves` and `plain`, side by side if you like; then `python3 tests/sound.py snes9x`; the same with `bsnes` (needs `libretro-snes9x` and `libretro-bsnes-mercury-accuracy`).
