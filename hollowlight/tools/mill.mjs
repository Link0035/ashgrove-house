// The two bosses of the stilled mill. tools/draw-monsters.mjs adds them to js/art/creatures.js.
import { Easel } from './easel.mjs';
import { pal, teeth, claw, skull, eye, drip, around } from './beasts.mjs';
const A = 'abcde', B = 'fghi', C = 'lmno', { sin, cos, PI } = Math;
/** Draw a layout at another size: every point and radius is scaled on its way to the easel. */
const scaled = (w, h, f) => {
  const e = new Easel(w, h), pt = p => p.map(([x, y]) => [x * f, y * f]), { form, poly, limb, stamp } = e;
  return Object.assign(e, { form: (p, r, o) => form.call(e, pt(p), r, o), poly: (p, r, o) => poly.call(e, pt(p), r, o), limb: (p, a, b, r, o) => limb.call(e, pt(p), a * f, b * f, r, o), stamp: (x, y, g) => stamp.call(e, Math.round(x * f), Math.round(y * f), g) });
};
export const mill = {
  // she went on sewing in the dark, by touch, and ran out of cloth
  seamstress: { colors: { base: pal('a:281828 b:584058 c:907080 d:c8a8a0 e:f8e8d0 f:301020 g:701830 h:b83040 i:f07860 l:202840 m:405070 n:7890a8 o:c8d8e0 q:f8f0a0') }, draw() {
    const e = new Easel(112, 116);
    // the skirt is everybody's clothes
    e.form([[40, 62], [68, 60], [82, 78], [96, 110], [70, 108], [54, 114], [34, 108], [10, 112], [24, 80]], 'fghi', { round: 16, tex: 'folds', size: 8 });
    for (const [p, r] of [[[[26, 82], [40, 76], [44, 92], [28, 98]], 'lmno'], [[[56, 78], [70, 76], [76, 92], [60, 96]], 'bcde'], [[[38, 96], [54, 94], [52, 110], [38, 106]], 'bcd'], [[[74, 94], [86, 92], [90, 108], [76, 106]], 'lmn']]) { e.form(p, r, { round: 7, tex: 'folds', size: 5 }); }
    for (const [x, y, dx, dy, n] of [[28, 83, 4, -1, 4], [44, 79, 0, 4, 4], [58, 79, 4, 0, 4], [75, 80, 1, 4, 4], [39, 97, 4, 0, 4], [76, 95, 4, 0, 3], [30, 97, 4, -1, 4]]) for (let i = 0; i < n; i++) e.stamp(x + dx * i, y + dy * i, dx ? 'e\ne' : 'ee');
    // six arms: three pairs, one of them still working
    for (const s of [-1, 1]) { const X = 54;
      e.limb([[X + s * 12, 46], [X + s * 32, 30], [X + s * 42, 12]], 3.4, 1.8, A, { round: 3, tex: 'rings', size: 4 }); claw(e, X + s * 42, 11, s < 0 ? -2.1 : -1, 13, 'bcde', 'no', { n: 4, r: 1.3, spread: 1.3, curl: .3 });
      e.limb([[X + s * 13, 52], [X + s * 36, 54], [X + s * 48, 42]], 3.4, 1.8, A, { round: 3, tex: 'rings', size: 4 }); claw(e, X + s * 48, 41, s < 0 ? -2.4 : -.7, 11, 'bcde', 'no', { n: 4, r: 1.3, spread: 1.4, curl: .3 }); }
    // a body laced shut down the front
    e.form([[40, 44], [54, 38], [70, 44], [68, 58], [72, 72], [54, 78], [36, 72], [41, 58]], 'lmno', { round: 12, tex: 'folds', size: 7 });
    e.form([[50, 46], [58, 46], [60, 60], [56, 74], [51, 72], [48, 58]], 'kkf', { flat: true }); for (let i = 0; i < 6; i++) e.limb([[48, 48 + i * 4.4], [60, 50 + i * 4.4]], .7, .7, 'e', { line: false }); for (let i = 0; i < 5; i++) e.limb([[60, 48 + i * 4.8], [49, 51 + i * 4.8]], .6, .6, 'd', { line: false });
    // neck, far too long, and a head that hangs over her work
    e.limb([[54, 42], [50, 30], [58, 22]], 4, 3.2, A, { round: 3, tex: 'rings', size: 3 });
    for (const p of [[[62, 8], [46, 8], [36, 22], [34, 40]], [[60, 6], [44, 2], [30, 12], [24, 28]], [[64, 8], [52, 14], [44, 30], [42, 42]], [[70, 8], [82, 12], [84, 26], [80, 36]]]) e.limb(p, 3, .7, 'lmn', { round: 2 });
    e.form([[50, 18], [54, 7], [66, 3], [77, 9], [79, 22], [74, 34], [64, 38], [55, 30]], A, { round: 10 });
    // button eyes, sewn on by herself, and a mouth nobody stitched well enough
    for (const [x, y, r] of [[60, 17, 4.6], [72, 17, 4.2]]) { e.form([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], 'kfgh', { round: 3 }); e.stamp(x - 1, y - 1, 'q.q\n...\nq.q'); }
    e.form([[56, 27], [66, 25], [76, 26], [73, 34], [65, 37], [59, 33]], 'kkf', { flat: true }); teeth(e, [[56, 27], [66, 25], [76, 26]], 0, 4, 2.4, 'cde'); for (let i = 0; i < 5; i++) e.limb([[58 + i * 4, 24], [59 + i * 3.6, 36]], .5, .5, 'h', { line: false });
    drip(e, [[59, 22, 9], [73, 22, 7]], 'gh', .8);
    for (const [x, y] of [[55, 6], [64, 2], [73, 5]]) { e.limb([[x, y + 4], [x + (x - 64) * .5, y - 2]], .7, .5, 'no', { line: false }); e.stamp(Math.round(x + (x - 64) * .5) - 1, Math.max(0, y - 3), 'hh\nhh'); }
    // the working hands: a needle as long as an arm, and red thread
    e.limb([[44, 56], [30, 66], [42, 74]], 3.8, 2.2, A, { round: 3 }); e.limb([[66, 56], [82, 66], [72, 76]], 3.8, 2.2, A, { round: 3 });
    e.limb(Array.from({ length: 9 }, (_, i) => [20 + i * 9, 88 - i * 4]), 1.7, .7, 'no', { round: 1 }); e.stamp(20, 86, 'kk\nkk'); claw(e, 43, 74, .1, 11, 'bcde', 'no', { n: 5, r: 1.5, spread: 1.6, curl: .8 }); claw(e, 72, 74, 2.9, 11, 'bcde', 'no', { n: 5, r: 1.5, spread: 1.6, curl: -.8 });
    e.limb([[21, 87], [8, 96], [14, 74], [5, 60], [16, 44], [10, 28]], .8, .8, 'h', { line: false }); e.limb([[92, 56], [104, 66], [98, 84], [108, 96]], .8, .8, 'h', { line: false });
    return e.finish();
  } },
  // what took hold of the wheel. It is made of everything the river was ever given
  undertow: { colors: { base: pal('a:102030 b:204850 c:407870 d:80b098 e:d8f0c8 f:281828 g:583838 h:906048 i:d0a070 l:181848 m:304888 n:6090c0 o:c0e8f0 q:f8f098') }, draw() {
    const e = scaled(128, 116, .935), cx = 46, cy = 54;
    // the wheel, stopped
    around(12, a => e.limb([[cx, cy], [cx + cos(a) * 40, cy + sin(a) * 44]], 2, 1.8, B, { round: 2 }));
    for (const r of [42, 32]) for (let i = 0; i < 24; i++) { const a = i * PI / 12, b = a + PI / 11; e.limb([[cx + cos(a) * r, cy + sin(a) * r * 1.08], [cx + cos(b) * r, cy + sin(b) * r * 1.08]], r > 40 ? 3.2 : 2, r > 40 ? 3.2 : 2, B, { round: 2, tex: 'bark', size: 4 }); }
    around(12, a => { const x = cx + cos(a) * 45, y = cy + sin(a) * 48; e.poly([[x - sin(a) * 2 - cos(a) * 9, y + cos(a) * 2 - sin(a) * 9], [x - sin(a) * 2 + cos(a) * 4, y + cos(a) * 2 + sin(a) * 4], [x + sin(a) * 2 + cos(a) * 4, y - cos(a) * 2 + sin(a) * 4], [x + sin(a) * 2 - cos(a) * 9, y - cos(a) * 2 - sin(a) * 9]], 'ghi', { round: 3, tex: 'bark', size: 3 }); });
    // the body: water that has learned to stand up, with the drowned inside it
    e.form([[30, 120], [34, 92], [46, 66], [58, 44], [76, 30], [98, 34], [110, 52], [114, 78], [124, 102], [130, 121]], A, { round: 26, tex: 'folds', size: 11 });
    e.form([[50, 96], [60, 74], [72, 68], [92, 70], [102, 84], [104, 104], [86, 114], [62, 112]], 'klmn', { round: 12, glow: true, dither: .3 });
    for (const [x, y, s] of [[64, 88, 5.5], [78, 80, 5], [92, 88, 5.5], [72, 102, 5], [88, 104, 5]]) { e.form([[x - s, y - 2], [x, y - s * 1.3], [x + s, y - 2], [x + s * .6, y + s], [x, y + s * 1.5], [x - s * .6, y + s]], 'mno', { round: 4, line: false }); for (const u of [-.42, .42]) e.stamp(Math.round(x + u * s) - 1, Math.round(y - 2), 'kk\nkk'); e.limb([[x, y + s * .45], [x, y + s * 1]], 1.6, 1.3, 'k', { line: false }); }
    // ribs of an old boat hold it all in
    for (const s of [0, 1, 2, 3]) e.limb([[49 - s * 2, 74 + s * 11], [60, 69 + s * 11], [70, 74 + s * 11]], 2.2, .9, B, { round: 2, tex: 'bark', size: 4 }).limb([[111 + s * 2, 72 + s * 11], [102, 68 + s * 11], [94, 74 + s * 11]], 2.2, .9, B, { round: 2, tex: 'bark', size: 4 });
    // arms that hold the wheel, and one that wants you
    for (const [p, a] of [[[[70, 42], [52, 32], [36, 34]], 2.9], [[[64, 62], [44, 62], [28, 72]], 2.5], [[[56, 86], [36, 92], [22, 94]], 2.9]]) { e.limb(p, 6.5, 3, A, { round: 5, tex: 'folds', size: 5 }); claw(e, ...p.at(-1), a, 14, 'bcde', 'hi', { n: 5, r: 1.9, spread: 1.7, curl: .9 }); }
    e.limb([[104, 50], [122, 58], [121, 78]], 7, 3.6, A, { round: 5, tex: 'folds', size: 5 }); claw(e, 121, 80, 1.5, 19, 'bcde', 'hi', { n: 5, r: 2.1, spread: 1.5, curl: -.3 });
    // river weed for hair, a fish spine for a crown
    for (const p of [[[84, 12], [70, 10], [60, 24], [58, 42]], [[86, 10], [68, 4], [52, 14], [48, 30]], [[96, 12], [108, 20], [112, 36], [108, 50]], [[98, 9], [114, 10], [120, 26], [116, 42]], [[88, 12], [76, 18], [70, 34], [72, 48]]]) e.limb(p, 3.4, .8, 'abc', { round: 2 });
    e.form([[74, 24], [78, 10], [91, 5], [104, 11], [107, 26], [102, 42], [91, 48], [80, 41]], A, { round: 12 });
    for (let i = 0; i < 7; i++) e.limb([[77 + i * 4.6, 12 - sin(i / 6 * PI) * 6], [74 + i * 5.6, 4 - sin(i / 6 * PI) * 5]], 1.3, .5, 'hi', { round: 1 });
    // it has looked up at everyone who ever leaned over the rail
    for (const [x, y, r] of [[84, 21, 5], [98, 21, 5]]) { e.form([[x - r, y - 1], [x, y - r], [x + r, y], [x, y + r * .9]], 'kkf', { flat: true }); e.form([[x - 1.6, y], [x, y - 2], [x + 1.8, y], [x, y + 2]], 'qq', { flat: true, line: false }); }
    e.form([[80, 31], [91, 28], [102, 31], [100, 42], [91, 47], [82, 41]], 'kkl', { flat: true }); teeth(e, [[80, 31], [91, 28], [102, 31]], 0, 6, 2.8, 'hi'); teeth(e, [[100, 42], [91, 47], [82, 41]], 0, -5, 2.8, 'hi');
    drip(e, [[84, 45, 10], [97, 45, 13], [118, 64, 9], [40, 66, 10], [50, 36, 9]], 'mno', 1.4);
    for (const [x, y] of [[40, 110], [56, 117], [74, 120], [100, 118], [118, 112]]) e.limb([[x - 7, y], [x, y - 2], [x + 7, y]], 1, .7, 'no', { line: false });
    return e.finish();
  } },
};
