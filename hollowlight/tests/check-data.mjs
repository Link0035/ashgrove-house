// node tests/check-data.mjs : checks every JSON file and that each map's exits can be reached on foot.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
// art modules only touch the DOM when they draw, so an empty stand-in is enough to import them
globalThis.document = { getElementById: () => ({ getContext: () => ({}) }), createElement: () => ({ getContext: () => ({}) }) };
const { db, loadData, validate, isSolid, covers } = await import('../js/data.js');
const { tileNames, PROPS } = await import('../js/tiles.js');
const { spriteMods } = await import('../js/sprites.js');
const { monsterNames } = await import('../js/monsters.js');
const { PASSIVES, COMMANDS } = await import('../js/mechanics.js');
const { songNames } = await import('../js/audio.js');
await loadData(async p => JSON.parse(await readFile(`${root}data/${p}`, 'utf8')));
const bad = validate({ tiles: tileNames(), mods: spriteMods(), passives: Object.keys(PASSIVES), commands: Object.keys(COMMANDS), monsters: monsterNames(), props: PROPS, songs: songNames(), backdrops: ['field', 'forest', 'cave'] });

// every file that names a "$schema" must match it
const { schemaErrors } = await import('./schema.mjs');
for (const n of db.game.data) {
  const file = JSON.parse(await readFile(`${root}data/${n}.json`, 'utf8'));
  if (file.$schema) bad.push(...schemaErrors(JSON.parse(await readFile(`${root}data/${file.$schema}`, 'utf8')), file).map(e => `${n}.json${e}`));
}

// flood fill through the whole game from the starting tile
const seen = new Set(), queue = [[db.game.start.map, ...db.game.start.at]];
const next = (x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
while (queue.length) {
  const [id, x, y] = queue.pop(), m = db.maps[id], k = `${id},${x},${y}`;
  if (seen.has(k) || isSolid(m, x, y, PROPS, c => !c) || m.npcs.some(n => !n.wander && n.at[0] === x && n.at[1] === y)) continue;
  seen.add(k);
  const t = m.triggers.find(r => covers(r, x, y));
  if (t?.to) queue.push([t.to.map, ...t.to.at]); else next(x, y).forEach(p => queue.push([id, ...p]));
}
for (const [id, m] of Object.entries(db.maps)) {
  const near = o => { const [w, h] = o.size || PROPS[o.type]?.solid || [1, 1]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (next(o.at[0] + x, o.at[1] + y).some(([a, b]) => seen.has(`${id},${a},${b}`))) return true; return false; };
  for (const t of m.triggers) if (!seen.has(`${id},${t.at}`)) bad.push(`maps/${id}.json: exit at ${t.at} cannot be reached`);
  for (const o of [...m.npcs, ...m.spots, ...m.props.filter(p => p.item || p.dialogue)]) if (!near(o)) bad.push(`maps/${id}.json: ${o.id || o.type || o.dialogue} at ${o.at} cannot be reached`);
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`Data OK: ${Object.keys(db.maps).length} maps, ${seen.size} reachable tiles, ${Object.keys(db.dialogues).length} dialogues.`);
