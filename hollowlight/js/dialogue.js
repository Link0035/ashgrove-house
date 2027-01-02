// DIALOGUE state: plays a node graph from data/dialogues, or a plain list of lines.
import { ctx, W, H, State, machine, fade, stats } from './engine.js';
import { input } from './input.js';
import { sfx, music } from './audio.js';
import { dialogueRef } from './data.js';
import { game, check, addItem, itemDef, restParty, saveGame, gainExp, times, charOf } from './party.js';
import { withDirections } from './story.js';
import { startRace } from './race.js';
import { drawPortrait } from './sprites.js';
import { win, text, wrap, textWidth, List, COL } from './ui.js';

const BOX = { x: 6, y: H - 66, w: W - 12, h: 60 }, LINES = 3;
let d, node, pages, page, shown, list;

/** Ids may name another file: "bram#night". */
function find(id) { if (id?.includes('#')) { const r = dialogueRef(id); d = r.dialogue; id = r.node; } return id && d.nodes[id]; }
function goTo(id) {
  node = find(id);
  while (node?.branch) { flip(node); node = find(node.branch.find(b => check(b.if))?.goto); }         // silent routing node
  if (!node) { machine.pop(); return; }
  open(node);
}
/** "flip": story flags that turn over, for lamps and levers that change their neighbours. */
const flip = n => { if (!n.flip) return; n.flip.forEach(f => { game.flags[f] = !game.flags[f]; }); sfx(n.sfx || 'confirm'); };
/** Apply a node's effects and lay out its text. */
function open(n) {
  if (n.set) Object.assign(game.flags, n.set);
  flip(n); if (n.race) startRace(n.race);
  if (n.heal === 'hp') game.party.forEach(h => { h.hp = h.stats.hp; }); else if (n.heal) restParty();
  if (n.pay) { game.gold -= n.pay; sfx('coin'); }
  const notes = [], saved = n.save && saveGame(); if (n.save) sfx(saved ? 'save' : 'deny');
  if (n.take) addItem(n.take.item, -n.take.count);
  if (n.give?.item) { addItem(n.give.item, n.give.count); notes.push(`Received ${itemDef(n.give.item).name} x${n.give.count}.`); }
  if (n.give?.gold) { const gold = n.give.gold * times('gold'); game.gold += gold; notes.push(`Received ${gold} gold.`); }
  if (n.give?.exp) { const exp = n.give.exp * times('exp'); notes.push(`Everyone gained ${exp} EXP.`); for (const h of game.party) if (gainExp(h, exp)) notes.push(`${charOf(h).name} reached level ${h.level}!`); }
  const width = BOX.w - 24 - (n.portrait ? 42 : 0);
  pages = (n.save && !saved ? ['This browser is blocking saves.'] : n.text).flatMap(t => chunk(wrap(withDirections(t), width)).map(lines => ({ lines, n })));
  notes.forEach(t => pages.push({ lines: [t], n: {}, note: true }));
  page = 0; shown = 0; list = null; if (n.sfx) sfx(n.sfx);
}
/** The last page has been read: open the shop, sleep, or move on. */
function finish() {
  if (node.ending) { music(null); fade.start(() => machine.change(State.ENDING), 'black', 60); } else if (node.travel) machine.pop({ travel: node.travel });                            // the overworld takes the party there
  else if (node.leave) machine.pop({ leave: true });                                      // thought better of it: no battle
  else if (node.shop) machine.push(State.SHOP, { id: node.shop });                       // resume() carries on afterwards
  else if (node.rest) { music(null); sfx('rest'); fade.start(() => { restParty(); goTo(node.goto); }, 'black', 80); } else goTo(node.goto);
}
const chunk = lines => { const out = []; for (let i = 0; i < lines.length; i += LINES) out.push(lines.slice(i, i + LINES)); return out; };
const length = () => pages[page].lines.join('').length;

/** Frames for which new choices ignore the buttons, so that tapping through the text cannot pick one by accident. */
const SETTLE = 12;
let settle = 0;

function choices() { return (node.choices || []).filter(c => check(c.if)); }

export const dialogue = {
  overlay: true,
  /** params: { ref:"osric" | "signs#gate" } or { lines:[...] } */
  enter(p) {
    if (p.lines) { d = { nodes: {} }; node = { text: p.lines }; open(node); return; }
    const r = dialogueRef(p.ref); d = r.dialogue;
    goTo(r.node || d.start.find(s => check(s.if))?.goto);
  },
  resume() { goTo(node.goto); },
  update() {
    if (list) {
      if (settle > 0) { settle--; return; }
      const i = list.update();
      if (i !== null && i >= 0) { const c = choices()[i]; if (c.set) Object.assign(game.flags, c.set); goTo(c.goto); }
      return;
    }
    const done = shown >= length();
    if (!done) {
      shown += input.held('a') || input.held('b') ? 2 : .7;
      if (stats.frame % 5 === 0) sfx('blip');
      if (input.pressed('a') && shown > 4) shown = length();
    } else if (page === pages.length - 1 && choices().length) {
      list = new List(choices().map(c => ({ label: c.text }))); settle = SETTLE; sfx('cursor');
    } else if (input.pressed('a') || input.pressed('b')) {
      if (++page < pages.length) { shown = 0; if (pages[page].note) sfx('chest'); } else { page--; finish(); }
    }
  },
  draw(c = ctx) {
    if (!pages?.[page]) return;
    const { lines, n } = pages[page];
    if (node.dark) { c.fillStyle = 'rgba(12,10,40,.72)'; c.fillRect(0, 0, W, H); }   // a scene at night
    win(c, BOX.x, BOX.y, BOX.w, BOX.h);
    let x = BOX.x + 10;
    if (n.portrait) { drawPortrait(c, n.portrait, BOX.x + 7, BOX.y + 13); x += 42; }
    if (list && choices().some(o => o.gold)) { win(c, W - 96, 6, 90, 22); text(c, 'Gold', W - 86, 13, COL.dim); text(c, game.gold, W - 16, 13, undefined, 'right'); }
    if (n.speaker) { const w = textWidth(n.speaker) + 14; win(c, BOX.x + 4, BOX.y - 9, w, 18); text(c, n.speaker, BOX.x + 11, BOX.y - 4, COL.gold); }
    let left = Math.floor(shown);
    lines.forEach((l, i) => { text(c, l.slice(0, Math.max(0, left)), x, BOX.y + 14 + i * 14); left -= l.length; });
    if (list) {
      const w = Math.max(...list.items.map(i => textWidth(i.label))) + 32, h = list.items.length * 13 + 12;
      win(c, W - w - 6, BOX.y - h - 2, w, h); list.draw(c, W - w + 1, BOX.y - h + 5, w, 13);
    } else if (shown >= length() && (stats.frame >> 4) & 1) { c.fillStyle = '#f8f8f8'; for (let i = 0; i < 4; i++) c.fillRect(BOX.x + BOX.w - 16 + i, BOX.y + BOX.h - 10 + i, 7 - i * 2, 1); }
  },
  /** `choices` are the ones that can be picked now; `asking` means that some are about to appear. */
  peek: () => ({ asking: !!node && !!pages && page === pages.length - 1 && shown >= length() && choices().length > 0, choices: list && !settle && list.items.map(i => i.label), cursor: list?.i }),
};
