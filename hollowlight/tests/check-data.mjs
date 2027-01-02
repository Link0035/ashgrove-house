// node tests/check-data.mjs : checks every JSON file and that each map's exits can be reached on foot.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
// art modules only touch the DOM when they draw, so an empty stand-in is enough to import them
globalThis.document = { getElementById: () => ({ getContext: () => ({}) }), createElement: () => ({ getContext: () => ({}) }) };
const { db, loadData, validate, isSolid, covers, tileAt } = await import('../js/data.js');
const { tileNames, PROPS, BACKDROPS } = await import('../js/tiles.js');
const { spriteProblems } = await import('../js/sprites.js');
const { monsterNames, monsterColors, creatureProblems } = await import('../js/monsters.js');
const { birdProblems } = await import('../js/vehicles.js');
const { sceneryProblems } = await import('../js/art/scenery.js');
const { gloomProblems } = await import('../js/gloom.js');
const { walkDream, walkEcho, walkStones, walkStand, stonesOf, isStone } = await import('../js/rooms.js');
const { PASSIVES, COMMANDS } = await import('../js/mechanics.js');
const { songNames, songProblems, sfxNames } = await import('../js/audio.js');
await loadData(async p => JSON.parse(await readFile(`${root}data/${p}`, 'utf8')));
const bad = songProblems().concat(validate({ tiles: tileNames(), spriteProblems, passives: Object.keys(PASSIVES), commands: Object.keys(COMMANDS), monsters: monsterNames(), monsterColors, creatureProblems, birdProblems, sceneryProblems, props: PROPS, songs: songNames(), backdrops: BACKDROPS, glooms: gloomProblems() }));

// Nobody gets past a boss by accident: stairs one can see, but that only open when a boss falls, cannot be reached without meeting that boss first.
for (const m of Object.values(db.maps)) for (const b of m.triggers.filter(t => t.kind === 'battle' && t.flag)) for (const exit of m.triggers.filter(t => t.to && t.if?.[b.flag] === true && m.props.some(p => !p.if && String(p.at) === String(t.at)))) {
  const free = { ...m, props: m.props.filter(p => !p.if) }, on = (t, x, y) => covers(t, x, y), from = Object.values(db.maps).filter(o => o.id !== exit.to.map).flatMap(o => o.triggers.filter(t => t.to?.map === m.id && !t.if?.[b.flag]).map(t => t.to.at)), seen = new Set(from.map(String)), q = [...from];
  for (let i = 0; i < q.length; i++) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[i][0] + a, y = q[i][1] + c, k = `${x},${y}`; if (seen.has(k)) continue;
    if (on(exit, x, y)) { bad.push(`maps/${m.id}.json: the exit at ${x},${y} can be reached without meeting ${b.battle.enemies[0]}`); i = q.length; break; } if (!isSolid(free, x, y, PROPS, () => true) && !on(b, x, y)) { seen.add(k); q.push([x, y]); } }
}

// A moment that asks for a sound gets one: a wrong name would only be silent.
for (const [id, d] of Object.entries(db.dialogues)) for (const [n, v] of Object.entries(d.nodes)) if (v.sfx && !sfxNames().includes(v.sfx)) bad.push(`dialogues/${id}.json ${n}: no sound is called "${v.sfx}"`);

// Regular enemies: every one lives somewhere, and within a design each later colour is stronger than the one before.
const regular = Object.entries(db.enemies).filter(([, e]) => e.stats && !e.boss), met = new Set(Object.values(db.maps).flatMap(m => m.encounters.flatMap(z => z.groups.flat()))), last = {}, looks = new Set();
for (const [id, e] of Object.entries(db.enemies)) if (e.name?.length > 24) bad.push(`enemies.json ${id}: "${e.name}" is too long for the battle window`);
for (const [id, e] of regular) {
  const was = last[e.art], look = `${e.art}/${e.colors || 'base'}`; last[e.art] = e;
  if (!met.has(id)) bad.push(`enemies.json ${id}: no map has it`);
  if (looks.has(look)) bad.push(`enemies.json ${id}: another enemy already looks like ${look}`); looks.add(look);
  if (was && !(e.stats.hp > was.stats.hp && Math.max(e.stats.str, e.stats.mag) > Math.max(was.stats.str, was.stats.mag) && e.exp > was.exp)) bad.push(`enemies.json ${id}: should be stronger than ${was.name}, or stand before it`);
}

// The twelve great beasts: each in a hidden cave of its own, asked before the fight, named on a wanted board, and worth more than the one before.
const lairs = db.game.maps.filter(id => id.startsWith('lair_')).map(id => db.maps[id]), beasts = lairs.map(m => m.triggers.find(t => t.kind === 'battle')), boards = JSON.stringify(db.dialogues.hunts);
if (lairs.length !== 12 || new Set(beasts.map(b => b.battle.enemies[0])).size !== 12) bad.push(`there should be twelve great beasts, found ${lairs.length}`);
lairs.forEach((m, i) => { const e = db.enemies[beasts[i].battle.enemies[0]], was = i && db.enemies[beasts[i - 1].battle.enemies[0]]; if (!Object.values(db.maps).find(w => w.overworld).places.find(p => p.id === m.id)?.secret) bad.push(`${m.id}: should be a secret place`); if (!boards.includes(`:${m.id}}`)) bad.push(`${m.id}: no wanted board mentions it`); if (was && !(e.exp > was.exp && e.gold > was.gold && e.stats.hp > was.stats.hp)) bad.push(`${e.name}: should be stronger and worth more than ${was.name}`); });

// Strider races: every course can be finished, with a little to spare but not too much, and never leads through the gloom.
{ const w = Object.values(db.maps).find(m => m.overworld), gloomy = (x, y) => w.glooms.some(g => Math.hypot(g.at[0] - x, g.at[1] - y) <= g.r + 1);
  for (const [id, r] of Object.entries(w.races || {})) {
    let at = r.start, sum = 0; for (const f of r.flags) { const d = new Map([[at.join(), 0]]), q = [at]; for (let i = 0; i < q.length && !d.has(f.join()); i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[i][0] + a, y = q[i][1] + b, k = `${x},${y}`; if (!d.has(k) && !gloomy(x, y) && !w.triggers.some(t => covers(t, x, y)) && !isSolid(w, x, y, PROPS, c => !c, 'bird')) { d.set(k, d.get(q[i].join()) + 1); q.push([x, y]); } } if (!d.has(f.join())) { bad.push(`race ${id}: no way to the flag at ${f}`); break; } sum += d.get(f.join()); at = f; }
    if (r.steps < sum * 1.08 || r.steps > sum * 1.5) bad.push(`race ${id}: ${sum} steps at best, so ${r.steps} is not fair`);
  } }

// every file that names a "$schema" must match it
const { schemaErrors } = await import('./schema.mjs');
for (const n of db.game.data) {
  const file = JSON.parse(await readFile(`${root}data/${n}.json`, 'utf8'));
  if (file.$schema) bad.push(...schemaErrors(JSON.parse(await readFile(`${root}data/${file.$schema}`, 'utf8')), file).map(e => `${n}.json${e}`));
}

// Flood fill through the whole game, once per way of travelling. Story scenery counts as open,
// so whatever is out of reach here is kept apart by the land itself.
const next = (x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]], world = Object.values(db.maps).find(m => m.overworld);
/** Places a conversation can take the party to. */
function leads(ref) {
  const [f, node] = ref.split('#'), been = new Set(), out = [], walk = (d, n) => { if (n?.includes('#')) [d, n] = n.split('#'); const k = `${d}#${n}`, x = db.dialogues[d]?.nodes[n]; if (!x || been.has(k)) return; been.add(k); if (x.travel) out.push(x.travel); for (const g of [x.goto, ...(x.branch || []).map(b => b.goto), ...(x.choices || []).map(c => c.goto)]) if (g) walk(d, g); };
  (node ? [node] : db.dialogues[f].start.map(s => s.goto)).forEach(n => walk(f, n)); return out;
}
function explore(ride) {
  const rode = new Set(), seen = new Set(), queue = [[db.game.start.map, ...db.game.start.at]];
  if (ride === 'airship') for (let y = 0; y < world.h; y++) for (let x = 0; x < world.w; x++) if (tileAt(world, x, y).land) queue.push([world.id, x, y]);
  while (queue.length) {
    const [id, x, y] = queue.pop(), m = db.maps[id], k = `${id},${x},${y}`;
    if (seen.has(k) || m.push?.plates.some(p => p[0] === x && p[1] === y) || (isSolid(m, x, y, PROPS, c => !c, m.overworld ? ride : null) && tileAt(m, x, y)?.name !== 'gullet') || m.npcs.some(n => !n.wander && !n.if && n.at[0] === x && n.at[1] === y)) continue;
    seen.add(k);
    const t = m.triggers.find(r => covers(r, x, y));
    for (const o of [...m.npcs, ...m.spots, ...m.props]) if (o.dialogue && !rode.has(o) && (!m.overworld || Math.abs(o.at[0] - x) + Math.abs(o.at[1] - y) < 2)) { rode.add(o); leads(o.dialogue).forEach(t => queue.push([t.map, ...t.at])); }
    if (t?.kind === 'talk') leads(t.dialogue).forEach(l => queue.push([l.map, ...l.at]));
    if (t?.to) queue.push([t.to.map, ...t.to.at]); else next(x, y).forEach(p => queue.push([id, ...p]));
  }
  return seen;
}
// Rooms with an echo, sinking stones or doors that count are solved here, by the same rules as in the game.
for (const [id, m] of Object.entries(db.maps)) {
  const wall = (x, y) => isSolid(m, x, y, PROPS, c => !c), free = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && !wall(x, y), W = `maps/${id}.json`;
  const ways = Object.values(db.maps).flatMap(o => o.triggers.filter(t => t.to?.map === id).map(t => t.to.at)).concat(Object.values(db.dialogues).flatMap(d => Object.values(d.nodes).filter(n => n.travel?.map === id).map(n => n.travel.at)));
  if (m.echo) {
    const first = ways.find(a => a[1] > m.h / 2), { been, best } = walkEcho(m, first, free); if (process.env.ROOMS) console.log(id, 'echo', JSON.stringify(best));
    for (const g of m.props.filter(p => p.hold)) { if (best[g.flag] === undefined) bad.push(`${W}: gate ${g.flag} can never be held open`); else if (!been.has(g.at.join())) bad.push(`${W}: gate ${g.flag} opens, but cannot be walked through`); }
    for (const t of m.triggers) if (!been.has(t.at.join())) bad.push(`${W}: with the gates working, ${t.kind} at ${t.at} cannot be reached`);
  }
  if (m.stones) {
    const bank = a => [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([x, y]) => [a[0] + x, a[1] + y]), near = new Set([m.stones.start.join()]), q = [m.stones.start];
    for (let i = 0; i < q.length; i++) for (const b of bank(q[i])) if (!near.has(b.join()) && free(...b) && !isStone(m, ...b)) { near.add(b.join()); q.push(b); }
    const way = walkStones(m, stonesOf(m).filter(a => bank(a).some(b => near.has(b.join())))); if (process.env.ROOMS) console.log(id, 'stones', stonesOf(m).length, way && way.slice(1).map((b, i) => ({ '0,-1': 'U', '0,1': 'D', '-1,0': 'L', '1,0': 'R' })[`${b[0] - way[i][0]},${b[1] - way[i][1]}`]).join(''), way?.[0]);
    if (!way) bad.push(`${W}: the stones cannot all be used in one walk`);
  }
  if (m.breath || m.grow) {
    const plate = f => m.props.some(p => p.type === 'weighplate' && p.flag === f), tile = (x, y) => tileAt(m, x, y), exit = (x, y) => m.triggers.some(t => covers(t, x, y));
    const look = { exit, pit: (x, y) => tile(x, y)?.name === 'gullet', only: (x, y) => tile(x, y)?.only, wall: (x, y, down) => tile(x, y)?.name !== 'gullet' && isSolid(m, x, y, PROPS, c => !c || Object.entries(c).every(([f, v]) => (plate(f) ? down(f) === v : !v))) };
    for (const from of [...new Set([...ways, ...(m.breath ? [m.breath.start] : [])].map(a => a.join()))].map(a => a.split(',').map(Number))) {
      const { best, stuck } = walkDream(m, from, look), got = (x, y) => best[`${x},${y}`] !== undefined, near = (x, y, [w, h]) => { for (let i = -1; i <= w; i++) for (let j = -1; j <= h; j++) if ((i < 0 || i >= w) !== (j < 0 || j >= h) && got(x + i, y + j)) return true; return false; };
      if (process.env.ROOMS) console.log(id, 'dream from', from.join(), JSON.stringify(m.triggers.map(t => best[t.at.join()])));
      if (stuck !== undefined) bad.push(`${W}: from ${from}, there is no way out after ${stuck}`);
      for (const t of m.triggers) if (!Array.from({ length: t.size?.[0] || 1 }, (_, i) => got(t.at[0] + i, t.at[1])).some(Boolean)) bad.push(`${W}: from ${from}, ${t.kind} at ${t.at} cannot be reached`);
      for (const p of m.props) if ((p.item || p.dialogue) && !(PROPS[p.type].solid[0] ? near(...p.at, PROPS[p.type].solid) : got(...p.at) || near(...p.at, [1, 1]))) bad.push(`${W}: from ${from}, ${p.type} at ${p.at} cannot be reached`);
    }
  }
  for (const d of m.stand || []) { const n = 4 + (m.props.some(p => p.type === 'countdoor' && p.look > 4) ? 1 : 0), way = walkStand(d.at, n, free); if (process.env.ROOMS) console.log(id, d.flag, JSON.stringify(way)); if (!way) bad.push(`${W}: ${n} people cannot stand on all the marks of ${d.flag}`); if (m.props.some(p => p.look > 4) && walkStand(d.at, n - 1, free)) bad.push(`${W}: ${d.flag} should need five, but four can do it`); }
}
// A taper lasts long enough: with what has melted already out of the way, every door and lamp can be reached from a rack with the flame still in hand, and never by a wide margin everywhere.
for (const [id, m] of Object.entries(db.maps)) if (m.taper) {
  const done = new Set(), all = m.props.filter(p => p.melt), on = p => !p.if || !Object.entries(p.if).some(([f, v]) => v === false && done.has(f)), levers = Object.values(db.dialogues).flatMap(d => Object.values(d.nodes)).flatMap(n => Object.keys(n.set || {})), winds = m.props.filter(p => p.type === 'draught');
  const wet = new Set(winds.filter(p => !Object.keys(p.if || {}).some(f => levers.includes(f))).map(p => p.at.join()));       // draughts nobody can shut
  const wall = (x, y) => tileAt(m, x, y)?.solid || !tileAt(m, x, y) || wet.has(`${x},${y}`) || m.triggers.some(t => t.to && covers(t, x, y)) || m.props.some(p => on(p) && covers(p, x, y, PROPS[p.type].solid));
  const walk = from => { const d = new Map(); let q = from.filter(([x, y]) => !wall(x, y)); q.forEach(a => d.set(a.join(), 0)); for (let i = 0; i < q.length; i++) for (const n of next(...q[i])) if (!d.has(n.join()) && !wall(...n)) { d.set(n.join(), d.get(q[i].join()) + 1); q.push(n); } return d; };
  for (let more = true; more;) { more = false; const d = walk(m.props.filter(p => p.type === 'tapers').flatMap(p => next(...p.at))); for (const p of all) if (!done.has(p.melt)) { const [w, h] = PROPS[p.type].solid, n = Math.min(...Array.from({ length: w * h }, (_, i) => next(p.at[0] + i % w, p.at[1] + (i / w | 0))).flat().map(a => d.get(a.join()) ?? 999)); if (n < m.taper.steps) { if (process.env.TAPER) console.log(id, p.melt, n, '/', m.taper.steps); done.add(p.melt); more = true; } } }
  for (const p of all) if (!done.has(p.melt)) bad.push(`maps/${id}.json: the taper burns out before ${p.melt}`);
}
const TRAVEL = ['foot', 'bird', 'airship'], reach = Object.fromEntries(TRAVEL.map(t => [t, explore(t)])), seen = reach.airship;
// The Unlit Shore: for training only, so the story never needs it; airship only; each ground has its own camp, enemies, and more to teach than the last.
{
  const shore = Object.values(db.maps).filter(m => m.id.startsWith('camp_') || m.id === 'last_light'), camps = shore.filter(m => m.id !== 'last_light'), zones = world.encounters.slice(0, camps.length), worth = z => z.groups.reduce((s, g) => s + g.reduce((t, e) => t + db.enemies[e].exp, 0), 0) / z.groups.length;
  if (camps.length !== 7) bad.push(`the Unlit Shore should have seven camps, found ${camps.length}`);
  for (const m of shore) { const at = world.places.find(p => p.id === m.id)?.at; if (!at) bad.push(`${m.id}: not on the world map`); for (const t of ['foot', 'bird']) if (reach[t].has(`${world.id},${at}`)) bad.push(`${m.id}: should need the airship, but can be reached by ${t}`); if (JSON.stringify(db.story).includes(m.id)) bad.push(`story.json: the story should not need ${m.id}`); if (!m.props.some(p => p.type === 'savelamp')) bad.push(`${m.id}: no lamp to save at`); }
  zones.forEach((z, i) => {
    if (i && worth(z) <= worth(zones[i - 1])) bad.push(`world.json: the hunting ground on "${z.tiles[0]}" should give more EXP than the one before it`);
    const at = world.places.find(p => p.id === db.game.maps.filter(k => k.startsWith('camp_'))[i]).at; if (!z.tiles.some(t => db.tiles[t] === tileAt(world, at[0], at[1] + 1))) bad.push(`world.json: camp ${i + 1} does not stand on "${z.tiles[0]}"`);
    for (const e of z.groups.flat()) for (const [id, m] of Object.entries(db.maps)) if (m.encounters?.some(q => q !== z && q.groups.flat().includes(e))) bad.push(`${id}: ${e} belongs to the Unlit Shore ground "${z.tiles[0]}"`);
  });
}
const canVisit = (place, how) => reach[how].has(`${world.id},${world.places.find(p => p.id === place)?.at}`);

// The pacing promise: every chapter works with the travel it names, never needs more, and cannot be reached with less.
const story = db.story.chapters;
// Side stories are extra: nothing the main story asks for may be one of their flags.
for (const [id, e] of Object.entries(db.errands)) for (const f of [e.took, ...e.steps.flatMap(s => s.done)]) for (const c of story) if (c.done === f || c.if?.[f] !== undefined) throw new Error(`story "${c.id}" needs errand "${id}"`);
for (const c of story) for (const p of c.places) {
  if (!canVisit(p, c.travel)) bad.push(`story.json: ${c.id} needs ${p}, which cannot be reached by ${c.travel}`);
  const less = TRAVEL[TRAVEL.indexOf(c.travel) - 1];
  if (less && canVisit(p, less)) bad.push(`story.json: ${p} (${c.id}) can already be reached by ${less}`);
}
const have = new Set(['foot']);
for (const c of story) { if (!have.has(c.travel)) bad.push(`story.json: ${c.id} needs the ${c.travel} before any chapter grants it`); if (c.grants) have.add(c.grants); }
const shipAt = story.findIndex(c => c.grants === 'airship') + 1, share = shipAt / story.length;
if (share < .44 || share > .6) bad.push(`story.json: the airship comes after chapter ${shipAt} of ${story.length}, which is not about halfway`);
for (const c of story) if (c.grants) {                          // the ride is handed over in one place only
  const givers = Object.values(db.dialogues).flatMap(d => Object.values(d.nodes)).filter(n => n.set?.[c.done]);
  if (givers.length !== 1) bad.push(`story.json: "${c.done}" is set by ${givers.length} dialogue nodes, expected 1`);
}
for (const [id, m] of Object.entries(db.maps)) {
  const across = ([x, y], [a, b]) => (tileAt(m, a, b)?.counter ? [2 * a - x, 2 * b - y] : [a, b]);               // shopkeepers are reached over a counter
  const near = o => { const [w, h] = o.size || PROPS[o.type]?.solid || [1, 1]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (next(o.at[0] + x, o.at[1] + y).map(q => across([o.at[0] + x, o.at[1] + y], q)).some(([a, b]) => seen.has(`${id},${a},${b}`))) return true; return false; };
  for (const t of m.triggers) if (!seen.has(`${id},${t.at}`)) bad.push(`maps/${id}.json: exit at ${t.at} cannot be reached`);
  for (const o of [...m.npcs, ...m.spots, ...m.props.filter(p => p.item || p.dialogue)]) if (!near(o)) bad.push(`maps/${id}.json: ${o.id || o.type || o.dialogue} at ${o.at} cannot be reached`);
}
// Every town has the four services, each offered by a keeper in the right room; everything but key items has a price.
for (const t of ['wick', 'fern', 'salt', 'ember', 'glass', 'hearth', 'dust', 'wax', 'mot']) for (const k of ['gear', 'item', 'magic', 'inn']) {
  const id = `${t}_${k}`, room = db.maps[id];
  if (!room || !room.npcs.some(n => { const start = db.dialogues.shops.nodes[n.dialogue.split('#')[1]]; const seenNodes = new Set(), walk = x => { if (!x || seenNodes.has(x)) return false; seenNodes.add(x); return !!x.rest || x.shop === id || [x.goto, ...(x.branch || []).map(b => b.goto), ...(x.choices || []).map(c => c.goto)].some(g => walk(db.dialogues.shops.nodes[g])); }; return walk(start); })) bad.push(`${id}: no keeper offers this service`);
}
for (const [k, g] of Object.entries({ ...db.items, ...db.equipment })) if (!g.price && !g.key && !g.unique) bad.push(`"${k}" has no price`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`Data OK: ${Object.keys(db.maps).length} maps, ${seen.size} reachable tiles, ${Object.keys(db.dialogues).length} dialogues.\nStory: airship after chapter ${shipAt} of ${story.length}. Reachable tiles on foot ${reach.foot.size}, by strider ${reach.bird.size}, by airship ${reach.airship.size}.`);
