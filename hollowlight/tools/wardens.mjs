// The three that wait halfway through the old dungeons. tools/draw-monsters.mjs adds them to js/art/creatures.js.
import { Easel } from './easel.mjs';
import { pal, teeth, claw, skull, eye, drip, around } from './beasts.mjs';
const A = 'abcde', B = 'fghi', C = 'lmno', { sin, cos } = Math;
export const wardens = {
  // Cinder Cave: the shift never ended
  foreman: { colors: { base: pal('a:281830 b:584450 c:907468 d:c8b090 e:f8f0d0 f:181428 g:383448 h:605c70 i:a0a0a8 l:481020 m:b03020 n:f08828 o:f8e070 q:f8f8c8') }, draw() {
    const e = new Easel(104, 104);
    // legs wrapped in rags, and a coat of coal dust
    for (const s of [-1, 1]) { e.limb([[48 + s * 9, 70], [48 + s * 15, 84], [48 + s * 14, 98]], 6, 4, B, { round: 4, tex: 'folds', size: 4 }); e.form([[48 + s * 14 - 8, 103], [48 + s * 14 - 7, 96], [48 + s * 14 + 6, 95], [48 + s * 14 + 9, 103]], 'fgh', { round: 3 }); }
    e.form([[26, 46], [36, 34], [60, 34], [72, 46], [70, 68], [74, 84], [58, 80], [48, 88], [38, 80], [22, 84], [28, 66]], B, { round: 13, tex: 'rock', size: 6 });
    // the furnace he swallowed
    e.form([[38, 50], [48, 46], [60, 50], [61, 66], [50, 73], [38, 66]], 'lmnoq', { glow: true, round: 10, dither: .3 }); for (let i = 0; i < 4; i++) e.limb([[35, 50 + i * 5.4], [48, 47 + i * 6], [63, 51 + i * 5.2]], 1.9, 1.3, 'bcde', { round: 2 }); e.limb([[48, 44], [49, 72]], 1.8, 1.5, 'bcd', { round: 2 });
    // the long arm and the pick that grew into it
    e.limb([[68, 44], [84, 48], [88, 30]], 6, 3.6, B, { round: 4, tex: 'rock', size: 5 }); e.limb([[78, 52], [86, 36], [92, 20], [95, 10]], 2.2, 2, 'bcd', { round: 2, tex: 'bark', size: 3 });
    e.form([[66, 16], [78, 6], [92, 2], [102, 9], [103, 24], [97, 13], [84, 10], [75, 13]], 'ghii', { round: 4 }); claw(e, 88, 31, 2.6, 9, 'bcde', 'hi', { n: 4, r: 1.6, spread: 1.6, curl: .9 });
    e.limb([[29, 46], [14, 56], [14, 74]], 6, 3.6, B, { round: 4, tex: 'rock', size: 5 }); claw(e, 14, 76, 1.6, 16, 'bcde', 'hi', { n: 5, r: 1.8, spread: 1.5, curl: .2 });
    // a lantern on a chain that nobody lit, except it is lit
    e.limb([[30, 50], [24, 58], [27, 68]], .8, .8, 'i', { line: false }); e.form([[22, 69], [32, 69], [33, 80], [21, 80]], 'lmno', { glow: true, round: 5 }); e.limb([[20, 69], [34, 69]], 1.2, 1.2, 'gh', { round: 1 }).limb([[20, 81], [34, 81]], 1.2, 1.2, 'gh', { round: 1 });
    // skull, helmet, and candles all melted into one
    e.limb([[48, 38], [49, 30]], 4.5, 4, 'abcd', { round: 3, tex: 'rings', size: 3 }); skull(e, 49, 21, 12, A, { jaw: .38, glow: 'o' });
    e.form([[34, 17], [38, 7], [49, 3], [61, 7], [65, 17], [50, 13]], 'fghi', { round: 7 }); e.limb([[33, 17], [49, 13], [66, 17]], 1.6, 1.6, 'ghi', { round: 2 });
    for (const [x, y, h] of [[42, 7, 7], [50, 5, 5], [58, 8, 8]]) { e.limb([[x, y], [x, y - h * .6]], 2, 1.8, 'cde', { round: 2 }); e.stamp(x - 1, Math.max(0, y - h - 2), '.o.\nooo\nnon\n.n.'); }
    drip(e, [[40, 9, 9], [45, 8, 6], [56, 9, 10], [61, 11, 7]], 'cde', 1.2);
    for (const [x, y] of [[8, 98], [84, 96], [94, 100], [74, 101]]) e.poly([[x - 5, y + 4], [x - 2, y - 3], [x + 4, y - 2], [x + 5, y + 4]], 'fgh', { round: 2 });
    return e.finish();
  } },
  // Fern Hollow: it knows one song, and wants to hear how it ends
  chorister: { colors: { base: pal('a:182030 b:304858 c:608080 d:a8c0a8 e:f0f8e0 f:182818 g:305028 h:609038 i:b0d060 l:401028 m:902840 n:d86068 o:f8c0a8 q:f8f080') }, draw() {
    const e = new Easel(108, 116);
    // a robe of wet leaves
    e.form([[40, 58], [54, 50], [70, 58], [82, 84], [98, 112], [74, 108], [58, 115], [40, 109], [12, 113], [28, 84]], B, { round: 16, tex: 'scales', size: 9 });
    for (let i = 0; i < 9; i++) { const x = 20 + i * 8.6, y = 99 + sin(i * 2.1) * 5; e.form([[x - 5, y - 3], [x, y - 8], [x + 5, y - 2], [x + 1, y + 9]], 'ghi', { round: 4 }); }
    // wings that are only ribs and moss
    for (const s of [-1, 1]) { const X = 55; for (const [dx, dy, l] of [[46, 14, 1], [50, 32, .8], [44, 50, .7]]) { e.limb([[X + s * 12, 56], [X + s * dx * .6, dy + 12], [X + s * dx, dy]], 2.8, .8, A, { round: 2 }); for (let i = 1; i < 5; i++) { const t = i / 5, x = X + s * (12 + (dx - 12) * t), y = 54 + (dy - 54) * t; e.limb([[x, y], [x + s * 3, y + 9 * l]], 1.6, .5, 'gh', { round: 1 }); } } }
    // the throat: far too long, and every hole in it is singing
    e.form([[43, 66], [45, 44], [49, 26], [60, 24], [65, 44], [68, 66], [56, 76]], A, { round: 10, tex: 'rings', size: 5 });
    for (const [x, y, r] of [[52, 34, 3.4], [60, 42, 3.8], [50, 48, 4], [60, 56, 4.2], [51, 64, 4.4]]) { e.form([[x - r, y], [x, y - r * 1.1], [x + r, y], [x, y + r * 1.2]], 'kll', { flat: true }); teeth(e, [[x - r, y - 1], [x, y - r], [x + r, y - 1]], 0, 3, 1.8, 'de'); }
    // folded hands, as it was taught
    for (const s of [-1, 1]) { e.limb([[56 + s * 13, 62], [56 + s * 24, 78], [56 + s * 5, 84]], 3.6, 2, A, { round: 3 }); claw(e, 56 + s * 4, 84, s < 0 ? -.9 : -2.2, 13, 'bcde', 'de', { n: 4, r: 1.5, spread: .7, curl: .3 }); }
    // a bird's skull, worn the way you would wear a hat
    e.form([[40, 18], [45, 7], [58, 3], [70, 8], [73, 19], [66, 29], [50, 30]], 'bcdee', { round: 10 }); e.form([[62, 16], [76, 15], [92, 22], [103, 33], [88, 31], [74, 29], [64, 27]], 'cdee', { round: 6 }); e.limb([[68, 25], [82, 26], [96, 31]], .6, .6, 'a', { line: false });
    e.form([[62, 30], [76, 32], [88, 36], [76, 38], [62, 36]], 'bcd', { round: 3 }); teeth(e, [[66, 31], [76, 32], [86, 34]], 0, 3, 2.2, 'de');
    e.form([[48, 16], [54, 11], [61, 15], [59, 22], [51, 23]], 'kka', { flat: true }); e.stamp(53, 15, '.qq.\nqqqq\n.qq.'); e.stamp(74, 20, 'kkk');
    for (const p of [[[46, 8], [36, 4], [28, 8]], [[50, 5], [44, 0], [34, 0]], [[43, 13], [32, 14], [26, 20]]]) e.limb(p, 1.8, .6, 'ghi', { round: 2 });
    drip(e, [[52, 52, 8], [61, 61, 9], [52, 69, 8]], 'mn', .9);
    return e.finish();
  } },
  // Saltmere: he is still looking for the way up
  oldkeeper: { colors: { base: pal('a:182038 b:304868 c:587c90 d:98b8b0 e:e0f0d8 f:302028 g:684038 h:a87848 i:e8c888 l:703018 m:d07020 n:f8c848 o:f8f0a8 q:f8f8f0') }, draw() {
    const e = new Easel(108, 116);
    // oilskins, years under water
    e.form([[34, 48], [44, 36], [64, 36], [76, 48], [78, 72], [88, 100], [84, 114], [62, 108], [54, 115], [42, 109], [20, 114], [20, 98], [32, 72]], A, { round: 15, tex: 'folds', size: 9 });
    e.limb([[54, 40], [56, 74], [54, 108]], .9, .9, 'a', { line: false }); for (const y of [52, 64, 76]) e.stamp(58, y, 'hi\ngh');
    // barnacles have moved in
    for (const [x, y, r] of [[36, 56, 4], [30, 82, 5], [40, 94, 4], [72, 88, 5], [70, 62, 4], [78, 102, 4], [28, 104, 4], [46, 80, 3]]) { e.form([[x - r, y + r * .6], [x - r * .5, y - r], [x + r * .5, y - r], [x + r, y + r * .6]], 'cde', { round: 3 }); e.stamp(Math.round(x) - 1, Math.round(y - r * .5) - 1, 'kkk\nkak'); }
    // the arm with the crank, and the arm that reaches
    e.limb([[38, 46], [20, 54], [12, 38]], 6.5, 3.6, A, { round: 5, tex: 'folds', size: 5 }); e.limb([[6, 52], [12, 30], [14, 8]], 2.3, 2.1, B, { round: 2, tex: 'bark', size: 3 }); e.limb([[14, 9], [26, 8]], 2.4, 2.2, B, { round: 2 }); e.limb([[26, 9], [27, 18]], 2.4, 2.4, 'ghi', { round: 2 }); claw(e, 12, 37, -1, 9, 'bcde', 'de', { n: 4, r: 1.7, spread: 1.6, curl: .9 });
    e.limb([[72, 46], [90, 54], [96, 72]], 6.5, 3.4, A, { round: 5, tex: 'folds', size: 5 }); claw(e, 96, 74, 1.4, 18, 'bcde', 'hi', { n: 5, r: 1.9, spread: 1.5, curl: -.2 });
    // where the head should be, the lamp
    e.form([[44, 40], [47, 32], [61, 32], [65, 40]], 'fghi', { round: 3 }); for (const y of [33, 9]) e.limb([[40, y], [54, y + 2], [68, y]], 2.2, 2.2, 'fghi', { round: 2 });
    e.form([[42, 11], [66, 11], [68, 31], [54, 34], [40, 31]], 'lmnoq', { glow: true, round: 11, dither: .3 });
    for (const x of [41, 48, 60, 67]) e.limb([[x, 10], [x + (x < 54 ? -1 : 1), 32]], 1.1, 1.1, 'fgh', { round: 1 });
    e.form([[38, 9], [46, 3], [54, 0], [62, 3], [70, 9], [54, 11]], 'fghi', { round: 5 });
    // and the eyes of whoever is inside it
    for (const x of [50, 59]) { e.form([[x - 3, 20], [x, 16], [x + 3, 20], [x, 24]], 'kk', { flat: true, line: false }); } e.form([[49, 27], [54, 25], [60, 27], [57, 32], [52, 32]], 'kk', { flat: true, line: false }); teeth(e, [[49, 27], [54, 25], [60, 27]], 0, 3, 2, 'oq');
    // beard of weed
    for (let i = 0; i < 7; i++) e.limb([[43 + i * 3.8, 36], [41 + i * 4.3 + sin(i) * 2, 46], [43 + i * 4 + cos(i * 2) * 3, 54 + (i % 3) * 5]], 2, .6, 'abc', { round: 2 });
    drip(e, [[26, 60, 8], [92, 60, 8], [34, 100, 8]], 'de', 1);
    return e.finish();
  } },
};
