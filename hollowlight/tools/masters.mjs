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
  // Oathkeep: every coat that was ever left behind, answering to one roll
  muster: { colors: { base: pal('a:182038 b:304868 c:5880a0 d:98c8d8 e:e8f8f8 f:201828 g:403850 h:706078 i:b0a0a8 j:e8dcd0 k:080410 l:501828 m:a83838 n:e0a050 o:70e8f8 q:f8f8f8') }, draw() {
    const e = new Easel(124, 120), F = 'fghi', I = 'abcde', BONE = 'ghij';
    // spears first, at every angle but the right one
    for (const [x0, y0, x1, y1] of [[34, 84, 12, 6], [88, 84, 114, 14], [70, 60, 78, 0]]) { e.limb([[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2], [x1, y1 + 9]], 1.5, 1.4, 'fgh', { round: 1 }); const a = Math.atan2(y1 - y0, x1 - x0), u = (d, w) => [x1 + cos(a) * d - sin(a) * w, y1 + 9 + sin(a) * d + cos(a) * w]; e.form([u(-2, 3.4), u(9, 0), u(-2, -3.4)], 'cdee', { round: 2 }); }
    // arms reaching out of the heap
    for (const [p, a] of [[[[36, 62], [16, 58], [6, 74]], 1.8], [[[90, 62], [108, 56], [118, 70]], 1.3], [[[34, 84], [16, 90], [8, 100]], 2.2], [[[92, 84], [108, 88], [115, 100]], .9]]) { e.limb(p, 5.6, 3.2, 'abcd', { round: 4, tex: 'folds', size: 4 }); claw(e, p[2][0], p[2][1], a, 13, BONE, 'de', { n: 4, r: 1.6, spread: 1.4, curl: .3 }); }
    // the heap itself: coats on coats, frozen through
    e.form([[38, 36], [52, 24], [74, 24], [88, 36], [94, 58], [102, 80], [110, 116], [90, 112], [76, 119], [62, 112], [46, 119], [32, 112], [14, 117], [22, 80], [32, 58]], 'abcd', { round: 22, tex: 'folds', size: 9 });
    for (const p of [[[40, 50], [62, 60], [88, 48]], [[30, 76], [60, 88], [98, 74]]]) { e.limb(p, 2.4, 2.4, 'fgh', { round: 2 }); e.limb(p.map(([x, y]) => [x, y + 4]), .7, .7, 'a', { line: false }); } for (const [x, y] of [[46, 46], [52, 72], [72, 70], [80, 98], [42, 98], [62, 100]]) e.stamp(x, y, 'nn\nmn');
    // the ones who were on duty
    const head = (x, y, s, jaw) => { e.form([[x - s, y - s * .2], [x - s * .6, y - s], [x + s * .6, y - s], [x + s, y - s * .2], [x + s * .7, y + s * .7], [x + s * .5, y + s * (1 + jaw)], [x - s * .5, y + s * (1 + jaw)], [x - s * .7, y + s * .7]], BONE, { round: s }); for (const u of [-.42, .42]) { e.form([[x + (u - .3) * s, y], [x + u * s, y - s * .32], [x + (u + .3) * s, y], [x + u * s, y + s * .34]], 'kk', { flat: true, line: false }); e.stamp(Math.round(x + u * s) - 1, Math.round(y) - 1, s > 8 ? 'oo\noe' : 'o'); } e.form([[x - s * .42, y + s * .62], [x + s * .42, y + s * .62], [x + s * .34, y + s * (.8 + jaw)], [x - s * .34, y + s * (.8 + jaw)]], 'kkl', { flat: true, line: false }); teeth(e, [[x - s * .42, y + s * .6], [x + s * .42, y + s * .6]], 0, s * .24, Math.max(1.8, s * .18), 'ij'); e.form([[x - s * 1.25, y - s * .25], [x - s * .9, y - s * 1.05], [x, y - s * 1.45], [x + s * .9, y - s * 1.05], [x + s * 1.25, y - s * .25], [x, y - s * .55]], I, { round: s * .7 }); e.limb([[x - s * 1.25, y - s * .25], [x, y - s * .5], [x + s * 1.25, y - s * .25]], 1, 1, 'cde', { round: 1 }); };
    head(41, 66, 7.5, .5); head(84, 64, 7.5, .35); head(58, 78, 7, .7); head(77, 90, 7.5, .45); head(38, 94, 7, .3); head(62, 24, 13, .55);
    // ice, growing down
    for (let i = 0; i < 13; i++) { const x = 20 + i * 7, y = 106 + sin(i * 2.3) * 3; e.form([[x - 2.6, y - 2], [x + 2.6, y - 2], [x + .4, y + 7 + (i % 3) * 2]], 'cdee', { round: 2 }); }
    for (const [x, y, h] of [[46, 41, 9], [53, 43, 13], [62, 45, 10], [71, 43, 14], [78, 41, 8]]) e.form([[x - 2, y], [x + 2, y], [x, y + h]], 'cde', { round: 2 });
    drip(e, [[41, 76, 6], [84, 74, 7]], 'lm', 1);
    return e.finish();
  } },
  // the library: a book that nobody finished, looking for an ending
  unbound: { colors: { base: pal('a:201020 b:481c30 c:783440 d:b05c50 e:e09870 f:504058 g:988890 h:d8c8b0 i:f8f0d8 k:080410 l:600c20 m:c02838 n:f07068 o:f0c050 q:f8f8f8') }, draw() {
    const e = new Easel(126, 112), P = 'fghi';
    // legs: pens, every one of them still wet
    for (const s of [-1, 1]) for (const [kx, ky, fx, fy] of [[40, 5, 59, 58], [55, 9, 61, 92], [46, 76, 52, 108], [25, 76, 31, 110]]) { const X = v => 63 + s * v; e.limb([[X(14), 56], [X(kx), ky], [X((kx + fx) / 2 + 3), (ky + fy) / 2], [X(fx), fy]], 3.6, 1.1, 'abcd', { round: 3, tex: 'rings', size: 4 }); e.form([[X(kx) - 3.5, ky], [X(kx), ky - 4], [X(kx) + 3.5, ky], [X(kx), ky + 4]], 'bcde', { round: 3 }); e.form([[X(fx) - 2, fy - 8], [X(fx) + 2, fy - 8], [X(fx), fy + 2]], 'kko', { round: 1 }); }
    // the covers
    e.form([[63, 20], [40, 12], [15, 18], [12, 84], [40, 82], [63, 92], [86, 82], [114, 84], [111, 18], [86, 12]], 'abcde', { round: 9, tex: 'scales', size: 7 });
    // the pages, gone soft
    for (const s of [-1, 1]) { const X = v => 63 + s * v; for (const d of [3, 0]) e.form([[X(2), 24 + d], [X(22), 16 + d], [X(45), 21 + d], [X(46), 78 + d], [X(22), 75 + d], [X(2), 85 + d]], P, { round: 14, lift: d ? -.25 : .12 });
      for (let i = 0; i < 12; i++) { const y = 26 + i * 4.3; if (i > 2 && i < 7) continue; e.limb([[X(15), y], [X(26), y - 2], [X(41 - (i * 7) % 9), y]], .5, .5, 'f', { line: false }); }
      // the illustrations look back
      const ey = 45, ex = X(29); e.form([[ex - 11, ey], [ex - 4, ey - 7], [ex + 4, ey - 7], [ex + 11, ey], [ex + 4, ey + 6], [ex - 4, ey + 6]], 'hiq', { round: 5 }); e.form([[ex - 5, ey], [ex, ey - 5.5], [ex + 5, ey], [ex, ey + 5.5]], 'lmn', { round: 4, line: false }); e.stamp(Math.round(ex) - 1, ey - 3, 'kk\nkk\nkk\nkk\nkk\nkk'); e.stamp(Math.round(ex) + 1, ey - 3, 'q'); e.limb([[ex - 11, ey - 1], [ex - 4, ey - 8], [ex + 4, ey - 8], [ex + 11, ey - 1]], 1, 1, 'kk', { line: false }); for (const u of [-7, -2, 3, 8]) e.limb([[ex + u, ey - 7], [ex + u * 1.3, ey - 11]], .6, .4, 'k', { line: false }); }
    // the gutter has opened
    e.form([[63, 20], [70, 30], [74, 50], [71, 72], [63, 90], [55, 72], [52, 50], [56, 30]], 'kkl', { flat: true }); e.form([[63, 28], [67, 40], [68, 54], [66, 70], [63, 80], [60, 70], [58, 54], [59, 40]], 'kll', { flat: true, line: false });
    teeth(e, [[57, 27], [52, 50], [56, 76]], 7, 0, 4.6, 'ghi'); teeth(e, [[69, 27], [74, 50], [70, 76]], -7, 0, 4.6, 'ghi');
    // and it has a ribbon to keep its place
    e.limb([[63, 56], [66, 72], [60, 86], [65, 98], [58, 110]], 4, 1.6, 'lmn', { round: 3 }); e.form([[54, 104], [62, 105], [60, 111], [56, 108], [51, 111]], 'lmn', { round: 2 });
    for (const [x, y, h] of [[24, 62, 13], [31, 57, 20], [38, 62, 11], [88, 57, 18], [95, 60, 12], [102, 58, 9], [54, 80, 10], [72, 80, 14]]) e.limb([[x, y - 5], [x, y + h]], 1.1, .8, 'kk', { line: false }); for (const [x, y] of [[31, 78], [88, 76], [72, 95], [24, 76]]) e.stamp(x - 1, y, 'kkk\nkkk\n.k.');
    return e.finish();
  } },
  // the Spire: whatever put out the lamps, and it kept the candles
  snuffer: { colors: { base: pal('a:201028 b:483848 c:807068 d:c0b098 e:f0e8d0 f:281818 g:684028 h:b07838 i:f0c868 k:080410 l:481028 m:a02038 o:70e0f0 q:f8f8f8 r:181028') }, draw() {
    const e = new Easel(112, 120), W = 'abcde', M = 'fghi';
    // arms with one joint too many, and two fingers each, for pinching
    for (const s of [-1, 1]) { const X = v => 56 + s * v; e.limb([[X(13), 46], [X(33), 34], [X(37), 56]], 4.6, 3, 'rabc', { round: 3, tex: 'folds', size: 4 }); e.limb([[X(37), 56], [X(48), 68], [X(38), 84]], 3, 2.2, 'abcd', { round: 3, tex: 'rings', size: 3 }); e.form([[X(37) - 4, 56], [X(37), 51], [X(37) + 4, 56], [X(37), 61]], 'bcde', { round: 3 }); for (const d of [0, 1]) e.limb([[X(38), 83], [X(d ? 46 : 31), 92], [X(40 - (d ? -2 : 1)), 103]], 2.5, 1, 'bcde', { round: 2 }); e.form([[X(38), 101], [X(41), 105], [X(39), 109], [X(36), 105]], 'imq', { glow: true, round: 2 }); }
    // the body: everybody's candles, run together
    e.form([[46, 40], [66, 40], [72, 58], [80, 80], [92, 112], [80, 109], [72, 118], [60, 111], [48, 119], [38, 110], [22, 114], [33, 80], [40, 58]], W, { round: 20, tex: 'folds', size: 7 });
    // and everybody
    const face = (x, y, s, t) => { e.form([[x - s, y - s * .8], [x - s * .4, y - s * 1.2], [x + s * .5, y - s * 1.15], [x + s, y - s * .6], [x + s * .8, y + s * .7], [x + t, y + s * 1.9], [x - s * .7, y + s * .8]], 'bcde', { round: s }); for (const u of [-.42, .42]) { e.form([[x + (u - .28) * s, y - s * .35], [x + u * s, y - s * .6], [x + (u + .28) * s, y - s * .3], [x + u * s, y + s * .35]], 'kk', { flat: true, line: false }); e.limb([[x + u * s, y + s * .2], [x + u * s, y + s * .9]], .6, .5, 'b', { line: false }); } e.form([[x - s * .3, y + s * .55], [x + s * .35, y + s * .5], [x + s * .3 + t * .4, y + s * 1.35], [x - s * .15 + t * .4, y + s * 1.4]], 'kkl', { flat: true, line: false }); e.limb([[x, y - s * 1.1], [x + 1, y - s * 1.1 - 4]], .9, .7, 'kr', { round: 1 }); };
    face(46, 66, 6.5, -2); face(66, 72, 7, 2); face(50, 90, 7.5, 1); face(71, 96, 6.5, -1); face(35, 101, 6, 2);
    // the smoke still coming off them
    for (const [x, y] of [[48, 54], [68, 60], [37, 90]]) e.limb([[x, y], [x + 3, y - 4], [x, y - 8], [x + 2, y - 11]], .7, .4, 'c', { line: false });
    // where a head ought to be, there is the thing they use
    e.limb([[56, 42], [56, 34]], 5, 4, 'abcd', { round: 3, tex: 'rings', size: 3 });
    e.form([[30, 36], [36, 24], [44, 12], [52, 4], [60, 4], [68, 12], [76, 24], [82, 36], [70, 40], [56, 42], [42, 40]], M, { round: 14, tex: 'rock', size: 8 }); e.limb([[56, 5], [56, 0]], 2.2, 3, M, { round: 2 }); e.limb([[38, 22], [56, 26], [74, 22]], 1, 1, 'fhi', { round: 1 });
    e.form([[32, 35], [44, 31], [56, 30], [68, 31], [80, 35], [70, 40], [56, 42], [42, 40]], 'kkl', { flat: true }); e.limb([[31, 36], [43, 31], [56, 30], [69, 31], [81, 36]], 1, 1, 'ghi', { round: 1 });
    // it is not empty
    for (const [x, y, r] of [[46, 36, 3], [56, 35, 4], [66, 36, 3]]) { e.form([[x - r, y], [x, y - r * .8], [x + r, y], [x, y + r * .8]], 'ooq', { glow: true, round: 2, line: false }); e.stamp(x, y - 1, 'k\nk\nk'); }
    teeth(e, [[36, 38], [56, 42], [76, 38]], 0, 6, 2.6, 'cde');
    drip(e, [[40, 40, 7], [72, 40, 9], [56, 43, 6]], 'kr', 1.1);
    return e.finish();
  } },
  // it has been building a stair, out of whatever it could find
  wright: { colors: { base: pal('a:181428 b:383450 c:605c78 d:9890a0 e:d8d0c8 f:201828 g:503c50 h:907480 i:d0b8b0 k:080410 l:501020 m:b02830 n:f08040 o:f8e080 q:f8f8f8') }, draw() {
    const e = new Easel(128, 120), S = 'abcde', F = 'fghi';
    // the stair goes up out of its back, and has people in it
    for (let i = 0; i < 7; i++) { const x = 72 + i * 7, y = 52 - i * 7.6; e.form([[x - 4, y], [x + 15, y - 3], [x + 16, y + 5], [x - 3, y + 9]], S, { round: 4, tex: 'rock', size: 5 }); e.limb([[x - 4, y], [x + 15, y - 3]], .8, .8, 'de', { line: false }); } for (const [x, y] of [[92, 42], [108, 24]]) { e.limb([[x, y], [x + 4, y + 9], [x + 1, y + 16]], 2, 1.4, F, { round: 2 }); claw(e, x + 1, y + 16, 1.7, 6, F, 'de', { n: 4, r: 1, spread: 1.4, curl: .4 }); }
    // arms, and then more arms
    const arm = (p, a, r = 5.4) => { e.limb(p, r, r * .6, F, { round: 4 }); claw(e, p[2][0], p[2][1], a, 11, F, 'cde', { n: 5, r: 1.7, spread: 1.6, curl: .3 }); };
    arm([[72, 58], [98, 62], [104, 84]], 1.4); arm([[70, 72], [92, 84], [96, 102]], 1.6, 4.6); arm([[34, 72], [16, 82], [10, 101]], 1.7, 4.6);
    // the legs are the first two steps
    for (const [x, y, w] of [[30, 104, 24], [58, 106, 26]]) { e.form([[x - 2, y - 14], [x + w - 4, y - 14], [x + w, y + 13], [x - 5, y + 13]], S, { round: 7, tex: 'rock', size: 6 }); e.limb([[x - 4, y], [x + w - 1, y]], .7, .7, 'a', { line: false }); }
    // the back is a wall that did not work out
    e.form([[30, 44], [44, 30], [64, 32], [80, 46], [84, 70], [78, 96], [54, 102], [32, 98], [24, 72]], F, { round: 18 });
    for (const v of [[[72, 42], [78, 56], [74, 74]], [[62, 36], [66, 46], [64, 54]], [[30, 66], [34, 74], [30, 88]]]) e.limb(v, .7, .5, 'l', { line: false });
    for (const [x, y, w] of [[32, 78, 14], [48, 82, 15], [64, 78, 14], [38, 89, 15], [55, 92, 15], [66, 52, 12], [70, 63, 11]]) { e.form([[x, y], [x + w, y], [x + w, y + 8], [x, y + 8]], S, { round: 3, tex: 'rock', size: 4 }); }
    // open in the middle, and mortared with teeth
    e.form([[36, 56], [50, 52], [62, 58], [58, 70], [46, 74], [36, 68]], 'kkl', { flat: true }); teeth(e, [[37, 57], [50, 53], [61, 59]], 0, 6, 3, 'cde'); teeth(e, [[38, 68], [47, 73], [57, 69]], 0, -6, 3, 'cde'); e.form([[43, 62], [50, 59], [56, 63], [50, 67]], 'mno', { glow: true, round: 3, line: false });
    // head: lowered, a level where its brow ought to be
    e.form([[28, 22], [34, 10], [48, 6], [60, 12], [62, 26], [56, 38], [46, 46], [34, 42], [28, 32]], F, { round: 11 });
    for (const [x, y] of [[38, 24], [53, 24]]) { e.form([[x - 6, y], [x, y - 5], [x + 6, y], [x, y + 5]], 'kk', { flat: true }); e.form([[x - 2.6, y], [x, y - 2.6], [x + 2.6, y], [x, y + 2.6]], 'noq', { glow: true, round: 2, line: false }); }
    e.form([[24, 14], [64, 11], [65, 18], [25, 21]], S, { round: 3, tex: 'rock', size: 5 }); e.form([[40, 14], [50, 13], [50, 17], [40, 18]], 'noq', { glow: true, round: 2 }); e.stamp(45, 14, 'k\nk\nk');
    e.form([[34, 33], [45, 31], [56, 33], [52, 44], [45, 50], [37, 44]], 'kkl', { flat: true }); teeth(e, [[34, 33], [45, 32], [56, 33]], 0, 5, 2.6, 'cde'); teeth(e, [[38, 44], [45, 49], [52, 44]], 0, -4, 2.3, 'cde');
    // the trowel arm comes across in front
    arm([[32, 54], [10, 50], [16, 72]], 1.2, 6); e.limb([[14, 80], [20, 74], [24, 70]], 1.8, 1.8, 'bcd', { round: 1 }); e.form([[16, 78], [20, 92], [9, 104], [1, 90], [6, 78]], 'bcdeq', { round: 4 }); e.form([[5, 86], [13, 90], [9, 102]], 'lmm', { round: 2, line: false });
    drip(e, [[9, 104, 9], [45, 50, 8], [50, 72, 7]], 'lm', 1.1);
    return e.finish();
  } },
};
