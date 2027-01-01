// What is left under the desert: the crew of the Patience, what moved in with them, and the sea that was made to wait.
import { Easel } from './easel.mjs';
import { pal, teeth, claw, drip } from './beasts.mjs';
const hole = (e, x, y, rx, ry, l = 'kk') => e.form([[x - rx, y], [x, y - ry], [x + rx, y], [x, y + ry]], l, { flat: true, line: false });
const lamp = (e, x, y, r, l = 'ooq') => e.form([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], l, { glow: true, round: r, line: false });
const shells = (e, list, l = 'def') => { for (const [x, y, r] of list) { e.form([[x - r, y + r * .6], [x - r * .5, y - r * .8], [x + r * .5, y - r * .8], [x + r, y + r * .6]], l, { round: r }); e.stamp(Math.round(x), Math.round(y - r * .5), 'k'); } };
export const harbour = {
  // he was told to stay by the anchor
  deckhand: { colors: { base: pal('a:141c34 b:283c54 c:44647c d:7898a0 e:b8d0c0 f:e8ecd8 g:2c2030 h:685048 i:a88860 j:d8c090 k:08060e l:4c1028 m:a82c3c o:78f0d0 q:f8f8f8') }, draw() {
    const e = new Easel(84, 92), F = 'abcde', C = 'ghij';
    // the anchor, dragged behind, and its chain
    e.limb([[12, 46], [14, 84]], 2.6, 2.6, 'abcd', { round: 3 }); e.limb([[4, 54], [22, 50]], 2, 2, 'abcd', { round: 2 }); e.limb([[2, 72], [8, 87], [22, 86], [27, 71]], 3, 2, 'abcd', { round: 3 }); for (const s of [[2, 70], [27, 69]]) e.poly([[s[0] - 4, s[1] + 4], [s[0], s[1] - 6], [s[0] + 4, s[1] + 4]], 'bcd', { round: 2 });
    // legs, one of them only bone from the knee
    e.limb([[38, 60], [34, 74], [31, 88]], 6, 4.4, 'ghi', { round: 5, tex: 'folds', size: 5 }); e.form([[25, 84], [35, 83], [41, 90], [25, 91]], C, { round: 4 }); e.limb([[51, 60], [55, 73]], 6, 4.5, 'ghi', { round: 5, tex: 'folds', size: 5 }); e.limb([[55, 73], [54, 88]], 1.7, 1.4, 'def', { round: 2 }); claw(e, 54, 87, .1, 9, 'def', 'def', { n: 3, r: 1, spread: .8, curl: .2 });
    // the coat has burst, and so has he
    e.form([[29, 32], [44, 25], [60, 31], [65, 46], [62, 64], [48, 69], [33, 66], [26, 48]], C, { round: 13, tex: 'folds', size: 7 });
    e.form([[42, 36], [55, 35], [60, 46], [57, 60], [47, 63], [41, 52]], 'kkl', { flat: true }); for (let i = 0; i < 4; i++) { e.limb([[41 + i * .4, 41 + i * 6], [49, 38 + i * 6.3], [58, 42 + i * 5.6]], 1.3, 1, 'def', { round: 2 }); }
    // somebody lives in there
    for (const [x, y] of [[47, 47], [53, 46]]) { lamp(e, x, y, 2.4); e.stamp(x, y - 1, 'k\nk'); } for (const s of [-1, 1]) e.limb([[50 + s * 3, 54], [50 + s * 9, 57], [50 + s * 7, 62]], 1.4, .8, 'lmm', { round: 1 });
    // arms: one hauls, one reaches
    e.limb([[31, 36], [18, 41], [14, 52]], 5, 3.4, F, { round: 4, tex: 'folds', size: 5 }); claw(e, 14, 52, 1.9, 7, F, 'def', { n: 4, r: 1.5, spread: 1.3, curl: .5 });
    e.limb([[60, 36], [72, 42], [74, 54]], 4.6, 3, F, { round: 4 }); claw(e, 74, 54, 1.3, 12, F, 'def', { n: 5, r: 1.6, spread: 1.5, curl: .35 });
    // the face has been under for three hundred years
    e.form([[36, 16], [44, 8], [57, 9], [62, 18], [59, 28], [51, 33], [41, 29]], F, { round: 9 }); hole(e, 46, 18, 3.6, 4); hole(e, 56, 18, 3.4, 4); lamp(e, 46, 19, 1.5); lamp(e, 56, 19, 1.5);
    e.form([[44, 25], [52, 24], [59, 26], [58, 38], [51, 42], [45, 36]], 'kkl', { flat: true }); teeth(e, [[44, 25], [52, 25], [59, 26]], 0, 4, 2.4, 'def'); teeth(e, [[46, 36], [51, 41], [57, 37]], 0, -4, 2.2, 'def'); e.limb([[52, 36], [58, 41], [66, 38], [69, 32]], 1.9, .9, 'lmm', { round: 2 });
    // his hat he kept
    e.form([[27, 15], [38, 9], [42, 2], [54, 1], [60, 8], [68, 15], [56, 13], [46, 12], [36, 14]], C, { round: 6 });
    shells(e, [[33, 42, 3], [36, 49, 2.4], [30, 55, 2.6], [63, 53, 2.4], [41, 13, 2], [20, 42, 2.2]]); drip(e, [[50, 41, 6], [40, 67, 7], [60, 64, 6], [22, 44, 5]], 'bc', 1);
    return e.finish();
  } },
  // a hermit crab, and the largest shell it could find
  lodger: { colors: { base: pal('a:201430 b:502038 c:903040 d:d05848 e:f8a078 f:38304c g:706c80 h:b8b0a8 i:f0e8d0 k:08060e l:30102c m:f8e070 o:80f0e0 q:f8f8f8') }, draw() {
    const e = new Easel(92, 80), R = 'abcde', S = 'fghi';
    for (const [p, w] of [[[[34, 58], [14, 52], [6, 76]], 3], [[[38, 62], [22, 60], [19, 78]], 3], [[[54, 62], [60, 60], [57, 78]], 3], [[[58, 58], [72, 54], [71, 77]], 3]]) e.limb(p, w + 1, 1, R, { round: 3, tex: 'rings', size: 5 });
    e.form([[30, 54], [46, 48], [64, 54], [66, 64], [48, 70], [30, 64]], R, { round: 8, tex: 'rock', size: 6 });
    // the shell was a captain's
    e.form([[14, 40], [12, 22], [24, 7], [44, 3], [60, 10], [67, 24], [64, 38], [58, 46], [54, 56], [38, 58], [26, 52]], S, { round: 18 });
    e.limb([[26, 8], [32, 18], [28, 26], [35, 34]], .9, .6, 'f', { line: false }); e.limb([[32, 18], [40, 20]], .7, .5, 'f', { line: false });
    e.form([[36, 28], [43, 21], [51, 25], [51, 36], [42, 39]], 'kkl', { flat: true }); e.form([[56, 27], [62, 23], [66, 29], [64, 37], [57, 37]], 'kkl', { flat: true }); e.poly([[54, 38], [57, 46], [51, 46]], 'kkl', { flat: true });
    // and it looks out of his eyes
    for (const [x, y, X, Y] of [[44, 32, 49, 22], [61, 32, 69, 23]]) { e.limb([[x, y], [(x + X) / 2 + 2, y - 2], [X, Y]], 1.8, 1.5, 'bcd', { round: 2 }); lamp(e, X, Y - 1, 4, 'ooq'); e.stamp(X, Y - 3, 'k\nk\nk\nk'); }
    teeth(e, [[36, 50], [48, 53], [60, 48]], 0, 6, 3.2, 'ghi');
    // mouthparts, where his jaw should be
    for (let i = 0; i < 5; i++) e.limb([[42 + i * 4, 57], [44 + i * 4, 63], [42 + i * 4 + (i % 2) * 2, 69]], 1.4, .7, 'bcd', { round: 1 });
    const pinch = (x, y, s, up) => { e.form([[x - s * .5, y - s * .3], [x + s * .4, y - s * .6], [x + s, y], [x + s * .5, y + s * .6], [x - s * .5, y + s * .4]], R, { round: s * .5, tex: 'rock', size: 5 }); e.form([[x + s * .6, y - s * .5], [x + s * 1.3, y - s * (1.1 + up)], [x + s * 1.9, y - s * .5], [x + s * 1.4, y - s * .5], [x + s * .9, y]], R, { round: 4 }); e.form([[x + s * .6, y + s * .4], [x + s * 1.3, y + s * .5], [x + s * 1.9, y - s * .1], [x + s * 1.3, y + s * .05], [x + s * .8, y]], R, { round: 4 }); for (let i = 0; i < 3; i++) e.stamp(Math.round(x + s * (1.05 + i * .25)), Math.round(y - s * (.5 - i * .02)), 'i\ni'); };
    e.limb([[58, 58], [68, 62], [70, 52]], 4, 3, R, { round: 3 }); pinch(70, 48, 11, .3); e.limb([[34, 60], [26, 68], [34, 72]], 3.4, 2.6, R, { round: 3 }); pinch(37, 72, 6, .1);
    // a few of his medals
    for (const [x, y] of [[22, 30], [20, 38], [25, 44]]) { lamp(e, x, y, 2, 'cmq'); } drip(e, [[30, 53, 6], [57, 47, 5]], 'fg', 1);
    return e.finish();
  } },
  // the watch below: they tied themselves together so that nobody would be lost
  watchbelow: { colors: { base: pal('a:101830 b:243850 c:40607c d:7494a4 e:b4ccc4 f:f0f0dc g:30202c h:705040 i:b08858 j:e8cc90 k:06050c l:500c24 m:b02838 o:f8d060 q:f8f8f8') }, draw() {
    const e = new Easel(128, 118), F = 'abcde', C = 'ghij', rope = (p, r = 2.2) => e.limb(p, r, r, C, { round: 2, tex: 'bark', size: 4 });
    const head = (x, y, s, t, open) => { e.form([[x - s, y - s * .2], [x - s * .6, y - s], [x + s * .5, y - s * 1.05], [x + s, y - s * .2], [x + s * .7, y + s * .7], [x + t, y + s * .95], [x - s * .6, y + s * .7]], F, { round: s }); for (const u of [-.4, .42]) { hole(e, x + u * s, y - s * .12, s * .3, s * .32); lamp(e, x + u * s, y - s * .06, s * .13, 'oq'); } e.form([[x - s * .45, y + s * .35], [x + s * .1, y + s * .28], [x + s * .6, y + s * .35], [x + s * .45 + t, y + s * open], [x + t, y + s * (open + .25)], [x - s * .25 + t, y + s * open]], 'kkl', { flat: true }); teeth(e, [[x - s * .42, y + s * .36], [x + s * .1, y + s * .32], [x + s * .58, y + s * .38]], 0, s * .34, 2.3, 'def'); teeth(e, [[x - s * .2 + t, y + s * open], [x + t, y + s * (open + .2)], [x + s * .42 + t, y + s * open]], 0, -s * .28, 2.1, 'def'); };
    const arm = (p, a, r = 4.6, n = 11) => { e.limb(p, r, r * .6, F, { round: 4, tex: 'folds', size: 6 }); const q = p[p.length - 1]; claw(e, q[0], q[1], a, n, F, 'def', { n: 5, r: 1.5, spread: 1.5, curl: .4 }); };
    // the one at the back is still climbing
    arm([[30, 44], [14, 30], [18, 12]], -1.2, 4.4); arm([[44, 40], [50, 20], [66, 8]], -.6, 4);
    // legs: more than they need, and not enough that work
    for (const [p, r] of [[[[32, 82], [18, 96], [12, 112]], 6], [[[50, 88], [46, 102], [38, 114]], 6], [[[70, 88], [76, 102], [72, 114]], 6], [[[86, 80], [98, 94], [96, 112]], 6]]) { e.limb(p, r, 3.6, 'ghi', { round: 5, tex: 'folds', size: 5 }); const q = p[2]; e.form([[q[0] - 6, q[1] - 2], [q[0] + 3, q[1] - 3], [q[0] + 10, q[1] + 3], [q[0] - 6, q[1] + 4]], F, { round: 3 }); }
    // three bodies, run together where the ropes held
    e.form([[20, 52], [30, 36], [48, 34], [58, 48], [54, 78], [36, 90], [20, 78]], C, { round: 14, tex: 'folds', size: 8 }); e.form([[70, 44], [88, 38], [102, 50], [102, 74], [88, 92], [70, 86], [62, 64]], C, { round: 14, tex: 'folds', size: 8 });
    e.form([[40, 50], [56, 40], [74, 42], [84, 56], [82, 82], [68, 98], [50, 96], [38, 76]], F, { round: 17, tex: 'folds', size: 9 });
    // opened by something, a long time ago, and never closed
    e.form([[52, 62], [62, 56], [74, 62], [75, 78], [64, 88], [53, 80]], 'kkl', { flat: true }); for (let i = 0; i < 5; i++) for (const s of [0, 1]) e.limb([[s ? 77 : 50, 62 + i * 5], [s ? 71 : 56, 59 + i * 5.2], [s ? 66 : 61, 62 + i * 5]], 1.5, .9, 'def', { round: 2 }); for (const [x, y, r] of [[63, 70, 3], [60, 78, 2], [67, 79, 2.2]]) { lamp(e, x, y, r, 'ooq'); e.stamp(x, y - 1, 'k\nk'); }
    // the ropes
    rope([[16, 60], [40, 70], [64, 52], [88, 62], [104, 56]]); rope([[18, 78], [44, 84], [64, 94], [90, 80], [104, 72]]); rope([[46, 42], [58, 52], [80, 92]], 1.9); rope([[30, 40], [36, 62], [28, 88]], 1.9); for (const [x, y] of [[40, 70], [88, 62], [64, 94]]) e.form([[x - 4, y - 3], [x + 4, y - 4], [x + 5, y + 3], [x - 3, y + 4]], C, { round: 3, tex: 'bark', size: 3 });
    // heads: one hangs, one shouts, one is looking at you
    head(36, 40, 10.5, -3, 1.15); head(95, 46, 10.5, 3, 1.25); head(65, 30, 14, 1, 1.35);
    e.form([[46, 24], [54, 17], [58, 10], [72, 9], [78, 17], [86, 24], [72, 21], [58, 21]], C, { round: 5 }); e.form([[62, 12], [68, 12], [68, 17], [62, 17]], 'joq', { glow: true, round: 2 });
    // the hands in front, still hauling on a line that goes nowhere
    arm([[28, 62], [34, 82], [56, 82]], .2, 4.6, 9); arm([[98, 62], [112, 72], [108, 90]], 1.9, 5.4, 13); arm([[84, 76], [104, 84], [118, 76]], -.4, 4.2, 9); rope([[100, 90], [114, 98], [122, 88], [127, 96]], 1.7);
    shells(e, [[26, 58, 3.4], [24, 66, 2.6], [32, 78, 3], [80, 70, 3], [92, 84, 3.2], [98, 66, 2.6], [46, 92, 2.8], [44, 56, 2.6], [56, 22, 2]]); drip(e, [[66, 50, 7], [95, 60, 6], [60, 95, 9], [36, 54, 6]], 'lm', 1.1);
    return e.finish();
  } },
  // three hundred years of tide, kept standing behind one door
  heldsea: { colors: { base: pal('a:080c28 b:102c50 c:1c5478 d:3890a0 e:80d0c0 f:e8f8e0 g:20182c h:6c6070 i:b8b0a8 k:04040a l:400c28 m:a82c40 n:f07850 o:f8e070 q:f8f8f8') }, draw() {
    const e = new Easel(128, 120), W = 'abcde', B = 'ghif';
    // the wave stands up behind it
    e.form([[2, 119], [4, 84], [1, 52], [10, 22], [32, 4], [62, 1], [86, 8], [96, 22], [84, 20], [88, 34], [74, 30], [60, 40], [56, 70], [70, 100], [92, 112], [122, 112], [126, 119]], W, { round: 26, tex: 'folds', size: 13 });
    for (const p of [[[6, 96], [14, 58], [30, 26], [60, 12], [84, 14]], [[14, 112], [22, 72], [36, 40], [58, 24]], [[30, 116], [34, 86], [44, 56]]]) e.limb(p, 1, .7, 'de', { line: false });
    // who is in it
    const face = (x, y, s, t) => { e.form([[x - s, y - s * .6], [x, y - s * 1.2], [x + s, y - s * .6], [x + s * .7, y + s * .7], [x + t, y + s * 1.6], [x - s * .7, y + s * .7]], 'bcde', { round: s }); for (const u of [-.42, .42]) hole(e, x + u * s, y - s * .25, s * .27, s * .36); e.form([[x - s * .28, y + s * .5], [x + s * .3, y + s * .48], [x + t * .5 + s * .2, y + s * 1.25], [x + t * .5 - s * .2, y + s * 1.25]], 'kk', { flat: true, line: false }); };
    face(20, 62, 7, -2); face(34, 90, 7.5, 2); face(16, 90, 6, 1); face(28, 34, 6, 3); face(48, 108, 6, -2);
    for (const [x, y, a] of [[12, 44, -1.9], [44, 78, -.9], [26, 110, -1.5], [60, 92, -.7]]) claw(e, x, y, a, 9, 'bcde', 'def', { n: 5, r: 1.2, spread: 1.4, curl: .3 });
    // the head that it made out of a ship: timbers for a jaw, and the keel for a brow
    e.form([[50, 40], [62, 26], [82, 20], [104, 26], [120, 38], [126, 50], [112, 56], [92, 54], [74, 60], [58, 62]], W, { round: 15, tex: 'scales', size: 7 });
    e.limb([[54, 34], [76, 18], [104, 22], [124, 42]], 4, 2.6, B, { round: 4, tex: 'bark', size: 5 }); for (const [x, y, X, Y] of [[66, 25, 60, 10], [80, 20, 78, 4], [95, 21, 98, 8]]) e.limb([[x, y], [X, Y]], 2.6, 1, B, { round: 3, tex: 'bark', size: 4 });
    // open, all the way down
    e.form([[62, 60], [76, 56], [96, 52], [124, 51], [122, 66], [116, 88], [98, 100], [78, 96], [64, 80]], 'kkl', { flat: true });
    e.form([[70, 66], [84, 62], [98, 66], [102, 78], [92, 88], [78, 86]], 'llm', { round: 7, tex: 'rings', size: 4 }); e.form([[78, 70], [87, 67], [95, 72], [94, 80], [85, 83], [78, 78]], 'noq', { glow: true, round: 6, line: false }); e.stamp(86, 69, 'k\nk\nk\nk\nk\nk\nk\nk\nk\nk\nk'); e.stamp(81, 74, 'kkkkkkkkkkkk');
    e.form([[58, 66], [64, 84], [80, 98], [100, 100], [118, 86], [126, 74], [122, 94], [106, 110], [82, 111], [62, 98], [52, 80]], W, { round: 9, tex: 'scales', size: 6 }); e.limb([[56, 82], [72, 102], [98, 106], [124, 82]], 2.6, 2, B, { round: 3, tex: 'bark', size: 5 });
    teeth(e, [[64, 61], [80, 56], [100, 53], [124, 52]], 0, 13, 5.2, B); teeth(e, [[66, 83], [82, 96], [100, 98], [120, 84]], 0, -12, 5, B);
    // eyes, in the order they drowned
    for (const [x, y, r] of [[86, 37, 6.4], [102, 40, 4.4], [70, 42, 4], [113, 45, 2.8]]) { hole(e, x, y, r + 1.6, r + 1); e.form([[x - r, y], [x, y - r * .85], [x + r, y], [x, y + r * .85]], 'noq', { glow: true, round: r * .8, line: false }); e.stamp(Math.round(x), Math.round(y - r * .6), Array(Math.max(2, Math.round(r * 1.2))).fill('k').join('\n')); }
    shells(e, [[62, 46, 3], [76, 27, 2.6], [110, 32, 2.4], [60, 90, 3], [112, 100, 3]], 'hif'); drip(e, [[84, 96, 10], [104, 98, 8], [72, 60, 9], [112, 54, 10]], 'de', 1.1);
    for (const [x, y] of [[92, 10], [100, 14], [88, 4], [104, 4], [110, 16], [118, 26]]) e.stamp(x, y, 'f'); return e.finish();
  } },
};
