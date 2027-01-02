// Puzzle rooms, as plain rules. The overworld plays them, and tests/check-data.mjs solves them.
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
// Two more, for inside the hill:
//   breath: every `every` steps the sleeper breathes, in (towards `in`) and then out. It carries everybody up to `pull` tiles, or until something
//           is in the way, and across the gullet. Whoever is over the gullet when it stops falls, and starts again.
//   grow:   sweets make the party small, or big again. Tiles with "only" let in one size. A weighplate needs somebody big. Small people get blown about, and big ones do not.
export const WAYS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const BACK = { up: 'down', down: 'up', left: 'right', right: 'left' };
/** Which way the n-th step brings a breath, if it does. */
export const breathAt = (m, n) => (m.breath && n % m.breath.every === 0 ? (n / m.breath.every % 2 ? m.breath.in : BACK[m.breath.in]) : null);
/**
 * Everywhere that can be got to from `from`. look: { wall(x, y, pressed), pit(x, y), only(x, y), exit(x, y) }; `pressed(flag)` tells which weighplates are down.
 * Returns `best`, the shortest walk to each tile, as letters, and `stuck`, a walk after which no exit can be reached any more, if there is one.
 */
export function walkDream(m, from, { wall, pit, only, exit }) {
  const plates = m.props.filter(p => p.type === 'weighplate'), sweet = (x, y) => m.props.find(p => (p.type === 'cake' || p.type === 'drops') && p.at[0] === x && p.at[1] === y), span = m.breath ? m.breath.every * 2 : 1;
  const seen = new Map(), before = new Map(), done = [], best = {}, first = [...from, 0, 1, 0].join(); let level = [[...from, 0, 1, 0, '', null]];
  while (level.length) {
    const next = [];
    for (const [x, y, t, big, down, path, was] of level) {
      const k = [x, y, t, big, down].join(); if (was) before.get(k)?.push(was) ?? before.set(k, [was]); if (seen.has(k)) continue; seen.set(k, path); best[`${x},${y}`] ??= path; if (path && exit(x, y)) { done.push(k); continue; }
      const shut = (f, size) => (a, b) => wall(a, b, g => plates.some((p, i) => p.flag === g && f >> i & 1)) || (only(a, b) && only(a, b) !== (size ? 'big' : 'small'));
      for (const [i, [dx, dy]] of SIDES.entries()) {
        let X = x + dx, Y = y + dy, B = big, D = down; if (pit(X, Y) || shut(D, B)(X, Y)) continue;
        const land = () => { const s = sweet(X, Y); if (s) B = s.type === 'cake' ? 1 : 0; plates.forEach((p, j) => { if (B && p.at[0] === X && p.at[1] === Y) D |= 1 << j; }); }; land();
        const T = t + 1, dir = breathAt(m, T); let fell = false;
        if (dir && !(m.grow && B) && !exit(X, Y)) { const [wx, wy] = WAYS[dir]; for (let n = 0; n < m.breath.pull && !shut(D, B)(X + wx, Y + wy); n++) { X += wx; Y += wy; if (!pit(X, Y)) land(); if (exit(X, Y)) break; } fell = pit(X, Y); }
        if (!fell) next.push([X, Y, T % span, B, D, path + 'ULRD'[i], k]); else before.get(first)?.push(k) ?? before.set(first, [k]);
      }
    }
    level = next; if (seen.size > 6e5) throw new Error('dream room too large to solve');
  }
  const out = new Set(done); for (const k of out) for (const p of before.get(k) || []) out.add(p);
  return { best, stuck: [...seen].find(([k]) => !out.has(k))?.[1] };
}
