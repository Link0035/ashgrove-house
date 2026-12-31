// MENU state: party status, items, save, sound.
import { ctx, W, H, machine, stats } from './engine.js';
import { input } from './input.js';
import { sfx, setMuted, audio } from './audio.js';
import { db } from './data.js';
import { game, charOf, expFor, saveGame, addItem, applySupport, itemDef, equip, canWear, statsWith, knownAbilities, STATS, SLOTS } from './party.js';
import { PASSIVES } from './mechanics.js';
import { chapter, chapters, worldMap, knownPlaces, withDirections } from './story.js';
import { worldPicture } from './flight.js';
import { drawPortrait } from './sprites.js';
import { win, text, wrap, gauge, hand, List, COL } from './ui.js';

let root, view, sub, slot, gear, pick, note, noteT;
const SLOT_NAME = { weapon: 'Weapon', armor: 'Armor', accessory: 'Accessory' };
const LABEL = { hp: 'Max HP', mp: 'Max MP', str: 'Strength', mag: 'Magic', def: 'Defence', res: 'Spirit', spd: 'Speed' };
const items = () => Object.keys(game.items);
const itemList = () => new List(items().map(id => ({ label: itemDef(id).name, right: 'x' + game.items[id], disabled: !itemDef(id).effects })), { rows: 11 });
const rootList = () => new List([{ label: 'Party' }, { label: 'Equip' }, { label: 'Items' }, { label: 'Map' }, { label: 'Save' }, { label: audio.muted ? 'Sound off' : 'Sound on' }]);
const slotList = () => new List(SLOTS.map(s => ({ label: SLOT_NAME[s] })));
/** What this hero could put in the chosen slot, with "Remove" first when something is worn. */
function gearList(h) {
  const ids = canWear(h, slot), worn = h.equipment[slot];
  gear = worn && slot === 'accessory' ? [null, ...ids] : ids;
  return new List(gear.map(id => ({ label: id ? itemDef(id).name : 'Remove', right: id ? 'x' + game.items[id] : '' })), { rows: 5 });
}
const say = s => { note = s; noteT = 110; };

/** Move `pick` over the four heroes; returns the index on confirm, -1 on cancel. */
function pickHero() {
  const n = game.party.length, old = pick;
  if (input.repeat('down')) pick = (pick + 1) % n;
  if (input.repeat('up')) pick = (pick + n - 1) % n;
  if (pick !== old) sfx('cursor');
  if (input.pressed('b')) { sfx('cancel'); return -1; }
  if (input.pressed('a')) return pick;
  return null;
}
const views = {
  root() {
    if (input.pressed('menu')) { sfx('cancel'); machine.pop(); return; }
    const r = root.update();
    if (r === -1) machine.pop();
    if (r === 0) { view = 'party'; pick = 0; }
    if (r === 1) { view = 'who'; pick = 0; }
    if (r === 2) { if (items().length) { view = 'items'; sub = itemList(); } else say('The bag is empty.'); }
    if (r === 3) view = 'map';
    if (r === 4) { const ok = saveGame(); sfx(ok ? 'save' : 'deny'); say(ok ? 'Game saved.' : 'This browser is blocking saves.'); }
    if (r === 5) { setMuted(!audio.muted); const i = root.i; root = rootList(); root.i = i; }
  },
  map() { if (input.pressed('a') || input.pressed('b') || input.pressed('menu')) { sfx('cancel'); view = 'root'; } },
  party() { const r = pickHero(); if (r === -1) view = 'root'; else if (r !== null) { sfx('confirm'); view = 'hero'; } },
  hero() {
    if (input.pressed('b') || input.pressed('a')) { sfx('cancel'); view = 'party'; }
    if (input.pressed('right')) { pick = (pick + 1) % game.party.length; sfx('cursor'); }
    if (input.pressed('left')) { pick = (pick + game.party.length - 1) % game.party.length; sfx('cursor'); }
  },
  who() { const r = pickHero(); if (r === -1) view = 'root'; else if (r !== null) { sfx('confirm'); view = 'slots'; sub = slotList(); } },
  slots() {
    const r = sub.update(); if (r === -1) { view = 'who'; return; } if (r === null) return;
    slot = SLOTS[r]; const l = gearList(game.party[pick]);
    if (l.items.length) { view = 'gear'; sub = l; } else say('Nothing else fits there.');
  },
  gear() {
    const r = sub.update(); if (r === null) return;
    if (r >= 0) { equip(game.party[pick], slot, gear[r]); sfx('guard'); }
    view = 'slots'; sub = slotList(); sub.i = SLOTS.indexOf(slot);
  },
  items() { const r = sub.update(); if (r === -1) view = 'root'; else if (r !== null) { view = 'use'; pick = 0; } },
  use() {
    const r = pickHero(); if (r === -1) { view = 'items'; return; } if (r === null) return;
    const id = items()[sub.i], it = itemDef(id), n = applySupport(it.effects[0], game.party[r]);
    if (n == null) { sfx('deny'); say('It would have no effect.'); return; }
    sfx('heal'); addItem(id, -1); say(`${charOf(game.party[r]).name} recovered ${n} ${it.effects[0].type === 'restore_mp' ? 'MP' : 'HP'}.`);
    const i = sub.i; sub = itemList(); sub.i = Math.min(i, sub.items.length - 1);
    if (!game.items[id]) view = sub.items.length ? 'items' : 'root';
  },
};

function drawParty(c, cursor) {
  win(c, 76, 0, W - 76, H);
  game.party.forEach((h, i) => {
    const y = 8 + i * 53, ch = charOf(h);
    drawPortrait(c, ch.sprite, 92, y + 3);
    text(c, ch.name, 136, y, COL.gold); text(c, ch.class, 246, y, COL.dim, 'right'); text(c, `Level ${h.level}`, 136, y + 11);
    text(c, 'HP', 136, y + 22, COL.dim); text(c, `${h.hp}/${h.stats.hp}`, 190, y + 22, undefined, 'right'); gauge(c, 196, y + 25, 50, h.hp / h.stats.hp, COL.hp);
    text(c, 'MP', 136, y + 33, COL.dim); text(c, `${h.mp}/${h.stats.mp}`, 190, y + 33, undefined, 'right'); gauge(c, 196, y + 36, 50, h.mp / h.stats.mp, COL.mp);
    if (cursor && i === pick) hand(c, 80, y + 16);
  });
}
function drawHero(c) {
  const h = game.party[pick], ch = charOf(h), m = PASSIVES[ch.passive];
  win(c, 0, 0, W, H); drawPortrait(c, ch.sprite, 12, 12);
  text(c, ch.name, 58, 12, COL.gold); text(c, ch.class, 58, 24); text(c, `Level ${h.level}   ${expFor(h.level) - h.exp} EXP to next`, 58, 36, COL.dim);
  STATS.slice(2).forEach((s, i) => { text(c, LABEL[s], 14, 52 + i * 12, COL.dim); text(c, h.stats[s], 90, 52 + i * 12, undefined, 'right'); });
  knownAbilities(h).forEach((id, i) => { const a = db.abilities[id]; text(c, a.name, 120, 52 + i * 12); text(c, `${a.mp} MP`, 240, 52 + i * 12, COL.dim, 'right'); });
  const para = (title, s, y, col) => { if (title) { text(c, title, 14, y, COL.gold); y += 11; } wrap(s, 230).forEach((l, i) => text(c, l, 14, y + i * 11, col)); };
  para(m.name, m.desc, 116); para(ch.command.name, ch.command.desc, 153); para('', ch.story, 191, COL.dim);
}
/** Slots on top, choices below, and how every stat would change. */
function drawEquip(c) {
  const h = game.party[pick], ch = charOf(h), choosing = view === 'gear';
  win(c, 0, 0, W, 70); drawPortrait(c, ch.sprite, 10, 10); text(c, ch.name, 10, 50, COL.gold);
  SLOTS.forEach((s, i) => {
    const y = 14 + i * 16, on = choosing ? s === slot : sub.i === i; if (on) hand(c, 56, y);
    text(c, SLOT_NAME[s], 70, y, COL.dim); text(c, h.equipment[s] ? itemDef(h.equipment[s]).name : 'Empty', 132, y);
  });
  win(c, 0, 70, 146, 108); win(c, 146, 70, W - 146, 108); win(c, 0, 178, W, 46);
  if (choosing) sub.draw(c, 8, 80, 132, 15); else canWear(h, SLOTS[sub.i]).slice(0, 5).forEach((id, i) => text(c, itemDef(id).name, 20, 80 + i * 15, COL.dim));
  const id = choosing ? gear[sub.i] : h.equipment[SLOTS[sub.i]], next = choosing ? statsWith(h, { ...h.equipment, [slot]: id }) : h.stats;
  STATS.forEach((s, i) => {
    const y = 79 + i * 13, d = next[s] - h.stats[s]; text(c, LABEL[s], 154, y, COL.dim);
    text(c, next[s], 222, y, d > 0 ? COL.hp : d < 0 ? COL.bad : COL.text, 'right'); if (d) text(c, (d > 0 ? '+' : '') + d, 247, y, d > 0 ? COL.hp : COL.bad, 'right');
  });
  wrap(id ? itemDef(id).desc : 'Nothing worn.', 232).forEach((l, i) => text(c, l, 12, 190 + i * 13));
}
/** World map with the places the party knows about, and the current chapter underneath. */
function drawWorld(c) {
  const m = worldMap(), x0 = 8, y0 = 8, k = 240 / m.w, blink = stats.frame >> 4 & 1;
  win(c, 0, 0, W, 136); c.drawImage(worldPicture(m), x0, y0, 240, m.h * k);
  const dot = ([x, y], col, r) => { const a = Math.round(x0 + x * k), b = Math.round(y0 + y * k); c.fillStyle = '#181828'; c.fillRect(a - r - 1, b - r - 1, r * 2 + 3, r * 2 + 3); c.fillStyle = col; c.fillRect(a - r, b - r, r * 2 + 1, r * 2 + 1); };
  for (const p of knownPlaces()) dot(p.at, p.goal && blink ? '#f8d860' : p.goal ? '#c04848' : '#f8f8f8', p.goal ? 2 : 1);
  if (game.flags.has_airship) dot(game.airship || m.airship, '#f89858', 1);
  if (game.where.map === m.id && blink) dot(game.where.at, '#60f0f8', 1);
  win(c, 0, 136, W, H - 136); const ch = chapter(), n = chapters().indexOf(ch) + 1;
  if (!ch) { text(c, 'The lamps are lit.', 12, 148); return; }
  text(c, `Chapter ${n} of ${chapters().length}`, 12, 146, COL.dim); text(c, ch.title, 12, 159, COL.gold); wrap(withDirections(ch.goal), 232).forEach((l, i) => text(c, l, 12, 173 + i * 12));
  text(c, 'You', 24, 208, COL.dim); c.fillStyle = '#60f0f8'; c.fillRect(13, 210, 5, 5); text(c, 'Next', 66, 208, COL.dim); c.fillStyle = '#f8d860'; c.fillRect(55, 210, 5, 5);
  if (game.flags.has_airship) { text(c, 'Airship', 114, 208, COL.dim); c.fillStyle = '#f89858'; c.fillRect(103, 210, 5, 5); }
}
const drawNote = c => { win(c, 38, 98, 180, 26); text(c, note, W / 2, 107, undefined, 'center'); };
export const menu = {
  enter() { root = rootList(); view = 'root'; pick = 0; noteT = 0; },
  update() { if (noteT) noteT--; views[view](); },
  draw(c = ctx) {
    c.fillStyle = '#101020'; c.fillRect(0, 0, W, H);
    if (view === 'hero') { drawHero(c); return; }
    if (view === 'slots' || view === 'gear') { drawEquip(c); if (noteT) drawNote(c); return; }
    if (view === 'map') { drawWorld(c); return; }
    drawParty(c, view === 'party' || view === 'use' || view === 'who');
    win(c, 0, 0, 76, 93); root.draw(c, 6, 9, 64, 13, view === 'root');
    win(c, 0, H - 46, 76, 46); text(c, 'Gold', 8, H - 38, COL.dim); text(c, game.gold, 68, H - 38, undefined, 'right');
    const s = Math.floor(game.frames / 60); text(c, 'Time', 8, H - 24, COL.dim); text(c, `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`, 68, H - 24, undefined, 'right');
    if (view === 'items') { win(c, 76, 0, W - 76, H - 46); sub.draw(c, 84, 10, 158, 14); win(c, 76, H - 46, W - 76, 46); wrap(itemDef(items()[sub.i]).desc, 156).forEach((l, i) => text(c, l, 86, H - 36 + i * 12)); }
    if (noteT) drawNote(c);
  },
};
