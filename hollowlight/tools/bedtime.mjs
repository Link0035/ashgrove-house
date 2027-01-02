// What lives in a giant's nightmare: everything that was ever in a bedroom with the light off.
import { Easel } from './easel.mjs';
import { pal, teeth, claw, drip, both } from './beasts.mjs';
const { sin, cos, PI } = Math, A = 'abcde', B = 'fghi', C = 'lmno';
const hole = (e, x, y, rx, ry, l = 'kk') => e.form([[x - rx, y], [x, y - ry], [x + rx, y], [x, y + ry]], l, { flat: true, line: false });
const lamp = (e, x, y, r, l = 'noq') => e.form([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], l, { glow: true, round: r, line: false });
const ball = (e, x, y, rx, ry, l, o) => e.form([[x - rx, y], [x - rx * .7, y - ry * .7], [x, y - ry], [x + rx * .7, y - ry * .7], [x + rx, y], [x + rx * .7, y + ry * .7], [x, y + ry], [x - rx * .7, y + ry * .7]], l, { round: Math.min(rx, ry) * .9, ...o });
const stitch = (e, pts, l = 'a') => { for (const [x, y] of pts) { e.limb([[x - 3, y - 1], [x + 3, y + 1]], .8, .8, l, { line: false }); } };

export const bedtime = {
  // ---- it was only a sheet on a chair, until it stood up
  bedsheet: { colors: { base: pal('a:403858 b:706890 c:a8a0c0 d:d8d0e0 e:f8f8f8 f:280818 g:702038 h:b84858 i:f09898 l:201828 m:483848 n:886878 o:c8a8a8 q:f8e878') }, draw() {
    const e = new Easel(96, 112);
    // feet: too many, and not all of them pairs
    for (const [x, a] of [[24, 1.7], [40, 1.6], [56, 1.5], [72, 1.4]]) { e.limb([[x, 88], [x + (x - 48) * .1, 102]], 2.6, 1.8, C, { round: 2 }); claw(e, x + (x - 48) * .1, 102, a, 8, 'lmno', 'oe', { n: 4, r: 1.2, spread: 1.7, curl: 0 }); }
    for (const [p, a] of [[[[28, 46], [8, 40], [8, 18]], -1.5], [[[68, 46], [88, 52], [88, 74]], 1.6]]) { e.limb(p, 9, 6, A, { round: 6, tex: 'folds', size: 7 }); claw(e, p[2][0], p[2][1], a, 19, C, 'oe', { n: 5, r: 1.5, spread: 1.3, curl: .3 }); }
    e.form([[48, 4], [66, 12], [72, 32], [78, 60], [88, 94], [76, 90], [68, 98], [58, 91], [48, 99], [38, 91], [28, 98], [20, 90], [8, 94], [18, 60], [24, 32], [30, 12]], A, { round: 18, tex: 'folds', size: 11 });
    // somebody cut holes in it. They did not stop at two
    for (const [x, y, rx, ry] of [[38, 26, 6.4, 8], [59, 25, 6.4, 8.6], [48, 13, 2.6, 3.2], [68, 42, 2.8, 3.6], [29, 44, 2.6, 3.4]]) { hole(e, x, y, rx, ry, 'kkf'); lamp(e, x + .5, y + 1, Math.min(rx, ry) * .36, 'hiq'); }
    e.form([[32, 46], [48, 40], [65, 46], [62, 70], [48, 80], [35, 70]], 'kkf', { flat: true }); e.form([[40, 68], [48, 63], [57, 68], [54, 76], [48, 79], [42, 76]], B, { round: 5 });
    teeth(e, [[33, 47], [48, 41], [64, 47]], 0, 8, 3.8, 'noe'); teeth(e, [[37, 71], [48, 79], [60, 71]], 0, -7, 3.8, 'noe');
    // and inside the mouth, fingers, holding it open
    claw(e, 34, 60, .1, 9, 'lmno', 'oe', { n: 4, r: 1.1, spread: .9, curl: .3 }); claw(e, 63, 60, PI - .1, 9, 'lmno', 'oe', { n: 4, r: 1.1, spread: .9, curl: -.3 });
    drip(e, [[42, 76, 9], [54, 76, 11], [38, 33, 9], [60, 33, 12]], 'ghi', 1.2); return e.finish();
  } },
  // ---- she has been waiting for somebody to play with
  chinadoll: { colors: { base: pal('a:584060 b:a890a8 c:e0c8d0 d:f8e8e0 e:f8f8f8 f:401020 g:802040 h:c84868 i:f098a8 l:281020 m:603028 n:a86038 o:e0a868 q:a8f0f0') }, draw() {
    const e = new Easel(104, 116);
    // arms like a spider's, jointed with wire
    for (const [p, a] of [[[[40, 62], [16, 48], [6, 72]], 1.4], [[[64, 62], [88, 48], [98, 72]], 1.7], [[[40, 68], [20, 76], [16, 100]], 1.5], [[[64, 68], [84, 76], [88, 100]], 1.6], [[[62, 58], [84, 30], [90, 14]], -1.3]]) { e.limb(p.slice(0, 2), 3.4, 2.6, A, { round: 3 }); e.limb(p.slice(1), 2.8, 2, A, { round: 2 }); ball(e, ...p[1], 3.6, 3.6, C); claw(e, ...p[2], a, 11, 'bcde', 'de', { n: 5, r: 1.1, spread: 1.5, curl: .2 }); }
    e.form([[52, 52], [66, 58], [72, 76], [86, 102], [70, 99], [62, 107], [52, 100], [42, 107], [34, 99], [18, 102], [32, 76], [38, 58]], B, { round: 12, tex: 'folds', size: 7 });
    e.form([[40, 62], [52, 58], [64, 62], [62, 84], [66, 100], [52, 98], [38, 100], [42, 84]], 'bcde', { round: 7, tex: 'folds', size: 6 }); for (let i = 0; i < 6; i++) ball(e, 36 + i * 6.4, 57 + Math.abs(i - 2.5) * .9, 4, 3, 'cde');
    // hair, and then the face. Some of the face
    e.form([[22, 48], [20, 20], [36, 4], [54, 2], [72, 6], [84, 22], [80, 50], [70, 58], [72, 30], [52, 18], [32, 30], [34, 58]], C, { round: 8, tex: 'fur', size: 4 }); for (const [x, y] of [[24, 52], [28, 59], [78, 52], [74, 60]]) ball(e, x, y, 5, 5, C);
    e.form([[30, 32], [36, 16], [52, 11], [68, 16], [74, 32], [68, 48], [52, 57], [36, 48]], 'bcde', { round: 15 });
    hole(e, 42, 32, 5.4, 6); lamp(e, 42.5, 33, 2.6, 'bqe'); hole(e, 42.5, 33, 1, 1.5);
    e.poly([[56, 14], [68, 17], [74, 32], [70, 44], [60, 42], [64, 36], [56, 32], [60, 24]], 'kkf', { flat: true }); for (const [x, y, r] of [[65, 26, 2.2], [69, 32, 1.6], [64, 38, 1.5], [68, 21, 1.2]]) lamp(e, x, y, r, 'hiq');
    for (const p of [[[56, 32], [49, 27], [47, 20]], [[60, 42], [54, 45], [49, 43]], [[56, 14], [50, 18]]]) e.limb(p, .7, .7, 'a', { line: false });
    for (const x of [34, 37]) ball(e, x, 41, 2.6, 2, 'hi', { line: false, flat: true }); e.form([[42, 46], [51, 48], [61, 45], [57, 53], [50, 55], [44, 52]], 'kkf', { flat: true }); teeth(e, [[43, 46], [51, 48], [60, 46]], 0, 4, 2.1, 'de'); teeth(e, [[45, 52], [51, 55], [57, 52]], 0, -3, 2.1, 'de');
    e.form([[52, 3], [40, -2], [34, 6], [42, 11]], 'fghi', { round: 4 }); e.form([[52, 3], [64, -2], [70, 6], [62, 11]], 'fghi', { round: 4 }); ball(e, 52, 5, 3.6, 3.6, 'ghi'); drip(e, [[42, 38, 14], [62, 44, 12]], 'kf', 1); return e.finish();
  } },
  // ---- he was loved very much, and then he was put in a box
  oldted: { colors: { base: pal('a:382018 b:684028 c:986840 d:c89860 e:e8c898 f:300818 g:781830 h:b83848 i:f08078 l:302838 m:605868 n:9890a0 o:e0d8d8 q:f8d850') }, draw() {
    const e = new Easel(112, 108);
    for (const s of [-1, 1]) { e.form([[56 + s * 14, 84], [56 + s * 30, 78], [56 + s * 44, 90], [56 + s * 42, 104], [56 + s * 22, 104]], A, { round: 9, tex: 'fur', size: 4 }); ball(e, 56 + s * 37, 95, 6.6, 7.6, 'cde'); claw(e, 56 + s * 40, 101, PI / 2 - s * .5, 8, 'abc', 'noe', { n: 4, r: 1.5, spread: 1.6, curl: 0 }); }
    for (const [p, a] of [[[[30, 56], [10, 54], [8, 74]], 1.5], [[[82, 54], [102, 42], [100, 24]], -1.5]]) { e.limb(p, 9, 7.6, A, { round: 7, tex: 'fur', size: 4 }); claw(e, ...p[2], a, 15, 'abcd', 'noe', { n: 4, r: 2.1, spread: 1.5, curl: .2 }); }
    e.form([[56, 42], [78, 50], [88, 72], [80, 96], [56, 102], [32, 96], [24, 72], [34, 50]], A, { round: 18, tex: 'fur', size: 5 });
    for (const s of [-1, 1]) { ball(e, 56 + s * 23, 13, 10, 10, A, { tex: 'fur', size: 4 }); ball(e, 56 + s * 23, 14, 5.4, 5.6, 'gh', { flat: true }); }
    e.form([[30, 30], [36, 14], [56, 7], [76, 14], [82, 30], [76, 46], [56, 54], [36, 46]], A, { round: 17, tex: 'fur', size: 5 });
    // the seam has gone. That is not stuffing
    e.form([[56, 50], [66, 62], [70, 78], [63, 94], [56, 98], [48, 94], [42, 78], [46, 62]], 'kkf', { flat: true }); for (const [x, y, r] of [[52, 84, 5], [61, 86, 5.4], [56, 76, 4.6], [55, 92, 4.6]]) ball(e, x, y, r, r * .8, B); teeth(e, [[54, 53], [45, 64], [43, 80], [49, 93]], 9, 1, 4.6, 'noe'); teeth(e, [[58, 53], [67, 64], [69, 80], [63, 93]], -9, 1, 4.6, 'noe');
    lamp(e, 53, 66, 2.2, 'hiq'); lamp(e, 60, 67, 2.2, 'hiq'); claw(e, 48, 74, .3, 11, 'mno', 'oe', { n: 4, r: 1.1, spread: 1, curl: .2 });
    // one button, and one that came off
    ball(e, 44, 27, 6, 6, C); for (const [x, y] of [[42, 25], [46, 25], [42, 29], [46, 29]]) hole(e, x, y, 1, 1); e.limb([[41, 24], [47, 30]], .6, .6, 'h', { line: false }); hole(e, 68, 27, 6.4, 6.4, 'kkf'); lamp(e, 68, 28, 2.5, 'hiq'); e.limb([[70, 32], [74, 42], [72, 50]], .7, .7, 'h', { line: false }); ball(e, 72, 52, 3.6, 3.6, C);
    ball(e, 56, 38, 11, 8, 'cde', { tex: 'fur', size: 4 }); ball(e, 56, 33, 4, 2.8, 'kl'); e.form([[44, 42], [56, 44], [68, 42], [64, 50], [56, 52], [48, 50]], 'kkf', { flat: true }); teeth(e, [[45, 43], [56, 45], [67, 43]], 0, 4.6, 2.9, 'noe');
    stitch(e, [[36, 18], [37, 22], [38, 26], [80, 70], [80, 75], [79, 80]]); drip(e, [[48, 92, 9], [62, 94, 9], [68, 33, 9]], 'ghi', 1.3); return e.finish();
  } },
  // ---- it leaves a coin. It does not say what for
  toothling: { colors: { base: pal('a:584838 b:a09070 c:d8c8a0 d:f0e8c8 e:f8f8f0 f:380818 g:882840 h:c85868 i:f0a0a0 l:182838 m:305870 n:68a0b0 o:c0e8e0 q:f8e868') }, draw() {
    const e = new Easel(112, 92);
    // wings like a wet moth's
    for (const s of [-1, 1]) { const F = l => l.map(([x, y]) => [56 + s * x, y]); e.form(F([[10, 38], [26, 10], [48, 2], [54, 18], [44, 36], [20, 46]]), C, { round: 9 }); e.form(F([[10, 46], [34, 46], [50, 56], [44, 72], [28, 68]]), C, { round: 8 }); for (const p of [[[12, 40], [32, 22], [48, 8]], [[14, 42], [36, 30], [50, 22]], [[14, 48], [32, 54], [44, 66]]]) e.limb(F(p), .8, .6, 'l', { line: false }); ball(e, 56 + s * 37, 20, 5, 5, 'gh', { flat: true }); hole(e, 56 + s * 37, 20, 2, 2.6); }
    for (const [p, a] of [[[[46, 62], [30, 72], [26, 84]], 1.6], [[[66, 62], [82, 72], [86, 84]], 1.5]]) { e.limb(p, 2.4, 1.6, B, { round: 2 }); claw(e, ...p[2], a, 7, 'fghi', 'de', { n: 4, r: 1, spread: 1.6, curl: .1 }); }
    // the body is gums, and then it is teeth, all the way round
    e.form([[56, 14], [74, 22], [80, 44], [72, 66], [56, 76], [40, 66], [32, 44], [38, 22]], B, { round: 17 });
    for (let i = 0; i < 13; i++) { const u = i / 13 * 2 * PI + .2, x = 56 + cos(u) * 23, y = 45 + sin(u) * 30; e.poly([[x - sin(u) * 4.6, y + cos(u) * 4.6], [x + sin(u) * 4.6, y - cos(u) * 4.6], [x + cos(u) * (10 + i % 3 * 3), y + sin(u) * (9 + i % 3 * 3)]], A, { round: 3 }); }
    e.form([[38, 46], [56, 41], [74, 46], [68, 62], [56, 69], [44, 62]], 'kkf', { flat: true }); teeth(e, [[39, 46], [56, 41], [73, 46]], 0, 11, 5.4, 'bde'); teeth(e, [[45, 62], [56, 68], [67, 62]], 0, -8, 5, 'bde');
    for (const [x, y, r] of [[47, 31, 5.4], [65, 31, 5.4], [56, 23, 3.6]]) { hole(e, x, y, r, r); lamp(e, x, y + .5, r * .56, 'noq'); hole(e, x, y + .5, .9, r * .4); }
    // pliers
    e.limb([[86, 88], [96, 80], [104, 84]], 1.4, 1.2, 'mno', { round: 1 }); e.limb([[86, 86], [98, 86], [105, 79]], 1.4, 1.2, 'mno', { round: 1 }); drip(e, [[46, 63, 9], [56, 69, 8], [66, 63, 10]], 'ghi', 1.2); return e.finish();
  } },
  // ---- you turn the handle. You always turn the handle
  jackbox: { colors: { base: pal('a:481828 b:982838 c:e04840 d:f89058 e:f8e0a0 f:182048 g:304890 h:5888c8 i:a8d8f0 l:382838 m:786878 n:c0b0b8 o:f8f0f0 q:f8e040') }, draw() {
    const e = new Easel(128, 120);
    // the spring
    for (let i = 0; i < 8; i++) { const y = 90 - i * 5.4, x = 62 + sin(i * .7) * 7, w = 17 - i * .5; e.limb([[x - w, y], [x, y + 4], [x + w, y], [x, y - 3]], 2.2, 2.2, C, { round: 2 }); }
    // sleeves that go on for much too long
    for (const [p, a] of [[[[46, 54], [18, 60], [10, 86]], 1.5], [[[80, 52], [110, 52], [116, 24]], -1.5]]) { e.limb(p, 8, 6.4, 'fghi', { round: 6, tex: 'folds', size: 7 }); for (let i = 0; i < 5; i++) ball(e, p[2][0] + (i - 2) * 4.4, p[2][1], 3.6, 3.6, 'bcde'); claw(e, p[2][0], p[2][1], a, 23, 'lmno', 'dq', { n: 5, r: 2, spread: 1.4, curl: .25 }); }
    e.form([[62, 42], [82, 50], [84, 66], [62, 72], [40, 66], [42, 50]], 'bcde', { round: 9, tex: 'folds', size: 8 }); for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; e.form([[62 + u * 24 - 5, 48 + (1 - u * u) * 7], [62 + u * 26, 44 + (1 - u * u) * 7], [62 + u * 24 + 5, 48 + (1 - u * u) * 7], [62 + u * 29, 60 + (1 - u * u) * 7]], i % 2 ? 'ghi' : 'cde', { round: 3 }); }
    // a cap with three tails, and on the ends, not bells
    for (const [p] of [[[[48, 16], [26, 2], [12, 22]]], [[[76, 16], [98, 0], [112, 12]]], [[[62, 10], [58, -4], [70, -4]]]]) { e.limb(p, 9, 3, p[0][0] < 60 ? 'bcde' : 'fghi', { round: 6 }); } for (const [x, y] of [[12, 26], [112, 16]]) { ball(e, x, y, 6, 6, 'mno'); hole(e, x - 2, y - 1, 1.4, 1.8); hole(e, x + 2, y - 1, 1.4, 1.8); hole(e, x, y + 3, 2, 1); }
    e.form([[36, 30], [42, 12], [62, 5], [82, 12], [88, 30], [82, 48], [62, 58], [42, 48]], 'lmno', { round: 17 }); e.form([[36, 24], [44, 8], [62, 2], [80, 8], [88, 24], [74, 15], [62, 19], [50, 15]], 'bcde', { round: 6 });
    for (const s of [-1, 1]) { hole(e, 62 + s * 12, 27, 7.4, 8); lamp(e, 62 + s * 12, 28, 3.8, 'deq'); hole(e, 62 + s * 12, 28, 1, 3); e.poly([[62 + s * 9, 35], [62 + s * 15, 35], [62 + s * 12, 47]], 'bc', { flat: true, line: false }); e.limb([[62 + s * 5, 17], [62 + s * 19, 13]], 1.3, 1, 'f', { line: false }); } ball(e, 62, 35, 4.6, 4.4, 'bcd');
    // the smile goes round to the back
    e.form([[35, 34], [48, 42], [62, 44], [76, 42], [89, 34], [82, 51], [62, 61], [42, 51]], 'kka', { flat: true }); teeth(e, [[37, 36], [48, 42], [62, 44], [76, 42], [87, 36]], 0, 7.6, 4, 'noe'); teeth(e, [[43, 51], [62, 60], [81, 51]], 0, -6.4, 4, 'noe');
    // the box, and who is still in it
    e.poly([[28, 86], [98, 86], [102, 119], [24, 119]], 'fghi', { round: 6 }); e.poly([[28, 86], [98, 86], [94, 93], [32, 93]], 'kkf', { flat: true }); for (const [x, c] of [[34, 'bcde'], [56, 'mno'], [78, 'bcde']]) e.poly([[x, 98], [x + 15, 98], [x + 16, 115], [x - 1, 115]], c, { round: 4 }); for (const [x, y] of [[38, 106], [45, 106], [60, 105], [67, 105], [82, 107], [89, 107]]) hole(e, x, y, 2, 2.8); for (const x of [41, 63, 85]) hole(e, x, 112, 3, 1.4);
    for (const x of [34, 48, 76, 90]) claw(e, x, 90, PI / 2, 9, 'lmno', 'oe', { n: 4, r: 1.2, spread: 1, curl: 0 }); e.limb([[101, 102], [111, 102], [111, 92]], 1.8, 1.8, 'mno', { round: 1 }); ball(e, 111, 90, 4, 4, 'bcde'); drip(e, [[45, 54, 11], [80, 54, 12], [62, 60, 9]], 'bcd', 1.4); return e.finish();
  } },
  // ---- do not let your foot hang over the edge
  underbed: { colors: { base: pal('a:180c28 b:301c48 c:503470 d:7c5ca0 e:b898d0 f:380818 g:881838 h:d04050 i:f89888 l:381810 m:784028 n:b87848 o:e8b880 q:f8f068') }, draw() {
    const e = new Easel(128, 120);
    // what fills the space is mostly arms
    e.form([[8, 46], [30, 34], [64, 30], [98, 34], [120, 46], [122, 84], [108, 108], [64, 116], [20, 108], [6, 84]], A, { round: 26, tex: 'fur', size: 6 });
    for (const [p, a] of [[[[18, 62], [2, 78], [10, 100]], 1.3], [[[110, 62], [126, 78], [118, 100]], 1.8], [[[30, 88], [18, 104], [30, 112]], .6], [[[98, 88], [110, 104], [98, 112]], 2.5]]) { e.limb(p, 5.4, 3, A, { round: 4, tex: 'bark', size: 5 }); claw(e, ...p[2], a, 18, 'abcde', 'noq', { n: 5, r: 1.9, spread: 1.5, curl: .2 }); }
    // eyes, a whole family of them, and they do not blink together
    for (const [x, y, r] of [[44, 52, 8.4], [84, 51, 8.8], [64, 44, 5.6], [26, 54, 4.6], [103, 55, 4.8], [33, 42, 3.4], [96, 41, 3.6], [55, 60, 3], [74, 60, 3.2], [18, 68, 3], [111, 70, 3], [64, 56, 2.2]]) { hole(e, x, y, r * 1.1, r, 'kk'); lamp(e, x, y + .4, r * .74, 'hoq'); hole(e, x + (64 - x) * .03, y + .8, Math.max(.8, r * .17), r * .58); if (r > 5) for (const s of [-1, 1]) e.limb([[x + s * r * .7, y + 1], [x + s * r * .3, y + 2]], .5, .5, 'h', { line: false }); }
    // the mouth is as wide as the bed
    e.form([[14, 74], [36, 68], [64, 71], [92, 68], [114, 74], [106, 96], [86, 108], [64, 110], [42, 108], [22, 96]], 'kkf', { flat: true }); e.form([[36, 98], [50, 89], [64, 93], [78, 89], [92, 98], [78, 107], [64, 109], [50, 107]], B, { round: 8 }); e.limb([[64, 94], [64, 108]], .9, .9, 'f', { line: false });
    teeth(e, [[16, 75], [36, 69], [64, 72], [92, 69], [112, 75]], 0, 14, 5.6, 'noe'); teeth(e, [[24, 96], [43, 107], [64, 110], [85, 107], [104, 96]], 0, -12, 5.6, 'noe');
    // a slipper. It is not one of a pair any more
    e.form([[72, 95], [80, 90], [91, 94], [93, 101], [82, 104], [73, 102]], 'ghi', { round: 4 }); ball(e, 78, 94, 3, 2.6, 'noe');
    // the bed, and somebody's blanket, sliding
    e.poly([[2, 14], [126, 14], [126, 27], [2, 27]], C, { round: 5, tex: 'bark', size: 8 }); for (const x of [2, 116]) { e.poly([[x, 4], [x + 10, 4], [x + 9, 118], [x + 1, 118]], C, { round: 5, tex: 'bark', size: 5 }); ball(e, x + 5, 5, 6.4, 5.6, C); }
    e.form([[14, 8], [64, 4], [112, 8], [110, 24], [96, 40], [86, 26], [64, 28], [52, 44], [40, 27], [18, 32]], 'ghi', { round: 8, tex: 'folds', size: 9 }); for (const [x, y] of [[28, 14], [46, 12], [66, 13], [84, 12], [100, 15]]) ball(e, x, y, 3, 3, 'oeq', { flat: true });
    // and two of its hands are already over the top
    claw(e, 30, 24, -1.6, 17, 'abcde', 'noq', { n: 5, r: 1.9, spread: 1.3, curl: .2 }); claw(e, 98, 24, -1.5, 17, 'abcde', 'noq', { n: 5, r: 1.9, spread: 1.3, curl: -.2 }); drip(e, [[34, 82, 14], [58, 84, 13], [88, 82, 15], [70, 109, 8]], 'hio', 1.5); return e.finish();
  } },
};
