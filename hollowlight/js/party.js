// Everything a save file holds: party, inventory, gold, story flags, position.
import { db } from './data.js';

const KEY = 'hollowlight.save', VERSION = 1;
export const STATS = ['hp', 'mp', 'str', 'mag', 'def', 'res', 'spd'];
export let game = null;

export const expFor = lv => Math.round(18 * lv ** 1.7);                 // exp needed to leave level lv
function computeStats(h) {
  const c = db.characters[h.id];
  h.stats = Object.fromEntries(STATS.map(s => [s, Math.floor(c.base[s] + c.growth[s] * (h.level - 1))]));
}
export const charOf = h => db.characters[h.id];

function makeHero(id) { const h = { id, level: db.characters[id].level, exp: 0 }; computeStats(h); h.hp = h.stats.hp; h.mp = h.stats.mp; return h; }

export function newGame() {
  const g = db.game;
  game = { flags: {}, gold: g.gold, items: { ...g.items }, party: g.party.map(makeHero), where: { map: g.start.map, at: [...g.start.at], facing: g.start.facing }, frames: 0 };
}
export function saveGame() {
  try { localStorage.setItem(KEY, JSON.stringify({ ...game, version: VERSION, party: game.party.map(({ stats, ...h }) => h) })); return true; } catch { return false; }
}
export function hasSave() { try { return JSON.parse(localStorage.getItem(KEY))?.version === VERSION; } catch { return false; } }
export function loadGame() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.version !== VERSION || !db.maps[s.where.map]) return false;
    s.party.forEach(computeStats); game = s; return true;
  } catch { return false; }
}

/**
 * Story conditions used by dialogue, props and lighting in the JSON files.
 * { "flag": value } must match; a flag never set counts as false; "item:herb" asks about the bag.
 */
export const check = cond => Object.entries(cond || {}).every(([k, v]) => (k.startsWith('item:') ? !!game.items[k.slice(5)] : game.flags[k] ?? false) === v);

export function addItem(id, n) { game.items[id] = (game.items[id] || 0) + n; if (game.items[id] <= 0) delete game.items[id]; }

/** Add experience. Returns true when the hero gained at least one level. */
export function gainExp(h, n) {
  let up = false; h.exp += n;
  while (h.level < 99 && h.exp >= expFor(h.level)) {
    h.exp -= expFor(h.level); const old = h.stats; h.level++; computeStats(h); up = true;
    h.hp = Math.min(h.stats.hp, h.hp + h.stats.hp - old.hp); h.mp += h.stats.mp - old.mp;
  }
  return up;
}

/** Non-damage effects, shared by battle and the menu. Returns the number to show, or null if nothing happened. */
export function applySupport(effect, target, power = 0) {
  if (effect.type === 'revive') { if (target.hp > 0) return null; return target.hp = Math.ceil(target.stats.hp * effect.ratio); }
  if (target.hp <= 0) return null;
  const k = effect.type === 'restore_mp' ? 'mp' : 'hp', n = Math.min(target.stats[k] - target[k], effect.amount ?? Math.round(effect.power * (1 + power / 16)));
  if (n <= 0) return null;
  target[k] += n; return n;
}
