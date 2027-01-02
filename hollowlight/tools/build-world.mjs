// node tools/build-world.mjs : grows the world map from geography and writes data/maps/world.json.
//   plates -> elevation -> climate -> rivers -> biomes -> places -> roads
// Steps are below in that order. Everything follows from SEED; try others with --search.
// The land is 512x256 tiles, twice the area of FFVI's overworld.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { growSouth } from './unlit-shore.mjs';
const SEED = 107;
const DATA = fileURLToPath(new URL('../data/maps/', import.meta.url)), W = 512, H = 256, N = W * H;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const idx = (x, y) => y * W + x, inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const DIR4 = [[0, 1], [1, 0], [0, -1], [-1, 0]];

function makeNoise(seed) {
  const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s + seed * 1013, 974711); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const f = t => t * t * (3 - 2 * t);
  const noise = (x, y, size, s) => { x /= size; y /= size; const i = Math.floor(x), j = Math.floor(y), u = f(x - i), v = f(y - j); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
  /** Fractal noise, -1 to 1. */
  const fbm = (x, y, size, s, oct = 5) => { let n = 0, a = .5, sum = 0; for (let o = 0; o < oct; o++) { n += a * noise(x, y, size, s + o * 17); sum += a; a *= .5; size /= 2.03; } return n / sum * 2 - 1; };
  return { hash, fbm };
}

// 1. PLATES. Six rigid pieces of crust. Each drifts (vx, vy) and turns (spin), so along one boundary the
// same two plates can collide at one end and slide or part at the other.
const PLATES = [
  { id: 'west', x: 52, y: 128, vx: 1, vy: .1, spin: -.004 },
  { id: 'middle', x: 132, y: 122, vx: 0, vy: 0, spin: .004 },
  { id: 'east', x: 212, y: 134, vx: -1, vy: -.1, spin: -.003 },
  { id: 'north', x: 336, y: 74, vx: 1.1, vy: -.5, spin: .003 },
  { id: 'far', x: 458, y: 100, vx: -.3, vy: -.2, spin: -.004 },
  { id: 'south', x: 352, y: 214, vx: .5, vy: 1.1, spin: 0 },
];
function raiseLand({ fbm }, plates) {
  const elev = new Float32Array(N), ridge = new Float32Array(N), plate = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // domain warping: look the plates up at a displaced point, so no border or coast is a smooth curve
    const wx = x + fbm(x, y, 70, 100) * 58 + fbm(x, y, 17, 140, 3) * 11, wy = y + fbm(x, y, 70, 200) * 58 + fbm(x, y, 17, 240, 3) * 11;
    let a = null, b = null, da = 1e9, db = 1e9;
    for (const p of plates) { const d = Math.hypot(wx - p.x, wy - p.y); if (d < da) { b = a; db = da; a = p; da = d; } else if (d < db) { b = p; db = d; } }
    const gap = (db * db - da * da) / (2 * Math.hypot(a.x - b.x, a.y - b.y));                       // distance to the plate boundary
    const nx = (b.x - a.x) / Math.hypot(a.x - b.x, a.y - b.y), ny = (b.y - a.y) / Math.hypot(a.x - b.x, a.y - b.y);
    const vel = p => [p.vx - p.spin * (wy - p.y), p.vy + p.spin * (wx - p.x)], [ax, ay] = vel(a), [bx, by] = vel(b);
    const push = (ax - bx) * nx + (ay - by) * ny;                                                     // > 0 colliding, < 0 parting
    let h = .25 + fbm(x, y, 50, 300) * .62 + fbm(x, y, 15, 340, 4) * .2;
    const rim = Math.min(wx, W - wx, wy, H - wy), edge = Math.min(x, W - 1 - x, y, H - 1 - y); h -= (1 - smooth(0, 44, rim)) * .95 + (1 - smooth(5, 16, edge + fbm(x, y, 21, 900, 4) * 16)) * 3;    // open ocean around the edge
    if (push > 0) { const fold = Math.exp(-((gap / (5 + push * 3.2)) ** 2)) * Math.min(1.4, push); ridge[idx(x, y)] = fold; h += fold * (.72 + .3 * fbm(x, y, 9, 400, 3)); } else {
      h += push * .95 * Math.exp(-((gap / 25) ** 2));                                                // a rift floods and becomes a sea
      if (gap < 9) h += Math.max(0, fbm(x, y, 11, 500, 3) - .18) * 1.9;                               // volcanoes along it become islands
    }
    elev[idx(x, y)] = h; plate[idx(x, y)] = plates.indexOf(a);
  }
  return { elev, ridge, plate };
}

/** Distance in steps from every tile where from(i) holds. */
function distance(from, max = 999) {
  const d = new Int16Array(N).fill(max), q = new Int32Array(N); let n = 0;
  for (let i = 0; i < N; i++) if (from(i)) { d[i] = 0; q[n++] = i; }
  for (let k = 0; k < n; k++) { const i = q[k], x = i % W, y = (i - x) / W; for (const [dx, dy] of DIR4) if (inside(x + dx, y + dy)) { const j = idx(x + dx, y + dy); if (d[j] > d[i] + 1) { d[j] = d[i] + 1; q[n++] = j; } } }
  return d;
}

// 2. CLIMATE. Wind blows west to east. Air fills over the sea, rains as it is pushed up a slope,
// and arrives dry on the far side: forests in front of a range, desert behind it.
function rainfall({ fbm }, elev) {
  const rain = new Float32Array(N);
  for (let y = 0; y < H; y++) {
    let air = 1;
    for (let x = 0; x < W; x++) {
      const i = idx(x, y), h = elev[i];
      if (h < 0) { air += (1 - air) * .05; rain[i] = air; continue; }
      const climb = Math.max(0, h - (x > 1 ? Math.max(0, elev[i - 2]) : 0)), fall = air * (.006 + climb * .3) * (1 + smooth(.5, .9, h) * .8);
      air = Math.min(1, air - fall + (1 - air) * .017); rain[i] = clamp(air * .62 + fall * 9);
    }
  }
  let cur = rain;                                              // winds are not ruler-straight, so blur across rows
  for (let pass = 0; pass < 3; pass++) { const out = new Float32Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let k = -4; k <= 4; k++) { const a = pass % 2 ? x + k : x, b = pass % 2 ? y : y + k; if (inside(a, b)) { s += cur[idx(a, b)]; n++; } } out[idx(x, y)] = s / n; } cur = out; }
  return cur.map((v, i) => clamp(v + fbm(i % W, i / W | 0, 24, 600, 4) * .16));
}

// 3. RIVERS. Every tile learns which neighbour leads downhill to the sea (flooding upward from the coast, lowest
// ground first, so there are no dead ends). Springs high in the ranges then follow those arrows down.
function drainage({ hash, fbm }, elev, sea) {
  const next = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [];
  const push = (k, i) => { let c = heap.length; heap.push([k, i]); while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { let m = c; for (const k of [2 * c + 1, 2 * c + 2]) if (k < heap.length && heap[k][0] < heap[m][0]) m = k; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
  for (let i = 0; i < N; i++) if (sea[i]) { done[i] = 1; const x = i % W, y = i / W | 0; if (DIR4.some(([dx, dy]) => inside(x + dx, y + dy) && !sea[idx(x + dx, y + dy)])) push(0, i); }
  while (heap.length) {
    const [k, i] = pop(), x = i % W, y = i / W | 0;
    for (const [dx, dy] of DIR4) if (inside(x + dx, y + dy)) { const j = idx(x + dx, y + dy); if (done[j]) continue; done[j] = 1; next[j] = i; push(Math.max(k + .002, elev[j] + fbm(x, y, 13, 700, 3) * .3 + hash(x, y, 701) * .12), j); }
  }
  return next;
}

function flood(starts, ok) { const seen = new Uint8Array(N), q = []; for (const s of starts) if (ok(s)) { seen[s] = 1; q.push(s); } for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W, y = i / W | 0; for (const [dx, dy] of DIR4) if (inside(x + dx, y + dy)) { const j = idx(x + dx, y + dy); if (!seen[j] && ok(j)) { seen[j] = 1; q.push(j); } } } seen.count = q.length; return seen; }

const SOLID = '~dw^!';
export function build(seed) {
  const noise = makeNoise(seed), { hash, fbm } = noise, fail = why => ({ fail: why });
  const plates = PLATES.map((p, i) => ({ ...p, x: p.x + (hash(i, 1, 1) - .5) * 26, y: p.y + (hash(i, 2, 1) - .5) * 40 }));
  const { elev, ridge, plate } = raiseLand(noise, plates);
  // specks of land and puddles are noise, not geography
  const speck = (test, min) => { const seen = new Uint8Array(N); for (let i = 0; i < N; i++) if (!seen[i] && test(i)) { const q = [i]; seen[i] = 1; for (let k = 0; k < q.length; k++) { const x = q[k] % W, y = q[k] / W | 0; for (const [dx, dy] of DIR4) if (inside(x + dx, y + dy)) { const j = idx(x + dx, y + dy); if (!seen[j] && test(j)) { seen[j] = 1; q.push(j); } } } if (q.length < min) for (const j of q) elev[j] = test === isLand ? -.05 : .02; } };
  const isLand = i => elev[i] >= 0, isSea = i => elev[i] < 0; speck(isLand, 14); speck(isSea, 40);
  // inland seas stay as lakes; the ocean is what joins the map's corner
  const ocean = flood([0], isSea), sea = new Uint8Array(N); for (let i = 0; i < N; i++) sea[i] = ocean[i];
  const rain = rainfall(noise, elev), next = drainage(noise, elev, sea);
  const toSea = distance(isSea), toLand = distance(isLand, 99);
  const crest = new Uint8Array(N), rock = i => isLand(i) && (crest[i] || ridge[i] > .5 && elev[i] > .62 || elev[i] > .86);

  // springs: spaced out along the ranges, plus the two ends of each range on the home continent
  const flow = new Uint16Array(N), springs = [], barrier = new Uint8Array(N);
  const trace = (i, wall) => { let n = 0; for (; i >= 0 && !sea[i]; i = next[i]) { flow[i]++; if (wall) barrier[i] = wall; n++; } return n; };
  const order = []; for (let i = 0; i < N; i++) if (rock(i) && rain[i] > .3) order.push(i);
  order.sort((a, b) => hash(a, 3, 9) - hash(b, 3, 9));
  for (const i of order) { const x = i % W, y = i / W | 0; if (springs.length < 26 && springs.every(s => Math.hypot(s % W - x, (s / W | 0) - y) > 26)) { springs.push(i); trace(i); } }
  for (const [a, b, wall] of [[0, 1, 1], [1, 2, 2]]) {
    const line = []; for (let i = 0; i < N; i++) if (rock(i) && ridge[i] > .5 && (plate[i] === a || plate[i] === b)) { const x = i % W, y = i / W | 0; if (DIR4.some(([dx, dy]) => { const p = plate[idx(x + dx, y + dy)]; return p !== plate[i] && (p === a || p === b); })) line.push(i); }
    if (line.length < 40) return fail(`range ${wall} too short`);
    // a range is unbroken along its boundary between those two ends
    const top = line[0] / W | 0, bottom = line[line.length - 1] / W | 0;
    for (let i = top * W; i < (bottom + 1) * W; i++) if (plate[i] === a || plate[i] === b) { const x = i % W, y = i / W | 0; if (DIR4.some(([dx, dy]) => inside(x + dx, y + dy) && plate[idx(x + dx, y + dy)] === a + b - plate[i])) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (inside(x + u, y + v)) crest[idx(x + u, y + v)] = 1; }
    trace(line[0], wall); trace(line[line.length - 1], wall);
  }

  // 4. BIOMES from height, rainfall and temperature (colder to the north and higher up)
  const g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => {
    const i = idx(x, y), h = elev[i], wet = rain[i], temp = clamp((y + 6) / 110 + fbm(x, y, 44, 800, 4) * .34 - Math.max(0, h - .5) * .5), clump = fbm(x, y, 9, 810, 3) * .7 + fbm(x, y, 28, 815, 2) * .6, fine = hash(x, y, 5);
    if (h < 0) return ocean[i] && toLand[i] > 4 + fbm(x, y, 20, 820, 3) * 4 ? 'd' : '~';
    const cold = temp < .36;
    if (rock(i)) return cold || elev[i] > 1.12 ? '!' : '^';
    if (toSea[i] <= (fbm(x, y, 12, 830, 3) > .05 ? 2 : 1) && !cold) return 's';
    if (h > .56 && ridge[i] > .3 || h > .74) return cold ? 'o' : 'n';
    if (cold) return wet + clump * .3 > .5 ? 'p' : 'o';
    if (wet < .27 + (temp - .5) * .1) return 'e';
    if (wet > .66 && h < .24 && temp > .5 && clump > -.05) return 'm';
    if (wet * .9 + clump * .55 > .62) return 'f';
    return fine > .95 ? '*' : clump < -.3 && fine > .5 ? ',' : '.';
  }));
  const get = i => g[i / W | 0][i % W], set = (i, c) => { g[i / W | 0][i % W] = c; };
  // rivers: one tile at the spring, wider where streams have joined; barrier rivers are at least two
  for (let i = 0; i < N; i++) if (flow[i] && !(rock(i) && !barrier[i])) { const x = i % W, y = i / W | 0, wide = flow[i] > 1 || barrier[i] ? (flow[i] > 2 ? 3 : 2) : 1; for (let b = 0; b < wide; b++) for (let a = 0; a < wide; a++) if (inside(x + a, y + b) && !'~d'.includes(g[y + b][x + a]) && (!a && !b || !'^!'.includes(g[y + b][x + a]))) { g[y + b][x + a] = rock(i) ? get(i) : 'w'; if (barrier[i]) barrier[idx(x + a, y + b)] ||= barrier[i]; } }

  // 5. PLACES. Each looks for the ground that suits it; the story needs three regions, split by range and river.
  const walk = i => !SOLID.includes(get(i)), ride = i => walk(i) || get(i) === 'w', reach = (s, ok) => flood([s], ok);
  const nearRiver = distance(i => get(i) === 'w', 99), nearWall = distance(i => barrier[i] && get(i) === 'w', 99), nearRock = distance(i => '^!'.includes(get(i)), 99), nearDesert = distance(i => get(i) === 'e', 99);
  const places = {}, near = (i, id) => Math.hypot(i % W - places[id] % W, (i / W | 0) - (places[id] / W | 0)), dx = (i, id) => i % W - places[id] % W, dy = (i, id) => (i / W | 0) - (places[id] / W | 0);
  const roomy = i => { const x = i % W, y = i / W | 0; let n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (inside(x + a, y + b) && walk(idx(x + a, y + b))) n++; return n >= 21; };
  const pick = (id, ok, score) => { let best = -1e9; places[id] = -1; for (let i = W * 6; i < N - W * 6; i++) { if (!walk(i) || !ok(i)) continue; const s = score(i) + hash(i, 4, id.length) * .5; if (s > best && roomy(i) && walk(i + W) && Object.keys(places).every(p => p === id || near(i, p) > 9)) { best = s; places[id] = i; } } return places[id] >= 0; };
  const home = i => plate[i] < 3, ideal = (v, want, k = 1) => -Math.abs(v - want) * k;
  if (!pick('wickhollow', i => plate[i] === 0 && nearWall[i] > 22 && toSea[i] > 4 && nearRiver[i] > 3 && nearRiver[i] < 14 && '.,*'.includes(get(i)), i => ideal(toSea[i], 9) - i % W * .15)) return fail('wickhollow');
  // without bridges, minor rivers already divide the west; the first bridge is the way out
  const doorstep = reach(places.wickhollow, walk), noWall = i => walk(i) || get(i) === 'w' && !barrier[i], west = reach(places.wickhollow, noWall);
  if (!pick('cinder_cave', i => west[i] && !doorstep[i] && nearRock[i] < 6 && near(i, 'wickhollow') > 24 && dy(i, 'wickhollow') < -8 && dx(i, 'wickhollow') > 6, i => ideal(near(i, 'wickhollow'), 48, .4))) return fail('cinder cave');
  if (!pick('fernreach', i => west[i] && !doorstep[i] && nearWall[i] < 22 && nearWall[i] > 3 && dx(i, 'wickhollow') > 14 && near(i, 'cinder_cave') > 24, i => ideal(nearWall[i], 7) + (get(i) === 'f' ? 2 : 0) + ideal(near(i, 'wickhollow'), 50, .15))) return fail('fernreach');
  if (!pick('fern_hollow', i => west[i] && 'f.,*'.includes(get(i)) && near(i, 'fernreach') > 11 && near(i, 'fernreach') < 40, i => ideal(near(i, 'fernreach'), 18, .4) + (get(i) === 'f' ? 4 : 0))) return fail('fern hollow');
  const wildWest = reach(places.fernreach, noWall), midland = i => !west[i] && home(i);
  if (!pick('saltmere', i => midland(i) && plate[i] === 1 && toSea[i] < 5 && toSea[i] > 1 && near(i, 'fernreach') < 120 && i / W > 48, i => ideal(near(i, 'fernreach'), 60, .2) + ideal(toSea[i], 3))) return fail('saltmere');
  const mid = reach(places.saltmere, noWall);
  if (!pick('lighthouse', i => mid[i] && toSea[i] < 3 && near(i, 'saltmere') > 9 && near(i, 'saltmere') < 30 && get(i) !== 'w', i => ideal(near(i, 'saltmere'), 15, .4))) return fail('lighthouse');
  if (!pick('emberholt', i => plate[i] === 2 && !west[i] && !mid[i] && nearRock[i] < 14 && near(i, 'saltmere') > 25, i => ideal(nearRock[i], 7) + ideal(near(i, 'saltmere'), 60, .15))) return fail('emberholt');
  const east = reach(places.emberholt, noWall);
  if (!pick('foundry', i => east[i] && nearRock[i] < 3 && near(i, 'emberholt') > 12 && near(i, 'emberholt') < 45 && dy(i, 'emberholt') < -3, i => ideal(near(i, 'emberholt'), 20, .4))) return fail('foundry');
  const bird = reach(places.wickhollow, ride), abroad = i => !bird[i] && i % W > 236;
  if (!pick('conclave', i => abroad(i) && '.,*fn'.includes(get(i)) && toSea[i] > 5, i => ideal(near(i, 'emberholt'), 80, .1))) return fail('conclave');
  if (!pick('oathkeep', i => abroad(i) && 'op'.includes(get(i)) && dx(i, 'emberholt') > 90 && near(i, 'conclave') > 60, i => ideal(nearRock[i], 6, .3))) return fail('oathkeep');
  if (!pick('library', i => abroad(i) && get(i) === 'e' && near(i, 'conclave') > 45, i => ideal(nearRock[i], 14, .2))) return fail('library');
  if (!pick('spire', i => abroad(i) && near(i, 'library') > 45 && near(i, 'conclave') > 60 && near(i, 'oathkeep') > 45 && nearRock[i] < 12, i => Math.min(toSea[i], 8) + i % W * .02 + (i / W | 0) * .03)) return fail('spire');
  for (const p of ['cinder_cave', 'fernreach', 'fern_hollow']) if (!bird[places[p]]) return fail(`${p} cut off`);
  if (!bird[places.saltmere] || !bird[places.emberholt] || !bird[places.foundry] || !bird[places.lighthouse]) return fail('home continent is not whole');

  // secrets: small islands, a valley with no pass and an isle in midstream
  const isles = []; { const seen = new Uint8Array(N); for (let i = 0; i < N; i++) if (!seen[i] && isLand(i)) { const part = flood([i], j => isLand(j)); let sx = 0, sy = 0; for (let j = 0; j < N; j++) if (part[j]) { seen[j] = 1; sx += j % W; sy += j / W | 0; } if (part.count > 22 && part.count < 900) isles.push([part.count, sx / part.count, sy / part.count, part]); } }
  const isle = id => { for (const [, cx, cy, part] of isles.splice(0)) { isles.push([0, cx, cy, part]); } let best = 1e9, at = -1; for (const [, cx, cy, part] of isles) if (!Object.values(places).some(p => part[p])) for (let i = 0; i < N; i++) if (part[i] && walk(i) && inside(i % W, (i / W | 0) + 1) && walk(i + W)) { const d = Math.hypot(i % W - cx, (i / W | 0) - cy) + (id === 'glass_isle' ? i / W | 0 : H - (i / W | 0)); if (d < best) { best = d; at = i; } } places[id] = at; return at >= 0; };
  if (!isle('glass_isle') || !isle('lone_isle')) return fail('islands');
  const disc = (i, r, fn) => { const cx = i % W, cy = i / W | 0; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .6 && inside(cx + x, cy + y)) fn(idx(cx + x, cy + y), Math.hypot(x, y)); };
  let deep = -1, bestDeep = 0; { const open = distance(i => !'^!'.includes(get(i)), 99); for (let i = 0; i < N; i++) if (home(i) && open[i] > bestDeep) { bestDeep = open[i]; deep = i; } } if (bestDeep < 6) return fail('no thick range for the valley');
  disc(deep, Math.min(5, Math.floor(bestDeep * .7) - 1), i => { const e = hash(i, 6, 6); set(i, e > .8 ? '*' : e > .6 ? ',' : '.'); barrier[i] = 0; }); places.sealed_valley = deep;
  disc(places.fern_hollow, 4, (i, r) => { if ('.,*'.includes(get(i)) && r < 3 + hash(i, 7, 7) * 2) set(i, 'f'); });
  let mid2 = -1, far = -1; for (let i = W * 8; i < N - W * 8; i++) if (get(i) === 'w' && barrier[i] && Object.values(places).every(p => p < 0 || Math.hypot(i % W - p % W, (i / W | 0) - (p / W | 0)) > 14) && nearRock[i] > 7 && toSea[i] > 8 && toSea[i] > far) { far = toSea[i]; mid2 = i; }
  if (mid2 < 0) return fail('reed isle'); disc(mid2, 4, i => { if (!'^!~d'.includes(get(i))) set(i, 'w'); }); disc(mid2, 2, (i, r) => set(i, r > 1.5 ? 's' : ',')); places.reed_isle = mid2;
  for (const [id, i] of Object.entries(places)) if (!id.includes('isle') && id !== 'sealed_valley') disc(i, 2, j => { if ('^fp!m'.includes(get(j)) && (id !== 'fern_hollow' || Math.abs(j - i) <= W + 1)) set(j, 'op!'.includes(get(j)) ? 'o' : '.'); });

  // 6. ROADS take the cheapest way, bridging minor rivers. Barrier rivers get a landing on each bank but no bridge.
  let bridges = 0;
  const road = (from, to, over = 0) => {
    const cost = i => { const c = get(i); return c === ':' || c === '=' ? .5 : c === 'w' ? (barrier[i] ? (over ? 6 : 0) : 14) : '~d^!'.includes(c) ? 0 : { n: 4, f: 2.2, p: 2.2, m: 3, s: 1.6 }[c] || 1.2; };
    const best = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), buckets = [[from]]; best[from] = 0;
    for (let k = 0; k < buckets.length; k++) for (const i of buckets[k] || []) { if (i === to) { k = 1e9; break; } if ((best[i] * 2 | 0) !== k) continue; const x = i % W, y = i / W | 0; for (const [ax, ay] of DIR4) if (inside(x + ax, y + ay)) { const j = idx(x + ax, y + ay), c = cost(j); if (!c) continue; const n = best[i] + c + hash(j, 8, 8) * .4; if (n < best[j] - 1e-4) { best[j] = n; prev[j] = i; (buckets[n * 2 | 0] ||= []).push(j); } } }
    if (best[to] > 1e8) return false;
    for (let i = to; i >= 0; i = prev[i]) if (get(i) === 'w') { if (!barrier[i]) { set(i, '='); bridges++; } } else if (get(i) !== '=') set(i, ':');
    return true;
  };
  const gate = id => places[id] + W;
  const roads = [['wickhollow', 'cinder_cave'], ['wickhollow', 'fernreach'], ['fernreach', 'fern_hollow'], ['fernreach', 'saltmere', 1], ['saltmere', 'lighthouse'], ['saltmere', 'emberholt', 1], ['emberholt', 'foundry']];
  for (const [a, b, over] of roads) if (!road(gate(a), gate(b), over)) return fail(`road ${a}-${b}`);
  for (const i of Object.values(places)) if ('^!f:=mp'.includes(get(i))) set(i, 'op!'.includes(get(i)) ? 'o' : '.');

  // the promise the story makes: what each way of travelling can reach
  const foot = reach(places.wickhollow, walk), wing = reach(places.wickhollow, ride);
  const want = { foot: ['cinder_cave', 'fernreach', 'fern_hollow'], bird: ['saltmere', 'lighthouse', 'emberholt', 'foundry', 'reed_isle'], air: ['conclave', 'oathkeep', 'library', 'spire', 'sealed_valley', 'glass_isle', 'lone_isle'] };
  for (const p of want.foot) if (!foot[places[p]]) return fail(`${p} not on foot`);
  for (const p of want.bird) if (foot[places[p]] || !wing[places[p]]) return fail(`${p} not by bird`);
  for (const p of want.air) if (wing[places[p]]) return fail(`${p} reachable by bird`);
  const count = {}; for (const r of g) for (const c of r) count[c] = (count[c] || 0) + 1;
  const main = reach(places.wickhollow, i => isLand(i)).count;
  return { elev, noise, rows: g.map(r => r.join('')), places, count, main, bridges, isles: isles.length };
}

// 6. THE FAR SIDE. The land across the sea is grown outwards from its old coast until it is nearly as large as the first
// continent: new ranges, weather, rivers and beaches by the rules above. Nothing west of WEST is touched.
const WEST = 258, FAR = 36000, TOWNS = { glassford: [442, 160], hearthmoor: [366, 33], dustwell: [338, 178], ring_stones: [300, 120], salt_cellar: [392, 214], star_cave: [486, 44], glassworks: [464, 154] };
// the lairs of the twelve great beasts, far from any road, on both continents
const LAIRS = { mossjaw: [62, 226], lady_thistle: [80, 45], toll_taker: [108, 150], salt_widow: [172, 25], kiln_heart: [178, 200], moonjaw: [246, 185], judge_nobody: [285, 72], winter_marshal: [458, 25], second_draft: [285, 228], verdigris: [480, 228], queen_glass: [490, 140], first_shadow: [439, 185] };
// Added after the map was finished: where, and the tiles of road that lead there (in the west from the river road at x = 124, in the east from Dustwell).
const LATER = { millrace: { at: [122, 134], road: [[122, 134], [122, 135], [123, 135]] }, mill: { at: [117, 122], road: [117, 118, 119, 120, 121, 122, 123].map(x => [x, 123]).concat([[117, 122]]) },
  low_harbour: { at: [358, 196], road: [[342, 180], [342, 181], [342, 182], [342, 183], [342, 184], [342, 185], [342, 186], [342, 187], [342, 188]].concat(Array.from({ length: 16 }, (_, i) => [343 + i, 188]), [189, 190, 191, 192, 193, 194, 195, 196, 197].map(y => [358, y])) },
  waxcombe: { at: [213, 152], road: [[213, 152], [184, 153], [185, 153], [186, 153], [187, 153], [188, 153], [189, 153], [190, 153], [191, 153], [192, 153], [193, 153], [194, 153], [195, 153], [196, 153], [197, 153], [198, 153], [199, 153], [200, 153], [201, 153], [202, 153], [203, 153], [204, 153], [205, 153], [206, 153], [207, 153], [208, 153], [209, 153], [210, 153], [211, 153], [212, 153], [213, 153]] },
  hive: { at: [229, 146], road: [[229, 146], [214, 153], [214, 152], [214, 151], [214, 150], [214, 149], [214, 148], [214, 147], [215, 147], [216, 147], [217, 147], [218, 147], [219, 147], [220, 147], [221, 147], [222, 147], [223, 147], [224, 147], [225, 147], [226, 147], [227, 147], [228, 147], [229, 147]] },
  softly: { at: [366, 66], road: [[366, 66], ...Array.from({ length: 11 }, (_, i) => [366 + i, 67])] }, sleeper: { at: [381, 59], road: [[381, 59], ...Array.from({ length: 16 }, (_, i) => [366 + i, 60]), ...[61, 62, 63, 64, 65, 66].map(y => [366, y])] },
  motley: { at: [463, 73], road: [[463, 73], [425, 82], [425, 81], [425, 80], [425, 79], [425, 78], [425, 77], [425, 76], [425, 75], [425, 74], [426, 74], [427, 74], [428, 74], [429, 74], [430, 74], [431, 74], [432, 74], [433, 74], [434, 74], [435, 74], [436, 74], [437, 74], [438, 74], [439, 74], [440, 74], [441, 74], [442, 74], [443, 74], [444, 74], [445, 74], [446, 74], [447, 74], [448, 74], [449, 74], [450, 74], [451, 74], [452, 74], [453, 74], [454, 74], [455, 74], [456, 74], [457, 74], [458, 74], [459, 74], [460, 74], [461, 74], [462, 74], [463, 74]] } };
const ROADS = [['dustwell', 'library'], ['dustwell', 'hearthmoor'], ['hearthmoor', 'oathkeep'], ['glassford', 'library'], ['library', 'spire'], ['glassford', 'glassworks']];
export function growEast(r, glooms = []) {
  const { hash, fbm } = r.noise, rows = r.rows.map(x => [...x]), get = i => rows[i / W | 0][i % W], set = (i, c) => { rows[i / W | 0][i % W] = c; }, sea = i => '~d'.includes(get(i)), east = i => i % W >= WEST;
  const conclave = flood([r.places.conclave], i => !sea(i)), main = flood([r.places.spire], i => !sea(i)), toMain = distance(i => main[i]), toOther = distance(i => !sea(i) && !main[i] && (!east(i) || conclave[i] || i === r.places.lone_isle || i === r.places.glass_isle)), old = Uint8Array.from({ length: N }, (_, i) => !sea(i));
  // how willing each tile of sea is to become land; take the best until the continent is big enough
  const want = new Float32Array(N).fill(-99), pool = [];
  for (let i = 0; i < N; i++) if (sea(i) && east(i)) {
    const x = i % W, y = i / W | 0, rim = Math.min(x - WEST, W - 1 - x, y, H - 1 - y); if (rim < 9 || toOther[i] < 7) continue;
    want[i] = -toMain[i] * .016 + fbm(x, y, 46, 1000) * .9 + fbm(x, y, 13, 1040, 4) * .28 - (1 - smooth(9, 26, rim)) * .7 - (1 - smooth(7, 15, toOther[i])) * .6; pool.push(want[i]);
  }
  pool.sort((a, b) => b - a); const line = pool[FAR - main.count], fresh = new Uint8Array(N); for (let i = 0; i < N; i++) if (want[i] > line) fresh[i] = 1;
  // drop new specks and fill new puddles
  const part = (test, min, then) => { const seen = new Uint8Array(N); for (let i = 0; i < N; i++) if (east(i) && !seen[i] && test(i)) { const f = flood([i], j => east(j) && test(j)); let touched = false; for (let j = 0; j < N; j++) if (f[j]) { seen[j] = 1; if (old[j]) touched = true; } if (f.count < min && !touched) for (let j = 0; j < N; j++) if (f[j]) then(j); } };
  const land = i => old[i] || fresh[i]; part(land, 40, i => { fresh[i] = 0; }); part(i => !land(i), 60, i => { fresh[i] = 1; });
  // height of the new ground: low at the coast, with folded ranges inland
  const elev = r.elev.slice(), toSea = distance(i => !land(i)), fold = i => { const x = i % W, y = i / W | 0; return 1 - Math.abs(fbm(x, y, 74, 1100, 3)) * 5; }, ridge = new Float32Array(N);
  for (let i = 0; i < N; i++) if (fresh[i]) { const x = i % W, y = i / W | 0; ridge[i] = Math.max(0, fold(i)) * smooth(3, 9, toSea[i]) * smooth(-.42, -.05, fbm(x, y, 40, 1150, 2)); elev[i] = .04 + Math.min(toSea[i], 14) * .018 + fbm(x, y, 22, 1200) * .12 + ridge[i] * .75; if (elev[i] <= 0) elev[i] = .02; } else if (!land(i)) elev[i] = Math.min(elev[i], -.02); else elev[i] = Math.max(.01, elev[i]);
  const water = Uint8Array.from({ length: N }, (_, i) => !land(i)), rain = rainfall(r.noise, elev), next = drainage(r.noise, elev, water), toLand = distance(land, 99);
  const beach = i => get(i) === 's' && old[i] && main[i] && toSea[i] > 3, rock = i => fresh[i] && ridge[i] > .62 && elev[i] > .6;
  for (let i = 0; i < N; i++) {
    const x = i % W, y = i / W | 0; if (!east(i)) continue;
    if (!land(i)) { if (x > WEST + 6) set(i, toLand[i] > 4 + fbm(x, y, 20, 820, 3) * 4 ? 'd' : '~'); continue; }
    if (!fresh[i] && !beach(i)) continue;
    const h = elev[i], wet = rain[i], temp = clamp((y + 6) / 110 + fbm(x, y, 44, 800, 4) * .34 - Math.max(0, h - .5) * .5), cold = temp < .36, clump = fbm(x, y, 9, 810, 3) * .7 + fbm(x, y, 28, 815, 2) * .6, fine = hash(x, y, 5), dry = fbm(x, y, 60, 1300, 3) - .16 > 0 && y > 90;
    set(i, rock(i) ? (cold ? '!' : '^') : toSea[i] <= (fbm(x, y, 12, 830, 3) > .05 ? 2 : 1) && !cold ? 's' : ridge[i] > .42 ? (cold ? 'o' : 'n') : cold ? (wet + clump * .3 > .5 ? 'p' : 'o') : dry ? 'e' : wet > .66 && h < .24 && temp > .5 && clump > .05 ? 'm' : wet * .9 + clump * .55 > .62 ? 'f' : fine > .95 ? '*' : clump < -.3 && fine > .5 ? ',' : '.');
  }
  // rivers: old ones carry on from the old shore to the new one, and new springs rise in the new ranges
  const springs = [], run = i => { let n = 0; for (; i >= 0 && land(i); i = next[i]) { n++; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const j = i + b * W + a; if (land(j) && !'^!G'.includes(get(j)) && Object.values(r.places).every(p => Math.hypot(p % W - j % W, (p / W | 0) - (j / W | 0)) > 6)) set(j, 'w'); } } return n; };
  for (let i = 0; i < N; i++) if (old[i] && main[i] && get(i) === 'w' && DIR4.some(([a, b]) => fresh[i + b * W + a])) run(i);
  const tops = []; for (let i = 0; i < N; i++) if (rock(i)) tops.push(i); tops.sort((a, b) => hash(a, 3, 19) - hash(b, 3, 19));
  for (const i of tops) if (springs.length < 9 && springs.every(s => Math.hypot(s % W - i % W, (s / W | 0) - (i / W | 0)) > 30)) { springs.push(i); run(i); }
  // places: the nearest roomy ground to where each was meant to be
  const walk = i => !SOLID.includes(get(i)), places = { ...r.places }, clear = i => { for (let b = -2; b <= 3; b++) for (let a = -2; a <= 2; a++) if (!walk(i + b * W + a) || 'mp'.includes(get(i + b * W + a))) return false; return true; };
  for (const [id, [x, y]] of Object.entries(TOWNS)) { let best = 1e9; for (let i = W * 6; i < N - W * 6; i++) { const d = Math.hypot(i % W - x, (i / W | 0) - y); if (east(i) && d < best && clear(i) && Object.values(places).every(p => Math.hypot(p % W - i % W, (p / W | 0) - (i / W | 0)) > 12)) { best = d; places[id] = i; } } if (best > 30) throw new Error(`No room for ${id}`); }
  for (const [id, [x, y]] of Object.entries(LAIRS)) { const taken = [...Object.values(places).map(pt), ...glooms]; let best = 1e9; for (let i = W * 6; i < N - W * 6; i++) { const d = Math.hypot(i % W - x, (i / W | 0) - y); if (d < best && clear(i) && !':='.includes(get(i)) && taken.every(([a, b]) => Math.hypot(a - i % W, b - (i / W | 0)) > 12)) { best = d; places[`lair_${id}`] = i; } } if (best > 15) throw new Error(`No room for ${id}`); }
  for (const [a, b] of ROADS) {
    const from = places[a] + W, to = places[b] + W, best = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), bucket = [[from]]; best[from] = 0;
    for (let k = 0; k < bucket.length && best[to] * 2 >= k; k++) for (const i of bucket[k] || []) if ((best[i] * 2 | 0) === k) for (const [dx, dy] of DIR4) { const j = i + dy * W + dx, t = get(j), c = sea(j) || '^!'.includes(t) ? 0 : ':='.includes(t) ? .5 : t === 'w' ? 9 : ('nfpm'.includes(t) ? 2.5 : 1) + fbm(j % W, j / W | 0, 9, 1400, 2) * 1.2 + hash(j, 8, 8) * .6; if (c > 0 && best[i] + c < best[j] - 1e-3) { best[j] = best[i] + c; prev[j] = i; (bucket[best[j] * 2 | 0] ||= []).push(j); } }
    if (best[to] > 1e8) { console.log(`no road ${a}-${b}`); continue; }
    for (let i = to; i >= 0; i = prev[i]) if (get(i) !== '=') set(i, get(i) === 'w' ? '=' : ':');
  }
  const out = rows.map(x => x.join('')), size = flood([places.spire], land).count;
  return { ...r, rows: out, places, size };
}

const pt = i => [i % W, i / W | 0];
if (process.argv[2] === '--search') {                          // --search from to : list seeds that satisfy every rule
  const why = {}; for (let s = +process.argv[3]; s < +process.argv[4]; s++) { const r = build(s); if (r.fail) { why[r.fail] = (why[r.fail] || 0) + 1; continue; } console.log(JSON.stringify({ seed: s, ...r.count, main: r.main, isles: r.isles })); if (process.argv[5]) writeFileSync(`${process.argv[5]}/seed${s}.json`, JSON.stringify({ rows: r.rows, places: Object.fromEntries(Object.entries(r.places).map(([k, i]) => [k, pt(i)])) })); }
  console.error(JSON.stringify(why));
} else {
  const first = build(+process.argv[2] || SEED); if (first.fail) throw new Error(`Seed fails: ${first.fail}`);
  const read = f => JSON.parse(readFileSync(DATA + f, 'utf8'));
  const write = (f, v, rows) => { const flat = JSON.stringify(v, null, 2).replace(/\[\n\s+(-?\d+),\n\s+(-?\d+)\n\s+\]/g, '[$1, $2]'); writeFileSync(DATA + f, rows ? `${flat.replace(/\n}$/, '')},\n  "rows": [\n${rows.map(x => `    "${x}"`).join(',\n')}\n  ]\n}\n` : `${flat}\n`); };
  const { rows: old, ...map } = read('world.json'), r = growEast(first, map.glooms.map(g => g.at));
  for (const [id, { at: [x, y], road }] of Object.entries(LATER)) {
    r.places[id] = y * W + x;
    for (const [a, b] of road) { if ('w~d^'.includes(r.rows[b][a])) throw new Error(`${id}: its road runs into water or rock`); r.rows[b] = r.rows[b].slice(0, a) + ':' + r.rows[b].slice(a + 1); }
  }
  // move every icon, entrance and the airship to where its place now is, and aim each map's exit there too
  map.places.forEach((p, k) => { if (!(p.id in r.places)) return; p.at = pt(r.places[p.id]); map.props[k].at = p.at; map.triggers[k].at = p.at; });
  const free = (x, y) => [[3, 2], [-3, 2], [4, 1], [-4, 1], [2, 3], [-2, 3], [0, 4], [3, 4]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => '.,*'.includes(r.rows[b][a]) && '.,*:'.includes(r.rows[b + 1][a]));
  map.airship = free(...pt(r.places.emberholt)); if (!map.airship) throw new Error('No room to moor the airship');
  // the gloom: blots of dead ground with a ragged edge. They never cover a road, water or rock.
  const { fbm } = makeNoise(SEED + 9);
  for (const { id, at: [x, y], r: size } of map.glooms) {
    let n = 0; const roads = [...map.props.slice(0, map.places.length), { at: map.airship }].map(p => p.at);
    for (let b = y - 12; b <= y + 12; b++) for (let a = x - 12; a <= x + 12; a++) if (inside(a, b) && Math.hypot(a - x, (b - y) * 1.15) < size + fbm(a, b, 5, 700, 2) * 2.5 && '.,*fnpmsoe'.includes(r.rows[b][a])) { r.rows[b] = r.rows[b].slice(0, a) + 'G' + r.rows[b].slice(a + 1); n++; if (roads.some(p => Math.hypot(p[0] - a, p[1] - b) < 3)) throw new Error(`${id} is too close to a place`); }
    if (n < size * size * 2) throw new Error(`${id} has no room`);
  }
  // the Unlit Shore, in new rows below everything else
  const south = growSouth(W, makeNoise(SEED), H); r.rows.push(...south.rows);
  for (const [id, at] of Object.entries(south.places)) { const k = map.places.findIndex(p => p.id === id); if (k < 0) throw new Error(`world.json has no place "${id}"`); map.places[k].at = map.props[k].at = map.triggers[k].at = at; }
  write('world.json', map, r.rows);
  for (const f of readdirSync(DATA)) if (f !== 'world.json') { const text = readFileSync(DATA + f, 'utf8'), id = map.places.find((p, k) => map.triggers[k].to?.map === f.replace('.json', ''))?.id; if (id) { const [x, y] = south.places[id] || pt(r.places[id]); writeFileSync(DATA + f, text.replace(/("map": "world",\s*"at": )\[[^\]]*\]/g, `$1[${x}, ${y + 1}]`)); } }
  console.log(`world.json: ${W}x${r.rows.length}, ${r.rows.join('').replace(/[~d]/g, '').length} land tiles (${south.size} on the Unlit Shore), ${r.count.w} river tiles, ${r.bridges} bridge tiles`);
}
