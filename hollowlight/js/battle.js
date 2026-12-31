// BATTLE state: rounds in speed order. The flow is one generator, so the rules
// read top to bottom; every `yield` waits one frame.
import { ctx, W, H, State, machine, fade, stats } from './engine.js';
import { input } from './input.js';
import { sfx, music } from './audio.js';
import { db } from './data.js';
import { game, charOf, gainExp, applySupport, addItem } from './party.js';
import { drawFrame } from './sprites.js';
import { monsterCanvas } from './monsters.js';
import { backdrop } from './tiles.js';
import { MECHANICS } from './mechanics.js';
import { win, text, textWidth, gauge, hand, List, COL } from './ui.js';

const ATTACK = { name: 'Attack', target: 'enemy', fx: 'slash', school: 'blade', effects: [{ type: 'damage', stat: 'str', power: 12, element: 'none' }] };
const FX_LEN = 26, PANEL = 160;
let heroes, enemies, script, bg, message, pops, fx, menu, targets, shake, active, round, ending;

const alive = l => l.filter(u => u.hp > 0);
const pick = l => l[Math.floor(Math.random() * l.length)];
const mech = u => (u.hero ? MECHANICS[charOf(u.hero).mechanic] : {});
const foresight = () => heroes.some(h => h.hp > 0 && mech(h).reveals);
const costOf = (u, a) => mech(u).cost?.(u, a) ?? a.mp ?? 0;
const wait = function* (n) { while (n-- > 0) yield; };

function makeUnits(ids) {
  heroes = game.party.map((hero, i) => ({
    hero, name: charOf(hero).name, sprite: charOf(hero).sprite, stats: hero.stats, x: 196 + (i % 2) * 14 + i * 3, y: 76 + i * 20, dx: 0,
    get hp() { return hero.hp; }, set hp(v) { hero.hp = v; }, get mp() { return hero.mp; }, set mp(v) { hero.mp = v; },
  }));
  const seen = {}, spots = [[[84, 146]], [[58, 128], [112, 152]], [[36, 112], [140, 116], [88, 154]]][ids.length - 1];
  enemies = ids.map((id, i) => {
    const def = db.enemies[id], n = seen[id] = (seen[id] || 0) + 1, many = ids.filter(j => j === id).length > 1;
    return { def, name: def.name + (many ? ' ' + 'ABC'[n - 1] : ''), stats: def.stats, hp: def.stats.hp, x: spots[i][0], y: spots[i][1], dx: 0, gone: 0 };
  });
}

// ---- rules ----
const ELEMENT = { weak: 1.6, resist: .5 };
function damageFor(u, t, e) {
  const def = e.stat === 'str' ? t.stats.def : t.stats.res;
  let n = u.stats[e.stat] * e.power / 10 * (.92 + Math.random() * .16) * (mech(u).power?.(u) || 1) - def * .5, tag = '';
  if (t.def?.weak.includes(e.element)) { n *= ELEMENT.weak; tag = 'Weak!'; }
  if (t.def?.resist.includes(e.element)) { n *= ELEMENT.resist; tag = 'Resist'; }
  if (t.guard) n *= .5;
  return { n: Math.max(1, Math.round(n)), tag };
}
/** Enemies commit at the start of a round, which is what Foresight shows. */
function plan(e) {
  const total = e.def.actions.reduce((s, a) => s + a.weight, 0); let r = Math.random() * total;
  e.act = e.def.actions.find(a => (r -= a.weight) < 0); e.aim = pick(alive(heroes));
}
const pop = (u, s, color, delay = 0) => pops.push({ x: u.x, y: u.y - (u.hero ? 26 : 50), s: String(s), color, t: -delay });

/** Perform an ability, attack or item. */
function* perform(u, act, aimed) {
  let list = aimed;
  message = act.name; active = u;
  const dir = u.hero ? -1 : 1;
  for (let i = 0; i < 8; i++) { u.dx += dir * 2; yield; }
  u.pose = 'atk';
  // Cover: a paladin may step in front of a single-target hit
  if (!u.hero && act.target === 'enemy') {
    const guard = heroes.find(h => h.hp > 0 && h !== list[0] && mech(h).intercepts?.(h, list[0]));
    if (guard) { message = `${guard.name} covers ${list[0].name}!`; sfx('guard'); guard.dx = list[0].x - guard.x - 12; guard.oy = list[0].y - guard.y; list = [guard]; yield* wait(22); }
  }
  sfx({ slash: 'slash', hurt: 'hurt', fire: 'fire', ice: 'ice', light: 'light', heal: 'heal', guard: 'guard' }[act.fx]);
  fx = { kind: act.fx, list, t: 0 };
  for (; fx.t < FX_LEN; fx.t++) yield;
  fx = null;
  for (const e of act.effects) for (const t of list) {
    if (e.type === 'damage') {
      if (t.hp <= 0) continue;
      const { n, tag } = damageFor(u, t, e);
      t.hp = Math.max(0, t.hp - n); t.flash = 12; pop(t, n, COL.text); if (tag) pop(t, tag, tag === 'Weak!' ? COL.gold : COL.dim, 14);
      if (t.hero) { shake = 8; sfx('hurt'); }
    } else if (e.type === 'status') t[e.status] = true;
    else { const n = applySupport(e, t.hero, u.stats.mag); pop(t, n ?? 'No effect', n == null ? COL.dim : e.type === 'restore_mp' ? COL.mp : COL.hp); }
  }
  yield* wait(26);
  for (const t of list) if (t.hp <= 0 && !t.hero && !t.gone) { sfx('fall'); while (t.gone < 20) { t.gone++; yield; } }
  u.pose = null; message = null;
  heroes.forEach(h => { h.oy = 0; if (h !== u) h.dx = 0; });
  while (u.dx) { u.dx -= dir * 2; yield; }
  active = null;
}

/** Ask the player who to aim at. Returns a unit list, or null if cancelled. */
function* chooseTargets(kind, u) {
  if (kind === 'self') return [u];
  const side = kind.startsWith('enem') ? alive(enemies) : kind === 'fallen' ? heroes.filter(h => h.hp <= 0) : alive(heroes);
  if (kind === 'enemies' || kind === 'allies') {
    targets = side; yield;
    for (;;) { if (input.pressed('a')) { sfx('confirm'); targets = null; return side; } if (input.pressed('b')) { sfx('cancel'); targets = null; return null; } yield; }
  }
  let i = kind === 'ally' ? Math.max(0, side.indexOf(u)) : 0; targets = [side[i]]; yield;
  for (;;) {
    const old = i;
    if (input.repeat('down') || input.repeat('right')) i = (i + 1) % side.length;
    if (input.repeat('up') || input.repeat('left')) i = (i + side.length - 1) % side.length;
    if (i !== old) sfx('cursor');
    targets = [side[i]];
    if (input.pressed('a')) { sfx('confirm'); targets = null; return [side[i]]; }
    if (input.pressed('b')) { sfx('cancel'); targets = null; return null; }
    yield;
  }
}
function* runList(items, opts) {
  const outer = menu, list = new List(items, opts); menu = { list, sub: !!opts?.sub, desc: opts?.desc, outer: opts?.sub ? outer : null };
  yield;
  for (;;) { const r = list.update(); if (r !== null) { menu = opts?.sub ? outer : null; return r; } yield; }
}

/** One hero turn. Returns 'fled' if the party got away. */
function* heroTurn(u) {
  u.guard = false; u.cover = false; active = u;
  const abilities = charOf(u.hero).abilities.map(id => db.abilities[id]);
  let cursor = 0;
  for (;;) {
    const bag = Object.keys(game.items).filter(id => !db.items[id].key);
    const root = new List([{ label: 'Attack' }, { label: 'Ability' }, { label: 'Item', disabled: !bag.length }, { label: 'Defend' }, { label: 'Flee' }]);
    root.i = cursor; menu = { list: root }; yield;
    let r; while ((r = root.update()) === null || r === -1) yield;
    cursor = r;
    if (r === 0) { const t = yield* chooseTargets('enemy', u); if (t) { menu = null; yield* perform(u, ATTACK, t); mech(u).after?.(u, { offensive: true }); return null; } }
    if (r === 1) {
      const i = yield* runList(abilities.map(a => ({ label: a.name, right: costOf(u, a) || 'Free', disabled: costOf(u, a) > u.mp })), { sub: true, desc: j => abilities[j].desc });
      if (i >= 0) {
        const a = abilities[i], t = yield* chooseTargets(a.target, u);
        if (t) { const cost = costOf(u, a); u.mp -= cost; menu = null; yield* perform(u, a, t); mech(u).after?.(u, { offensive: a.effects[0].type === 'damage', school: a.school, free: cost === 0 }); return null; }
      }
    }
    if (r === 2) {
      const usable = id => db.items[id].target !== 'fallen' || heroes.some(h => h.hp <= 0);
      const i = yield* runList(bag.map(id => ({ label: db.items[id].name, right: 'x' + game.items[id], disabled: !usable(id) })), { sub: true, desc: j => db.items[bag[j]].desc });
      if (i >= 0) { const it = db.items[bag[i]], t = yield* chooseTargets(it.target, u); if (t) { addItem(bag[i], -1); menu = null; yield* perform(u, it, t); mech(u).after?.(u, {}); return null; } }
    }
    if (r === 3) { menu = null; u.guard = true; sfx('guard'); message = `${u.name} braces.`; mech(u).after?.(u, {}); yield* wait(28); message = null; return null; }
    if (r === 4) {
      menu = null; const speed = l => alive(l).reduce((s, h) => s + h.stats.spd, 0) / alive(l).length;
      const ok = Math.random() < .55 + (speed(heroes) - speed(enemies)) * .03 + round * .12;
      message = ok ? 'Got away!' : "Couldn't get away!"; sfx(ok ? 'stairs' : 'deny'); mech(u).after?.(u, {});
      yield* wait(44); message = null; return ok ? 'fled' : null;
    }
  }
}

function* fight() {
  const names = [...new Set(enemies.map(e => e.def.name))];
  message = names.join(' and ') + (enemies.length > 1 ? ' appear!' : ' appears!'); yield* wait(56); message = null;
  for (round = 0; ; round++) {
    alive(enemies).forEach(plan);
    const order = [...alive(heroes), ...alive(enemies)].map(u => [u.stats.spd * (.85 + Math.random() * .3), u]).sort((a, b) => b[0] - a[0]);
    for (const [, u] of order) {
      if (u.hp <= 0) continue;
      if (u.hero) { if ((yield* heroTurn(u)) === 'fled') return 'fled'; } else {
        if (u.aim.hp <= 0) u.aim = pick(alive(heroes));
        const act = u.act; u.act = null;
        yield* perform(u, act, act.target === 'enemies' ? alive(heroes) : [u.aim]);
      }
      active = null;
      if (!alive(enemies).length) return 'victory';
      if (!alive(heroes).length) return 'defeat';
    }
  }
}
const confirm = function* () { yield* wait(10); while (!input.pressed('a') && !input.pressed('b')) yield; };

function* run() {
  const result = yield* fight();
  ending = result;
  if (result === 'victory') {
    music(null); sfx('victory');
    const exp = enemies.reduce((s, e) => s + e.def.exp, 0), gold = enemies.reduce((s, e) => s + e.def.gold, 0);
    game.gold += gold; message = `Victory! ${exp} EXP, ${gold} gold.`; yield* confirm();
    for (const h of heroes) {
      if (h.hp <= 0) h.hp = 1;                                 // the fallen limp home, without EXP
      else if (gainExp(h.hero, exp)) { message = `${h.name} reached level ${h.hero.level}!`; sfx('save'); yield* confirm(); }
    }
  } else if (result === 'defeat') { music(null); message = 'The dark closes in...'; yield* confirm(); }
  else heroes.forEach(h => { if (h.hp <= 0) h.hp = 1; });
  fade.start(() => machine.pop(result));
  for (;;) yield;
}

// ---- drawing ----
const PART = { fire: ['#f8f0a0', '#f8a030', '#e04818'], ice: ['#f8f8f8', '#a0f0f8', '#48a0e0'], light: ['#ffffff', '#f8f0a0', '#f8d060'], heal: ['#f8f8f8', '#a0f8b0', '#48c868'], guard: ['#f8f8f8', '#a0c0f8', '#6090e0'] };
function drawFx(c) {
  const { kind, list, t } = fx, k = t / FX_LEN;
  if (kind === 'light' && t < 14 && t % 4 < 2) { c.fillStyle = 'rgba(248,240,200,.28)'; c.fillRect(0, 0, W, PANEL); }
  for (const u of list) {
    const cx = u.x + u.dx, cy = u.y + (u.oy || 0) - (u.hero ? 12 : 28), R = u.hero ? 12 : 26;
    if (kind === 'slash' || kind === 'hurt') {
      for (let i = -8; i < 9; i++) { const p = i + k * 40 - 20; if (Math.abs(p) > 8) continue; const x = cx + p * R / 8, y = cy + p * R / 8 * (u.hero ? 1 : -1); c.fillStyle = '#fff'; c.fillRect(x | 0, y | 0, 4, 2); c.fillStyle = '#f8a0a0'; c.fillRect((x | 0) + 1, (y | 0) + 2, 3, 1); }
      continue;
    }
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, life = (k * 1.6 + i * .037) % 1, r = R * (kind === 'guard' ? 1 : .3 + (i % 5) * .18);
      let x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (kind === 'fire' || kind === 'heal') y += R * .7 - life * R * 1.7; else if (kind === 'ice') { x = cx + Math.cos(a) * R * (1.3 - life); y = cy + Math.sin(a) * R * (1.3 - life); } else if (kind === 'light') { x = cx + Math.cos(a + k * 3) * R * life * 1.3; y = cy + Math.sin(a + k * 3) * R * life * 1.3; }
      const s = life < .5 ? 3 : 2; c.fillStyle = PART[kind][Math.min(2, life * 3 | 0)];
      if (kind === 'fire') c.fillRect(x | 0, y | 0, s, s + 1); else { c.fillRect((x | 0) - 1, y | 0, 3, 1); c.fillRect(x | 0, (y | 0) - 1, 1, 3); }
    }
  }
}
function drawIntent(c, e) {
  const label = `${e.act.name} > ${e.act.target === 'enemies' ? 'All' : e.aim.name}`, w = textWidth(label) + 8, x = Math.max(2, Math.min(170 - w, e.x - w / 2 | 0)), y = Math.max(2, e.y - 78);
  c.fillStyle = 'rgba(24,16,48,.82)'; c.fillRect(x, y, w, 11); text(c, label, x + 4, y + 2, '#d8b8f8');
}
export const battle = {
  /** params: { enemies:[id...], backdrop } */
  enter(p) { makeUnits(p.enemies); bg = backdrop(p.backdrop); pops = []; message = fx = menu = targets = active = ending = null; shake = 0; script = run(); music('battle'); },
  update() {
    pops = pops.filter(p => ++p.t < 46); if (shake) shake--;
    for (const u of [...heroes, ...enemies]) if (u.flash) u.flash--;
    script.next();
  },
  draw(c = ctx) {
    c.save(); if (shake) c.translate(shake % 4 < 2 ? 2 : -2, 0);
    c.drawImage(bg, 0, 0);
    for (const e of enemies) {
      if (e.gone >= 20) continue;
      const bob = e.def.float ? Math.sin(stats.frame / 18 + e.x) * 3 - 8 : 0, x = Math.round(e.x - 32 + e.dx), y = Math.round(e.y - 64 + bob);
      c.fillStyle = 'rgba(16,16,40,.3)'; c.fillRect(e.x - 20 + e.dx, e.y - 4, 40, 4);
      const cv = monsterCanvas(e.def.art, e.flash > 6 && e.flash % 4 < 2);
      if (!e.gone) c.drawImage(cv, x, y); else for (let r = 0; r < 64; r++) if ((r * 7) % 20 >= e.gone) c.drawImage(cv, 0, r, 64, 1, x + (r % 2 ? e.gone : -e.gone), y + r, 64, 1);   // dissolve
    }
    for (const h of heroes) {
      const x = h.x - 8 + h.dx, y = h.y - 24 + (h.oy || 0), low = h.hp < h.stats.hp / 4;
      c.fillStyle = 'rgba(16,16,40,.3)'; c.fillRect(x + 2, h.y + (h.oy || 0) - 2, 12, 3);
      if (h.flash % 4 > 1) continue;
      const frame = h.hp <= 0 ? 'ko' : ending === 'victory' ? ((stats.frame >> 4) & 1 ? 'dn0' : 'dn1') : h.pose || (h.dx && h.dx % 8 ? 'sd1' : h.guard || low ? 'ko' : 'sd0');
      drawFrame(c, h.sprite, frame, x, y);
    }
    if (fx) drawFx(c);
    c.restore();
    if (!message && !fx && foresight()) for (const e of alive(enemies)) if (e.act) drawIntent(c, e);
    if (targets && (targets.length === 1 || (stats.frame >> 3) & 1)) for (const t of targets) hand(c, t.x - (t.hero ? 20 : 34) + (stats.frame >> 4 & 1), t.y - (t.hero ? 16 : 32));
    for (const p of pops) if (p.t >= 0) text(c, p.s, p.x, p.y - Math.min(12, p.t * 1.5) + Math.max(0, p.t - 8) * .1, p.color, 'center');
    if (message) { const w = Math.max(110, textWidth(message) + 24); win(c, (W - w) >> 1, 6, w, 22); text(c, message, W / 2, 13, undefined, 'center'); }
    drawPanel(c);
  },
  peek: () => ({ enemies: enemies.map(e => e.hp), heroes: heroes.map(h => h.hp), menu: menu?.list.items.map(i => i.label), targets: targets?.length || 0, message, ending }),
};
function drawPanel(c) {
  const h = H - PANEL;
  win(c, 0, PANEL, 92, h); win(c, 92, PANEL, W - 92, h);
  heroes.forEach((u, i) => {
    const y = PANEL + 6 + i * 14, col = u.hp <= 0 ? COL.bad : u === active ? COL.gold : COL.text;
    text(c, u.name, 101, y, col);
    text(c, u.hp, 164, y, u.hp < u.stats.hp / 4 ? COL.bad : COL.text, 'right'); gauge(c, 168, y + 3, 34, u.hp / u.stats.hp, COL.hp);
    text(c, u.mp, 220, y, COL.text, 'right'); gauge(c, 224, y + 3, 24, u.mp / u.stats.mp, COL.mp);
    const pips = mech(u).pips?.(u) || 0; for (let p = 0; p < pips; p++) { c.fillStyle = COL.gold; c.fillRect(134 + p * 4, y + 3, 3, 3); }
  });
  if (menu) {
    const root = menu.outer || menu;
    root.list.draw(c, 6, PANEL + 6, 80, 11, !menu.sub);
    if (menu.sub) {
      const x = 74, w = 124; win(c, x, PANEL - 4, w, h + 4);
      menu.list.rows = 3; menu.list.draw(c, x + 7, PANEL + 3, w - 14, 13);
      const d = menu.desc(menu.list.i); win(c, 4, 6, W - 8, 22); text(c, d, W / 2, 13, undefined, 'center');
    }
  } else if (ending !== 'victory') enemies.filter(e => e.hp > 0).forEach((e, i) => text(c, e.name, 10, PANEL + 8 + i * 14, e === active ? COL.gold : COL.text));
  const badge = active && mech(active).badge?.(active);
  if (badge && menu) { const w = textWidth(badge) + 14; win(c, W - w - 2, PANEL - 20, w, 18); text(c, badge, W - w + 5, PANEL - 15, COL.gold); }
}
