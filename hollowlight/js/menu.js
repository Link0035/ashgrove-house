// MENU state: party status, items, save, sound.
import { ctx, W, H, machine } from './engine.js';
import { input } from './input.js';
import { sfx, setMuted, audio } from './audio.js';
import { db } from './data.js';
import { game, charOf, expFor, saveGame, addItem, applySupport, STATS } from './party.js';
import { MECHANICS } from './mechanics.js';
import { drawPortrait } from './sprites.js';
import { win, text, wrap, gauge, hand, List, COL } from './ui.js';

let root, view, sub, pick, note, noteT;
const LABEL = { str: 'Strength', mag: 'Magic', def: 'Defence', res: 'Spirit', spd: 'Speed' };
const items = () => Object.keys(game.items);
const itemList = () => new List(items().map(id => ({ label: db.items[id].name, right: 'x' + game.items[id], disabled: !!db.items[id].key })), { rows: 11 });
const rootList = () => new List([{ label: 'Party' }, { label: 'Items' }, { label: 'Save' }, { label: audio.muted ? 'Sound off' : 'Sound on' }]);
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
    if (r === 1) { if (items().length) { view = 'items'; sub = itemList(); } else say('The bag is empty.'); }
    if (r === 2) { const ok = saveGame(); sfx(ok ? 'save' : 'deny'); say(ok ? 'Game saved.' : 'This browser is blocking saves.'); }
    if (r === 3) { setMuted(!audio.muted); const i = root.i; root = rootList(); root.i = i; }
  },
  party() { const r = pickHero(); if (r === -1) view = 'root'; else if (r !== null) { sfx('confirm'); view = 'hero'; } },
  hero() {
    if (input.pressed('b') || input.pressed('a')) { sfx('cancel'); view = 'party'; }
    if (input.pressed('right')) { pick = (pick + 1) % game.party.length; sfx('cursor'); }
    if (input.pressed('left')) { pick = (pick + game.party.length - 1) % game.party.length; sfx('cursor'); }
  },
  items() { const r = sub.update(); if (r === -1) view = 'root'; else if (r !== null) { view = 'use'; pick = 0; } },
  use() {
    const r = pickHero(); if (r === -1) { view = 'items'; return; } if (r === null) return;
    const id = items()[sub.i], it = db.items[id], n = applySupport(it.effects[0], game.party[r]);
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
  const h = game.party[pick], ch = charOf(h), m = MECHANICS[ch.mechanic];
  win(c, 0, 0, W, H); drawPortrait(c, ch.sprite, 12, 12);
  text(c, ch.name, 58, 12, COL.gold); text(c, ch.class, 58, 24); text(c, `Level ${h.level}   ${expFor(h.level) - h.exp} EXP to next`, 58, 36, COL.dim);
  STATS.slice(2).forEach((s, i) => { text(c, LABEL[s], 14, 60 + i * 12, COL.dim); text(c, h.stats[s], 90, 60 + i * 12, undefined, 'right'); });
  ch.abilities.forEach((id, i) => { const a = db.abilities[id]; text(c, a.name, 120, 60 + i * 12); text(c, `${a.mp} MP`, 240, 60 + i * 12, COL.dim, 'right'); });
  text(c, m.name, 14, 128, COL.gold); wrap(m.desc, 228).forEach((l, i) => text(c, l, 14, 140 + i * 12));
  wrap(ch.story, 228).forEach((l, i) => text(c, l, 14, 176 + i * 12, COL.dim));
}
export const menu = {
  enter() { root = rootList(); view = 'root'; pick = 0; noteT = 0; },
  update() { if (noteT) noteT--; views[view](); },
  draw(c = ctx) {
    c.fillStyle = '#101020'; c.fillRect(0, 0, W, H);
    if (view === 'hero') { drawHero(c); return; }
    drawParty(c, view === 'party' || view === 'use');
    win(c, 0, 0, 76, 64); root.draw(c, 6, 9, 64, 13, view === 'root');
    win(c, 0, H - 46, 76, 46); text(c, 'Gold', 8, H - 38, COL.dim); text(c, game.gold, 68, H - 38, undefined, 'right');
    const s = Math.floor(game.frames / 60); text(c, 'Time', 8, H - 24, COL.dim); text(c, `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`, 68, H - 24, undefined, 'right');
    if (view === 'items') { win(c, 76, 0, W - 76, H - 46); sub.draw(c, 84, 10, 158, 14); win(c, 76, H - 46, W - 76, 46); wrap(db.items[items()[sub.i]].desc, 156).forEach((l, i) => text(c, l, 86, H - 36 + i * 12)); }
    if (noteT) { win(c, 38, 98, 180, 26); text(c, note, W / 2, 107, undefined, 'center'); }
  },
};
