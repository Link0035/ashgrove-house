// The creatures of the Unlit Shore: twelve regular enemies, 15 colours each, in the manner of the great beasts.
// Each has a second palette, "dread", for its stronger kin further in. tools/draw-monsters.mjs adds them to js/art/creatures.js.
import { Easel } from './easel.mjs';
import { pal, teeth, claw, skull, eye, drip, around } from './beasts.mjs';
const A = 'abcde', B = 'fghi', C = 'lmno', { sin, cos, PI } = Math;
const bone = (e, pts, r0, r1, ramp = B) => { e.limb(pts, r0, r1, ramp, { round: 2 }); };

export const unlit = {
  // all ribs and hunger, with a fire still going inside
  ashhound: { colors: { base: pal('a:181420 b:38303c c:605860 d:948c88 e:d8ccb8 f:301820 g:684038 h:a88868 i:e8d8b0 l:580c18 m:b82818 n:f07820 o:f8d058 q:f8f098'), dread: pal('a:10142c b:242c58 c:405088 d:7890b8 e:c8e0e8 f:281c38 g:584c70 h:9890a8 i:e0e0e8 l:082850 m:1060a0 n:38b0d8 o:a0f0f0 q:e0f8f8') }, draw() {
    const e = new Easel(92, 72);
    e.limb([[20, 32], [9, 28], [3, 18], [7, 8]], 3.2, .8, A, { tex: 'fur', size: 3 });
    for (const p of [[[28, 40], [19, 49], [24, 58], [18, 68]], [[58, 42], [64, 52], [57, 60], [60, 69]]]) { e.limb(p, 4, 1.8, 'abc', { round: 3 }); claw(e, ...p.at(-1), .1, 8, 'abc', 'hi', { n: 3, r: 1.2, spread: .9, curl: .3 }); }
    e.form([[16, 34], [24, 24], [42, 22], [58, 20], [68, 26], [66, 40], [56, 47], [44, 43], [30, 42], [20, 42]], A, { round: 10, tex: 'fur', size: 4 });
    e.form([[32, 30], [46, 27], [60, 28], [62, 39], [54, 44], [42, 41], [33, 38]], 'lmnoq', { glow: true, round: 7, line: false });
    for (let i = 0; i < 6; i++) bone(e, [[33 + i * 5.4, 25], [31 + i * 5.8, 33], [35 + i * 5.2, 43]], 1.5, 1);
    for (let i = 0; i < 9; i++) e.poly([[18 + i * 5, 26 - i * .6], [23 + i * 5, 25 - i * .6], [18 + i * 5, 17 - i * .7 - i % 2 * 3]], 'abcd', { round: 2 });
    for (const p of [[[24, 38], [15, 47], [29, 55], [26, 67]], [[62, 38], [72, 49], [64, 58], [70, 68]]]) { e.limb(p, 5.4, 2, A, { round: 4, tex: 'fur', size: 3 }); claw(e, ...p.at(-1), .1, 10, 'bcd', 'hi', { n: 4, r: 1.3, spread: 1, curl: .3 }); }
    e.limb([[62, 28], [70, 22], [74, 20]], 7, 6, A, { tex: 'fur', size: 3 });
    e.form([[70, 24], [80, 28], [89, 34], [86, 38], [76, 36], [69, 31]], 'fgh', { round: 4 }); e.form([[72, 24], [84, 26], [86, 32], [76, 31]], 'lmno', { glow: true, round: 4 });
    teeth(e, [[86, 35], [74, 32]], 1, -7, 3.2, 'hi');
    e.form([[64, 20], [66, 11], [74, 8], [82, 13], [91, 18], [90, 24], [78, 26], [68, 27]], 'fghi', { round: 7 }); teeth(e, [[72, 25], [90, 23]], 0, 7, 3.2, 'hi');
    e.poly([[66, 13], [64, 1], [72, 9]], A, { round: 3 }).poly([[71, 10], [73, 0], [77, 10]], 'bcd', { round: 3 });
    e.form([[74, 13], [80, 14], [81, 18], [75, 18]], 'kk', { flat: true }); e.stamp(76, 14, `
qoq
.q.`); e.stamp(87, 18, `
kk
k.`);
    for (const [x, y] of [[40, 10], [52, 6], [60, 12]]) e.stamp(x, y, `
.n.
noq
.n.`);
    return e.finish();
  } },
  // a grave jar that would like its ashes back
  urnmaw: { colors: { base: pal('a:201830 b:443050 c:785068 d:b88878 e:f0d8b0 f:181828 g:384050 h:687880 i:b0c0b8 l:281048 m:5c2888 n:a860c8 o:f0b8f0 q:f8f0a0'), dread: pal('a:180c18 b:481828 c:883030 d:c86840 e:f8c878 f:181420 g:3c3040 h:706068 i:c0b0a8 l:0c3028 m:187048 n:50c068 o:c8f8a0 q:f8f8d0') }, draw() {
    const e = new Easel(80, 84);
    for (const [p, r] of [[[[38, 22], [24, 14], [30, 4], [16, 2]], 6], [[[42, 22], [54, 12], [46, 4], [62, 1]], 6], [[[40, 22], [38, 10], [44, 2]], 7]]) e.limb(p, r, 1, 'lmn', { round: 5, tex: 'folds', size: 6 });
    claw(e, 17, 4, -2.8, 12, 'lmn', 'no', { n: 4, r: 1.2, curl: .3 }); claw(e, 61, 3, -.1, 13, 'lmn', 'no', { n: 4, r: 1.2, curl: .3 });
    for (const [p, a] of [[[[20, 44], [6, 48], [8, 66]], 1.7], [[[62, 42], [76, 46], [72, 60]], 1.2]]) { e.limb(p, 3.4, 2, B, { round: 3 }); claw(e, ...p.at(-1), a, 15, B, 'e', { n: 5, r: 1.4, spread: 1.6, curl: a > 1.5 ? -.4 : .5 }); }
    e.form([[24, 28], [56, 28], [66, 42], [64, 60], [52, 74], [54, 82], [26, 82], [29, 74], [16, 60], [14, 42]], A, { round: 18 });
    for (const y of [34, 70]) e.limb([[y < 50 ? 19 : 27, y], [40, y + 2], [y < 50 ? 61 : 54, y]], 1.3, 1.3, B, { round: 2 });
    for (let i = 0; i < 7; i++) e.limb([[21 + i * 6.4, 29.5], [24 + i * 6.4, 31.5]], .8, .8, i % 2 ? 'b' : 'e', { line: false });
    e.form([[24, 28], [26, 20], [40, 17], [55, 20], [57, 28], [40, 31]], 'bcde', { round: 4 }); e.form([[28, 24], [40, 21], [52, 24], [40, 27]], 'kkl', { flat: true });
    e.form([[20, 54], [30, 48], [40, 51], [52, 47], [61, 53], [56, 65], [40, 70], [26, 66]], 'kkl', { flat: true }); e.form([[30, 63], [40, 58], [51, 62], [41, 68]], 'lmno', { round: 4, line: false });
    teeth(e, [[21, 53], [30, 48], [40, 51], [52, 47], [61, 52]], 0, 9, 5, 'cde'); teeth(e, [[57, 64], [40, 70], [25, 65]], 0, -8, 5, 'cde');
    for (const [x, y, r] of [[31, 41, 4.4], [49, 40, 5]]) { e.form([[x - r * 1.6, y + 1], [x, y - r], [x + r * 1.5, y - 1], [x, y + r]], 'kkl', { flat: true }); e.stamp(x - 1, y - 1, `
.qq
qoq
qq.`); }
    for (const p of [[[56, 29], [52, 35], [57, 39], [55, 45]], [[18, 44], [23, 47], [21, 52]], [[46, 70], [43, 76], [47, 81]]]) e.limb(p, .8, .7, 'k', { line: false });
    skull(e, 40, 24, 5, 'cde', { jaw: .1, glow: 'q', crack: false, tooth: 'e' });
    drip(e, [[30, 66, 9], [51, 64, 12]], 'mn', 1.1);
    return e.finish();
  } },
  // the cap lifts off, and that is not a stalk
  palecap: { colors: { base: pal('a:182038 b:305068 c:58909c d:98d0c0 e:e8f8d8 f:281838 g:5c3868 h:a87898 i:e8c8c8 l:380c30 m:882058 n:d85078 o:f8a8a0 q:a0f8d0'), dread: pal('a:281028 b:682048 c:b83c50 d:f08060 e:f8d8a0 f:181830 g:383c60 h:7078a0 i:c8c8e0 l:101840 m:283890 n:5880d8 o:b0d0f8 q:f8f080') }, draw() {
    const e = new Easel(84, 88);
    for (const p of [[[36, 70], [24, 78], [10, 84]], [[42, 72], [40, 82], [34, 87]], [[48, 72], [58, 80], [74, 85]], [[46, 70], [64, 74], [78, 78]]]) e.limb(p, 4, 1.2, B, { round: 3, tex: 'bark', size: 3 });
    for (const [p, a] of [[[[32, 52], [16, 50], [12, 64]], 1.8], [[[54, 50], [68, 54], [76, 46]], -.7]]) { e.limb(p, 3, 1.6, B, { round: 3 }); claw(e, ...p.at(-1), a, 13, B, 'no', { n: 4, r: 1.2, spread: 1.6, curl: a > 0 ? -.3 : .5 }); }
    e.form([[32, 38], [54, 38], [56, 54], [52, 70], [44, 76], [34, 70], [29, 54]], B, { round: 11, tex: 'folds', size: 5 });
    e.form([[6, 40], [16, 31], [42, 28], [68, 30], [80, 38], [64, 46], [42, 49], [20, 47]], 'lmn', { round: 5 }); for (let i = 0; i < 14; i++) e.limb([[12 + i * 4.6, 41 - sin(i / 13 * PI) * 3], [26 + i * 2.5, 45]], .7, .5, i % 2 ? 'l' : 'o', { line: false });
    e.form([[4, 40], [8, 22], [22, 8], [42, 3], [62, 7], [76, 20], [82, 38], [66, 33], [42, 31], [20, 34]], A, { round: 17 });
    for (const [x, y, r] of [[24, 18, 5], [44, 11, 6], [64, 19, 5], [14, 30, 3], [36, 24, 3], [56, 26, 3.4], [73, 30, 2.6]]) { e.form([[x - r * 1.2, y], [x, y - r], [x + r * 1.2, y], [x, y + r * .9]], 'cde', { round: 3 }); if (r > 4) eye(e, x, y, r * .55, 'n', 'e'); }
    // the face under the cap is all mouth
    e.form([[33, 50], [43, 46], [54, 50], [52, 64], [43, 70], [35, 64]], 'kkl', { flat: true }); teeth(e, [[33, 51], [43, 47], [54, 51]], 0, 8, 3.2, 'hi'); teeth(e, [[52, 63], [43, 69], [35, 63]], 0, -7, 3.2, 'hi'); e.limb([[43, 64], [47, 70], [45, 79]], 2.4, 1, 'mno', { round: 2 });
    for (const [x, y] of [[4, 54], [22, 62], [66, 62], [80, 58], [12, 72], [70, 70]]) e.stamp(x, y, `
.q.
qeq
.q.`);
    drip(e, [[12, 40, 9], [26, 45, 12], [62, 44, 10], [74, 39, 8]], 'mn', 1);
    return e.finish();
  } },
  // it spins with what it finds, and it found a graveyard
  weaver: { colors: { base: pal('a:181028 b:382848 c:645070 d:a08ca0 e:e8dcd8 f:301828 g:704848 h:b09080 i:f0e0c0 l:400c20 m:901830 n:e04030 o:f8a860 q:f8f078'), dread: pal('a:0c2020 b:184840 c:30886c d:80c890 e:e0f8c0 f:202038 g:505070 h:9898b0 i:e8e8f0 l:281050 m:5828a0 n:9858e0 o:d8b0f8 q:f8a0d0') }, draw() {
    const e = new Easel(96, 76);
    const leg = (x, y, a, b, c, d, far) => { e.limb([[x, y], [a, b], [c, d]], 2.6, 1, far ? 'abc' : A, { round: 2, tex: 'rings', size: 5 }); e.stamp(Math.round(a) - 1, Math.round(b) - 2, far ? 'c' : 'e'); };
    for (const s of [[40, 42, 18, 14, 4, 62], [46, 40, 34, 8, 22, 70], [60, 40, 72, 8, 78, 68], [64, 42, 86, 16, 93, 60]]) leg(...s, true);
    e.form([[8, 36], [14, 20], [30, 12], [46, 18], [52, 34], [44, 50], [26, 54], [12, 48]], A, { round: 16, tex: 'fur', size: 4 });
    skull(e, 29, 30, 12.5, B, { jaw: .35, glow: 'q' });                                   // the mark on its back is not a mark
    for (const s of [[44, 46, 24, 30, 10, 72], [50, 46, 42, 26, 34, 74], [60, 46, 74, 28, 70, 74], [66, 44, 84, 30, 88, 73]]) leg(...s, false);
    e.form([[46, 40], [56, 30], [70, 30], [78, 40], [74, 52], [60, 56], [48, 50]], A, { round: 10, tex: 'fur', size: 3 });
    for (const [x, y, r] of [[60, 39, 3.4], [70, 38, 4], [64, 34, 2], [74, 44, 1.8], [56, 44, 1.8], [71, 33, 1.6]]) { e.limb([[x, y], [x + .1, y]], r + 1, r + 1, 'k', { flat: true, line: false }); e.limb([[x, y], [x + .1, y]], r, r, 'mn', { round: 2, line: false }); e.stamp(Math.round(x) - 1, Math.round(y) - 1, 'q'); }
    e.form([[58, 49], [68, 47], [77, 50], [74, 58], [66, 60], [60, 57]], 'kkl', { flat: true });
    for (const p of [[[60, 50], [57, 60], [64, 66]], [[75, 50], [81, 59], [74, 66]]]) e.limb(p, 3, .8, 'mno', { round: 2 }); teeth(e, [[61, 50], [74, 50]], 0, 6, 3, 'hi');
    drip(e, [[64, 65, 6], [74, 65, 8]], 'no', .8);
    // a bundle, still moving
    e.limb([[20, 52], [18, 60]], .6, .6, 'e', { line: false }); e.form([[13, 60], [19, 57], [25, 61], [24, 72], [18, 75], [13, 71]], 'hi', { round: 5, tex: 'rings', size: 3 }); e.stamp(17, 63, `
k.k
...
.k.`);
    return e.finish();
  } },
  // a backbone with somewhere to be
  ribcrawler: { colors: { base: pal('a:302030 b:685050 c:a89078 d:dcc8a0 e:f8f0d8 f:281020 g:602030 h:a84840 i:e89878 l:182030 m:384860 n:7090a0 o:b8d8d0 q:80f8f0'), dread: pal('a:201028 b:503058 c:886090 d:c8a0c0 e:f8e8f0 f:102018 g:285030 h:589048 i:b0d870 l:301008 m:803010 n:d87020 o:f8c860 q:f8f888') }, draw() {
    const e = new Easel(96, 80), spine = [[6, 66], [18, 74], [32, 70], [38, 56], [34, 40], [42, 26], [56, 20], [68, 24]];
    e.limb(spine, 3, 6, 'fgh', { round: 4 });
    for (let i = 0; i < 15; i++) { const t = i / 14 * (spine.length - 1), j = Math.min(spine.length - 2, t | 0), u = t - j, [x0, y0] = spine[j], [x1, y1] = spine[j + 1], x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, a = Math.atan2(y1 - y0, x1 - x0), r = 8 + i * .75;
      for (const s of [1, -1]) { const b = a + s * 1.5; e.limb([[x, y], [x + cos(b) * r * .8 + cos(a) * 2, y + sin(b) * r * .8], [x + cos(b + s * .5) * r * 1.25, y + sin(b + s * .5) * r * 1.25 + 2]], 1.8, .7, s > 0 ? 'bcd' : 'cde', { round: 2 }); }
      e.form([[x - 4, y], [x, y - 4.5], [x + 4, y], [x, y + 4.5]], A, { round: 3 }); e.poly([[x - 1.5, y - 3], [x + 2, y - 3], [x + sin(a) * 9, y - cos(a) * 9]], 'cde', { round: 2 }); }
    for (const [p, a] of [[[[56, 26], [60, 42], [52, 54]], 1.9], [[[62, 26], [78, 42], [80, 56]], 1.3]]) { e.limb(p, 2.6, 1.6, 'bcde', { round: 2 }); claw(e, ...p.at(-1), a, 18, 'bcde', 'e', { n: 5, r: 1.5, spread: 1.5, curl: a > 1.5 ? -.3 : .3 }); }
    skull(e, 72, 24, 14, A, { jaw: .7, glow: 'q' });
    e.poly([[60, 14], [48, 4], [64, 9]], 'bcd', { round: 3 }).poly([[80, 11], [92, 1], [85, 16]], 'bcd', { round: 3 });
    for (const [x, y] of [[20, 56], [86, 66], [10, 50]]) e.stamp(x, y, `
.q
qo`);
    drip(e, [[66, 46, 7], [77, 47, 10]], 'gh', 1);
    return e.finish();
  } },
  // it circles until you are quiet
  gravekite: { colors: { base: pal('a:101828 b:283848 c:506470 d:8ca098 e:d8dcc0 f:300c20 g:781c30 h:c84840 i:f0a080 l:302428 m:706050 n:b8a078 o:f0e0b0 q:f8e860'), dread: pal('a:200c1c b:501830 c:903040 d:d06848 e:f8c088 f:101838 g:204080 h:4888c8 i:a8d8f0 l:202030 m:505068 n:9898a8 o:e8e8e8 q:a0f8f8') }, draw() {
    const e = new Easel(96, 80);
    const wing = (p, far) => { e.limb(p, 3, 1.4, C, { round: 2 }); for (let i = 0; i < 9; i++) { const t = i / 8 * (p.length - 1), j = Math.min(p.length - 2, t | 0), u = t - j, x = p[j][0] + (p[j + 1][0] - p[j][0]) * u, y = p[j][1] + (p[j + 1][1] - p[j][1]) * u, l = 15 + i * 2.2 + i % 2 * 4, d = far ? .9 - i * .09 : 2.3 + i * .08; e.poly([[x - 3, y], [x + 3, y + 1], [x + cos(d) * l + 1.5, y + sin(d) * l], [x + cos(d) * l - 1, y + sin(d) * l - 2]], far ? 'abc' : 'abcde', { round: 3 }); } e.limb(p, 1.6, 1, C, { round: 2 }); };
    wing([[54, 34], [66, 16], [80, 8], [93, 10]], true);
    for (const a of [2.5, 2.8, 3.1]) e.poly([[34, 46], [38, 52], [36 + cos(a) * 32, 50 + sin(a) * 20], [34 + cos(a) * 30, 47 + sin(a) * 18]], 'abcd', { round: 3 });
    e.form([[32, 46], [42, 34], [56, 30], [66, 38], [62, 52], [48, 60], [36, 56]], A, { round: 10, tex: 'fur', size: 4 });
    e.form([[44, 44], [56, 40], [62, 46], [54, 54], [46, 53]], 'kkf', { flat: true }); for (let i = 0; i < 4; i++) e.limb([[46 + i * 4.5, 41], [47 + i * 4.3, 47], [46 + i * 4, 54]], 1.1, .8, C, { round: 2 });
    wing([[44, 38], [34, 18], [18, 8], [3, 12]], false);
    for (const x of [44, 54]) { e.limb([[x, 56], [x - 2, 64], [x + 3, 68]], 2, 1.3, 'hi', { round: 2 }); claw(e, x + 3, 68, 1, 12, 'ghi', 'mno', { n: 4, r: 1.2, spread: 1.7, curl: .5 }); }
    e.limb([[60, 38], [72, 42], [76, 32], [74, 24]], 4, 3, 'fghi', { round: 3, tex: 'rings', size: 3 });
    around(9, a => a > 2 && a < 6 || e.poly([[62 + cos(a) * 4, 40 + sin(a) * 4], [64 + cos(a + .4) * 4, 40 + sin(a + .4) * 4], [63 + cos(a) * 10, 40 + sin(a) * 9]], 'cde', { round: 2 }));
    e.form([[66, 20], [70, 12], [79, 12], [84, 18], [80, 26], [70, 28]], C, { round: 6 }); e.poly([[80, 15], [94, 22], [92, 34], [87, 27], [79, 26]], 'lmn', { round: 4 }); e.poly([[78, 26], [87, 31], [80, 31]], 'lmn', { round: 2 });
    e.form([[72, 16], [78, 15], [80, 20], [74, 22]], 'kk', { flat: true }); e.stamp(75, 17, `
qq.
qoq`);
    drip(e, [[88, 32, 8], [56, 54, 9]], 'gh', 1);
    return e.finish();
  } },
  // it eats stone and it is still hungry
  slagmaw: { colors: { base: pal('a:180c18 b:3c2030 c:684048 d:a07870 e:d8b8a0 f:580c18 g:b02810 h:f07818 i:f8d048 l:301028 m:682838 n:a85850 o:e8a888 q:f8f8b8'), dread: pal('a:0c1028 b:202850 c:405080 d:7890b0 e:c0d8e0 f:280848 g:701898 h:c848d8 i:f8b0e8 l:181838 m:383868 n:6870a0 o:b0b8d8 q:f8f0f8') }, draw() {
    const e = new Easel(92, 78);
    e.form([[4, 60], [6, 40], [16, 24], [34, 12], [54, 9], [72, 16], [84, 32], [89, 52], [86, 70], [66, 76], [30, 77], [10, 74]], A, { round: 20, tex: 'rock', size: 8 });
    for (const [x, y, s] of [[22, 20, 9], [36, 11, 13], [50, 8, 11], [12, 32, 8]]) e.poly([[x - 5, y + 4], [x + 5, y + 2], [x - 2, y - s]], 'bcde', { round: 3 });
    for (const p of [[[28, 18], [32, 26], [26, 32], [30, 38]], [[14, 42], [20, 48], [14, 56]], [[46, 12], [44, 20], [50, 24]], [[10, 62], [18, 66], [16, 72]]]) e.limb(p, 1.5, 1, 'ghi', { line: false, round: 2 });
    e.form([[26, 48], [40, 38], [62, 35], [84, 38], [90, 50], [86, 66], [66, 72], [40, 70]], 'lmn', { round: 3 }); e.form([[30, 50], [42, 42], [62, 39], [82, 42], [87, 51], [82, 63], [64, 68], [42, 66]], 'fghiq', { glow: true, round: 12, dither: .3 });
    e.form([[52, 62], [62, 54], [76, 56], [80, 64], [66, 70]], 'lmn', { round: 5 }).limb([[72, 60], [84, 66], [88, 74]], 4, 2, 'mno', { round: 3 });
    teeth(e, [[28, 49], [41, 40], [62, 37], [83, 40], [89, 50]], 0, 13, 7, 'bcde'); teeth(e, [[85, 64], [65, 70], [40, 68], [29, 55]], 0, -10, 7, 'bcde');
    for (const [x, y, r] of [[56, 24, 6], [72, 27, 5]]) { e.form([[x - r * 1.7, y + 2], [x - r, y - r * 1.2], [x + r, y - r * 1.2], [x + r * 1.6, y + 2], [x, y + r]], 'abcd', { round: 4 }); eye(e, x + 1, y, r * .75, 'g', 'iq'); } e.limb([[46, 18], [56, 19], [64, 24]], 2, 1.6, 'bcde', { round: 2 }).limb([[80, 21], [72, 22], [66, 26]], 2, 1.6, 'bcde', { round: 2 });
    for (const [x, a] of [[16, 2.2], [70, .7]]) { e.form([[x - 12, 76], [x - 9, 64], [x + 4, 62], [x + 12, 70], [x + 12, 77]], A, { round: 6, tex: 'rock', size: 6 }); claw(e, x, 71, a, 9, 'bcd', 'e', { n: 3, r: 2, spread: 1.4, curl: 0 }); }
    drip(e, [[46, 68, 7], [74, 66, 8]], 'hi', 1.2);
    return e.finish();
  } },
  // the sting is a lit coal, and it never misses the same spot twice
  scorchtail: { colors: { base: pal('a:200c20 b:501828 c:983028 d:e07030 e:f8c868 f:181828 g:383850 h:707090 i:b8b8c8 l:601008 m:c83008 n:f88018 o:f8d860 q:f8f8c0'), dread: pal('a:101420 b:203848 c:386c70 d:70b898 e:d0f0b8 f:201028 g:482858 h:886098 i:d0b0d8 l:083848 m:0878a0 n:30c8e0 o:b0f8f0 q:f0f8f8') }, draw() {
    const e = new Easel(96, 82), tail = [[26, 54], [10, 48], [5, 30], [14, 14], [32, 8], [46, 14]];
    for (let i = 0; i < 4; i++) e.limb([[32 + i * 9, 56], [26 + i * 10, 44], [20 + i * 12, 70]], 2.2, 1, 'abc', { round: 2 });
    tail.forEach(([x, y], i) => { const r = 9 - i * .9; e.form([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], A, { round: 6 }); if (i < 5) { const [a, b] = tail[i + 1], mx = (x + a) / 2, my = (y + b) / 2, q = r - .8; e.form([[mx - q, my], [mx, my - q], [mx + q, my], [mx, my + q]], A, { round: 6 }); e.limb([[mx - 3, my], [mx + 3, my]], .9, .9, 'no', { line: false }); } });
    e.form([[44, 8], [54, 8], [60, 15], [57, 24], [48, 24], [43, 16]], 'lmnoq', { glow: true, round: 7 }); e.poly([[54, 18], [60, 16], [66, 34], [56, 25]], B, { round: 3 }); e.stamp(65, 36, `
.q.
qoq
.n.`);
    e.form([[20, 58], [30, 46], [48, 42], [64, 44], [74, 54], [68, 66], [48, 70], [28, 68]], A, { round: 11 }); for (let i = 0; i < 5; i++) e.limb([[31 + i * 8, 45 + Math.abs(i - 2)], [29 + i * 8, 56], [32 + i * 8, 67]], 1, 1, i % 2 ? 'no' : 'b', { line: false });
    for (let i = 0; i < 4; i++) { const x = 30 + i * 10; e.limb([[x, 62], [x - 7 + i * 2, 52], [x - 12 + i * 5, 79]], 2.6, 1, 'bcd', { round: 2 }); }
    for (const [x, y, k] of [[78, 30, 1], [84, 60, 1.1]]) { e.limb([[66, 52], [74, y < 40 ? 50 : 66], [x - 2, y + 8 * (y < 40 ? 1 : .6)]], 3.4, 3.6, A, { round: 3 }); const P = l => l.map(([a, b]) => [x + a * k, y + b * k]); e.form(P([[-8, 6], [-7, -4], [0, -12], [9, -16], [5, -6], [3, 2], [0, 9]]), A, { round: 6 }); e.form(P([[-2, 8], [5, 2], [14, -6], [13, 3], [7, 10]]), 'bcde', { round: 4 }); teeth(e, P([[4, -7], [3, 2]]), 5, 0, 3, 'hi'); }
    e.form([[60, 48], [72, 46], [78, 54], [74, 63], [62, 63]], 'bcde', { round: 6 }); e.form([[66, 56], [76, 55], [74, 64], [66, 64]], 'kkl', { flat: true }); teeth(e, [[66, 56], [77, 55]], 0, 6, 2.8, 'hi'); for (const [x, y] of [[66, 50], [71, 49], [75, 52], [62, 53]]) e.stamp(x, y, `
qq
qn`);
    return e.finish();
  } },
  // it has no face. It is a throat that learned to stand
  merelamprey: { colors: { base: pal('a:0c1c28 b:1c4048 c:387068 d:78a880 e:d0d8a0 f:300820 g:701838 h:c04858 i:f0a8a0 l:282030 m:605060 n:a89890 o:f0e8d0 q:f8d850'), dread: pal('a:180c30 b:3c2068 c:7048a0 d:b088c8 e:f0d8e8 f:082018 g:185838 h:48a050 i:b0e080 l:202838 m:506078 n:98a8b0 o:f0f8f0 q:f86060') }, draw() {
    const e = new Easel(84, 90);
    e.form([[4, 84], [18, 77], [44, 75], [68, 77], [82, 84], [64, 89], [20, 89]], 'abc', { round: 5 }); e.form([[16, 83], [42, 79], [68, 83], [42, 87]], 'kka', { flat: true, line: false });
    for (const p of [[[20, 84], [12, 70], [18, 58], [10, 48]], [[64, 84], [74, 72], [68, 60], [78, 50]]]) { e.limb(p, 4.4, 1, 'abcd', { round: 3, tex: 'rings', size: 4 }); const [x, y] = p.at(-1); for (const a of [-2.2, -1.5, -.8]) e.limb([[x, y + 2], [x + cos(a) * 5, y + sin(a) * 6]], .9, .6, 'hi', { round: 2 }); }
    e.limb([[38, 84], [26, 66], [34, 48], [50, 38], [52, 30]], 14, 16, A, { round: 13, tex: 'rings', size: 7 });
    e.limb([[44, 82], [34, 66], [42, 50], [54, 42]], 5, 5, 'mno', { round: 4, tex: 'rings', size: 4, line: false });
    for (let i = 0; i < 6; i++) { const x = [25, 20, 20, 24, 30, 35][i], y = [76, 68, 59, 50, 43, 36][i]; e.limb([[x, y], [x + 3, y + 1]], 1.9, 1.5, 'kf', { flat: true }); e.stamp(x + 1, y - 1, 'h'); }
    for (const [x, y] of [[32, 20], [28, 30]]) eye(e, x, y, 3.4, 'q', 'no');
    e.form([[36, 24], [42, 9], [56, 4], [70, 9], [78, 24], [74, 41], [60, 50], [45, 45], [37, 36]], 'ghi', { round: 5 }); e.form([[41, 25], [46, 13], [57, 9], [68, 13], [73, 25], [69, 38], [59, 45], [47, 40]], 'fgh', { round: 12, lift: -.1 }); e.form([[49, 27], [53, 20], [60, 19], [66, 24], [64, 33], [57, 36], [51, 33]], 'kkf', { flat: true });
    for (const [n, r, l, w] of [[18, 17.5, 8, 2.4], [13, 12, 6, 2], [8, 7.5, 4, 1.5]]) around(n, a => { const x = 57.5, y = 27, k = 1.1; e.poly([[x + cos(a - .13 * 18 / n * .8) * r, y + sin(a - .13 * 18 / n * .8) * r * k], [x + cos(a + .13 * 18 / n * .8) * r, y + sin(a + .13 * 18 / n * .8) * r * k], [x + cos(a + .1) * (r - l), y + sin(a + .1) * (r - l) * k]], r > 15 ? 'no' : 'mno', { round: w }); });
    e.limb([[57, 30], [64, 40], [76, 42], [82, 36]], 2.6, .9, 'ghi', { round: 2 }); drip(e, [[46, 42, 12], [62, 48, 9], [70, 42, 12]], 'bcd', 1.1);
    return e.finish();
  } },
  // everybody the water kept
  graspling: { colors: { base: pal('a:182838 b:385468 c:688c90 d:a8c0a8 e:f0f0d0 f:101020 g:282848 h:505080 i:9090b8 l:480c18 m:a02028 n:e86048 o:f8c8a0 q:f8f080'), dread: pal('a:281420 b:684048 c:a87068 d:e0a888 e:f8e8c8 f:180c20 g:481848 h:882c70 i:d078a0 l:0c2848 m:1868a0 n:50b8d8 o:c8f0f0 q:b8f8a0') }, draw() {
    const e = new Easel(88, 88), arm = (p, a, l, ramp = A) => { e.limb(p, 4, 2.2, ramp, { round: 3 }); claw(e, ...p.at(-1), a, l, ramp, 'eo', { n: 5, r: 1.5, spread: 1.7, curl: a > -1.57 ? .3 : -.3 }); };
    for (const [p, a] of [[[[30, 56], [12, 46], [10, 28]], -1.8], [[[58, 56], [76, 44], [78, 26]], -1.3], [[[40, 50], [30, 30], [32, 16]], -1.7], [[[50, 50], [60, 28], [56, 14]], -1.4]]) arm(p, a, 14, 'abcd');
    e.form([[14, 64], [22, 48], [42, 40], [64, 46], [76, 62], [84, 84], [66, 80], [56, 87], [42, 81], [28, 87], [4, 85]], B, { round: 16, tex: 'folds', size: 8, lift: -.06 });
    // faces pressed up against the inside
    for (const [x, y, s] of [[28, 68, 6.5], [62, 70, 7], [44, 76, 5.5]]) { e.form([[x - s, y - 2], [x, y - s * 1.2], [x + s, y - 2], [x + s * .6, y + s], [x - s * .6, y + s]], 'ghi', { round: 4, line: false }); e.limb([[x - s * .4, y - s * .2], [x - s * .35, y]], 1.2, 1.2, 'f', { line: false }).limb([[x + s * .4, y - s * .2], [x + s * .35, y]], 1.2, 1.2, 'f', { line: false }).limb([[x, y + s * .45], [x, y + s * .7]], 1.6, 1.2, 'k', { line: false }); }
    e.form([[24, 52], [34, 42], [48, 39], [62, 44], [68, 54], [58, 62], [44, 64], [30, 60]], 'lmn', { round: 4 }); eye(e, 46, 52, 11, 'mn', 'deo', false); e.limb([[47, 46], [47, 58]], 1.8, 1.8, 'k', { line: false }); e.stamp(43, 46, `
ee
e.`); for (const p of [[[34, 52], [39, 50]], [[58, 52], [54, 55]], [[38, 57], [42, 55]]]) e.limb(p, .6, .5, 'n', { line: false });
    arm([[24, 62], [8, 64], [6, 74]], 1.8, 13); arm([[66, 60], [80, 62], [80, 74]], 1.3, 13);
    arm([[36, 44], [22, 34], [20, 48]], 1.4, 12); arm([[58, 46], [70, 36], [70, 50]], 1.7, 12);
    drip(e, [[46, 62, 9], [36, 60, 6], [56, 61, 7]], 'mn', 1);
    return e.finish();
  } },
  // you have dreamed this one
  nightmare: { colors: { base: pal('a:100818 b:281838 c:48305c d:785890 e:b8a0c8 f:302838 g:706870 h:b8a8a0 i:f0e8d0 l:200850 m:5018a8 n:9850f0 o:d8b8f8 q:f85858'), dread: pal('a:180808 b:401018 c:702028 d:b04840 e:e8a080 f:282838 g:606078 h:a8a8b8 i:f0f0f0 l:083020 m:107848 n:40d070 o:c0f8a8 q:f8f060') }, draw() {
    const e = new Easel(96, 92);
    for (const [x, y, a, b, l] of [[18, 40, -14, -10, 1], [20, 42, -16, 2, 1], [20, 46, -12, 16, 1]]) e.limb([[x, y], [x + a * .6, y + b * .3], [x + a, y + b], [x + a * 1.1, y + b + 12]], 4.4, .7, 'lmno', { glow: true, round: 4 });
    const leg = (p, far) => { e.limb(p, 5, 1.8, far ? 'abc' : A, { round: 4 }); const [x, y] = p.at(-1); e.poly([[x - 3, y - 2], [x + 3, y - 2], [x + 6, y + 4], [x - 4, y + 4]], far ? 'fg' : B, { round: 2 }); e.poly([[x - 5, y + 2], [x - 3, y - 6], [x - 1, y - 1], [x + 1, y - 8], [x + 3, y - 1]], 'mno', { glow: true, round: 3, line: false }); };
    leg([[28, 52], [22, 64], [32, 74], [28, 86]], true); leg([[56, 52], [68, 60], [72, 70], [84, 72]], true);
    e.form([[16, 46], [22, 36], [38, 34], [54, 32], [66, 36], [66, 50], [56, 58], [40, 54], [24, 57]], A, { round: 11 }); e.form([[36, 42], [50, 38], [60, 42], [58, 51], [46, 52], [37, 49]], 'kkl', { flat: true }); for (let i = 0; i < 5; i++) e.limb([[37 + i * 5, 37], [36 + i * 5.2, 45], [39 + i * 4.8, 53]], 1.3, .9, B, { round: 2 });
    e.stamp(45, 44, `
.no.
noon
.nn.`);
    leg([[24, 50], [14, 62], [24, 74], [16, 86]]); leg([[60, 50], [60, 66], [68, 76], [62, 86]]);
    e.limb([[60, 42], [68, 28], [72, 18]], 9, 6, A, { round: 7 });
    for (let i = 0; i < 9; i++) { const t = i / 8, x = 50 + t * 20, y = 34 - t * 27; e.limb([[x + 4, y + 3], [x - 7, y - 3], [x - 15 - i % 3 * 3, y - 1 - i % 2 * 5]], 3.4, .7, 'lmno', { glow: true, round: 3 }); }
    e.form([[66, 22], [66, 10], [74, 5], [82, 11], [92, 24], [95, 33], [89, 38], [80, 32], [74, 29]], B, { round: 7 }); e.form([[78, 32], [88, 37], [91, 43], [84, 44], [74, 35]], 'fgh', { round: 3 }); teeth(e, [[79, 31], [92, 36]], 0, 6, 2.8, 'hi'); teeth(e, [[90, 42], [79, 36]], 1, -5, 2.8, 'hi');
    e.poly([[68, 9], [66, -2], [73, 6]], 'bcd', { round: 2 }).poly([[74, 7], [84, -4], [79, 10]], 'hi', { round: 2 });
    e.form([[72, 13], [79, 13], [81, 19], [74, 19]], 'kk', { flat: true }); e.stamp(75, 14, `
qq..
qiqq
.qq.`); e.limb([[90, 28], [91, 30]], 1.2, 1, 'k', { line: false }); drip(e, [[86, 41, 9]], 'mn', 1);
    return e.finish();
  } },
  // it rings once for each of you
  knell: { colors: { base: pal('a:101020 b:282840 c:48486c d:7878a0 e:b8b8d0 f:281818 g:684020 h:b88030 i:f8d878 l:280c20 m:681830 n:b84040 o:f0a080 q:a0f8f8'), dread: pal('a:1c0818 b:481030 c:802048 d:c05870 e:f0b0b0 f:101820 g:284850 h:589090 i:c0e8d0 l:181028 m:483068 n:8868a8 o:d8c0e8 q:f8f070') }, draw() {
    const e = new Easel(88, 96);
    e.form([[30, 36], [54, 34], [64, 50], [68, 70], [80, 90], [66, 86], [58, 94], [46, 87], [34, 95], [24, 87], [8, 92], [18, 70], [22, 50]], A, { round: 16, tex: 'folds', size: 8, lift: -.05 });
    e.poly([[40, 42], [48, 42], [54, 60], [50, 84], [42, 84], [36, 62]], 'kka', { flat: true }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) e.limb([[44.5, 48 + i * 6], [44.5 + s * 5, 46 + i * 6], [44.5 + s * 7, 50 + i * 6]], 1.2, .8, 'de', { round: 2 });
    for (const [x, y] of [[22, 66], [66, 68], [30, 80], [60, 82]]) { e.limb([[x, y - 8], [x, y]], .6, .6, 'g', { line: false }); e.poly([[x - 3, y + 5], [x - 2, y], [x + 2, y], [x + 3, y + 5]], B, { round: 2 }); e.stamp(x, y + 6, 'i'); }
    // the scythe is a clock hand
    e.limb([[74, 94], [70, 56], [62, 8]], 1.8, 1.5, 'fgh', { round: 2, tex: 'bark', size: 3 }); e.form([[58, 10], [66, 2], [80, 6], [87, 20], [86, 34], [80, 20], [70, 13], [61, 16]], 'cdeq', { round: 4 });
    e.limb([[54, 40], [68, 46], [70, 56]], 6, 4.4, A, { round: 5, tex: 'folds', size: 5 }); claw(e, 70, 57, .4, 9, 'cde', 'e', { n: 4, r: 1.3, spread: 1.4, curl: .9 });
    e.limb([[30, 40], [14, 46], [10, 36]], 6, 4, A, { round: 5, tex: 'folds', size: 5 }); claw(e, 10, 35, -1.7, 17, 'cde', 'e', { n: 5, r: 1.4, spread: 1.7, curl: .25 });
    // the bell is its head, and somebody is the clapper
    e.form([[22, 34], [27, 26], [29, 12], [38, 5], [48, 5], [56, 12], [58, 25], [64, 33], [43, 38]], B, { round: 10 }); for (const y of [13, 27]) e.limb([[y < 20 ? 29 : 26, y], [43, y + 2], [y < 20 ? 56 : 60, y]], 1.1, 1.1, 'fg', { line: false }); e.limb([[40, 4], [43, 0], [47, 4]], 1.6, 1.6, 'gh', { round: 2 });
    e.form([[25, 34], [43, 30], [61, 33], [43, 38]], 'kkl', { flat: true }); skull(e, 44, 37, 7, 'bcde', { jaw: .6, glow: 'q', crack: false, tooth: 'e' });
    for (const [x, y] of [[36, 19], [50, 18]]) { e.form([[x - 5, y - 2], [x + 4, y], [x + 3, y + 5], [x - 3, y + 4]], 'kk', { flat: true }); e.stamp(x - 1, y + 1, `
qq
.q`); }
    e.limb([[52, 7], [49, 12], [53, 15], [50, 19]], .8, .7, 'k', { line: false });
    return e.finish();
  } },
};
