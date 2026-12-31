// Striders (riding birds) and the airship, stamped from letter grids like every other sprite.
import { STRIDER, STRIDER_COLOURS } from './art/strider.js';
import { Pixels, gridProblems } from './art/grid.js';
import { creature } from './monsters.js';

const cache = {};
/** view: side, down or up; step: 0 or 1. */
export const birdCanvas = (view, step) => cache[view + step] ||= new Pixels(28, 30).stamp(STRIDER[view].legs[step], STRIDER_COLOURS, 0, 21).stamp(STRIDER[view].body, STRIDER_COLOURS, 0, step).done();
export const birdProblems = () => Object.entries(STRIDER).flatMap(([v, { body, legs }]) => [body, ...legs].flatMap((g, i) => gridProblems(`strider ${v} ${i}`, g.trim().split('\n').map(r => r.padEnd(28, '.')), STRIDER_COLOURS, { width: 28, height: 21 })));

/** A strider standing with its feet on the bottom of the tile at x,y. */
export function drawBird(c, facing, phase, x, y) {
  const side = facing === 'left' || facing === 'right', cv = birdCanvas(side ? 'side' : facing, phase & 1);
  x = Math.round(x) - 6; y = Math.round(y) - 14;
  if (facing !== 'right') { c.drawImage(cv, x, y); return; }
  c.save(); c.translate(x + 28, y); c.scale(-1, 1); c.drawImage(cv, 0, 0); c.restore();
}
/** Seen from behind, for flying. bank: -1 left, 0 level, 1 right. */
export const shipRear = bank => creature('ship' + bank);
/** Moored on the world map. */
export const shipSide = () => creature('shipSide');
