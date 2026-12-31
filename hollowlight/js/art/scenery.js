// Shop furniture and house signs as letter grids, stamped like every other sprite.
// One palette for all of it: k outline | a b c d wood | m n o metal | r f red | u v blue | g h green | y gold
import { Pixels, gridProblems } from './grid.js';

const P = { k: '#1c1230', a: '#482840', b: '#7c4844', c: '#b07850', d: '#e4b878', m: '#50507c', n: '#98a4c4', o: '#f4f4e4', r: '#a82c50', f: '#f08858', u: '#38509c', v: '#78b8e0', g: '#2c7868', h: '#98d080', y: '#f4cc58' };
const line = (e, m, w) => e + m.repeat(w - 2) + e;
const GRID = {
  counter: [line('d', 'd', 16), line('d', 'd', 16), 'dcddddccddddddcd', line('c', 'c', 16), line('c', 'c', 16), line('b', 'b', 16), line('k', 'k', 16), 'bbbbbbbabbbbbbba', 'cccbccbaccbcccba', 'ccbcccbaccccbcba', 'cbccccbacbcccbba', 'ccccbcbaccccccba', 'bcccccbabcccbcba', 'bbbbbbbabbbbbbba', line('a', 'a', 16), line('k', 'k', 16)],
  shelf: [line('.', 'k', 32), line('k', 'd', 32), line('k', 'c', 32), ...Array(8).fill(line('k', 'a', 32)), line('k', 'd', 32), line('k', 'b', 32), ...Array(8).fill(line('k', 'a', 32)), line('k', 'd', 32), line('k', 'b', 32), line('k', 'b', 32), 'kaakkkkkkkkkkkkkkkkkkkkkkkkkkaak', 'kkk..........................kkk'],
  board: [line('k', 'k', 32), line('k', 'd', 32), ...Array.from({ length: 20 }, (_, i) => line('k', i % 5 === 4 ? 'a' : 'b', 32)), line('k', 'a', 32), line('k', 'k', 32)],
  flask: `
.kkk.
.kok.
kkrkk
krrfk
krfok
krrrk
.kkk.`,
  phial: `
kkk
kok
krk
krk
krk
kkk`,
  bundle: `
.h.h..
hghgh.
.ghgh.
.kfk..
kgghk.
.kkk..`,
  books: `
.kkkk.kkk.
kruryk..kk
kruryvk.kg
kruryvkkhg
kryryvkgk.
kruryvkgk.
kkkkkkkk..`,
  sword: `
...k...
..kok..
..kok..
..kok..
..kon..
..kon..
..kon..
..kon..
..kon..
..kon..
..kon..
..kon..
kkkykkk
kyyyyyk
kkkykkk
..kbk..
..kbk..
...k...`,
  axe: `
.kkk.kk..
konnkcbk.
konnncbmk
konnncbmk
knnnkcbkk
.kkk.cbk.
.....cbk.
.....cbk.
.....cbk.
.....cbk.
.....cbk.
.....cbk.
.....cbk.
.....ybk.
.....kkk.`,
  spear: `
..k..
.kok.
.kok.
konnk
konnk
.kmk.
.kyk.
..c..
..c..
..b..
..c..
..c..
..b..
..c..
..c..
..b..
..c..
..k..`,
  armor: `
.....kkkkk......
....konnmk......
....konnmk......
....kkkkkk......
.....kmmk.......
..kkkkmmkkkk....
.kononnnnnmmk...
.konkonnnmkmk...
.kmkkonnnmkmk...
..k.konnnmk.k...
....konnnmk.....
....kyyyyyk.....
....kmnnnmk.....
...konmnnmmk....
...konnmnmmk....
...kkkkkkkkk....
......kbk.......
......kbk.......
......kbk.......
....kkkbkkk.....
...kcccbbbak....
...kkkkkkkkk....`,
  robe: `
......kk........
....kkddkk......
....kbbbak......
.....kbk........
..kkkuuukkkk....
.kvvuuyuuuuuk...
.kvukuyuukuuk...
.kukvuyuuukuk...
..k.kuyuuuk.k...
....kuyuuuk.....
...kvuyuuuuk....
...kvuyuyuuk....
...kvuyuuuuk....
..kvuuyuuuuuk...
..kvuuyuuuuuk...
..kyyyyyyyyyk...
...kkkkkkkkk....
......kbk.......
....kkkbkkk.....
...kcccbbbak....
...kkkkkkkkk....`,
  anvil: `
..kkkkkkkkkkkk..
.koonnnnnnnnmk..
kkonnnnnnnnnmkk.
.kkkmnnnnnmkkk..
....kknnmkk.....
.....knnmk......
....konnmmk.....
...kkkkkkkkk....
..kdcccccbbak...
..kccbccbcbak...
..kcccccccbak...
..kbcccbccbak...
..kkkkkkkkkkk...`,
  barrel: `
....kkkkkkkk....
..kkddddddcckk..
.kddcccccccccbk.
.kcccbbbbbbccbk.
.kkkccccccccakk.
.kddkkkkkkkkcak.
.knnnnnnnnnnmmk.
.kdccbccbccbbak.
.kdccbccbccbbak.
.kdccbccbccbbak.
.kdccbccbccbbak.
.knnnnnnnnnnmmk.
.kdccbccbccbbak.
.kdccbccbccbbak.
.kcccbccbccbaak.
..kkccbccbbakk..
....kkkkkkkk....`,
  crate: `
kkkkkkkkkkkkkkkk
kddddddddddddcck
kdccccccccccccbk
kkkkkkkkkkkkkkkk
kdcbakhhggkhgcbk
kdckhhghhgghhkbk
kdchghhfhhghgkbk
kkkkkkkkkkkkkkkk
kdccccccccccccbk
kdcbbbbbbbbbbcbk
kddccccccccccbak
kkkkkkkkkkkkkkkk
kdccccccccccccbk
kcbbbbbbbbbbbbak
kkkkkkkkkkkkkkkk`,
  orb: `
.....kkkkkk.....
...kkvvvvuukk...
..kvoovvuuuuuk..
..koovvuuuvuuk..
.kvovvuuyvuuuuk.
.kvvvuuyoyuuuuk.
.kvvuuuuyuuuumk.
.kvuuvuuuuuummk.
..kuuuuuuuummk..
..kkuuuuuummkk..
.kyykkkkkkkkyyk.
..kyyyyyyyyyyk..
...kkkykkykkk...
.....kcccbk.....
.....kcccbk.....
......kcbk......
......kcbk......
....kkkcbkkk....
..kkdccccbbakk..
..kkkkkkkkkkkk..`,
  cauldron: `
......h...h.....
...h...h........
..kkkkkkkkkkkk..
.kmhhhgghhhggmk.
kmhhoghhhghhhggk
knmmmmmmmmmmmmmk
.kkkkkkkkkkkkkk.
.knnmmmmmmmmmkk.
knomnmmmmmmmmmkk
knomnmmmmmmmmmkk
knnmmmmmmmmmmkkk
.knmmmmmmmmmkkk.
..kkmmmmmmkkkk..
.kfkkkkkkkkkkfk.
kfyfkfyfkfyfkyfk
.kkk.kkk.kkk.kk.`,
  ledger: `
.kkkkkkkkkkkk.
kooooonooooonk
kommmonommmonk
kooooonooooonk
kommoonomoomnk
knnnnnmnnnnnmk
.kkkkkkkkkkkk.`,
  scales: `
......kk......
..kkkkyykkkk..
.kykkkyykkkyk.
.k.k..yk..k.k.
k...k.yk.k...k
kyyyk.yk.kyyyk
.kkk..yk..kkk.
....kkyykk....
...kyyyyyyk...
...kkkkkkkk...`,
  candles: `
...y.....
..kyk.y..
..kok.kyk
..konkkok
kykonkkok
kokonkkon
kokonkkon
kokonkkon
kyyyyyyyk
.kkkkkkk.`,
  sign: `
mmmmmmmmmmmmmm..
.k...........k..
kkkkkkkkkkkkkkk.
kdddddddddddddk.
kdccccccccccccbk
kdccccccccccccbk
kdccccccccccccbk
kdccccccccccccbk
kdccccccccccccbk
kdccccccccccccbk
kdccccccccccccbk
kdccccccccccccbk
kdccccccccccccbk
kbbbbbbbbbbbbbbk
.kkkkkkkkkkkkkk.`,
  icon_gear: `
.......kk
......kok
.....kok.
.k..kok..
.kykok...
..kyk....
.kbkyk...
.kk..k...`,
  icon_item: `
...kkk...
...kok...
..kkrkk..
.krrffok.
.krrrffk.
.krrrrfk.
..kkkkk..`,
  icon_magic: `
....k....
...kyk...
kkkkykkkk
kyyyoyyyk
.kkyyykk.
.kyykyyk.
.kkk.kkk.`,
  icon_inn: `
k........
kb.......
kbkkkkkkk
kbookuuuk
kbookuuvk
kbbbbbbbk
kk.....kk`,
};
const swap = (name, map) => (Array.isArray(GRID[name]) ? GRID[name] : GRID[name].trim().split('\n')).map(r => [...r].map(l => map[l] || l).join(''));
const BLUE = { r: 'u', f: 'v' }, GREEN = { r: 'g', f: 'h' };
/** Pieces made by stamping small grids on a larger one: width, height, [grid, x, y, colour swap]... */
const BUILD = {
  potions: [32, 28, ['shelf', 0, 0], ['flask', 2, 4], ['flask', 8, 4, BLUE], ['phial', 14, 5], ['phial', 18, 5, GREEN], ['flask', 24, 4, GREEN], ['bundle', 2, 15], ['phial', 10, 15, BLUE], ['phial', 14, 15, BLUE], ['flask', 19, 14], ['bundle', 25, 15]],
  tomes: [32, 28, ['shelf', 0, 0], ['books', 2, 4], ['books', 12, 4, { r: 'g', u: 'r' }], ['flask', 25, 4, BLUE], ['phial', 3, 15, GREEN], ['books', 9, 14, { u: 'g', y: 'b' }], ['books', 20, 14]],
  rack: [32, 24, ['board', 0, 0], ['sword', 3, 3], ['axe', 11, 4], ['spear', 23, 3]],
};
for (const kind of ['gear', 'item', 'magic', 'inn']) BUILD['sign_' + kind] = [16, 15, ['sign', 0, 0], ['icon_' + kind, 3, 5]];

const cache = {};
/** Any piece above as a 1x canvas. */
export const scenery = name => cache[name] ||= (() => {
  const [w, h, ...parts] = BUILD[name] || [swap(name, {})[0].length, swap(name, {}).length, [name, 0, 0]], p = new Pixels(w, h);
  parts.forEach(([g, x, y, map = {}]) => p.stamp(swap(g, map), P, x, y)); return p.done();
})();
export const sceneryProblems = () => Object.keys(GRID).flatMap(n => gridProblems(`scenery ${n}`, swap(n, {}), P));
