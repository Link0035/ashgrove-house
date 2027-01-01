// The gloom: patches of dead ground on the world map where far stronger enemies live and teach more.
// Each patch is an entry of "glooms" in data/maps/world.json. Nothing in the story needs them.
import { db, tileAt } from './data.js';
import { game } from './party.js';

/** The patch under this tile, or null. */
export function gloomAt(map, x, y) {
  if (!map.glooms || tileAt(map, x, y)?.name !== 'gloom') return null;
  return map.glooms.reduce((a, b) => (Math.hypot(b.at[0] - x, b.at[1] - y) < Math.hypot(a.at[0] - x, a.at[1] - y) ? b : a));
}
export const partyLevel = () => Math.round(game.party.reduce((s, h) => s + h.level, 0) / game.party.length);
/** How much of the usual experience a fight there gives: the full bonus up to the patch's level, then quickly less, so no patch can be farmed for ever. */
export const lesson = (gloom, level = partyLevel()) => Math.max(.2, gloom.bonus - Math.max(0, level - gloom.level) * .35);
/** Parameters for a battle there. Running away is harder, and "power" makes enemies stronger than their kind. */
export const gloomBattle = g => ({ enemies: g.groups[Math.floor(Math.random() * g.groups.length)], backdrop: 'gloom', power: g.power, lesson: lesson(g), chase: .25 });
export const gloomNote = g => { const k = lesson(g); return k >= g.bonus ? `Danger! EXP x${g.bonus} up to level ${g.level}` : k > 1 ? `Danger! EXP x${+k.toFixed(2)}` : 'Little left to learn here'; };
/** Every problem in the data, for validate(). */
export const gloomProblems = () => Object.values(db.maps).flatMap(m => (m.glooms || []).flatMap(g => [
  tileAt(m, ...g.at)?.name !== 'gloom' && `${g.id}: its middle is not gloom (run tools/build-world.mjs)`,
  !(g.level > 0 && g.bonus > 1 && g.power > 0 && g.rate > 0) && `${g.id}: level, bonus, power and rate must be set`,
  ...g.groups.flat().filter(e => !db.enemies[e]).map(e => `${g.id}: unknown enemy "${e}"`),
]).filter(Boolean).map(s => `maps/${m.id}.json gloom ${s}`));
