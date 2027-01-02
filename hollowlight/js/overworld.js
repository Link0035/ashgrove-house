// OVERWORLD state: any tile map (town, interior, cave or world map).
import { ctx, W, H, TILE, State, machine, fade, stats } from './engine.js';
import { input } from './input.js';
import { sfx, music } from './audio.js';
import { db, tileAt, covers, isSolid } from './data.js';
import { game, check, addItem, itemDef, restParty } from './party.js';
import { drawActor } from './sprites.js';
import { PROPS, propCanvas, drawGround, drawTall, isTall, drawLights, tileMask, drawTide, drawTaper } from './tiles.js';
import { heldGates, isStone, stonesOf, stoodOn, breathAt } from './rooms.js';
import { drawBird, shipSide } from './vehicles.js';
import { flight, landingSpot, worldPicture } from './flight.js';
import { text, textWidth, win, COL } from './ui.js';
import { gloomAt, gloomBattle, gloomNote } from './gloom.js';
import { knownPlaces, errand } from './story.js';
import { race, raceStep, stopRace, drawFlag, drawRace } from './race.js';

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
const WALK = 2, RUN = 4;                                       // pixels per frame; all divide 16
const TROT = 4, GALLOP = 8;

let map, hero, npcs, trail, twin = null, blocks = [], watchers = [], caught = false, staged = false, bumpWait = 0, banner = 0, tick = 0, highGround = null, flame = 0, past = [], echo = null, sunk = new Set(), breaths = 0, gust = null, big = true, gloom = null, safeSteps = 0, pending = null;
                                                               // pending: the scripted battle in progress

// ---- moving things ----
const makeActor = (sprite, at, facing) => ({ sprite, x: at[0], y: at[1], px: at[0] * TILE, py: at[1] * TILE, facing, phase: 0, dist: 0, moving: false });
function step(a, dir) { a.facing = dir; a.x += DIRS[dir][0]; a.y += DIRS[dir][1]; a.moving = true; }
/** Slide toward the logical tile. Returns true on the frame it arrives. */
function slide(a, speed) {
  if (!a.moving) return false;
  a.px += Math.sign(a.x * TILE - a.px) * speed; a.py += Math.sign(a.y * TILE - a.py) * speed;
  a.dist += speed; a.phase = (a.dist >> 3) & 3;
  if (a.px === a.x * TILE && a.py === a.y * TILE) { a.moving = false; return true; }
  return false;
}
const found = (list, x, y, size) => list.find(r => check(r.if) && covers(r, x, y, size?.(r)));
/** People come and go with the story, as scenery does. */
const present = n => check(n.def.if);
const npcAt = (x, y) => npcs.find(n => n.x === x && n.y === y && present(n));
const misfit = (x, y) => { const o = tileAt(map, x, y)?.only; return !!o && o !== (big ? 'big' : 'small'); };
export const canEnter = (x, y) => !misfit(x, y) && !isSolid(map, x, y, PROPS, check, game.ride) && !npcAt(x, y) && !shipAt(x, y) && !blockAt(x, y) && !(flooded() && isLow(x, y)) && !sunk.has(`${x},${y}`) && !map.props.some(p => p.hold && p.at[0] === x && p.at[1] === y && !openGate(p));
const blockAt = (x, y) => blocks.find(b => b.x === x && b.y === y);
/** The tide: on a map with "tide": { dry, wet, flag, dialogue } the sea bed is bare for `dry` steps and under water for `wet` steps, until the flag is set. */
const tideRuns = () => !!map.tide && !game.flags[map.tide.flag];
const tideLeft = () => { const { dry, wet } = map.tide, t = tick % (dry + wet); return t < dry ? dry - t : dry + wet - t; };
const flooded = () => tideRuns() && tick % (map.tide.dry + map.tide.wet) >= map.tide.dry;
const isLow = (x, y) => tileAt(map, x, y)?.name === 'seabed';
/** One step's worth of tide. Whoever is still on the sea bed when it comes in is put back on the last high ground. Returns true if it took them. */
function turnTide() {
  if (!tideRuns()) return false; const was = flooded(); tick++;
  if (!isLow(hero.x, hero.y)) highGround = [hero.x, hero.y];
  if (flooded() === was) return false; sfx(was ? 'dismount' : 'stairs'); if (was) return false;
  if (!isLow(hero.x, hero.y)) { gather(); return false; }
  hero.phase = 0; sfx('fall'); fade.start(() => { Object.assign(hero, { x: highGround[0], y: highGround[1], px: highGround[0] * TILE, py: highGround[1] * TILE, moving: false }); gather(); remember(); if (!game.flags[`swept_${map.id}`]) { game.flags[`swept_${map.id}`] = true; machine.push(State.DIALOGUE, { ref: map.tide.dialogue }); } });
  return true;
}
/** A lit taper: taken from a rack of candles ("tapers"), it burns for `taper.steps` steps, and a draught puts it out. What has "melt" needs it: wax runs away from it, and cold lamps take it. */
const draught = (x, y) => map.props.some(p => p.type === 'draught' && p.at[0] === x && p.at[1] === y && check(p.if));
function burnDown() {
  if (!flame) return; const cold = draught(hero.x, hero.y); flame = cold ? 0 : flame - 1;
  if (flame) return; sfx('fall'); const flag = cold ? 'seen_draught' : 'seen_burnt'; if (map.taper[cold ? 'draught' : 'burnt'] && !game.flags[flag]) { game.flags[flag] = true; hero.phase = 0; machine.push(State.DIALOGUE, { ref: map.taper[cold ? 'draught' : 'burnt'] }); }
}
function hold(p) {
  if (p.type === 'tapers') { flame = map.taper.steps; sfx('fire'); if (!game.flags.seen_tapers) { game.flags.seen_tapers = true; machine.push(State.DIALOGUE, { ref: map.taper.first }); } return; }
  if (!flame) { machine.push(State.DIALOGUE, { ref: p.dialogue }); return; }
  game.flags[p.melt] = true; sfx(p.type === 'waxdoor' ? 'dismount' : 'fire'); if (p.after) machine.push(State.DIALOGUE, { ref: p.after });
}
// ---- echoes, sinking stones, and doors that count (see rooms.js) ----
const feet = () => [hero, ...trail].map(a => [a.x, a.y]), weights = () => [[hero.x, hero.y], ...(echo ? [[echo.x, echo.y]] : [])];
/** Open for good, or only for as long as something is standing on its stone. */
const openGate = g => !!game.flags[g.flag] || heldGates(map, weights()).includes(g);
/** The echo sets off at the same moment as the party, along the way they went `delay` steps ago. */
function follow() {
  past.push([hero.x, hero.y]); const to = past[past.length - 1 - map.echo.delay]; if (!to) return;
  if (!echo) { echo = makeActor(null, to, 'down'); sfx('whistle'); return; }
  const d = Object.keys(DIRS).find(k => echo.x + DIRS[k][0] === to[0] && echo.y + DIRS[k][1] === to[1]); if (d) step(echo, d);
}
/** The sleeper's breath, and sweets that change one's size. Returns true if the party fell. */
const isPit = (x, y) => tileAt(map, x, y)?.name === 'gullet';
const gustTo = () => { const [x, y] = [hero.x + DIRS[gust.dir][0], hero.y + DIRS[gust.dir][1]]; return gust.left > 0 && (isPit(x, y) || canEnter(x, y)); };
function breathe() {
  const at = (...types) => map.props.find(p => types.includes(p.type) && p.at[0] === hero.x && p.at[1] === hero.y);
  if (map.grow) {
    const s = at('cake', 'drops'); if (s && big !== (s.type === 'cake')) { big = !big; gather(); sfx(big ? 'chest' : 'whistle'); }
    const w = big && at('weighplate'); if (w && !game.flags[w.flag]) { game.flags[w.flag] = true; sfx('door'); }
  }
  if (!map.breath) return false;
  if (gust) gust.left--; else { const dir = breathAt(map, ++breaths); if (dir && !(map.grow && big)) { gust = { dir, left: map.breath.pull }; sfx('whistle'); } }
  if (!gust || gustTo()) return false; gust = null; if (!isPit(hero.x, hero.y)) return false;
  hero.phase = 0; sfx('fall'); fade.start(() => { enterMap(map.id, map.breath.start, map.breath.facing || 'up'); const f = `gulped_${map.id}`; if (!game.flags[f]) { game.flags[f] = true; machine.push(State.DIALOGUE, { ref: map.breath.dialogue }); } }); return true;
}
/** What the floor makes of the step just taken. Returns true if it started something. */
function underfoot() {
  if (map.echo) for (const g of heldGates(map, weights())) if (g.hold.length > 1 && !game.flags[g.flag]) { game.flags[g.flag] = true; sfx('chest'); }
  for (const g of map.echo ? map.props : []) if (g.hold && g.at[0] === hero.x && g.at[1] === hero.y && !game.flags[g.flag]) { game.flags[g.flag] = true; sfx('chest'); }
  if (map.stand) for (const d of stoodOn(map, feet())) if (!game.flags[d.flag]) { game.flags[d.flag] = true; sfx('chest'); }
  const s = map.stones; if (!s || game.flags[s.flag]) return false;
  if (!isStone(map, hero.x, hero.y)) { if (sunk.size) { sunk.clear(); sfx('dismount'); } return false; }
  if (stonesOf(map).every(([x, y]) => sunk.has(`${x},${y}`) || (x === hero.x && y === hero.y))) { game.flags[s.flag] = true; sunk.clear(); sfx('chest'); return false; }
  if (Object.values(DIRS).some(([x, y]) => canEnter(hero.x + x, hero.y + y))) return false;
  hero.phase = 0; sfx('fall'); fade.start(() => { enterMap(map.id, s.start, s.facing || 'up'); const f = `wet_${map.id}`; if (!game.flags[f]) { game.flags[f] = true; machine.push(State.DIALOGUE, { ref: s.dialogue }); } }); return true;
}
/** Some nights there are five of them. */
function headcount() {
  const n = map.alone ? 0 : game.party.length - 1 + (map.fifth && check(map.fifth) ? 1 : 0);
  while (trail.length > n) trail.pop(); while (trail.length < n) { const a = trail[trail.length - 1] || hero; trail.push(makeActor(null, [a.x, a.y], a.facing)); }
}
/** The tile the airship is moored on, or null. */
const mooring = () => (map.airship && game.flags.has_airship ? game.airship || map.airship : null);
const shipAt = (x, y) => { const s = mooring(); return !!s && s[0] === x && s[1] === y; };
const playMusic = () => music(game.ride === 'air' ? 'flight' : game.ride === 'bird' ? 'ride' : map.music);

/** The nearest free tile, in case a town was rebuilt since the game was saved. */
function openTile(m, at) {
  const free = ([x, y]) => !isSolid(m, x, y, PROPS, check, game.ride);
  if (free(at) || m.overworld) return at;
  for (let r = 1; r < 12; r++) for (let y = at[1] - r; y <= at[1] + r; y++) for (let x = at[0] - r; x <= at[0] + r; x++) if (free([x, y]) && !m.triggers.some(t => covers(t, x, y))) return [x, y];
  return at;
}
/** Put the party on a map. */
export function enterMap(id, at, facing) {
  staged = false; const from = at;
  if (map?.overworld && hero && !db.maps[id].overworld) game.spot = [hero.x, hero.y];   // for the "you are here" mark indoors
  map = db.maps[id];
  if (!map.overworld) { game.ride = null; stopRace(); }        // striders wait outside
  else if (game.race) game.ride = 'bird';
  at = openTile(map, at);
  if (map.rest) game.home = { map: id, at: [...at], facing };
  hero = makeActor(null, at, facing);
  trail = map.alone ? [] : game.party.slice(1).map(() => makeActor(null, at, facing));
  npcs = map.npcs.map(n => Object.assign(makeActor(n.sprite, n.at, n.facing), { def: n, home: n.at, wait: 60 }));
  twin = map.twin ? makeActor(null, map.twin.at, map.twin.axis === 'xy' ? MIRRORED[facing] || facing : facing) : null;
  blocks = map.push && !game.flags[map.push.flag] ? map.push.at.map(at => makeActor(null, at, 'down')) : [];                 // solved rooms have been tidied
  callWatchers(); tick = 0; flame = 0; past = [[...at]]; echo = null; sunk.clear(); breaths = 0; gust = null; big = true; highGround = [...at];
  banner = 150; safeSteps = 4; gloom = gloomAt(map, ...at); remember(); if (game.ride === 'air') { game.where.at = [...from]; flight.start(map, from); } playMusic();
}
/** Show a place as a scene: the camera looks at `at`, and the cast stands where it is told. Each entry is [sprite, x, y, facing]. */
export function stage({ map: id, at, cast = [] }) {
  staged = true; twin = null; blocks = []; watchers = []; echo = null; sunk.clear(); gust = null; big = true; map = db.maps[id]; game.ride = null; banner = 0; hero = makeActor(null, at, 'down'); trail = [];
  npcs = [...map.npcs.filter(n => !cast.some(c => c[0] === n.sprite)).map(n => Object.assign(makeActor(n.sprite, n.at, n.facing), { def: n })), ...cast.map(([who, x, y, facing = 'down']) => Object.assign(makeActor(who, [x, y], facing), { def: {} }))];
}
function remember() { game.where = { map: map.id, at: [hero.x, hero.y], facing: hero.facing }; }

/** What a prop looks like right now. */
const stateOf = p => p.state?.find(s => check(s.if))?.state || '';
/** The way the belt on this tile runs, or nothing. A belt carries the party along until it ends. */
const beltAt = (x, y) => { const p = map.props.find(p => p.type === 'belt' && p.at[0] === x && p.at[1] === y && check(p.if)); return p && stateOf(p); };
const onIce = (x, y) => !!tileAt(map, x, y)?.slick;
/** What moves the party on without being asked: a belt, or ice, which keeps it going until something is in the way. */
const carriedBy = (x, y) => beltAt(x, y) || (onIce(x, y) ? hero.facing : null);
/** Trolleys can be pushed, never pulled. Once every plate has one, they lock, and the map's flag is set. */
function shove(b, dir) {
  const x = b.x + DIRS[dir][0], y = b.y + DIRS[dir][1], { flag, plates } = map.push;
  if (game.flags[flag] || !canEnter(x, y) || map.triggers.some(t => covers(t, x, y))) return;
  step(b, dir); sfx('bump'); if (plates.every(([i, j]) => blockAt(i, j))) { game.flags[flag] = true; sfx('chest'); }
}
/** On ice, a thing that has been pushed keeps going, as the party does. */
function glide(b) { if (onIce(b.x, b.y)) shove(b, b.facing); }
/** The one who leads here: some floors are walked alone. */
const leader = () => map.alone || game.party[0].id;
/** Watchers take a step for every step of the party's, but only while they are behind or beside it. Whoever they reach starts the room again; every third time, one of them loses interest. */
const caughtIn = {};
const inside = (x, y) => covers(map.watch.area, x, y);
function callWatchers() {
  caught = false; const w = map.watch;
  watchers = w && !game.flags[w.flag] ? w.at.slice(0, Math.max(1, w.at.length - Math.floor((caughtIn[map.id] || 0) / 3))).map(at => makeActor(null, at, 'down')) : [];
}
function stalk(dir) {
  if (!inside(hero.x, hero.y)) { if (watchers.some(a => a.moving || a.x !== a.px / TILE)) return; callWatchers(); return; }
  if (!inside(hero.x - DIRS[dir][0], hero.y - DIRS[dir][1])) return;
  const [fx, fy] = DIRS[dir];
  for (const a of watchers) {
    const dx = hero.x - a.x, dy = hero.y - a.y; if (-dx * fx - dy * fy > 0) continue;      // in front of the party: it is being looked at
    const h = dx && (dx > 0 ? 'right' : 'left'), v = dy && (dy > 0 ? 'down' : 'up');
    for (const d of Math.abs(dx) >= Math.abs(dy) ? [h, v] : [v, h]) {
      if (!d) continue; const x = a.x + DIRS[d][0], y = a.y + DIRS[d][1];
      if (x === hero.x && y === hero.y) { step(a, d); caught = true; return; }
      if (!inside(x, y) || !canEnter(x, y) || map.watch.keep.some(k => k[0] === x && k[1] === y) || watchers.some(b => b.x === x && b.y === y)) continue;
      step(a, d); break;
    }
  }
}
function takeBack() { caught = false; caughtIn[map.id] = (caughtIn[map.id] || 0) + 1; hero.phase = 0; sfx('fall'); fade.start(() => { enterMap(map.id, map.watch.start, 'up'); machine.push(State.DIALOGUE, { ref: map.watch.dialogue }); }); }
/** A mirror room: the reflection takes every step the other way round (left for right, and with "axis": "xy" also up for down). */
const MIRRORED = { left: 'right', right: 'left', up: 'down', down: 'up' };
function reflect(dir) {
  const d = dir === 'left' || dir === 'right' || map.twin.axis === 'xy' ? MIRRORED[dir] : dir; twin.facing = d;
  if (canEnter(twin.x + DIRS[d][0], twin.y + DIRS[d][1])) step(twin, d);
  const { flag, seals: [mine, its] } = map.twin; if (!game.flags[flag] && hero.x === mine[0] && hero.y === mine[1] && twin.x === its[0] && twin.y === its[1]) { game.flags[flag] = true; sfx('chest'); }
}

function moveHero() {
  const fast = input.held('b'), speed = gust ? RUN : game.ride === 'bird' ? (fast ? GALLOP : TROT) : fast ? RUN : WALK;
  if (slide(hero, speed) && arrive()) return;
  trail.forEach(t => slide(t, speed)); if (twin) slide(twin, speed); if (echo) slide(echo, speed); watchers.forEach(w => slide(w, speed)); blocks.forEach(b => { if (slide(b, speed)) glide(b); }); if (onIce(hero.x, hero.y)) hero.phase = 0;
  if (hero.moving) return; headcount();
  const belt = gust ? gust.dir : carriedBy(hero.x, hero.y), pushed = gust ? gustTo() : belt && canEnter(hero.x + DIRS[belt][0], hero.y + DIRS[belt][1]), dir = pushed ? belt : input.dir();
  if (!dir) { hero.phase = 0; trail.forEach(t => { t.phase = 0; }); bumpWait = 0; return; }
  hero.facing = dir;
  const [dx, dy] = DIRS[dir];
  if (watchers.some(w => w.x === hero.x + dx && w.y === hero.y + dy)) { takeBack(); return; }
  if (blockAt(hero.x + dx, hero.y + dy)) shove(blockAt(hero.x + dx, hero.y + dy), dir);
  if (!gust && !canEnter(hero.x + dx, hero.y + dy)) { hero.phase = 0; if (--bumpWait <= 0) { bumpWait = 24; if (flooded() && isLow(hero.x + dx, hero.y + dy)) { bumpWait = 14; turnTide(); } else sfx('bump'); } return; }      // leaning on the water is a way to wait for it
  // followers step into the tile the one ahead is leaving
  let ahead = { x: hero.x, y: hero.y }; if (map.stones && isStone(map, hero.x, hero.y) && !game.flags[map.stones.flag]) { sunk.add(`${hero.x},${hero.y}`); sfx('bump'); }
  for (const t of trail) {
    const old = { x: t.x, y: t.y }, d = Object.keys(DIRS).find(k => t.x + DIRS[k][0] === ahead.x && t.y + DIRS[k][1] === ahead.y);
    if (d) step(t, d);
    ahead = old;
  }
  step(hero, dir); if (map.echo) follow(); if (twin) reflect(dir); if (watchers.length) stalk(dir);
}

/** The world map sets its monsters by the closest known landmark. */
const nearestPlace = () => map.places?.filter(p => !p.secret).reduce((a, b) => (Math.hypot(b.at[0] - hero.x, b.at[1] - hero.y) < Math.hypot(a.at[0] - hero.x, a.at[1] - hero.y) ? b : a)).id;
/** Called once per finished step. Returns true if it started something. */
function arrive() {
  remember(); if (caught) { takeBack(); return true; }
  if (turnTide() || underfoot() || breathe()) return true;
  burnDown(); if (machine.current !== State.OVERWORLD) return true;
  const t = found(map.triggers, hero.x, hero.y);
  if (t?.kind === 'battle') { pending = t; hero.phase = 0; if (t.before) machine.push(State.DIALOGUE, { ref: t.before }); else startBattle(t.battle); return true; }
  const place = map.places?.find(p => p.at[0] === hero.x && p.at[1] === hero.y); if (place) game.flags[`seen_${place.id}`] = true;
  if (t?.kind === 'talk') { hero.phase = 0; machine.push(State.DIALOGUE, { ref: t.dialogue }); return true; }
  if (t) {
    sfx(t.kind === 'door' ? 'door' : 'stairs');
    fade.start(() => enterMap(t.to.map, t.to.at, t.to.facing));
    return true;
  }
  if (map.overworld && raceStep(hero.x, hero.y)) { hero.phase = 0; return true; }
  const was = gloom; gloom = gloomAt(map, hero.x, hero.y);
  if (gloom && gloom !== was) {
    banner = 150; sfx('fall'); const flag = `seen_${gloom.id}`;
    if (!game.flags[flag]) { game.flags[flag] = true; if (!game.ride) safeSteps = 3; hero.phase = 0; machine.push(State.DIALOGUE, { lines: gloom.text }); return true; }
  }
  if (gust || carriedBy(hero.x, hero.y)) return false;                    // no ambush while being carried
  if (game.ride) return false;                                 // nothing can catch a strider
  if (safeSteps > 0) { safeSteps--; return false; }
  if (gloom) { if (Math.random() >= gloom.rate) return false; startBattle(gloomBattle(gloom)); return true; }
  const name = tileAt(map, hero.x, hero.y).name, zone = map.encounters.find(z => z.tiles.includes(name) && (!z.near || z.near.includes(nearestPlace())));
  if (zone && Math.random() < zone.rate) {
    const group = zone.groups[Math.floor(Math.random() * zone.groups.length)];
    startBattle({ enemies: group, backdrop: zone.backdrop }); return true;
  }
  return false;
}

function startBattle(params) {
  safeSteps = 6; sfx('encounter'); music(null);
  fade.start(() => machine.push(State.BATTLE, params), 'battle', 26);
}

/** Talk to, read or open whatever the hero is facing. */
function interact() {
  const [dx, dy] = DIRS[hero.facing], reach = tileAt(map, hero.x + dx, hero.y + dy)?.counter ? 2 : 1;      // shopkeepers serve across the counter
  const x = hero.x + dx * reach, y = hero.y + dy * reach, n = npcAt(x, y);
  if (n) { if (n.moving) return; n.facing = OPPOSITE[hero.facing]; machine.push(State.DIALOGUE, { ref: n.def.dialogue }); return; }
  const chest = found(map.props.filter(p => p.item), x, y);
  if (chest) {
    if (game.flags[chest.flag]) return;
    game.flags[chest.flag] = true; addItem(chest.item, chest.count); sfx('chest');
    machine.push(State.DIALOGUE, { lines: [`Found ${itemDef(chest.item).name}${chest.count > 1 ? ` x${chest.count}` : ''}.`] }); return;
  }
  const wick = found(map.props.filter(p => p.type === 'tapers' || (p.melt && !game.flags[p.melt])), x, y, p => PROPS[p.type].solid); if (wick && map.taper) { hold(wick); return; }
  const thing = found([...map.props, ...map.spots].filter(p => p.dialogue), x, y, p => p.size || PROPS[p.type]?.solid);
  if (thing) { machine.push(State.DIALOGUE, { ref: thing.dialogue }); return; }
  if (shipAt(x, y)) { board(); return; }
  if (map.push?.dialogue) { machine.push(State.DIALOGUE, { ref: map.push.dialogue }); return; }
  if (map.overworld && game.flags.has_strider) whistle();
}

// ---- getting about ----
/** Call the striders, or get down. Both need open ground. */
function whistle() {
  if (game.race) { machine.push(State.DIALOGUE, { ref: race().stop }); return; }
  if (gloom) { sfx('deny'); machine.push(State.DIALOGUE, { lines: [game.ride ? 'The striders will not stop here.' : 'You whistle. Nothing comes. The striders know better.'] }); return; }
  if (!tileAt(map, hero.x, hero.y).land) { sfx('deny'); return; }
  game.ride = game.ride ? null : 'bird'; sfx(game.ride ? 'whistle' : 'dismount');
  gather(); playMusic();
}
/** Bring the followers to the hero, so nobody is left standing in a river. */
function gather() { trail.forEach(t => Object.assign(t, { x: hero.x, y: hero.y, px: hero.px, py: hero.py, moving: false })); }
function board() { stopRace(); const at = mooring(); sfx('confirm'); fade.start(() => { game.ride = 'air'; flight.start(map, at); playMusic(); }); }
function touchDown(at) {
  fade.start(() => {
    game.airship = at; game.ride = null; const [x, y] = landingSpot(map, ...at);
    Object.assign(hero, { x, y, px: x * TILE, py: y * TILE, facing: y > at[1] ? 'up' : y < at[1] ? 'down' : x > at[0] ? 'left' : 'right', moving: false, phase: 0 });
    gather(); safeSteps = 4; gloom = null; remember(); playMusic();
  });
}

function wanderNpcs() {
  for (const n of npcs) {
    slide(n, 1);
    if (!n.def.wander || !present(n) || n.moving || --n.wait > 0) continue;
    n.wait = 40 + Math.random() * 120 | 0; n.phase = 0;
    const d = Object.keys(DIRS)[Math.random() * 4 | 0], x = n.x + DIRS[d][0], y = n.y + DIRS[d][1];
    const party = [hero, ...trail].some(a => a.x === x && a.y === y);
    if (Math.abs(x - n.home[0]) + Math.abs(y - n.home[1]) <= n.def.wander && canEnter(x, y) && !party) step(n, d);
  }
}

// ---- drawing ----
const camAxis = (p, size, view) => (size <= view ? (size - view) >> 1 : Math.max(0, Math.min(size - view, p + 8 - (view >> 1))));
export const camera = () => ({ x: camAxis(hero.px, map.w * TILE, W), y: camAxis(hero.py, map.h * TILE, H) });

/** A speech bubble over somebody who would like some help. */
function bubble(c, x, y) {
  for (const [a, b, w, h, col] of [[0, 0, 11, 9, '#181828'], [1, 1, 9, 7, '#f8f8f8'], [4, 9, 4, 1, '#181828'], [5, 8, 2, 1, '#f8f8f8'], [5, 10, 2, 1, '#181828'], [2, 4, 1, 2, '#4060a8'], [5, 4, 1, 2, '#4060a8'], [8, 4, 1, 2, '#4060a8']]) { c.fillStyle = col; c.fillRect(Math.round(x) + a, Math.round(y) + b, w, h); }
}
function drawMap(c) {
  const cam = camera(), x0 = Math.floor(cam.x / TILE), y0 = Math.floor(cam.y / TILE);
  const tide = tideRuns() && !staged ? flooded() ? 2 : tideLeft() <= 4 ? 1 : 0 : 0;      // the sea bed shines before the water comes
  const sprites = [];                                          // everything that stands up, sorted by its feet
  if (map.w * TILE < W || map.h * TILE < H) { c.fillStyle = '#080810'; c.fillRect(0, 0, W, H); }
  for (let y = y0; y <= y0 + 17; y++) for (let x = x0 - 1; x <= x0 + 17; x++) {
    let t = tileAt(map, x, y); if (!t) continue; if (sunk.size && sunk.has(`${x},${y}`) && !trail.some(a => Math.abs(a.px - x * TILE) < 12 && Math.abs(a.py - y * TILE) < 12)) t = db.tiles.sunkstone;
    const sx = x * TILE - cam.x, sy = y * TILE - cam.y;
    if (y <= y0 + 14) drawGround(c, t, t.blend ? tileMask(map, t, x, y) : 0, x, y, sx, sy, stats.frame);
    if (isTall(t)) sprites.push([y * TILE + 15, () => drawTall(c, t, x, y, sx, sy)]);
    if (tide && t.name === 'seabed' && y <= y0 + 14) drawTide(c, tide === 2, [[0, -1], [1, 0], [0, 1], [-1, 0]].reduce((m, [a, b], i) => m | (isLow(x + a, y + b) ? 0 : 1 << i), 0), x, y, sx, sy, stats.frame);
  }
  const lights = [];
  for (const p of map.props) {
    if (!check(p.if)) continue;
    const d = PROPS[p.type], [ox, oy] = p.offset || [0, 0], bottom = (p.at[1] + (d.solid[1] || 1)) * TILE + oy;
    const sx = p.at[0] * TILE + ox - cam.x + (d.solid[0] ? (d.solid[0] * TILE - d.w) >> 1 : 0), sy = bottom - d.h - cam.y;
    const state = p.item ? (game.flags[p.flag] ? 'open' : 'closed') : (p.hold ? (openGate(p) ? 'open' : '') : p.type === 'echoplate' ? (weights().some(([a, b]) => a === p.at[0] && b === p.at[1]) ? 'down' : '') : p.type === 'footmark' ? (feet().some(([a, b]) => a === p.at[0] && b === p.at[1]) ? 'down' : '') : p.type === 'weighplate' ? (game.flags[p.flag] ? 'down' : '') : stateOf(p)) + (d.frames ? (stats.frame >> 2) % d.frames : '');
    if (sx < W && sx + d.w > 0 && sy < H && sy + d.h > 0) sprites.push([d.solid[0] || d.h > 16 ? bottom - 1 : bottom - 16.5, () => c.drawImage(propCanvas(p, state), sx, sy)]);    // flat things lie under everybody's feet
    const l = state === 'lit' ? d.lit : d.light;
    if (l) lights.push({ x: sx + d.w / 2, y: sy + l.y, r: l.r, color: l.color });
  }
  if (twin) lights.push({ x: twin.px - cam.x + 8, y: twin.py - cam.y, r: 46, color: 'cool' });
  const ship = mooring();
  if (ship) sprites.push([ship[1] * TILE + 14, () => c.drawImage(shipSide(), ship[0] * TILE - cam.x - 15, ship[1] * TILE - cam.y - 28)]);
  const rider = (a, id, x, y) => {                              // a hero on a strider, wading if the tile is a river
    const deep = tileAt(map, Math.round(a.px / TILE), Math.round(a.py / TILE))?.pass ? 6 : 0, sit = () => { c.save(); c.beginPath(); c.rect(x - 8, y - 40, 32, 35 + deep); c.clip(); drawActor(c, id, a.facing, 0, x + (a.facing === 'left' ? 3 : a.facing === 'right' ? -3 : 0), y - 21 + deep); c.restore(); };
    if (a.facing === 'down') sit();
    c.save(); c.beginPath(); c.rect(x - 12, y - 24, 40, 40); c.clip(); drawBird(c, a.facing, a.phase, x, y + deep); c.restore();
    if (a.facing !== 'down') sit();
    if (deep) { c.fillStyle = '#e8f8f8'; c.fillRect(x + 1 - (stats.frame >> 4 & 1), y + 14, 14 + (stats.frame >> 4 & 1) * 2, 1); }
  };
  const actor = (a, id, nudge) => sprites.push([a.py + 15 + nudge, () => { if (game.ride === 'bird') { rider(a, id, a.px - cam.x, a.py - cam.y); return; } c.fillStyle = 'rgba(16,16,40,.3)'; c.fillRect(a.px - cam.x + 3, a.py - cam.y + 13, 10, 3); if (big || npcs.includes(a)) { drawActor(c, id, a.facing, a.phase, a.px - cam.x, a.py - cam.y - 9); return; } c.save(); c.translate(a.px - cam.x + 4, a.py - cam.y + 3); c.scale(.5, .5); drawActor(c, id, a.facing, a.phase, 0, 0); c.restore(); }]);
  npcs.filter(present).forEach(n => actor(n, n.sprite, 0));
  if (!staged) for (const n of npcs) if (n.def.errand && present(n) && [].concat(n.def.errand).some(id => errand(id).state === 'asking')) sprites.push([1e6, () => bubble(c, n.px - cam.x + 3, n.py - cam.y - 20 - (stats.frame >> 4 & 1))]);
  if (map.overworld && race() && !staged) race().flags.forEach(([x, y], i) => { if (i >= race().n) sprites.push([y * TILE + 15, () => drawFlag(c, x * TILE - cam.x, y * TILE - cam.y, i === race().n)]); });
  trail.forEach((t, i) => actor(t, game.party[i + 1] ? db.characters[game.party[i + 1].id].sprite : 'fifth', -.2 - i * .1));
  for (const b of blocks) { const cv = propCanvas({ type: map.push.type }); sprites.push([b.py + 14.5, () => c.drawImage(cv, b.px - cam.x + ((TILE - cv.width) >> 1), b.py - cam.y + TILE - cv.height)]); }
  if (twin) sprites.push([twin.py + 15, () => { c.globalAlpha = .75; drawActor(c, db.characters[game.party[0].id].sprite, twin.facing, twin.phase, twin.px - cam.x, twin.py - cam.y - 9); c.globalAlpha = 1; }]);
  if (echo) { lights.push({ x: echo.px - cam.x + 8, y: echo.py - cam.y, r: 30, color: 'cool' }); sprites.push([echo.py + 15, () => { c.globalAlpha = .45 + (stats.frame >> 3 & 1) * .1; drawActor(c, db.characters[leader()].sprite, echo.facing, echo.phase, echo.px - cam.x, echo.py - cam.y - 9); c.globalAlpha = 1; }]); }
  for (const w of watchers) { const cv = propCanvas({ type: map.watch.type || 'watcher' }); lights.push({ x: w.px - cam.x + 8, y: w.py - cam.y - 12, r: 15, color: 'cool' }); sprites.push([w.py + 14.5, () => c.drawImage(cv, w.px - cam.x + ((TILE - cv.width) >> 1), w.py - cam.y + TILE - cv.height)]); }
  if (!staged) actor(hero, db.characters[leader()].sprite, 0);
  if (flame && !staged) sprites.push([hero.py + (hero.facing === 'up' ? 14 : 15.5), () => drawTaper(c, hero.px - cam.x + { left: -2, right: 14, up: 12, down: 1 }[hero.facing], hero.py - cam.y - 2, stats.frame)]);
  sprites.sort((a, b) => a[0] - b[0]).forEach(s => s[1]());
  const amb = map.light?.find(l => check(l.if))?.ambient;
  if (amb) {
    if (map.lantern && !staged) lights.push({ x: hero.px - cam.x + 8, y: hero.py - cam.y, r: map.lantern + (stats.frame >> 3) % 2, color: 'lantern' });
    if (flame && !staged) lights.push({ x: hero.px - cam.x + 8, y: hero.py - cam.y, r: 34 + flame + (stats.frame >> 2) % 3, color: 'fire' });
    drawLights(c, amb, lights, W, H);
  }
}

const openMenu = () => { sfx('confirm'); machine.push(State.MENU, { view: input.pressed('map') ? 'map' : 'root' }); };
/** Corner map on foot and by strider: the land around the party, one pixel per tile. */
function drawNearby(c) {
  const w = 64, h = 48, x = W - w - 6, y = H - h - 6, clamp = (v, max) => Math.max(0, Math.min(max, Math.round(v))), ox = clamp(hero.px / TILE - w / 2, map.w - w), oy = clamp(hero.py / TILE - h / 2, map.h - h);
  c.fillStyle = '#181828'; c.fillRect(x - 2, y - 2, w + 4, h + 4); c.fillStyle = '#f8f8f8'; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.drawImage(worldPicture(map), ox, oy, w, h, x, y, w, h);
  const dot = ([tx, ty], col) => { const a = tx - ox, b = ty - oy; if (a < 2 || b < 2 || a > w - 3 || b > h - 3) return; c.fillStyle = '#181828'; c.fillRect(x + a - 2, y + b - 2, 5, 5); c.fillStyle = col; c.fillRect(x + a - 1, y + b - 1, 3, 3); };
  for (const p of knownPlaces()) dot(p.at, p.goal ? '#f8d860' : p.chore ? '#78e070' : p.gloom ? '#d070f0' : '#f8f8f8');
  if (mooring()) dot(mooring(), '#f89858'); if (stats.frame >> 4 & 1) dot([hero.x, hero.y], '#60f0f8');
}
export const overworld = {
  /** params: { map, at, facing } */
  enter(p) { enterMap(p.map, p.at, p.facing); },
  resume(result) {
    if (result?.travel) { const t = result.travel; sfx('stairs'); fade.start(() => enterMap(t.map, t.at, t.facing)); return; }
    if (result?.leave) { pending = null; return; }
    const tried = pending;
    if (pending) {                                             // before-talk -> battle -> after-talk
      if (result === undefined) { startBattle(pending.battle); return; }
      const t = pending; pending = null;
      if (result === 'victory') { game.flags[t.flag] = true; playMusic(); if (t.after) machine.push(State.DIALOGUE, { ref: t.after }); return; }
    }
    if (result === 'defeat' && tried?.retry) {                 // a hero's own trial may be tried again at once
      restParty(); enterMap(map.id, tried.retry.at, tried.retry.facing); machine.push(State.DIALOGUE, { ref: tried.retry.dialogue }); return;
    }
    if (result === 'defeat') {                                 // no game over: wake in town, purse lighter
      game.party.forEach(h => { h.hp = h.stats.hp; h.mp = h.stats.mp; }); game.gold = Math.floor(game.gold / 2);
      const s = game.home || db.game.start, first = s.map === db.game.start.map; game.ride = null; game.airship = null;    // the ship is brought back too
      enterMap(s.map, s.at, s.facing);
      machine.push(State.DIALOGUE, { lines: [`You wake ${first ? 'by the Great Lamp' : `in ${map.name}`}. Someone carried you here, and kept half your gold for the trouble.`] });
    } else playMusic();
  },
  update() {
    game.frames++; if (banner) banner--;
    if (game.ride === 'air' && flight.tile() && (input.pressed('menu') || input.pressed('map'))) { game.where.at = flight.tile(); openMenu(); return; }
    if (game.ride === 'air') { const at = flight.update(); if (at) touchDown(at); return; }
    wanderNpcs();
    if (!hero.moving) {
      if (input.pressed('a')) { interact(); return; }
      if (input.pressed('menu') || input.pressed('map')) { openMenu(); return; }
    }
    moveHero();
  },
  draw(c = ctx) {
    if (game.ride === 'air') { flight.draw(c); return; }
    drawMap(c); if (map.overworld && !staged && machine.current === State.OVERWORLD) { drawNearby(c); drawRace(c, camera(), hero); }
    if (tideRuns() && !staged && machine.current === State.OVERWORLD) {      // how many steps until the tide turns
      const wet = flooded(), n = tideLeft(), of = wet ? map.tide.wet : map.tide.dry, w = of * 4 + 38; win(c, 6, H - 26, w, 20); text(c, 'Tide', 12, H - 20, !wet && n <= 4 ? COL.bad : undefined);
      for (let i = 0; i < of; i++) { c.fillStyle = i < n ? (wet ? '#58a0e0' : n <= 4 ? '#f87858' : '#e8d8a0') : '#303048'; c.fillRect(36 + i * 4, H - 19, 3, 7); }
    }
    if (map.breath && !staged && machine.current === State.OVERWORLD) {      // how many steps until the next breath, and which way it goes
      const { every } = map.breath, n = breaths % every, dir = gust?.dir || breathAt(map, breaths - n + every), w = every * 6 + 62; win(c, 6, H - 26, w, 20); text(c, 'Breath', 12, H - 20, gust || n === every - 1 ? COL.bad : undefined);
      for (let i = 0; i < every; i++) { c.fillStyle = gust || i < n ? '#f0a0a0' : '#585888'; c.fillRect(50 + i * 6, H - 19, 4, 7); }
      const [ax, ay] = DIRS[dir], cx = 56 + every * 6, cy = H - 16; c.fillStyle = '#f8f8f8'; for (let i = 0; i < 4; i++) c.fillRect(cx + ax * (3 - i) - (ay ? i : 0), cy + ay * (3 - i) - (ax ? i : 0), ay ? i * 2 + 1 : 1, ax ? i * 2 + 1 : 1);
      if (gust) { const [gx, gy] = DIRS[gust.dir]; c.fillStyle = 'rgba(248,232,232,.45)'; for (let i = 0; i < 26; i++) { const u = (i * 97 + stats.frame * 9) % 300 - 20, v = i * 61 % 240, l = 14 + i % 4 * 6; if (gx) c.fillRect(gx > 0 ? u : W - u, v, l, 1); else c.fillRect(v * W / 240, gy > 0 ? u : H - u, 1, l); } }
    }
    if (flame && !staged && machine.current === State.OVERWORLD) {           // how much taper is left
      const of = map.taper.steps, low = flame <= 8; win(c, 6, H - 26, of * 3 + 50, 20); text(c, 'Taper', 12, H - 20, low ? COL.bad : undefined);
      for (let i = 0; i < of; i++) { c.fillStyle = i < flame ? (low ? '#f87858' : '#f8d878') : '#303048'; c.fillRect(48 + i * 3, H - 19, 2, 7); }
    }
    if (banner > 0 && !race() && machine.current === State.OVERWORLD) {
      const name = gloom ? gloom.name : map.name, note = gloom && gloomNote(gloom), w = Math.max(textWidth(name), note ? textWidth(note) : 0) + 24, y = 10 - Math.max(0, 12 - Math.min(banner, 150 - banner)) * (note ? 4 : 3);
      win(c, (W - w) >> 1, y, w, note ? 33 : 20); text(c, name, W / 2, y + 6, undefined, 'center'); if (note) text(c, note, W / 2, y + 19, COL.bad, 'center');
    }
  },
  canEnter,
  /** Read-only view for tests and debugging. */
  peek: () => ({ map: map.id, x: hero.x, y: hero.y, moving: hero.moving, facing: hero.facing, ride: game.ride, twin: twin && [twin.x, twin.y], blocks: blocks.map(b => [b.x, b.y]), watchers: watchers.map(w => [w.x, w.y]), flame, echo: echo && [echo.x, echo.y], big, breath: map.breath ? breaths : null, blown: !!gust, sunk: sunk.size, people: trail.length + 1, tide: tideRuns() ? { wet: flooded(), left: tideLeft() } : null, mooring: mooring() }),
};
