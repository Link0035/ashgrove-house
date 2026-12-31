// Lays out the large sprites and writes js/art/creatures.js. Run: node tools/draw-monsters.mjs
// All enemies face right, towards the party. Palettes: k is the near-black outline; every ramp shifts
// from a cool, violet shadow to a warm light. An extra palette recolours the same grid for a tougher cousin.
import { writeFileSync } from 'node:fs';
import { Easel } from './easel.mjs';
const K = '#1c1028', pal = s => ({ k: K, ...Object.fromEntries(s.trim().split(/\s+/).map(p => { const [l, c] = p.split(':'); return [l, '#' + c]; })) });
const A = 'abcde', B = 'fghi', C = 'lmno', D = 'pq', art = {};

art.gloop = { colors: { base: pal('a:1c2c58 b:205870 c:30906c d:74c860 e:d8f090 f:402c58 g:806c80 h:c8b498 i:f8f0d0 l:301440 m:702850 q:f8c040'), salt: pal('a:302c6c b:4460a4 c:70a0cc d:b0d8dc e:f8f4e0 f:402c58 g:8c5c7c h:d89c98 i:f8e0c0 l:301840 m:803868 q:f87858') }, draw() {
  const e = new Easel(64, 64);
  e.limb([[37, 24], [33, 14], [36, 7]], 3.4, 2.4, A).limb([[49, 22], [54, 14], [52, 8]], 3.4, 2.4, A);
  e.form([[2, 60], [7, 50], [15, 45], [19, 33], [27, 21], [40, 16], [53, 20], [58, 30], [55, 40], [54, 47], [61, 55], [62, 61], [48, 60], [40, 63], [30, 60], [18, 63]], A, { round: 13 });
  e.form([[38, 30], [47, 26], [58, 29], [59, 37], [54, 45], [44, 45], [38, 39]], 'llm', { round: 5, flat: true });
  e.limb([[42, 41], [50, 41], [58, 44], [61, 49]], 2.6, 1.6, 'lmm', { round: 3 });
  for (const [x, y, n] of [[39, 28, 6], [44, 27, 4], [49, 27, 7], [54, 28, 4]]) e.poly([[x, y], [x + 4, y], [x + 2, y + n]], 'ghi', { line: false, round: 2 });
  for (const [x, y] of [[41, 46], [47, 47], [53, 45]]) e.poly([[x, y], [x + 4, y], [x + 2, y - 5]], 'ghi', { line: false, round: 2 });
  e.stamp(17, 41, `
..ghiiih..
.giiiiiihg
.hiffiffig
.hiffiffhg
..giifihg.
...hihig..
...gfgfg..`);
  e.stamp(9, 53, `
.gh.......gh
hiihhhhhhhih
gig......gig`);
  e.stamp(30, 48, `
.hi...
.gih..
..gih.
...gi.
..ghg.`);
  e.stamp(32, 2, `
.hiih.
hiiiih
hiqkkh
hiqkkh
ghiihg
.gggg.`).stamp(49, 2, `
.hiih.
hiiiih
hiqkkh
hiqkkh
ghiihg
.gggg.`);
  e.dots([[25, 27], [23, 31], [30, 22], [31, 34], [12, 50], [52, 55]], `
ed
d.`).dots([[29, 38], [48, 53], [27, 56], [36, 58]], `
.c.
cec
.c.`);
  for (const [x, y, n] of [[41, 46, 3], [56, 38, 5]]) e.limb([[x, y], [x, y + n]], 1, 1.4, A, { line: false });
  return e.finish();
} };

art.bat = { colors: { base: pal('a:281848 b:4c2468 c:84347c d:c85c80 e:f8a090 f:2c2048 g:54406c h:8c6c80 i:d0a890 o:f8f0d8 q:f8d040 p:c83038'), gale: pal('a:182454 b:285088 c:4890a8 d:90ccb8 e:e8f4c8 f:2c2c5c g:5c6890 h:98a8b4 i:e0e0d0 o:f8f8e8 q:f89838 p:a03860') }, draw() {
  const e = new Easel(64, 64);
  e.poly([[30, 34], [22, 16], [8, 4], [2, 12], [0, 34], [5, 29], [8, 44], [13, 35], [18, 50], [23, 39]], A, { round: 10, tex: 'folds', size: 15 });
  e.limb([[30, 33], [22, 17], [9, 4]], 2, 1.3, B); e.limb([[10, 6], [3, 18], [1, 32]], 1, .7, B); e.limb([[11, 6], [9, 24], [8, 42]], 1, .7, B); e.limb([[12, 7], [17, 28], [18, 48]], 1, .7, B);
  e.poly([[40, 32], [47, 13], [58, 1], [63, 14], [62, 32], [58, 27], [57, 42], [51, 34], [46, 45]], A, { round: 9, tex: 'folds', size: 13, lift: -.12 });
  e.limb([[40, 32], [47, 14], [58, 2]], 2, 1.2, B); e.limb([[57, 4], [61, 16], [61, 30]], 1, .7, B); e.limb([[56, 5], [55, 24], [57, 40]], 1, .7, B);
  e.limb([[30, 48], [27, 55], [29, 59]], 2.2, 1.3, B).limb([[37, 48], [40, 54], [38, 59]], 2.2, 1.3, B);
  e.stamp(25, 58, `
.o.oo.o
o..o..o`).stamp(35, 58, `
o.oo.o.
o..o..o`);
  e.form([[25, 31], [33, 26], [42, 32], [43, 42], [38, 51], [31, 53], [25, 45]], B, { round: 8, tex: 'fur', size: 4 });
  e.poly([[26, 24], [22, 5], [35, 17]], B, { round: 4 }).poly([[27, 20], [24, 9], [31, 17]], 'bcd', { line: false });
  e.poly([[36, 18], [43, 2], [44, 21]], B, { round: 4 }).poly([[38, 18], [42, 7], [42, 19]], 'bcd', { line: false });
  e.form([[25, 23], [30, 16], [40, 15], [46, 21], [51, 26], [50, 31], [42, 34], [32, 34], [25, 30]], B, { round: 7, tex: 'fur', size: 3 });
  e.form([[40, 26], [48, 24], [53, 27], [51, 31], [42, 32]], 'ghi', { round: 4 });
  e.stamp(30, 21, `
kkk......kkk
.kqqk..kqqk.
..kqpkkkqpk.
...kk...kk..`).stamp(49, 25, `
kk.k
k..k`).stamp(35, 32, `
kkkppppppppkkk
.opppooppoppo.
.okppppppppko.
.o.kppppppk.o.
....kkkkkk....`);
  return e.finish();
} };

art.thorn = { colors: { base: pal('a:501450 b:98245c c:d84868 d:f89080 e:f8d8a8 f:1c2850 g:28584c h:58903c i:c0d860 l:481030 m:8c1c40 o:f8f4d0 q:f8c840'), bog: pal('a:302058 b:583c8c c:9068b0 d:d0a0c0 e:f8e0c0 f:342848 g:5c4c4c h:94803c i:d8c868 l:381838 m:802c50 o:f0f0c8 q:90f078') }, draw() {
  const e = new Easel(64, 64);
  e.limb([[29, 58], [18, 56], [8, 62]], 3, 1, B).limb([[33, 59], [45, 57], [57, 62]], 3, 1, B).limb([[30, 59], [26, 62], [20, 63]], 2.5, 1, B).limb([[33, 59], [38, 62], [44, 63]], 2.5, 1, B);
  e.limb([[29, 48], [17, 43], [9, 47], [4, 38], [9, 33]], 2.8, 1, B);
  e.limb([[24, 28], [20, 38], [27, 48], [31, 60]], 3.6, 5, B, { tex: 'rings', size: 6 });
  e.limb([[29, 47], [41, 51], [52, 46], [58, 52], [55, 57]], 2.8, 1, B);
  for (const [x, y, s] of [[16, 43, 1], [6, 45, 1], [42, 50, 1], [51, 46, 1], [18, 35, 1], [28, 55, 1]]) e.stamp(x, y - 4, `
.o..
.oo.
.hoh
hhhh`);
  e.poly([[20, 47], [10, 52], [3, 53], [9, 58], [18, 57], [25, 51]], B, { round: 5 }).limb([[23, 51], [14, 54], [5, 54]], .8, .5, 'gi', { line: false });
  for (const [x, y, p, q] of [[23, 20, -21, -8], [23, 17, -15, -12], [26, 14, -5, -11], [31, 13, 6, -10], [23, 25, -20, 3], [24, 30, -15, 12], [28, 33, -4, 14]]) { const l = Math.hypot(p, q), a = -q / l * 6, b = p / l * 6; e.form([[x - a, y - b], [x + p * .6 - a * 1.1, y + q * .6 - b * 1.1], [x + p, y + q], [x + p * .6 + a * 1.1, y + q * .6 + b * 1.1], [x + a, y + b]], A, { round: 6 }).limb([[x, y], [x + p * .8, y + q * .8]], .6, .5, 'bb', { line: false }); }
  e.form([[27, 24], [37, 17], [57, 22], [57, 32], [38, 36]], 'llm', { flat: true });
  e.form([[24, 22], [28, 34], [38, 41], [51, 40], [60, 33], [51, 35], [38, 32], [30, 25]], A, { round: 6, tex: 'scales', size: 5 });
  e.form([[21, 22], [25, 12], [37, 7], [51, 11], [61, 21], [59, 25], [48, 21], [36, 21], [28, 27]], A, { round: 7, tex: 'scales', size: 5 });
  for (const [x, n] of [[35, 5], [41, 7], [47, 5], [53, 7]]) e.poly([[x, 21 + (x - 35) * .15], [x + 4, 21 + (x - 35) * .15], [x + 2.5, 21 + n]], 'eoo', { line: false });
  for (const [x, n] of [[37, 5], [43, 6], [49, 5], [54, 4]]) e.poly([[x, 36], [x + 4, 36], [x + 2, 36 - n]], 'eoo', { line: false });
  e.limb([[33, 29], [43, 28], [52, 30], [59, 28], [62, 31]], 2, 1, 'mcd', { line: false });
  e.stamp(37, 11, `
aaa......
abbbaaa..
.aqqqbbba
..aqkqqqa
...aqqqa.
....aaa..`).dots([[29, 14], [33, 11], [48, 14], [27, 19]], `
ee
e.`);
  return e.finish();
} };

art.wisp = { colors: { base: pal('a:601848 b:b02040 c:e85028 d:f8a030 e:f8f090 f:281840 g:4c2c54 h:80505c i:c89070 o:fffce0'), blue: pal('a:28206c b:3448b4 c:4090d8 d:80d8d8 e:e8fcd0 f:201c48 g:3c3868 h:6c6c90 i:b0b8a8 o:fcfcf0') }, draw() {
  const e = new Easel(64, 64);
  e.poly([[17, 40], [9, 33], [12, 23], [6, 13], [17, 20], [18, 6], [26, 15], [32, 0], [37, 13], [47, 5], [46, 18], [57, 13], [52, 27], [56, 36], [47, 46], [42, 54], [32, 56], [34, 63], [22, 59], [24, 52], [16, 48]], A, { glow: true, round: 13, dither: .3 });
  e.poly([[14, 42], [5, 39], [1, 45], [1, 53], [5, 48], [6, 56], [9, 49], [13, 54], [13, 47], [20, 47]], A, { glow: true, round: 5, dither: .3 });
  e.poly([[44, 40], [53, 42], [58, 34], [57, 28], [61, 33], [62, 26], [63, 36], [63, 45], [56, 51], [46, 49]], A, { glow: true, round: 5, dither: .3 });
  e.stamp(26, 39, `
..fgf.......
.fghhggggf..
..f.hg...hf.
.fghhghhhgf.
f...hg....hf
.fghhghhhgf.
f...hg...hf.
.fgghghhgf..
....hg......
...ggf......
...hg.......
..gf........`);
  e.form([[21, 27], [23, 17], [32, 12], [42, 14], [47, 22], [46, 30], [42, 33], [28, 34]], 'fghi', { round: 8 });
  e.form([[28, 32], [44, 30], [45, 37], [39, 41], [31, 39]], 'fghi', { round: 4 });
  e.poly([[25, 16], [17, 5], [30, 13]], 'fghi', { round: 3 }).poly([[41, 14], [51, 6], [46, 19]], 'fghi', { round: 3 });
  e.stamp(27, 21, `
kkkkk...kkkkk
kcddkk.kkddck
kdeodk.kdeodk
kkdddk.kdddkk
.kkkkkdkkkkk.
.....kkk.....`).stamp(29, 31, `
kikikikikikikk
kdedededededdk
keoeoeoeoeoedk
kdededededededk
kikkikikikikk.`).dots([[29, 17], [40, 16]], `
.f.
f..
.f.`);
  e.stamp(4, 20, `
.d.
ded
bdb`).stamp(55, 6, `
.c.
cec
.c.`).stamp(9, 62, 'cdc');
  return e.finish();
} };

art.husk = { colors: { base: pal('a:28284c b:4c5078 c:848ca4 d:c8ccc4 e:f8f4dc f:502c48 g:98602c h:e0a838 i:f8e890 l:381440 m:781c48 n:b83c48 o:e88858 q:78f0e8 '), rust: pal('a:382448 b:704050 c:b06c50 d:e0a870 e:f8e8b8 f:28304c g:40647c h:70a498 i:c8e0b0 l:201c4c m:303c78 n:5070a0 o:98b8b0 q:f8d850 ') }, draw() {
  const e = new Easel(64, 64);
  e.poly([[25, 17], [37, 20], [32, 44], [27, 58], [24, 49], [18, 60], [15, 50], [8, 57], [8, 47], [1, 50], [9, 34], [16, 23]], C, { round: 9, tex: 'folds', size: 9 });
  e.form([[21, 40], [30, 40], [27, 50], [18, 57], [12, 56], [18, 47]], A, { round: 4 }).form([[8, 56], [14, 52], [21, 58], [20, 62], [5, 62]], A, { round: 4 });
  e.form([[33, 40], [42, 40], [47, 48], [46, 56], [40, 56], [39, 49]], A, { round: 4 }).form([[38, 54], [47, 53], [54, 60], [53, 62], [38, 62]], A, { round: 4 }).form([[40, 44], [46, 44], [47, 50], [41, 50]], B, { round: 3 });
  e.limb([[31, 24], [23, 33], [30, 37]], 3.6, 3, A);
  e.form([[24, 22], [34, 17], [44, 21], [45, 31], [40, 40], [28, 40], [23, 31]], A, { round: 8 });
  e.poly([[25, 38], [43, 37], [46, 47], [40, 45], [36, 50], [31, 45], [23, 48]], C, { round: 5, tex: 'folds', size: 6 }).poly([[26, 36], [43, 35], [43, 39], [26, 40]], B, { round: 3 });
  e.limb([[1, 41], [22, 37], [44, 32], [56, 29]], 1.4, 1.3, B, { line: true });
  e.poly([[50, 28], [63, 26], [53, 33], [56, 38], [49, 34], [47, 25]], A, { round: 3 });
  e.limb([[42, 24], [47, 31], [43, 33]], 3.6, 3, A).stamp(27, 33, `
.aaaa
abcdca
bcddcb
abcbba
.aaaa.`).stamp(41, 30, `
.aaaa.
bccdca
bcddcb
abcbba
.aaaa.`);
  e.form([[17, 25], [21, 17], [30, 17], [33, 24], [28, 30], [19, 30]], A, { round: 5 }).form([[38, 19], [45, 17], [50, 22], [48, 28], [40, 28]], A, { round: 5 });
  e.limb([[18, 27], [24, 29], [31, 26]], .8, .8, 'gh', { line: false }).limb([[40, 27], [45, 28], [49, 25]], .8, .8, 'gh', { line: false });
  e.poly([[20, 17], [16, 12], [21, 13]], 'ghi').form([[35, 5], [30, 1], [21, 1], [13, 7], [9, 16], [16, 12], [25, 9]], C, { round: 5, tex: 'fur', size: 5 });
  e.form([[27, 13], [30, 5], [38, 3], [45, 8], [46, 17], [42, 23], [32, 22]], A, { round: 7 });
  e.poly([[33, 12], [47, 11], [47, 15], [42, 16], [42, 22], [39, 22], [39, 16], [34, 16]], 'll', { flat: true });
  e.stamp(35, 12, `
qq...qq
qqq.qqq`).limb([[38, 3], [40, 11]], .8, .8, 'gi', { line: false });
  e.stamp(31, 24, `
..h...h..
.hih.hih.
..hi.ih..
...hih...
....h....`).stamp(29, 33, `
aaaaaaaaaaaaa
.bcdcbbbcbba.`);
  return e.finish();
} };

art.crag = { colors: { base: pal('a:30284c b:5c4860 c:94786c d:ccac84 e:f8e8b8 f:204050 g:387048 h:88a840 i:e0e078 l:701c40 m:d04028 n:f89838 o:f8f0a0'), cinder: pal('a:2c1c40 b:4c3048 c:74505c d:a88474 e:e8c8a0 f:702048 g:c03c34 h:f08838 i:f8e080 l:801c40 m:e05028 n:f8a838 o:f8f4b0') }, draw() {
  const e = new Easel(64, 64);
  e.limb([[8, 42], [3, 48], [1, 56]], 4, 1, A, { tex: 'scales', size: 4 });
  e.form([[14, 42], [24, 42], [23, 54], [24, 58], [12, 58], [14, 50]], A, { round: 5, lift: -.15 }).form([[36, 43], [46, 42], [46, 53], [48, 58], [36, 58], [37, 50]], A, { round: 5, lift: -.15 });
  e.form([[42, 34], [47, 26], [56, 25], [62, 32], [63, 39], [58, 43], [50, 45], [42, 43]], A, { round: 6, tex: 'scales', size: 5 });
  e.form([[48, 40], [56, 39], [62, 40], [60, 45], [52, 48], [46, 45]], A, { round: 4 });
  e.form([[7, 42], [20, 36], [40, 37], [47, 42], [44, 50], [28, 53], [12, 50]], A, { round: 7, tex: 'rings', size: 5 });
  e.poly([[3, 41], [5, 27], [12, 24], [13, 13], [22, 15], [27, 5], [35, 13], [43, 14], [45, 25], [50, 31], [48, 41], [36, 45], [18, 45]], A, { round: 13, tex: 'rock', size: 11 });
  for (const p of [[[15, 17], [10, 3], [22, 13]], [[25, 11], [28, 0], [35, 12]], [[38, 17], [47, 8], [45, 22]], [[5, 31], [0, 21], [11, 25]]]) e.poly(p, 'abcde', { round: 3 });
  e.limb([[7, 38], [16, 34], [21, 38], [30, 31], [37, 34], [46, 34]], 1, .8, 'mn', { line: false, flat: true }).limb([[21, 36], [20, 27], [25, 21]], .8, .6, 'mn', { line: false }).limb([[33, 32], [36, 25], [35, 19]], .8, .6, 'mn', { line: false });
  e.form([[6, 27], [12, 23], [20, 25], [17, 29], [11, 31]], B, { round: 3, tex: 'fur', size: 2, lift: .1 }).form([[24, 13], [31, 11], [35, 15], [29, 18]], B, { round: 3, tex: 'fur', size: 2, lift: .1 }).form([[36, 26], [43, 24], [46, 28], [40, 31]], B, { round: 3, tex: 'fur', size: 2, lift: .1 });
  e.form([[4, 44], [15, 42], [18, 52], [20, 61], [4, 62], [5, 53]], A, { round: 6, tex: 'scales', size: 5 }).form([[28, 45], [38, 44], [40, 54], [42, 61], [27, 62], [28, 54]], A, { round: 6, tex: 'scales', size: 5 });
  e.stamp(4, 60, `
eed.eed.eed.eed
dd.edd.edd.edd.`).stamp(27, 60, `
eed.eed.eed.eed
dd.edd.edd.edd.`);
  e.poly([[55, 27], [60, 16], [61, 30]], 'cde', { round: 3 }).poly([[48, 27], [47, 18], [54, 26]], 'cde', { round: 3 });
  e.stamp(50, 30, `
kkkk...
.kmnkk.
..konnk
...kkk.`).stamp(50, 39, `
kkkkkkkkkkkkk
.ekelklekelkk
..lllllllll..`).dots([[60, 34]], 'k');
  return e.finish();
} };

art.moth = { colors: { base: pal('a:302458 b:5c4884 c:9880a4 d:d8bcb4 e:f8f0d0 f:402444 g:7c4c50 h:bc8c64 i:f0d8a0 l:501448 m:b02850 n:f08058 q:f8d868') }, draw() {
  const e = new Easel(64, 64);
  e.poly([[38, 28], [44, 10], [57, 1], [62, 8], [61, 21], [54, 29], [42, 33]], A, { round: 7, lift: -.18 });
  e.form([[30, 33], [16, 34], [4, 42], [3, 53], [9, 60], [15, 55], [20, 62], [26, 54], [32, 46]], A, { round: 8, tex: 'fur', size: 6, lift: -.05 });
  e.poly([[36, 29], [32, 12], [21, 3], [7, 1], [1, 6], [4, 13], [1, 19], [5, 25], [4, 32], [12, 35], [22, 37], [33, 36]], A, { round: 9, tex: 'fur', size: 7, lift: .04 });
  for (const p of [[[34, 30], [22, 17], [7, 3]], [[33, 32], [19, 24], [3, 18]], [[33, 34], [19, 32], [6, 31]], [[30, 37], [17, 44], [7, 56]], [[31, 39], [24, 49], [20, 59]]]) e.limb(p, 1, .5, 'gh', { line: false });
  e.form([[12, 14], [18, 10], [25, 15], [23, 22], [15, 22]], 'fgh', { round: 3 }).form([[15, 15], [19, 13], [22, 16], [20, 20], [16, 19]], 'lmn', { round: 3 }).stamp(17, 14, `
.kk.
kqqk
.kk.`).form([[12, 45], [17, 42], [21, 46], [17, 51], [12, 50]], 'fmn', { round: 3 }).stamp(15, 45, `
kq
qk`);
  e.dots([[3, 7], [4, 27], [8, 33], [5, 54], [22, 57], [60, 12]], `
lm
m.`);
  e.limb([[39, 40], [48, 46], [46, 54]], 1.2, .7, B).limb([[41, 38], [52, 42], [54, 50]], 1.2, .7, B).limb([[37, 42], [41, 51], [37, 58]], 1.2, .7, B);
  e.form([[33, 37], [41, 39], [41, 50], [35, 59], [27, 63], [28, 55], [30, 45]], B, { round: 5, tex: 'rings', size: 4 });
  e.form([[31, 32], [37, 25], [46, 27], [48, 35], [42, 42], [34, 41]], B, { round: 6, tex: 'fur', size: 3, lift: .06 });
  e.limb([[45, 20], [47, 9], [56, 5]], .9, .6, B).limb([[49, 21], [55, 14], [63, 14]], .9, .6, B);
  e.stamp(44, 5, `
...h.h.h
..h.h.h.
.h......
h.......
.h......`).stamp(53, 16, `
h.h.h.h
.h.h.h.`);
  e.form([[41, 24], [44, 18], [52, 18], [57, 24], [55, 30], [47, 33], [42, 30]], B, { round: 5, tex: 'fur', size: 3, lift: .06 });
  e.form([[47, 21], [52, 20], [55, 24], [52, 28], [47, 27]], 'lmn', { round: 4 }).stamp(48, 21, `
.qn.
qn..
....
..mn`).limb([[54, 30], [59, 33], [57, 38], [54, 36]], .7, .6, 'mn', { line: false });
  return e.finish();
} };

art.queen = { colors: { base: pal('a:481450 b:942058 c:dc4868 d:f89888 e:f8e0b8 f:182450 g:205450 h:4c8c40 i:b8d860 m:607c70 n:b0c090 o:f4f4c8 p:c08830 q:f8e080'), tide: pal('a:20286c b:2c60a0 c:48a8b8 d:98e0c0 e:f4f8d0 f:281c50 g:4c3c80 h:8068a8 i:d0a8c0 m:4c7098 n:90bcc0 o:f0f8dc p:c06070 q:f8c8a0') }, draw() {
  const e = new Easel(96, 96), thorns = l => l.forEach(([x, y, s]) => e.stamp(x, y, s > 0 ? `
q...
pq..
.pq.
.ppp` : `
...q
..qp
.qp.
ppp.`));
  e.limb([[42, 74], [22, 66], [8, 50], [14, 32], [6, 22], [12, 14]], 4.6, 1.2, B, { tex: 'rings', size: 6 }); e.limb([[56, 74], [78, 66], [88, 50], [80, 38], [88, 27], [82, 20]], 4.6, 1.2, B, { tex: 'rings', size: 6 });
  thorns([[13, 52, 1], [6, 38, 1], [16, 30, -1], [88, 48, -1], [78, 34, 1], [90, 28, -1], [26, 62, 1], [72, 62, -1]]);
  for (const [x, y, a, r] of [[48, 74, 195, 32], [48, 74, 165, 30], [50, 74, 345, 32], [50, 74, 15, 30], [48, 74, 222, 27], [50, 74, 318, 27]]) { const t = a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), P = (u, v) => [x + c * u - s * v, y + s * u * .8 + c * v]; e.form([P(4, -9), P(r * .65, -12), P(r, -4), P(r * 1.08, 1), P(r, 5), P(r * .65, 12), P(4, 9)], A, { round: 9, tex: 'fur', size: 9 }).limb([P(6, 0), P(r * .9, 0)], .7, .5, 'bc', { line: false }); }
  e.limb([[40, 84], [22, 88], [8, 82], [2, 90]], 4.5, 1.2, B, { tex: 'rings', size: 6 }).limb([[58, 84], [76, 90], [88, 83], [94, 91]], 4.5, 1.2, B, { tex: 'rings', size: 6 }).limb([[46, 86], [36, 94], [24, 94]], 4, 1.2, B).limb([[52, 86], [62, 94], [74, 94]], 4, 1.2, B);
  thorns([[20, 82, 1], [76, 84, -1], [10, 78, 1]]);
  // hair of petals and thorns behind the shoulders
  e.poly([[46, 8], [34, 10], [27, 20], [30, 27], [23, 36], [29, 41], [25, 51], [35, 50], [41, 40], [57, 42], [64, 51], [69, 48], [66, 39], [71, 33], [65, 25], [66, 16], [57, 8]], A, { round: 9, tex: 'folds', size: 9, lift: -.1 });
  const skin = 'gmno';
  e.limb([[39, 44], [30, 52], [27, 62], [18, 60]], 3.4, 2, skin).stamp(10, 55, `
.o......
.no.o...
..no.no.
onnnnnnn
.mmnnnnm
...mnmm.
..nm....
.o......`);
  e.form([[38, 42], [48, 38], [58, 42], [58, 50], [54, 57], [56, 66], [42, 66], [42, 56], [38, 50]], skin, { round: 7 });
  e.poly([[38, 47], [48, 51], [58, 47], [58, 55], [54, 60], [57, 72], [41, 72], [43, 60], [38, 55]], B, { round: 6, tex: 'scales', size: 5, lift: .05 }).stamp(46, 50, `
.pqp.
pqeqp
.pqp.
..p..`);
  e.limb([[57, 44], [68, 48], [74, 40], [80, 32]], 3.4, 2, skin).stamp(77, 24, `
.....o..
.o..no..
.no.no.o
..nonono
..nnnnn.
..mnnnm.
..mnnm..`);
  e.form([[33, 44], [38, 38], [46, 41], [42, 47], [36, 49]], A, { round: 4 }).form([[53, 41], [60, 38], [65, 44], [61, 49], [55, 47]], A, { round: 4 });
  for (const [x, y, r, k] of [[36, 74, 11, -.3], [61, 74, 11, .3], [48, 77, 12, 0]]) e.form([[x - r, y - 5], [x, y - 10], [x + r, y - 5], [x + r * .8, y + 7], [x + k * 9, y + 12], [x - r * .8, y + 7]], A, { round: 8, tex: 'fur', size: 8, lift: .06 });
  e.limb([[48, 32], [49, 42]], 3.4, 4, skin);
  e.form([[39, 20], [43, 13], [52, 12], [58, 18], [59, 27], [54, 35], [49, 38], [43, 33], [39, 27]], skin, { round: 7 });
  e.poly([[37, 25], [36, 16], [44, 9], [56, 9], [61, 17], [60, 22], [55, 17], [49, 15], [43, 18], [41, 26], [38, 33]], A, { round: 5, tex: 'folds', size: 6 });
  e.poly([[36, 15], [32, 2], [41, 8], [43, -1], [49, 7], [56, -1], [57, 8], [66, 3], [61, 15], [49, 11]], 'ppq', { round: 3 }).stamp(47, 7, `
.c.
cec
bcb
.b.`);
  e.stamp(43, 21, `
kkkk...kkkk
.kqqk.kqqk.
..kqk.kqk..
...k...k...`).stamp(47, 27, `
m..
.m.
mm.`).stamp(46, 31, `
bccccb
.bkkb.`).stamp(41, 28, `
nm
.n`);
  return e.finish();
} };

art.angler = { colors: { base: pal('a:18184c b:28387c c:3c78a0 d:78b8ac e:d8ecb8 f:301848 g:642c68 h:a85078 i:e8a090 l:28102c m:c8b890 o:f8f4d8 p:f09830 q:f8e878') }, draw() {
  const e = new Easel(96, 96);
  e.poly([[14, 48], [1, 26], [9, 30], [10, 24], [20, 36], [24, 48], [20, 60], [11, 74], [9, 67], [1, 71]], B, { round: 6, tex: 'folds', size: 8 });
  e.poly([[26, 32], [24, 13], [32, 19], [36, 7], [43, 17], [50, 8], [55, 20], [58, 28]], B, { round: 6, tex: 'folds', size: 9 });
  for (const p of [[[31, 32], [25, 15]], [[38, 28], [36, 9]], [[46, 27], [50, 10]]]) e.limb([p[0], p[1]], 1, .7, 'cd', { line: false });
  e.poly([[34, 72], [30, 88], [38, 84], [42, 94], [48, 85], [54, 88], [54, 74]], B, { round: 5, tex: 'folds', size: 8 });
  e.form([[12, 48], [24, 32], [42, 23], [60, 23], [74, 31], [80, 40], [76, 62], [66, 78], [46, 80], [26, 68]], A, { round: 18, tex: 'scales', size: 7 });
  e.form([[42, 52], [58, 42], [80, 40], [90, 46], [90, 64], [80, 78], [62, 80], [46, 70]], 'llf', { flat: true });
  e.form([[52, 66], [62, 62], [76, 66], [82, 74], [68, 79], [54, 76]], 'fgh', { round: 6 });
  e.form([[44, 60], [40, 74], [48, 88], [66, 93], [84, 88], [94, 74], [92, 66], [84, 78], [68, 82], [54, 76]], A, { round: 7, tex: 'scales', size: 5 });
  e.form([[38, 40], [46, 28], [62, 24], [78, 28], [92, 40], [94, 48], [84, 45], [68, 45], [54, 52], [44, 58]], A, { round: 8, tex: 'scales', size: 5 });
  for (const [x, y, n, t] of [[50, 53, 9, 1], [57, 49, 13, 0], [64, 46, 10, 1], [71, 45, 15, 0], [78, 45, 11, 1], [85, 45, 15, -1], [90, 46, 8, -1]]) e.poly([[x - 3, y], [x + 3, y - 1], [x + t, y + n]], 'mmo', { round: 2, lift: .1 });
  for (const [x, y, n, t] of [[52, 77, 9, -1], [59, 81, 14, 0], [66, 83, 11, 1], [73, 83, 15, 0], [80, 81, 12, 1], [87, 76, 13, 1], [92, 70, 8, 0]]) e.poly([[x - 3, y], [x + 3, y], [x + t, y - n]], 'mmo', { round: 2, lift: .1 });
  e.form([[58, 28], [65, 25], [73, 29], [73, 37], [65, 41], [58, 36]], 'bcd', { round: 3 }).form([[60, 30], [65, 27], [71, 31], [70, 36], [65, 38], [60, 35]], 'mpq', { round: 5 }).stamp(65, 29, `
.kk.
kkkk
kkkk
kokk
kkkk
.kk.`).limb([[56, 28], [65, 27], [76, 33]], 1.5, 1.3, 'abc');
  for (const p of [[[36, 46], [33, 54], [36, 62]], [[31, 47], [28, 54], [31, 61]], [[41, 49], [38, 56], [41, 64]]]) e.limb(p, 1.2, .8, 'aa', { line: false }).limb(p.map(([x, y]) => [x + 1.6, y]), .6, .6, 'dd', { line: false });
  e.poly([[30, 58], [17, 64], [12, 76], [19, 74], [22, 81], [27, 75], [33, 77], [36, 64]], B, { round: 5, tex: 'folds', size: 6 });
  e.limb([[56, 26], [55, 12], [66, 4], [79, 7], [84, 14]], 2, 1, 'abc').form([[78, 18], [82, 13], [89, 13], [93, 19], [90, 26], [83, 27], [78, 23]], 'ppqo', { glow: true, round: 5 }).stamp(82, 28, `
..p...
p...p.
..q...`).dots([[76, 14], [94, 12]], 'q');
  e.dots([[24, 44], [30, 40], [20, 50], [26, 64], [48, 90], [56, 91], [66, 90]], `
.q.
qoq
.p.`);
  return e.finish();
} };

art.golem = { colors: { base: pal('a:281c44 b:4c3c5c c:807078 d:bcac98 e:f4e8c4 f:542c50 g:8c5038 h:d89438 i:f8e088 l:681844 m:c83030 n:f07828 o:f8c040 q:fcf8b8') }, draw() {
  const e = new Easel(96, 96);
  // smoke stacks
  e.poly([[26, 24], [25, 6], [36, 6], [36, 24]], A, { round: 5, tex: 'rings', size: 6 }).poly([[23, 3], [38, 3], [38, 8], [23, 8]], B, { round: 3 }).poly([[41, 20], [41, 9], [50, 9], [50, 20]], A, { round: 4, tex: 'rings', size: 6, lift: -.1 }).poly([[39, 6], [52, 6], [52, 11], [39, 11]], B, { round: 3 });
  e.form([[58, 34], [70, 30], [77, 37], [74, 46], [62, 46]], A, { round: 6, tex: 'rock', size: 9, lift: -.1 }).limb([[70, 42], [80, 46], [84, 38]], 6, 5.5, A, { round: 5, tex: 'rings', size: 5, lift: -.08 });
  e.form([[73, 30], [76, 16], [86, 13], [94, 19], [95, 30], [89, 37], [78, 37]], A, { round: 7, tex: 'rock', size: 10 });
  for (const x of [75, 80, 85, 90]) e.form([[x, 17], [x + 2.5, 14], [x + 5, 17], [x + 5, 24], [x, 24]], A, { round: 3, lift: .05 });
  e.form([[50, 68], [64, 66], [66, 80], [68, 88], [50, 88], [52, 78]], A, { round: 7, tex: 'rock', size: 9, lift: -.08 }).poly([[49, 86], [70, 85], [76, 91], [76, 95], [48, 95]], A, { round: 5 });
  e.form([[22, 68], [38, 68], [38, 80], [36, 88], [20, 88], [22, 78]], A, { round: 7, tex: 'rock', size: 9 }).poly([[17, 86], [38, 85], [45, 91], [45, 95], [14, 95]], A, { round: 5 });
  e.poly([[21, 78], [39, 77], [39, 82], [20, 83]], B, { round: 3 }).poly([[51, 77], [66, 76], [67, 81], [51, 82]], B, { round: 3 });
  e.form([[18, 38], [26, 24], [44, 20], [62, 25], [70, 38], [68, 58], [60, 72], [28, 73], [19, 58]], A, { round: 14, tex: 'rock', size: 13 });
  // furnace mouth in the belly
  e.form([[33, 50], [38, 42], [54, 42], [62, 49], [62, 62], [56, 68], [38, 68], [33, 61]], B, { round: 4 }).form([[37, 51], [41, 46], [54, 46], [58, 51], [58, 60], [53, 64], [42, 64], [37, 59]], 'llm', { flat: true });
  e.poly([[38, 63], [38, 55], [41, 58], [43, 49], [46, 56], [49, 47], [52, 56], [55, 51], [57, 63]], 'mnoq', { glow: true, round: 7, line: false, dither: .3 });
  for (const x of [42, 47.5, 53]) e.limb([[x, 44], [x, 66]], 1.1, 1.1, 'abc');
  e.poly([[19, 37], [70, 35], [70, 39], [19, 41]], B, { round: 3 }); for (let x = 22; x < 70; x += 7) e.stamp(x, 37, `
ih
hf`);
  for (const [x, y] of [[36, 48], [58, 48], [36, 62], [58, 62]]) e.stamp(x, y, 'if');
  // glowing cracks
  e.limb([[24, 44], [29, 49], [25, 55], [29, 61]], 1, .7, 'no', { line: false, flat: true }).limb([[66, 43], [63, 47], [67, 53]], .9, .6, 'no', { line: false, flat: true }).limb([[80, 20], [84, 26], [81, 31]], .9, .6, 'no', { line: false, flat: true });
  // head, sunk between the shoulders
  e.form([[42, 28], [42, 17], [50, 11], [61, 12], [68, 19], [68, 30], [60, 36], [48, 36]], A, { round: 7, tex: 'rock', size: 12, lift: .04 }).poly([[41, 19], [69, 17], [70, 22], [41, 24]], B, { round: 3 });
  e.stamp(50, 24, `
kkkkk.kkkkkk
knoqkkknoqnk
kkooqkkkooqk
.kkkk..kkkk.`).stamp(50, 30, `
kkkkkkkkkkkkkk
konkonkonkonok
kkkkkkkkkkkkk.`);
  // near arm hangs forward
  e.form([[6, 38], [10, 25], [22, 21], [32, 27], [33, 39], [24, 46], [11, 46]], A, { round: 9, tex: 'rock', size: 11, lift: .05 }).limb([[9, 41], [20, 44], [32, 38]], 1.6, 1.4, 'fghi');
  e.limb([[17, 45], [13, 56], [17, 64]], 6.5, 6.5, A, { round: 5, tex: 'rings', size: 5 });
  e.form([[4, 70], [8, 60], [20, 57], [30, 62], [32, 74], [27, 83], [12, 84], [4, 78]], A, { round: 8, tex: 'rock', size: 11, lift: .04 }).limb([[6, 63], [18, 59], [30, 64]], 2, 1.8, 'fghi');
  for (const [x, y] of [[9, 74], [15, 75], [21, 75], [27, 72]]) e.form([[x - 3, y], [x, y - 3], [x + 3, y], [x + 3, y + 8], [x - 1, y + 10], [x - 3, y + 7]], A, { round: 3, lift: .06 });
  e.limb([[14, 28], [20, 33], [17, 38]], .9, .6, 'no', { line: false, flat: true });
  e.dots([[29, 1], [34, 0], [44, 3], [48, 1]], 'n').dots([[31, 0], [46, 4]], 'o');
  return e.finish();
} };

const SHIP = pal('a:481848 b:903050 c:d85848 d:f8a878 f:6c4060 g:c08c70 h:f0d098 i:fcf4d0 l:3c2040 m:704038 n:b07040 o:e8b868 q:f8e088');
const SILK = 'abcd', CREAM = 'fghi', WOOD = 'lmno';
const gores = (cx, w, turn = 0) => (x, y, x0, x1, y0, y1) => { const v = (y + .5 - (y0 + y1) / 2) / ((y1 - y0 + 2) / 2), u = (x + .5 - cx) / (Math.sqrt(Math.max(.02, 1 - v * v)) * w); return Math.floor(Math.asin(Math.max(-1, Math.min(1, u))) * 2.55 + turn + 50.5) & 1 ? CREAM : SILK; };
const oval = (x, y, a, b) => Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * Math.PI / 6) * a, y + Math.sin(i * Math.PI / 6) * b]);
for (const bank of [-1, 0, 1]) art['ship' + bank] = { colors: { base: SHIP }, draw() {
  const e = new Easel(76, 64), cx = 38 + bank * 2, bx = 38 - bank;
  for (const s of [-1, 1]) e.limb([[cx + s * 18, 32], [bx + s * 13, 42]], .6, .6, 'mm');
  for (const s of [-1, 1]) e.form([[cx + s * 25, 17 - s * bank * 3], [cx + s * 32, 12 - s * bank * 3], [cx + s * 34, 24 - s * bank * 3], [cx + s * 31, 34 - s * bank * 3], [cx + s * 25, 29 - s * bank * 3]], SILK, { round: 5, tex: 'folds', size: 7 });
  e.form(oval(cx, 19, 28, 18), SILK, { round: 16, pick: gores(cx, 28, bank * .4) }); e.limb([[cx - 27, 22], [cx, 27], [cx + 27, 22]], .7, .7, 'mo', { line: false });
  e.stamp(cx - 2, 15, `
.oqo.
oqiqo
oqiqo
.oqo.
..o..`);
  e.poly([[bx - 14, 41], [bx + 14, 41], [bx + 12, 50], [bx + 6, 57], [bx - 6, 57], [bx - 12, 50]], WOOD, { round: 7, tex: 'rings', size: 4 }).poly([[bx - 15, 40], [bx + 15, 40], [bx + 15, 43], [bx - 15, 43]], WOOD, { round: 2, lift: .15 });
  e.form(oval(bx, 51, 5, 5.5), 'lmo', { round: 3 }).form(oval(bx, 51, 3.4, 4), 'noqi', { glow: true, round: 4, line: false }); e.limb([[bx - 18, 47], [bx - 14, 49]], .8, .8, WOOD).limb([[bx + 14, 49], [bx + 18, 47]], .8, .8, WOOD);
  for (const s of [-1, 1]) e.form(oval(bx + s * 19, 47, 1.6, 6), 'mno', { round: 2 });
  return e.finish();
} };
art.shipSide = { colors: { base: SHIP }, draw() {
  const e = new Easel(46, 44);
  for (const x of [13, 23, 32]) e.limb([[x, 22], [x, 31]], .6, .6, 'mm');
  e.poly([[36, 9], [45, 4], [45, 21], [37, 17]], SILK, { round: 3 }); e.form([[1, 13], [6, 5], [18, 1], [32, 3], [42, 12], [32, 22], [18, 24], [6, 21]], SILK, { round: 11, pick: x => Math.floor((x + 2) / 6) & 1 ? CREAM : SILK }).limb([[3, 16], [20, 20], [40, 14]], .6, .6, 'mo', { line: false });
  e.poly([[5, 29], [38, 29], [35, 36], [30, 40], [14, 40], [9, 36]], WOOD, { round: 5, tex: 'rings', size: 4 }).poly([[3, 28], [40, 28], [40, 31], [3, 31]], WOOD, { round: 2, lift: .15 });
  e.dots([[13, 33], [20, 33], [27, 33]], `
lqql
lqil`).form(oval(39, 35, 1.6, 5), 'mno', { round: 2 });
  return e.finish();
} };

let out = '// Creature and airship pixel art: one letter per pixel, coloured by the palettes beside it.\n// Edit pixels here by hand, or redraw a layout in tools/draw-monsters.mjs and run it (that rewrites this file).\nexport const CREATURES = {\n';
for (const [n, a] of Object.entries(art)) {
  const g = a.draw(), used = new Set(g.join('')); used.delete('.'); const lost = [...used].filter(l => !a.colors.base[l]); if (lost.length) console.log(n, 'has no colour for', lost.join(' '));
  if (used.size > 15) console.log(n, 'uses', used.size, 'colours');
  out += `  ${/^\w+$/.test(n) ? n : `'${n}'`}: {\n    colors: ${JSON.stringify(Object.fromEntries(Object.entries(a.colors).map(([k, p]) => [k, Object.fromEntries(Object.entries(p).filter(([l]) => used.has(l)))]))).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'").replace(/,/g, ', ')},\n    grid: \`\n${g.join('\n')}\`,\n  },\n`;
}
writeFileSync(new URL('../js/art/creatures.js', import.meta.url), out + '};\n');
