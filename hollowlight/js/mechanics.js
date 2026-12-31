// Class mechanics. A character picks one with "mechanic" in characters.json.
// Every hook is optional; `u` is the acting battle unit, `b` the battle.
export const MECHANICS = {
  momentum: {
    name: 'Momentum', desc: 'Each attack in a row hits 20% harder, up to three. Doing anything else resets it.',
    power: u => 1 + .2 * (u.momentum || 0),
    after(u, act) { u.momentum = act.offensive ? Math.min(3, (u.momentum || 0) + 1) : 0; },
    pips: u => u.momentum || 0,
  },
  dualcast: {
    name: 'Dualcast', desc: 'Casting black magic makes the next white spell free, and the other way round.',
    cost: (u, a) => ((u.primed === 'white' && a.school === 'white') || (u.primed === 'black' && a.school === 'black') ? 0 : a.mp),
    after(u, act) { if (act.school === 'black' || act.school === 'white') u.primed = act.free ? null : act.school === 'black' ? 'white' : 'black'; },
    badge: u => u.primed && `Free ${u.primed}`,
  },
  cover: {
    name: 'Cover', desc: 'Steps in front of an ally below a third of their HP and takes the hit instead.',
    /** Return true to take a single-target hit aimed at `target`. */
    intercepts: (u, target) => u.cover || target.hp < target.stats.hp / 3,
    badge: u => u.cover && 'Oathguard',
  },
  foresight: {
    name: 'Foresight', desc: 'While the Sage stands, the party sees what every enemy will do this round, and to whom.',
    reveals: true,
  },
};
