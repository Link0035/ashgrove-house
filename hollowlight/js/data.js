// Loads every JSON file named in data/game.json and checks that they agree.
export const db = { game: null, tiles: {}, sprites: {}, characters: {}, abilities: {}, items: {}, enemies: {}, maps: {}, dialogues: {} };

/** read(path) returns parsed JSON. The page passes fetch, the tests pass the file system. */
export async function loadData(read) {
  db.game = await read('game.json');
  await Promise.all([
    ...db.game.data.map(async n => { db[n] = await read(`${n}.json`); }),
    ...db.game.maps.map(async n => { db.maps[n] = prepareMap(await read(`maps/${n}.json`)); }),
    ...db.game.dialogues.map(async n => { db.dialogues[n] = await read(`dialogues/${n}.json`); }),
  ]);
  db.tileByChar = Object.fromEntries(Object.entries(db.tiles).map(([name, t]) => {
    Object.assign(t, { name, art: name }); return [t.char, t];
  }));
  return db;
}
function prepareMap(m) {
  m.h = m.rows.length; m.w = m.rows[0].length;
  for (const k of ['props', 'spots', 'npcs', 'triggers', 'encounters']) m[k] ||= [];
  return m;
}
export const tileAt = (m, x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? null : db.tileByChar[m.rows[y][x]]);
/** Does the rectangle {at:[x,y], size?:[w,h]} contain a tile? */
export const covers = (r, x, y, [w, h] = r.size || [1, 1]) => x >= r.at[0] && y >= r.at[1] && x < r.at[0] + w && y < r.at[1] + h;

/** "osric" or "signs#gate" -> { dialogue, node } */
export function dialogueRef(ref) { const [id, node] = ref.split('#'); return { dialogue: db.dialogues[id], node }; }

/** Terrain and scenery only; the overworld adds actors on top. Trigger tiles are always walkable. */
export function isSolid(m, x, y, props) {
  const t = tileAt(m, x, y);
  if (!t) return true;
  if (m.triggers.some(r => covers(r, x, y))) return false;
  return !!t.solid || m.props.some(p => covers(p, x, y, props[p.type].solid));
}

/** Returns a list of readable problems. Run by the page at start-up and by tests/check-data.mjs. */
export function validate(art) {
  const bad = [], need = (ok, msg) => { if (!ok) bad.push(msg); };
  const has = (table, id, where) => need(db[table][id], `${where}: unknown ${table} "${id}"`);
  const flagsOnly = (cond, where) => { for (const k of Object.keys(cond || {})) if (k.startsWith('item:')) has('items', k.slice(5), where); };
  for (const [n, t] of Object.entries(db.tiles)) { need(art.tiles.has(n), `tiles.json: no painter for "${n}" in js/tiles.js`); need([...t.char].length === 1, `tiles.json: "${n}" needs a single character`); }
  need(Object.keys(db.tileByChar).length === Object.keys(db.tiles).length, 'tiles.json: two tiles share a character');
  for (const [n, s] of Object.entries(db.sprites)) for (const m of s.mods || []) need(art.mods.includes(m), `sprites.json: ${n} uses unknown mod "${m}"`);
  for (const [n, c] of Object.entries(db.characters)) {
    has('sprites', c.sprite, `characters.json ${n}`); c.abilities.forEach(a => has('abilities', a, `characters.json ${n}`));
    need(art.mechanics.includes(c.mechanic), `characters.json: ${n} uses unknown mechanic "${c.mechanic}"`);
  }
  for (const [n, e] of Object.entries(db.enemies)) need(art.monsters.includes(e.art), `enemies.json: ${n} uses unknown art "${e.art}"`);
  db.game.party.forEach(p => has('characters', p, 'game.json party'));
  Object.keys(db.game.items).forEach(i => has('items', i, 'game.json items'));
  for (const [id, m] of Object.entries(db.maps)) {
    const W = `maps/${id}.json`;
    need(m.id === id, `${W}: id should be "${id}"`);
    m.rows.forEach((r, y) => {
      need(r.length === m.w, `${W}: row ${y} is ${r.length} wide, expected ${m.w}`);
      for (const ch of new Set(r)) need(db.tileByChar[ch], `${W}: row ${y} uses unknown tile "${ch}"`);
    });
    need(!m.music || art.songs.includes(m.music), `${W}: unknown music "${m.music}"`);
    for (const p of m.props) { need(art.props[p.type], `${W}: unknown prop "${p.type}"`); if (p.item) has('items', p.item, W); if (p.item) need(p.flag, `${W}: ${p.type} at ${p.at} holds an item but has no flag, so it would refill`); }
    for (const o of [...m.props, ...m.spots, ...m.npcs]) if (o.dialogue) { const r = dialogueRef(o.dialogue); need(r.dialogue && (!r.node || r.dialogue.nodes[r.node]), `${W}: unknown dialogue "${o.dialogue}"`); }
    for (const n of m.npcs) { has('sprites', n.sprite, W); need(!isSolid(m, ...n.at, art.props), `${W}: NPC ${n.id} stands in a wall at ${n.at}`); }
    for (const t of m.triggers) {
      const to = db.maps[t.to.map]; need(to, `${W}: trigger at ${t.at} leads to unknown map "${t.to.map}"`); if (!to) continue;
      need(!isSolid(to, ...t.to.at, art.props), `${W}: trigger at ${t.at} lands inside a wall on ${t.to.map} ${t.to.at}`);
      need(!to.triggers.some(r => covers(r, ...t.to.at)), `${W}: trigger at ${t.at} lands on another trigger on ${t.to.map} ${t.to.at}`);
    }
    for (const z of m.encounters) { z.tiles.forEach(t => has('tiles', t, W)); z.groups.flat().forEach(e => has('enemies', e, W)); need(art.backdrops.includes(z.backdrop), `${W}: unknown backdrop "${z.backdrop}"`); }
  }
  for (const [id, d] of Object.entries(db.dialogues)) {
    const W = `dialogues/${id}.json`, go = (n, from) => need(d.nodes[n], `${W}: ${from} goes to unknown node "${n}"`);
    d.start.forEach(s => { go(s.goto, 'start'); flagsOnly(s.if, W); });
    for (const [n, node] of Object.entries(d.nodes)) {
      need(node.text?.length || node.branch, `${W}: node "${n}" has no text`);
      if (node.goto) go(node.goto, n);
      for (const c of [...(node.choices || []), ...(node.branch || [])]) { go(c.goto, n); flagsOnly(c.if, `${W} ${n}`); }
      for (const g of [node.give, node.take]) if (g?.item) has('items', g.item, `${W} ${n}`);
      if (node.portrait) has('sprites', node.portrait, `${W} ${n}`);
    }
  }
  return bad;
}
