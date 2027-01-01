// Who keeps the four unlit things: the people they were made for, who never came. And two who would not leave.
import { Easel } from './easel.mjs';
import { pal, teeth, claw, drip, both } from './beasts.mjs';
const hole = (e, x, y, rx, ry, l = 'kk') => e.form([[x - rx, y], [x, y - ry], [x + rx, y], [x, y + ry]], l, { flat: true, line: false });
const lamp = (e, x, y, r, l = 'noq') => e.form([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], l, { glow: true, round: r, line: false });
const A = 'abcde', B = 'fghi', C = 'lmno';

/** The same hollow traveller four times: a cloak, ribs, a cold lantern where the heart goes, and no face. `gear` adds what makes it somebody. */
const nobody = (colors, back, gear) => ({ colors: { base: pal(colors) }, draw() {
  const e = new Easel(88, 112); back(e);
  // the cloak, gone to ribbons
  e.form([[32, 34], [22, 48], [14, 72], [6, 98], [13, 94], [16, 108], [25, 97], [31, 111], [40, 99], [49, 110], [56, 98], [66, 108], [69, 95], [78, 99], [70, 72], [62, 46], [54, 34]], B, { round: 11, tex: 'folds', size: 8, lift: -.06 });
  e.form([[34, 38], [30, 58], [26, 84], [33, 96], [44, 92], [54, 97], [60, 84], [56, 58], [52, 38]], 'kkf', { flat: true });
  // ribs, a spine, and the lantern
  e.limb([[43, 38], [43, 88]], 1.8, 1.3, A, { round: 2, tex: 'rings', size: 4 });
  for (let i = 0; i < 6; i++) both([[43, 42 + i * 5.4], [35 - i * .2, 40 + i * 5.4], [32 + i * .5, 46 + i * 5.4], [36, 49 + i * 5.2]], p => e.limb(p, 1.7, 1, A, { round: 2 }), 43);
  e.form([[36, 52], [43, 46], [50, 52], [50, 66], [43, 70], [36, 66]], 'kkl', { round: 3 }); lamp(e, 43, 60, 4.6); for (const x of [37, 43, 49]) e.limb([[x, 51], [x, 67]], .7, .7, 'hi', { line: false });
  e.limb([[36, 51], [43, 46], [50, 51]], 1.3, 1.3, 'ghi', { round: 2 }); e.limb([[36, 68], [50, 68]], 1.3, 1.3, 'ghi', { round: 2 });
  for (const [x, l] of [[30, 13], [37, 9], [48, 14], [56, 10]]) e.limb([[x, 86], [x + Math.sin(x) * 2, 92 + l]], 1.5, .6, 'fgh', { round: 2 });
  // no face. Something that remembers where one would go
  e.form([[30, 20], [34, 8], [44, 4], [54, 9], [58, 21], [54, 33], [45, 40], [35, 34]], A, { round: 10 });
  e.form([[35, 21], [39, 13], [46, 11], [53, 16], [54, 24], [50, 32], [45, 36], [38, 31]], 'kkl', { flat: true, line: false });
  teeth(e, [[39, 31], [45, 35], [51, 31]], 0, -5, 2.2, 'bde'); lamp(e, 42, 20, 2); lamp(e, 50, 21, 2.3); drip(e, [[42, 23, 7], [50, 24, 10]], 'no', .8);
  gear(e);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lamp(e, 43 + s * (27 + i * 5), 84 - i * 17 + s * 4, 1.2);
  return e.finish();
} });
const hand = (e, x, y, a) => claw(e, x, y, a, 7, 'bcd', 'de', { n: 4, r: 1.2, spread: 1.4, curl: .9 });
const strand = (e, l, ramp, r = 2.2) => l.forEach(p => e.limb(p, r, .7, ramp, { round: 2 }));

export const nobodies = {
  nobwren: nobody('a:201430 b:503c60 c:907888 d:d0b8a8 e:f8f0d8 f:300c28 g:701830 h:b83038 i:f07850 l:180c20 m:803028 n:d85828 o:f8a848 q:f8f0a0', e => {
    strand(e, [[[30, 14], [18, 12], [8, 20], [2, 16]], [[30, 20], [16, 24], [8, 34]], [[32, 10], [20, 2], [10, 4]]], 'mno', 3);
  }, e => {
    for (const p of [[[32, 15], [28, 2], [40, 8]], [[38, 9], [42, 0], [48, 8]], [[46, 8], [56, 0], [55, 12]], [[30, 22], [22, 14], [34, 12]]]) e.poly(p, 'mno', { round: 3 });
    e.limb([[58, 44], [68, 52], [72, 44]], 3.6, 2.4, B, { round: 3 }); e.poly([[70, 44], [75, 43], [84, 4], [80, 1]], 'cdeq', { round: 2 }); e.limb([[67, 41], [79, 46]], 1.7, 1.7, 'mno', { round: 2 }); hand(e, 72, 46, -2);
    e.limb([[29, 44], [18, 56], [14, 66]], 3.6, 2, B, { round: 3 }); hand(e, 14, 67, 1.9);
  }),
  nobsable: nobody('a:241030 b:583460 c:a07090 d:d8b0b0 e:f8f0e0 f:280830 g:601850 h:a82868 i:e87088 l:140c28 m:204880 n:4898c8 o:a0e8e8 q:f8f8e0', e => {
    e.limb([[50, 8], [30, 0], [12, 6], [2, 22]], 4.2, 1.2, 'hie', { round: 4, tex: 'folds', size: 3 });
  }, e => {
    e.form([[18, 15], [32, 9], [52, 7], [72, 12], [64, 18], [46, 17], [30, 20]], B, { round: 4 }); e.form([[31, 11], [36, 1], [50, 0], [56, 9], [46, 13]], B, { round: 5 }); e.limb([[32, 11], [45, 13], [56, 9]], 1.1, 1.1, 'no', { line: false });
    e.limb([[58, 44], [68, 48], [75, 40]], 3.2, 2, B, { round: 3 }); e.limb([[74, 42], [85, 8]], 1.1, .5, 'deq', { round: 1 }); e.limb([[70, 38], [75, 43], [80, 40]], 1.4, 1.4, 'no', { round: 2 }); hand(e, 74, 42, -1.7);
    e.limb([[29, 44], [16, 50], [10, 44]], 3.2, 2, B, { round: 3 }); hand(e, 10, 44, -1.8); e.form([[3, 32], [6, 22], [10, 12], [13, 22], [17, 32], [10, 40]], 'mnoq', { glow: true, round: 7 });
  }),
  nobbram: nobody('a:181c38 b:404868 c:7c84a0 d:b8c0c8 e:f8f8e8 f:281c10 g:684018 h:b88028 i:f0d060 l:101020 m:484878 n:8888c8 o:c8d0f0 q:f8f8f8', e => {
    e.form([[20, 36], [42, 30], [66, 36], [70, 48], [58, 52], [28, 52], [16, 48]], 'bcd', { round: 7 });
  }, e => {
    e.form([[27, 22], [30, 7], [44, 1], [58, 7], [61, 22], [57, 33], [54, 21], [44, 19], [34, 21], [31, 33]], 'bcde', { round: 7 }); e.poly([[41, 2], [47, 2], [46, 26], [42, 26]], 'hi', { round: 2 }); e.limb([[44, 2], [34, -2], [22, 6], [18, 16]], 2.6, 1, 'hi', { round: 3, tex: 'folds', size: 3 });
    both([[30, 36], [18, 36], [13, 45], [20, 52], [31, 48]], p => e.form(p, 'bcde', { round: 6 }), 44);
    e.limb([[67, 48], [75, 58], [76, 48]], 3.6, 2.6, 'bcd', { round: 3 }); e.limb([[75, 66], [77, 18]], 1.7, 1.5, 'fgh', { round: 2 }); e.form([[68, 20], [70, 8], [78, 5], [86, 10], [86, 20], [77, 25]], 'bcde', { round: 6 }); for (const [x, y, a, b] of [[69, 14, -5, 0], [77, 6, 0, -5], [72, 22, -3, 4], [83, 22, 2, 4]]) e.poly([[x - b * .5, y - a * .5], [x + b * .5, y + a * .5], [x + a, y + b]], 'de', { round: 2 }); hand(e, 76, 50, -1.8);
    // a shield, with somebody's face worn smooth on it
    e.form([[1, 52], [13, 46], [27, 52], [27, 72], [21, 86], [13, 95], [6, 86], [1, 72]], 'bcde', { round: 7 }); e.form([[5, 55], [13, 50], [23, 55], [23, 71], [13, 87], [5, 71]], 'fgh', { round: 5 }); hole(e, 10, 64, 2, 2.6); hole(e, 18, 64, 2, 2.6); e.form([[9, 74], [14, 71], [19, 74], [14, 80]], 'kk', { flat: true, line: false });
  }),
  nobmaeve: nobody('a:1c1838 b:4c4878 c:8c88b0 d:c8c8d8 e:f8f8f0 f:180c38 g:3c2070 h:7048a8 i:b890d8 l:100c28 m:285878 n:50a0a0 o:a8e8b0 q:f8f8d0', e => {
    strand(e, [[[32, 14], [20, 34], [20, 60], [10, 84]], [[34, 10], [24, 30], [28, 58], [20, 92]], [[54, 12], [64, 32], [60, 60], [70, 90]], [[52, 8], [70, 26], [68, 52], [78, 78]]], 'bcde', 3.2);
  }, e => {
    strand(e, [[[44, 4], [32, 8], [27, 24], [30, 44]], [[44, 4], [56, 8], [60, 24], [56, 46]], [[42, 5], [36, 12], [33, 30], [25, 52]]], 'cde', 2.6);
    e.limb([[58, 46], [68, 54], [74, 46]], 3, 2, B, { round: 3 }); e.limb([[70, 104], [75, 46], [77, 16]], 1.6, 1.4, 'fgh', { round: 2, tex: 'bark', size: 3 }); e.limb([[77, 18], [68, 12], [72, 1], [82, 2], [86, 12], [78, 15]], 1.6, 1, 'ghi', { round: 2 }); lamp(e, 77, 9, 3.6, 'noq'); hand(e, 75, 47, -1.9);
    // the book it has nearly finished
    e.limb([[29, 46], [18, 58], [16, 66]], 3, 2, B, { round: 3 }); e.poly([[0, 66], [13, 70], [13, 84], [0, 79]], 'cde', { round: 3 }); e.poly([[14, 70], [28, 64], [28, 78], [14, 84]], 'de', { round: 3 }); for (let i = 0; i < 4; i++) { e.limb([[3, 70 + i * 3], [11, 73 + i * 3]], .5, .5, 'f', { line: false }); if (i < 2) e.limb([[17, 73 + i * 3], [25, 69 + i * 3]], .5, .5, 'f', { line: false }); } hand(e, 15, 68, 1.5);
  }),
  // he came for one night
  longguest: { colors: { base: pal('a:281838 b:604860 c:a08080 d:d8b8a0 e:f8f0d8 f:182050 g:385090 h:7090c0 i:c0d8e0 l:381020 m:803040 n:c86050 o:f0c070 q:f8f8c0') }, draw() {
    const e = new Easel(124, 116), N = 'abcd';
    // the bed, which is much too short
    for (const x of [6, 52]) e.limb([[x, 58], [x, 113]], 3, 2.4, 'lmn', { round: 2, tex: 'bark', size: 3 }); e.form([[3, 62], [8, 46], [28, 40], [50, 46], [56, 62], [54, 84], [4, 84]], 'lmn', { round: 7, tex: 'bark', size: 5 }); lamp(e, 29, 50, 2.4, 'mno');
    e.form([[2, 76], [20, 68], [50, 72], [84, 76], [104, 84], [108, 104], [98, 110], [80, 105], [62, 113], [44, 106], [22, 113], [4, 104]], 'fghi', { round: 13, tex: 'folds', size: 9 });
    // whatever it has under the blanket
    for (const [x, y, r] of [[26, 84, 8], [50, 88, 9], [76, 90, 8]]) e.form([[x - r, y + 3], [x, y - r], [x + r, y + 3], [x, y + 7]], 'ghi', { round: 8, line: false }); for (const [x, y] of [[12, 92], [38, 98], [64, 100], [90, 96]]) { hole(e, x, y, 4, 3, 'kl'); lamp(e, x, y, 1.3); }
    // feet
    for (const [x, y] of [[98, 102], [107, 94]]) { e.limb([[x - 6, y], [x + 6, y - 2]], 4, 3, N, { round: 4 }); for (let i = 0; i < 4; i++) { e.limb([[x + 6, y - 5 + i * 2.6], [x + 13 - i, y - 8 + i * 3]], 1.6, 1.2, N, { round: 2 }); e.stamp(Math.round(x + 13 - i), Math.round(y - 9 + i * 3), 'q'); } }
    // the neck goes up, and along, and comes back to see who is there
    e.limb([[28, 76], [18, 52], [30, 30], [54, 34], [66, 50], [84, 48], [90, 32]], 7.5, 5, N, { round: 7, tex: 'rings', size: 5 }); for (const [x, y] of [[20, 62], [20, 45], [34, 31], [52, 34], [64, 47], [80, 49]]) e.limb([[x - 3, y], [x + 3, y + 2]], .8, .8, 'a', { line: false });
    // arms, folded very politely, as many as would fit
    for (const [p, a] of [[[[36, 76], [52, 62], [70, 76]], .7], [[[24, 78], [44, 72], [60, 84]], .8], [[[44, 80], [72, 66], [92, 80]], .6], [[[14, 78], [8, 96], [20, 104]], .2]]) { e.limb(p, 3.4, 2.2, N, { round: 3 }); const q = p[2]; claw(e, q[0], q[1], a, 11, N, 'de', { n: 5, r: 1.4, spread: 1.5, curl: .5 }); }
    // the head, and the nightcap
    e.form([[74, 20], [80, 8], [94, 4], [108, 10], [112, 24], [106, 40], [94, 46], [80, 38]], 'bcde', { round: 11 }); hole(e, 89, 21, 5.5, 6.5); hole(e, 104, 21, 4.6, 6); lamp(e, 90, 21, 2); lamp(e, 104, 21, 1.8);
    e.form([[80, 30], [94, 33], [110, 29], [105, 41], [94, 44], [84, 39]], 'kkl', { flat: true }); teeth(e, [[81, 31], [94, 34], [109, 30]], 0, 6, 3.4, 'deq'); teeth(e, [[86, 40], [94, 43], [104, 40]], 0, -4, 3, 'deq');
    e.form([[72, 16], [78, 4], [92, -2], [106, 2], [111, 13], [96, 9], [84, 12]], 'ghi', { round: 6 }); e.limb([[80, 4], [68, 4], [62, 16], [64, 26]], 4, 1.6, 'ghi', { round: 3 }); lamp(e, 64, 28, 3.4, 'mno'); e.limb([[72, 16], [90, 10], [111, 14]], 2, 2, 'ie', { round: 2 });
    // a candle, so as not to be any trouble
    e.limb([[108, 64], [108, 82]], 2.4, 2.4, 'de', { round: 2 }); e.form([[105, 60], [108, 50], [111, 60], [108, 65]], 'noq', { glow: true, round: 4 }); drip(e, [[106, 68, 6], [110, 70, 9]], 'de', 1); e.limb([[92, 82], [102, 86], [108, 83]], 2.6, 2, N, { round: 3 });
    return e.finish();
  } },
  // the one hour that nobody has ever stayed awake for
  lasthour: { colors: { base: pal('a:101838 b:304070 c:6088a8 d:a8d0d8 e:f0f8f8 f:181020 g:403050 h:786880 i:c0b0b8 l:281838 m:684060 n:b07080 o:f0b890 q:f8f0c0') }, draw() {
    const e = new Easel(128, 120);
    // snow coming off it like a cloak
    e.form([[40, 30], [22, 50], [10, 84], [2, 116], [20, 106], [32, 118], [50, 108], [66, 118], [84, 106], [100, 117], [122, 110], [110, 74], [96, 44], [84, 30]], 'fghi', { round: 15, tex: 'folds', size: 10 });
    e.form([[20, 64], [34, 52], [30, 84], [12, 108], [8, 98]], 'bcde', { round: 7, tex: 'folds', size: 6 }); e.form([[98, 52], [112, 76], [122, 104], [110, 98], [100, 80]], 'bcde', { round: 7, tex: 'folds', size: 6 });
    // pendulum and weights, in a case with no door
    e.form([[46, 54], [64, 48], [82, 54], [84, 92], [74, 106], [54, 106], [44, 92]], 'kkf', { flat: true }); e.limb([[64, 50], [58, 88]], 1.2, 1.2, 'hi', { round: 1 }); e.form([[50, 90], [58, 82], [66, 90], [58, 99]], 'mno', { round: 6 }); hole(e, 56, 89, 1.5, 2); hole(e, 61, 89, 1.5, 2); e.limb([[55, 94], [58, 96], [62, 94]], .8, .8, 'k', { line: false });
    for (const [x, y] of [[50, 74], [76, 68], [74, 88]]) { e.limb([[x, 52], [x, y]], .6, .6, 'hi', { line: false }); e.form([[x - 4, y + 2], [x, y - 3], [x + 4, y + 2], [x + 3, y + 8], [x - 3, y + 8]], 'bcd', { round: 4 }); e.limb([[x - 5, y + 4], [x + 5, y + 4]], 1, 1, 'de', { line: false }); hole(e, x - 1, y + 7, 1.6, 1.6); }
    // helmets of everybody who nearly made it
    for (const [x, y] of [[30, 98], [46, 110], [84, 110], [101, 99]]) { e.form([[x - 8, y + 4], [x - 6, y - 5], [x, y - 8], [x + 6, y - 5], [x + 8, y + 4]], 'bcde', { round: 6 }); hole(e, x, y + 3, 5, 2.6); lamp(e, x - 2, y + 3, .9); lamp(e, x + 2, y + 3, .9); }
    // the face: a clock that has stopped being one
    e.form([[38, 28], [44, 10], [64, 2], [84, 10], [90, 28], [84, 46], [64, 55], [44, 46]], 'fghi', { round: 9 }); e.form([[44, 28], [49, 14], [64, 8], [79, 14], [84, 28], [79, 42], [64, 49], [49, 42]], 'cdee', { round: 14 });
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; e.limb([[64 + Math.cos(a) * 15.5, 28 + Math.sin(a) * 15.5], [64 + Math.cos(a) * 18, 28 + Math.sin(a) * 18]], .9, .9, 'k', { line: false }); }
    hole(e, 55, 24, 4.6, 6); hole(e, 73, 24, 4.6, 6); lamp(e, 55, 25, 2); lamp(e, 73, 25, 2); drip(e, [[54, 30, 9], [74, 30, 7]], 'bc', 1);
    e.form([[50, 35], [64, 39], [78, 35], [73, 45], [64, 47], [55, 45]], 'kkl', { flat: true }); teeth(e, [[51, 36], [64, 40], [77, 36]], 0, 5, 3, 'deq'); teeth(e, [[56, 45], [64, 47], [72, 45]], 0, -4, 3, 'deq');
    // where the hands went
    for (const s of [-1, 1]) { const X = x => 64 + s * x; e.limb([[X(24), 42], [X(44), 46], [X(52), 30], [X(46), 16]], 3.6, 1.8, 'abcd', { round: 3, tex: 'bark', size: 4 }); e.poly([[X(43), 18], [X(50), 17], [X(s > 0 ? 54 : 44), s > 0 ? -2 : 3]], 'cde', { round: 2 }); claw(e, X(46), 20, s > 0 ? -1.5 : -1.7, 9, 'bcd', 'de', { n: 4, r: 1.2, spread: 1.8, curl: s * .5 });
      for (const p of [[[16, 7], [24, -1], [34, -2]], [[20, 2], [22, -6]], [[22, 12], [34, 6], [38, -1]]]) e.limb(p.map(([x, y]) => [X(x), y]), 2, .8, 'bcde', { round: 2 }); }
    for (const [x, l] of [[46, 10], [54, 15], [64, 9], [72, 16], [81, 11]]) e.poly([[x - 2, 51], [x + 2, 51], [x, 51 + l]], 'cde', { round: 2 });
    return e.finish();
  } },
};
