// SHOP state: buy, sell and learn. Stock comes from data/shops.json, prices from the goods themselves.
import { ctx, W, H, machine, stats } from './engine.js';
import { input } from './input.js';
import { sfx } from './audio.js';
import { db } from './data.js';
import { game, check, charOf, addItem, itemDef, equip, statsWith, knownAbilities, learn, STATS } from './party.js';
import { drawActor } from './sprites.js';
import { win, text, wrap, gauge, hand, List, COL } from './ui.js';

const SHORT = { hp: 'HP', mp: 'MP', str: 'Str', mag: 'Mag', def: 'Def', res: 'Spi', spd: 'Spd' }, MAX = 99, ROWS = 8;
export const sellPrice = id => Math.floor((itemDef(id).price || 0) / 2);
/** Everything on the shelf today: the usual stock plus whatever the story has brought in. */
export const stockOf = shop => [...shop.stock, ...(shop.later || []).filter(l => check(l.if)).flatMap(l => l.stock)];

let shop, mode, step, list, ids, n, pick, note, noteT;         // step: list | count | wear | learn
const magic = () => shop.kind === 'magic', def = id => (magic() ? db.abilities[id] : itemDef(id));
const current = () => ids[list.i], heroes = () => game.party;
const cost = () => (mode === 'buy' ? def(current()).price : sellPrice(current()));
const most = () => (mode === 'buy' ? Math.min(MAX - (game.items[current()] || 0), Math.floor(game.gold / cost())) : game.items[current()]);
const say = s => { note = s; noteT = 100; };

const knows = (h, id) => knownAbilities(h).includes(id);
const canLearn = (h, id) => db.abilities[id].for.includes(h.id) && !knows(h, id);
const canWear = (h, id) => !!db.equipment[id]?.for.includes(h.id);
/** May hero i be picked in this step? */
const allowed = i => (step === 'learn' ? canLearn(heroes()[i], current()) : canWear(heroes()[i], current()) && heroes()[i].equipment[def(current()).slot] !== current());

function refresh(keep = 0) {
  ids = mode === 'buy' ? stockOf(shop) : Object.keys(game.items).filter(sellPrice);
  list = new List(ids.map(id => {
    const price = mode === 'buy' ? def(id).price : sellPrice(id), sold = magic() && !heroes().some(h => canLearn(h, id));
    return { label: def(id).name, right: sold ? 'Known' : price, disabled: mode === 'buy' && (price > game.gold || sold || !magic() && (game.items[id] || 0) >= MAX) };
  }), { rows: ROWS });
  list.i = Math.max(0, Math.min(keep, ids.length - 1));
}
function choosePerson(kind) { step = kind; pick = [0, 1, 2, 3].find(allowed); if (pick === undefined) step = 'list'; }

const steps = {
  list() {
    if (!magic() && (input.pressed('left') || input.pressed('right'))) { mode = mode === 'buy' ? 'sell' : 'buy'; sfx('cursor'); refresh(); return; }
    const r = list.update();
    if (r === -1) { machine.pop(); return; }
    if (r === null) return;
    if (magic()) choosePerson('learn'); else { step = 'count'; n = 1; }
  },
  count() {
    const old = n, by = (input.repeat('right') || input.repeat('up') ? 1 : 0) - (input.repeat('left') || input.repeat('down') ? 1 : 0);
    n = by && n + by > most() ? 1 : by && n + by < 1 ? most() : n + by; if (n !== old) sfx('cursor');
    if (input.pressed('b')) { sfx('cancel'); step = 'list'; return; }
    if (!input.pressed('a')) return;
    const id = current(), total = n * cost(), i = list.i; sfx('coin'); step = 'list';
    if (mode === 'buy') { game.gold -= total; addItem(id, n); if (db.equipment[id]) choosePerson('wear'); } else { game.gold += total; addItem(id, -n); say(`Sold for ${total} gold.`); }
    refresh(i);
  },
  person() {
    const by = input.repeat('down') ? 1 : input.repeat('up') ? 3 : 0;
    if (by) { const old = pick; do pick = (pick + by) % 4; while (!allowed(pick)); if (pick !== old) sfx('cursor'); }
    if (input.pressed('b')) { sfx('cancel'); if (step === 'wear') say('It goes in the bag.'); step = 'list'; return; }
    if (!input.pressed('a')) return;
    const h = heroes()[pick], id = current(), i = list.i, name = charOf(h).name;
    if (step === 'wear') { equip(h, def(id).slot, id); sfx('guard'); say(`${name} puts it on.`); } else { game.gold -= cost(); learn(h, id); sfx('light'); say(`${name} learned ${def(id).name}!`); }
    step = 'list'; refresh(i);
  },
};

/** What the goods under the cursor would mean for one hero. */
function drawHero(c, h, i, id) {
  const y = 50 + i * 30, fits = id && (magic() ? canLearn(h, id) : canWear(h, id) || !db.equipment[id]), choosing = step === 'wear' || step === 'learn';
  const lines = [];
  if (!id) lines.push([charOf(h).name, COL.dim]);
  else if (magic()) lines.push(knows(h, id) ? ['Knows it', COL.dim] : fits ? ['Can learn', COL.hp] : ['Cannot', COL.dim]);
  else if (!db.equipment[id]) lines.push([`${h.hp}/${h.stats.hp}`, COL.text], [`${h.mp}/${h.stats.mp}`, COL.text]);
  else if (!fits) lines.push(['Cannot', COL.dim]);
  else if (h.equipment[def(id).slot] === id) lines.push(['Worn', COL.gold]);
  else {
    const next = statsWith(h, { ...h.equipment, [def(id).slot]: id }), diff = STATS.map(s => [s, next[s] - h.stats[s]]).filter(d => d[1]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    lines.push(...diff.slice(0, 2).map(([s, d]) => [`${SHORT[s]} ${d > 0 ? '+' : ''}${d}`, d > 0 ? COL.hp : COL.bad])); if (!lines.length) lines.push(['Same', COL.dim]);
  }
  const better = fits && (magic() || lines[0][1] === COL.hp);
  c.globalAlpha = fits || !id ? 1 : .35; drawActor(c, charOf(h).sprite, 'down', better ? stats.frame >> 3 & 3 : 0, 178, y); c.globalAlpha = 1;
  if (choosing && i === pick) hand(c, 164, y + 9);
  lines.forEach(([s, col], j) => text(c, s, 198, y + (lines.length > 1 ? 3 : 9) + j * 11, col));
  if (id && !magic() && !db.equipment[id]) { gauge(c, 238, y + 6, 12, h.hp / h.stats.hp, COL.hp); gauge(c, 238, y + 17, 12, h.mp / h.stats.mp, COL.mp); }
}
const facts = id => {
  if (magic()) return `${def(id).mp} MP`;
  const d = def(id), bits = Object.entries(d.stats || {}).map(([s, v]) => `${SHORT[s]} ${v > 0 ? '+' : ''}${v}`);
  if (d.element) bits.push(`${d.element[0].toUpperCase()}${d.element.slice(1)}`); return bits.join('  ');
};

export const shopState = {
  /** params: { id } from data/shops.json */
  enter(p) { shop = db.shops[p.id]; mode = 'buy'; step = 'list'; noteT = 0; pick = 0; n = 1; refresh(); },
  update() { if (noteT) noteT--; steps[step === 'wear' || step === 'learn' ? 'person' : step](); },
  draw(c = ctx) {
    c.fillStyle = '#101020'; c.fillRect(0, 0, W, H);
    const id = ids[list.i];
    win(c, 0, 0, 160, 24); text(c, shop.name, 10, 8, COL.gold); win(c, 160, 0, 96, 24); text(c, 'Gold', 170, 8, COL.dim); text(c, game.gold, 246, 8, undefined, 'right');
    win(c, 0, 24, W, 20);
    if (magic()) text(c, 'Learn', 22, 30); else ['buy', 'sell'].forEach((m, i) => { const on = m === mode; text(c, m === 'buy' ? 'Buy' : 'Sell', 22 + i * 50, 30, on ? COL.text : COL.dim); if (on && step === 'list') hand(c, 9 + i * 50, 30); });
    text(c, magic() ? 'X leaves' : '< > switch   X leaves', 246, 30, COL.dim, 'right');
    win(c, 0, 44, 160, 130); win(c, 160, 44, 96, 130); win(c, 0, 174, W, 50);
    if (ids.length) list.draw(c, 8, 52, 146, 15, step === 'list'); else text(c, 'Nothing to sell.', 20, 54, COL.dim);
    if (list.top > 0) text(c, '^', 150, 47, COL.dim); if (list.top + ROWS < ids.length) text(c, 'v', 150, 164, COL.dim);
    heroes().forEach((h, i) => drawHero(c, h, i, id));
    if (id) {
      wrap(def(id).desc, 232).slice(0, 2).forEach((l, i) => text(c, l, 12, 182 + i * 12)); text(c, facts(id), 12, 208, COL.gold);
      if (!magic()) { const worn = heroes().filter(h => Object.values(h.equipment).includes(id)).length; text(c, `Bag ${game.items[id] || 0}${worn ? `   Worn ${worn}` : ''}`, 246, 208, COL.dim, 'right'); }
    }
    if (step === 'count') { win(c, 36, 84, 184, 42); text(c, `${def(id).name} x${n}`, 48, 93); text(c, `${mode === 'buy' ? 'Pay' : 'Get'} ${n * cost()}`, 208, 93, COL.gold, 'right'); text(c, 'Arrows: how many   Z: agree', 48, 109, COL.dim); }
    if (step === 'wear') { win(c, 6, 92, 150, 26); text(c, 'Who puts it on?', 16, 101); }
    if (step === 'learn') { win(c, 6, 92, 150, 26); text(c, 'Who will learn it?', 16, 101); }
    if (noteT && step === 'list') { win(c, 28, 98, 200, 26); text(c, note, W / 2, 107, undefined, 'center'); }
  },
  /** Read-only view for tests. */
  peek: () => ({ name: shop?.name, mode, step, goods: ids && ids.map(id => def(id).name), off: list && list.items.map(i => !!i.disabled), cursor: list?.i, n, pick }),
};
