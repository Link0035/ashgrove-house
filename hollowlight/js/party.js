// Everything a save file holds: party, inventory, gold, story flags, position.
import { db } from './data.js';

const KEY = 'hollowlight.save', VERSION = 2;
export const STATS = ['hp', 'mp', 'str', 'mag', 'def', 'res', 'spd'];
export let game = null;

export const expFor = lv => Math.round(18 * lv ** 1.7);                 // exp needed to leave level lv
export const SLOTS = ['weapon', 'armor', 'accessory'];
/** Bag entries may be items or equipment; ids are unique across both files. */
export const itemDef = id => db.items[id] || db.equipment[id];

/** Level stats plus everything worn. Pass other equipment to preview a change. */
export function statsWith(h, equipment = h.equipment) {
  const c = db.characters[h.id], worn = Object.values(equipment).filter(Boolean).map(id => db.equipment[id].stats);
  return Object.fromEntries(STATS.map(s => [s, Math.max(1, Math.floor(c.base[s] + c.growth[s] * (h.level - 1)) + worn.reduce((n, g) => n + (g[s] || 0), 0))]));
}
function computeStats(h) { h.stats = statsWith(h); h.hp = Math.min(h.hp ?? Infinity, h.stats.hp); h.mp = Math.min(h.mp ?? Infinity, h.stats.mp); }

/** Wear something from the bag, or pass null to empty the slot. The old piece goes back in the bag. */
export function equip(h, slot, id) {
  if (h.equipment[slot]) addItem(h.equipment[slot], 1);
  if (id) addItem(id, -1);
  h.equipment[slot] = id; computeStats(h);
}
export const canWear = (h, slot) => Object.keys(game.items).filter(id => db.equipment[id]?.slot === slot && db.equipment[id].for.includes(h.id));
/** Abilities that came with levels, then those learned in magic shops. */
export const knownAbilities = h => [...charOf(h).abilities.filter(a => a.level <= h.level).map(a => a.id), ...h.learned];
export const learn = (h, id) => { if (!knownAbilities(h).includes(id)) h.learned.push(id); };
/** A night at an inn. */
export const restParty = () => game.party.forEach(h => { h.hp = h.stats.hp; h.mp = h.stats.mp; });
export const charOf = h => db.characters[h.id];
/** The path a hero chose at the end of their own tale (data/tales.json), or undefined. */
export const pathOf = h => db.tales[h.id]?.paths[game.flags[`${h.id}_path`]];
/** A hero's special command, as changed by that choice. */
export const commandOf = h => ({ ...charOf(h).command, ...pathOf(h)?.command });

function makeHero(id) { const c = db.characters[id], h = { id, level: c.level, exp: 0, learned: [], equipment: { ...c.equipment } }; computeStats(h); return h; }

export function newGame() {
  const g = db.game;
  game = { flags: {}, gold: g.gold, items: { ...g.items }, party: g.party.map(makeHero), where: { map: g.start.map, at: [...g.start.at], facing: g.start.facing }, frames: 0,
    ride: null,                                                  // null on foot, 'bird' or 'air'
    home: null, airship: null };                                 // last town rested in; tile the ship is moored on
}
/** Saving is free in towns and on the overworld (maps with "save": true). Elsewhere it takes a save lamp. */
export const canSave = () => !!db.maps[game.where.map].save;
export function saveGame() {
  try { localStorage.setItem(KEY, JSON.stringify({ ...game, version: VERSION, party: game.party.map(({ stats, ...h }) => h) })); return true; } catch { return false; }
}
export function hasSave() { try { return JSON.parse(localStorage.getItem(KEY))?.version <= VERSION; } catch { return false; } }
export function loadGame() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (!(s?.version <= VERSION) || !db.maps[s.where.map]) return false;
    s.party.forEach(h => { h.equipment ||= { ...db.characters[h.id].equipment }; h.learned = (h.learned || []).filter(id => db.abilities[id]); computeStats(h); });   // older saves lack these
    if (s.version === 1 && db.maps[s.where.map].overworld) {     // the world map was redrawn after version 1
      const [x, y] = db.maps[s.where.map].places[0].at; s.where.at = [x, y + 1];
    }
    delete s.version; game = s; return true;
  } catch { return false; }
}

/**
 * Story conditions used by dialogue, props and lighting in the JSON files.
 * { "flag": value } must match; a flag never set counts as false; "item:herb" asks about the bag,
 * "gold:20" whether the party can pay that much.
 */
export const check = cond => Object.entries(cond || {}).every(([k, v]) => (k.startsWith('item:') ? !!game.items[k.slice(5)] : k.startsWith('gold:') ? game.gold >= +k.slice(5) : game.flags[k] ?? false) === v);

export function addItem(id, n) { game.items[id] = (game.items[id] || 0) + n; if (game.items[id] <= 0) delete game.items[id]; }

/** The cheats page of the menu: what EXP and gold won in fights and given as thanks are multiplied by. Part of the save file. */
export const TIMES = [1, 2, 4, 8, 10, 20];
export const times = k => (TIMES.includes(game.cheats?.[k]) ? game.cheats[k] : 1);
export function setTimes(k, step) { game.cheats = { exp: times('exp'), gold: times('gold') }; game.cheats[k] = TIMES[(TIMES.indexOf(times(k)) + step + TIMES.length) % TIMES.length]; }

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
