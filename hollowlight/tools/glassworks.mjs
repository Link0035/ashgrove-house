// The two bosses of the cold glassworks. tools/draw-monsters.mjs adds them to js/art/creatures.js.
import { Easel } from './easel.mjs';
import { pal, teeth, claw, skull, eye, drip, around } from './beasts.mjs';
const A = 'abcde', B = 'fghi', C = 'lmno', { sin, cos, PI } = Math;
export const glassworks = {
  // the master who would not let the furnace go out, and used his own breath
  glassblower: { colors: { base: pal('a:200c20 b:4c2030 c:8c4844 d:c88868 e:f8dcb0 f:182838 g:2c6070 h:60b0b0 i:d0f8e8 l:801010 m:d84010 n:f89828 o:f8e878 q:f8f8d8') }, draw() {
    const e = new Easel(128, 120);
    // glass has grown out of his back
    for (const [x, y, a, l, w] of [[34, 50, -2.5, 34, 5], [28, 62, -2.9, 28, 5], [42, 40, -2.1, 32, 5], [26, 76, 3.0, 24, 4], [50, 34, -1.8, 22, 4]]) e.poly([[x + sin(a) * w, y - cos(a) * w], [x - sin(a) * w, y + cos(a) * w], [x + cos(a) * l, y + sin(a) * l]], B, { round: 4 });
    // folded legs and the scorched apron
    e.limb([[38, 92], [64, 84], [72, 106]], 8, 5, 'abcd', { round: 6, tex: 'folds', size: 5 }); claw(e, 72, 109, .2, 13, 'bcd', 'e', { n: 4, r: 1.8, spread: 1, curl: .2 });
    e.limb([[34, 94], [14, 92], [22, 112]], 8, 5, 'abcd', { round: 6, tex: 'folds', size: 5 }); claw(e, 24, 113, .1, 12, 'bcd', 'e', { n: 4, r: 1.8, spread: 1, curl: .2 });
    // the chest is a bellows, and there is fire in it
    e.form([[26, 92], [20, 72], [26, 52], [40, 40], [58, 42], [66, 56], [64, 76], [58, 94]], A, { round: 17, tex: 'bark', size: 6 });
    e.form([[34, 56], [46, 50], [58, 54], [60, 68], [55, 82], [40, 84], [32, 72]], 'lmnoq', { glow: true, round: 12, dither: .3 });
    for (let i = 0; i < 6; i++) e.limb([[30, 55 + i * 5.4], [45, 52 + i * 6], [62, 56 + i * 5.2]], 1.9, 1.3, 'bcde', { round: 2 });
    e.limb([[46, 46], [47, 64], [45, 84]], 2, 1.6, 'cde', { round: 2 });
    e.form([[24, 88], [44, 84], [64, 88], [66, 104], [54, 117], [44, 108], [34, 118], [22, 104]], 'abc', { round: 8, tex: 'folds', size: 6 }); for (const [x, y] of [[32, 98], [56, 100], [44, 94]]) e.stamp(x, y, `
.m.
mnm
.m.`);
    // neck, and a head pulled long by all that blowing
    e.limb([[52, 46], [60, 36], [62, 28]], 6, 5, A, { round: 5, tex: 'rings', size: 4 });
    e.form([[46, 20], [50, 8], [62, 4], [74, 9], [78, 20], [84, 27], [82, 33], [70, 36], [56, 33]], A, { round: 11 });
    e.form([[66, 24], [76, 23], [84, 27], [80, 32], [69, 31]], 'bcd', { round: 5 });          // cheeks full of air
    e.form([[60, 14], [67, 12], [72, 16], [68, 21], [61, 20]], 'kk', { flat: true }); e.stamp(64, 15, `
.oq.
oqqo
.oo.`); e.form([[75, 14], [79, 16], [79, 20], [75, 20]], 'kk', { flat: true }); e.stamp(76, 16, `
qo
oq`);
    e.limb([[57, 11], [65, 9], [73, 13]], 1.8, 1.4, 'bcde', { round: 2 }); for (const p of [[[52, 8], [44, 4], [38, 9]], [[55, 6], [50, 0], [43, 1]], [[49, 13], [40, 14], [34, 20]]]) e.limb(p, 1.4, .5, 'cde', { round: 2 });
    e.limb([[52, 24], [56, 29], [55, 34]], .7, .7, 'n', { line: false }).limb([[58, 7], [60, 11], [58, 14]], .7, .7, 'n', { line: false });
    // the pipe, and both hands that will not let go of it
    e.limb([[80, 30], [92, 39], [100, 45]], 2, 2.2, 'fghi', { round: 2 });
    // what he is making: somebody
    e.form([[98, 42], [110, 37], [122, 45], [126, 62], [120, 80], [106, 86], [94, 78], [90, 60]], 'ghi', { round: 20, glow: false, lift: .05 });
    e.form([[99, 48], [110, 43], [119, 50], [121, 64], [115, 76], [105, 79], [97, 71], [95, 58]], 'lmnoq', { glow: true, round: 14, dither: .35 });
    for (const [x, y] of [[102, 57], [113, 56]]) { e.form([[x - 4, y + 1], [x - 1, y - 4], [x + 4, y - 1], [x + 3, y + 4], [x - 2, y + 5]], 'kkl', { flat: true, line: false }); } e.form([[104, 66], [109, 63], [114, 66], [113, 75], [107, 76]], 'kkl', { flat: true, line: false }); teeth(e, [[104, 66], [114, 66]], 0, 3, 2.6, 'oq'); e.limb([[107, 59], [108, 63]], .8, .8, 'l', { line: false });
    e.limb([[97, 50], [94, 58], [95, 68]], 1.3, .8, 'i', { line: false }); e.limb([[101, 45], [105, 42]], 1, .7, 'i', { line: false });
    // two hands inside, pushing out
    for (const [x, y, a] of [[97, 74, 2.7], [118, 74, .5]]) { e.limb([[108, 78], [x, y]], 1.6, 1.3, 'lm', { line: false }); for (let i = -1; i < 2; i++) e.limb([[x, y], [x + cos(a + i * .5) * 5, y + sin(a + i * .5) * 5]], .9, .6, 'lm', { line: false }); }
    drip(e, [[106, 85, 14], [116, 82, 10], [98, 81, 8]], 'mno', 1.5);
    for (const p of [[[34, 50], [50, 62], [82, 50], [88, 37]], [[60, 48], [70, 60], [90, 54], [98, 43]]]) e.limb(p, 5.4, 3.4, A, { round: 5, tex: 'bark', size: 5 });
    claw(e, 87, 36, -.4, 11, 'bcde', 'hi', { n: 5, r: 1.8, spread: 1.9, curl: 1.1 }); claw(e, 97, 43, -1.2, 11, 'bcde', 'hi', { n: 5, r: 1.8, spread: 1.9, curl: 1.1 });
    // tears of glass
    drip(e, [[66, 21, 7], [77, 21, 6]], 'hi', 1);
    for (const [x, y] of [[88, 92], [100, 104], [82, 100], [112, 100]]) { e.poly([[x - 4, y + 5], [x, y - 5], [x + 4, y + 4]], B, { round: 2 }); } return e.finish();
  } },
  // it has seen all four of you, and would like to be the one outside
  reflection: { colors: { base: pal('a:281018 b:603020 c:a86830 d:e0b050 e:f8f0a8 f:101830 g:284868 h:6898b8 i:d8f0f0 l:301840 m:684880 n:b090c0 o:f0e0f0 q:f86070') }, draw() {
    const e = new Easel(104, 108);
    // the frame: gilt, and not carved, grown
    e.form([[14, 104], [10, 70], [12, 34], [24, 14], [42, 7], [60, 13], [72, 32], [74, 70], [70, 104]], A, { round: 6 });
    around(14, (a, i) => { const x = 42 + cos(a) * 31, y = 56 + sin(a) * 47; e.form([[x - 5, y + 1], [x, y - 5], [x + 5, y], [x, y + 5]], A, { round: 4 }); if (i % 2) e.stamp(Math.round(x) - 1, Math.round(y) - 1, `
.k
kk`); });
    skull(e, 42, 9, 8, A, { jaw: .1, glow: 'q', crack: false });
    for (const s of [-1, 1]) { e.limb([[42 + s * 26, 102], [42 + s * 36, 97], [42 + s * 33, 88]], 4, 1.6, A, { round: 3 }); e.limb([[42 + s * 18, 16], [42 + s * 30, 10], [42 + s * 26, 2]], 3, 1, A, { round: 3 }); }
    e.form([[20, 96], [17, 70], [19, 40], [28, 23], [42, 18], [56, 23], [65, 40], [67, 70], [64, 96]], 'fgh', { round: 30, lift: -.18 });
    // four faces wait their turn behind the glass
    for (const [x, y, s] of [[27, 44, 5], [36, 32, 4.5], [25, 66, 5], [31, 82, 5.5]]) { e.form([[x - s, y - 2], [x, y - s * 1.3], [x + s, y - 2], [x + s * .6, y + s], [x - s * .6, y + s]], 'fgh', { round: 4, line: false }); for (const u of [-.4, .4]) e.stamp(Math.round(x + u * s) - 1, Math.round(y - 1), 'kk'); e.limb([[x, y + s * .45], [x, y + s * .75]], 1.5, 1.2, 'k', { line: false }); }
    for (const p of [[[50, 50], [34, 38], [24, 24]], [[50, 50], [30, 56], [18, 54]], [[50, 50], [36, 72], [22, 94]], [[50, 50], [56, 34], [52, 21]], [[50, 50], [60, 72], [58, 95]], [[34, 38], [40, 26]], [[36, 72], [44, 84]]]) e.limb(p, .8, .5, 'i', { line: false });
    // and the one that got out
    e.form([[48, 62], [54, 44], [66, 40], [78, 48], [80, 64], [72, 84], [58, 98], [46, 90]], C, { round: 12, tex: 'folds', size: 6 }); e.form([[62, 56], [72, 54], [74, 66], [66, 76], [60, 68]], 'kkl', { flat: true }); for (let i = 0; i < 4; i++) e.limb([[60, 57 + i * 5], [67, 55 + i * 5.4], [74, 57 + i * 4.6]], 1.3, .9, 'no', { round: 2 });
    e.limb([[68, 46], [74, 38], [78, 32]], 4, 3.4, C, { round: 3, tex: 'rings', size: 3 });
    for (const p of [[[74, 20], [62, 24], [56, 38], [50, 42]], [[72, 16], [60, 16], [50, 26], [44, 28]], [[76, 26], [66, 34], [62, 46]], [[78, 13], [66, 8], [56, 14]]]) e.limb(p, 3, .8, 'lmn', { round: 2 });
    e.form([[70, 22], [74, 11], [84, 9], [92, 16], [93, 28], [87, 38], [78, 37], [71, 31]], 'mno', { round: 9 });
    // its face is cracked like the glass, and two of the eyes are not its own
    for (const [x, y, r] of [[78, 20, 3.4], [88, 20, 3.2], [83, 14, 2], [79, 27, 2]]) { e.form([[x - r * 1.4, y], [x, y - r * 1.1], [x + r * 1.3, y], [x, y + r]], 'kk', { flat: true }); e.stamp(Math.round(x) - 1, Math.round(y) - 1, r > 3 ? `
qq
qo` : 'q'); }
    e.form([[78, 30], [85, 28], [92, 29], [89, 38], [83, 42], [78, 37]], 'kkl', { flat: true }); teeth(e, [[78, 30], [85, 28], [92, 29]], 0, 5, 2.6, 'hi'); teeth(e, [[89, 38], [83, 42], [78, 37]], 0, -4, 2.6, 'hi'); for (const p of [[[85, 9], [83, 17], [86, 24], [84, 29]], [[86, 24], [92, 25]], [[83, 17], [75, 16]]]) e.limb(p, .5, .5, 'l', { line: false });
    for (const [p, a] of [[[[60, 50], [52, 64], [66, 78], [80, 82]], .3], [[[76, 50], [90, 56], [92, 70]], 1.1]]) { e.limb(p, 4, 2.2, C, { round: 3 }); claw(e, ...p.at(-1), a, 21, 'mno', 'hi', { n: 5, r: 1.7, spread: 1.5, curl: .35 }); }
    for (const [x, y] of [[80, 100], [90, 104], [70, 103], [98, 98]]) e.poly([[x - 4, y + 3], [x, y - 5], [x + 4, y + 2]], 'ghi', { round: 2 });
    drip(e, [[78, 24, 10], [88, 24, 7]], 'hi', .8);
    return e.finish();
  } },
};
