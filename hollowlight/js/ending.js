// ENDING state: the epilogue scenes from data/ending.json, the credits, and the last picture.
// Scenes are real places on real maps, so they show whatever the story has changed there.
import { ctx, W, H, State, machine, fade, stats } from './engine.js';
import { input } from './input.js';
import { music } from './audio.js';
import { db } from './data.js';
import { game, check, restParty } from './party.js';
import { overworld, stage } from './overworld.js';
import { flight } from './flight.js';
import { worldMap } from './story.js';
import { backdrop } from './tiles.js';
import { creature } from './monsters.js';
import { drawActor } from './sprites.js';
import { win, text, wrap, COL } from './ui.js';

const BOX = H - 58, GAP = 15, TOP = 24;
let part, cards, at, pages, page, shown, scroll, roll, rollEnd, held;

function show(i) { at = i; stage(cards[i]); pages = cards[i].text.map(t => wrap(t, W - 36)); page = 0; shown = 0; }
/** Where each credit line sits on the long strip that scrolls past. */
function layOut() { let y = 0; roll = db.ending.credits.map(r => { const o = { ...r, y }; y += r.sprite ? 40 : r.head ? GAP + 8 : r.gap || GAP; return o; }); rollEnd = y; }
function startCredits() {
  const m = worldMap(), home = m.places.find(p => p.id === db.ending.flight.from); layOut(); scroll = -H + 40;
  part = 'credits'; flight.cruise(m, home.at, db.ending.flight.dir);
}
function toLast() { part = 'last'; held = 50; }
function home() {
  const h = db.ending.home; restParty(); game.flags.seen_ending = true; game.home = { map: h.map, at: h.at, facing: h.facing }; game.airship = null; game.ride = null;
  machine.change(State.OVERWORLD, h);
}

export const ending = {
  enter() { cards = db.ending.cards.filter(c => check(c.if)); part = 'cards'; music(db.ending.music); show(0); },
  update() {
    if (part === 'cards') {
      const len = pages[page].join('').length;
      if (shown < len) { shown += input.held('a') ? 2 : .6; if (input.pressed('a') && shown > 4) shown = len; return; }
      if (!input.pressed('a') && !input.pressed('b')) return;
      if (++page < pages.length) { shown = 0; return; }
      page--; fade.start(() => (at + 1 < cards.length ? show(at + 1) : startCredits()), 'black', 40);
    } else if (part === 'credits') {
      flight.drift(); scroll += input.held('a') || input.held('down') ? 3 : .45;
      if (scroll > rollEnd + 20) fade.start(toLast, 'black', 60);
    } else if (held > 0) held--;
    else if (input.pressed('a')) fade.start(home, 'black', 40);
  },
  draw(c = ctx) {
    if (part === 'cards') {
      overworld.draw(c); win(c, 6, BOX, W - 12, 52); let left = Math.floor(shown);
      pages[page].forEach((l, i) => { text(c, l.slice(0, Math.max(0, left)), 18, BOX + 9 + i * 13); left -= l.length; });
    } else if (part === 'credits') {
      flight.drawView(c); c.fillStyle = 'rgba(40,20,72,.42)'; c.fillRect(0, 0, W, H);                          // evening
      for (const r of roll) {
        const y = Math.round(r.y - scroll); if (y < -36 || y > H) continue;
        if (r.sprite) { drawActor(c, r.sprite, 'down', stats.frame >> 4 & 3, W / 2 - 78, y); text(c, r.name, W / 2 - 50, y + 4, COL.gold); text(c, r.line, W / 2 - 50, y + 17); } else if (r.head) text(c, r.head, W / 2, y, COL.gold, 'center'); else if (r.line) text(c, r.line, W / 2, y, undefined, 'center');
      }
    } else {
      c.drawImage(backdrop('night'), 0, 0); c.fillStyle = '#201848'; c.fillRect(0, 160, W, H - 160);
      c.drawImage(creature('dusk'), 24, 60); game.party.forEach((h, i) => drawActor(c, db.characters[h.id].sprite, 'down', 0, 118 + i * 24, 124));
      text(c, db.ending.last, W / 2, TOP, COL.gold, 'center');
      const min = Math.floor(game.frames / 3600), lv = Math.round(game.party.reduce((s, h) => s + h.level, 0) / 4);
      text(c, `Time ${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}    Party level ${lv}`, W / 2, 172, undefined, 'center');
      wrap(db.ending.after, 220).forEach((l, i) => text(c, l, W / 2, 190 + i * 13, COL.dim, 'center'));
    }
  },
  /** Read-only view for tests. */
  peek: () => ({ part, card: at, cards: cards?.length, page, text: pages?.[page]?.join(' '), typed: pages ? shown >= pages[page].join('').length : false }),
};
