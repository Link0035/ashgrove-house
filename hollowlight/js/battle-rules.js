// Battle rules with no drawing, sound or input: turn order, damage, statuses.
//
// Turn order: every unit has a countdown `ct`. The lowest acts next, then waits
// TURN / speed again, scaled by the "delay" of what it did. That makes the order
// predictable, so the UI can show it and players can plan around it.
import { itemDef } from './party.js';

const TURN = 1000, WEAK = 1.6, RESIST = .5;
export const alive = list => list.filter(u => u.hp > 0);
export const turnLength = u => TURN / Math.max(1, u.stats.spd);

/** Random but speed-weighted opening order. */
export const rollStart = u => { u.ct = turnLength(u) * (.45 + Math.random() * .45); };
/** Move time forward to the next unit and return it. */
export function nextUnit(units) {
  const u = alive(units).reduce((a, b) => (b.ct < a.ct ? b : a));
  const t = u.ct; alive(units).forEach(x => { x.ct -= t; });
  return u;
}
export const endTurn = (u, delay = 1) => { u.ct = turnLength(u) * delay; };
export const pushBack = (u, turns) => { u.ct += turnLength(u) * turns * (u.def?.boss ? .5 : 1); };
/** Bring a unit's next turn closer. */
export const pullForward = (u, turns) => { u.ct = Math.max(0, u.ct - turnLength(u) * turns); };

/** The next `n` turns, starting with `active`, if its action takes `delay`. */
export function forecast(units, active, delay, n) {
  const sim = alive(units).map(u => ({ u, ct: u === active ? 0 : u.ct, first: u === active })), out = [];
  if (!sim.length) return out;
  while (out.length < n) {
    const s = sim.reduce((a, b) => (b.ct < a.ct ? b : a)), t = s.ct;
    sim.forEach(x => { x.ct -= t; }); out.push(s.u);
    s.ct = turnLength(s.u) * (s.first ? delay : 1); s.first = false;
  }
  return out;
}

// ---- what a unit is weak to, resists and is immune to ----
const gear = u => (u.hero ? Object.values(u.hero.equipment).filter(Boolean).map(itemDef) : []);
const traits = (u, k) => (u.hero ? gear(u).flatMap(g => g[k] || []) : u.phase?.[k] || u.def[k] || []);
export const attackElement = u => gear(u).find(g => g.element)?.element || 'none';

/** Damage of one effect. power: extra multiplier from the attacker's passive. */
export function damage(u, t, e, power = 1) {
  const block = e.stat === 'str' ? t.stats.def : t.stats.res;
  let n = u.stats[e.stat] * e.power / 10 * (.92 + Math.random() * .16) * power - block * .5, tag = '';
  if (traits(t, 'weak').includes(e.element)) { n *= WEAK; tag = 'Weak!'; }
  if (traits(t, 'resist').includes(e.element)) { n *= RESIST; tag = 'Resist'; }
  if (t.status.guard) n *= .5;
  return { n: Math.max(1, Math.round(n)), tag };
}
/** Statuses last `turns` of the target's own turns. Returns false if it did not take. */
export function inflict(t, e) {
  if (Math.random() >= (e.chance ?? 1) || traits(t, 'immune').includes(e.status)) return false;
  t.status[e.status] = e.turns || 1; return true;
}
/** Count statuses down as a unit's turn begins. Returns the poison damage it takes. */
export function tickStatuses(u) {
  const hurt = u.status.poison ? Math.max(1, Math.round(u.stats.hp * .06)) : 0;
  for (const k of Object.keys(u.status)) if (--u.status[k] <= 0) delete u.status[k];
  return hurt;
}

// ---- enemy decisions ----
export const actionsOf = e => e.phase?.actions || e.def.actions;
/** Enemies commit to their next action as soon as the last one ends, so Foresight can show it. */
export function plan(e, heroes) {
  const acts = actionsOf(e), pattern = e.phase ? e.phase.pattern : e.def.pattern;
  if (pattern) e.act = acts[pattern[e.beat++ % pattern.length]];
  else { let r = Math.random() * acts.reduce((s, a) => s + (a.weight || 1), 0); e.act = acts.find(a => (r -= a.weight || 1) < 0) || acts[0]; }
  retarget(e, heroes);
}
export function retarget(e, heroes) { const l = alive(heroes); if (!e.aim || e.aim.hp <= 0) e.aim = null; if (!e.aim && l.length) e.aim = l[Math.floor(Math.random() * l.length)]; }
/** A boss with a form still to come that cannot be fought never falls to a blow. */
export const lastStand = e => !!e.def.phases?.slice(e.def.phases.indexOf(e.phase) + 1).some(p => p.mend);
/** Boss phases: returns the new phase if HP has crossed the line. */
export function nextPhase(e) {
  const list = e.def.phases; if (!list || e.hp <= 0) return null;
  const i = list.indexOf(e.phase);
  if (i >= 0 && (i === list.length - 1 || e.hp > e.def.stats.hp * e.phase.until)) return null;
  e.phase = list[i + 1]; e.beat = 0; e.stats = { ...e.def.stats, ...e.phase.stats };
  return e.phase;
}
