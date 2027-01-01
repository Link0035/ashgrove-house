// Three kinds of puzzle room, as plain rules. The overworld plays them, and tests/check-data.mjs solves them.
//   echo:   your own steps come after you, `delay` steps late. Stones in the floor feel your weight, and the echo's. A gate with
//           "hold": [stones] and a "flag" is open while its stone is pressed, and for good once somebody has gone through. A gate with
//           two stones opens for good as soon as both are pressed at the same moment.
//   stones: every stepping stone sinks as soon as it is left. Once all of them have been used, they come back to stay and `flag` is set.
//   stand:  the whole party has to stand on all of a door's marks at once. `fifth` is a condition: while it holds, there is one person too many.
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const SIDES = [[0, -1], [-1, 0], [1, 0], [0, 1]];
/** Gates that these weights hold open right now. */
export const heldGates = (m, spots) => m.props.filter(p => p.hold && p.hold.every(h => spots.some(s => same(s, h))));
export const isStone = (m, x, y) => m.rows[y]?.[x] === '&';
export const stonesOf = m => m.rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === '&' ? [[x, y]] : [])));
/** Which doors the people on these tiles satisfy. */
export const stoodOn = (m, spots) => m.stand.filter(d => d.at.every(a => spots.some(s => same(s, a))));

/** Every tile that can be walked to in an echo room, starting from `from`, with gates opened the proper way. free(x, y) knows about walls. */
export function walkEcho(m, from, free) {
  const gates = m.props.filter(p => p.hold), marks = [...new Map(gates.flatMap(g => g.hold).map(h => [h.join(), h])).values()], n = m.echo.delay, been = new Set(), seen = new Set(), best = {};
  const at = (x, y) => marks.findIndex(h => h[0] === x && h[1] === y) + 1, gateAt = (x, y) => gates.findIndex(g => g.at[0] === x && g.at[1] === y);
  /** best: for every gate, the shortest walk that gets it open. */
  let level = [[...from, '0'.repeat(n), 0, '']];            // x, y, what was underfoot on the last n steps, which gates are open
  while (level.length) {
    const next = [];
    for (const [x, y, past, open, path] of level) {
      const spots = [at(x, y), +past[0]].filter(Boolean).map(i => marks[i - 1]); let now = open;
      let held = 0; gates.forEach((g, i) => { if (!(now >> i & 1) && g.hold.every(h => spots.some(s => same(s, h)))) { if (g.hold.length > 1) { now |= 1 << i; best[g.flag] ??= path; } else held |= 1 << i; } });
      const k = [x, y, past, now].join(); if (seen.has(k)) continue; seen.add(k); been.add(`${x},${y}`);
      for (const [dx, dy] of SIDES) { const X = x + dx, Y = y + dy, g = gateAt(X, Y); if (free(X, Y) && (g < 0 || (now | held) >> g & 1)) { const then = g < 0 ? now : now | 1 << g; if (then !== now) best[gates[g].flag] ??= path + 'ULRD'[SIDES.findIndex(s => s[0] === dx && s[1] === dy)]; next.push([X, Y, past.slice(1) + at(x, y), then, path + 'ULRD'[SIDES.findIndex(s => s[0] === dx && s[1] === dy)]]); } }
    }
    level = next; if (seen.size > 4e5) throw new Error('echo room too large to solve');
  }
  return { been, best };
}
/** An order in which every stone can be used, starting next to `from`'s side of the water, or null. */
export function walkStones(m, starts) {
  const all = stonesOf(m), key = a => a.join(), set = new Set(all.map(key)); let tries = 0;
  const near = a => SIDES.map(([x, y]) => [a[0] + x, a[1] + y]).filter(b => set.has(key(b)));
  const go = (a, used, path) => {
    if (path.length === all.length) return path; if (++tries > 3e5) return null;
    const opts = near(a).filter(b => !used.has(key(b))).map(b => [near(b).filter(c => !used.has(key(c))).length, b]).sort((p, q) => p[0] - q[0]);
    for (const [, b] of opts) { used.add(key(b)); const r = go(b, used, [...path, b]); if (r) return r; used.delete(key(b)); }
    return null;
  };
  for (const s of starts) { const r = go(s, new Set([key(s)]), [s]); if (r) return r; }
  return null;
}
/** A walk after which `n` people in a row cover all of a door's marks, or null. The last n tiles of it are where they end up. */
export function walkStand(at, n, free) {
  const go = path => {
    if (path.length === n) return at.every(a => path.some(s => same(s, a))) ? path : null;
    const left = at.filter(a => !path.some(s => same(s, a))).length; if (left > n - path.length) return null;
    for (const [x, y] of SIDES) { const b = [path.at(-1)[0] + x, path.at(-1)[1] + y]; if (free(...b)) { const r = go([...path, b]); if (r) return r; } }
    return null;
  };
  for (const a of at) { const r = go([a]); if (r) return r; } return null;
}
