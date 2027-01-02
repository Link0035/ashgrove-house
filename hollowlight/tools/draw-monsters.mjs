// Lays out the large sprites and writes js/art/creatures.js. Run: node tools/draw-monsters.mjs
// All enemies face right, towards the party. Palettes: k is the near-black outline; every ramp shifts
// from a cool, violet shadow to a warm light. An extra palette recolours the same grid for a tougher cousin.
import { writeFileSync } from 'node:fs';
import { Easel } from './easel.mjs';
import { recolours } from './recolours.mjs';
import { beasts } from './beasts.mjs';
import { unlit } from './unlit.mjs';
import { glassworks } from './glassworks.mjs';
import { mill } from './mill.mjs';
import { wardens } from './wardens.mjs';
import { masters } from './masters.mjs';
import { harbour } from './harbour.mjs';
import { strays } from './strays.mjs';
import { nobodies } from './nobodies.mjs';
import { combstage } from './combstage.mjs';
import { wishes } from './wishes.mjs';
import { bedtime } from './bedtime.mjs';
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

art.wisp = { colors: { base: pal('a:601848 b:b02040 c:e85028 d:f8a030 e:f8f090 f:281840 g:4c2c54 h:80505c i:c89070 o:fffce0'), blue: pal('a:28206c b:3448b4 c:4090d8 d:80d8d8 e:e8fcd0 f:201c48 g:3c3868 h:6c6c90 i:b0b8a8 o:fcfcf0'), night: pal('a:28184c b:443478 c:6c60ac d:a09cd4 e:e4e4f8 f:1c1438 g:382c50 h:685c78 i:a8a0a4 o:f8f8fc') }, draw() {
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

art.husk = { colors: { base: pal('a:28284c b:4c5078 c:848ca4 d:c8ccc4 e:f8f4dc f:502c48 g:98602c h:e0a838 i:f8e890 l:381440 m:781c48 n:b83c48 o:e88858 q:78f0e8 '), rust: pal('a:382448 b:704050 c:b06c50 d:e0a870 e:f8e8b8 f:28304c g:40647c h:70a498 i:c8e0b0 l:201c4c m:303c78 n:5070a0 o:98b8b0 q:f8d850 '), night: pal('a:1c1c44 b:34386c c:5c6498 d:949cc4 e:d4d8e8 f:301c48 g:5c4468 h:9c7c94 i:d8c0b8 l:281040 m:483068 n:7058a0 o:a898d0 q:f8d868') }, draw() {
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

art.moth = { colors: { base: pal('a:302458 b:5c4884 c:9880a4 d:d8bcb4 e:f8f0d0 f:402444 g:7c4c50 h:bc8c64 i:f0d8a0 l:501448 m:b02850 n:f08058 q:f8d868'), night: pal('a:1c1c4c b:3c3c7c c:6468a8 d:9ca4cc e:dce4f0 f:2c1c4c g:544470 h:8c7c9c i:d0c4c8 l:20205c m:3858a0 n:68a8d0 q:e0fcf4') }, draw() {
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

// ---- the four bosses of the heroes' own tales ----
art.shade = { colors: { base: pal('a:180c38 b:302060 c:543888 d:8c5cb0 e:c89cd0 f:201448 g:3c3474 h:6c6ca8 i:a8b8d8 l:2c1030 m:703048 n:c86058 o:f8b878 p:98f0e0 q:f0fff0') }, draw() {
  const e = new Easel(80, 94);
  // smoke trailing behind, blown away from the light
  e.poly([[30, 22], [20, 14], [9, 16], [1, 8], [5, 22], [0, 30], [10, 32], [4, 42], [14, 44], [6, 56], [16, 58], [8, 72], [20, 70], [14, 86], [28, 80], [36, 50]], A, { glow: true, round: 12, dither: .32, tex: 'folds', size: 14 });
  // far arm raises a dead lantern
  e.limb([[46, 36], [57, 32], [64, 22]], 5, 3.4, B, { tex: 'folds', size: 6 });
  e.limb([[64, 20], [67, 15], [70, 19]], 1, .8, 'lm');
  e.poly([[62, 20], [76, 20], [74, 24], [64, 24]], 'lmno', { round: 3 }).poly([[64, 24], [75, 24], [76, 37], [63, 37]], 'fgh', { round: 5 }).poly([[62, 37], [77, 37], [75, 41], [64, 41]], 'lmno', { round: 3 });
  e.stamp(66, 26, `
..p...p
.pqp.p.
pqqqp..
.pqqp.p
p.pp...
...p..p
.p...p.`).limb([[69.5, 24], [69.5, 37]], .6, .6, 'lm', { line: false });
  // long coat, leaning forward
  e.form([[27, 36], [38, 29], [50, 33], [52, 46], [56, 60], [66, 78], [63, 91], [53, 85], [47, 92], [39, 84], [31, 93], [23, 86], [16, 90], [20, 70], [25, 54]], B, { round: 13, tex: 'folds', size: 11 });
  e.poly([[40, 34], [47, 36], [49, 54], [54, 84], [47, 88], [41, 58]], 'abc', { round: 5, tex: 'folds', size: 7, lift: -.08 });
  e.limb([[41, 36], [43, 56], [48, 86]], .9, .8, 'hi', { line: false }).limb([[48, 37], [51, 56], [57, 82]], .9, .8, 'gh', { line: false });
  e.poly([[25, 54], [52, 51], [53, 56], [25, 59]], 'lmno', { round: 3 }).stamp(42, 51, `
.ooo.
onnmo
onkmo
onmmo
.ooo.`);
  // torn cape collar
  e.form([[22, 40], [25, 29], [37, 25], [51, 30], [54, 40], [46, 37], [42, 44], [35, 38], [29, 46]], A, { round: 6, tex: 'folds', size: 8, lift: .05 });
  // near arm, sword of cold flame
  e.poly([[30, 66], [36, 64], [60, 70], [79, 64], [64, 75], [36, 71]], 'dpq', { glow: true, round: 3 });
  e.limb([[28, 41], [22, 52], [30, 64]], 5.6, 3.8, B, { tex: 'folds', size: 6 }).poly([[33, 60], [37, 61], [36, 75], [32, 74]], 'lmno', { round: 2 });
  e.form([[27, 63], [32, 61], [36, 65], [34, 70], [28, 69]], 'cde', { round: 3 });
  // head: Wren's own spiky hair, made of smoke
  e.form([[33, 17], [39, 13], [48, 15], [51, 21], [49, 29], [42, 32], [35, 29]], 'abcd', { round: 6 });
  e.poly([[30, 27], [24, 22], [29, 19], [22, 12], [30, 12], [28, 3], [37, 8], [42, 0], [45, 8], [54, 5], [51, 12], [56, 16], [48, 18], [42, 17], [38, 21], [36, 29]], A, { round: 7, tex: 'folds', size: 7, lift: .08 });
  e.stamp(39, 20, `
aaa...aaa.
.pqqa.pqqa
..qpa..qp.`).stamp(41, 26, `
kakkakak
.pppppp.
.kakkak.`);
  e.dots([[13, 24], [8, 50], [18, 78], [24, 8]], `
.e.
ede
.e.`).dots([[3, 36], [12, 66], [60, 11]], 'p');
  return e.finish().map(r => r.replace(/l/g, 'a'));       // one shadow tone fewer, to stay within 15 colours
} };

art.examiner = { colors: { base: pal('a:201c44 b:3c3870 c:6c6ca0 d:a8acc8 e:f0ecdc f:281438 g:4c2854 h:804868 i:c0808c l:583048 m:a06838 n:e8b040 o:f8e898 p:58c8d8 q:f07848') }, draw() {
  const e = new Easel(88, 96), half = (x, y) => (x < 43 + Math.sin(y / 9) * 2 ? 'fghi' : 'bcde');
  // halo of an astrolabe
  for (const [r, w] of [[25, 1.8], [19, 1]]) e.limb(Array.from({ length: 25 }, (_, i) => [43 + Math.cos(i * Math.PI / 12) * r, 27 + Math.sin(i * Math.PI / 12) * r]), w, w, 'lmno', { round: 2 });
  for (let i = 0; i < 12; i++) e.stamp(Math.round(42 + Math.cos(i * Math.PI / 6) * 25), Math.round(26 + Math.sin(i * Math.PI / 6) * 25), i % 3 ? `
no
mn` : `
.oo.
onno
.mm.`);
  // arms spread, a flame on one palm and frost on the other
  e.limb([[30, 44], [18, 48], [11, 40]], 6, 4.5, 'fghi', { tex: 'folds', size: 6 }).limb([[56, 44], [68, 49], [76, 41]], 6, 4.5, 'bcde', { tex: 'folds', size: 6 });
  e.poly([[22, 44], [13, 46], [8, 62], [14, 58], [17, 68], [22, 58], [28, 62], [29, 50]], 'fghi', { round: 6, tex: 'folds', size: 6 }).poly([[63, 45], [74, 47], [80, 62], [74, 59], [71, 69], [65, 58], [59, 62], [57, 50]], 'bcde', { round: 6, tex: 'folds', size: 6 });
  e.form([[6, 37], [10, 33], [16, 35], [16, 41], [10, 43]], 'lmno', { round: 3 }).form([[71, 36], [77, 34], [82, 38], [78, 43], [72, 42]], 'lmno', { round: 3 });
  e.stamp(5, 18, `
....q....
...qq....
..qoq..q.
.qqooq.q.
.qooeoqq.
qqoeeooq.
.qoeeoqq.
..qooqq..
...qqq...`).stamp(73, 19, `
....p....
.p..e..p.
..ppepp..
..pepep..
peeeeeeep
..pepep..
..ppepp..
.p..e..p.
....p....`);
  // robe in two halves, over nothing at all
  e.form([[29, 42], [43, 36], [57, 42], [61, 60], [67, 82], [58, 90], [52, 84], [43, 95], [35, 84], [28, 90], [19, 82], [25, 60]], 'bcde', { round: 15, tex: 'folds', size: 10, pick: half });
  e.poly([[39, 44], [47, 44], [48, 78], [43, 86], [38, 78]], 'lmno', { round: 4, tex: 'rings', size: 7 });
  for (const y of [50, 60, 70]) e.stamp(41, y, `
.kk.
kook
knnk
.kk.`);
  e.form([[24, 46], [27, 38], [37, 35], [43, 41], [49, 35], [59, 38], [62, 46], [52, 49], [43, 46], [34, 49]], 'lmno', { round: 5, tex: 'scales', size: 6 });
  // two masks, back to back
  e.form([[43, 12], [33, 11], [26, 19], [27, 30], [34, 38], [43, 37]], 'fgh', { round: 8 }).form([[43, 12], [53, 11], [60, 19], [59, 30], [52, 38], [43, 37]], 'cde', { round: 8, lift: .1 });
  e.poly([[28, 15], [26, 4], [35, 10], [43, 0], [51, 10], [60, 4], [58, 15], [43, 18]], 'lmno', { round: 5 }).stamp(41, 7, `
.pp.
peep
peep
.pp.`);
  e.stamp(29, 21, `
kkkkkk......
.kqoqkk.....
..kkkk......`).stamp(46, 21, `
......aaaaaa
.....aapepa.
......aaaa..`).stamp(31, 31, `
k........
.kk...kkk
...kkk...`).stamp(46, 30, `
...aaa...
aaa...aa.
........a`).limb([[43, 17], [43, 38]], .8, .8, 'mn', { line: false });
  e.dots([[36, 27], [33, 27]], 'i').dots([[52, 28], [55, 28]], 'p');
  return e.finish().map(r => r.replace(/l/g, 'g'));       // one shadow tone fewer, to stay within 15 colours
} };

art.sentinel = { colors: { base: pal('a:1c2450 b:34508c c:5c8cb8 d:a0d0dc e:f4fcf0 f:2c2444 g:504c6c h:88889c i:d0ccc4 l:3c1c38 m:78304c n:b85c58 o:e8b070 p:68f0f0 q:f8f0b0') }, draw() {
  const e = new Easel(92, 96);
  // torn banner on the spear behind
  e.limb([[76, 4], [73, 50], [71, 94]], 1.5, 1.5, 'lmno'); e.poly([[76, 12], [66, 10], [55, 15], [44, 10], [47, 20], [41, 26], [52, 31], [64, 27], [75, 31]], 'lmno', { round: 7, tex: 'folds', size: 10 });
  e.poly([[77, 0], [82, 9], [77, 17], [72, 9]], B, { round: 4 });
  // cloak, stiff with ice
  e.poly([[30, 30], [56, 30], [67, 60], [70, 88], [61, 83], [55, 92], [45, 84], [32, 93], [25, 84], [14, 90], [18, 62]], 'lmn', { round: 12, tex: 'folds', size: 11 });
  // legs
  e.form([[32, 64], [43, 64], [42, 78], [43, 88], [30, 88], [31, 77]], B, { round: 6 }).form([[47, 63], [59, 63], [61, 77], [62, 88], [49, 88], [49, 77]], B, { round: 6, lift: -.06 });
  e.poly([[28, 86], [43, 86], [48, 92], [48, 95], [27, 95]], B, { round: 4 }).poly([[48, 86], [62, 86], [69, 92], [69, 95], [48, 95]], B, { round: 4 });
  e.form([[32, 72], [37, 69], [43, 72], [41, 79], [34, 79]], 'ghi', { round: 4 }).form([[49, 72], [55, 69], [60, 72], [58, 79], [51, 79]], 'ghi', { round: 4 });
  // spear arm
  e.limb([[58, 38], [68, 46], [73, 54]], 7, 5, B, { tex: 'rings', size: 6 }).form([[68, 52], [74, 49], [79, 53], [78, 60], [70, 60]], 'fghi', { round: 4 });
  // body: plate, mail skirt
  e.form([[29, 36], [39, 30], [52, 30], [61, 36], [61, 50], [56, 62], [34, 62], [28, 50]], B, { round: 11 });
  e.poly([[32, 60], [58, 60], [62, 73], [54, 70], [46, 76], [38, 70], [28, 73]], 'fgh', { round: 5, tex: 'scales', size: 5 }).poly([[31, 57], [59, 57], [59, 62], [31, 62]], 'lmno', { round: 3 });
  e.limb([[45, 33], [46, 56]], .8, .8, 'fg', { line: false }).limb([[34, 46], [45, 50], [58, 45]], .7, .7, 'gf', { line: false });
  // pauldrons
  e.form([[51, 36], [55, 27], [65, 27], [71, 35], [68, 43], [57, 43]], B, { round: 7, tex: 'rings', size: 5 }).form([[17, 37], [22, 27], [33, 26], [39, 34], [36, 43], [22, 45]], B, { round: 7, tex: 'rings', size: 5, lift: .05 });
  // helm with a dark slit
  e.form([[35, 24], [36, 12], [45, 6], [55, 11], [58, 20], [55, 31], [46, 35], [38, 31]], B, { round: 8, lift: .04 });
  e.poly([[39, 18], [59, 16], [59, 23], [40, 24]], 'kka', { flat: true }).stamp(45, 18, `
.ppp...ppp
pqqp..pqqp
.pp....pp.`);
  e.poly([[46, 24], [50, 24], [50, 34], [47, 34]], 'ghi', { round: 2 }); for (const x of [41, 53]) for (const y of [27, 30]) e.stamp(x, y, 'kk');
  e.poly([[45, 9], [34, 1], [22, 3], [14, 11], [25, 10], [22, 18], [33, 13], [42, 15]], 'lmno', { round: 5, tex: 'folds', size: 6 });
  // tower shield in front, split down the middle, with a blank name plate
  e.form([[4, 42], [19, 37], [35, 42], [36, 66], [30, 82], [19, 91], [9, 82], [3, 66]], B, { round: 8 }).form([[8, 46], [19, 42], [31, 46], [32, 65], [27, 78], [19, 85], [12, 78], [7, 65]], 'abcd', { round: 9, tex: 'rock', size: 11 });
  e.limb([[19, 43], [17, 55], [21, 66], [19, 84]], .8, .7, 'ka', { line: false, flat: true });
  e.poly([[11, 56], [28, 56], [28, 64], [11, 64]], 'lmno', { round: 3 }).stamp(13, 59, `
kkk.kk..kkk.k
.............
k.kkk..kk.kkk`);
  // ice: icicles, crust, frost light
  for (const [x, y, n] of [[21, 44, 9], [27, 44, 6], [55, 43, 8], [62, 43, 11], [66, 41, 6], [30, 72, 7], [53, 71, 8], [8, 82, 7], [28, 82, 8]]) e.poly([[x, y], [x + 4, y], [x + 1.5, y + n]], 'cde', { round: 2, lift: .15 });
  e.poly([[18, 32], [24, 25], [33, 25], [38, 31], [32, 29], [27, 33], [23, 30]], 'cde', { round: 3, lift: .2 }).poly([[38, 12], [45, 5], [54, 10], [49, 12], [44, 10]], 'cde', { round: 3, lift: .2 });
  e.dots([[24, 50], [12, 70], [64, 32], [41, 40]], `
.e.
ede
.e.`).dots([[87, 30], [3, 28], [84, 66], [10, 20]], 'p');
  return e.finish().map(r => r.replace(/l/g, 'f'));       // one shadow tone fewer, to stay within 15 colours
} };

art.lastpage = { colors: { base: pal('a:3c2850 b:80607c c:c0a090 d:ecd8b0 e:fcf8e0 f:301038 g:601c48 h:a03450 i:e07860 l:482c40 m:986030 n:d8a040 o:f8e088 p:6048b0 q:b8a0f8') }, draw() {
  const e = new Easel(88, 96), sheet = (p, o) => e.poly(p, A, { round: 6, tex: 'folds', size: 15, ...o });
  // loose pages swirling behind
  for (const p of [[[6, 20], [17, 15], [21, 27], [10, 32]], [[72, 12], [82, 17], [77, 29], [67, 24]], [[1, 46], [11, 43], [13, 55], [4, 58]], [[78, 40], [87, 44], [83, 55], [75, 50]], [[24, 4], [33, 1], [35, 11], [27, 13]]]) { e.poly(p, 'bcde', { round: 4 }); const cx = p.reduce((s, q) => s + q[0], 0) / 4, cy = p.reduce((s, q) => s + q[1], 0) / 4; for (const d of [-3, 0, 3]) e.limb([[cx - 3, cy + d], [cx + 3, cy + d - 1]], .5, .5, 'b', { line: false, flat: true }); }
  // cover, lying open
  e.poly([[3, 80], [43, 86], [85, 78], [87, 86], [45, 95], [2, 88]], 'fghi', { round: 5 }); for (const [x, y] of [[2, 80], [80, 79]]) e.poly([[x, y], [x + 7, y + 1], [x + 6, y + 9], [x, y + 8]], 'lmno', { round: 3 });
  e.poly([[6, 77], [24, 72], [43, 80], [43, 89], [24, 83], [7, 85]], A, { round: 5, tex: 'rings', size: 3 }).poly([[43, 80], [62, 71], [82, 76], [82, 83], [63, 82], [43, 89]], A, { round: 5, tex: 'rings', size: 3 });
  // paper body, rising out of the spine in folded layers
  sheet([[22, 77], [26, 58], [33, 46], [55, 45], [62, 58], [68, 76], [56, 72], [45, 82], [33, 73]], { round: 12, lift: -.06 });
  sheet([[28, 62], [30, 46], [40, 38], [51, 39], [59, 48], [61, 62], [52, 58], [45, 66], [37, 58]], { round: 9 });
  for (const [x, y, n] of [[33, 50, 10], [34, 53, 8], [47, 49, 9], [47, 52, 10], [48, 55, 6], [30, 67, 9], [31, 70, 7], [51, 64, 10], [52, 67, 8]]) e.limb([[x, y], [x + n, y - 1]], .5, .5, 'ab', { line: false, flat: true });
  e.poly([[42, 40], [48, 40], [47, 90], [51, 96], [45, 93], [41, 96], [42, 88]], 'fghi', { round: 3, tex: 'folds', size: 9 });   // ribbon marker
  // far arm of rolled paper ends in claws of torn page
  sheet([[56, 47], [66, 44], [75, 52], [77, 62], [70, 57], [62, 56]]); for (const [x, y, t] of [[70, 57, 72], [74, 59, 74], [78, 58, 70]]) e.poly([[x, y], [x + 4, y], [x + 4, t]], 'cde', { round: 2 });
  // near arm holds a quill like a spear
  e.limb([[66, 34], [47, 52], [22, 74]], .9, .7, 'lmn').poly([[62, 41], [64, 28], [75, 18], [85, 14], [83, 25], [76, 35], [67, 40]], 'pqe', { round: 6, tex: 'folds', size: 6 }).limb([[62, 41], [72, 29], [83, 16]], .6, .5, 'e', { line: false });
  sheet([[31, 46], [22, 46], [14, 55], [20, 66], [30, 69], [36, 64], [28, 60], [25, 55], [34, 53]], { lift: .06 }).form([[30, 62], [36, 60], [40, 64], [37, 69], [31, 69]], 'cde', { round: 3 }).poly([[22, 73], [25, 76], [14, 82]], 'kfg', { round: 2 });
  // hood folded from a single sheet, nothing inside but ink
  sheet([[27, 34], [31, 17], [46, 7], [59, 18], [62, 33], [56, 43], [45, 46], [33, 43]], { round: 10, lift: .05 });
  e.form([[35, 32], [39, 21], [48, 18], [56, 25], [56, 35], [49, 41], [39, 40]], 'kkf', { round: 7 }).poly([[46, 6], [51, 15], [47, 19], [42, 15]], 'bcd', { round: 3 });
  e.stamp(40, 27, `
.qq....qq.
qeqq..qeqq
.qq....qq.`).stamp(41, 34, `
q.q.q.q.q
.p.p.p.p.`);
  e.dots([[15, 88], [20, 91], [11, 84], [9, 93]], 'k');
  return e.finish().map(r => r.replace(/l/g, 'a'));       // one shadow tone fewer, to stay within 15 colours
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

// ---- the last boss: a mantle of night with dead lanterns in its antlers, and what is left when it opens ----
const NIGHT = 'abcde', BONE = 'fghi';
const HOLLOW = pal('a:201848 b:342c68 c:504c94 d:787cc0 e:b8c4ec f:4c3050 g:8c6470 h:c8a490 i:f4e0c0 n:a86830 o:f0c050 p:58b8d8 q:e0fcf4');
art.hollow = { colors: { base: HOLLOW }, draw() {
  const e = new Easel(96, 96);
  // far half of the mantle, spread like a wing
  e.form([[50, 30], [66, 30], [80, 40], [90, 56], [94, 76], [88, 72], [86, 86], [78, 78], [73, 93], [64, 82], [55, 92], [48, 70]], NIGHT, { round: 14, tex: 'folds', size: 13, lift: -.16 });
  // antlers, each tine with a dead lantern on a chain
  for (const [p, r0, r1] of [[[[40, 24], [30, 17], [22, 7], [24, 1]], 2.4, .9], [[[31, 18], [18, 18], [9, 10]], 1.7, .8], [[[22, 17], [11, 23], [3, 20]], 1.3, .7], [[[56, 23], [66, 16], [75, 8], [74, 1]], 2.4, .9], [[[66, 16], [78, 18], [87, 10]], 1.7, .8], [[[76, 18], [86, 24], [93, 21]], 1.3, .7], [[[26, 11], [34, 7], [35, 1]], 1.3, .7], [[[70, 11], [62, 7], [61, 1]], 1.3, .7]]) e.limb(p, r0, r1, BONE, { round: 2, tex: 'bark', size: 4 });
  const lantern = (x, y, lit) => e.limb([[x, y], [x, y + 4]], .5, .5, 'nn', { line: false }).poly([[x - 3, y + 6], [x, y + 3], [x + 3, y + 6]], 'fno', { round: 2 }).poly([[x - 3, y + 6], [x + 3, y + 6], [x + 3, y + 12], [x - 3, y + 12]], lit ? 'opq' : 'abc', { round: 3 }).limb([[x - 3, y + 12], [x + 3, y + 12]], .8, .8, 'fno', { line: false });
  lantern(9, 11); lantern(4, 22); lantern(87, 11); lantern(92, 23); lantern(20, 20); lantern(77, 20);
  // near half of the mantle, its hem in rags
  e.form([[44, 28], [30, 31], [17, 41], [7, 58], [2, 79], [10, 74], [12, 89], [22, 80], [29, 95], [38, 84], [47, 95], [56, 84], [62, 92], [63, 66], [58, 40]], NIGHT, { round: 16, tex: 'folds', size: 14 });
  e.form([[33, 34], [47, 30], [62, 35], [65, 46], [56, 53], [46, 55], [35, 52], [29, 44]], NIGHT, { round: 8, tex: 'fur', size: 5, lift: .06 });
  // the hollow in its chest, with one spark left inside
  e.form([[39, 57], [48, 52], [57, 57], [59, 69], [49, 80], [39, 71]], 'kkab', { round: 7 }).form([[45, 62], [49, 58], [53, 63], [49, 71]], 'bpq', { glow: true, round: 4, line: false });
  for (const s of [-1, 1]) for (const y of [57, 62, 67]) e.limb([[48 + s * 11, y], [48 + s * 6, y + 2], [48 + s * 5, y + 4]], 1, .6, BONE, { round: 1 });
  // long hands, reaching towards whoever looks
  e.limb([[22, 44], [14, 56], [20, 67]], 3.4, 2, NIGHT, { round: 4, lift: .05 }).form([[16, 65], [24, 64], [27, 70], [22, 75], [16, 72]], BONE, { round: 4 });
  for (const p of [[[18, 72], [14, 78], [16, 85]], [[21, 74], [20, 81], [23, 88]], [[25, 73], [27, 79], [30, 84]], [[26, 69], [31, 71], [33, 76]]]) e.limb(p, 1.4, .7, BONE, { round: 1 });
  e.limb([[63, 41], [74, 48], [78, 59]], 3.4, 2, NIGHT, { round: 4, lift: .05 }).form([[74, 57], [81, 56], [85, 61], [81, 66], [75, 64]], BONE, { round: 4 });
  for (const p of [[[83, 58], [89, 56], [92, 51]], [[84, 61], [91, 61], [95, 58]], [[82, 64], [88, 67], [92, 66]], [[77, 64], [79, 70], [84, 73]]]) e.limb(p, 1.4, .7, BONE, { round: 1 });
  // a long stag's skull under a cowl
  e.form([[36, 27], [41, 15], [50, 12], [59, 17], [62, 28], [57, 38], [41, 38]], NIGHT, { round: 7, tex: 'folds', size: 9 });
  e.form([[41, 23], [47, 17], [55, 19], [59, 26], [60, 34], [66, 42], [64, 47], [57, 46], [50, 39], [43, 33]], BONE, { round: 6, tex: 'rock', size: 11, lift: .04 });
  e.form([[44, 25], [49, 23], [51, 28], [47, 31]], 'kkk', { flat: true, line: false }).form([[54, 23], [58, 25], [58, 30], [54, 29]], 'kkk', { flat: true, line: false });
  e.stamp(46, 26, `
pq
qp`).stamp(55, 26, `
pq
qp`).dots([[61, 42], [64, 43], [57, 37], [54, 34]], 'f').dots([[57, 46], [60, 47], [63, 47]], 'i');
  // stars caught in the cloth
  e.dots([[11, 64], [30, 47], [24, 58], [33, 73], [18, 82], [43, 88], [72, 70], [84, 77], [67, 57], [57, 88], [88, 64]], 'e').dots([[28, 66], [36, 90], [79, 84], [70, 38]], `
.e.
eqe
.e.`);
  return e.finish();
} };
art.dusk = { colors: { base: HOLLOW }, draw() {
  const e = new Easel(80, 88);
  // torn mantle, far too big for it, open and trailing
  e.form([[40, 26], [55, 28], [67, 42], [76, 62], [79, 80], [71, 77], [67, 87], [58, 80], [50, 87], [40, 60]], NIGHT, { round: 12, tex: 'folds', size: 11, lift: -.14 });
  e.form([[40, 26], [26, 28], [13, 41], [5, 60], [1, 81], [9, 77], [14, 87], [23, 80], [31, 87], [42, 60]], NIGHT, { round: 12, tex: 'folds', size: 11, lift: -.04 });
  // broken antlers
  for (const p of [[[31, 17], [24, 11], [20, 4]], [[25, 12], [18, 12], [14, 8]], [[50, 17], [57, 11], [59, 6]]]) e.limb(p, 1.8, .9, BONE, { round: 2 });
  // small body, knees drawn up
  e.form([[32, 46], [40, 42], [49, 46], [53, 62], [51, 76], [41, 81], [31, 76], [29, 61]], NIGHT, { round: 9, tex: 'fur', size: 6, lift: .08 });
  e.form([[25, 70], [33, 62], [40, 68], [39, 79], [29, 83], [23, 78]], NIGHT, { round: 7, tex: 'fur', size: 6, lift: .13 }).form([[42, 69], [50, 62], [58, 70], [58, 79], [51, 83], [43, 79]], NIGHT, { round: 7, tex: 'fur', size: 6, lift: .13 });
  e.form([[24, 80], [33, 78], [38, 83], [33, 87], [23, 87]], BONE, { round: 4 }).form([[44, 83], [50, 78], [59, 80], [60, 87], [47, 87]], BONE, { round: 4 });
  // arms around the last spark
  e.form([[36, 56], [41, 50], [47, 56], [46, 64], [40, 66], [35, 62]], 'bopq', { glow: true, round: 6, line: false });
  e.limb([[30, 50], [25, 58], [34, 64]], 3, 2, NIGHT, { round: 3, lift: .1 }).limb([[51, 50], [57, 58], [48, 64]], 3, 2, NIGHT, { round: 3, lift: .1 });
  for (const p of [[[34, 62], [38, 62], [40, 60]], [[34, 64], [39, 65], [41, 63]], [[48, 62], [44, 62], [42, 60]], [[48, 64], [44, 65], [42, 64]]]) e.limb(p, 1.1, .7, BONE, { round: 1 });
  // a head that is mostly eyes
  e.form([[21, 30], [25, 18], [36, 12], [48, 13], [58, 21], [61, 32], [55, 43], [42, 48], [29, 44]], NIGHT, { round: 12, tex: 'fur', size: 7, lift: .04 });
  e.form([[28, 31], [33, 24], [39, 28], [40, 36], [34, 41], [29, 38]], 'pqq', { round: 5, glow: true }).form([[45, 28], [51, 24], [56, 30], [56, 37], [51, 41], [45, 37]], 'pqq', { round: 5, glow: true });
  e.form([[33, 30], [37, 30], [38, 36], [34, 38], [32, 35]], 'kka', { round: 3, line: false }).form([[50, 30], [54, 31], [54, 36], [51, 38], [49, 35]], 'kka', { round: 3, line: false });
  e.stamp(33, 30, `
qq
q.`).stamp(50, 30, `
qq
q.`).stamp(41, 42, `
kk..
..kk`).dots([[30, 43], [54, 43]], 'p').dots([[30, 45], [54, 46]], 'q');
  e.dots([[11, 62], [18, 50], [8, 74], [24, 42], [62, 48], [70, 64], [66, 76], [73, 76]], 'e').dots([[14, 68], [66, 56]], `
.e.
eqe
.e.`);
  return e.finish();
} };

// ---- large scenery for the same tales ----
const STONE = 'abcde', FIRE = 'fghi', fireAt = (e, x, y, s, lean = 0) => e.poly([[-9, 0], [-11, -8], [-7, -14], [-6, -21], [-1, -16], [2, -28], [5, -17], [10, -20], [9, -11], [12, -6], [8, 0]].map(([a, b]) => [x + (a - b * lean) * s, y + b * s]), FIRE, { glow: true, round: 8 * s, dither: .3 }).poly([[-4, -1], [-5, -7], [0, -14], [4, -8], [4, -1]].map(([a, b]) => [x + (a - b * lean) * s, y + b * s]), 'hij', { glow: true, round: 5 * s, line: false });
const SCENE = pal('a:282848 b:4c4c70 c:80809c d:b8b4b8 e:ecdfc8 f:681c40 g:c83838 h:f88838 i:f8d060 j:fcf8d8 l:3c2440 m:74443c n:b07848 o:e0b878');
for (const lit of [0, 1]) {
  art['beacon' + lit] = { colors: { base: SCENE }, draw() {
    const e = new Easel(32, 44);
    e.poly([[8, 26], [24, 26], [26, 39], [6, 39]], STONE, { round: 6, tex: 'rock', size: 6 }).poly([[3, 38], [29, 38], [30, 43], [2, 43]], STONE, { round: 3 });
    for (const [x0, y0, x1, y1] of [[7, 20, 25, 14], [7, 14, 25, 20], [10, 11, 22, 21]]) e.limb([[x0, y0], [x1, y1]], 1.8, 1.6, 'lmno', { round: 2 });
    if (lit) fireAt(e, 16, 23, .8);
    e.poly([[3, 19], [6, 17], [26, 17], [29, 19], [25, 27], [7, 27]], STONE, { round: 3, lift: -.15 }); for (const x of [8, 13, 18, 23]) e.limb([[x, 18], [x + (16 - x) * .15, 26]], .8, .8, 'ab');
    return e.finish();
  } };
  art['flame' + lit] = { colors: { base: SCENE }, draw() {
    const e = new Easel(32, 44);
    e.poly([[7, 36], [25, 36], [29, 43], [3, 43]], STONE, { round: 4 }); fireAt(e, lit ? 15 : 12, 34, .92, lit ? 0 : .38);
    e.form([[5, 32], [16, 30], [27, 32], [24, 38], [8, 38]], 'lmno', { round: 3 }); e.poly([[9, 3], [16, 0], [23, 3], [27, 7], [5, 7]], 'lmno', { round: 3 }); for (const x of [6, 26]) e.limb([[x, 6], [x, 33]], .9, .9, 'lmno', { round: 1 });
    return e.finish();
  } };
}
art.sealdoor = { colors: { base: pal('a:282848 b:4c4c70 c:80809c d:b8b4b8 e:ecdfc8 f:4c2448 g:804868 i:c0808c n:e8b040 o:f8e898 p:58c8d8 q:f07848') }, draw() {
  const e = new Easel(32, 32);
  e.poly([[0, 31], [0, 8], [7, 1], [25, 1], [32, 8], [32, 31]], STONE, { round: 4, tex: 'rock', size: 7 }).poly([[4, 31], [4, 10], [9, 5], [16, 5], [16, 31]], 'fgi', { round: 5, lift: -.1 }).poly([[16, 31], [16, 5], [23, 5], [28, 10], [28, 31]], 'bcde', { round: 5 });
  for (const y of [12, 26]) e.limb([[5, y], [27, y]], 1, 1, 'gno', { line: false }); e.form([[11, 18], [16, 13], [21, 18], [16, 23]], 'gno', { round: 3 }).stamp(13, 17, `
qqpp
qoep
qqpp`);
  return e.finish();
} };

Object.assign(art, beasts, unlit, glassworks, mill, wardens, masters, harbour, strays, nobodies, combstage, wishes, bedtime);

let out = '// Creature, airship and scenery pixel art: one letter per pixel, coloured by the palettes beside it.\n// Edit pixels here by hand, or redraw a layout in tools/draw-monsters.mjs and run it (that rewrites this file).\nexport const CREATURES = {\n';
for (const [n, a] of Object.entries(art)) {
  Object.assign(a.colors, recolours(n, a.colors.base)); const g = a.draw(), used = new Set(g.join('')); used.delete('.'); const lost = [...used].filter(l => !a.colors.base[l]); if (lost.length) console.log(n, 'has no colour for', lost.join(' '));
  if (used.size > 15) console.log(n, 'uses', used.size, 'colours');
  out += `  ${/^\w+$/.test(n) ? n : `'${n}'`}: {\n    colors: ${JSON.stringify(Object.fromEntries(Object.entries(a.colors).map(([k, p]) => [k, Object.fromEntries(Object.entries(p).filter(([l]) => used.has(l)))]))).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'").replace(/,/g, ', ')},\n    grid: \`\n${g.join('\n')}\`,\n  },\n`;
}
writeFileSync(new URL('../js/art/creatures.js', import.meta.url), out + '};\n');
