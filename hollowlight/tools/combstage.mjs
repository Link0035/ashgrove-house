// The Great Hive, where it has been winter for years, and the Playhouse, where it has been the third act for years.
import { Easel } from './easel.mjs';
import { pal, teeth, claw, drip, both, eye } from './beasts.mjs';
const { sin, cos, PI, round } = Math, A = 'abcde', B = 'fghi', C = 'lmno';
const hole = (e, x, y, rx, ry, l = 'kk') => e.form([[x - rx, y], [x, y - ry], [x + rx, y], [x, y + ry]], l, { flat: true, line: false });
const lamp = (e, x, y, r, l = 'noq') => e.form([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], l, { glow: true, round: r, line: false });
/** A wing of glass: a leaf shape with ribs in it. */
const wing = (e, x, y, a, l, w, ramp = 'hi') => { const P = (t, s) => [x + cos(a) * l * t - sin(a) * w * s, y + sin(a) * l * t + cos(a) * w * s]; e.form([P(0, 0), P(.35, -.8), P(.75, -1), P(1, -.3), P(.9, .5), P(.5, .6)], ramp, { round: 3 }); for (const s of [-.6, -.1, .35]) e.limb([P(.06, 0), P(.5, s * .9), P(.92, s)], .5, .5, 'g', { line: false }); };
const mask = (e, x, y, s, { ramp = 'cde', sad = false, tilt = 0, eyes = true } = {}) => { const P = l => l.map(([a, b]) => [x + (a - b * tilt) * s, y + (b + a * tilt) * s]);
  e.form(P([[-.9, -.9], [0, -1.05], [.9, -.9], [.95, .1], [.55, .85], [0, 1.15], [-.55, .85], [-.95, .1]]), ramp, { round: s * .8 });
  for (const u of [-1, 1]) { e.form(P([[u * .68, sad ? -.1 : -.3], [u * .4, sad ? -.5 : -.55], [u * .12, -.2], [u * .4, -.02]]), 'kk', { flat: true, line: false }); if (eyes) lamp(e, ...P([[u * .4, -.25]])[0], Math.max(.9, s * .14)); }
  e.form(P(sad ? [[-.6, .8], [-.35, .42], [0, .32], [.35, .42], [.6, .8], [0, .56]] : [[-.68, .2], [-.3, .42], [0, .46], [.3, .42], [.68, .2], [.3, .8], [0, .9], [-.3, .8]]), 'kk', { flat: true, line: false }); };

export const combstage = {
  // ---- a wasp that took its face off somebody
  hivedrone: { colors: { base: pal('a:301028 b:783018 c:c87818 d:f0b838 e:f8f0a8 f:182040 g:406080 h:88b8c8 i:e0f0e8 l:201028 m:482840 n:b04838 o:f8a050 q:f8f8d0') }, draw() {
    const e = new Easel(96, 88);
    wing(e, 52, 32, -2.5, 46, 12); wing(e, 54, 32, -.75, 42, 12); wing(e, 50, 36, -2.9, 36, 9); wing(e, 56, 36, -.35, 34, 9);
    // the belly, hooked round under itself
    e.limb([[56, 40], [70, 50], [72, 66], [58, 78]], 12, 5, A, { round: 9 }); for (const [p, r] of [[[[61, 32], [68, 38], [60, 54]], 2.6], [[[78, 44], [74, 50], [62, 58]], 2.6], [[[83, 58], [74, 61], [63, 62]], 2.4], [[[78, 74], [70, 69], [62, 67]], 2]]) e.limb(p, r, r, 'lm', { round: 2, line: false });
    e.poly([[60, 74], [55, 82], [36, 86], [52, 75]], 'cdeq', { round: 2 }); drip(e, [[40, 85, 1]], 'no', 1);
    e.form([[38, 30], [50, 24], [64, 30], [66, 42], [54, 50], [40, 44]], 'lmn', { round: 8, tex: 'fur', size: 4 });
    for (const [p] of [[[[42, 44], [30, 54], [34, 68]]], [[[48, 48], [40, 62], [46, 74]]], [[[38, 40], [22, 48], [20, 62]]], [[[58, 48], [54, 62], [60, 70]]]]) { e.limb(p, 2, 1, 'lmn', { round: 2 }); const q = p[2]; claw(e, q[0], q[1], 1.5, 7, 'lmn', 'de', { n: 3, r: .9, spread: 1.1, curl: .3 }); }
    for (const s of [0, 1]) e.limb([[30 + s * 8, 18], [22 + s * 9, 5], [8 + s * 16, 1 + s * 2]], 1.4, .8, 'lmn', { round: 2 });
    e.form([[16, 26], [22, 15], [34, 12], [44, 18], [46, 30], [40, 42], [30, 47], [20, 40]], 'bcde', { round: 10 });
    hole(e, 24, 27, 4.4, 5.6); hole(e, 37, 27, 4.4, 5.6); lamp(e, 24, 28, 2); lamp(e, 37, 28, 2); for (const [x, y] of [[20, 20], [41, 20], [30, 17]]) lamp(e, x, y, 1);
    e.form([[22, 37], [30, 34], [39, 37], [35, 44], [26, 44]], 'kkl', { flat: true }); teeth(e, [[23, 37], [30, 35], [38, 37]], 0, 5, 2.6, 'deq');
    both([[24, 42], [17, 50], [22, 55]], p => e.limb(p, 2, .8, 'mno', { round: 2 }), 30.5);
    return e.finish();
  } },
  // ---- somebody who stood too near the cells for too long
  waxman: { colors: { base: pal('a:482038 b:986048 c:d8a868 d:f0d898 e:f8f8d8 f:301830 g:683850 h:a86868 i:d8a090 l:381020 m:983020 n:e87020 o:f8c048 q:f8f8c0') }, draw() {
    const e = new Easel(80, 104);
    e.form([[6, 100], [14, 90], [28, 92], [40, 88], [54, 92], [68, 90], [76, 100], [60, 103], [20, 103]], A, { round: 5 });
    e.form([[26, 42], [40, 36], [54, 42], [60, 62], [56, 82], [64, 98], [48, 96], [40, 101], [32, 96], [16, 98], [24, 82], [20, 62]], 'bcde', { round: 11, tex: 'folds', size: 9 });
    // what it swallowed, and who
    e.form([[32, 54], [41, 50], [50, 55], [50, 72], [41, 78], [32, 72]], 'kfg', { round: 4 }); mask(e, 41, 63, 7, { ramp: 'ghi', sad: true }); for (const x of [34, 40, 47]) e.limb([[x, 50], [x + sin(x), 58 + x % 5]], 1.5, .8, 'de', { round: 2, line: false });
    for (const [p, a] of [[[[26, 46], [12, 58], [10, 76]], 1.7], [[[54, 46], [68, 42], [72, 26]], -1.5]]) { e.limb(p, 5.4, 3.6, 'bcde', { round: 4 }); claw(e, p[2][0], p[2][1], a, 9, 'bcd', 'de', { n: 4, r: 1.7, spread: 1.5, curl: .3 }); }
    drip(e, [[14, 64, 12], [20, 56, 10], [58, 50, 9], [64, 46, 14], [28, 82, 10], [52, 80, 12], [40, 78, 12], [70, 36, 9]], 'cde', 1.9);
    // the head, which has run
    e.form([[28, 26], [32, 14], [42, 10], [52, 15], [55, 28], [58, 42], [50, 40], [46, 48], [40, 42], [33, 47], [29, 38]], 'bcde', { round: 9 }); hole(e, 35, 26, 4, 5.4); hole(e, 49, 29, 3.8, 6); lamp(e, 35, 27, 1.8); lamp(e, 49, 31, 1.8); e.form([[34, 36], [42, 33], [51, 38], [46, 46], [38, 44]], 'kkl', { flat: true }); drip(e, [[37, 33, 8], [42, 32, 10], [47, 34, 7]], 'de', 1.2); drip(e, [[33, 31, 8], [51, 35, 9]], 'de', 1);
    // and is alight
    e.limb([[42, 12], [41, 6]], 1, 1, 'fg', { round: 1 }); e.form([[36, 7], [39, -1], [41, -5], [45, 1], [47, 7], [42, 11]], 'mnoq', { glow: true, round: 6 });
    for (const [x, y] of [[20, 92], [62, 93]]) { e.limb([[x, y], [x, y - 7]], 2.4, 2, 'de', { round: 2 }); e.form([[x - 2.4, y - 8], [x, y - 14], [x + 2.4, y - 8], [x, y - 6]], 'noq', { glow: true, round: 3 }); }
    return e.finish();
  } },
  // ---- he used to calm them down
  smoker: { colors: { base: pal('a:281830 b:605060 c:a09088 d:d8d0b0 e:f8f8e0 f:301820 g:704028 h:b07838 i:e8c070 l:101830 m:384860 n:708898 o:b8c8c8 q:f89038') }, draw() {
    const e = new Easel(112, 116);
    // smoke, with faces in it
    for (const [x, y, r] of [[96, 26, 13], [84, 12, 11], [102, 46, 10], [66, 6, 9], [16, 18, 12], [6, 36, 8]]) e.form(Array.from({ length: 9 }, (_, i) => [x + cos(i * .7) * r * (i % 2 ? 1 : .8), y + sin(i * .7) * r * (i % 2 ? .9 : .75)]), 'lmn', { round: r, line: false }); for (const [x, y] of [[96, 25], [16, 17]]) { hole(e, x - 4, y - 2, 2, 3); hole(e, x + 4, y - 2, 2, 3); hole(e, x, y + 5, 2.4, 3.4); }
    e.form([[36, 44], [56, 36], [76, 44], [84, 66], [82, 92], [94, 114], [70, 106], [56, 115], [42, 106], [18, 114], [30, 92], [28, 66]], A, { round: 13, tex: 'folds', size: 10 }); e.limb([[56, 46], [56, 104]], 1, 1, 'f', { line: false }); for (const y of [56, 68, 80]) e.stamp(55, y, 'hi\ngh');
    e.limb([[32, 80], [56, 86], [82, 80]], 3, 3, 'fgh', { round: 3 });
    // things living in the coat
    for (const [x, y, r] of [[40, 66, 6], [72, 70, 7], [46, 96, 5]]) { for (const [a, b] of [[0, 0], [1, 0], [.5, .85], [-.5, .85]]) e.form(Array.from({ length: 6 }, (_, i) => [x + a * r + cos(i * PI / 3 + .5) * r * .55, y + b * r + sin(i * PI / 3 + .5) * r * .55]), 'fgh', { round: 2 }); hole(e, x, y, 1.6, 1.6); hole(e, x + r, y, 1.6, 1.6); lamp(e, x + r * .5, y + r * .85, 1.3, 'iq'); }
    // one arm is the bellows
    e.limb([[78, 48], [94, 58], [92, 74]], 6, 4.5, 'abcd', { round: 5, tex: 'folds', size: 5 }); e.form([[82, 72], [100, 70], [104, 90], [96, 96], [84, 92]], 'mno', { round: 6, tex: 'rings', size: 4 }); e.form([[98, 74], [110, 60], [112, 66], [103, 82]], 'mno', { round: 4 }); lamp(e, 92, 82, 4.5, 'hiq'); for (const y of [76, 82, 88]) e.limb([[85, y], [99, y]], .7, .7, 'l', { line: false });
    e.limb([[34, 48], [18, 60], [14, 80]], 6, 4, 'abcd', { round: 5, tex: 'folds', size: 5 }); claw(e, 14, 82, 1.7, 15, 'fgh', 'de', { n: 5, r: 1.8, spread: 1.5, curl: .3 }); drip(e, [[10, 92, 9], [18, 94, 7]], 'hi', 1.2);
    // hat and veil: one should not look behind the veil
    e.form([[38, 26], [56, 20], [75, 26], [76, 46], [66, 54], [56, 57], [46, 54], [37, 46]], 'klm', { round: 9 }); for (let i = 0; i < 6; i++) { e.limb([[40 + i * 6.6, 25], [42 + i * 5.6, 53]], .5, .5, 'n', { line: false }); if (i < 5) e.limb([[38, 29 + i * 5], [56, 31 + i * 5.4], [75, 29 + i * 5]], .5, .5, 'n', { line: false }); }
    for (const [x, y, r] of [[48, 36, 3], [64, 35, 3.4], [55, 30, 1.6], [70, 42, 1.6], [43, 43, 1.5], [59, 41, 1.8]]) lamp(e, x, y, r, 'hiq'); teeth(e, [[46, 46], [56, 49], [67, 46]], 0, 5, 2.8, 'de'); 
    e.form([[20, 25], [38, 17], [58, 15], [78, 18], [92, 27], [72, 29], [56, 27], [38, 29]], 'ghi', { round: 5, tex: 'rings', size: 4 }); e.form([[38, 18], [42, 5], [56, 1], [70, 5], [74, 19], [56, 21]], 'ghi', { round: 7, tex: 'rings', size: 4 }); e.limb([[38, 17], [56, 20], [74, 17]], 1.8, 1.8, 'lm', { round: 2 });
    return e.finish();
  } },
  // ---- nobody told her
  winterqueen: { colors: { base: pal('a:301030 b:803828 c:d08830 d:f0c860 e:f8f8c8 f:181838 g:384070 h:7088b0 i:c8d8e0 l:100c20 m:302840 n:605878 o:a8a0b8 q:f8a038') }, draw() {
    const e = new Easel(128, 120);
    for (const s of [-1, 1]) { wing(e, 64 + s * 8, 46, s > 0 ? -.65 : -2.49, 62, 15 * s); wing(e, 64 + s * 8, 52, s > 0 ? -.12 : -3.02, 56, 12 * s); }
    // the body goes back into the comb, and the comb is moving
    e.form([[40, 62], [64, 54], [88, 62], [102, 84], [100, 106], [84, 120], [44, 120], [28, 106], [26, 84]], A, { round: 16 }); for (const y of [74, 88, 102]) e.limb([[28 + (102 - y) * .1, y], [64, y + 8], [100 - (102 - y) * .1, y]], 3.4, 3.4, 'lm', { round: 3, line: false });
    for (const [x, y] of [[50, 90], [64, 94], [78, 90], [57, 104], [71, 104]]) { e.form(Array.from({ length: 6 }, (_, i) => [x + cos(i * PI / 3 + .52) * 6, y + sin(i * PI / 3 + .52) * 6]), 'kkl', { round: 2 }); mask(e, x, y, 4, { ramp: 'bcd', sad: true }); }
    for (const [x, y] of [[14, 114], [30, 118], [98, 118], [114, 114]]) { e.limb([[x, 122], [x, y - 6]], 3, 2.4, 'de', { round: 3 }); e.form([[x - 3, y - 7], [x, y - 16], [x + 3, y - 7], [x, y - 4]], 'cdeq', { glow: true, round: 4 }); }
    // six arms: four for holding on, two folded
    for (const s of [-1, 1]) for (const [p, a] of [[[[14, 56], [34, 62], [46, 86]], 1.5], [[[13, 62], [30, 78], [36, 104]], 1.6], [[[12, 50], [36, 44], [50, 58]], 1.2]]) { const q = p.map(([x, y]) => [64 + s * x, y]); e.limb(q, 3.6, 1.8, 'lmno', { round: 3 }); claw(e, q[2][0], q[2][1], s > 0 ? a : PI - a, 11, 'mno', 'de', { n: 4, r: 1.2, spread: 1.3, curl: s * .3 }); }
    e.form([[48, 46], [64, 40], [80, 46], [84, 60], [74, 72], [64, 76], [54, 72], [44, 60]], 'lmno', { round: 10, tex: 'fur', size: 5 }); e.form([[58, 54], [64, 50], [70, 54], [70, 64], [64, 69], [58, 64]], 'kkf', { flat: true }); lamp(e, 64, 60, 4.5, 'cdq');
    // the veil
    e.form([[40, 20], [50, 8], [64, 4], [78, 8], [88, 20], [96, 48], [104, 74], [92, 66], [86, 50], [42, 50], [36, 66], [24, 74], [32, 48]], 'lmn', { round: 9, tex: 'folds', size: 7, lift: -.08 });
    e.form([[46, 24], [52, 13], [64, 9], [76, 13], [82, 24], [78, 38], [64, 52], [50, 38]], 'bcde', { round: 12 });
    for (const s of [-1, 1]) { e.form([[64 + s * 15, 20], [64 + s * 11, 15], [64 + s * 3, 24], [64 + s * 6, 33], [64 + s * 13, 30]], 'kkg', { flat: true }); for (const [x, y, r] of [[9, 24, 2.3], [11, 20, 1.1], [7, 29, 1.2]]) lamp(e, 64 + s * x, y, r, 'hiq'); drip(e, [[64 + s * 9, 32, 11]], 'hi', 1); e.limb([[64 + s * 6, 12], [64 + s * 16, -2], [64 + s * 32, 4]], 1.6, .8, 'lmn', { round: 2 }); both([[58, 44], [50, 52], [57, 60]], p => e.limb(p, 2.4, .9, 'lmno', { round: 2 })); }
    e.form([[57, 39], [64, 36], [71, 39], [68, 48], [60, 48]], 'kkl', { flat: true }); teeth(e, [[58, 39], [64, 37], [70, 39]], 0, 5, 2.2, 'deq');
    for (let i = 0; i < 5; i++) { const x = 52 + i * 6, y = 9 - sin(i * .785) * 6; e.limb([[x, y + 3], [x, y - 1]], 1.5, 1.3, 'de', { round: 2 }); lamp(e, x, y - 4, 1.9, 'cdq'); }
    return e.finish();
  } },
  // ---- all its own strings, and one that is not
  puppet: { colors: { base: pal('a:301830 b:784040 c:b87850 d:e8c090 e:f8f0d8 f:281048 g:582078 h:a840a0 i:f090b8 l:102038 m:306070 n:60a8a0 o:c0e8c8 q:f8e070') }, draw() {
    const e = new Easel(80, 112);
    for (const [x, y, t] of [[14, 46, 10], [66, 34, 70], [40, 20, 40], [28, 92, 24], [56, 88, 58]]) e.limb([[x, y], [t, 0]], .5, .5, 'o', { line: false }); e.limb([[6, 3], [74, 3]], 1.8, 1.8, 'abc', { round: 2 }); e.limb([[40, 0], [40, 8]], 1.8, 1.8, 'abc', { round: 2 });
    const bone = (p, r, ramp = 'bcde') => { for (let i = 0; i < p.length - 1; i++) e.limb([p[i], p[i + 1]], r, r * .75, ramp, { round: 3, tex: 'bark', size: 4 }); for (const q of p) { e.limb([q, [q[0] + .2, q[1]]], r * .9, r * .9, 'abc', { round: 2 }); } };
    bone([[34, 72], [22, 86], [30, 102]], 3.4); bone([[46, 72], [58, 82], [52, 100]], 3.4); for (const [x, y, s] of [[30, 104, -1], [52, 102, 1]]) e.form([[x - 3, y - 3], [x + 3, y - 3], [x + s * 11, y + 4], [x + s * 10, y + 7], [x - 3 * s, y + 6]], 'fgh', { round: 3 });
    e.form([[24, 42], [40, 36], [56, 42], [54, 56], [62, 74], [50, 72], [44, 80], [36, 72], [28, 80], [18, 72], [27, 56]], B, { round: 9, tex: 'folds', size: 7 }); for (const y of [50, 58, 66]) lamp(e, 40, y, 1.8, 'deq'); e.limb([[32, 43], [40, 49], [48, 43]], 1.6, 1.6, 'mno', { round: 2 });
    bone([[26, 46], [12, 38], [14, 52]], 3.2); bone([[54, 46], [66, 52], [66, 36]], 3.2); claw(e, 14, 54, 1.8, 10, 'bcd', 'de', { n: 4, r: 1.3, spread: 1.4, curl: .4 }); claw(e, 66, 34, -1.4, 10, 'bcd', 'de', { n: 4, r: 1.3, spread: 1.4, curl: .4 }); e.poly([[64, 30], [68, 30], [79, 8], [76, 7]], 'noq', { round: 2 });
    for (let i = 0; i < 9; i++) { const a = PI * (.08 + i * .105); e.poly([[40 - cos(a) * 8 - 3, 38 + sin(a) * 3], [40 - cos(a) * 18, 37 + sin(a) * 11], [40 - cos(a) * 8 + 3, 38 + sin(a) * 3]], 'mno', { round: 2 }); }
    e.form([[26, 22], [31, 11], [42, 8], [52, 13], [55, 25], [49, 36], [40, 40], [31, 35]], 'bcde', { round: 9 }); eye(e, 35, 22, 4.4, 'n'); eye(e, 48, 22, 4.4, 'n'); lamp(e, 30, 29, 2.4, 'hi'); lamp(e, 52, 29, 2.4, 'hi');
    e.form([[33, 30], [48, 30], [47, 41], [35, 41]], 'kkl', { flat: true }); teeth(e, [[34, 31], [47, 31]], 0, 4, 2.6, 'deq'); e.form([[33, 37], [48, 37], [46, 45], [36, 45]], 'bcd', { round: 3 }); e.limb([[33, 29], [33, 42]], .6, .6, 'a', { line: false }); e.limb([[49, 29], [49, 42]], .6, .6, 'a', { line: false });
    e.form([[30, 13], [22, 4], [14, 12], [20, 14]], 'fgh', { round: 3 }); e.form([[38, 9], [44, -2], [56, 4], [52, 13]], 'mno', { round: 3 }); lamp(e, 14, 13, 2, 'deq'); lamp(e, 57, 5, 2, 'deq');
    return e.finish();
  } },
  // ---- row F, seats one to nine
  clapper: { colors: { base: pal('a:281830 b:685068 c:a89098 d:e0c8b8 e:f8f8e8 f:300c20 g:781830 h:c03840 i:f08070 l:301820 m:805020 n:c89830 o:f8e080 q:e8f8f8') }, draw() {
    const e = new Easel(104, 92);
    for (const [x, y] of [[18, 40], [52, 30], [86, 40]]) { e.form([[x - 17, y + 2], [x - 12, y - 12], [x, y - 17], [x + 12, y - 12], [x + 17, y + 2], [x + 16, 84], [x - 16, 84]], B, { round: 8, tex: 'folds', size: 7 }); e.limb([[x - 15, y], [x, y - 17], [x + 15, y]], 1.5, 1.5, 'mno', { round: 2 }); }
    e.form([[2, 92], [6, 74], [24, 66], [52, 62], [80, 66], [98, 74], [102, 92]], 'abc', { round: 10, tex: 'folds', size: 8 });
    // heads that have all turned round
    for (const [x, y, s, sad] of [[20, 42, 11, 0], [84, 43, 11, 1], [52, 34, 15, 0], [36, 62, 9, 1], [70, 63, 9, 0]]) { e.form([[x - s * .8, y + s * .6], [x + s * .8, y + s * .6], [x + s * 1.5, y + s * 2.4], [x - s * 1.5, y + s * 2.4]], 'abc', { round: 6 }); mask(e, x, y, s, { sad, tilt: (x - 52) * .006 }); }
    // opera glasses
    for (const x of [46, 58]) { e.form([[x - 5.5, 31], [x, 25], [x + 5.5, 31], [x, 37]], 'lmno', { round: 5 }); lamp(e, x, 31, 3, 'bdq'); } e.limb([[50, 31], [54, 31]], 1.5, 1.5, 'mn', { round: 1 }); e.limb([[62, 34], [74, 46], [78, 58]], 1.4, 1.4, 'mno', { round: 2 });
    // and the hands. They have not stopped
    for (const [x, y, a] of [[10, 74, -1.1], [26, 82, -1.9], [42, 80, -1.2], [56, 82, -1.9], [72, 80, -1.2], [90, 76, -2]]) { e.limb([[x + (52 - x) * .1, 96], [x, y]], 3.6, 2.6, 'bcd', { round: 3 }); claw(e, x, y, a, 15, 'bcde', 'e', { n: 5, r: 1.7, spread: 1.6, curl: a < -1.5 ? .3 : -.3 }); }
    return e.finish();
  } },
  // ---- there are two people in it. There used to be
  pantohorse: { colors: { base: pal('a:281828 b:704838 c:b08058 d:e0b888 e:f8f0d0 f:301018 g:802028 h:c84838 i:f09868 l:182038 m:405078 n:8098b0 o:d0d8d8 q:f8d858') }, draw() {
    const e = new Easel(128, 116);
    e.limb([[112, 48], [124, 58], [118, 84]], 4, 1.5, 'fgh', { round: 4, tex: 'fur', size: 4 });
    // legs: trousers, and too many knees
    for (const [p, r] of [[[[100, 66], [108, 82], [98, 94], [104, 108]], 6], [[[88, 70], [82, 84], [92, 96], [86, 109]], 6], [[[56, 68], [64, 82], [54, 94], [60, 108]], 6], [[[44, 68], [36, 80], [46, 94], [38, 108]], 6]]) { e.limb(p, r, 3.6, 'lmno', { round: 4, tex: 'folds', size: 5 }); const [x, y] = p[3]; e.form([[x - 4, y - 3], [x + 4, y - 3], [x + 4, y + 7], [x - 11, y + 7], [x - 9, y + 2]], 'abc', { round: 3 }); }
    e.form([[30, 48], [46, 36], [76, 38], [100, 36], [116, 48], [116, 68], [100, 78], [76, 72], [54, 79], [34, 70]], A, { round: 14, tex: 'folds', size: 11 });
    for (const [x, y, r] of [[92, 50, 8], [60, 62, 6], [108, 62, 4]]) e.form(Array.from({ length: 7 }, (_, i) => [x + cos(i * .9) * r, y + sin(i * .9) * r * .8]), 'bc', { round: 3, line: false });
    // it has come open at the middle, and somebody is looking out
    e.form([[72, 38], [80, 44], [77, 56], [82, 72], [72, 72], [66, 56], [69, 46]], 'kkl', { flat: true }); for (const y of [44, 50, 56, 62, 68]) { e.limb([[67, y], [72, y + 2]], .8, .8, 'de', { line: false }); e.limb([[76, y + 2], [81, y]], .8, .8, 'de', { line: false }); } mask(e, 74, 55, 6, { ramp: 'bcd', sad: true }); claw(e, 72, 70, 1.6, 12, 'bcd', 'de', { n: 5, r: 1.3, spread: 1.4, curl: .2 });
    // neck and head, on a stick
    e.limb([[38, 56], [34, 36], [26, 24]], 13, 9, 'bcde', { round: 9 }); for (let i = 0; i < 7; i++) e.limb([[38 + i * 2, 12 + i * 6], [50 + i, 14 + i * 6], [52 + i, 24 + i * 6]], 2.8, 1, 'fghi', { round: 3 });
    e.poly([[26, 10], [26, -4], [34, 8]], 'bcd', { round: 3 }); e.poly([[36, 10], [42, -3], [44, 12]], 'bcd', { round: 3 });
    e.form([[2, 30], [6, 20], [20, 9], [36, 6], [45, 16], [42, 30], [28, 36], [10, 38]], 'bcde', { round: 9 }); e.form([[4, 42], [10, 36], [28, 36], [36, 38], [30, 50], [12, 54]], 'bcd', { round: 6 }); e.form([[4, 34], [34, 32], [32, 42], [8, 44]], 'kkf', { flat: true }); teeth(e, [[4, 33], [33, 31]], 0, 7, 4.6, 'deq'); teeth(e, [[8, 45], [31, 42]], 0, -5, 4.6, 'deq');
    hole(e, 8, 26, 2, 1.4); e.form([[20, 20], [26, 12], [34, 15], [34, 24], [25, 26]], 'eeq', { round: 4 }); e.limb([[24, 22], [24.3, 22]], 2.6, 2.6, 'k', { line: false }); e.limb([[20, 13], [30, 8]], 1.5, 1, 'ab', { round: 2 });
    for (const p of [[[6, 30], [24, 27], [40, 24]], [[40, 24], [42, 10]]]) e.limb(p, 1.5, 1.5, 'ghi', { round: 2 }); lamp(e, 40, 24, 2.6, 'oq'); for (const x of [92, 100, 108]) lamp(e, x, 40, 1.8, 'iq');
    return e.finish();
  } },
  // ---- "and then you SAY"
  prompter: { colors: { base: pal('a:281028 b:804848 c:c88870 d:f0c8a0 e:f8f8e8 f:300820 g:700c28 h:b82838 i:f07858 l:201020 m:704820 n:c09030 o:f0d878 q:f8f8b0') }, draw() {
    const e = new Easel(128, 120);
    // curtain, pulled up like a collar
    both([[2, 0], [22, 2], [34, 22], [30, 52], [22, 84], [28, 118], [0, 118]], p => e.form(p, B, { round: 13, tex: 'folds', size: 9 })); e.form([[0, 0], [128, 0], [128, 12], [112, 20], [96, 12], [80, 20], [64, 13], [48, 20], [32, 12], [16, 20], [0, 12]], 'ghi', { round: 7, tex: 'folds', size: 8 }); for (let i = 0; i < 16; i++) lamp(e, 4 + i * 8, 18 - (i % 4 === 0 || i % 4 === 3 ? 1 : -2), 1.3, 'noq');
    // the box: a half shell, like the ones that real theatres have
    e.form([[20, 100], [24, 62], [40, 38], [64, 28], [88, 38], [104, 62], [108, 100]], 'lmno', { round: 14 }); for (let i = 0; i < 9; i++) { const a = PI * (1.06 + i * .11); e.limb([[64 + cos(a) * 20, 98 + sin(a) * 30], [64 + cos(a) * 42, 98 + sin(a) * 66]], 1, 1, 'l', { line: false }); }
    e.form([[32, 104], [35, 72], [47, 54], [64, 47], [81, 54], [93, 72], [96, 104]], 'kkf', { flat: true });
    // it is nearly all mouth
    e.form([[36, 78], [46, 62], [56, 65], [64, 61], [72, 65], [82, 62], [92, 78], [86, 98], [64, 107], [42, 98]], 'bcd', { round: 8 }); e.form([[41, 78], [50, 69], [64, 71], [78, 69], [87, 78], [80, 94], [64, 101], [48, 94]], 'kkf', { flat: true }); e.form([[50, 92], [56, 84], [64, 88], [72, 84], [78, 92], [70, 99], [58, 99]], 'ghi', { round: 5 }); teeth(e, [[42, 77], [50, 70], [64, 72], [78, 70], [86, 77]], 0, 9, 5, 'deq'); teeth(e, [[48, 94], [64, 100], [80, 94]], 0, -7, 4.6, 'deq'); drip(e, [[47, 84, 8], [81, 83, 11]], 'de', .8);
    for (const [x, y, r] of [[46, 56, 3.4], [82, 56, 3.4], [56, 50, 2.3], [72, 50, 2.3], [64, 54, 2.7], [39, 67, 2], [89, 67, 2]]) eye(e, x, y, r, 'h', 'eq', r > 2.2);
    // two long arms, and the book
    for (const s of [-1, 1]) { const X = x => 64 + s * x; e.limb([[X(30), 92], [X(50), 72], [X(46), 44], [X(32), 30]], 4.6, 2.6, 'bcde', { round: 4 }); claw(e, X(32), 31, s > 0 ? -2.3 : -.84, 15, 'bcde', 'e', { n: 5, r: 1.5, spread: 1.7, curl: s * .5 }); }
    e.poly([[20, 104], [62, 110], [62, 121], [16, 119]], 'deq', { round: 3 }); e.poly([[108, 104], [66, 110], [66, 121], [112, 119]], 'cde', { round: 3 }); for (let i = 0; i < 3; i++) { e.limb([[24, 108 + i * 3.4], [56, 112 + i * 3]], .5, .5, 'a', { line: false }); if (i < 2) e.limb([[72, 112 + i * 3], [104, 108 + i * 3.4]], .5, .5, 'a', { line: false }); }
    for (const [x, y, a] of [[10, 44, .3], [116, 50, -.4], [14, 76, -.3], [112, 82, .4]]) { const P = (u, v) => [x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v]; e.poly([P(-6, -7), P(6, -7), P(6, 7), P(-6, 7)], 'de', { round: 2 }); for (const v of [-4, -1, 2]) e.limb([P(-4, v), P(3, v)], .5, .5, 'a', { line: false }); }
    return e.finish();
  } },
};
