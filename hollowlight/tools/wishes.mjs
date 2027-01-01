// What answers at the bottom of Dustwell's well, what rows the boat to Glassford, and who else is sitting at the eighth fire.
import { Easel } from './easel.mjs';
import { pal, teeth, claw, drip, both } from './beasts.mjs';
const { sin, cos, PI } = Math, A = 'abcde', B = 'fghi', C = 'lmno';
const hole = (e, x, y, rx, ry, l = 'kk') => e.form([[x - rx, y], [x, y - ry], [x + rx, y], [x, y + ry]], l, { flat: true, line: false });
const lamp = (e, x, y, r, l = 'noq') => e.form([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], l, { glow: true, round: r, line: false });
/** A coin, with a small face on it that is not a king's. */
const coin = (e, x, y, r, l = 'mno', face = true) => { e.form([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], l, { round: r * .5 }); if (face && r > 3) { hole(e, x - r * .32, y - r * .15, r * .18, r * .24); hole(e, x + r * .32, y - r * .15, r * .18, r * .24); e.limb([[x - r * .35, y + r * .4], [x, y + r * .28], [x + r * .35, y + r * .4]], .6, .6, 'k', { line: false }); } };

export const wishes = {
  // ---- somebody leaned over too far, a long time ago, and has been climbing since
  drowner: { colors: { base: pal('a:203040 b:406070 c:7898a0 d:b0c8c0 e:e8f8e8 f:100c20 g:201c38 h:383858 i:606888 l:283848 m:486068 n:789890 o:b0c8b0 q:f0f0a0') }, draw() {
    const e = new Easel(88, 112);
    // the dress has no end: it goes back down into the water
    e.form([[30, 46], [44, 40], [58, 46], [64, 70], [72, 94], [84, 108], [62, 104], [46, 111], [30, 104], [6, 109], [18, 92], [24, 68]], C, { round: 12, tex: 'folds', size: 7 });
    for (const [x, y] of [[36, 62], [44, 64], [52, 62]]) e.limb([[x - 6, y + (x - 44) * .2], [x, y - 2], [x + 6, y - (x - 44) * .2]], .8, .8, 'l', { line: false });
    for (const [p, a] of [[[[28, 50], [10, 56], [6, 80]], 1.6], [[[60, 50], [76, 42], [80, 18]], -1.5]]) { e.limb(p, 4, 2.4, A, { round: 3, tex: 'bark', size: 5 }); claw(e, p[2][0], p[2][1], a, 17, 'abcd', 'deq', { n: 5, r: 1.6, spread: 1.4, curl: .25 }); }
    // the head hangs on one side; what is under the hair is mostly mouth
    e.form([[30, 30], [33, 14], [44, 7], [56, 12], [60, 28], [55, 44], [45, 52], [35, 44]], A, { round: 11 });
    hole(e, 38, 25, 4.6, 5.4); hole(e, 52, 25, 4.6, 5.4); lamp(e, 39, 27, 1.8, 'deq'); lamp(e, 52, 27, 1.8, 'deq');
    e.form([[36, 35], [45, 32], [54, 35], [53, 50], [45, 57], [37, 50]], 'kkf', { flat: true }); teeth(e, [[37, 36], [45, 34], [53, 36]], 0, 5, 2.6, 'deq'); teeth(e, [[38, 50], [45, 55], [52, 50]], 0, -5, 2.6, 'deq');
    // hair, and it is wet, and it is longer than she is
    for (const [p, r] of [[[[44, 6], [28, 14], [24, 44], [14, 72]], 5], [[[46, 6], [62, 14], [64, 46], [70, 74]], 5], [[[42, 7], [33, 20], [32, 50], [28, 84]], 3.6], [[[48, 7], [58, 22], [57, 54], [60, 88]], 3.6], [[[45, 6], [44, 24], [46, 44]], 2], [[[40, 8], [40, 22], [37, 40]], 1.3]]) e.limb(p, r, .8, B, { round: 3, tex: 'bark', size: 4 });
    drip(e, [[6, 98, 9], [14, 74, 9], [70, 76, 10], [28, 86, 8], [60, 90, 9], [45, 58, 9]], 'cde', 1.3); return e.finish();
  } },
  // ---- it eats what people throw in
  coinmaw: { colors: { base: pal('a:182818 b:385030 c:688048 d:a8b070 e:e8e8b8 f:301028 g:682848 h:b05868 i:f0a8a0 l:482010 m:905018 n:d89830 o:f8d868 q:f8f8d0') }, draw() {
    const e = new Easel(108, 88);
    for (const s of [0, 1]) { const x = s ? 92 : 16; e.form([[x - 13, 62], [x, 48], [x + 13, 62], [x + 8, 78], [x - 8, 78]], A, { round: 9, tex: 'rock', size: 6 }); claw(e, x, 76, 1.57, 12, 'abcd', 'deq', { n: 4, r: 2.4, spread: 2.2, curl: 0 }); }
    e.form([[10, 46], [18, 24], [36, 14], [54, 18], [72, 14], [90, 24], [98, 46], [96, 68], [78, 80], [54, 83], [30, 80], [12, 68]], A, { round: 18, tex: 'rock', size: 7 });
    for (const [x, y, r] of [[22, 36, 3], [30, 24, 2.4], [86, 34, 3], [78, 23, 2.2], [54, 26, 2.6], [46, 22, 1.6], [92, 50, 2.4], [15, 52, 2.4]]) e.form([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], 'cde', { round: 2 });
    both([[24, 16], [34, 4], [44, 16], [34, 25]], p => e.form(p, A, { round: 7 }), 54); for (const x of [34, 74]) { coin(e, x, 14, 7.4, 'mno', false); e.limb([[x, 9], [x, 19]], 1.3, 1.3, 'k', { line: false }); }
    // the mouth goes the whole way round
    e.form([[12, 46], [30, 40], [54, 43], [78, 40], [96, 46], [90, 66], [72, 76], [54, 78], [36, 76], [18, 66]], 'kkf', { flat: true });
    e.form([[30, 66], [44, 58], [64, 58], [80, 66], [70, 75], [54, 77], [38, 75]], B, { round: 7 }); for (const [x, y, r] of [[36, 64, 5], [70, 63, 5.5], [47, 58, 5], [60, 56, 5.6], [54, 67, 6], [43, 70, 4.4], [66, 71, 4.6]]) coin(e, x, y, r);
    teeth(e, [[14, 46], [32, 41], [54, 44], [76, 41], [94, 46]], 0, 9, 4.6, 'deq'); teeth(e, [[20, 67], [37, 76], [54, 78], [71, 76], [88, 67]], 0, -8, 4.6, 'deq');
    // and a hand, holding one out
    e.limb([[54, 74], [57, 80], [50, 84]], 2.4, 2, B, { round: 2 }); drip(e, [[24, 70, 9], [84, 70, 10], [54, 79, 8]], 'hi', 1.4); return e.finish();
  } },
  // ---- a coat. That is the trouble with it
  emptycoat: { colors: { base: pal('a:403010 b:806018 c:c09828 d:e8c850 e:f8f0a8 f:181428 g:303048 h:585870 i:9090a0 l:201020 m:503048 n:886880 o:c8a8b0 q:b0f8e8') }, draw() {
    const e = new Easel(88, 112);
    for (const [x, s] of [[32, -1], [56, 1]]) { e.form([[x - 6, 92], [x + 6, 92], [x + 6 + (s > 0 ? 7 : 0), 108], [x - 6 - (s < 0 ? 7 : 0), 108]], B, { round: 4 }); e.limb([[x - 6, 93], [x + 6, 93]], 1.4, 1.4, 'hi', { round: 1 }); }
    e.form([[28, 34], [44, 30], [60, 34], [68, 56], [70, 80], [78, 98], [58, 94], [44, 99], [30, 94], [10, 98], [18, 80], [20, 56]], A, { round: 13, tex: 'folds', size: 9 });
    // it has come undone, and there is room in there
    e.form([[39, 38], [44, 34], [49, 38], [54, 66], [52, 95], [44, 98], [36, 95], [34, 66]], 'kkf', { flat: true }); for (let i = 0; i < 5; i++) { const y = 50 + i * 9; teeth(e, [[36, y - 3], [35, y + 5]], 7, 1, 4, 'nod'); teeth(e, [[52, y - 3], [53, y + 5]], -7, 1, 4, 'nod'); }
    for (const [x, y, r] of [[42, 84, 1.8], [47, 86, 1.4], [44, 76, 1.2]]) lamp(e, x, y, r, 'ihq');
    for (const [p, a] of [[[[24, 42], [8, 54], [10, 74]], 1.5], [[[64, 42], [80, 50], [74, 70]], 1.8]]) { e.limb(p, 6, 6.6, A, { round: 5, tex: 'folds', size: 6 }); const [x, y] = p[2]; hole(e, x, y + 3, 5.6, 3.4); claw(e, x, y + 2, a, 17, 'lmno', 'oq', { n: 4, r: 1.3, spread: 1, curl: .2 }); }
    // the collar is up, and the hat is on. In between is a long way down
    e.form([[24, 36], [28, 20], [44, 26], [60, 20], [64, 36], [54, 42], [44, 38], [34, 42]], 'bcde', { round: 5 }); e.form([[30, 24], [44, 17], [58, 24], [55, 36], [44, 39], [33, 36]], 'kkf', { flat: true });
    lamp(e, 38, 27, 2.5, 'hiq'); lamp(e, 50, 27, 2.5, 'hiq'); for (const [x, y] of [[44, 33], [41, 35], [48, 34]]) lamp(e, x, y, .9, 'hiq');
    e.form([[14, 20], [30, 14], [44, 12], [58, 14], [76, 22], [60, 23], [44, 20], [28, 22]], A, { round: 4 }); e.form([[29, 15], [33, 3], [44, 0], [55, 3], [59, 16], [44, 18]], A, { round: 7 }); drip(e, [[16, 21, 10], [73, 23, 12], [28, 95, 9], [62, 94, 9]], 'hiq', 1.2); return e.finish();
  } },
  // ---- you counted the tents before you slept
  tentling: { colors: { base: pal('a:281c20 b:584030 c:907050 d:c8a880 e:f0e0c0 f:200818 g:581028 h:a82838 i:f07868 l:201828 m:504050 n:888088 o:c8c0b8 q:f8d868') }, draw() {
    const e = new Easel(120, 96);
    // legs: tent poles, with hands on the ends
    for (const [p, a] of [[[[26, 62], [8, 58], [10, 82]], 1.6], [[[36, 70], [20, 76], [26, 90]], 1.5], [[[94, 62], [112, 58], [110, 82]], 1.5], [[[84, 70], [100, 76], [94, 90]], 1.6]]) { e.limb(p, 2.6, 2, C, { round: 2, tex: 'bark', size: 4 }); claw(e, p[2][0], p[2][1], a, 9, 'lmn', 'oe', { n: 4, r: 1.3, spread: 2, curl: 0 }); }
    for (const s of [0, 1]) e.limb([[60, 12], [s ? 76 : 44, 0]], 1.8, 1.3, C, { round: 2 });
    e.form([[60, 6], [74, 24], [88, 50], [104, 80], [84, 84], [60, 86], [36, 84], [16, 80], [32, 50], [46, 24]], A, { round: 14, tex: 'folds', size: 12 });
    for (const [x, y, w] of [[36, 62, 8], [86, 52, 7]]) { e.poly([[x - w / 2, y - w / 2], [x + w / 2, y - w / 2 + 1], [x + w / 2, y + w / 2], [x - w / 2, y + w / 2 - 1]], 'bcd', { round: 2 }); for (let i = 0; i < 3; i++) e.limb([[x - w / 2 - 1, y - w / 2 + i * 3], [x - w / 2 + 2, y - w / 2 + i * 3]], .5, .5, 'a', { line: false }); }
    // the flaps open sideways
    e.form([[60, 20], [72, 42], [80, 68], [74, 84], [60, 86], [46, 84], [40, 68], [48, 42]], 'kkf', { flat: true }); e.form([[50, 74], [60, 66], [70, 74], [68, 84], [60, 88], [52, 84]], B, { round: 6 }); e.limb([[60, 72], [60, 84]], .8, .8, 'f', { line: false });
    teeth(e, [[59, 23], [48, 44], [41, 68], [46, 83]], 10, 1, 5, 'deq'); teeth(e, [[61, 23], [72, 44], [79, 68], [74, 83]], -10, 1, 5, 'deq');
    for (const [x, y, r] of [[56, 48, 2.6], [64, 48, 2.6], [60, 41, 1.5], [53, 57, 1.5], [67, 57, 1.5]]) lamp(e, x, y, r, 'hiq');
    // somebody's boots are still on
    for (const [x, t] of [[52, -.3], [67, .3]]) e.form([[x - 3, 78], [x + 3, 78], [x + 4, 88], [x + 4 + t * 20, 93], [x - 4 + t * 12, 93], [x - 4, 87]], C, { round: 3 }); drip(e, [[46, 82, 8], [75, 82, 8]], 'hi', 1.2); return e.finish();
  } },
  // ---- one, two, three, four
  tallyman: { colors: { base: pal('a:382838 b:706068 c:a89898 d:d8c8c0 e:f8f0e8 f:280818 g:701028 h:b83038 i:f08070 l:181828 m:383850 n:686880 o:a0a0b0 q:f8f070') }, draw() {
    const e = new Easel(84, 116);
    for (const p of [[[36, 74], [26, 90], [32, 110]], [[48, 74], [60, 90], [52, 110]]]) { e.limb(p, 4, 2.4, A, { round: 3, tex: 'bark', size: 5 }); claw(e, p[2][0], p[2][1], 1.57, 8, 'abc', 'de', { n: 4, r: 1.4, spread: 2.4, curl: 0 }); }
    e.form([[28, 38], [42, 32], [56, 38], [54, 56], [50, 78], [42, 82], [34, 78], [30, 56]], A, { round: 9 });
    // somebody has been keeping count, and has used a knife
    for (const [x, y] of [[33, 43], [44, 43], [34, 55], [44, 56], [37, 67]]) { for (let i = 0; i < 4; i++) e.limb([[x + i * 2.2, y], [x + i * 2.2, y + 7]], .6, .6, 'h', { line: false }); e.limb([[x - 1, y + 6], [x + 8, y + 1]], .6, .6, 'g', { line: false }); }
    // five arms. It is very proud of them
    for (const [p, a] of [[[[30, 42], [12, 48], [10, 72]], 1.5], [[[54, 42], [72, 48], [76, 70]], 1.6], [[[30, 46], [18, 66], [22, 86]], 1.5], [[[54, 46], [66, 68], [62, 88]], 1.6], [[[52, 38], [70, 30], [70, 12]], -1.5]]) { e.limb(p, 3, 1.8, A, { round: 2, tex: 'bark', size: 5 }); claw(e, p[2][0], p[2][1], a, 13, 'bcd', 'eq', { n: 5, r: 1.2, spread: 1.6, curl: .15 }); }
    // the face is a tally too: four lines down, and one across
    e.form([[28, 18], [34, 5], [44, 2], [54, 8], [56, 24], [50, 38], [42, 42], [33, 36]], 'bcde', { round: 11 }); for (const x of [34, 40, 46, 51]) e.limb([[x, 9 + Math.abs(x - 43) * .3], [x - .6, 33 - Math.abs(x - 43) * .5]], 1.3, 1.3, 'k', { line: false }); for (const [x, y] of [[34, 18], [40, 15], [46, 17], [51, 20]]) lamp(e, x, y, 1.3, 'hiq');
    e.limb([[28, 31], [42, 25], [57, 18]], 2, 2, 'kf', { line: false }); teeth(e, [[30, 30], [42, 25], [56, 18]], 1, 4, 2.6, 'eq'); drip(e, [[36, 34, 7], [47, 30, 9]], 'hi', 1.1); return e.finish();
  } },
  // ---- it has never once said no
  wishing: { colors: { base: pal('a:183038 b:386870 c:78a8a0 d:b8d8c0 e:f0f8e0 f:200c20 g:582040 h:a84058 i:f09890 l:402010 m:885018 n:d89828 o:f8d860 q:f8f8c8') }, draw() {
    const e = new Easel(128, 120);
    // more of them behind, all reaching
    for (const [p, a] of [[[[20, 84], [8, 52], [16, 22]], -1.4], [[[108, 84], [120, 52], [112, 20]], -1.7], [[[32, 80], [26, 44], [34, 12]], -1.5], [[[96, 80], [102, 44], [94, 12]], -1.6]]) { e.limb(p, 4, 2.4, A, { round: 3, tex: 'bark', size: 6, lift: -.12 }); claw(e, p[2][0], p[2][1], a, 15, 'abcd', 'deq', { n: 5, r: 1.7, spread: 1.5, curl: .2 }); }
    e.form([[30, 62], [34, 34], [48, 16], [64, 11], [80, 16], [94, 34], [98, 62], [92, 90], [64, 102], [36, 90]], A, { round: 24 });
    for (const [x0, y0, x1, y1] of [[48, 20, 56, 27], [80, 20, 72, 27], [38, 52, 46, 58], [90, 52, 82, 58]]) e.limb([[x0, y0], [x1, y1]], .8, .8, 'a', { line: false });
    // coins on its eyes, as one does
    for (const s of [-1, 1]) { hole(e, 64 + s * 17, 43, 12.5, 12); coin(e, 64 + s * 17, 43, 10.5); } hole(e, 60, 57, 1.6, 2.6); hole(e, 68, 57, 1.6, 2.6);
    // the mouth, and the one inside it, and the one inside that
    e.form([[40, 66], [64, 60], [88, 66], [86, 88], [64, 102], [42, 88]], 'kkf', { flat: true }); teeth(e, [[41, 67], [64, 61], [87, 67]], 0, 10, 4.8, 'deq'); e.form([[50, 78], [64, 73], [78, 78], [76, 92], [64, 99], [52, 92]], B, { round: 6 }); e.form([[54, 81], [64, 77], [74, 81], [72, 91], [64, 95], [56, 91]], 'kkf', { flat: true }); teeth(e, [[55, 81], [64, 78], [73, 81]], 0, 5, 3, 'deq'); teeth(e, [[57, 91], [64, 94], [71, 91]], 0, -4, 3, 'deq'); lamp(e, 64, 87, 2.2, 'hiq');
    // the well: it has pushed some of the stones out
    for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, x = 64 + u * 52, y = 100 + (1 - u * u) * 9; e.form([[x - 8, y - 6], [x + 7, y - 7], [x + 8, y + 6], [x - 7, y + 7]], 'fabc', { round: 5, tex: 'rock', size: 5 }); } for (let i = 0; i < 8; i++) { const x = 15 + i * 14; e.form([[x - 8, 109], [x + 6, 110], [x + 7, 122], [x - 7, 122]], 'fab', { round: 5, tex: 'rock', size: 5 }); }
    for (const [x, a] of [[28, 1.5], [44, 1.55], [84, 1.6], [100, 1.65]]) { e.limb([[x, 88], [x + (x < 64 ? -1 : 1) * 3, 99]], 3.6, 3, A, { round: 3 }); claw(e, x + (x < 64 ? -3 : 3), 98, a, 12, 'bcde', 'eq', { n: 4, r: 1.8, spread: 1.1, curl: 0 }); }
    for (const [x, y, r] of [[56, 112, 4.4], [70, 114, 4.8], [38, 116, 4], [90, 116, 4.2], [12, 117, 3.6], [116, 116, 4]]) coin(e, x, y, r); drip(e, [[47, 53, 14], [81, 53, 15], [44, 88, 10], [84, 88, 9]], 'mno', 1.5); return e.finish();
  } },
  // ---- the ferry goes whether or not there is anybody rowing
  ferrycoat: { colors: { base: pal('a:101c28 b:283848 c:486070 d:8098a0 e:c8d8d0 f:281020 g:502038 h:884858 i:c89090 l:281810 m:584028 n:987048 o:d8b880 q:f8e880') }, draw() {
    const e = new Easel(128, 120);
    e.limb([[112, 2], [100, 60], [92, 118]], 2, 2, C, { round: 2, tex: 'bark', size: 5 }); e.form([[108, -4], [117, 0], [114, 18], [107, 16]], 'mno', { round: 3 });
    e.form([[40, 34], [62, 26], [84, 34], [94, 58], [98, 84], [108, 106], [62, 112], [18, 106], [28, 84], [30, 58]], A, { round: 18, tex: 'folds', size: 11 });
    // inside there are seats. All of them are taken
    e.form([[52, 42], [62, 36], [72, 42], [80, 72], [78, 104], [62, 108], [46, 104], [44, 72]], 'kkf', { flat: true }); for (const [x, y, s] of [[55, 58, 5], [69, 60, 5], [52, 75, 5.5], [64, 72, 5], [73, 78, 5.2], [57, 90, 5.6], [70, 93, 5.4]]) { e.form([[x - s, y - s * .6], [x, y - s * 1.1], [x + s, y - s * .6], [x + s * .7, y + s * .7], [x, y + s * 1.2], [x - s * .7, y + s * .7]], 'fghi', { round: s * .9 }); hole(e, x - s * .4, y - s * .2, s * .25, s * .3); hole(e, x + s * .4, y - s * .2, s * .25, s * .3); hole(e, x, y + s * .55, s * .3, s * .4); }
    for (let i = 0; i < 6; i++) { const y = 50 + i * 9; teeth(e, [[50 - i * .9, y - 4], [49 - i * .9, y + 4]], 7, 1, 4.4, 'noq'); teeth(e, [[74 + i * .9, y - 4], [75 + i * .9, y + 4]], -7, 1, 4.4, 'noq'); }
    // one sleeve for the oar, one for the lantern, and one for you
    for (const [p, a, n] of [[[[88, 42], [108, 50], [103, 66]], 2.6, 9], [[[36, 42], [16, 46], [14, 30]], -1.5, 10], [[[34, 56], [12, 68], [14, 84]], 1.5, 20]]) { e.limb(p, 8, 7, A, { round: 6, tex: 'folds', size: 7 }); const [x, y] = p[2]; hole(e, x, y, 5.5, 4); claw(e, x, y, a, n, 'fghi', 'ioq', { n: 5, r: 1.6, spread: 1.3, curl: .25 }); }
    e.limb([[14, 20], [14, 12]], .9, .9, 'n', { line: false }); e.form([[7, 10], [14, 2], [21, 10], [20, 24], [14, 28], [8, 24]], 'mno', { round: 4 }); e.form([[10, 12], [14, 8], [18, 12], [17, 22], [14, 24], [11, 22]], 'noq', { glow: true, round: 5, line: false });
    // collar, hat, and the dark that wears them
    e.form([[34, 40], [38, 18], [62, 28], [86, 18], [90, 40], [76, 48], [62, 42], [48, 48]], 'bcde', { round: 7 }); e.form([[44, 24], [62, 14], [80, 24], [76, 40], [62, 46], [48, 40]], 'kkf', { flat: true }); for (const [x, y, r] of [[54, 28, 3.6], [70, 28, 3.6], [62, 21, 1.5], [60, 37, 1.3], [66, 36, 1.5], [57, 35, 1.1]]) lamp(e, x, y, r, 'noq');
    e.form([[20, 20], [42, 12], [62, 9], [84, 12], [106, 22], [84, 23], [62, 19], [40, 22]], A, { round: 5 }); e.form([[40, 13], [45, -2], [62, -6], [79, -2], [84, 14], [62, 17]], A, { round: 9 }); e.limb([[42, 10], [62, 13], [82, 10]], 2, 2, 'gh', { round: 2 });
    // the boat is rather too small for it
    e.form([[2, 96], [24, 103], [62, 106], [102, 103], [126, 94], [116, 114], [92, 122], [34, 122], [10, 114]], C, { round: 9, tex: 'bark', size: 9 }); e.limb([[4, 98], [62, 108], [124, 96]], 1.8, 1.8, 'no', { round: 2 }); for (const x of [30, 48, 78, 96]) claw(e, x, 103, 1.57, 8, 'ghi', 'io', { n: 4, r: 1.3, spread: 1, curl: 0 });
    drip(e, [[24, 21, 11], [100, 22, 13], [12, 74, 8]], 'cde', 1.4); return e.finish();
  } },
  // ---- there have always been five of us
  thefifth: { colors: { base: pal('a:402830 b:886058 c:c89880 d:f0c8a8 e:f8f0e0 f:380818 g:901828 h:d84830 i:f8a050 l:181c40 m:384888 n:7890c0 o:c8d0e8 q:f8f090') }, draw() {
    const e = new Easel(120, 120);
    // a cape from one, a robe from another, and none of it the right way round
    e.form([[36, 48], [60, 40], [84, 48], [98, 78], [112, 116], [60, 120], [8, 116], [22, 78]], 'fgh', { round: 12, tex: 'folds', size: 9, lift: -.06 }); e.form([[40, 50], [60, 44], [80, 50], [82, 80], [88, 116], [60, 119], [32, 116], [38, 80]], C, { round: 13, tex: 'folds', size: 8 });
    for (const y of [60, 72, 84, 96, 108]) { e.limb([[60 + sin(y) * 2, y - 6], [60 + sin(y + 9) * 2, y + 6]], .8, .8, 'l', { line: false }); e.limb([[55, y], [65, y + 1]], .9, .9, 'f', { line: false }); }
    e.form([[34, 50], [46, 44], [52, 58], [44, 72], [34, 66]], 'mnoe', { round: 6 });
    // their hands. It has practised with all of them
    for (const [p, a, r] of [[[[38, 54], [14, 62], [10, 86]], 1.5, 'n'], [[[82, 54], [106, 62], [110, 88]], 1.6, 'n'], [[[40, 50], [18, 36], [12, 14]], -1.6, 'g'], [[[80, 50], [102, 36], [108, 14]], -1.5, 'g']]) { e.limb(p.slice(0, 3), 5, 3, r === 'n' ? C : 'fghi', { round: 4, tex: 'folds', size: 5 }); claw(e, p[2][0], p[2][1], a, 17, 'abcd', 'deq', { n: 5, r: 1.8, spread: 1.5, curl: .2 }); }
    // four faces, not quite joined up
    e.form([[30, 30], [36, 10], [60, 3], [84, 10], [90, 30], [84, 52], [60, 64], [36, 52]], A, { round: 16 });
    e.form([[28, 34], [26, 14], [40, 2], [60, 0], [58, 10], [44, 14], [38, 26]], 'fghi', { round: 5, tex: 'fur', size: 4 }); e.form([[92, 40], [95, 14], [80, 2], [60, 0], [62, 9], [76, 13], [83, 26]], 'mnoe', { round: 5, tex: 'fur', size: 4 });
    for (const [x, y, s] of [[46, 24, 5.6], [74, 24, 5.6], [51, 36, 4.4], [70, 37, 4.2], [60, 17, 4.2]]) { hole(e, x, y, s, s * .8); lamp(e, x + (x - 60) * .05, y + .5, s * .42, 'neq'); hole(e, x, y + .5, .8, 1.3); } e.limb([[60, 4], [61, 30], [59, 62]], .8, .8, 'a', { line: false }); for (const y of [9, 25, 31]) e.limb([[56, y], [64, y + 1]], .8, .8, 'f', { line: false });
    // it is smiling, because you have finally noticed
    e.form([[34, 42], [48, 47], [60, 48], [72, 47], [86, 42], [80, 56], [60, 64], [40, 56]], 'kkf', { flat: true }); teeth(e, [[36, 43], [48, 48], [60, 49], [72, 48], [84, 43]], 0, 6.5, 3.4, 'deq'); teeth(e, [[42, 56], [60, 63], [78, 56]], 0, -5.5, 3.4, 'deq');
    drip(e, [[40, 57, 9], [79, 57, 10], [60, 64, 8]], 'ghi', 1.3); return e.finish();
  } },
};
