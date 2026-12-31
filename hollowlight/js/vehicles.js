// Striders (riding birds) and the airship: drawn in code like everything else.
import { kit } from './tiles.js';

const PLUME = ['#143848', '#1f6070', '#2f98a0', '#78d0c0', '#d0f8e0'], BEAK = '#f8b040', LEG = '#d07828', DARK = '#181828';
const cache = {};
const memo = (k, make) => (cache[k] ||= make());

function line(k, x0, y0, x1, y1, r, ramp) { for (let i = 0; i <= 14; i++) k.ball(x0 + (x1 - x0) * i / 14, y0 + (y1 - y0) * i / 14, r, r, ramp); }
function birdArt(view, step) {
  const k = kit(28, 30), y = step ? 1 : 0;
  const leg = (x, up) => { k.px(x, 21 + y, DARK, 3, 8 - up - y); k.px(x + 1, 21 + y, LEG, 1, 7 - up - y); k.px(x - 1, 28 - up, DARK, 5, 1); };
  if (view === 'side') {                                       // faces left
    leg(12, step ? 3 : 0); leg(17, step ? 0 : 1);
    for (let i = 0; i < 3; i++) line(k, 20, 14 + y + i, 26, 8 + y + i * 3, 1.8, PLUME.slice(0, 4));
    k.ball(15.5, 16.5 + y, 8.5, 6.5, PLUME, { rim: DARK }); line(k, 9, 14 + y, 7, 6 + y, 2.4, PLUME); k.ball(7, 5.5 + y, 4, 3.8, PLUME, { rim: DARK });
    k.px(0, 5 + y, DARK, 4, 4); k.px(1, 6 + y, BEAK, 3, 2); k.px(5, 4 + y, '#fff', 2, 2); k.px(5, 5 + y, DARK); k.px(8, y, PLUME[3], 2, 2); k.px(10, 1 + y, PLUME[2], 2, 2);
    k.ball(17, 16 + y, 5, 3.5, PLUME.slice(1), { light: -.1 }); k.px(12, 10 + y, '#a03838', 7, 2);
  } else {
    leg(9, step ? 3 : 0); leg(16, step ? 0 : 1); k.ball(14, 16 + y, 8, 7.5, PLUME, { rim: DARK });
    if (view === 'down') { line(k, 14, 14 + y, 14, 9 + y, 3, PLUME); k.ball(14, 8 + y, 4.6, 4.4, PLUME, { rim: DARK }); k.px(12, 9 + y, DARK, 5, 5); k.px(13, 9 + y, BEAK, 3, 4); k.px(10, 7 + y, DARK, 2, 2); k.px(16, 7 + y, DARK, 2, 2); k.px(13, 2 + y, PLUME[3], 2, 3); } else { for (let i = -1; i < 2; i++) line(k, 14 + i * 2, 16 + y, 14 + i * 5, 23 + y, 2, PLUME.slice(0, 4)); k.ball(14, 6 + y, 4.2, 4.2, PLUME, { rim: DARK }); }
  }
  return k.cv;
}
export const birdCanvas = (view, step) => memo(`bird${view}${step}`, () => birdArt(view, step));
/** A strider standing with its feet on the bottom of the tile at x,y. */
export function drawBird(c, facing, phase, x, y) {
  const side = facing === 'left' || facing === 'right', cv = birdCanvas(side ? 'side' : facing, phase & 1);
  x = Math.round(x) - 6; y = Math.round(y) - 14;
  if (facing !== 'right') { c.drawImage(cv, x, y); return; }
  c.save(); c.translate(x + 28, y); c.scale(-1, 1); c.drawImage(cv, 0, 0); c.restore();
}

const SILK = ['#782030', '#b83840', '#e06850', '#f8a878'], CREAM = ['#a07858', '#d8b080', '#f0d8a8', '#fff4d8'], WOOD = ['#402818', '#684020', '#986030', '#c89050'];
function striped(k, cx, cy, rx, ry, bend) {
  const a = kit(k.cv.width, k.cv.height), b = kit(k.cv.width, k.cv.height); a.ball(cx, cy, rx, ry, SILK, { rim: DARK }); b.ball(cx, cy, rx, ry, CREAM, { rim: DARK });
  k.c.drawImage(a.cv, 0, 0);
  for (let y = 0; y < k.cv.height; y++) { const w = Math.sqrt(Math.max(0, 1 - ((y + .5 - cy) / ry) ** 2)) * rx; for (const s of bend) k.c.drawImage(b.cv, Math.round(cx + s * w), y, Math.max(1, Math.round(w * .26)), 1, Math.round(cx + s * w), y, Math.max(1, Math.round(w * .26)), 1); }
}
/** Seen from behind, for flying. bank: -1 left, 0 level, 1 right. */
export const shipRear = bank => memo('rear' + bank, () => {
  const k = kit(76, 64), cx = 38 + bank * 3;
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) k.px(Math.round(cx + s * (17 - i * .5) - bank * i * .3), 28 + i, DARK);
  k.ball(cx + 30, 24 - bank * 3, 5, 9, SILK, { rim: DARK }); k.ball(cx - 30, 24 + bank * 3, 5, 9, SILK, { rim: DARK });
  striped(k, cx, 19, 29, 18, [-.72, -.13, .46]);
  k.ball(38 - bank, 47, 15, 9, WOOD, { rim: DARK }); k.px(25 - bank, 41, DARK, 27, 4); k.px(26 - bank, 42, WOOD[3], 25, 2);
  k.px(34 - bank, 46, DARK, 9, 11); k.ball(38.5 - bank, 51.5, 3.6, 4.6, ['#f8a030', '#f8d860', '#fff8d8'], { light: .1 });
  return k.cv;
});
/** Moored on the world map. */
export const shipSide = () => memo('side', () => {
  const k = kit(46, 44); k.ball(23, 40, 17, 3, ['#28603a']);
  for (const x of [12, 23, 33]) k.px(x, 22, DARK, 1, 10);
  striped(k, 23, 13, 22, 12, [-.72, -.13, .46]); k.px(42, 8, DARK, 3, 11); k.px(43, 9, SILK[2], 2, 9);
  k.ball(23, 33, 15, 7, WOOD, { rim: DARK }); k.px(9, 28, DARK, 28, 3); k.px(10, 29, WOOD[3], 26, 1); k.px(20, 32, '#f8d860', 5, 4); k.px(22, 33, '#fff8d8', 2, 2); return k.cv;
});
