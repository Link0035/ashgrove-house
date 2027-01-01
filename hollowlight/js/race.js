// Strider races: "races" on the world map lists flags to reach in order, within a number of steps.
// A dialogue node starts one with "race": "<id>", and should also "travel" to the starting line.
import { State, machine, W, H, TILE, stats } from './engine.js';
import { sfx } from './audio.js';
import { db } from './data.js';
import { game } from './party.js';
import { text, win, COL } from './ui.js';

const world = () => Object.values(db.maps).find(m => m.overworld);
/** The race being run, with what the map says about it, or null. */
export const race = () => (game.race ? { ...world().races[game.race.id], ...game.race } : null);
export function startRace(id) { game.race = { id, n: 0, left: world().races[id].steps }; }
export function stopRace() { game.race = null; }
/** One step further. Returns true when it is over, either way. */
export function raceStep(x, y) {
  const r = race(); if (!r) return false; game.race.left--;
  if (r.flags[r.n][0] === x && r.flags[r.n][1] === y) { game.race.n++; sfx('chest'); }
  const won = game.race.n === r.flags.length; if (!won && game.race.left > 0) return false;
  stopRace(); sfx(won ? 'victory' : 'deny'); machine.push(State.DIALOGUE, { ref: won ? r.won : r.lost }); return true;
}
/** Draws one flag: gold for the next one, grey for those after it. */
export function drawFlag(c, x, y, next) {
  const f = stats.frame >> 3 & 1, px = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
  px(6, -14, 3, 29, '#282038'); px(7, -13, 1, 27, '#c89860'); const [d, m, l] = next ? ['#a04020', '#f0a030', '#f8e880'] : ['#383850', '#687088', '#a8b0c0'];
  for (let i = 0; i < 11; i++) { const k = (i + f) % 4 > 1 ? 1 : 0; px(9 + i, -14 + k, 1, 9, '#282038'); px(9 + i, -13 + k, 1, 7, i < 3 ? d : (i >> 1) % 2 ? m : l); }
}
/** The score, and an arrow at the edge of the screen towards the next flag. */
export function drawRace(c, cam, hero) {
  const r = race(); if (!r) return; win(c, 6, 6, 92, 34); text(c, `Flag ${r.n + 1} of ${r.flags.length}`, 14, 12); text(c, `Steps ${r.left}`, 14, 24, r.left < 40 ? '#f87858' : COL.gold);
  const [fx, fy] = r.flags[r.n], sx = fx * TILE - cam.x + 8, sy = fy * TILE - cam.y + 8; if (sx > 8 && sy > 8 && sx < W - 8 && sy < H - 8) return;
  const hx = hero.px - cam.x + 8, hy = hero.py - cam.y + 2, a = Math.atan2(sy - hy, sx - hx), d = 34 + (stats.frame >> 4 & 1) * 2;
  for (const [o, col] of [[1, '#282038'], [0, '#f8d860']]) { c.fillStyle = col; for (let i = -o; i < 9 + o; i++) { const w = (9 - i) * .55 + o; for (let j = -w; j <= w; j++) c.fillRect(Math.round(hx + Math.cos(a) * (d + i) - Math.sin(a) * j), Math.round(hy + Math.sin(a) * (d + i) + Math.cos(a) * j), 1, 1); } }
}
