// The strider, as letter grids: k outline | a b c d plumage, dark to light | g h beak | l m legs | r q saddle | w eye
export const STRIDER_COLOURS = { k: '#1c1230', a: '#28285c', b: '#285c80', c: '#40a0a0', d: '#a8e0b0', g: '#e08838', h: '#f8d078', l: '#c06038', m: '#e89848', r: '#8c2448', q: '#e07850', w: '#f8f8e8' };
/** Body rows 0-20 and two leg positions, 28 pixels wide. Side view faces left. */
export const STRIDER = {
  side: { body: `
........kkdk
.....kkkddkck
....kddccckbk
...kddcccccbk
...kdwwkcccbk
.kkkcwkkccbbk
khgkcccccbbk..............kk
.kggkccbbbk.............kkck
..kkkccbbk............kkdcbk
....kdccbk..........kkddcbk
....kdccbbkkkkkkkkkkdccbbkkk
....kddccbkrqqqqrrkddccbkcbk
....kdddcccbrrrrrcdccccbcbk
....kkddddccccccccddccbbbbk
.....kdddcccddddccccccbbbk
.....kkdccdddcccdbbcccbbk
......kkccddccbdbbabcbbk
.......kkccbbdbbaabbbbk
........kkbbbbaaabbbkk
..........kkbbbbbbkk
............kkkkkk`, legs: [`
...........kmk..klk
...........kmk..klk
...........kmk..klk
............kmk..klk
............kmk..klk
...........kmk..klk
..........kmlk.kllk
.........kmkmlkklkllk
.........kk.kkk.k.kkk`, `
...........kmk..klk
..........kmk...klk
..........kmk....klk
.........kmk......klk
.........kmk.....kllk
........kmk.....klkk
.......kmlk.....kk
......kmkmlk
......kk.kkk`] },
  down: { body: `
.............dk
...........kkdckk
..........kddcccbk
.........kddccccbbk
.........kdccccccbk
.........kwkchgckwk
.........kwkkhgkkwk
.........kdckhgkcbk
..........kdkhgkbk
..........kkdkkcbkk
........kkkddccbbkkk
.......kddkdddccbkcbk
......kddccdddccbbccbk
......kdccbdddccbbcbbk
......kdccbkddccbkcbbk
......kdcbbkddccbkcbak
......kkcbbkdccbbkbbak
.......kcbbkcccbbkbak
.......kkbbkkcbbkkbkk
........kkkbkkkkbkkk
...........kkkkkk`, legs: [`
..........kmk..klk
..........kmk..klk
..........kmk..klk
..........kmk..klk
..........kmk..klk
.........kmlk..kllk
........kmkmkkklklk
........k.k.k..k.k.k`, `
..........kmk..klk
..........kmk..klk
..........kmk..klk
..........kmk..kllk
.........kmlk.klklk
........kmkmk..k.k
........k.k.k`] },
  up: { body: `
.............dk
...........kkdckk
..........kddcccbk
.........kddccccbbk
.........kdccccccbk
.........kdcccccbbk
.........kcccccbbbk
.........kkccccbbkk
..........kdcccbbk
..........kdccbbak
........kkkddccbbkkk
.......kddkrqqqrrkcbk
......kddccbrrrrbcccbk
......kdccbddccbbbcbbk
......kdcbkddkccbkcbbk
......kdcbkdckccbkbbak
......kkbbkdckcbbkbbak
.......kkbkdckcbakbkk
.........kddkccckbak
.........kdckccbkbak
.........kkkkkkkkkkk`, legs: [`
..........kmk..klk
..........kmk..klk
..........kmk..klk
..........kmk..klk
..........kmk..klk
..........kmk..klk
.........kmmlk.klllk
.........kkkkk.kkkkk`, `
..........kmk..klk
..........kmk..klk
..........kmk..klk
..........kmk..klk
..........kmk.klllk
.........kmmlkkkkkk
.........kkkkk`] },
};
