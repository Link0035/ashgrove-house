// BATTLE state. The whole fight is one generator, so it reads top to bottom;
// every `yield` waits one frame. Rules are in battle-rules.js, drawing in battle-view.js.
import { ctx, machine, fade } from './engine.js';
import { input } from './input.js';
import { sfx, music } from './audio.js';
import { db } from './data.js';
import { game, charOf, gainExp, applySupport, addItem, itemDef, knownAbilities, commandOf, restParty } from './party.js';
import { backdrop } from './tiles.js';
import { PASSIVES, COMMANDS } from './mechanics.js';
import * as rules from './battle-rules.js';
import { drawBattle, FX_LEN } from './battle-view.js';
import { List, COL } from './ui.js';

const { alive } = rules;
/** Everything the view needs to draw. Rebuilt for each fight. */
const B = {};
const units = () => [...B.heroes, ...B.enemies];
const passive = u => (u.hero ? PASSIVES[charOf(u.hero).passive] : {});
const command = u => (u.hero ? commandOf(u.hero) : null);
const costOf = (u, a) => passive(u).cost?.(u, a) ?? a.mp;
const wait = function* (n) { while (n-- > 0) yield; };
const DEFEND = .6, ITEM = .8;                                  // turn lengths of the basic commands

function makeUnits(ids) {
  B.heroes = game.party.map((hero, i) => ({
    hero, slot: i, name: charOf(hero).name, sprite: charOf(hero).sprite, stats: hero.stats, status: {}, x: i % 2 ? 230 : 198 + i, y: 78 + i * 22, dx: 0, oy: 0,
    get hp() { return hero.hp; }, set hp(v) { hero.hp = v; }, get mp() { return hero.mp; }, set mp(v) { hero.mp = v; },
  })).filter(u => !B.party || B.party.includes(u.hero.id));
  const seen = {}, spots = [[[84, 146]], [[50, 128], [120, 148]], [[36, 112], [140, 116], [88, 150]]][ids.length - 1];
  B.enemies = ids.map((id, i) => {
    const def = db.enemies[id], n = seen[id] = (seen[id] || 0) + 1, many = ids.filter(j => j === id).length > 1;
    const k = B.power || 1, stats = k === 1 ? def.stats : Object.fromEntries(Object.entries(def.stats).map(([s, v]) => [s, 'hp str mag'.includes(s) ? Math.round(v * k) : v]));
    const e = { def, name: def.name + (many ? ' ' + 'ABC'[n - 1] : ''), stats, hp: stats.hp, status: {}, beat: 0, x: spots[i][0], y: spots[i][1], dx: 0, oy: 0, gone: 0 };
    rules.nextPhase(e); return e;
  });
}

const pop = (u, s, color, delay = 0) => B.pops.push({ x: u.x, y: u.y - (u.hero ? 26 : 50), s: String(s), color, t: -delay });
const FX_SOUND = { dust: 'fall' };

function applyEffect(u, act, e, t) {
  if (e.type === 'damage') {
    if (t.hp <= 0) return;
    if (t.phase?.mend) { pop(t, 'It flinches', COL.dim); return; }
    let { n, tag } = rules.damage(u, t, e, act.raw ? 1 : passive(u).power?.(u));
    if (t.def?.studies) { if (t.studied === act.name) { n = Math.max(1, Math.round(n * .2)); tag = 'Expected'; } t.learns = act.name; }
    if (B.lamps) {                                              // the fewer lamps burn, the stronger the dark
      const dark = 1 - B.lamps.lit / B.lamps.count; n = Math.max(1, Math.round(n * (t.hero ? 1 + dark * .5 : 1 - dark * .6))); if (!t.hero && dark > .5) tag ||= 'Too dark';
    }
    t.hp = Math.max(t.def && rules.lastStand(t) ? 1 : 0, t.hp - n); t.flash = 12; pop(t, n, COL.text); if (tag) pop(t, tag, tag === 'Weak!' ? COL.gold : COL.dim, 14);
    if (t.hero) { B.shake = 8; sfx('hurt'); }
    if (t.hp <= 0) t.status = {};
  } else if (e.type === 'snuff') {
    if (!B.lamps) return; const k = Math.min(e.amount, B.lamps.lit - (u.phase?.mend ? 1 : 0)); B.lamps.lit -= k; if (k) pop(t, `${k} lamp${k > 1 ? 's' : ''} out`, '#b8a8f8');
  } else if (t.hp <= 0 && e.type !== 'revive') { return; } else if (e.type === 'status') {
    if (rules.inflict(t, e)) pop(t, { poison: 'Poison', guard: 'Guarded' }[e.status] || '', e.status === 'poison' ? '#c890f0' : COL.mp, act.effects.length > 1 ? 20 : 0);
  } else if (e.type === 'delay') {
    rules.pushBack(t, e.amount); const broken = t.act?.breakable;
    if (broken) t.act = { name: 'Falters', target: 'self', fx: null, effects: [] }; pop(t, broken ? 'Broken!' : 'Pushed back', COL.gold, 24);
  } else if (e.type === 'hasten') { if (t === u) u.hurry = e.amount; else rules.pullForward(t, e.amount); pop(t, 'Hurried', COL.gold); } else if (e.type === 'cure') { if (t.status.poison) pop(t, 'Cured', COL.hp); delete t.status.poison; } else {
    const n = applySupport(e, t.hero || t, u.stats.mag);
    if (n != null && e.type === 'revive') { t.status = {}; rules.endTurn(t); }
    if (n != null || act.effects.length === 1) pop(t, n ?? 'No effect', n == null ? COL.dim : e.type === 'restore_mp' ? COL.mp : COL.hp);
  }
}

/** Perform an attack, ability, item or enemy action on `list`. */
function* perform(u, act, list) {
  if (!list.length) return;
  B.message = act.name; B.active = u; let guard = null;
  if (!act.effects.length) { yield* wait(40); B.message = null; return; }
  const dir = u.hero ? -1 : 1;
  for (let i = 0; i < 8; i++) { u.dx += dir * 2; yield; }
  u.pose = 'atk';
  // somebody may step in front of a single-target hit
  if (act.target === 'enemy') {
    const side = u.hero ? B.enemies : B.heroes;
    guard = side.find(h => h.hp > 0 && h !== list[0] && (h.status.cover || COMMANDS[command(h)?.type]?.intercepts?.(h) || passive(h).intercepts?.(h, list[0])));
    if (guard) { B.message = `${guard.name} covers ${list[0].name}!`; sfx('guard'); guard.dx = list[0].x - guard.x + (u.hero ? 14 : -12); guard.oy = list[0].y - guard.y + 1; list = [guard]; yield* wait(22); }
  }
  sfx(FX_SOUND[act.fx] || act.fx); B.fx = { kind: act.fx, list, t: 0 };
  for (; B.fx.t < FX_LEN; B.fx.t++) yield;
  B.fx = null;
  for (const e of act.effects) for (const t of list) applyEffect(u, act, e, t);
  for (const t of list) if (t.learns) { t.studied = t.learns; t.learns = null; }
  yield* wait(28);
  for (const t of list) if (t.hp <= 0 && !t.hero && !t.gone) { sfx('fall'); while (t.gone < 20) { t.gone++; yield; } }
  u.pose = null; B.message = null;
  units().forEach(h => { if (h !== u) { h.oy = 0; h.dx = 0; } });
  while (u.dx) { u.dx -= dir * 2; yield; }
  if (act.tell) { B.message = act.tell; yield* wait(60); B.message = null; }
  const counter = guard?.status.oath && u.hp > 0 && guard.hp > 0 && COMMANDS[command(guard).type].counter;
  if (counter) yield* perform(guard, counter(guard, command(guard)), [u]);
}

// ---- player choices ----
function* chooseTargets(kind, u) {
  if (kind === 'self') return [u];
  const side = kind.startsWith('enem') ? alive(B.enemies) : kind === 'fallen' ? B.heroes.filter(h => h.hp <= 0) : alive(B.heroes);
  const all = kind === 'enemies' || kind === 'allies';
  let i = kind === 'ally' ? Math.max(0, side.indexOf(u)) : 0;
  const done = v => { B.targets = null; sfx(v ? 'confirm' : 'cancel'); return v; };
  for (;;) {
    B.targets = all ? side : [side[i]]; yield;
    if (input.pressed('a')) return done(B.targets);
    if (input.pressed('b')) return done(null);
    if (all) continue;
    const step = (input.repeat('down') || input.repeat('right')) - (input.repeat('up') || input.repeat('left'));
    if (step) { i = (i + step + side.length) % side.length; sfx('cursor'); }
  }
}
/** Submenu over the command list. Returns an index or -1. */
function* chooseFrom(items, describe) {
  const root = B.menu, list = new List(items);
  B.menu = { list, root: root.root || root, describe }; yield;
  let r; while ((r = list.update()) === null) yield;
  B.menu = B.menu.root; return r;
}
function* chooseSpell(u, spells) {
  const cost = a => costOf(u, a);
  const i = yield* chooseFrom(spells.map(a => ({ label: a.name, right: cost(a) || 'Free', disabled: cost(a) > u.mp || a.target === 'fallen' && !B.heroes.some(h => h.hp <= 0) })), j => spells[j].desc);
  return i < 0 ? null : spells[i];
}

/** The toolkit handed to special commands in mechanics.js. */
const toolkit = {
  allies: () => alive(B.heroes),
  /** Fights against an ending: take lines off what has been written. Returns how many. */
  strikeLine(n) { if (!B.doom) return 0; const k = Math.min(n, B.doom.lines - B.doom.left); B.doom.left += k; return k; },
  /** In the last fight every hero's own command calls a lamp back. */
  *relight(u) {
    if (!B.lamps || B.lamps.lit >= B.lamps.count) return;
    B.lamps.lit++; B.lamps.glow = 30; B.message = `A lamp answers ${u.name}.`; sfx('light'); yield* wait(34); B.message = null;
  },
  chooseTargets, chooseSpell, perform, costOf, attackElement: rules.attackElement,
  hideMenu() { B.menu = null; },
  *announce(message, fx, u) { B.message = message; sfx(fx); B.fx = { kind: fx, list: [u], t: 0 }; for (; B.fx.t < FX_LEN; B.fx.t++) yield; B.fx = null; yield* wait(18); B.message = null; },
  /** Re-aim the second half of a double action if its target has fallen. */
  stillValid(act, list) { if (act.target === 'fallen') return list; const ok = alive(list); return ok.length ? ok : act.target.startsWith('enem') ? alive(B.enemies).slice(0, 1) : alive(B.heroes).slice(0, 1); },
};

/** One hero turn. Returns 'fled' if the party got away. */
function* heroTurn(u) {
  const cmd = commandOf(u.hero), special = COMMANDS[cmd.type], spells = knownAbilities(u.hero).map(id => db.abilities[id]);
  let cursor = 0;
  const finish = (act, delay = 1) => { B.menu = null; passive(u).after?.(u, act); rules.endTurn(u, Math.max(.2, delay - (u.hurry || 0))); u.hurry = 0; return null; };
  for (;;) {
    const bag = Object.keys(game.items).filter(id => itemDef(id).effects), boss = B.enemies.some(e => e.def.boss);
    const calm = B.enemies.some(e => e.phase?.mend);             // it cannot be beaten, only looked at
    const root = new List([
      calm ? { label: 'Look', delay: 1, desc: 'Look at it, and do not look away.' } : { label: 'Attack', delay: 1 }, { label: cmd.name, delay: cmd.delay, disabled: cmd.mp > u.mp || !(special.ready?.(u, spells) ?? true), desc: cmd.desc },
      { label: 'Ability', delay: 1 }, { label: 'Item', delay: ITEM, disabled: !bag.length }, { label: 'Defend', delay: DEFEND, desc: 'Halve damage. Your next turn comes sooner.' }, { label: 'Flee', delay: 1, disabled: boss }]);
    root.i = cursor; B.menu = { list: root }; yield;
    let r; while ((r = root.update()) === null || r === -1) yield;
    cursor = r;
    if (r === 0 && calm) { B.menu = null; yield* toolkit.announce(`${u.name} looks at it.`, 'light', u); yield* toolkit.relight(u); return finish({}); }
    if (r === 0) {
      const t = yield* chooseTargets('enemy', u); if (!t) continue;
      B.menu = null; yield* perform(u, { name: 'Attack', target: 'enemy', fx: 'slash', effects: [{ type: 'damage', stat: 'str', power: 12, element: rules.attackElement(u) }] }, t);
      return finish({ offensive: true });
    }
    if (r === 1) { const act = yield* special.use(toolkit, u, cmd, spells); if (act) { u.mp -= cmd.mp; if (alive(B.enemies).length) yield* toolkit.relight(u); return finish(act, cmd.delay); } }
    if (r === 2) {
      const a = yield* chooseSpell(u, spells); if (!a) continue;
      const t = yield* chooseTargets(a.target, u); if (!t) continue;
      const cost = costOf(u, a); u.mp -= cost; B.menu = null; yield* perform(u, a, t);
      return finish({ offensive: a.effects[0].type === 'damage', school: a.school, free: cost === 0 }, a.delay);
    }
    if (r === 3) {
      const usable = id => itemDef(id).target !== 'fallen' || B.heroes.some(h => h.hp <= 0);
      const i = yield* chooseFrom(bag.map(id => ({ label: itemDef(id).name, right: 'x' + game.items[id], disabled: !usable(id) })), j => itemDef(bag[j]).desc); if (i < 0) continue;
      const it = itemDef(bag[i]), t = yield* chooseTargets(it.target, u); if (!t) continue;
      addItem(bag[i], -1); B.menu = null; yield* perform(u, it, t); return finish({}, ITEM);
    }
    if (r === 4) { u.status.guard = Math.max(1, u.status.guard || 0); B.menu = null; yield* toolkit.announce(`${u.name} braces.`, 'guard', u); return finish({}, DEFEND); }
    if (r === 5) {
      B.menu = null; const speed = l => alive(l).reduce((s, h) => s + h.stats.spd, 0) / alive(l).length;
      const ok = Math.random() < .55 + (speed(B.heroes) - speed(B.enemies)) * .03 + B.fleeTries++ * .15 - (B.chase || 0);
      B.message = ok ? 'Got away!' : "Couldn't get away!"; sfx(ok ? 'stairs' : 'deny');
      yield* wait(44); B.message = null; finish({}); return ok ? 'fled' : null;
    }
  }
}

function* enemyTurn(e) {
  const act = e.act; rules.retarget(e, B.heroes);
  yield* perform(e, act, act.target === 'enemies' ? alive(B.heroes) : act.target === 'self' ? [e] : [e.aim]);
  if (B.lamps && B.lamps.lit <= 0 && e.hp > 0) {
    sfx('encounter'); B.shake = 40; B.message = B.lamps.end; yield* wait(110); B.message = null;
    alive(B.heroes).forEach(h => { h.hp = 0; h.status = {}; }); yield* wait(40); return;
  }
  if (B.hold) B.hold.done++;
  if (B.doom && e.hp > 0 && --B.doom.left <= 0) {
    sfx('encounter'); B.shake = 40; B.message = B.doom.end; yield* wait(110); B.message = null;
    alive(B.heroes).forEach(h => { h.hp = 0; h.status = {}; }); yield* wait(40); return;
  }
  e.aim = null; rules.plan(e, B.heroes); rules.endTurn(e, act.delay);
}

function* fight() {
  units().forEach(rules.rollStart); B.enemies.forEach(e => rules.plan(e, B.heroes));
  const names = [...new Set(B.enemies.map(e => e.def.name))];
  B.message = names.join(' and ') + (B.enemies.length > 1 ? ' appear!' : ' appears!'); yield* wait(56); B.message = null;
  for (;;) {
    const u = B.active = rules.nextUnit(units());
    const poison = rules.tickStatuses(u);
    if (poison) { u.hp = Math.max(u.hero ? 1 : 0, u.hp - poison); pop(u, poison, '#c890f0'); yield* wait(24); if (u.hp <= 0) { sfx('fall'); while (u.gone < 20) { u.gone++; yield; } } }
    if (u.hp > 0) { if (u.hero) { if ((yield* heroTurn(u)) === 'fled') return 'fled'; } else yield* enemyTurn(u); }
    B.active = null;
    if (!alive(B.enemies).length) return 'victory';
    if (!alive(B.heroes).length) return 'defeat';
    if (B.lamps?.lit >= B.lamps?.count && alive(B.enemies).some(e => e.phase?.mend)) { B.message = B.lamps.won; yield* wait(150); B.message = null; return 'victory'; }
    if (B.hold && B.hold.done >= B.hold.turns) { sfx('light'); B.message = B.hold.end; yield* wait(110); B.message = null; return 'victory'; }
    for (const e of alive(B.enemies)) {
      rules.retarget(e, B.heroes);
      const phase = rules.nextPhase(e);                        // a boss may change its ways
      if (phase) { sfx('encounter'); B.shake = 30; B.message = phase.message; e.act = null; rules.plan(e, B.heroes); if (phase.mend && B.lamps) { B.lamps.lit = Math.min(B.lamps.lit, phase.lamps ?? 2); e.status = {}; } yield* wait(phase.mend ? 150 : 80); B.message = null; }
    }
  }
}
const confirm = function* () { yield* wait(10); while (!input.pressed('a') && !input.pressed('b')) yield; };

function* rewards() {
  music(null); sfx('victory');
  const sum = k => B.enemies.reduce((s, e) => s + e.def[k], 0), exp = Math.round(sum('exp') * (B.lesson || 1)), gold = sum('gold');
  game.gold += gold; B.message = `${B.lamps ? 'Seven lamps burn.' : B.hold ? 'You held.' : 'Victory!'} ${exp} EXP, ${gold} gold.`; yield* confirm();
  for (const d of B.enemies.flatMap(e => e.def.drops || [])) if (Math.random() < d.chance) { addItem(d.item, 1); sfx('chest'); B.message = `Found ${itemDef(d.item).name}.`; yield* confirm(); }
  for (const h of B.heroes) {
    if (h.hp <= 0) { h.hp = 1; continue; }                     // the fallen limp home, without EXP
    const before = knownAbilities(h.hero);
    if (!gainExp(h.hero, exp)) continue;
    B.message = `${h.name} reached level ${h.hero.level}!`; sfx('save'); yield* confirm();
    for (const id of knownAbilities(h.hero)) if (!before.includes(id)) { B.message = `${h.name} learned ${db.abilities[id].name}!`; sfx('light'); yield* confirm(); }
  }
}
function* run() {
  const result = B.ending = yield* fight();
  B.heroes.forEach(h => { h.status = {}; });
  if (result === 'victory') yield* rewards();
  else if (result === 'defeat') { music(null); B.message = 'The dark closes in...'; yield* confirm(); } else B.heroes.forEach(h => { if (h.hp <= 0) h.hp = 1; });
  fade.start(() => machine.pop(result));
  for (;;) yield;
}

export const battle = {
  /**
   * params: { enemies:[id...], backdrop, music?, power?, lesson?, chase? } (the last three multiply enemy strength and EXP, and make fleeing harder) and, for a hero's own trial,
   *   party: ["wren"]                     only these heroes fight, fully rested
   *   hold:  { turns, label, end }        won by lasting that many enemy turns
   *   doom:  { lines, label, end }        lost when the enemy has taken that many turns; Rewrite wins lines back
   *   lamps: { count, label, end, won }    lamps the enemy snuffs out; each hero's own command relights one. The fewer burn, the stronger it is;
   *                                       lost when none do. A phase with "mend" ends once all of them burn again
   */
  enter(p) {
    if (p.party) restParty();
    Object.assign(B, { bg: backdrop(p.backdrop), pops: [], message: null, fx: null, menu: null, targets: null, active: null, ending: null, shake: 0, fleeTries: 0, power: p.power, lesson: p.lesson, chase: p.chase, party: p.party, hold: p.hold && { ...p.hold, done: 0 }, lamps: p.lamps && { ...p.lamps, lit: p.lamps.count, glow: 0 }, doom: p.doom && { ...p.doom, left: p.doom.lines } });
    makeUnits(p.enemies); B.script = run(); music(p.music || 'battle');
  },
  update() {
    B.pops = B.pops.filter(p => ++p.t < 46); if (B.shake) B.shake--;
    if (B.lamps?.glow) B.lamps.glow--;
    for (const u of units()) if (u.flash) u.flash--;
    B.foresight = B.heroes.some(h => h.hp > 0 && passive(h).reveals);
    B.script.next();
  },
  draw(c = ctx) { drawBattle(c, B, { passive }); },
  /** Read-only view for tests. */
  peek: () => ({
    hold: B.hold?.done, lamps: B.lamps?.lit, doom: B.doom?.left, mp: B.heroes.map(h => h.mp),
    enemies: B.enemies.map(e => e.hp), names: B.enemies.map(e => e.name), heroes: B.heroes.map(h => h.hp), active: B.active?.name, acts: B.enemies.map(e => e.act?.name), message: B.message, ending: B.ending,
    menu: B.menu?.list.items.map(i => i.label), off: B.menu?.list.items.map(i => !!i.disabled), cursor: B.menu?.list.i, sub: !!B.menu?.root, targets: B.targets?.map(t => t.name) || null, order: B.active && !B.ending ? rules.forecast(units(), B.active, 1, 8).map(u => u.name) : [], statuses: units().map(u => ({ ...u.status })),
  }),
};
