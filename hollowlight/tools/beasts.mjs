// The twelve great beasts that wait in hidden caves: 128 x 120 pixels, 15 colours each, and meant to frighten.
// tools/draw-monsters.mjs adds them to js/art/creatures.js.
import { Easel } from './easel.mjs';
const A = 'abcde', B = 'fghi', C = 'lmno', W = 128, H = 120, { sin, cos, PI, round, hypot, atan2 } = Math;
export const pal = s => ({ k: '#100818', ...Object.fromEntries(s.trim().split(/\s+/).map(p => { const [l, c] = p.split(':'); return [l, '#' + c]; })) });
export const flip = (p, c = 64) => p.map(([x, y]) => [2 * c - x, y]).reverse(), both = (p, fn, c = 64) => { fn(p); fn(p.map(([x, y]) => [2 * c - x, y])); };
/** A row of teeth between points, each pointing along (dx, dy), uneven on purpose. */
export function teeth(e, pts, dx, dy, width, ramp = 'bde', o = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(1, round(hypot(x1 - x0, y1 - y0) / width));
    for (let j = 0; j < n; j++) { const t = (j + .5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, k = .7 + ((i * 7 + j * 5) % 4) * .18, r = width * .55; const a = atan2(y1 - y0, x1 - x0); e.poly([[x - cos(a) * r, y - sin(a) * r], [x + cos(a) * r, y + sin(a) * r], [x + dx * k, y + dy * k]], ramp, { round: 2.5, ...o }); }
  }
}
/** A hand with long fingers. dir: where it reaches, in radians. */
export function claw(e, x, y, dir, len, ramp, nail, { n = 4, spread = 1.5, r = 2, curl = .5 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = dir + (i / (n - 1) - .5) * spread, l = len * (1 - Math.abs(i / (n - 1) - .45) * .5), b = a + curl, p = [x + cos(a) * l * .55, y + sin(a) * l * .55], q = [p[0] + cos(b) * l * .5, p[1] + sin(b) * l * .5];
    e.limb([[x, y], p, q], r, r * .65, ramp, { round: 2 }); e.poly([[q[0] - sin(b) * r, q[1] + cos(b) * r], [q[0] + sin(b) * r, q[1] - cos(b) * r], [q[0] + cos(b + curl * .6) * len * .34, q[1] + sin(b + curl * .6) * len * .34]], nail, { round: 2 });
  }
}
/** A skull, s about its half width. tilt leans it; jaw: how far it hangs open. */
export function skull(e, x, y, s, ramp, { jaw = .5, glow = 'q', crack = true, tooth = 'bde', turn = .12, dark = 'kka', tex } = {}) {
  const P = l => l.map(([a, b]) => [x + a * s, y + b * s]);
  e.form(P([[-.62, .72 + jaw], [-.72, .4], [.66, .4], [.66, .74 + jaw], [.36, 1.1 + jaw], [-.3, 1.1 + jaw]]), ramp, { round: s * .25, lift: -.12 });
  e.poly(P([[-.5, .5], [.52, .5], [.5, .66 + jaw], [-.46, .66 + jaw]]), dark, { flat: true, line: false });
  teeth(e, P([[-.48, .74 + jaw], [.5, .74 + jaw]]), 0, -s * .26, Math.max(2, s * .2), tooth);
  e.form(P([[-.95, -.2], [-.8, -.85], [-.2, -1.15], [.45, -1.05], [.95, -.55], [.95, .05], [.74, .35], [.62, .62], [-.58, .62], [-.68, .34], [-.95, .12]]), ramp, { round: s * .75, tex });
  e.form(P([[-.72 + turn, -.18], [-.34 + turn, -.32], [-.08 + turn, -.06], [-.18 + turn, .24], [-.56 + turn, .24]]), dark, { flat: true, line: false });
  e.form(P([[.2 + turn, -.06], [.42 + turn, -.32], [.76 + turn, -.2], [.66 + turn, .2], [.32 + turn, .24]]), dark, { flat: true, line: false });
  e.poly(P([[.02 + turn, .18], [.16 + turn, .5], [-.1 + turn, .5]]), dark, { flat: true, line: false });
  e.limb(P([[-.8 + turn, -.3], [-.4 + turn, -.42], [-.06 + turn, -.16]]), s * .07, s * .09, ramp.slice(1), { round: 2 }).limb(P([[.84 + turn, -.28], [.44 + turn, -.42], [.16 + turn, -.14]]), s * .07, s * .09, ramp.slice(1), { round: 2 });
  teeth(e, P([[-.5, .58], [.56, .58]]), 0, s * .3, Math.max(2, s * .2), tooth);
  if (glow) for (const u of [-.4, .46]) { const gx = round(x + (u + turn) * s), gy = round(y - .02 * s); e.stamp(gx - 1, gy - 1, s > 13 ? `
.${glow}${glow}.
${glow}ee${glow}
.${glow}${glow}.` : `
${glow}${glow}
${glow}e`); }
  if (crack) e.limb(P([[.3, -1.06], [.14, -.8], [.3, -.66], [.16, -.46]]), .6, .6, ramp.slice(0, 1), { line: false });
}
export const eye = (e, x, y, r, iris = 'q', white = 'de', pupil = true) => { e.form([[x - r * 1.25, y], [x, y - r], [x + r * 1.25, y], [x, y + r]], white, { round: r, line: true }); e.limb([[x + .5, y], [x + .6, y]], r * .62, r * .62, iris, { line: false, flat: true }); if (pupil) e.limb([[x + .5, y - r * .5], [x + .5, y + r * .5]], .7, .7, 'k', { line: false }); };
export const drip = (e, list, ramp, r = 1.5) => list.forEach(([x, y, l]) => { e.limb([[x, y], [x + sin(y) * .8, y + l]], r, r * .5, ramp, { round: 2 }); e.limb([[x + sin(y) * .8, y + l], [x + sin(y) * .8, y + l + 1]], r * .9, r * .9, ramp, { round: 2, line: false }); });
export const around = (n, fn) => { for (let i = 0; i < n; i++) fn(i * 2 * PI / n, i); };

export const beasts = {
  // a swamp with a mouth: rows of teeth, old bones and trees on its back
  mossjaw: { colors: { base: pal('a:10201c b:1c3c2c c:386038 d:6c9040 e:c0c868 f:281828 g:5c3c40 h:a08068 i:e8d8a8 l:380c28 m:781838 n:b83848 o:e88878 q:f8e038') }, draw() {
    const e = new Easel(W, H);
    for (const [x, y, t] of [[30, 40, -6], [52, 28, 2], [76, 30, 7]]) { e.limb([[x, y], [x + t * .5, y - 12], [x + t, y - 24]], 2.6, 1, 'fgh', { tex: 'bark', size: 4 }); e.limb([[x + t * .4, y - 10], [x + t * .4 - 8, y - 18], [x + t * .4 - 9, y - 23]], 1.3, .7, 'fg').limb([[x + t * .6, y - 14], [x + t * .6 + 8, y - 20], [x + t * .6 + 8, y - 25]], 1.3, .7, 'fg'); }
    e.form([[4, 112], [2, 88], [8, 66], [18, 46], [38, 32], [62, 27], [88, 32], [108, 46], [120, 66], [124, 90], [122, 113], [90, 118], [40, 118]], A, { round: 26, tex: 'fur', size: 5 });
    for (const [x, y, r] of [[20, 58, 7], [36, 42, 6], [60, 34, 7], [84, 38, 6], [104, 52, 7], [12, 82, 6]]) e.form([[x - r, y + 3], [x - r * .6, y - r * .7], [x + r * .5, y - r * .8], [x + r, y + 2], [x, y + r * .7]], 'bcde', { round: 4, tex: 'fur', size: 3 });
    // the mouth goes all the way round
    e.form([[10, 84], [22, 68], [44, 61], [68, 59], [94, 62], [113, 70], [119, 84], [110, 100], [88, 109], [58, 111], [28, 106]], 'fgg', { round: 4 });
    e.form([[15, 84], [26, 72], [46, 66], [68, 64], [92, 67], [108, 74], [114, 84], [106, 96], [86, 104], [58, 106], [30, 101]], 'klm', { round: 16, lift: -.18 });
    e.form([[34, 101], [44, 87], [64, 83], [84, 86], [95, 99], [70, 105]], C, { round: 8, tex: 'rings', size: 6, lift: -.05 }).limb([[66, 85], [67, 94], [66, 103]], .8, .8, 'l', { line: false });
    teeth(e, [[30, 74], [50, 69], [70, 67], [90, 70], [104, 76]], 1, 10, 5, 'fgh'); teeth(e, [[102, 95], [84, 101], [58, 103], [34, 99]], 0, -9, 5, 'fgh');
    teeth(e, [[13, 83], [24, 70], [44, 63], [68, 61], [94, 64], [114, 74]], 1, 17, 8, 'ghi'); teeth(e, [[116, 90], [108, 102], [86, 109], [58, 111], [28, 106], [13, 92]], 0, -15, 9, 'ghi');
    skull(e, 48, 93, 6.5, 'fghi', { jaw: .1, glow: '', crack: false, tooth: 'hi' });
    // too many eyes, none of them level
    for (const [x, y, r] of [[78, 50, 6], [96, 54, 4.6], [62, 47, 4], [108, 62, 3], [47, 52, 3], [87, 41, 2.6], [70, 38, 2.4]]) { e.form([[x - r * 1.7, y + 1], [x, y - r * 1.5], [x + r * 1.7, y + 1], [x, y + r * 1.4]], 'abc', { round: 3 }); eye(e, x, y, r); }
    drip(e, [[22, 70, 16], [57, 65, 22], [100, 69, 17], [84, 65, 9]], 'cde', 1.2);
    both([[22, 108], [12, 113]], ([[x, y]]) => claw(e, x, y - 2, x < 64 ? 2.4 : .7, 17, 'abcd', 'ghi', { n: 4, spread: 1.7, r: 3.4, curl: x < 64 ? -.5 : .5 }));
    drip(e, [[10, 66, 12], [30, 52, 9], [113, 58, 8]], 'bcd', 1.1);
    return e.finish();
  } },
  // a hostess in a gown of thorns. The flower opens where a face should be
  thistle: { colors: { base: pal('a:281030 b:58184c c:98285c d:d85870 e:f8b0a0 f:181c28 g:304038 h:607048 i:b0b070 l:402030 m:886860 n:c8b098 o:f8f0d0 q:f8f050') }, draw() {
    const e = new Easel(W, H);
    for (const p of [[[56, 62], [30, 44], [14, 54], [6, 82]], [[56, 66], [34, 62], [22, 84], [14, 114]], [[72, 62], [98, 42], [114, 54], [121, 84]], [[72, 66], [94, 62], [106, 86], [115, 114]]]) { e.limb(p, 3.4, 1.1, B, { tex: 'bark', size: 4 }); for (let i = 1; i < 6; i++) { const t = i / 6, j = Math.min(2, t * 3 | 0), u = t * 3 - j, x = p[j][0] + (p[j + 1][0] - p[j][0]) * u, y = p[j][1] + (p[j + 1][1] - p[j][1]) * u; e.poly([[x - 2, y], [x + 2, y + 1], [x + (i % 2 ? 5 : -5), y - 7]], 'ghi', { round: 2 }); } }
    e.form([[56, 60], [72, 60], [80, 78], [94, 96], [104, 117], [86, 112], [78, 119], [66, 113], [54, 119], [44, 112], [24, 117], [36, 94], [48, 78]], A, { round: 16, tex: 'folds', size: 9, lift: -.05 });
    for (let j = 0; j < 4; j++) for (let i = -3; i <= 3; i++) { const y = 82 + j * 9, x = 64 + i * (4 + j * 2.1); e.poly([[x - 2.5, y], [x + 2.5, y], [x + i, y + 8]], j % 2 ? 'bcd' : 'cde', { round: 2.5 }); }
    // bodice: a ribcage laced shut
    e.form([[53, 44], [75, 44], [76, 54], [71, 66], [57, 66], [52, 54]], 'fgh', { round: 6 });
    for (let i = 0; i < 4; i++) both([[63, 47 + i * 5], [55, 46 + i * 5], [54 + i, 50 + i * 5]], p => e.limb(p, 1.3, .9, C, { round: 2 })); e.limb([[64, 44], [64, 66]], 1.2, 1, C, { round: 2 });
    // arms too long for her, one holding a cup
    e.limb([[54, 46], [40, 56], [42, 74], [34, 84]], 2.6, 1.8, C, { round: 3 }); claw(e, 34, 84, 2, 15, C, 'abc', { n: 5, r: 1.3, curl: .5 });
    e.limb([[74, 46], [88, 52], [96, 40], [104, 32]], 2.6, 1.8, C, { round: 3 }); claw(e, 104, 32, -.9, 13, C, 'abc', { n: 5, r: 1.2, curl: .5, spread: 2 });
    for (const [x, y] of [[40, 56], [88, 52]]) e.limb([[x, y], [x + 1, y]], 3, 3, C, { round: 3 });
    e.limb([[64, 46], [65, 36]], 3, 3, C, { round: 3, tex: 'rings', size: 3 });
    // head: petals peeled back from a throat full of teeth
    around(9, (a, i) => { const x = 66, y = 22, r = 21 + i % 3 * 3; e.form([[x + cos(a - .32) * 8, y + sin(a - .32) * 8], [x + cos(a - .3) * r * .72, y + sin(a - .3) * r * .72], [x + cos(a) * r, y + sin(a) * r * .95], [x + cos(a + .3) * r * .72, y + sin(a + .3) * r * .72], [x + cos(a + .32) * 8, y + sin(a + .32) * 8]], i % 2 ? A : 'bcde', { round: 5 }); e.limb([[x + cos(a) * 9, y + sin(a) * 9], [x + cos(a) * r * .8, y + sin(a) * r * .8]], .7, .6, 'ab', { line: false }); });
    e.form([[54, 22], [58, 13], [67, 10], [76, 14], [79, 23], [75, 32], [66, 35], [57, 31]], 'bcd', { round: 5 }).form([[57, 22], [61, 15], [67, 13], [74, 16], [76, 23], [72, 30], [66, 32], [60, 29]], 'kka', { flat: true });
    around(13, a => { const x = 66.5, y = 22.5; e.poly([[x + cos(a - .2) * 11, y + sin(a - .2) * 11], [x + cos(a + .2) * 11, y + sin(a + .2) * 11], [x + cos(a + .05) * 4.5, y + sin(a + .05) * 4.5]], 'mno', { round: 2 }); });
    e.stamp(64, 20, `
.qqq.
qoooq
qokoq
qoooq
.qqq.`);
    drip(e, [[61, 33, 7], [71, 33, 11]], 'bc', 1);
    return e.finish();
  } },
  // a gate that walks: a headless warden with a portcullis for ribs, and somebody still inside
  tollman: { colors: { base: pal('a:1c1828 b:3c3440 c:6c6060 d:a89880 e:e8dcb0 f:30141c g:6c2c28 h:b06030 i:e8b058 l:20081c m:501828 n:903030 o:d87048 q:f8e878') }, draw() {
    const e = new Easel(W, H);
    e.form([[30, 38], [18, 62], [10, 92], [6, 117], [26, 110], [40, 118], [62, 110], [86, 118], [104, 109], [120, 116], [112, 84], [100, 52], [88, 34]], 'flmn', { round: 12, tex: 'folds', size: 10, lift: -.1 });
    e.poly([[44, 84], [60, 84], [60, 112], [64, 118], [36, 118], [42, 108]], A, { round: 6 }).poly([[68, 84], [86, 84], [88, 108], [96, 118], [68, 118], [70, 110]], A, { round: 6 });
    for (const y of [94, 104]) e.poly([[40, y], [62, y], [62, y + 3], [40, y + 3]], B, { round: 2 }).poly([[68, y], [90, y], [90, y + 3], [68, y + 3]], B, { round: 2 });
    e.form([[34, 38], [48, 28], [80, 28], [96, 38], [96, 62], [88, 88], [42, 88], [34, 62]], A, { round: 12, tex: 'rock', size: 14 });
    // the gate in the chest
    e.form([[46, 82], [45, 54], [52, 42], [64, 38], [77, 42], [84, 54], [83, 82]], 'kkl', { flat: true });
    skull(e, 64, 60, 8.5, 'bcde', { jaw: .35, glow: 'q' }); claw(e, 53, 76, -1.4, 13, 'cde', 'de', { n: 4, r: 1.1, spread: 1, curl: .1 }); claw(e, 76, 77, -1.7, 13, 'cde', 'de', { n: 4, r: 1.1, spread: 1, curl: .1 });
    for (const x of [49, 57, 65, 73, 80]) { e.limb([[x, 41 + Math.abs(x - 64) * .5], [x, 80]], 1.3, 1.3, B, { round: 2 }); e.poly([[x - 2.4, 79], [x + 2.6, 79], [x, 88]], 'hi', { round: 2 }); } for (const y of [52, 68]) e.limb([[46, y], [84, y]], 1.2, 1.2, B, { round: 2 });
    e.form([[40, 84], [42, 50], [50, 37], [64, 32], [79, 37], [88, 50], [90, 84], [84, 84], [82, 54], [75, 43], [64, 39], [53, 43], [47, 54], [46, 84]], B, { round: 3 });
    // no head: a stump of neck plates and a cold light
    e.form([[50, 31], [54, 21], [75, 21], [80, 31], [65, 36]], A, { round: 5 }).form([[54, 23], [64, 19], [75, 23], [64, 27]], 'kkf', { flat: true });
    e.poly([[60, 24], [57, 15], [61, 17], [60, 6], [65, 13], [69, 3], [70, 14], [75, 10], [71, 24]], 'noq', { glow: true, round: 5 });
    // pauldrons with spikes
    both([[38, 42], [20, 46], [14, 36], [22, 26], [38, 28]], p => e.form(p, A, { round: 8 })); both([[24, 30], [32, 28], [20, 12]], p => e.poly(p, B, { round: 3 })); both([[16, 38], [21, 31], [6, 24]], p => e.poly(p, B, { round: 3 }));
    for (const x of [22, 30, 98, 106]) e.stamp(x, 38, `
hi
gh`);
    // his own head, hung from the left fist by its hair, still shouting
    e.limb([[20, 44], [12, 58], [18, 72]], 6, 5, A, { tex: 'rings', size: 7 }).form([[11, 68], [25, 68], [26, 79], [12, 80]], 'bcd', { round: 4 });
    for (const x of [14, 18, 22]) e.limb([[x, 78], [x + sin(x) * 2, 88]], 1.2, 1, 'fgh'); skull(e, 18, 95, 10, A, { jaw: .55, glow: 'q' }); e.poly([[7, 88], [18, 82], [30, 88], [28, 92], [18, 88], [9, 92]], B, { round: 3 });
    // the axe that takes the toll
    e.limb([[108, 44], [116, 58], [108, 70]], 6, 5, A, { tex: 'rings', size: 7 }); e.limb([[104, 117], [108, 70], [113, 12]], 1.9, 1.9, B, { tex: 'bark', size: 3 });
    e.form([[112, 12], [100, 6], [92, 8], [94, 20], [91, 34], [100, 33], [111, 28]], 'bcde', { round: 7 }).poly([[116, 14], [127, 10], [124, 20], [127, 30], [114, 26]], 'bcd', { round: 4 }); drip(e, [[95, 30, 8], [98, 31, 4]], 'mn', 1);
    e.form([[102, 66], [115, 66], [116, 77], [103, 78]], 'bcd', { round: 4 }); for (const y of [68, 71, 74]) e.limb([[103, y], [115, y]], .6, .6, 'ab', { line: false });
    for (const [x, y] of [[36, 92], [32, 99], [90, 93], [94, 100], [97, 107]]) e.limb([[x, y - 6], [x, y]], .6, .6, 'h', { line: false }).stamp(x - 2, y, `
.hi.
hiih
ghhg
.gg.`);
    return e.finish();
  } },
  // drowned, veiled, and never done mourning
  saltwidow: { colors: { base: pal('a:0c1830 b:183850 c:306c74 d:70a898 e:c8e0c0 f:101028 g:282848 h:506078 i:98a8b0 l:30201c m:806040 n:d0b078 o:f8f0c8 q:f89840') }, draw() {
    const e = new Easel(W, H);
    e.form([[46, 40], [30, 62], [16, 92], [4, 118], [24, 112], [36, 119], [52, 112], [66, 119], [82, 112], [98, 119], [124, 117], [108, 90], [96, 62], [82, 40]], 'fgbc', { round: 18, tex: 'folds', size: 9, lift: -.02 });
    e.form([[50, 46], [78, 46], [82, 64], [78, 90], [84, 116], [64, 110], [44, 117], [50, 90], [46, 64]], A, { round: 10, tex: 'folds', size: 7, lift: -.08 });
    for (let i = 0; i < 5; i++) both([[63, 55 + i * 6], [54, 52 + i * 6], [51 + i * .5, 57 + i * 6]], p => e.limb(p, 1.5, 1, 'cde', { round: 2 })); e.limb([[64, 50], [64, 84]], 1.4, 1, 'cde', { round: 2 }); e.form([[58, 62], [70, 62], [68, 76], [60, 76]], 'kkf', { flat: true, line: false }); e.stamp(61, 64, `
..qq..
.qoq..
.qooq.
qqooq.
.qooq.
..qq..`);
    // arms of bone and wet lace
    for (const [p, h] of [[[[48, 48], [26, 52], [16, 36], [14, 30]], [14, 29, -1.7]], [[[80, 48], [100, 58], [110, 48], [114, 42]], [114, 41, -.9]]]) { e.limb(p, 5, 1.8, 'bcde', { round: 4 }); claw(e, ...h, 20, 'bcde', 'eo', { n: 5, r: 1.5, spread: 1.9, curl: h[0] < 64 ? .35 : .45 }); }
    both([[40, 50], [28, 54], [20, 46], [18, 62], [22, 82], [27, 70], [32, 90], [36, 72], [42, 78], [48, 60]], p => e.form(p, 'fghi', { round: 5, tex: 'folds', size: 5 }));
    // face: a skull that is not quite finished being one
    e.form([[46, 24], [52, 8], [66, 3], [80, 9], [86, 26], [84, 50], [74, 44], [56, 44], [47, 52]], 'kfg', { round: 8 });
    skull(e, 66, 26, 15, 'bcde', { jaw: .75, glow: 'q' }); drip(e, [[60, 28, 9], [75, 28, 12]], 'ka', 1);
    // hair, and the veil over it
    for (const [x, y, a, b, l] of [[54, 8, -12, 30, 62], [58, 5, -8, 40, 70], [76, 6, 12, 32, 66], [80, 12, 10, 40, 78], [50, 16, -8, 34, 54], [84, 18, 9, 40, 60], [66, 4, -3, 14, 21], [71, 4, 2, 12, 24]]) e.limb([[x, y], [x + a, y + b * .5], [x + a * .7, y + b], [x + a * 1.2, y + l]], 1.7, .7, 'kfgh', { round: 2 });
    e.limb([[46, 20], [54, 8], [66, 3], [79, 8], [87, 20]], 2.4, 2.4, 'ghi', { round: 3 });
    for (const [x, y] of [[48, 11], [57, 3], [66, 0], [76, 3], [85, 12]]) { e.poly([[x - 2, y + 2], [x + 2, y + 2], [x + 2, y + 10], [x - 2, y + 10]], 'mno', { round: 2 }); e.stamp(x - 1, y - 1, `
.q.
qoq
.o.`); drip(e, [[x + 1, y + 8, 4]], 'no', .8); }
    for (const [x, y, h] of [[16, 106, 9], [26, 109, 6], [108, 104, 11], [118, 108, 7], [98, 110, 5]]) { e.poly([[x - 2.5, y], [x + 2.5, y], [x + 3.4, y + h + 2], [x - 3.4, y + h + 2]], 'mno', { round: 3 }); e.stamp(x - 1, y - 5, `
.q.
qoq
qoq
.m.`); }
    return e.finish();
  } },
  // an oven shaped like a skull, on hands of brick
  kilnheart: { colors: { base: pal('a:1c1020 b:40202c c:703834 d:a86848 e:e0b080 f:601020 g:b02818 h:f07018 i:f8c038 l:281420 m:503038 n:806058 o:b8a088 q:f8f8b0') }, draw() {
    const e = new Easel(W, H);
    for (const [x, y, s] of [[40, 30, 1], [66, 24, 1.25], [90, 32, .95]]) e.poly([[-12, 4], [-14, -8], [-8, -14], [-9, -24], [-2, -17], [1, -26], [6, -15], [11, -22], [12, -8], [12, 4]].map(([a, b]) => [x + a * s, y + b * s * .9]), 'fghiq', { glow: true, round: 9, dither: .3 });
    both([[24, 60], [8, 72], [6, 96], [10, 108]], p => e.limb(p, 9, 8, A, { tex: 'rock', size: 8 }));
    e.form([[20, 64], [20, 44], [30, 28], [46, 20], [66, 17], [88, 21], [104, 32], [110, 50], [108, 70], [98, 84], [32, 84]], A, { round: 20, tex: 'rock', size: 9 });
    e.form([[32, 78], [98, 78], [102, 98], [92, 112], [66, 117], [40, 112], [30, 98]], 'abcd', { round: 10, tex: 'rock', size: 8, lift: -.06 });
    // furnace mouth and sockets, lit from behind
    e.form([[34, 78], [50, 72], [82, 72], [99, 78], [95, 96], [82, 103], [52, 103], [38, 96]], 'fghiq', { glow: true, round: 12, dither: .3 });
    for (const [x, y, r] of [[50, 92, 6], [66, 96, 7], [82, 92, 6]]) e.form([[x - r, y + 7], [x - r * .7, y - 2], [x, y - r * 1.3], [x + r * .6, y - 1], [x + r, y + 7]], 'hiq', { glow: true, round: 5, line: false });
    teeth(e, [[34, 77], [50, 71], [82, 71], [99, 77]], 0, 14, 9, 'lmno'); teeth(e, [[94, 99], [80, 105], [52, 105], [39, 99]], 0, -12, 9, 'lmno');
    for (const p of [[[32, 50], [42, 42], [56, 47], [58, 58], [48, 66], [36, 62]], [[74, 47], [90, 40], [102, 48], [99, 60], [86, 66], [74, 59]]]) { e.form(p, 'kaf', { flat: true }); e.form(p.map(([x, y]) => { const cx = p.reduce((s, q) => s + q[0], 0) / 6, cy = p.reduce((s, q) => s + q[1], 0) / 6; return [cx + (x - cx) * .62 + 1, cy + (y - cy) * .55 + 1]; }), 'fghiq', { glow: true, round: 5 }); }
    e.poly([[63, 56], [68, 56], [72, 68], [66, 65], [59, 68]], 'kaf', { flat: true });
    e.limb([[28, 46], [44, 37], [60, 47]], 3.6, 3, 'bcde', { round: 3 }).limb([[106, 44], [90, 35], [73, 46]], 3.6, 3, 'bcde', { round: 3 });
    for (const p of [[[62, 19], [58, 27], [65, 32], [61, 42]], [[88, 23], [92, 30], [86, 35]], [[24, 70], [32, 70], [36, 76]], [[104, 70], [98, 72], [97, 77]], [[38, 27], [43, 33], [40, 37]], [[44, 104], [48, 110], [45, 114]], [[88, 104], [85, 111]]]) e.limb(p, 1.5, 1.2, 'ghi', { line: false, round: 2 });
    for (const y of [34, 88]) e.limb(y < 50 ? [[26, 36], [44, 24], [66, 20], [90, 25], [107, 40]] : [[32, 106], [46, 112], [66, 114], [88, 112], [99, 105]], 1.7, 1.7, C, { round: 2 });
    // brick fists planted either side
    for (const x of [14, 114]) { e.form([[x - 13, 104], [x - 10, 94], [x + 10, 94], [x + 13, 104], [x + 13, 118], [x - 13, 118]], A, { round: 7, tex: 'rock', size: 7 }); for (const u of [-7, 0, 7]) e.limb([[x + u - 3, 104], [x + u - 3, 118]], .7, .7, 'a', { line: false }); e.limb([[x - 10, 97], [x + 10, 97]], 1.1, 1.1, 'gh', { line: false }); }
    e.dots([[20, 16], [110, 14], [52, 6], [99, 8], [10, 40], [118, 52]], `
.h.
hih
.h.`).dots([[30, 8], [78, 2], [116, 30], [6, 60]], 'i');
    return e.finish();
  } },
  // the moon is bait
  moonjaw: { colors: { base: pal('a:0c1028 b:1c2850 c:384c80 d:7090a8 e:c0d8c8 f:280c28 g:582040 h:984858 i:e09888 l:302c48 m:686488 n:b0a8b8 o:f0ecd8 q:f0f8a8') }, draw() {
    const e = new Easel(W, H);
    e.limb([[10, 112], [34, 116], [52, 104], [40, 84], [18, 78], [6, 60], [14, 40], [36, 34]], 6, 15, A, { tex: 'scales', size: 7, round: 12 });
    for (const [x, y, a, l] of [[6, 50, 2.9, 16], [1, 66, 2.6, 12], [12, 32, 3.8, 20], [24, 22, 4.2, 20], [30, 74, 5, 12], [50, 96, 5.6, 12], [20, 108, 4.4, 9]]) e.poly([[x + cos(a + 1.4) * 5, y + sin(a + 1.4) * 5], [x + cos(a) * l, y + sin(a) * l], [x + cos(a - 1.4) * 5, y + sin(a - 1.4) * 5]], 'fghi', { round: 4 });
    // jaws thrown open wide enough for a boat
    e.form([[30, 44], [46, 62], [70, 72], [98, 78], [118, 92], [122, 104], [104, 106], [76, 102], [50, 90], [32, 72]], A, { round: 9, tex: 'scales', size: 6, lift: -.05 });
    e.form([[40, 40], [64, 38], [98, 42], [114, 46], [116, 88], [96, 80], [70, 74], [50, 64]], 'kkf', { flat: true });
    e.form([[48, 62], [64, 62], [88, 74], [110, 88], [116, 96], [96, 92], [72, 84], [54, 74]], B, { round: 6 }).limb([[56, 66], [78, 72], [92, 66], [103, 72]], 4.5, 1.6, 'ghi', { round: 4 });
    e.limb([[46, 48], [54, 56], [50, 66]], 1.2, 1, 'gh', { line: false }).limb([[54, 46], [62, 56], [58, 68]], 1.2, 1, 'fg', { line: false });
    e.form([[24, 48], [24, 30], [36, 18], [56, 12], [80, 16], [102, 28], [120, 42], [122, 50], [104, 48], [80, 44], [58, 46], [42, 54]], A, { round: 13, tex: 'scales', size: 7 });
    for (const [x, y, l] of [[62, 45, 15], [72, 43, 24], [82, 43, 15], [92, 45, 30], [102, 47, 18], [111, 48, 25], [118, 48, 14]]) e.poly([[x - 2.6, y], [x + 2.6, y], [x + 1, y + l * .6], [x - 2, y + l]], 'mno', { round: 2.5 });
    for (const [x, y, l] of [[62, 74, 15], [74, 80, 26], [85, 82, 14], [96, 86, 31], [106, 90, 17], [115, 94, 28]]) e.poly([[x - 2.6, y + 2], [x + 2.6, y + 2], [x + 2, y - l * .6], [x + 4, y - l]], 'mno', { round: 2.5 });
    e.form([[60, 26], [70, 20], [80, 25], [78, 34], [68, 37], [60, 33]], 'kab', { round: 4 }); e.form([[62, 27], [70, 22], [77, 26], [75, 33], [68, 35], [62, 32]], 'deq', { round: 6 }); e.limb([[70.5, 24], [70.5, 33]], 1.2, 1.2, 'k', { line: false }); for (const p of [[[62, 29], [66, 28]], [[74, 31], [77, 30]], [[64, 33], [67, 31]]]) e.limb(p, .6, .6, 'h', { line: false });
    for (const [x, y, l] of [[36, 40, 15], [43, 42, 14], [30, 42, 12]]) e.limb([[x, y], [x - 4, y + l * .5], [x, y + l]], 1.5, 1, 'kfh', { round: 2 });
    for (const p of [[[86, 24], [92, 31], [88, 36]], [[46, 18], [50, 26], [46, 32]], [[98, 33], [104, 39]]]) e.limb(p, .9, .8, 'gh', { line: false });
    // the lure: a small full moon with a face that is not smiling for you
    e.limb([[50, 14], [58, 2], [80, 0], [98, 6], [106, 12]], 1.8, 1, 'abc', { round: 2 }); e.form([[98, 18], [101, 11], [109, 8], [117, 11], [120, 19], [117, 27], [109, 30], [101, 26]], 'mnoq', { round: 9 });
    e.stamp(103, 14, `
.kk...kk.
kkkk.kkkk
.kk...kk.
.........
..m......
.........
.k.k.k.k.
kkkkkkkkk
.kkkkkkk.
..k.k.k..`);
    drip(e, [[92, 74, 5], [73, 66, 6], [111, 72, 6]], 'hi', .8);
    for (const [x, y] of [[124, 6], [92, 14], [90, 2], [122, 36]]) e.stamp(x, y, `
.q.
qoq
.q.`);
    return e.finish();
  } },
  // a robe and a wig with nobody in them, and far too many hands
  nobody: { colors: { base: pal('a:18081c b:40102c c:781c34 d:b83838 e:f08860 f:282430 g:605858 h:a8a088 i:f0e8c8 l:281c20 m:684828 n:b88830 o:f8e080 q:f83030') }, draw() {
    const e = new Easel(W, H);
    both([[46, 50], [22, 44], [10, 26], [12, 16]], p => e.limb(p, 4, 1.7, 'fgh', { round: 3 })); claw(e, 12, 16, -1.5, 15, 'ghi', 'gi', { n: 5, r: 1.3, spread: 1.9, curl: .3 }); claw(e, 116, 16, -1.6, 15, 'ghi', 'gi', { n: 5, r: 1.3, spread: 1.9, curl: -.3 });
    both([[44, 66], [18, 66], [6, 84], [5, 92]], p => e.limb(p, 4, 1.7, 'fgh', { round: 3 })); claw(e, 5, 92, 1.6, 14, 'ghi', 'gi', { n: 5, r: 1.2, spread: 1.7, curl: -.3 }); claw(e, 123, 92, 1.5, 14, 'ghi', 'gi', { n: 5, r: 1.2, spread: 1.7, curl: .3 });
    e.form([[40, 42], [64, 34], [90, 42], [98, 62], [102, 88], [112, 117], [96, 111], [82, 119], [66, 112], [48, 119], [32, 111], [16, 117], [28, 88], [32, 62]], A, { round: 18, tex: 'folds', size: 11, lift: -.05 });
    e.poly([[54, 44], [64, 60], [75, 44], [80, 52], [72, 92], [78, 114], [64, 110], [51, 114], [57, 92], [49, 52]], 'kka', { flat: true });
    // what is inside is looking out
    for (const [x, y, r] of [[60, 66, 2.6], [69, 72, 3.2], [61, 80, 2.2], [67, 88, 2.6], [59, 95, 1.8], [68, 101, 2]]) eye(e, x, y, r, 'q', 'hi');
    both([[40, 42], [54, 42], [50, 56], [40, 76], [34, 70]], p => e.poly(p, 'lmno', { round: 5, tex: 'folds', size: 6 }));
    both([[40, 40], [26, 46], [20, 62], [28, 80], [34, 64], [44, 56]], p => e.form(p, A, { round: 7, tex: 'folds', size: 7 }));
    // near hands: a gavel made of bone, and a list
    e.limb([[30, 62], [36, 78], [48, 82]], 5, 2, 'fgh', { round: 3 }); e.limb([[90, 60], [102, 56], [106, 46]], 5, 2, 'fgh', { round: 3 });
    e.limb([[103, 60], [110, 26]], 1.7, 1.7, 'lmn', { round: 2 }); e.limb([[100, 24], [121, 29]], 5.6, 5.6, 'fghi', { round: 5 }); for (const x of [103, 117]) e.limb([[x + 1, 19 + (x - 100) * .22], [x - 1, 30 + (x - 100) * .22]], 1.3, 1.3, 'mno', { round: 2 }); claw(e, 105, 47, -2.5, 9, 'ghi', 'hi', { n: 4, r: 1.3, spread: 1.4, curl: .9 });
    e.poly([[38, 74], [58, 78], [55, 118], [33, 113]], 'ghi', { round: 4, lift: .1 }); for (let i = 0; i < 8; i++) e.limb([[39 - i * .4, 80 + i * 4], [52 - i * .4 - i * 5 % 4, 82.5 + i * 4]], .55, .55, i % 3 ? 'f' : 'd', { line: false }); claw(e, 50, 81, 2.6, 9, 'ghi', 'hi', { n: 4, r: 1.2, spread: 1.5, curl: -.5 });
    // the wig, and nothing under it but a grin
    e.form([[48, 24], [54, 12], [66, 8], [78, 13], [83, 26], [79, 41], [66, 47], [53, 41]], 'kka', { flat: true });
    for (let j = 0; j < 7; j++) both([[46 - (j > 4 ? 2 : 0), 16 + j * 6], [50, 16 + j * 6]], p => e.limb(p, 4.4, 3.8, 'fghi', { round: 4, tex: 'rings', size: 3 }), 65.5);
    for (const [x, y] of [[52, 10], [59, 5], [67, 3], [75, 6], [81, 11]]) e.limb([[x, y], [x + 1, y + 3]], 4.6, 4.2, 'fghi', { round: 4, tex: 'rings', size: 3 });
    eye(e, 60, 25, 3.4, 'q', 'hi'); eye(e, 73, 25, 3.4, 'q', 'hi'); e.form([[54, 33], [60, 36], [66, 37], [73, 36], [78, 32], [75, 41], [66, 45], [57, 41]], 'kbc', { flat: true }); teeth(e, [[55, 34], [66, 37.5], [77, 33]], 0, 4.5, 3, 'hi'); teeth(e, [[75, 41], [66, 45], [57, 41]], 0, -4, 3, 'hi');
    return e.finish();
  } },
  // he froze at his post, and so did everyone under it
  marshal: { colors: { base: pal('a:101838 b:283c68 c:587898 d:a0c0c8 e:f0f8f0 f:1c1828 g:443c50 h:80707c i:c8b8b0 l:30101c m:682030 n:a84038 o:e89860 q:70f0f8') }, draw() {
    const e = new Easel(W, H);
    e.form([[44, 36], [28, 52], [14, 80], [4, 108], [18, 102], [26, 114], [42, 104], [60, 112], [82, 104], [100, 113], [108, 100], [98, 66], [84, 38]], 'lmn', { round: 12, tex: 'folds', size: 10, lift: -.06 });
    // greatcoat, open over the bones
    e.form([[42, 42], [64, 36], [88, 42], [94, 62], [90, 84], [98, 110], [78, 104], [66, 110], [50, 104], [32, 110], [40, 84], [36, 62]], 'fghi', { round: 12, tex: 'folds', size: 9, lift: -.1 });
    e.poly([[56, 44], [74, 44], [76, 64], [72, 84], [58, 84], [54, 64]], 'kkf', { flat: true }); for (let i = 0; i < 5; i++) both([[64, 50 + i * 6], [57, 47 + i * 6], [55 + i * .4, 52 + i * 6]], p => e.limb(p, 1.6, 1.1, 'bcde', { round: 2 }), 65); e.limb([[65, 46], [65, 84]], 1.7, 1.4, 'bcde', { round: 2, tex: 'rings', size: 4 });
    e.limb([[42, 78], [58, 84], [88, 76]], 2.6, 2.6, 'lmno', { round: 3 });
    for (const [x, y] of [[49, 52], [49, 61], [49, 70], [82, 52], [83, 61], [83, 70]]) e.stamp(x, y, `
.oo
noo
mn.`);
    both([[46, 42], [30, 46], [24, 36], [34, 28], [48, 32]], p => e.form(p, 'bcde', { round: 7 }), 65.5); for (const [x, l] of [[27, 9], [32, 14], [38, 8], [93, 12], [99, 15], [104, 8]]) e.poly([[x - 2, 43], [x + 2, 43], [x, 43 + l]], 'cde', { round: 2 });
    // sabre arm thrown forward
    e.limb([[96, 42], [108, 50], [110, 40]], 5.4, 4, 'fghi', { round: 4, tex: 'folds', size: 5 }); e.poly([[107, 38], [111, 36], [118, 18], [119, 0], [123, 2], [124, 20], [115, 40]], 'cdeq', { round: 3 }); e.limb([[101, 36], [110, 39], [118, 43]], 1.8, 1.8, 'mno', { round: 2 }); claw(e, 109, 42, -2.2, 8, 'cde', 'de', { n: 4, r: 1.4, spread: 1.3, curl: .9 });
    // the other hand holds a rag of a flag
    e.limb([[30, 46], [18, 58], [18, 68]], 5.4, 3.6, 'fghi', { round: 4, tex: 'folds', size: 5 }); e.limb([[20, 116], [17, 66], [13, 6]], 1.6, 1.4, 'fgh', { round: 2, tex: 'bark', size: 3 }); e.form([[14, 8], [26, 11], [34, 6], [45, 12], [39, 18], [44, 24], [34, 24], [36, 33], [26, 27], [16, 32]], 'lmno', { round: 5, tex: 'folds', size: 8 }); e.poly([[10, 8], [13, 0], [16, 8]], 'cde', { round: 2 }); claw(e, 18, 69, .1, 8, 'cde', 'de', { n: 4, r: 1.4, spread: 1.3, curl: 1 });
    skull(e, 66, 26, 13.5, 'bcde', { jaw: .6, glow: 'q' });
    for (const [x, l] of [[57, 8], [61, 14], [65, 10], [69, 17], [73, 9]]) e.poly([[x - 1.8, 43], [x + 1.8, 43], [x + .4, 43 + l]], 'cde', { round: 2 });
    // helmet with antlers of ice
    e.form([[50, 21], [52, 10], [65, 3], [79, 9], [83, 21], [74, 17], [66, 19], [58, 17]], 'fghi', { round: 6 }); e.limb([[49, 21], [58, 17], [66, 19], [75, 17], [84, 21]], 1.8, 1.8, 'mno', { round: 2 }); e.poly([[62, 4], [66, 0], [70, 4], [69, 17], [63, 17]], 'mno', { round: 3 });
    for (const p of [[[53, 11], [44, 6], [40, -2]], [[46, 7], [38, 9], [33, 5]], [[78, 10], [88, 6], [92, -2]], [[86, 7], [94, 10], [99, 6]]]) e.limb(p, 2, .8, 'bcde', { round: 2 });
    // the company, still trying to get up
    for (const [x, y, a, l] of [[8, 112, -1.9, 15], [40, 114, -1.4, 13], [62, 115, -1.7, 14], [88, 114, -1.5, 15], [116, 110, -1.3, 17]]) { e.limb([[x, 120], [x, y]], 2.2, 1.8, 'abcd', { round: 2 }); claw(e, x, y, a, l, 'abcd', 'de', { n: 5, r: 1.1, spread: 1.7, curl: .25 }); }
    for (const [x, r] of [[14, 8], [30, 9], [52, 8], [76, 9], [101, 9], [121, 7]]) e.form([[x - r, 121], [x - r * .6, 115], [x, 113], [x + r * .7, 115], [x + r, 121]], 'cde', { round: 4 });
    for (const [x, y] of [[36, 50], [120, 60], [6, 50], [100, 20], [112, 84], [4, 90]]) e.stamp(x, y, `
.e.
eqe
.e.`);
    return e.finish();
  } },
  // every bad version at once: ink with mouths, wearing a torn page for a face
  draft: { colors: { base: pal('a:080c20 b:181c40 c:303868 d:6070a0 e:b0c0d8 f:382830 g:887060 h:d0c0a0 i:f8f4e0 l:380818 m:801828 n:c84040 o:f8a890 q:f8d020') }, draw() {
    const e = new Easel(W, H);
    for (const p of [[[50, 76], [24, 70], [10, 48], [18, 28], [10, 14]], [[46, 86], [20, 92], [6, 80], [3, 64]], [[78, 74], [104, 66], [116, 46], [108, 26], [118, 12]], [[82, 86], [108, 90], [122, 76], [124, 60]], [[60, 60], [40, 40], [44, 18], [34, 6]], [[72, 60], [90, 42], [86, 20], [95, 6]]]) { e.limb(p, 6.5, 1.3, A, { round: 5, tex: 'rings', size: 5 }); const [x, y] = p.at(-1); e.form([[x - 4, y + 2], [x, y - 5], [x + 4, y + 1], [x, y + 4]], 'fgh', { round: 2 }); e.limb([[x, y - 4], [x, y + 3]], .6, .6, 'k', { line: false }); }
    e.form([[40, 60], [52, 46], [76, 46], [90, 60], [98, 80], [112, 100], [124, 117], [98, 112], [84, 119], [64, 113], [44, 119], [28, 112], [4, 118], [16, 98], [30, 80]], A, { round: 20, tex: 'folds', size: 12, lift: -.08 });
    // mouths
    for (const [x, y, w, h, t] of [[46, 90, 13, 8, .2], [84, 92, 12, 9, -.25], [64, 106, 11, 5, 0], [28, 104, 7, 4, .3], [102, 106, 7, 4, -.3]]) { const P = l => l.map(([a, b]) => [x + a * w * cos(t) - b * h * sin(t), y + a * w * sin(t) + b * h * cos(t)]); e.form(P([[-1.15, 0], [-.5, -.95], [.5, -.95], [1.15, 0], [.5, 1], [-.5, 1]]), 'lmn', { round: 3 }); e.form(P([[-.95, 0], [-.45, -.7], [.45, -.7], [.95, 0], [.45, .75], [-.45, .75]]), 'kkl', { flat: true }); e.form(P([[-.5, .5], [0, .05], [.55, .5], [0, .8]]), 'mno', { round: 3, line: false }); teeth(e, P([[-.9, -.1], [-.4, -.75], [.4, -.75], [.9, -.1]]), 0, h * .7, 3.4, 'ghi'); teeth(e, P([[.85, .15], [.4, .8], [-.4, .8], [-.85, .15]]), 0, -h * .6, 3.4, 'ghi'); }
    // quill arms
    for (const [p, q] of [[[[46, 62], [30, 58], [26, 72]], [26, 72, 20, 104]], [[[84, 62], [100, 56], [106, 70]], [106, 70, 114, 102]]]) { e.limb(p, 5, 3, A, { round: 4 }); const [x0, y0, x1, y1] = q; e.poly([[x0 - 4, y0 - 6], [x0 + 5, y0 - 4], [x1 + 1, y1], [x1 - 1, y1]], 'fghi', { round: 4, tex: 'folds', size: 4 }); e.poly([[x1 - 2, y1 - 8], [x1 + 2, y1 - 8], [x1, y1 + 5]], 'kab', { round: 2 }); }
    // the page: a face drawn, crossed out and drawn again
    e.poly([[46, 14], [55, 16], [60, 11], [72, 14], [82, 10], [85, 26], [81, 32], [85, 44], [76, 56], [70, 51], [64, 60], [57, 53], [50, 56], [47, 42], [51, 34], [45, 26]], 'fghi', { round: 6, lift: .12 });
    for (const y of [18, 22, 46, 50]) e.limb([[51, y], [79, y - 1]], .5, .5, 'g', { line: false });
    for (const [x, y] of [[57, 30], [74, 30]]) { e.form([[x - 6, y], [x - 1, y - 6], [x + 5, y - 2], [x + 4, y + 5], [x - 3, y + 5]], 'kka', { flat: true }); e.stamp(x - 1, y - 2, `
qq
qq`); around(6, a => e.limb([[x + cos(a) * 5, y + sin(a) * 5], [x + cos(a + .3) * 8, y + sin(a + .3) * 8]], .6, .5, 'k', { line: false })); }
    e.limb([[52, 42], [58, 46], [66, 43], [73, 47], [80, 41]], 1.5, 1.2, 'kab', { round: 2 }); for (let x = 54; x < 80; x += 4) e.limb([[x, 40.5], [x + .6, 48]], .6, .6, 'k', { line: false });
    for (const p of [[[48, 38], [82, 24]], [[49, 24], [70, 38]]]) e.limb(p, .9, .9, 'mn', { line: false });
    drip(e, [[56, 35, 12], [75, 35, 18], [61, 56, 9], [52, 54, 10], [80, 50, 12]], 'kab', 1.2);
    for (const [x, y, t] of [[20, 40, .3], [108, 40, -.3], [30, 20, -.4], [70, 2, .2]]) { const P = l => l.map(([a, b]) => [x + a * cos(t) - b * sin(t), y + a * sin(t) + b * cos(t)]); e.poly(P([[-4, -5], [4, -5], [5, 3], [1, 5], [-4, 4]]), 'ghi', { round: 2, lift: .1 }); for (const v of [-2, 0, 2]) e.limb(P([[-2, v], [2, v]]), .5, .5, 'f', { line: false }); }
    return e.finish();
  } },
  // a bronze giant that went on standing after its face came off
  verdigris: { colors: { base: pal('a:101c28 b:1c4848 c:38806c d:78b890 e:d8ecb0 f:28141c g:603028 h:a86030 i:e8b060 l:181018 m:403038 n:786858 o:c8b890 q:c8f848') }, draw() {
    const e = new Easel(W, H);
    both([[42, 46], [18, 50], [8, 74], [16, 96]], p => e.limb(p, 12, 9, A, { round: 9, tex: 'rock', size: 13 }));
    e.form([[34, 46], [48, 38], [80, 38], [96, 46], [98, 70], [90, 96], [84, 120], [44, 120], [38, 96], [30, 70]], A, { round: 16, tex: 'rock', size: 15 });
    // the hole in the chest, and what lives in it
    e.form([[44, 72], [50, 58], [64, 54], [80, 60], [86, 76], [78, 94], [62, 100], [48, 90]], 'fgh', { round: 3 }).form([[47, 73], [53, 61], [64, 58], [77, 63], [82, 76], [75, 90], [62, 95], [51, 87]], 'kkf', { flat: true });
    around(8, a => e.limb([[58 + cos(a) * 7, 72 + sin(a) * 7], [58 + cos(a) * 10, 72 + sin(a) * 10]], 1.5, 1.5, 'gh', { round: 2 })); e.limb([[58, 72], [58.1, 72]], 7.6, 7.6, B, { round: 4 }); e.limb([[58, 72], [58.1, 72]], 3, 3, 'kf', { flat: true }); around(8, a => e.limb([[73 + cos(a + .4) * 5, 84 + sin(a + .4) * 5], [73 + cos(a + .4) * 7.5, 84 + sin(a + .4) * 7.5]], 1.2, 1.2, 'gh', { round: 2 })); e.limb([[73, 84], [73.1, 84]], 5.4, 5.4, B, { round: 3 }); e.limb([[73, 84], [73.1, 84]], 2, 2, 'kf', { flat: true });
    for (const [x, y] of [[71, 66], [76, 72], [66, 90], [54, 85], [70, 75]]) e.stamp(x, y, `
qq
q.`);
    for (const p of [[[50, 62], [56, 74], [52, 86]], [[78, 66], [70, 72], [72, 84]]]) e.limb(p, 1, .8, 'mno', { round: 2 });
    both([[46, 48], [24, 56], [10, 46], [14, 32], [30, 26], [46, 34]], p => e.form(p, 'bcde', { round: 10, tex: 'rock', size: 12 })); both([[14, 52], [30, 57], [46, 50]], p => e.limb(p, 1.8, 1.8, B, { round: 2 })); for (const x of [18, 26, 34, 92, 100, 108]) e.stamp(x, 38, `
.hi
ghh
.g.`);
    // neck and head: a beautiful mask, and the half of it that fell away
    e.poly([[54, 30], [76, 30], [80, 44], [50, 44]], 'fghi', { round: 5, tex: 'rings', size: 4 });
    e.form([[46, 20], [50, 7], [62, 1], [76, 4], [84, 14], [84, 28], [76, 39], [64, 42], [52, 36]], A, { round: 10 });
    e.form([[65, 2], [76, 4], [84, 14], [85, 28], [77, 39], [66, 42], [68, 32], [63, 26], [68, 18], [63, 10]], 'lmno', { round: 7, lift: -.05 });
    e.form([[69, 17], [76, 13], [82, 18], [80, 25], [72, 26]], 'kkl', { flat: true, line: false }); e.stamp(74, 17, `
.qq.
qeeq
qeeq
.qq.`); e.poly([[67, 26], [71, 31], [66, 31]], 'kkl', { flat: true, line: false }); e.form([[67, 32], [82, 30], [78, 38], [68, 40]], 'kkl', { flat: true, line: false }); teeth(e, [[67, 31.5], [82, 29.5]], 0, 5, 3, 'no'); teeth(e, [[78, 39], [68, 41]], 0, -4.5, 3, 'no');
    e.form([[50, 19], [55, 16], [61, 19], [56, 22]], 'kab', { flat: true, line: false }); e.limb([[49, 15], [55, 12], [62, 15]], 1.3, 1, 'cde', { round: 2 }); e.limb([[62, 20], [62, 28], [58, 29]], 1.2, 1, 'bcd', { round: 2 }); e.limb([[53, 34], [58, 33], [63, 35]], .9, .8, 'a', { line: false }); drip(e, [[56, 21, 14]], 'ab', .9);
    for (const [x, y, a] of [[48, 10, 3.9], [55, 3, 4.3], [65, 0, 4.7], [76, 3, 5.1], [83, 10, 5.5]]) e.poly([[x + cos(a + 1.5) * 3, y + 2 + sin(a + 1.5) * 3], [x + cos(a) * 11, y + 2 + sin(a) * 11], [x + cos(a - 1.5) * 3, y + 2 + sin(a - 1.5) * 3]], B, { round: 3 });
    // hands big enough to close a door
    claw(e, 16, 98, 1.4, 23, 'abcde', 'hi', { n: 5, r: 4, spread: 1.8, curl: -.35 }); claw(e, 112, 98, 1.7, 23, 'abcde', 'hi', { n: 5, r: 4, spread: 1.8, curl: .35 });
    for (const y of [70, 84]) { e.limb([[2, y], [18, y + 3]], 1.6, 1.6, B, { round: 2 }); e.limb([[126, y], [110, y + 3]], 1.6, 1.6, B, { round: 2 }); }
    drip(e, [[36, 56, 20], [92, 55, 26], [44, 100, 14], [86, 98, 15], [25, 55, 10], [104, 56, 14]], 'gh', 1);
    for (const p of [[[38, 64], [43, 74], [38, 86]], [[92, 84], [87, 92], [90, 104]], [[56, 104], [62, 110], [58, 118]]]) e.limb(p, .9, .8, 'k', { line: false });
    return e.finish();
  } },
  // a queen of splinters, folded like a mantis
  glassqueen: { colors: { base: pal('a:181438 b:384080 c:6888c0 d:a8d8e0 e:f8f8f8 f:301048 g:702870 h:c05898 i:f8b0c8 l:200c28 m:481c48 n:803060 o:d07090 q:f83058') }, draw() {
    const e = new Easel(W, H), shard = (pts, r = A, o = {}) => e.poly(pts, r, { round: 5, dither: .08, ...o }), edge = (p, l = 'e') => e.limb(p, .55, .55, l, { line: false });
    // wings of broken window
    for (const [p, r] of [[[[56, 48], [30, 30], [4, 4], [14, 40], [40, 62]], 'fghi'], [[[56, 52], [20, 50], [0, 62], [22, 72], [48, 66]], 'abcd'], [[[56, 58], [28, 74], [12, 100], [34, 92], [54, 72]], 'fghi'], [[[74, 48], [98, 28], [124, 2], [116, 40], [88, 62]], 'abcd'], [[[74, 52], [108, 50], [127, 62], [106, 72], [80, 66]], 'fghi'], [[[74, 58], [100, 76], [114, 100], [94, 92], [76, 72]], 'abcd']]) { shard(p, r, { round: 9 }); edge([p[0], p[2]]); edge([p[1], [(p[0][0] + p[3][0]) / 2, (p[0][1] + p[3][1]) / 2]], r[0]); edge([p[3], [(p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2]], r[0]); }
    // gown: shards, points down
    for (const [x, w, l, r] of [[40, 9, 34, 'fghi'], [90, 9, 34, 'fghi'], [48, 9, 42, A], [81, 9, 42, A], [56, 8, 46, 'fghi'], [73, 8, 46, 'fghi'], [64.5, 9, 48, A]]) { const t = (x - 64.5) * .55; shard([[64.5 + (x - 64.5) * .35 - w * .6, 68], [64.5 + (x - 64.5) * .35 + w * .6, 68], [x + w * .8 + t, 88], [x + t * 1.2, 70 + l], [x - w * .8 + t, 88]], r); edge([[64.5 + (x - 64.5) * .35, 69], [x + t * 1.2, 68 + l]]); }
    shard([[54, 42], [75, 42], [72, 56], [70, 72], [59, 72], [57, 56]], A, { round: 7 }); shard([[60, 46], [69, 46], [65, 66]], 'lmn', { round: 3 }); edge([[64.5, 42], [64.5, 72]]); edge([[54, 42], [70, 60]]); edge([[75, 42], [59, 60]], 'b');
    e.form([[61, 51], [65, 47], [69, 51], [65, 58]], 'q', { flat: true }); e.stamp(63, 50, 'e');
    // scythe arms
    for (const s of [-1, 1]) { const X = a => 64.5 + a * s; e.limb([[X(9), 44], [X(26), 54], [X(30), 42]], 3, 2.4, 'bcde', { round: 3 }); shard([[X(27), 44], [X(33), 45], [X(40), 26], [X(36), 6], [X(33), 24]], A, { round: 4 }); shard([[X(33), 40], [X(40), 27], [X(52), 34], [X(59), 54], [X(58), 76], [X(51), 56], [X(42), 44]], s < 0 ? A : 'bcde', { round: 5 }); edge([[X(41), 29], [X(52), 38], [X(58), 72]]); teeth(e, [[X(40), 44], [X(49), 54], [X(55), 68]], -5 * s, 3, 4, 'cde'); e.limb([[X(58), 72], [X(58), 76]], .9, .9, 'q', { line: false }); }
    drip(e, [[6.5, 77, 6], [122.5, 77, 9]], 'q', .8);
    e.poly([[61, 34], [69, 34], [70, 43], [60, 43]], 'bcd', { round: 3 });
    // crown of spikes, and a face with a piece missing
    for (const [x, l, t] of [[50, 17, -9], [55, 23, -5], [60, 20, -2], [65, 29, 0], [70, 20, 2], [75, 23, 5], [80, 17, 9]]) { shard([[x - 3, 18], [x + 3, 18], [x + t, 20 - l]], x % 2 ? A : 'fghi', { round: 3 }); }
    shard([[50, 16], [57, 11], [65, 9], [73, 11], [80, 16], [78, 28], [71, 37], [65, 41], [59, 37], [52, 28]], 'bcde', { round: 9 });
    shard([[68, 10], [74, 12], [80, 16], [78, 27], [71, 24], [74, 18]], 'klm', { flat: true });
    e.poly([[52, 20], [62, 24], [61, 27], [54, 25]], 'kk', { flat: true }).poly([[78, 20], [68, 24], [69, 27], [76, 25]], 'kk', { flat: true }); e.stamp(56, 22, `
.qq
qqq`).stamp(71, 22, `
qq.
qqq`);
    e.poly([[56, 31], [65, 33], [74, 31], [70, 37], [65, 39], [60, 37]], 'klm', { flat: true }); teeth(e, [[56, 31], [65, 33], [74, 31]], 0, 4, 2.4, 'de'); edge([[62, 10], [60, 18], [63, 22], [59, 30]], 'a'); edge([[66, 40], [68, 34], [72, 30]], 'a');
    for (const [x, y] of [[30, 14], [98, 12], [20, 88], [110, 84], [8, 30], [120, 28]]) e.stamp(x, y, `
..e..
..d..
edded
..d..
..e..`);
    return e.finish();
  } },
  // older than light. It is mostly mouth
  firstshadow: { colors: { base: pal('a:0c0818 b:1c1030 c:34204c d:584070 e:9878a0 f:180818 g:401028 h:801c30 i:d84038 l:383040 m:807078 n:c8b8b0 o:f8f4e8 q:f8e0a0') }, draw() {
    const e = new Easel(W, H);
    // smoke that has hands in it
    around(15, (a, i) => { const t = PI + i * PI / 14, r = 50 + i * 7 % 13; e.limb([[64 + cos(t) * 24, 62 + sin(t) * 26], [64 + cos(t + .12) * r * .8, 64 + sin(t + .12) * r * .84], [64 + cos(t - .05) * r * 1.16, 64 + sin(t - .05) * r * 1.15]], 8, .9, 'abc', { round: 6, tex: 'folds', size: 7 }); });
    for (const [x, y, a] of [[10, 30, -2.3], [118, 30, -.8], [30, 12, -1.9], [99, 12, -1.2]]) claw(e, x, y, a, 15, 'abcd', 'de', { n: 5, r: 1.3, spread: 1.8, curl: a < -1.57 ? -.3 : .3 });
    e.form([[18, 70], [20, 44], [34, 24], [52, 15], [76, 15], [95, 24], [108, 44], [110, 70], [118, 96], [126, 118], [104, 111], [92, 119], [78, 112], [62, 119], [46, 112], [32, 119], [20, 111], [2, 118], [10, 96]], A, { round: 26, tex: 'fur', size: 8, lift: -.24 });
    // the grin
    e.form([[20, 58], [34, 66], [64, 70], [95, 66], [108, 57], [105, 80], [90, 97], [64, 104], [38, 97], [24, 80]], 'fgh', { round: 3 }).form([[24, 62], [38, 69], [64, 73], [91, 69], [105, 61], [101, 79], [87, 93], [64, 100], [41, 93], [28, 79]], 'kkf', { flat: true });
    e.form([[42, 92], [52, 82], [66, 79], [82, 83], [87, 92], [64, 100]], 'fghi', { round: 7, tex: 'rings', size: 5 });
    teeth(e, [[30, 67], [46, 72], [64, 74], [84, 72], [99, 66]], 0, 9, 4.5, 'lm'); teeth(e, [[96, 86], [82, 94], [64, 98], [46, 94], [33, 86]], 0, -8, 4.5, 'lm');
    teeth(e, [[22, 59], [34, 66], [64, 70], [95, 66], [107, 58]], 0, 17, 6.6, 'lmno'); teeth(e, [[105, 78], [90, 96], [64, 103], [38, 96], [25, 79]], 0, -14, 6.8, 'lmno');
    // somebody is in there
    claw(e, 60, 93, -1.2, 12, 'mno', 'no', { n: 5, r: 1.1, spread: 1.5, curl: .2 }); claw(e, 74, 92, -1.9, 10, 'mno', 'no', { n: 5, r: 1, spread: 1.5, curl: -.2 });
    // eyes, in no order
    for (const [x, y, r] of [[47, 46, 7], [83, 45, 7.4], [65, 34, 5], [32, 50, 3.6], [99, 48, 3.6], [52, 30, 3], [79, 29, 3.2], [65, 56, 3.2], [40, 34, 2.4], [92, 34, 2.4], [66, 22, 2.2]]) { e.form([[x - r * 1.6, y + 1], [x - r * .3, y - r * 1.35], [x + r * 1.6, y], [x + r * .2, y + r * 1.3]], 'kab', { round: 3 }); e.form([[x - r * 1.2, y], [x, y - r * .95], [x + r * 1.2, y], [x, y + r * .9]], 'moo', { round: r }); e.limb([[x + .6, y], [x + .7, y]], r * .55, r * .55, 'hi', { line: false, round: 3 }); e.limb([[x + .6, y - r * .3], [x + .6, y + r * .3]], Math.max(.6, r * .16), Math.max(.6, r * .16), 'k', { line: false }); if (r > 4) { for (const u of [-1, 1]) e.limb([[x + u * r * 1.1, y], [x + u * r * .65, y + u * 1.5]], .5, .5, 'i', { line: false }); } }
    drip(e, [[40, 68, 24], [86, 68, 21], [64, 73, 9], [47, 52, 11], [84, 51, 10]], 'gh', 1.1);
    // two great arms, coming for you
    e.limb([[20, 66], [6, 80], [10, 98]], 8, 5, 'abcd', { round: 6, tex: 'fur', size: 6 }); claw(e, 11, 99, 1.3, 22, 'abcd', 'mno', { n: 5, r: 2.4, spread: 1.7, curl: -.4 });
    e.limb([[108, 64], [121, 76], [116, 94]], 8, 5, 'abcd', { round: 6, tex: 'fur', size: 6 }); claw(e, 115, 95, 1.8, 22, 'abcd', 'mno', { n: 5, r: 2.4, spread: 1.7, curl: .4 });
    return e.finish();
  } },
};
