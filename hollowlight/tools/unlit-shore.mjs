// The Unlit Shore: a third continent south of the old map, where no lamp was ever lit. It exists for training:
// seven hunting grounds, each with its own ground tile, so the floor tells you what lives there.
// tools/build-world.mjs adds these rows below the two older continents, which stay exactly as they are.
export const SOUTH = 128;
// id, middle (x, y counted from the first new row), ground letter
export const GROUNDS = [
  ['last_light', 262, 24, 'a'], ['camp_ash', 200, 36, 'a'], ['camp_pale', 128, 52, 'b'], ['camp_ribs', 332, 40, 'j'], ['camp_scorch', 402, 66, 'E'],
  ['camp_mere', 158, 92, 'M'], ['camp_night', 326, 96, 'D'], ['camp_heart', 244, 74, 'H'],
];
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function growSouth(W, { fbm, hash }, top) {
  const H = SOUTH, g = [], land = [], zone = [], gap = [];
  const ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H, next = (x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(p => ok(...p));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, Y = y + top, wx = x + fbm(x, Y, 42, 2000) * 30, wy = y + fbm(x, Y, 42, 2100) * 24;
    const d = Math.hypot((wx - 264) / 196, (wy - 62) / 50), coast = 1 - d + fbm(x, Y, 34, 2200) * .42 + fbm(x, Y, 11, 2240, 3) * .14;
    land[i] = coast - (1 - smooth(4, 15, Math.min(y, H - 1 - y, x - 20, W - 20 - x))) * 2 > .12;
    // the nearest two grounds, seen through a wobble, so borders wander
    const zx = x + fbm(x, Y, 24, 2300) * 17 + fbm(x, Y, 8, 2340, 2) * 5, zy = y + fbm(x, Y, 24, 2400) * 14 + fbm(x, Y, 8, 2440, 2) * 4;
    const near = GROUNDS.map(([, a, b, c], k) => [Math.hypot(zx - a, (zy - b) * 1.25) * (k === 7 ? 1.25 : 1), k, c]).sort((p, q) => p[0] - q[0]), other = near.find(n => n[2] !== near[0][2]);
    zone[i] = near[0][1]; gap[i] = other[0] - near[0][0];
  }
  // one continent: small scraps of land sink, small puddles dry
  const part = (test, min) => { const seen = new Uint8Array(W * H); for (let s = 0; s < W * H; s++) if (!seen[s] && test(s)) { const q = [s]; seen[s] = 1; for (let k = 0; k < q.length; k++) for (const [a, b] of next(q[k] % W, q[k] / W | 0)) { const j = b * W + a; if (!seen[j] && test(j)) { seen[j] = 1; q.push(j); } } if (q.length < min) q.forEach(j => { land[j] = !land[j]; }); } };
  part(i => land[i], 400); part(i => !land[i], 80);
  const far = (from) => { const d = new Int16Array(W * H).fill(999), q = []; for (let i = 0; i < W * H; i++) if (from(i)) { d[i] = 0; q.push(i); } for (let k = 0; k < q.length; k++) for (const [a, b] of next(q[k] % W, q[k] / W | 0)) { const j = b * W + a; if (d[j] > d[q[k]] + 1) { d[j] = d[q[k]] + 1; q.push(j); } } return d; };
  const toLand = far(i => land[i]), toSea = far(i => !land[i]);
  for (let y = 0; y < H; y++) { g[y] = []; for (let x = 0; x < W; x++) {
    const i = y * W + x, Y = y + top, c = GROUNDS[zone[i]][3], clump = fbm(x, Y, 9, 2500, 3) * .7 + fbm(x, Y, 26, 2550, 2) * .6, fine = hash(x, Y, 21), pool = fbm(x, Y, 11, 2600, 3), heart = c === 'H' || gap[i] < 0;
    if (!land[i]) { g[y][x] = toLand[i] > 4 + fbm(x, Y, 20, 820, 3) * 4 ? 'd' : '~'; continue; }
    // black glass ridges stand along most borders; round the heart there are only a few ways in
    const ridge = gap[i] < (c === 'H' ? 7 : 4.5) + fbm(x, Y, 7, 2650, 2) * 3 && toSea[i] > 2 && fbm(x, Y, 19, 2700, 2) > (c === 'H' ? -.34 : .02);
    g[y][x] = ridge || fbm(x, Y, 15, 2750, 3) > .5 && toSea[i] > 3 && !heart ? 'O'
      : c === 'a' ? (clump > .34 && fine > .35 ? 't' : 'a') : c === 'b' ? (clump > -.04 ? 'c' : 'b') : c === 'E' ? (pool > .3 ? 'L' : 'E') : c === 'M' ? (pool > .2 ? 'K' : 'M') : c === 'D' ? (pool > .42 ? 'K' : 'D') : c;
  } }
  // each place gets a clearing on the nearest dry ground of its own kind
  const places = {};
  for (const [id, a, b, c] of GROUNDS) {
    let best = 1e9, at; for (let y = 6; y < H - 6; y++) for (let x = 6; x < W - 6; x++) { const i = y * W + x, d = Math.hypot(x - a, y - b); if (d < best && land[i] && toSea[i] > 5 && GROUNDS[zone[i]][3] === c) { best = d; at = [x, y]; } }
    if (best > 25) throw new Error(`No room for ${id}`); places[id] = at[1] * W + at[0];
    for (let v = -4; v <= 5; v++) for (let u = -5; u <= 5; u++) if (u * u + v * v < 19 + hash(at[0] + u, at[1] + v, 22) * 12) g[at[1] + v][at[0] + u] = c;
  }
  // every camp can be walked to from the town: a way is cut through whatever stands between
  const cost = c => '~d'.includes(c) ? 0 : 'LK'.includes(c) ? 14 : c === 'O' ? 9 : 'tc'.includes(c) ? 1.6 : 1, home = places.last_light + W;
  for (const [id, , , c] of GROUNDS.slice(1)) {
    const best = new Float32Array(W * H).fill(1e9), prev = new Int32Array(W * H).fill(-1), bucket = [[home]], to = places[id] + W; best[home] = 0;
    for (let k = 0; k < bucket.length; k++) for (const i of bucket[k] || []) if ((best[i] * 2 | 0) === k) for (const [x, y] of next(i % W, i / W | 0)) { const c0 = cost(g[y][x]), s = c0 && c0 + hash(x, y, 23) * .4, j = y * W + x; if (s && best[i] + s < best[j] - 1e-3) { best[j] = best[i] + s; prev[j] = i; (bucket[best[j] * 2 | 0] ||= []).push(j); } }
    if (best[to] > 1e8) throw new Error(`${id} cannot be walked to`);
    for (let i = to; i >= 0; i = prev[i]) for (const [x, y] of [[i % W, i / W | 0], ...next(i % W, i / W | 0)]) if ('LKO'.includes(g[y][x])) g[y][x] = GROUNDS[zone[y * W + x]][3];
  }
  const size = land.filter(Boolean).length;
  return { rows: g.map(r => r.join('')), places: Object.fromEntries(Object.entries(places).map(([k, i]) => [k, [i % W, (i / W | 0) + top]])), size };
}
