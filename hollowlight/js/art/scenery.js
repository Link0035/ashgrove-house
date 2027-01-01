// Shop furniture and house signs as letter grids, stamped like every other sprite.
// One palette for all of it: k outline | a b c d wood | m n o metal | r f red | u v blue | g h green | y gold | s p q night
import { Pixels, gridProblems } from './grid.js';

const P = { k: '#1c1230', a: '#482840', b: '#7c4844', c: '#b07850', d: '#e4b878', m: '#50507c', n: '#98a4c4', o: '#f4f4e4', r: '#a82c50', f: '#f08858', u: '#38509c', v: '#78b8e0', g: '#2c7868', h: '#98d080', y: '#f4cc58', s: '#181440', p: '#302c70', q: '#504898' };
const line = (e, m, w) => e + m.repeat(w - 2) + e;
const GRID = {
  flagstone: ['nnnnnnnmnnnnnnnm', ...Array(6).fill('nmmmmmmanmmmmmma'), 'maaaaaaamaaaaaaa', 'nnnmnnnnnnnmnnnn', ...Array(6).fill('mmmanmmmmmmanmmm'), 'aaaamaaaaaaamaaa'],
  flagstone2: ['nnnnnnnmnnnnnnnm', 'nmmammmanmmmmmma', 'nmmmammanmmmmmma', 'nmmaammanmmmmmma', 'nmmmmammnmmmmmma', 'nmmmmmaanmmnmmma', 'nmmmmmmanmmmmmma', 'maaaaaaamaaaaaaa', 'nnnmnnnnnnnmnnnn', 'mmmanmmmmmmanmmm', 'mmmanmmnmmmanmam', 'mmmanmmmmmmanamm', 'mmmanmmmmmmaanmm', 'mmmanmmmmmmanmmm', 'mmmanmmmmmmanmmm', 'aaaamaaaaaaamaaa'],
  blankpage: [...Array(7).fill('oooooooooooooooo'), 'nonononononononn', ...Array(7).fill('oooooooooooooooo'), 'nonononononononn'],
  blankpage2: ['oooooooooooooooo', 'oooooooooooooooo', 'ooommommmoooooo'+'o', 'oooooooooooooooo', 'oommmommomoooooo', 'oooooooooooooooo', 'oooooooooooooooo', 'nonononononononn', ...Array(7).fill('oooooooooooooooo'), 'nonononononononn'],
  stonewall: [line('k', 'k', 16), line('n', 'n', 16), line('m', 'm', 16), 'nnnnnnmknnnnnnmk', ...Array(3).fill('nmmmmmmknmmmmmmk'), line('k', 'k', 16), 'nmknnnnnnmknnnnn', ...Array(3).fill('mmknmmmmmmknmmmm'), line('k', 'k', 16), 'mmmmmmakmmmmmmak', 'maaaaaakmaaaaaak', line('k', 'k', 16)],
  walltop: [line('k', 'k', 16), ...Array(14).fill('kaaaaaaaaaaaaaak'), line('k', 'k', 16)],
  nightfloor: ['qqqqqqqqqqqqqqqs', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppvpppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'ssssssssssssssss'],
  nightfloor2: ['qqqqqqqqqqqqqqqs', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppqpppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qppvppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'qpppppppppppppps', 'ssssssssssssssss'],
  nightsky: ['ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss'],
  nightsky2: ['ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'sssssssssssovsss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'sssvssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssqsssssss', 'ssssssssssssssss', 'ssssssssssssssss'],
  nightsky3: ['ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'sssssqssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssvsss', 'ssssssssssssssss', 'ssssssssssssssss', 'ssssssssssssssss'],
  duskling: `
.k..........k.
kbk........kbk
.kbk.kkkk.kbk.
..kbkqqqqkbk..
...kqqvvqqk...
..kqqvvqqqqk..
.kqqvqqqqqqqk.
.kqooqqqqooqk.
.kqkkoqqkkoqk.
.kqkkoqqkkoqk.
.kqqooqqooqqk.
..kqqqqqqqqk..
...kkpqqpkk...
..kqqvqqqppk..
.kqvvqqyqqppk.
.kqvqqyoyqppk.
.kqqqqqyqqppk.
.kqqpkqqkpppk.
..kkk.kk.kkk..`,
  bucket: `
.kkkkkkkkkk.
kmnnnnnnnnmk
knoonnnnnmmk
.knnonnnnmk.
.kddddddcck.
.knnonnnnmk.
..knnnnnmk..
..kkkkkkkk..`,
  lamplet: `
..kk..
.kbbk.
kyyyyk
kyooyk
kyoyyk
kyyyyk
.kbbk.
..kk..`,
  note: `
.kkkkkkkk.
kooooooonk
konnnnoonk
koooooonk.
konnnonk..
kooooonk..
konnoonk..
.kkkkkk...`,
  lectern: `
.kkkkkk..kkkkkk.
kooooonkkoooooak
konnnonoonnnnonk
kooooonookoooonk
konnnnooonnnoonk
koooooookooooonk
knoooonkknoooonk
.kkkkkkyykkkkkk.
..kdccccccccbk..
...kkkkkkkkkk...
......kcbk......
......kcbk......
......kdbk......
......kcbk......
......kcbk......
......kcbk......
.....kdcbbk.....
...kkdccbbakk...
..kdccccbbbbak..
..kkkkkkkkkkkk..`,
  lectern_shut: `
................
................
................
..kkkkkkkkkkkk..
.krfrrrrrrrrrrk.
.kryrrrrrrryrrk.
.krrrrrrrrrrrrk.
.koooooooooooonk
..kdccccccccbkk.
...kkkkkkkkkk...
......kcbk......
......kcbk......
......kdbk......
......kcbk......
......kcbk......
......kcbk......
.....kdcbbk.....
...kkdccbbakk...
..kdccccbbbbak..
..kkkkkkkkkkkk..`,
  bowl: `
kkkkkkkkkkkkkk
knnnmmmmmmmaak
.kmnoommmmmak.
..kmnmmmmmak..
...kkmmmakk...
.....knmk.....
.....knmk.....
.....knmk.....
....konmak....
...knnmmaak...
..knnmmmmaak..
..kkkkkkkkkk..`,
  blaze: `
.....r......
..r..rr.....
..rr.rfr..r.
.rrf.rffr.r.
.rfrrffyfrr.
rrffrfyyffrr
rfyffyyyfyfr
rfyyfyooyyfr
.rfyyoooyyfr
.rrfyyooyfr.
..rrffyyfrr.`,
  shine: `
.....v......
..v..vv.....
.....vov..v.
.v.v.vov.vv.
.vv.vvoov.v.
.vovvooovvv.
vvovoooovov.
voovooooovvv
.voooooooov.
.vvooooovv..
..vvvoovvv..`,
  firewood: `
......kkkk......
.....kdccbk.....
....kdcacbbk....
....kcaacbbk....
..kkkkccbkkkkk..
.kdccbkkkdccbbk.
kdcacbbkdcacbbbk
kcacabbkcacabbbk
kccacbakccacbbak
.kccbakkkccbbak.
..kkkk...kkkkk..
................`,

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
  savelamp: `
....kkkk....
...kyyyyk...
..kkkkkkkk..
.kmnnnnnnmk.
..kvoovvuk..
..kvooovuk..
..kvoooouk..
..kvvoovuk..
..kuvvvuuk..
.kmnnnnnnmk.
..kkkkkkkk..
....knmk....
....knmk....
....knmk....
.kkkknmkkkk.
.kooonooonk.
.koaaoooaak.
.kddddddddk.
..kkkkkkkk..`,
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
Object.assign(BUILD, { brazier: [16, 24, ['bowl', 1, 11]], brazier_lit: [16, 24, ['blaze', 2, 1], ['bowl', 1, 11]], font: [16, 24, ['bowl', 1, 11, { a: 'u', m: 'n', n: 'o' }]], font_lit: [16, 24, ['shine', 2, 1], ['bowl', 1, 11, { a: 'u', m: 'n', n: 'o' }]] });
BUILD.duskling_lit = [20, 19, ['duskling', 0, 0], ['lamplet', 14, 10]];
for (const kind of ['gear', 'item', 'magic', 'inn']) BUILD['sign_' + kind] = [16, 15, ['sign', 0, 0], ['icon_' + kind, 3, 5]];

const cache = {};
/** Any piece above as a 1x canvas. */
export const scenery = name => cache[name] ||= (() => {
  const [w, h, ...parts] = BUILD[name] || [swap(name, {})[0].length, swap(name, {}).length, [name, 0, 0]], p = new Pixels(w, h);
  parts.forEach(([g, x, y, map = {}]) => p.stamp(swap(g, map), P, x, y)); return p.done();
})();
export const sceneryProblems = () => Object.keys(GRID).flatMap(n => gridProblems(`scenery ${n}`, swap(n, {}), P));
