// What the errands lead to: the thing in the cloth store, whoever is holding the marble, and the clerk of the Dead Letter Office.
import { Easel } from './easel.mjs';
import { pal, teeth, claw, drip } from './beasts.mjs';
const hole = (e, x, y, rx, ry, l = 'kk') => e.form([[x - rx, y], [x, y - ry], [x + rx, y], [x, y + ry]], l, { flat: true, line: false });
const lamp = (e, x, y, r, l = 'ooq') => e.form([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], l, { glow: true, round: r, line: false });
export const strays = {
  // every moth in Millrace is one of hers
  holemother: { colors: { base: pal('a:281430 b:583050 c:946070 d:d0a090 e:f8e0c0 f:301c48 g:604878 h:a078a0 i:e0b8c8 k:08060e l:681030 m:c03040 n:f09060 o:f8e060 q:f8f8f0') }, draw() {
    const e = new Easel(128, 112), B = 'abcde', W = 'fghi';
    // the far wings, then the near ones: cloth, and mostly what she has left of it
    for (const s of [-1, 1]) {
      const X = x => 64 + s * x;
      e.form([[X(8), 58], [X(28), 60], [X(50), 74], [X(54), 92], [X(44), 104], [X(36), 94], [X(28), 106], [X(20), 92], [X(8), 82]], W, { round: 14, tex: 'folds', size: 7 });
      e.form([[X(6), 42], [X(18), 18], [X(38), 4], [X(60), 2], [X(62), 20], [X(56), 30], [X(60), 46], [X(48), 56], [X(42), 68], [X(24), 66], [X(8), 60]], W, { round: 18, tex: 'folds', size: 8 });
      for (const [a, b, c, d] of [[10, 44, 58, 6], [12, 48, 56, 30], [12, 54, 46, 54]]) e.limb([[X(a), b], [X((a + c) / 2), (b + d) / 2 - 4], [X(c), d]], 1.6, .8, 'abc', { round: 2 });
      // eyes on the wings; the pupils are holes as well
      e.form([[X(28), 28], [X(37), 16], [X(50), 20], [X(50), 34], [X(38), 42]], 'lmn', { round: 9 }); e.form([[X(33), 28], [X(39), 21], [X(46), 24], [X(45), 32], [X(38), 36]], 'noq', { glow: true, round: 5, line: false }); hole(e, X(40), 28, 3, 5.5);
      for (const [x, y, a, b] of [[22, 24, 3, 4], [55, 12, 3, 4], [53, 42, 4, 3], [30, 52, 4, 5], [20, 74, 3, 5], [40, 82, 5, 6], [30, 92, 3, 4], [46, 94, 2.4, 3], [18, 50, 2, 3]]) e.form([[X(x - a), y], [X(x), y - b], [X(x + a), y + 1], [X(x + 1), y + b]], 'fk', { flat: true });
    }
    // she is holding what is left of somebody's wedding dress
    e.form([[50, 84], [64, 80], [78, 84], [86, 108], [76, 104], [70, 111], [60, 105], [50, 111], [42, 105]], 'cdeq', { round: 10, tex: 'folds', size: 6 }); for (const [x, y] of [[56, 96], [68, 93], [74, 102], [62, 103]]) hole(e, x, y, 2.6, 3.2, 'lk');
    // body: fur in rings, and a second mouth down the middle of it
    e.form([[52, 46], [64, 40], [76, 46], [80, 62], [75, 80], [64, 92], [53, 80], [48, 62]], B, { round: 13, tex: 'rings', size: 6 });
    e.form([[60, 56], [64, 53], [68, 56], [70, 68], [64, 82], [58, 68]], 'kkl', { flat: true }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) e.limb([[64 + s * (6.5 - i * .6), 57 + i * 4], [64 + s * 1.5, 59 + i * 4]], 1.2, .5, 'deq', { round: 1 });
    for (const s of [-1, 1]) for (const [y, X, Y, Z, V] of [[52, 24, 50, 32, 66], [60, 22, 70, 24, 84], [68, 18, 82, 12, 92]]) { e.limb([[64 + s * 11, y], [64 + s * X, Y], [64 + s * Z, V]], 2.8, 1.3, B, { round: 3, tex: 'rings', size: 4 }); claw(e, 64 + s * Z, V, s > 0 ? 1.9 : 1.3, 8, B, 'deq', { n: 3, r: 1.1, spread: 1.2, curl: .3 }); }
    // collar of fur, and a face that is nearly somebody's
    for (let i = 0; i < 11; i++) { const a = Math.PI * (.05 + i * .09); e.poly([[64 - Math.cos(a) * 12 - 4, 42 + Math.sin(a) * 4], [64 - Math.cos(a) * 21, 44 + Math.sin(a) * 14], [64 - Math.cos(a) * 12 + 4, 42 + Math.sin(a) * 4]], 'cde', { round: 3 }); }
    e.form([[50, 24], [56, 14], [64, 11], [72, 14], [78, 24], [75, 38], [64, 49], [53, 38]], 'bcdeq', { round: 11 });
    for (const s of [-1, 1]) { e.limb([[64 + s * 5, 14], [64 + s * 14, 4], [64 + s * 27, 7]], 1.6, .8, B, { round: 2 }); for (let i = 0; i < 6; i++) e.limb([[64 + s * (9 + i * 3), 9 - i * .8 + (i > 3 ? 2 : 0)], [64 + s * (12 + i * 3), 14 + (i % 2) * 2]], .9, .5, 'bcd', { line: false }); }
    for (const [x, y, r] of [[56, 26, 5], [72, 26, 5], [61, 17, 2.2], [67, 17, 2.2], [64, 21, 1.6]]) { hole(e, x, y, r + .8, r); lamp(e, x, y, r * .6, 'mnoq'); e.stamp(Math.round(x), Math.round(y - r * .3), r > 4 ? 'k\nk\nk' : 'k'); }
    // the needle
    hole(e, 64, 38, 5, 3.4, 'kl'); teeth(e, [[59, 36], [64, 35], [69, 36]], 0, 3, 1.8, 'deq'); e.limb([[64, 38], [65, 52], [60, 66], [66, 78]], 1.3, .6, 'lmn', { round: 1 });
    drip(e, [[64, 78, 8], [58, 42, 5], [70, 42, 6]], 'lm', 1); return e.finish();
  } },
  // seen from the inside of a marble
  holder: { colors: { base: pal('a:201038 b:583058 c:985868 d:d89080 e:f8d0b0 f:182858 g:3068a0 h:60c0c8 i:c8f8e0 k:06040c l:600c30 m:b82840 n:e8a0a0 q:f8f8f8') }, draw() {
    const e = new Easel(128, 120), S = 'abcde';
    // the face goes on past the edge of everything
    e.form([[4, 10], [30, 1], [64, 0], [98, 1], [124, 10], [126, 48], [118, 82], [96, 108], [64, 117], [32, 108], [10, 82], [2, 48]], 'aabbc', { round: 34, tex: 'rock', size: 9 });
    e.form([[14, 24], [40, 8], [88, 8], [114, 24], [104, 34], [64, 22], [24, 34]], 'bcd', { round: 9, tex: 'folds', size: 8 });
    // the eye
    e.form([[14, 46], [34, 26], [64, 19], [94, 26], [114, 46], [94, 66], [64, 72], [34, 66]], 'kkl', { flat: true }); e.form([[19, 46], [38, 30], [64, 24], [90, 30], [109, 46], [90, 61], [64, 67], [38, 61]], 'nqqq', { round: 18 });
    for (const [p, r] of [[[[20, 46], [32, 42], [40, 46], [46, 41]], 1], [[[32, 42], [38, 36]], .7], [[[24, 50], [36, 54], [44, 52]], .9], [[[108, 46], [96, 50], [88, 46], [82, 51]], 1], [[[96, 50], [90, 57]], .7], [[[104, 41], [92, 38], [84, 41]], .9]]) e.limb(p, r, r * .6, 'mn', { line: false });
    e.form([[42, 46], [49, 30], [64, 24], [79, 30], [86, 46], [79, 61], [64, 67], [49, 61]], 'fghi', { round: 15, tex: 'rings', size: 5 });
    for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; e.limb([[64 + Math.cos(a) * 12, 46 + Math.sin(a) * 11], [64 + Math.cos(a) * 20, 46 + Math.sin(a) * 18.5]], .8, .5, i % 2 ? 'hi' : 'fg', { line: false }); }
    hole(e, 64, 46, 11.5, 13); // and in the pupil, the lit windows of a very small town
    for (const [x, y, w] of [[57, 49, 2], [62, 46, 1], [66, 49, 2], [70, 47, 1], [60, 53, 1], [68, 53, 2]]) e.stamp(x, y, w > 1 ? 'qq\nqq' : 'q\nq'); e.form([[47, 33], [54, 28], [57, 33], [50, 39]], 'qq', { glow: true, flat: true, line: false });
    // lids, and lashes like railings
    for (let i = 0; i < 9; i++) { const t = (i - 4) / 4, x = 64 + t * 44, y = 21 + t * t * 20; e.limb([[x, y], [x + t * 7, y - 9 + Math.abs(t) * 3], [x + t * 13, y - 13 + Math.abs(t) * 6]], 1.7, .6, 'kab', { line: false }); }
    e.limb([[12, 48], [34, 27], [64, 20], [94, 27], [116, 48]], 3, 3, 'bcd', { round: 3 }); e.limb([[14, 48], [36, 66], [64, 73], [92, 66], [114, 48]], 2.6, 2.6, 'bcd', { round: 3 }); e.limb([[24, 66], [44, 78], [64, 81], [84, 78], [104, 66]], 1.3, 1, 'ab', { line: false });
    // pleased
    e.form([[30, 88], [46, 91], [64, 92], [82, 91], [98, 88], [90, 103], [64, 111], [38, 103]], 'kkl', { flat: true }); teeth(e, [[32, 89], [48, 92], [64, 93], [80, 92], [96, 89]], 0, 9, 6.5, 'ceq'); teeth(e, [[40, 103], [52, 107], [64, 109], [76, 107], [88, 103]], 0, -7, 6, 'ceq');
    // the fingers it is holding us with
    const finger = (p, r) => { e.limb(p, r, r * .86, S, { round: r, tex: 'folds', size: 7 }); const [x, y] = p[p.length - 1], [u, v] = p[p.length - 2], d = Math.hypot(x - u, y - v), i = (x - u) / d, j = (y - v) / d; e.form([[x - j * r * .7 - i * 3, y + i * r * .7 - j * 3], [x + i * r * 1.5 - j * r * .5, y + j * r * 1.5 + i * r * .5], [x + i * r * 1.5 + j * r * .5, y + j * r * 1.5 - i * r * .5], [x + j * r * .7 - i * 3, y - i * r * .7 - j * 3]], 'cdeq', { round: 4 }); const m = [(u + x) / 2, (v + y) / 2]; e.limb([[m[0] - j * r * .8, m[1] + i * r * .8], [m[0] + j * r * .8, m[1] - i * r * .8]], .9, .9, 'ab', { line: false }); };
    finger([[0, 32], [9, 38], [22, 36]], 6.5); finger([[0, 52], [13, 56], [30, 58]], 7.5); finger([[0, 74], [14, 76], [31, 76]], 7.5); finger([[1, 97], [13, 95], [27, 92]], 6.5); finger([[127, 104], [116, 86], [100, 72]], 10);
    return e.finish();
  } },
  // he has never lost a letter. That is the horror of it
  deadletter: { colors: { base: pal('a:201830 b:504458 c:908080 d:d0c0a0 e:f8f0d0 f:101838 g:283c70 h:5078a8 i:a0c8d0 k:06040c l:580c28 m:b02038 n:f07858 o:f8d060 q:f8f8f8') }, draw() {
    const e = new Easel(128, 120), P = 'abcde', C = 'fghi';
    const letter = (x, y, w, a, seal = true) => { const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + u * c - v * s, y + u * s + v * c], h = w * .62; e.poly([q(-w, -h), q(w, -h), q(w, h), q(-w, h)], 'cde', { round: 3 }); e.limb([q(-w, -h), q(0, h * .15), q(w, -h)], .7, .7, 'bc', { line: false }); if (seal) lamp(e, ...q(0, h * .1), w * .24, 'lmn'); };
    // the heap he stands in
    for (const [x, y, w, a] of [[14, 112, 10, .2], [34, 114, 11, -.3], [94, 114, 11, .25], [114, 111, 10, -.2], [52, 116, 10, .1], [76, 116, 10, -.1], [24, 104, 8, .6], [104, 103, 8, -.5]]) letter(x, y, w, a);
    // arms: two for sorting, two for stamping, two to hold you still
    const arm = (p, a, r = 4, n = 11) => { e.limb(p, r, r * .6, C, { round: 4, tex: 'folds', size: 6 }); const q = p[p.length - 1]; e.limb([p[p.length - 2], q], r * .5, r * .5, P, { round: 2 }); claw(e, q[0], q[1], a, n, P, 'cde', { n: 5, r: 1.3, spread: 1.4, curl: .4 }); };
    arm([[48, 46], [26, 34], [16, 14]], -1.9, 4); arm([[80, 46], [102, 34], [112, 14]], -1.2, 4); letter(14, 7, 9, -.2); letter(114, 7, 9, .25);
    // a long coat, and nothing to fill it but post
    e.form([[46, 42], [64, 36], [82, 42], [90, 62], [92, 88], [98, 110], [80, 107], [64, 114], [48, 107], [30, 110], [36, 88], [38, 62]], C, { round: 17, tex: 'folds', size: 9 });
    e.form([[55, 46], [64, 43], [73, 46], [76, 72], [74, 104], [64, 110], [54, 104], [52, 72]], 'kkf', { flat: true });
    for (const [x, y, w, a] of [[62, 56, 7, .3], [67, 66, 7, -.35], [60, 77, 7.5, .15], [68, 88, 7, -.25], [61, 99, 7, .3]]) letter(x, y, w, a);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lamp(e, 64 + s * (15 + i * .8), 54 + i * 13, 1.9, 'noq');
    // the strap, and the bag, which is looking for an address
    e.limb([[80, 42], [66, 62], [42, 82]], 2.4, 2.4, 'lmn', { round: 2 }); e.form([[22, 78], [42, 76], [46, 84], [44, 100], [26, 102], [20, 92]], 'lmn', { round: 7, tex: 'folds', size: 5 }); e.form([[24, 84], [34, 88], [44, 83], [42, 94], [32, 97], [25, 94]], 'kk', { flat: true }); teeth(e, [[25, 84], [34, 88], [43, 83]], 0, 5, 3, 'cde'); teeth(e, [[26, 94], [33, 97], [41, 94]], 0, -4, 2.8, 'cde'); for (const x of [30, 38]) { lamp(e, x, 80, 1.8, 'ooq'); e.stamp(x, 80, 'k'); }
    // head: folded, creased, and folded again
    e.limb([[64, 44], [64, 36]], 4, 4, P, { round: 3, tex: 'rings', size: 3 });
    e.form([[46, 18], [52, 11], [76, 11], [82, 18], [80, 32], [72, 43], [56, 43], [48, 32]], P, { round: 9 }); e.limb([[47, 18], [64, 29], [81, 18]], .8, .8, 'ab', { line: false }); e.limb([[56, 43], [60, 33]], .7, .6, 'bc', { line: false }); e.limb([[72, 43], [68, 33]], .7, .6, 'bc', { line: false });
    // eyes of sealing wax, still running; and the slot
    for (const s of [-1, 1]) { hole(e, 64 + s * 8, 22, 5, 4.6); lamp(e, 64 + s * 8, 22, 3.6, 'lmno'); e.stamp(64 + s * 8, 21, 'k\nk'); } drip(e, [[56, 26, 9], [73, 26, 12], [70, 25, 5]], 'mn', 1.2);
    e.form([[51, 33], [77, 33], [78, 39], [50, 39]], 'kkk', { flat: true }); teeth(e, [[51, 33], [64, 34], [77, 33]], 0, 3.6, 2.4, 'deq'); e.poly([[58, 37], [71, 36], [74, 50], [61, 53]], 'cde', { round: 3 }); for (const y of [42, 45, 48]) e.limb([[62, y], [70, y - 1]], .5, .5, 'bc', { line: false });
    // his cap
    e.form([[44, 12], [50, 2], [64, 0], [78, 2], [84, 12], [64, 8]], C, { round: 6 }); e.form([[42, 15], [48, 9], [64, 7], [80, 9], [86, 15], [64, 13]], 'kfg', { round: 3 }); lamp(e, 64, 5, 2.8, 'noq');
    // the near arms: a stamp as big as a skull, and a hand held out for it
    arm([[46, 54], [22, 58], [12, 76]], 1.7, 4.6, 12); arm([[82, 54], [106, 56], [110, 72]], 1.6, 4.6, 10); e.limb([[110, 72], [110, 82]], 2.6, 2.6, 'lmn', { round: 2 }); e.form([[100, 82], [120, 82], [122, 92], [98, 92]], 'lmn', { round: 4 }); e.form([[98, 92], [122, 92], [121, 96], [99, 96]], 'kl', { flat: true });
    return e.finish();
  } },
};
