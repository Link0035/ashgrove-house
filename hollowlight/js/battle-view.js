// Draws a battle from the state object kept in battle.js. Changes nothing.
import { W, H, stats } from './engine.js';
import { charOf } from './party.js';
import { drawFrame, drawStance, drawFace } from './sprites.js';
import { monsterCanvas, monsterIcon } from './monsters.js';
import { forecast } from './battle-rules.js';
import { win, text, textWidth, wrap, gauge, hand, COL } from './ui.js';

export const FX_LEN = 26;
const PANEL = 154, STRIP = 20, SLOTS = 9;
/** A boss may look different in a later phase. */
const look = e => (e.phase?.art ? { ...e.def, art: e.phase.art } : e.def);
const blink = n => (stats.frame >> n) & 1;

const PART = {
  fire: ['#f8f0a0', '#f8a030', '#e04818'], ice: ['#f8f8f8', '#a0f0f8', '#48a0e0'], light: ['#ffffff', '#f8f0a0', '#f8d060'],
  heal: ['#f8f8f8', '#a0f8b0', '#48c868'], guard: ['#f8f8f8', '#a0c0f8', '#6090e0'], dust: ['#e0c8f8', '#a880c8', '#685088'],
};
function drawFx(c, { kind, list, t }) {
  const k = t / FX_LEN;
  if (kind === 'light' && t < 14 && t % 4 < 2) { c.fillStyle = 'rgba(248,240,200,.28)'; c.fillRect(0, 0, W, PANEL); }
  for (const u of list) {
    const cx = u.x + u.dx, cy = u.y + u.oy - (u.hero ? 12 : 28), R = u.hero ? 12 : u.def.boss ? 40 : 26;
    if (kind === 'slash' || kind === 'hurt') {
      for (let i = -8; i < 9; i++) { const p = i + k * 40 - 20; if (Math.abs(p) > 8) continue; const x = cx + p * R / 8 | 0, y = cy + p * R / 8 * (u.hero ? 1 : -1) | 0; c.fillStyle = '#fff'; c.fillRect(x, y, 4, 2); c.fillStyle = '#f8a0a0'; c.fillRect(x + 1, y + 2, 3, 1); }
      continue;
    }
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, life = (k * 1.6 + i * .037) % 1, r = R * (kind === 'guard' ? 1 : .3 + (i % 5) * .18);
      let x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (kind === 'fire' || kind === 'heal') y += R * .7 - life * R * 1.7;
      else if (kind === 'ice') { x = cx + Math.cos(a) * R * (1.3 - life); y = cy + Math.sin(a) * R * (1.3 - life); } else if (kind === 'light') { x = cx + Math.cos(a + k * 3) * R * life * 1.3; y = cy + Math.sin(a + k * 3) * R * life * 1.3; } else if (kind === 'dust') { x += Math.sin(k * 9 + i) * 6; y += (life - .5) * R; }
      c.fillStyle = PART[kind][Math.min(2, life * 3 | 0)]; x |= 0; y |= 0;
      if (kind === 'fire') c.fillRect(x, y, life < .5 ? 3 : 2, 3); else { c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); }
    }
  }
}

function drawEnemy(c, e) {
  if (e.gone >= 20) return;
  const cv = monsterCanvas(look(e), e.flash > 6 && e.flash % 4 < 2), w = cv.width, h = cv.height;
  const x = Math.round(e.x - w / 2 + e.dx), y = Math.round(e.y - h + e.oy + (e.def.float && !e.phase?.mend ? Math.sin(stats.frame / 18 + e.x) * 3 - 8 : 0));
  c.fillStyle = 'rgba(16,16,40,.3)'; c.fillRect(e.x - w * .3 + e.dx, e.y - 4, w * .6, 4);
  if (!e.gone) { c.drawImage(cv, x, y); return; }
  for (let r = 0; r < h; r++) if ((r * 7) % 20 >= e.gone) c.drawImage(cv, 0, r, w, 1, x + (r % 2 ? e.gone : -e.gone), y + r, w, 1);   // dissolve
}
function drawHero(c, u, ending) {
  const x = u.x - 8 + u.dx, y = u.y - 24 + u.oy;
  c.fillStyle = 'rgba(16,16,40,.3)'; c.fillRect(x + 2, u.y + u.oy - 2, 12, 3);
  if (u.flash % 4 > 1) return;
  const weak = u.hp < u.stats.hp / 4 || u.status.guard;
  if (ending === 'victory' && u.hp > 0) drawFrame(c, u.sprite, 'dn' + blink(4), x, y);
  else drawStance(c, u.sprite, u.hp <= 0 ? 'ko' : u.pose || (weak && !u.dx ? 'kneel' : 'ready'), u.x + u.dx, u.y + u.oy);
}
/** Coloured dots for lasting effects. */
function drawStatuses(c, u, x, y) {
  let i = 0; for (const [k, col] of [['poison', '#c060f0'], ['guard', '#80b0f8'], ['cover', '#f8d860'], ['oath', '#f8f0b0']]) if (u.status[k]) { c.fillStyle = '#181828'; c.fillRect(x + i * 6, y, 5, 5); c.fillStyle = col; c.fillRect(x + i * 6 + 1, y + 1, 3, 3); i++; }
}
function drawIntent(c, e) {
  const who = { enemies: ' > All', self: '' }[e.act.target] ?? ` > ${e.aim?.name}`, label = e.act.name + who, w = textWidth(label) + 8;
  const top = e.y - monsterCanvas(look(e)).height - 12, x = Math.max(2, Math.min(178 - w, e.x - w / 2 | 0)), y = Math.max(STRIP + 3, top);
  c.fillStyle = 'rgba(24,16,48,.82)'; c.fillRect(x, y, w, 11); text(c, label, x + 4, y + 2, '#d8b8f8');
}

/** Turn order along the top: who acts now, then the next eight turns. */
function drawOrder(c, B) {
  const list = forecast([...B.heroes, ...B.enemies], B.active, B.menu?.list.items[B.menu.list.i]?.delay ?? B.menu?.root?.list.items[B.menu.root.list.i].delay ?? 1, SLOTS);
  c.fillStyle = 'rgba(16,14,40,.78)'; c.fillRect(0, 0, W, STRIP);
  text(c, 'Next', 4, 6, COL.dim);
  list.forEach((u, i) => {
    const x = 32 + i * 24 + (i ? 4 : 0), aimed = B.targets?.includes(u);
    c.fillStyle = i ? (aimed && blink(3) ? '#f8f8f8' : u.hero ? '#6090e0' : '#d05858') : COL.gold; c.fillRect(x, 1, 20, 18);
    c.fillStyle = u.hero ? '#283868' : '#582838'; c.fillRect(x + 1, 2, 18, 16);
    if (u.hero) drawFace(c, u.sprite, x + 2, 3); else c.drawImage(monsterIcon(look(u)), x + 2, 2);
    const tag = !u.hero && B.enemies.length > 1 && /[ABC]$/.test(u.name) && B.enemies.filter(e => e.def === u.def).length > 1 ? u.name.slice(-1) : '';
    if (tag) text(c, tag, x + 13, 10, COL.gold);
  });
}
function banner(c, s) {
  const lines = wrap(s, 226), w = Math.max(110, ...lines.map(l => textWidth(l) + 24)), h = lines.length * 11 + 11;
  win(c, (W - w) >> 1, STRIP + 3, w, h); lines.forEach((l, i) => text(c, l, W / 2, STRIP + 10 + i * 11, undefined, 'center'));
}

function drawPanel(c, B, passive) {
  const h = H - PANEL, { menu, active } = B;
  win(c, 0, PANEL, 92, h); win(c, 92, PANEL, W - 92, h);
  B.heroes.forEach((u, i) => {
    const y = PANEL + 7 + i * 15;
    text(c, u.name, 101, y, u.hp <= 0 ? COL.bad : u === active ? COL.gold : COL.text); drawStatuses(c, u, 101, y + 9);
    text(c, u.hp, 164, y, u.hp < u.stats.hp / 4 ? COL.bad : COL.text, 'right'); gauge(c, 168, y + 3, 34, u.hp / u.stats.hp, COL.hp);
    text(c, u.mp, 220, y, COL.text, 'right'); gauge(c, 224, y + 3, 24, u.mp / u.stats.mp, COL.mp);
    const pips = passive(u).pips?.(u) || 0; for (let p = 0; p < pips; p++) { c.fillStyle = COL.gold; c.fillRect(134 + p * 4, y + 3, 3, 3); }
  });
  if (!menu) { if (!B.ending) B.enemies.filter(e => e.hp > 0).forEach((e, i) => text(c, e.name, 10, PANEL + 9 + i * 14, e === active ? COL.gold : COL.text)); return; }
  (menu.root || menu).list.draw(c, 6, PANEL + 6, 80, 10, !menu.root && !B.targets);
  if (menu.root) { win(c, 74, PANEL - 4, 124, h + 4); menu.list.rows = 4; menu.list.draw(c, 81, PANEL + 4, 110, 14, !B.targets); }
  if (B.targets) banner(c, B.targets.length > 1 ? (B.targets[0].hero ? 'Whole party' : 'All enemies') : B.targets[0].name);
  else { const d = menu.describe ? menu.describe(menu.list.i) : menu.list.items[menu.list.i].desc || passive(active).badge?.(active); if (d) banner(c, d); }
}

export function drawBattle(c, B, { passive }) {
  c.save(); if (B.shake) c.translate(B.shake % 4 < 2 ? 2 : -2, 0);
  c.drawImage(B.bg, 0, 0);
  B.enemies.forEach(e => drawEnemy(c, e)); B.heroes.forEach(h => drawHero(c, h, B.ending));
  if (B.fx) drawFx(c, B.fx);
  c.restore();
  for (const e of B.enemies) if (e.hp > 0) {
    drawStatuses(c, e, e.x - 8, e.y);
    if (e.def.boss && !B.hold && !e.phase?.mend) gauge(c, e.x - 45, PANEL - 6, 90, e.hp / e.def.stats.hp, COL.bad);
  }
  const count = B.hold ? `${B.hold.label} ${B.hold.done}/${B.hold.turns}` : B.doom && `${B.doom.label} ${B.doom.left}`;
  if (count && !B.ending) { const w = textWidth(count) + 8; c.fillStyle = 'rgba(24,16,48,.86)'; c.fillRect(134, PANEL - 13, w, 11); text(c, count, 138, PANEL - 11, B.doom?.left <= 3 ? COL.bad : COL.gold); }
  if (B.lamps && !B.ending) for (let i = 0; i < B.lamps.count; i++) {       // the seven lamps
    const x = 134 + i * 9, y = PANEL - 14, on = i < B.lamps.lit, fresh = B.lamps.glow && i === B.lamps.lit - 1 && blink(2);
    c.fillStyle = 'rgba(24,16,48,.86)'; c.fillRect(x, y, 9, 13); c.fillStyle = '#a86830'; c.fillRect(x + 2, y + 1, 5, 1); c.fillRect(x + 2, y + 10, 5, 1);
    c.fillStyle = on ? '#f8b040' : '#3c3468'; c.fillRect(x + 2, y + 3, 5, 6); if (on) { c.fillStyle = fresh ? '#ffffff' : '#f8f0a8'; c.fillRect(x + 3, y + 4, 3, 4); }
  }
  const described = B.menu?.list.items[B.menu.list.i]?.desc;   // a description banner needs that space
  if (!B.message && !B.fx && !B.ending && !described && !B.menu?.root && !B.targets && B.foresight) for (const e of B.enemies) if (e.hp > 0 && e.act) drawIntent(c, e);
  if (B.targets && (B.targets.length === 1 || blink(3))) for (const t of B.targets) hand(c, t.x - (t.hero ? 34 : t.def.boss ? 56 : 34) + blink(4), t.y - (t.hero ? 16 : 32));
  for (const p of B.pops) if (p.t >= 0) text(c, p.s, p.x, p.y - Math.min(12, p.t * 1.5) + Math.max(0, p.t - 8) * .1, p.color, 'center');
  if (B.active && !B.ending) drawOrder(c, B);
  drawPanel(c, B, passive);
  if (B.message) banner(c, B.message);
}
