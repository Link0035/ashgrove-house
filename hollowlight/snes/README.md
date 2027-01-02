# Hollowlight for the Super Nintendo

`hollowlight.sfc` is a real SNES cartridge image (LoROM, FastROM, 1 MB, 8 KB battery RAM). It is being built in phases.

**Phase 2, this version: all of Chapter 1, from the title to the relit lamp.** Wickhollow with its shops, inn and back room; the overworld around it, on foot; Cinder Cave on four floors with its braziers, levers and carts; turn-based fights with 37 kinds of enemy and both bosses; party, equipment, items, magic, story, save and cheats in the menu. **Phase 3** adds music and sound effects: the same tunes and effects as the web game, on the sound processor with its echo.

Not in yet: the overworld map page, side stories and errands, and everything from Chapter 2 on.

Controls: D-pad walks, **B** runs and cancels, **A** talks and confirms, **Start** or **X** opens the menu. Saving: at blue lamps, and from the menu in towns and on the overworld. Saves from phase 2 go on working; those from phase 1 do not.

## How it is made

| File | What it does |
| --- | --- |
| `ship.json` | What goes on the cartridge: maps, the piece of the world, dialogue left for later |
| `export.cjs` | Runs the web game's own drawing code and dumps maps, world, enemies, heroes, font and dialogue |
| `build.py`, `tables.py` | Turn them into tiles, palettes, script bytes and C tables, then assemble, compile and link |
| `main.s` | The engine, in 65816 assembly: pictures, walking, scrolling world, dialogue, saving |
| `battle.c`, `menu.c`, `common.*` | Fights, menus and shops, in C (cc65), each in a bank of its own |
| `sound.cjs`, `sound.py` | Take songs and effects out of the web game's `js/audio.js` and make note lists and instruments for the sound processor |
| `sound.spc`, `spc.py` | The sound driver in SPC700 assembly, and a small assembler for it |
| `tests/sound.py` | Records every tune and effect and compares them with the web game's notes |
| `tests/play.py`, `tests/drive.py` | Play the whole chapter in a real emulator core and check what happens |

Build: `node export.cjs && python3 build.py` (needs Playwright, Python with numpy and Pillow, and cc65).
Test: `python3 tests/play.py snes9x`, then the parts `town`, `mine`, `queen`, `moves` and `plain`, side by side if you like; then `python3 tests/sound.py snes9x`; the same with `bsnes` (needs `libretro-snes9x` and `libretro-bsnes-mercury-accuracy`).
