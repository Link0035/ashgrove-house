// MENU state: party status, items, save, sound.
import { ctx, W, H, machine, stats } from './engine.js';
import { input } from './input.js';
import { sfx, setMuted, audio } from './audio.js';
import { db } from './data.js';
import { game, charOf, expFor, saveGame, canSave, addItem, applySupport, itemDef, equip, canWear, statsWith, knownAbilities, times, setTimes, commandOf, pathOf, STATS, SLOTS } from './party.js';
import { PASSIVES } from './mechanics.js';
import { chapter, chapters, worldMap, knownPlaces, whereabouts, tale, errands, withDirections } from './story.js';
import { worldPicture } from './flight.js';
import { drawPortrait } from './sprites.js';
import { win, text, textWidth, wrap, gauge, hand, List, COL } from './ui.js';

let mapOnly, mapAt, root, view, sub, slot, gear, pick, caster = 0, log, note, noteT, mapY = 0;
const SLOT_NAME = { weapon: 'Weapon', armor: 'Armor', accessory: 'Accessory' };
const LABEL = { hp: 'Max HP', mp: 'Max MP', str: 'Strength', mag: 'Magic', def: 'Defence', res: 'Spirit', spd: 'Speed' };
/** Healing, magic and revival also work outside battle. */
const helps = it => ['heal', 'restore_mp', 'revive'].includes(it.effects?.[0].type) || it.effects?.[0].type === 'cure' && it.effects.some(e => e.type === 'heal');
const effectOf = it => it.effects.find(e => e.type !== 'cure');
const items = () => Object.keys(game.items);
const itemList = () => new List(items().map(id => ({ label: itemDef(id).name, right: 'x' + game.items[id], disabled: !helps(itemDef(id)) })), { rows: 11 });
const rootList = () => new List([{ label: 'Party' }, { label: 'Equip' }, { label: 'Items' }, { label: 'Magic' }, { label: 'Map' }, { label: 'Tales' }, { label: 'Errands' }, { label: 'Save', dim: !canSave() }, { label: audio.muted ? 'Sound off' : 'Sound on' }, { label: 'Cheats' }]);
const CHEATS = ['exp', 'gold'], cheatList = () => new List(CHEATS.map(k => ({ label: k === 'exp' ? 'EXP' : 'Gold', right: `x ${times(k)}` })));
const spells = () => knownAbilities(game.party[caster]).map(id => db.abilities[id]), spell = () => spells()[sub.i];
const spellList = () => new List(spells().map(a => ({ label: a.name, right: a.mp, disabled: !helps(a) || a.mp > game.party[caster].mp || game.party[caster].hp <= 0 })), { rows: 9 });
const slotList = () => new List(SLOTS.map(s => ({ label: SLOT_NAME[s] })));
/** What this hero could put in the chosen slot, with "Remove" first when something is worn. */
function gearList(h) {
  const ids = canWear(h, slot), worn = h.equipment[slot];
  gear = worn && slot === 'accessory' ? [null, ...ids] : ids;
  return new List(gear.map(id => ({ label: id ? itemDef(id).name : 'Remove', right: id ? 'x' + game.items[id] : '' })), { rows: 5 });
}
/** Side stories: the ones under way, then the finished ones, then towns where somebody has something on their mind. */
const errandList = () => {
  const all = errands(), rank = { taken: 0, asking: 1, done: 2 };
  log = all.filter(e => e.state !== 'shut' && (e.state !== 'asking' || game.flags[`seen_${db.errands[e.id].place}`])).sort((a, b) => rank[a.state] - rank[b.state]);
  return new List(log.map(e => ({ label: e.state === 'asking' ? '. . .' : e.title, dim: e.state !== 'taken', right: e.state === 'done' ? 'Done' : e.state === 'asking' ? placeName(db.errands[e.id].place) : `Lv ${db.errands[e.id].level}` })), { rows: 8 });
};
const placeName = id => worldMap().places.find(p => p.id === id).name;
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
    if (r === 3) { view = 'mage'; pick = 0; }
    if (r === 4) { view = 'map'; mapAt = -1; }
    if (r === 5) view = 'tales';
    if (r === 6) { view = 'errands'; sub = errandList(); }
    if (r === 7 && !canSave()) { sfx('deny'); say('Look for a blue save lamp.'); }
    else if (r === 7) { const ok = saveGame(); sfx(ok ? 'save' : 'deny'); say(ok ? 'Game saved.' : 'This browser is blocking saves.'); }
    if (r === 8) { setMuted(!audio.muted); const i = root.i; root = rootList(); root.i = i; }
    if (r === 9) { view = 'cheats'; sub = cheatList(); }
  },
  cheats() {
    const r = sub.update(), step = r >= 0 && r !== null || input.repeat('right') ? 1 : input.repeat('left') ? -1 : 0;
    if (r === -1 || input.pressed('menu')) { view = 'root'; return; }
    if (step) { if (r === null) sfx('cursor'); const i = sub.i; setTimes(CHEATS[i], step); sub = cheatList(); sub.i = i; }
  },
  map() {
    const list = knownPlaces(), step = (input.repeat('right') || input.repeat('down')) - (input.repeat('left') || input.repeat('up'));
    if (step && list.length) { mapAt = mapAt < 0 ? (step > 0 ? 0 : list.length - 1) : (mapAt + step + list.length) % list.length; sfx('cursor'); }
    if (input.pressed('map')) { sfx('cancel'); machine.pop(); } else views.tales();
  },
  tales() { if (input.pressed('a') || input.pressed('b') || input.pressed('menu')) { sfx('cancel'); if (view === 'map' && mapOnly) machine.pop(); else view = 'root'; } },
  errands() { const r = sub.update(); if (r === -1 || input.pressed('menu')) view = 'root'; },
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
  mage() { const r = pickHero(); if (r === -1) view = 'root'; else if (r !== null) { sfx('confirm'); caster = r; view = 'spells'; sub = spellList(); } },
  spells() {
    const r = sub.update(); if (r === -1) { view = 'mage'; pick = caster; } else if (r !== null) { view = 'cast'; pick = caster; }
  },
  cast() {
    const h = game.party[caster], a = spell(), all = a.target === 'allies', r = pickHero(); if (r === -1) { view = 'spells'; return; } if (r === null) return;
    const got = (all ? game.party : [game.party[r]]).map(t => applySupport(effectOf(a), t, h.stats.mag)).filter(n => n != null);
    if (!got.length) { sfx('deny'); say('It would have no effect.'); return; }
    h.mp -= a.mp; sfx('heal'); say(all ? 'The party feels better.' : `${charOf(game.party[r]).name} recovered ${got[0]} HP.`);
    const i = sub.i; sub = spellList(); sub.i = i; if (sub.items[i].disabled) view = 'spells';
  },
  items() { const r = sub.update(); if (r === -1) view = 'root'; else if (r !== null) { view = 'use'; pick = 0; } },
  use() {
    const r = pickHero(); if (r === -1) { view = 'items'; return; } if (r === null) return;
    const id = items()[sub.i], it = itemDef(id), n = applySupport(effectOf(it), game.party[r]);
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
  text(c, ch.name, 58, 12, COL.gold); text(c, ch.class, 58, 24); text(c, h.level < 99 ? `Level ${h.level}   ${expFor(h.level) - h.exp} EXP to next` : 'Level 99, the highest', 58, 36, COL.dim);
  STATS.slice(2).forEach((s, i) => { text(c, LABEL[s], 14, 52 + i * 12, COL.dim); text(c, h.stats[s], 90, 52 + i * 12, undefined, 'right'); });
  const known = knownAbilities(h), rows = known.length > 5 ? 4 : 5; known.slice(0, rows).forEach((id, i) => { const a = db.abilities[id]; text(c, a.name, 120, 52 + i * 12); text(c, `${a.mp} MP`, 240, 52 + i * 12, COL.dim, 'right'); });
  if (known.length > rows) text(c, `and ${known.length - rows} more, under Magic`, 120, 100, COL.dim);
  const para = (title, s, y, col) => { if (title) { text(c, title, 14, y, COL.gold); y += 11; } wrap(s, 230).forEach((l, i) => text(c, l, 14, y + i * 11, col)); };
  para(m.name, m.desc, 116); const cmd = commandOf(h); para(cmd.name, cmd.desc, 153); para('', pathOf(h)?.story || ch.story, 191, COL.dim);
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
  const m = worldMap(), x0 = 8, k = 240 / m.w, blink = stats.frame >> 4 & 1, places = knownPlaces(), me = whereabouts(), at = places[mapAt], tall = Math.round(m.h * k);
  // the world is taller than the window: it scrolls to keep the chosen place, or the party, in view
  const room = 120, want = Math.max(0, Math.min(tall - room, Math.round(((at?.at || me || [0, 0])[1]) * k - room / 2))); mapY += Math.sign(want - mapY) * Math.min(4, Math.abs(want - mapY)); const y0 = 8 - mapY;
  win(c, 0, 0, W, 136); c.save(); c.beginPath(); c.rect(x0, 8, 240, room); c.clip(); c.drawImage(worldPicture(m), x0, y0, 240, tall);
  const dot = ([x, y], col, r) => { const a = Math.round(x0 + x * k), b = Math.round(y0 + y * k); c.fillStyle = '#181828'; c.fillRect(a - r - 1, b - r - 1, r * 2 + 3, r * 2 + 3); c.fillStyle = col; c.fillRect(a - r, b - r, r * 2 + 1, r * 2 + 1); };
  for (const p of places) dot(p.at, p.goal && blink ? '#f8d860' : p.goal ? '#c04848' : p.chore ? '#78e070' : p.gloom ? '#d070f0' : '#f8f8f8', p.goal || p.chore ? 2 : 1);
  if (game.flags.has_airship && game.ride !== 'air') dot(game.airship || m.airship, '#f89858', 1);
  if (me && blink) dot(me, '#60f0f8', 1);
  c.restore(); if (mapY > 0) text(c, '^', 246, 10, COL.gold, 'right'); if (mapY < tall - room) text(c, 'v', 246, 118, COL.gold, 'right');
  if (at) {                                                     // the chosen place: a frame round it and its name beside it
    const a = Math.round(x0 + at.at[0] * k), b = Math.round(y0 + at.at[1] * k), w = textWidth(at.name) + 14, left = Math.max(4, Math.min(W - w - 4, a - (w >> 1))), top = b > 40 ? b - 28 : b + 9;
    c.fillStyle = '#f8f8f8'; for (const [i, j, p, q] of [[-5, -5, 11, 1], [-5, 5, 11, 1], [-5, -5, 1, 11], [5, -5, 1, 11]]) c.fillRect(a + i, b + j, p, q);
    win(c, left, top, w, 20); text(c, at.name, left + w / 2, top + 6, at.goal ? COL.gold : undefined, 'center');
  }
  win(c, 0, 136, W, H - 136); const ch = chapter(), n = chapters().indexOf(ch) + 1;
  if (!ch) { text(c, 'The lamps are lit.', 12, 148); return; }
  text(c, `Chapter ${n} of ${chapters().length}`, 12, 146, COL.dim); text(c, ch.title, 12, 159, COL.gold); wrap(withDirections(ch.goal), 232).forEach((l, i) => text(c, l, 12, 173 + i * 12));
  text(c, 'Arrows: places', 246, 208, COL.dim, 'right'); text(c, 'You', 24, 208, COL.dim); c.fillStyle = '#60f0f8'; c.fillRect(13, 210, 5, 5); text(c, 'Next', 66, 208, COL.dim); c.fillStyle = '#f8d860'; c.fillRect(55, 210, 5, 5);
  if (game.flags.has_airship) { text(c, 'Airship', 114, 208, COL.dim); c.fillStyle = '#f89858'; c.fillRect(103, 210, 5, 5); }
}
/** Each hero's own story: how far it has come and where it goes next. */
function drawTales(c) {
  game.party.forEach((h, i) => {
    const t = tale(h.id), y = i * 56; win(c, 0, y, W, 56); drawPortrait(c, charOf(h).sprite, 9, y + 10);
    text(c, t.title, 52, y + 8, COL.gold); for (let k = 0; k < t.of; k++) { c.fillStyle = '#181828'; c.fillRect(224 + k * 8, y + 8, 7, 7); c.fillStyle = k < t.n ? '#f8d860' : '#505080'; c.fillRect(225 + k * 8, y + 9, 5, 5); }
    const s = !t.step ? pathOf(h).ending : t.open ? withDirections(t.step.goal) : 'Not yet. Something has to happen first.';
    wrap(s, 192).slice(0, 2).forEach((l, j) => text(c, l, 52, y + 23 + j * 12, t.open ? COL.text : COL.dim));
  });
}
function drawErrands(c) {
  win(c, 0, 0, W, 118); win(c, 0, 118, W, H - 118); if (!log.length) { text(c, 'Nobody has asked for anything.', 14, 14); text(c, 'Look for people with something to say.', 14, 128, COL.dim); return; }
  sub.draw(c, 8, 11, 238, 13); const e = log[sub.i], def = db.errands[e.id], para = (s, y, col) => wrap(withDirections(s), 232).forEach((l, i) => text(c, l, 12, y + i * 12, col));
  if (sub.top > 0) text(c, '^', 246, 4, COL.gold, 'right'); if (sub.top + 8 < log.length) text(c, 'v', 246, 106, COL.gold, 'right');
  if (e.state === 'asking') { para(`Somebody in ${placeName(def.place)} has something on their mind. Look for a speech bubble.`, 130); return; }
  text(c, e.title, 12, 128, COL.gold); text(c, `For ${def.from}`, 12, 141, COL.dim); for (let k = 0; k < e.of; k++) { c.fillStyle = '#181828'; c.fillRect(238 - (e.of - 1 - k) * 8, 128, 7, 7); c.fillStyle = k < e.n ? '#f8d860' : '#505080'; c.fillRect(239 - (e.of - 1 - k) * 8, 129, 5, 5); }
  if (e.need > 1) text(c, `${e.count} of ${e.need}`, 246, 141, undefined, 'right'); para(e.step ? e.step.goal : def.ending, 156, e.step ? undefined : COL.dim);
  if (e.step) { c.fillStyle = '#78e070'; c.fillRect(13, 210, 5, 5); text(c, e.marks.length > 2 ? `${e.marks.length} places on the map` : e.marks.map(placeName).join(', '), 24, 208, COL.dim); }
}
const drawNote = c => { win(c, 38, 98, 180, 26); text(c, note, W / 2, 107, undefined, 'center'); };
export const menu = {
  /** For tests: where the menu is, and the entry under the pointer. */
  peek: () => ({ view, entry: root?.items[root.i].label }),
  /** { view: 'map' } opens the world map alone. */
  enter(p) { root = rootList(); view = p?.view || 'root'; mapOnly = view === 'map'; mapAt = -1; pick = 0; noteT = 0; },
  update() { if (noteT) noteT--; views[view](); },
  draw(c = ctx) {
    c.fillStyle = '#101020'; c.fillRect(0, 0, W, H);
    if (view === 'hero') { drawHero(c); return; }
    if (view === 'slots' || view === 'gear') { drawEquip(c); if (noteT) drawNote(c); return; }
    if (view === 'map') { drawWorld(c); return; }
    if (view === 'tales') { drawTales(c); return; }
    if (view === 'errands') { drawErrands(c); return; }
    drawParty(c, view === 'party' || view === 'use' || view === 'who' || view === 'mage' || view === 'cast');
    win(c, 0, 0, 76, 145); root.draw(c, 6, 9, 64, 13, view === 'root');
    win(c, 0, H - 46, 76, 46); text(c, 'Gold', 8, H - 38, COL.dim); text(c, game.gold, 68, H - 38, undefined, 'right');
    const s = Math.floor(game.frames / 60); text(c, 'Time', 8, H - 24, COL.dim); text(c, `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`, 68, H - 24, undefined, 'right');
    if (view === 'items') { win(c, 76, 0, W - 76, H - 46); sub.draw(c, 84, 10, 158, 14); win(c, 76, H - 46, W - 76, 46); wrap(itemDef(items()[sub.i]).desc, 156).forEach((l, i) => text(c, l, 86, H - 36 + i * 12)); }
    if (view === 'spells') { win(c, 76, 0, W - 76, H - 46); text(c, charOf(game.party[caster]).name, 88, 10, COL.gold); text(c, `${game.party[caster].mp} MP`, 238, 10, COL.dim, 'right'); sub.draw(c, 84, 28, 158, 15); win(c, 76, H - 46, W - 76, 46); wrap(spell().desc, 156).forEach((l, i) => text(c, l, 86, H - 36 + i * 12)); }
    if (view === 'cheats') {
      win(c, 76, 0, W - 76, 64); text(c, 'Cheats', 88, 10, COL.gold); sub.draw(c, 84, 28, 158, 15); win(c, 76, 64, W - 76, H - 64);
      wrap('Multiplies the EXP and gold you win in fights and are given by people you helped. Selling things and treasure chests stay the same.', 156).forEach((l, i) => text(c, l, 88, 76 + i * 12));
      wrap('Left and right change it. It is kept in your save. Set both to x 1 to play as intended.', 156).forEach((l, i) => text(c, l, 88, 150 + i * 12, COL.dim));
    }
    if (noteT) drawNote(c);
  },
};
