// What makes each hero play differently: one passive and one special command.
// data/characters.json picks them by name and supplies the numbers.
import { pushBack } from './battle-rules.js';

/** Passives. Every hook is optional; `u` is the hero's battle unit. */
export const PASSIVES = {
  momentum: {
    name: 'Momentum', desc: 'Attacks in a row each hit 20% harder, up to three stacks. Other actions reset it.',
    power: u => 1 + .2 * (u.momentum || 0),
    after(u, act) { u.momentum = act.offensive ? Math.min(3, (u.momentum || 0) + 1) : 0; },
    pips: u => u.momentum || 0,
  },
  two_schools: {
    name: 'Two Schools', desc: 'After a black spell the next white spell is free, and the other way round.',
    cost: (u, a) => (u.primed && u.primed === a.school ? 0 : a.mp),
    after(u, act) { if (act.school === 'black' || act.school === 'white') u.primed = act.free ? null : act.school === 'black' ? 'white' : 'black'; },
    badge: u => u.primed && `Next ${u.primed} spell free`,
  },
  cover: {
    name: 'Cover', desc: 'Takes a hit meant for an ally who is below a third of their HP.',
    intercepts: (u, target) => target.hp < target.stats.hp / 3,
  },
  foresight: {
    name: 'Foresight', desc: 'While the Sage stands, the party sees what each enemy will do next, and to whom.',
    reveals: true,
  },
};

/**
 * Special commands. `cmd` is the hero's "command" object from JSON, `b` the battle
 * toolkit from battle.js. use() returns what happened, or null if the player backed out.
 */
export const COMMANDS = {
  finisher: {
    ready: u => u.momentum > 0,
    *use(b, u, cmd) {
      const to = cmd.target || 'enemy', t = yield* b.chooseTargets(to, u); if (!t) return null;
      b.hideMenu();
      const n = u.momentum, effects = [{ type: 'damage', stat: 'str', power: cmd.power[n - 1], element: cmd.element || b.attackElement(u) }];
      if (n === 3) effects.push({ type: 'delay', amount: cmd.stagger });
      yield* b.perform(u, { name: cmd.name, target: to, fx: 'slash', effects, raw: true }, t);
      return {};                                               // not "offensive", so Momentum resets
    },
  },
  dualcast: {
    ready: (u, spells) => ['black', 'white'].every(s => spells.some(a => a.school === s && a.mp <= u.mp)),
    *use(b, u, cmd, spells) {
      const first = yield* b.chooseSpell(u, spells.filter(a => a.school !== 'blade')); if (!first) return null;
      const t1 = yield* b.chooseTargets(first.target, u); if (!t1) return null;
      const other = spells.filter(a => a.school === (first.school === 'black' ? 'white' : 'black')).map(a => ({ ...a, mp: 0 }));
      const second = yield* b.chooseSpell(u, other); if (!second) return null;
      const t2 = yield* b.chooseTargets(second.target, u); if (!t2) return null;
      u.mp -= Math.ceil(b.costOf(u, first) * (cmd.discount ?? 1)); b.hideMenu();
      yield* b.perform(u, first, t1);
      yield* b.perform(u, second, b.stillValid(second, t2));
      u.primed = null; return {};
    },
  },
  oath: {
    *use(b, u, cmd) { u.status.oath = 1; u.status.guard = 1; if (cmd.shelter) b.allies().forEach(h => { h.status.guard = Math.max(1, h.status.guard || 0); }); b.hideMenu(); yield* b.announce(`${u.name} swears to stand first.`, 'guard', u); return {}; },
    intercepts: u => !!u.status.oath,
    /** Hit back after taking a blow for someone. */
    counter: (u, cmd) => ({ name: 'Counter', target: 'enemy', fx: 'light', effects: [{ type: 'damage', stat: 'str', power: cmd.counter, element: 'light' }] }),
  },
  rewrite: {
    *use(b, u, cmd) {
      const t = yield* b.chooseTargets(cmd.target || 'enemy', u); if (!t) return null;
      b.hideMenu(); const e = t[0], struck = b.strikeLine(cmd.lines || 2);
      for (const x of t) { pushBack(x, cmd.push); if (!x.def.boss) x.act = { name: 'Hesitates', target: 'self', fx: null, effects: [] }; }
      yield* b.announce(struck ? `${u.name} strikes out ${struck} line${struck > 1 ? 's' : ''}!` : e.def.boss ? `${e.name} shrugs off the words, but slows.` : t.length > 1 ? 'They all forget what they were doing.' : `${e.name} forgets what it was doing.`, 'light', e);
      return {};
    },
  },
};
