# Hollowlight for the Super Nintendo

`hollowlight.sfc` is a real SNES cartridge image (LoROM, 512 KB, 8 KB battery RAM). It is being built in phases.

**Phase 1, this version:** title screen, Wickhollow and its five houses, the party walking in a row, townspeople, dialogue with choices that are remembered, the chest, the inn, and saving at the blue lamp. No sound, battles, shops or overworld yet; the town gate says so.

Controls: D-pad walks, **B** runs, **A** talks and confirms, **Start** shows the purse.

## How it is made

| File | What it does |
| --- | --- |
| `export.cjs` | Runs the web game's own drawing code and dumps maps, people, font and dialogue |
| `build.py` | Turns them into 4bpp tiles, seven 15-colour palettes per map and script bytes, then assembles and links |
| `main.s` | The engine, in 65816 assembly |
| `tests/play.py` | Plays the whole ROM in a real emulator core and checks what happens |

Build: `node export.cjs && python3 build.py` (needs Playwright, Python with numpy and Pillow, and cc65).
Test: `python3 tests/play.py snes9x` and `python3 tests/play.py bsnes` (needs `libretro-snes9x` and `libretro-bsnes-mercury-accuracy`).

To add a map, add its name to `MAPS` in `export.cjs`.
