// The two that guard the middle floors of the foundry and the Conclave. tools/draw-monsters.mjs adds them to js/art/creatures.js.
import { Easel } from './easel.mjs';
import { pal, teeth, claw, eye, drip } from './beasts.mjs';
const A = 'abcde', B = 'fghi', { sin, cos, PI } = Math;
export const masters = {
  // the Old Foundry: he wanted to cast one perfect bell, and there was not enough metal
  founder: { colors: { base: pal('a:201828 b:483848 c:786468 d:b09888 e:e8d8b8 f:281820 g:604030 h:a87040 i:e0b068 k:080408 l:601018 m:c03818 n:f08828 o:f8d858 q:f8f8c8') }, draw() {
    const e = new Easel(116, 118);
    // chains from nowhere
    for (const [x, y0] of [[20, 44], [96, 40]]) for (let y = 0; y < y0; y += 6) { e.form([[x - 2, y], [x + 2, y], [x + 2, y + 5], [x - 2, y + 5]], 'abcd', { round: 1 }); e.stamp(x - 1, y + 2, 'kk'); }
    // arms: hooks went in at the shoulder and came out as hands
    e.limb([[36, 50], [18, 48], [13, 66], [18, 82]], 6, 3.4, A, { round: 4, tex: 'rings', size: 4 }); claw(e, 18, 84, 1.7, 16, 'bcde', 'de', { n: 5, r: 1.9, spread: 1.6, curl: .3 });
    e.limb([[74, 50], [96, 44], [103, 60]], 6, 3.4, A, { round: 4, tex: 'rings', size: 4 }); e.limb([[92, 78], [102, 62], [110, 42]], 2, 2, 'bcd', { round: 2 }); claw(e, 103, 60, 2.7, 8, 'bcde', 'de', { n: 4, r: 1.6, spread: 1.7, curl: .9 });
    e.form([[78, 76], [100, 78], [98, 90], [90, 95], [81, 90]], 'abcd', { round: 6 }); e.form([[79, 76], [89, 73], [100, 77], [89, 80]], 'mnoq', { glow: true, round: 4 }); drip(e, [[80, 80, 14], [86, 92, 12], [98, 82, 9]], 'no', 1.5);
    // the body is the bell
    e.form([[38, 42], [46, 36], [66, 36], [74, 42], [78, 66], [82, 88], [94, 108], [78, 113], [56, 115], [34, 113], [18, 108], [30, 88], [34, 66]], B, { round: 20, tex: 'rock', size: 9 });
    for (const [y, w] of [[50, 20], [91, 28]]) { e.limb([[56 - w, y], [56, y + 4], [56 + w, y]], 1.6, 1.6, 'ghi', { round: 2 }); e.limb([[56 - w, y + 3], [56, y + 7], [56 + w, y + 3]], .6, .6, 'f', { line: false }); }
    // faces pressed into the metal from the inside
    for (const [x, y, s] of [[40, 66, 6], [70, 74, 6.5], [44, 84, 5]]) { e.form([[x - s * .8, y - s], [x + s * .7, y - s], [x + s * .9, y + s * .3], [x, y + s * 1.5], [x - s * .9, y + s * .3]], 'fghi', { round: 5, lift: .15 }); e.stamp(Math.round(x - 4), Math.round(y - 2), 'kk..kk\nkk..kk'); e.form([[x - 2.5, y + 3], [x + 2.5, y + 3], [x + 2, y + 8], [x - 2, y + 8]], 'kk', { flat: true, line: false }); }
    // the crack, and what is still liquid in there
    e.form([[56, 52], [60, 62], [55, 70], [62, 80], [57, 92], [60, 104], [52, 92], [55, 80], [50, 70], [54, 62]], 'lmnoq', { glow: true, round: 3 });
    // the mouth of the bell has teeth
    e.form([[22, 107], [56, 104], [90, 107], [76, 114], [56, 117], [36, 114]], 'kkl', { flat: true }); teeth(e, [[24, 107], [56, 105], [88, 107]], 0, 7, 4.4, 'bde'); teeth(e, [[36, 114], [56, 117], [76, 114]], 0, -5, 4, 'bde');
    // he poured the last of it over himself
    e.limb([[56, 40], [56, 32]], 6, 5, A, { round: 4, tex: 'rings', size: 3 });
    e.form([[43, 18], [47, 8], [56, 4], [66, 8], [70, 18], [68, 28], [62, 38], [51, 38], [45, 28]], A, { round: 12 });
    e.form([[41, 16], [45, 5], [56, 1], [68, 5], [72, 17], [69, 24], [65, 16], [60, 13], [57, 22], [53, 14], [48, 15], [46, 25]], 'lmnoq', { glow: true, round: 7 });
    for (const x of [51, 62]) { e.form([[x - 4, 21], [x, 17], [x + 4, 21], [x, 25]], 'kk', { flat: true }); e.stamp(x - 1, 20, 'oo\nqo'); }
    e.form([[49, 29], [56, 27], [64, 29], [63, 37], [57, 41], [50, 37]], 'kkl', { flat: true }); teeth(e, [[49, 29], [56, 28], [64, 29]], 0, 4, 2.4, 'de'); teeth(e, [[51, 37], [57, 40], [62, 37]], 0, -3, 2.2, 'de');
    drip(e, [[45, 24, 12], [51, 24, 9], [62, 24, 11], [69, 23, 16], [57, 40, 10]], 'no', 1.3);
    return e.finish();
  } },
  // the Conclave: it has been watching since the first examination, and nobody has told it to stop
  invigilator: { colors: { base: pal('a:181428 b:302850 c:504880 d:8078a8 e:b8b0d0 f:403038 g:887068 h:c8b098 i:f0e8d0 k:080410 l:481028 m:a02040 n:e86860 o:f8e080 q:f8f8f8') }, draw() {
    const e = new Easel(118, 118);
    // six arms, each marking somebody down
    const arms = [[[40, 48], [20, 36], [12, 16]], [[38, 56], [14, 58], [5, 42]], [[40, 64], [18, 80], [8, 76]], [[76, 48], [96, 36], [104, 16]], [[78, 56], [102, 58], [112, 42]], [[76, 64], [98, 80], [109, 76]]];
    arms.forEach((a, i) => { e.limb(a, 4.2, 2, 'abcd', { round: 3, tex: 'folds', size: 4 }); const [x, y] = a[2], up = i % 3 < 2, s = i < 3 ? -1 : 1; claw(e, x, y, up ? -PI / 2 + s * .2 : PI / 2 - s * .4, 13, 'fghi', 'hi', { n: 4, r: 1.5, spread: 1.3, curl: .4 }); });
    for (const [x, y, s] of [[104, 14, 1], [5, 40, -1]]) { e.limb([[x - s * 7, y + 8], [x + s * 4, y - 12]], 1.1, .5, 'mn', { round: 1 }); }
    e.form([[2, 78], [18, 74], [21, 90], [5, 95]], 'hii', { round: 2 }); e.form([[99, 76], [115, 79], [111, 96], [96, 91]], 'hii', { round: 2 }); for (let i = 0; i < 4; i++) { e.limb([[7, 82 + i * 3], [17, 80 + i * 3]], .5, .5, 'g', { line: false }); e.limb([[101, 80 + i * 3], [110, 82 + i * 3]], .5, .5, 'm', { line: false }); }
    // the gown
    e.form([[42, 42], [50, 36], [68, 36], [76, 42], [80, 66], [90, 92], [100, 116], [82, 110], [72, 117], [59, 110], [46, 117], [36, 110], [18, 116], [28, 92], [38, 66]], A, { round: 18, tex: 'folds', size: 8 });
    // it misses nothing
    for (const [x, y, r] of [[59, 56, 7], [46, 68, 5], [73, 70, 5.5], [58, 80, 6], [41, 88, 5], [77, 90, 5], [58, 100, 4.6], [30, 102, 3.6], [89, 104, 3.6]]) { e.form([[x - r * 1.35, y], [x - r * .4, y - r * .85], [x + r * .5, y - r * .85], [x + r * 1.35, y], [x + r * .4, y + r * .8], [x - r * .5, y + r * .8]], 'hiq', { round: 4 }); e.form([[x - r * .5, y], [x, y - r * .6], [x + r * .5, y], [x, y + r * .6]], 'mm', { flat: true, line: false }); e.stamp(Math.round(x) - 1, Math.round(y) - 1, 'kk\nkk'); e.limb([[x - r * 1.3, y - 1], [x, y - r], [x + r * 1.3, y - 1]], .8, .8, 'a', { line: false }); }
    drip(e, [[57, 61, 10], [72, 74, 8], [45, 72, 9]], 'mn', .9);
    // a collar of stairs, and a face stretched over something round
    e.form([[38, 46], [44, 37], [59, 42], [74, 37], [80, 46], [66, 50], [59, 47], [52, 50]], 'ghii', { round: 4 });
    e.form([[43, 20], [47, 9], [59, 5], [71, 9], [75, 20], [72, 32], [64, 42], [54, 42], [46, 32]], 'fghi', { round: 14 });
    // where eyes used to be, two clock faces
    for (const [x, t] of [[51, 2.4], [67, -.6]]) { e.form([[x - 6, 20], [x - 4, 15], [x, 13], [x + 4, 15], [x + 6, 20], [x + 4, 25], [x, 27], [x - 4, 25]], 'kk', { flat: true }); e.form([[x - 4, 20], [x - 3, 17], [x, 16], [x + 3, 17], [x + 4, 20], [x + 3, 23], [x, 24], [x - 3, 23]], 'ooq', { glow: true, round: 3, line: false }); e.limb([[x, 20], [x + cos(t) * 4, 20 + sin(t) * 4]], .6, .6, 'k', { line: false }); e.limb([[x, 20], [x, 17]], .6, .6, 'k', { line: false }); }
    // no talking
    e.limb([[47, 33], [53, 36], [59, 34], [65, 36], [71, 33]], 1.6, 1.6, 'kl', { line: false }); for (let i = 0; i < 7; i++) e.limb([[48.5 + i * 3.6, 30.5], [48 + i * 3.6, 38.5]], .7, .7, 'kk', { line: false });
    // the cap
    e.form([[45, 11], [48, 4], [59, 1], [70, 4], [73, 11], [59, 9]], A, { round: 5 }); e.form([[32, 7], [59, 0], [86, 7], [59, 14]], 'abcd', { round: 4 }); e.limb([[59, 6], [80, 9], [83, 24]], .8, .8, 'mn', { line: false }); e.form([[80, 24], [86, 24], [87, 34], [79, 34]], 'mn', { round: 2 });
    return e.finish();
  } },
};
