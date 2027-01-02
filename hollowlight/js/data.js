// Loads every JSON file named in data/game.json and checks that they agree.
export const db = { game: null, tiles: {}, sprites: {}, characters: {}, abilities: {}, items: {}, equipment: {}, enemies: {}, story: {}, tales: {}, errands: {}, ending: {}, shops: {}, maps: {}, dialogues: {} };

/** read(path) returns parsed JSON. The page passes fetch, the tests pass the file system. */
export async function loadData(read) {
  db.game = await read('game.json');
  await Promise.all([
    ...db.game.data.map(async n => { const { $schema, ...rows } = await read(`${n}.json`); db[n] = rows; }),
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

/**
 * Terrain and scenery only; the overworld adds actors on top. Trigger tiles are always walkable.
 * `when` tests the "if" of scenery that comes and goes with the story.
 * `ride` is what the party travels on; tiles list the rides that may cross them in "pass".
 */
export function isSolid(m, x, y, props, when = () => true, ride = null) {
  const t = tileAt(m, x, y);
  if (!t) return true;
  if (m.triggers.some(r => covers(r, x, y))) return false;
  return (!!t.solid && !t.pass?.includes(ride)) || m.props.some(p => when(p.if) && covers(p, x, y, props[p.type].solid));
}

/** Returns a list of readable problems. Run by the page at start-up and by tests/check-data.mjs. */
export function validate(art) {
  const bad = [], need = (ok, msg) => { if (!ok) bad.push(msg); };
  const has = (table, id, where) => need(db[table][id], `${where}: unknown ${table} "${id}"`);
  const bagHas = (id, where) => need(db.items[id] || db.equipment[id], `${where}: unknown item "${id}"`);
  const flagsOnly = (cond, where) => { for (const k of Object.keys(cond || {})) if (k.startsWith('item:')) bagHas(k.slice(5), where); };
  const priced = (def, where) => need(def?.price >= 2, `${where} needs a price`);
  const landing = (to, where) => {
    const m = db.maps[to.map]; need(m, `${where} leads to unknown map "${to.map}"`); if (!m) return;
    need(!isSolid(m, ...to.at, art.props), `${where} lands inside a wall on ${to.map} ${to.at}`);
    need(!m.triggers.some(r => covers(r, ...to.at)), `${where} lands on another trigger on ${to.map} ${to.at}`);
  };
  for (const [n, t] of Object.entries(db.tiles)) { need(art.tiles.has(n), `tiles.json: no painter for "${n}" in js/tiles.js`); need([...t.char].length === 1, `tiles.json: "${n}" needs a single character`); }
  need(Object.keys(db.tileByChar).length === Object.keys(db.tiles).length, 'tiles.json: two tiles share a character');
  bad.push(...art.spriteProblems(db.sprites), ...art.creatureProblems(), ...art.birdProblems(), ...art.sceneryProblems());
  for (const [n, c] of Object.entries(db.characters)) {
    has('sprites', c.sprite, `characters.json ${n}`); c.abilities.forEach(a => has('abilities', a.id, `characters.json ${n}`));
    need(db.sprites[c.sprite]?.battle, `characters.json: ${n} needs a sprite with battle stances`); need(art.passives.includes(c.passive), `characters.json: ${n} uses unknown passive "${c.passive}"`);
    need(art.commands.includes(c.command?.type), `characters.json: ${n} uses unknown command "${c.command?.type}"`);
    for (const [slot, id] of Object.entries(c.equipment)) if (id) need(db.equipment[id]?.slot === slot && db.equipment[id].for.includes(n), `characters.json: ${n} cannot wear "${id}" as ${slot}`);
  }
  for (const [n, e] of Object.entries(db.enemies)) need(art.monsters.includes(e.art), `enemies.json: ${n} uses unknown art "${e.art}"`), need(!e.colors || art.monsterColors(e.art).includes(e.colors), `enemies.json: ${n} uses unknown colors "${e.colors}"`);
  for (const [n, e] of Object.entries(db.enemies)) {
    (e.drops || []).forEach(d => bagHas(d.item, `enemies.json ${n}`));
    for (const p of [e, ...(e.phases || [])]) need((p.pattern || []).every(i => p.actions[i]), `enemies.json: ${n} has a pattern pointing past its actions`);
    need(e.actions.length || e.phases, `enemies.json: ${n} has no actions`);
  }
  for (const [n, g] of Object.entries(db.equipment)) { need(!db.items[n], `equipment.json: "${n}" is also in items.json`); g.for.forEach(p => has('characters', p, `equipment.json ${n}`)); }
  for (const [n, s] of Object.entries(db.shops)) {
    const table = s.kind === 'magic' ? 'abilities' : null;
    for (const id of [...s.stock, ...(s.later || []).flatMap(l => l.stock)]) {
      if (!table) { bagHas(id, `shops.json ${n}`); priced(db.items[id] || db.equipment[id], `shops.json ${n}: "${id}"`); continue; }
      has(table, id, `shops.json ${n}`); priced(db.abilities[id], `shops.json ${n}: "${id}"`); need(db.abilities[id]?.for?.length, `abilities.json: "${id}" is sold but nobody can learn it ("for")`);
    }
    need(s.stock.length, `shops.json: ${n} has nothing to sell`);
  }
  for (const [n, a] of Object.entries(db.abilities)) (a.for || []).forEach(p => has('characters', p, `abilities.json ${n}`));
  need(db.game.party.length === 4 && Object.keys(db.characters).length === 4, 'The party is exactly four characters');
  db.game.party.forEach(p => has('characters', p, 'game.json party'));
  Object.keys(db.game.items).forEach(i => bagHas(i, 'game.json items'));
  for (const [id, m] of Object.entries(db.maps)) {
    const W = `maps/${id}.json`;
    need(m.id === id, `${W}: id should be "${id}"`);
    need(m.save || !m.rest && !m.overworld, `${W}: towns and the overworld must allow saving ("save": true)`);
    m.rows.forEach((r, y) => {
      need(r.length === m.w, `${W}: row ${y} is ${r.length} wide, expected ${m.w}`);
      for (const ch of new Set(r)) need(db.tileByChar[ch], `${W}: row ${y} uses unknown tile "${ch}"`);
    });
    need(!m.music || art.songs.includes(m.music), `${W}: unknown music "${m.music}"`);
    for (const p of m.props) { need(art.props[p.type], `${W}: unknown prop "${p.type}"`); if (p.enemy) has('enemies', p.enemy, W); if (p.item) bagHas(p.item, W); if (p.item) need(p.flag, `${W}: ${p.type} at ${p.at} holds an item but has no flag, so it would refill`); }
    for (const o of [...m.props, ...m.spots, ...m.npcs]) if (o.dialogue) { const r = dialogueRef(o.dialogue); need(r.dialogue && (!r.node || r.dialogue.nodes[r.node]), `${W}: unknown dialogue "${o.dialogue}"`); }
    for (const n of m.npcs) { has('sprites', n.sprite, W); need(!isSolid(m, ...n.at, art.props), `${W}: NPC ${n.id} stands in a wall at ${n.at}`); }
    for (const t of m.triggers) {
      if (t.kind === 'battle') {
        need(t.flag, `${W}: battle at ${t.at} has no flag, so it would never end`); t.battle.enemies.forEach(e => has('enemies', e, W));
        need(art.backdrops.includes(t.battle.backdrop), `${W}: unknown backdrop "${t.battle.backdrop}"`); need(!t.battle.music || art.songs.includes(t.battle.music), `${W}: unknown music "${t.battle.music}"`);
        for (const p of t.battle.party || []) has('characters', p, W); if (t.retry) { need(!isSolid(m, ...t.retry.at, art.props) && !m.triggers.some(r => covers(r, ...t.retry.at)), `${W}: retry spot ${t.retry.at} is not free`); }
        for (const ref of [t.before, t.after, t.retry?.dialogue]) if (ref) { const r = dialogueRef(ref); need(r.dialogue?.nodes[r.node], `${W}: unknown dialogue "${ref}"`); }
        continue;
      }
      if (t.kind === 'talk') { const r = dialogueRef(t.dialogue); need(r.dialogue?.nodes[r.node], `${W}: unknown dialogue "${t.dialogue}"`); continue; }
      landing(t.to, `${W}: trigger at ${t.at}`);
    }
    for (const p of m.props.filter(p => p.type === 'belt')) need(p.state?.every(s => ['up', 'down', 'left', 'right'].includes(s.state)), `${W}: belt at ${p.at} needs a direction`);
    if (m.alone) need(db.characters[m.alone], `${W}: nobody is called ${m.alone}`);
    if (m.watch) { const w = m.watch; need(w.flag && w.start && w.area?.size && Array.isArray(w.keep) && w.dialogue, `${W}: a watched room needs a flag, a start, an area, tiles to keep clear and a dialogue`); [w.start, ...(w.at || [])].forEach(a => need(!isSolid(m, ...a, art.props), `${W}: watcher spot ${a} is not free`)); }
    if (m.tide) { const names = new Set(m.rows.join('')); need(m.tide.dry >= 6 && m.tide.wet >= 2 && m.tide.dialogue, `${W}: a tide needs dry steps (6 or more), wet steps (2 or more) and a dialogue`); need(names.has('l'), `${W}: a tide needs some sea bed`); m.triggers.filter(t => t.to).forEach(t => need(tileAt(m, ...t.at)?.name !== 'seabed', `${W}: the exit at ${t.at} would be under water`)); }
    const burns = m.props.filter(p => p.melt); if (m.taper || burns.length) { need(m.taper?.steps >= 10 && m.taper.first && m.props.some(p => p.type === 'tapers'), `${W}: a taper needs its steps, a first dialogue and a rack to take it from`); burns.forEach(p => need(p.dialogue, `${W}: ${p.type} at ${p.at} needs a dialogue for cold hands`)); }
    if (m.push) { need(m.push.flag && m.push.plates?.length && m.push.plates.length <= m.push.at?.length && art.props[m.push.type], `${W}: a push room needs a flag, a prop type, and a trolley for every plate`); [...(m.push.at || []), ...(m.push.plates || [])].forEach(a => need(!isSolid(m, ...a, art.props), `${W}: push spot ${a} is not free`)); }
    for (const g of m.props.filter(p => p.hold)) need(m.echo && g.flag && g.hold.every(h => m.props.some(p => p.type === 'echoplate' && p.at[0] === h[0] && p.at[1] === h[1])), `${W}: gate at ${g.at} needs an echo, a flag, and a stone for everything that holds it`);
    if (m.breath) need(['up', 'down', 'left', 'right'].includes(m.breath.in) && m.breath.every >= 3 && m.breath.every <= 9 && m.breath.pull >= 1 && m.breath.start && m.breath.dialogue, `${W}: a breath needs in, every (3 to 9), pull, a start and a dialogue`);
    need(!m.rows.some(r => r.includes('2')) || m.breath, `${W}: a gullet needs a breath to carry people over it`);
    for (const p of m.props) if (['cake', 'drops', 'weighplate'].includes(p.type)) need(m.grow && (p.type !== 'weighplate' || p.flag), `${W}: ${p.type} at ${p.at} needs "grow", and a weighplate a flag`);
    if (m.echo) need(m.echo.delay >= 3 && m.echo.delay <= 16, `${W}: an echo comes 3 to 16 steps late`);
    if (m.stones) need(m.stones.flag && m.stones.start && m.stones.dialogue && m.rows.some(r => r.includes('&')), `${W}: sinking stones need a flag, a start, a dialogue and some stones`);
    for (const d of m.stand || []) need(d.flag && d.at?.length > 1 && d.at.every(a => m.props.some(p => p.type === 'footmark' && p.at[0] === a[0] && p.at[1] === a[1])), `${W}: a door that counts needs a flag and marks to stand on`);
    if (m.twin) { need(m.twin.flag && m.twin.seals?.length === 2, `${W}: a mirror room needs a flag and two seals`); [m.twin.at, ...(m.twin.seals || [])].forEach(a => need(!isSolid(m, ...a, art.props), `${W}: mirror spot ${a} is not free`)); }
    for (const z of m.encounters) { z.tiles.forEach(t => has('tiles', t, W)); z.groups.flat().forEach(e => has('enemies', e, W)); need(art.backdrops.includes(z.backdrop), `${W}: unknown backdrop "${z.backdrop}"`); }
  }
  (art.glooms || []).forEach(p => need(false, p));
  const places = Object.values(db.maps).find(m => m.overworld)?.places || [];
  for (const m of Object.values(db.maps)) for (const [id, r] of Object.entries(m.races || {})) for (const ref of [r.won, r.lost, r.stop]) { const q = dialogueRef(ref || ''); need(q.dialogue?.nodes[q.node], `maps/${m.id}.json: race ${id} has an unknown dialogue "${ref}"`); }
  for (const [id, t] of Object.entries(db.tales)) {
    const W = `tales.json ${id}`, set = f => Object.values(db.dialogues).some(d => Object.values(d.nodes).some(n => n.set?.[f] || n.choices?.some(c => c.set?.[f]))); has('characters', id, 'tales.json');
    for (const s of t.steps) { s.done.forEach(f => need(set(f), `${W}: nothing ever sets "${f}"`)); need(places.some(p => p.id === s.place), `${W}: "${s.place}" is not a place on the world map`); }
    for (const [name, p] of Object.entries(t.paths)) need(Object.values(db.dialogues).some(d => Object.values(d.nodes).some(n => [n, ...(n.choices || [])].some(x => x.set?.[`${id}_path`] === name))), `${W}: no choice leads to the path "${name}"`);
  }
  for (const [id, e] of Object.entries(db.errands)) {
    const W = `errands.json ${id}`, set = f => Object.values(db.dialogues).some(d => Object.values(d.nodes).some(n => n.set?.[f] || n.choices?.some(c => c.set?.[f]))) || Object.values(db.maps).some(m => m.triggers.some(t => t.flag === f) || m.push?.flag === f || m.stones?.flag === f || m.stand?.some(d => d.flag === f) || m.props.some(p => p.melt === f || (p.type === 'weighplate' && p.flag === f) || (p.hold && p.flag === f)) || m.twin?.flag === f);
    need(set(e.took), `${W}: nothing ever sets "${e.took}"`); need(Object.values(db.maps).some(m => m.npcs.some(n => [].concat(n.errand).includes(id))), `${W}: nobody asks for it (an NPC needs "errand": "${id}")`);
    for (const s of e.steps) { if (s.slay) need(s.done.length === 1 && art.monsters.includes(s.slay.art), `${W}: a hunt needs one flag and a known enemy design`); else s.done.forEach(f => need(set(f), `${W}: nothing ever sets "${f}"`)); need(s.places.length === 1 || s.places.length === s.done.length, `${W}: name one place, or one for each flag`); }
    for (const p of [e.place, ...e.steps.flatMap(s => s.places)]) need(places.some(q => q.id === p), `${W}: "${p}" is not a place on the world map`);
  }
  for (const m of Object.values(db.maps)) for (const n of m.npcs) for (const e of [].concat(n.errand || [])) need(db.errands[e], `maps/${m.id}.json: unknown errand "${e}"`);
  need(db.game.party.every(p => db.tales[p]), 'tales.json: every hero needs a tale');
  db.ending.cards.forEach((c, i) => {
    const W = `ending.json card ${i + 1}`, m = db.maps[c.map]; need(m, `${W}: unknown map "${c.map}"`); flagsOnly(c.if, W);
    for (const [who, x, y] of c.cast || []) { has('sprites', who, W); need(m && !isSolid(m, x, y, art.props, () => false), `${W}: ${who} stands in a wall at ${x},${y}`); }
  });
  for (const r of db.ending.credits) if (r.sprite) has('sprites', r.sprite, 'ending.json credits');
  need(art.songs.includes(db.ending.music), `ending.json: unknown music "${db.ending.music}"`);
  const texts = [...db.ending.cards.flatMap(c => c.text), ...db.story.chapters.map(c => c.goal), ...[...Object.values(db.tales), ...Object.values(db.errands)].flatMap(t => t.steps.map(s => s.goal)), ...Object.values(db.dialogues).flatMap(d => Object.values(d.nodes).flatMap(n => n.text || []))];
  for (const s of texts) for (const [tag, a, b] of s.matchAll(/\{way:(\w*):(\w*)\}|\{/g)) need([a, b].every(id => places.some(p => p.id === id)), `Text "${s.slice(0, 40)}...": bad direction ${tag}`);
  for (const c of db.story.chapters) {
    c.places.forEach(p => need(places.some(q => q.id === p), `story.json ${c.id}: "${p}" is not a place on the world map`));
    need(['foot', 'bird', 'airship'].includes(c.travel), `story.json ${c.id}: unknown travel "${c.travel}"`);
  }
  for (const [id, d] of Object.entries(db.dialogues)) {
    const W = `dialogues/${id}.json`, go = (n, from) => { const r = n?.includes('#') ? dialogueRef(n) : { dialogue: d, node: n }; need(r.dialogue?.nodes[r.node], `${W}: ${from} goes to unknown node "${n}"`); };
    d.start.forEach(s => { go(s.goto, 'start'); flagsOnly(s.if, W); });
    for (const [n, node] of Object.entries(d.nodes)) {
      need(node.text?.length || node.branch, `${W}: node "${n}" has no text`);
      if (node.goto) go(node.goto, n);
      for (const c of [...(node.choices || []), ...(node.branch || [])]) { go(c.goto, n); flagsOnly(c.if, `${W} ${n}`); }
      need(!Array.isArray(node.give), `${W}: node "${n}" can give one kind of thing, not a list`);
      for (const g of [node.give, node.take]) if (g?.item) bagHas(g.item, `${W} ${n}`);
      if (node.travel) landing(node.travel, `${W}: node "${n}"`);
      if (node.ending) need(!node.goto && !node.choices, `${W}: node "${n}" ends the game, so nothing can follow it`);
      if (node.race) need(Object.values(db.maps).some(m => m.overworld && m.races?.[node.race]), `${W}: node "${n}" starts an unknown race "${node.race}"`), need(db.maps[node.travel?.map]?.overworld, `${W}: node "${n}" starts a race, so it should travel to the starting line`);
      if (node.shop) has('shops', node.shop, `${W} ${n}`);
      if (node.pay) need([...Object.values(d.nodes)].flatMap(m => m.choices || []).filter(c => c.goto === n).every(c => c.if?.[`gold:${node.pay}`] === true), `${W}: node "${n}" costs ${node.pay}, so every choice leading to it needs the condition "gold:${node.pay}"`);
      if (node.portrait) has('sprites', node.portrait, `${W} ${n}`);
    }
  }
  return bad;
}
