// Procedural tile and scenery art. data/tiles.json says how tiles behave,
// this file says how they look. Results are painted once and cached.
import { TILE } from './engine.js';
import { db, tileAt } from './data.js';
import { scenery } from './art/scenery.js';
import { creature, monsterCanvas } from './monsters.js';
import { birdCanvas, shipSide } from './vehicles.js';

const R = {                                                    // colour ramps, dark to light
  grass: ['#2f7840', '#48984a', '#5cb050', '#80c860'], leaf: ['#123828', '#1c5838', '#2f8040', '#58a848', '#98d060'],
  dirt: ['#a07848', '#c8a068', '#d8b880', '#e8d0a0'], water: ['#2050a0', '#3070c8', '#4890e0', '#90d0f8'], sand: ['#c8a870', '#e0c890', '#f0e0b0'],
  wood: ['#402818', '#684020', '#986030', '#c89050', '#e8c080'], stone: ['#303040', '#505064', '#78788c', '#a0a0b0', '#d0d0d8'],
  moss: ['#1c3848', '#2c5c50', '#4c8858', '#94bc68'], violet: ['#2c1c50', '#503078', '#8050a0', '#c08cc0'], ochre: ['#583040', '#985038', '#cc8840', '#f0c870'],
  roof: ['#581828', '#902838', '#c04848', '#e87860'], blue: ['#203058', '#305088', '#4878b8', '#80b0e0'], plaster: ['#a89078', '#d0b898', '#f0e0c0'],
  rock: ['#382820', '#604838', '#8c6c50', '#b89470', '#e0c8a0'], snow: ['#8898c0', '#c0cce4', '#e4ecf8', '#ffffff'], abyss: ['#183880', '#2050a0', '#2c64b4'], gloom: ['#281c40', '#3c2c54', '#503c68', '#80708c', '#b8d0e0'], dune: ['#b88850', '#dcb070', '#f0d098'], stream: ['#3878c8', '#4890e0', '#68b0f0', '#c0e8f8'], ash: ['#242028', '#3c3840', '#54505c', '#787480', '#a8a4b0'], pale: ['#1c3040', '#2c4c58', '#40686c', '#78a8a0', '#c0f0d8'], bonedust: ['#48404c', '#6c6468', '#8c8480', '#b8ac98', '#f0e8d0'], scorch: ['#180c18', '#301420', '#4c2028', '#70342c', '#f08020'], mere: ['#101c28', '#1c3038', '#2c4844', '#4c7050', '#a8c868'], night: ['#0c0c28', '#181844', '#28285c', '#484880', '#c0c8f8'], heart: ['#100814', '#200c20', '#341430', '#581838', '#e83050'], lava: ['#a02010', '#e05010', '#f89028', '#f8e070'], tar: ['#080c14', '#101824', '#1c2c38', '#486068'],
  cave: ['#181420', '#2c2434', '#443850', '#5c4c68', '#80708c'],
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16 - .47;
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
const rand = seed => () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 1 | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296; };

/** Tiny drawing kit bound to one canvas. */
export function kit(w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  const k = {
    cv, c,
    px(x, y, col, pw = 1, ph = 1) { c.fillStyle = col; c.fillRect(x, y, pw, ph); },
    /** Per-pixel painter: fn(x, y) returns a colour or null. */
    each(fn, x0 = 0, y0 = 0, x1 = w, y1 = h) { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const col = fn(x, y); if (col) k.px(x, y, col); } },
    /** Shaded, dithered ellipse with optional outline. */
    ball(cx, cy, rx, ry, ramp, { rim, tex = 0, light = 0 } = {}) {
      k.each((x, y) => {
        const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry, r = u * u + v * v;
        if (r >= 1) return null;
        if (rim && r > 1 - 2.4 / Math.min(rx, ry)) return rim;
        const l = (-.45 * u - .62 * v + .64 * Math.sqrt(1 - r)) * .5 + .42 + light + tex * Math.sin(x * 1.7 + y * .9) * Math.cos(y * 1.5 - x * .5);
        return ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor((l + dith(x, y) * .16) * ramp.length)))];
      }, Math.max(0, Math.floor(cx - rx)), Math.max(0, Math.floor(cy - ry)), Math.min(w, Math.ceil(cx + rx)), Math.min(h, Math.ceil(cy + ry)));
    },
  };
  return k;
}

// Ground that shows through at the rim of a blended tile when it lies next door, so beaches meet water and
// snow meets rock without a line of grass between. The index is kept in the mask above its eight neighbour bits.
const BESIDE = [null, { tile: 'sand', paint: (...a) => speck(R.sand, 1)(...a) }, { tile: 'snow', paint: (...a) => speck(R.snow, 2)(...a) }, { tile: 'desert', paint: (...a) => dunes(...a) },
  ...['ash', 'palemoss', 'boneyard', 'scorch', 'mere', 'nightsoil', 'heartsoil'].map(tile => ({ tile, paint: (k, v) => UNLIT[tile](k, v) })), { tile: 'cinderwood', paint: (k, v) => UNLIT.ash(k, v) }, { tile: 'palecaps', paint: (k, v) => UNLIT.palemoss(k, v) }, { tile: 'blackglass', paint: (k, v) => UNLIT.ash(k, v) }, { tile: 'blackwater', paint: (k, v) => UNLIT.mere(k, v) }, { tile: 'lava', paint: (k, v) => UNLIT.scorch(k, v) }];
// ---- terrain painters: (kit, variant 0-3, animation frame) fill 16x16 ----
const grass = (k, v) => {
  const r = rand(v * 977 + 5); k.px(0, 0, R.grass[2], 16, 16);
  for (let i = 0; i < 5; i++) { const x = r() * 14 | 0, y = 1 + r() * 13 | 0; k.px(x, y, R.grass[1]); k.px(x + 1, y + 1, R.grass[1]); k.px(x + 2, y, R.grass[1]); if (i < 3) k.px(x + 1, y - 1, R.grass[3]); }
};
const speck = (ramp, base) => (k, v) => { const r = rand(v * 331 + 9); k.px(0, 0, ramp[base], 16, 16); for (let i = 0; i < 7; i++) k.px(r() * 15 | 0, r() * 15 | 0, ramp[r() < .5 ? base - 1 : base + 1], 1 + r() * 2 | 0, 1); };
const water = (k, v, f) => { const r = rand(v * 57 + 3); k.px(0, 0, R.water[1], 16, 16); for (let i = 0; i < 4; i++) { const x = ((r() * 16 | 0) + f * 3) % 13, y = i * 4 + 1 + (r() * 2 | 0); k.px(x, y, R.water[i % 2 ? 2 : 3], 4, 1); k.px(x + 3, y + 1, R.water[0], 3, 1); } };
const stream = (k, v, f) => { const r = rand(v * 71 + 3); k.px(0, 0, R.stream[1], 16, 16); for (let i = 0; i < 5; i++) { const x = r() * 15 | 0, y = ((r() * 16 | 0) + f * 4) % 14; k.px(x, y, R.stream[i % 2 ? 2 : 3], 1, 3); k.px(x + 1, y + 1, R.stream[0], 1, 2); } };
const dunes = (k, v) => { const r = rand(v * 131 + 11); k.px(0, 0, R.dune[1], 16, 16); for (let i = 0; i < 3; i++) { const x = r() * 6 | 0, y = 2 + i * 5 + (r() * 2 | 0); for (let j = 0; j < 9; j++) { const h = Math.round(Math.sin(j / 8 * Math.PI) * 1.6); k.px(x + j, y - h, R.dune[2]); k.px(x + j, y - h + 1, R.dune[0]); } } };
const deepSea = (k, v, f) => { const r = rand(v * 37 + 5); k.px(0, 0, R.abyss[1], 16, 16); for (let i = 0; i < 3; i++) { const x = ((r() * 16 | 0) + f * 2) % 12, y = i * 5 + 2 + (r() * 2 | 0); k.px(x, y, R.abyss[2], 4, 1); k.px(x + 2, y + 1, R.abyss[0], 4, 1); } };
const gloomy = (k, v) => {                                     // dead ground: violet earth, grey stalks, a pale bloom here and there
  const r = rand(v * 211 + 3); k.px(0, 0, R.gloom[1], 16, 16);
  for (let i = 0; i < 6; i++) { const x = r() * 13 | 0, y = r() * 15 | 0; k.px(x, y, R.gloom[i % 2 ? 0 : 2], 3, 1); }
  for (let i = 0; i < 3; i++) { const x = 1 + r() * 13 | 0, y = 4 + r() * 11 | 0; k.px(x, y - 3, R.gloom[3], 1, 4); k.px(x + 1, y - 4, R.gloom[3]); k.px(x - 1, y - 1, R.gloom[0]); }
  if (v === 2) { k.px(11, 4, R.gloom[4], 2, 1); k.px(11, 5, R.gloom[0], 2, 1); }
};
// The Unlit Shore: seven grounds that must be told apart at a glance, since each one has its own enemies.
const crust = (ramp, seed, n = 7) => (k, v) => { const r = rand(v * seed + 13); k.px(0, 0, ramp[1], 16, 16); k.each((x, y) => (dith(x + v * 3, y) + Math.sin((x + v * 5) * .7 + y * .4) * .28 > .36 ? ramp[2] : null)); for (let i = 0; i < n; i++) { const x = r() * 14 | 0, y = r() * 15 | 0; k.px(x, y, ramp[i % 2 ? 0 : 3], 2, 1); } return r; };
const UNLIT = {
  ash: (k, v) => { const r = crust(R.ash, 67)(k, v); if (v === 1) { k.px(4, 9, R.ash[0], 5, 1); k.px(8, 8, R.ash[0], 1, 1); k.px(9, 7, R.ash[0], 3, 1); } if (v === 3) { k.px(r() * 11 | 0, 5, R.ash[4], 2, 1); } },
  palemoss: (k, v) => { crust(R.pale, 71)(k, v); for (const [x, y] of [[3, 11], [11, 5], [8, 13]].slice(0, v)) { k.px(x, y, R.pale[3], 1, 2); k.px(x - 1, y - 1, R.pale[4], 3, 1); k.px(x, y - 2, R.pale[4]); } },
  boneyard: (k, v) => { crust(R.bonedust, 73)(k, v); if (v === 1) { for (let i = 0; i < 4; i++) { k.px(3 + i * 3, 4, R.bonedust[4], 1, 6); k.px(4 + i * 3, 4, R.bonedust[0], 1, 6); } k.px(2, 7, R.bonedust[4], 12, 1); } if (v === 2) { k.px(5, 6, R.bonedust[4], 6, 5); k.px(6, 11, R.bonedust[4], 4, 2); k.px(6, 8, R.bonedust[0], 2, 2); k.px(9, 8, R.bonedust[0], 1, 2); k.px(7, 12, R.bonedust[0]); k.px(5, 13, R.bonedust[0], 6, 1); } },
  scorch: (k, v) => { crust(R.scorch, 79)(k, v); const r = rand(v * 17 + 4); let x = 2 + r() * 4, y = 1 + r() * 3; for (let i = 0; i < 9 + v * 2; i++) { k.px(x | 0, y | 0, i % 3 ? '#c04018' : R.scorch[4], 2, 1); k.px(x | 0, (y | 0) + 1, R.scorch[0], 2, 1); x = (x + 1 + r()) % 14; y = Math.min(13, y + r() * 1.7); } },
  mere: (k, v) => { crust(R.mere, 83)(k, v); k.ball(5 + v * 2, 10, 4, 2, [R.tar[1], R.tar[2]]); for (const [x, y] of [[2, 2], [12, 4], [7, 12]].slice(0, 1 + v % 3)) { k.px(x, y, R.mere[3], 1, 4); k.px(x + 1, y - 1, R.mere[4], 1, 3); } },
  nightsoil: (k, v) => { crust(R.night, 89)(k, v); if (v === 1) { k.px(11, 4, R.night[4]); k.px(4, 11, R.night[3]); } if (v === 3) { k.px(5, 7, R.night[4], 2, 1); k.px(10, 7, R.night[4], 2, 1); k.px(5, 8, R.night[0], 2, 1); k.px(10, 8, R.night[0], 2, 1); } },
  heartsoil: (k, v) => { crust(R.heart, 97)(k, v); for (let i = 0; i < 5; i++) { k.px(1 + i * 3, 3 + (i * (v + 2)) % 5, R.heart[4 - (i + v) % 2], 2, 1); k.px(2 + i * 3, 10 + (i * 3 + v) % 4, R.heart[3], 3, 1); } },
};
const molten = (k, v, f) => { const r = rand(v * 47 + 9); k.px(0, 0, R.lava[1], 16, 16); for (let i = 0; i < 5; i++) { const x = ((r() * 16 | 0) + f) % 12, y = i * 3 + (r() * 2 | 0); k.px(x, y, R.lava[2 + i % 2], 4, 1); k.px(x + 2, y + 1, R.lava[0], 4, 1); } };
const tar = (k, v, f) => { const r = rand(v * 43 + 7); k.px(0, 0, R.tar[1], 16, 16); for (let i = 0; i < 3; i++) { const x = ((r() * 16 | 0) + f) % 11, y = i * 5 + 2; k.px(x, y, R.tar[2], 5, 1); k.px(x + 1, y + 1, R.tar[0], 5, 1); } if (!v) k.px(5 + f, 6, R.tar[3], 2, 1); };
const planks = k => { for (let y = 0; y < 16; y += 4) { k.px(0, y, R.wood[3], 16, 4); k.px(0, y + 3, R.wood[2], 16, 1); k.px(y % 8 ? 4 : 12, y, R.wood[2], 1, 4); } };
const caveFloor = (k, v) => { const r = rand(v * 91 + 7); k.px(0, 0, R.cave[2], 16, 16); for (let i = 0; i < 6; i++) { const x = r() * 13 | 0, y = r() * 14 | 0; k.px(x, y, R.cave[3], 3, 1); k.px(x, y + 1, R.cave[1], 3, 1); } };

/**
 * Terrain that blends into what is under it. `mask` bits N1 E2 S4 W8 NE16 SE32 SW64 NW128
 * mark neighbours of the same kind; edges without one are cut back and rimmed.
 */
function blend(under, over, rim, inset = 2) {
  return (k, v, f, mask) => {
    (BESIDE[mask >> 8]?.paint || under)(k, v, f);
    const top = kit(16, 16); over(top, v, f);
    const src = top.c.getImageData(0, 0, 16, 16).data;
    const inside = (x, y) => {
      const N = mask & 1, E = mask & 2, S = mask & 4, Wt = mask & 8, wob = (n) => (n * 7 % 5 > 2 ? 1 : 0);
      const n = y, s = 15 - y, w = x, e = 15 - x;
      if (!N && n < inset + wob(x) || !S && s < inset + wob(x + 3) || !Wt && w < inset + wob(y) || !E && e < inset + wob(y + 2)) return false;
      const round = (a, b) => (6 + inset - a) ** 2 + (6 + inset - b) ** 2 > 40 && a < 6 + inset && b < 6 + inset;
      if (!N && !Wt && round(n, w) || !N && !E && round(n, e) || !S && !Wt && round(s, w) || !S && !E && round(s, e)) return false;
      const nick = (bit, a, b) => !(mask & bit) && a + b < inset + 2;
      if (N && E && nick(16, n, e) || S && E && nick(32, s, e) || S && Wt && nick(64, s, w) || N && Wt && nick(128, n, w)) return false;
      return true;
    };
    k.each((x, y) => {
      if (!inside(x, y)) return null;
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const a = x + dx, b = y + dy;
        if (a >= 0 && b >= 0 && a < 16 && b < 16 && !inside(a, b)) return dy === -1 && rim[1] ? rim[1] : rim[0];
      }
      const i = (y * 16 + x) * 4; return `rgb(${src[i]},${src[i + 1]},${src[i + 2]})`;
    });
  };
}

function treeArt(k) {                                          // 24x32
  k.px(9, 23, R.wood[0], 7, 9); k.px(10, 23, R.wood[2], 4, 8); k.px(10, 23, R.wood[3], 1, 8);
  k.ball(12, 29, 10, 3, [R.grass[0]]); k.px(9, 24, R.wood[0], 7, 7); k.px(10, 24, R.wood[2], 4, 7); k.px(11, 24, R.wood[3], 1, 7);
  k.ball(6, 18, 6.5, 6.5, R.leaf, { rim: R.leaf[0], tex: .14 }); k.ball(18, 18, 6.5, 6.5, R.leaf, { rim: R.leaf[0], tex: .14, light: -.1 });
  k.ball(12, 12, 10.5, 11.5, R.leaf, { rim: R.leaf[0], tex: .16 }); k.ball(12, 19, 8, 6, R.leaf, { tex: .16, light: -.12 });
}
const FLAT = {
  grass, planks,
  tallgrass: (k, v) => { grass(k, v); for (const [x, y] of [[2, 4], [9, 3], [5, 10], [11, 10]]) for (let i = 0; i < 4; i++) { k.px(x + i, y + (i % 2), R.grass[i % 2 ? 3 : 0], 1, 4); } },
  flowers: (k, v) => { grass(k, v); [[3, 3, '#f06878'], [11, 5, '#f8e070'], [5, 11, '#f8f8f8'], [12, 12, '#b888f0']].forEach(([x, y, col], i) => { if ((i + v) % 4 === 3) return; k.px(x, y + 2, R.grass[0], 1, 2); k.px(x - 1, y, col, 3, 1); k.px(x, y - 1, col, 1, 3); k.px(x, y, '#c87820'); }); },
  path: blend(grass, speck(R.dirt, 2), [R.dirt[0], R.dirt[1]]),
  sand: blend(grass, speck(R.sand, 1), [R.sand[0]], 1),
  water: blend(grass, water, ['#e8f8f8', R.water[0]]),
  deep: blend(water, deepSea, [R.abyss[2], R.abyss[2]]),
  gloom: blend(grass, gloomy, [R.gloom[0], R.gloom[2]]),
  desert: blend(grass, dunes, [R.dune[0], R.dune[1]]),
  rock: blend(grass, speck(R.rock, 2), [R.rock[1], R.rock[1]]),
  swamp: (k, v) => { grass(k, v); k.ball(5, 6, 5, 3, ['#305848', '#3c6c50', '#588860']); k.ball(11, 12, 5, 3, ['#305848', '#3c6c50', '#588860']); for (const [x, y] of [[3, 1], [12, 5], [7, 9]]) { k.px(x, y, '#28583c', 1, 5); k.px(x + 2, y + 1, '#80a050', 1, 4); } },
  ice: (k, v, mask = 0) => { const r = rand(v * 61 + 7); k.px(0, 0, '#78a8c8', 16, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const t = (x + y * 2 + v * 5) % 23; k.px(x, y, t < 2 ? '#e0f4f8' : t < 5 ? '#b0d8e8' : t < 12 ? '#90c0d8' : '#78a8c8'); } if (v % 3 === 0) { let x = 3 + r() * 8 | 0; for (let y = 2; y < 13; y++) { k.px(x, y, '#507898'); k.px(x + 1, y, '#d8f0f8'); x += r() < .5 ? 1 : -1; x = Math.max(1, Math.min(13, x)); } } },
  falsewall: (...a) => FLAT.wall(...a),
  kilnfloor: (k, v) => { const r = rand(v * 53 + 3); k.px(0, 0, '#40303c', 16, 16); for (const [x, y, w] of [[0, 0, 9], [10, 0, 6], [0, 8, 4], [5, 8, 11]]) { const c = ['#584450', '#604c54', '#503c48'][(x + y + v) % 3]; k.px(x, y, c, w, 7); k.px(x, y, '#705c60', w, 1); k.px(x + w - 1, y + 1, '#483440', 1, 6); } if (v === 2) { const x = 2 + r() * 10 | 0; k.px(x, 4, '#90d0d0', 2, 1); k.px(x + 1, 3, '#d8f8f0'); } if (v === 3) k.px(3, 11, '#382834', 5, 2); },
  kilnsand: (k, v) => crust(['#a87c48', '#c89c60', '#d8b074', '#ecd098'], 59, 5)(k, v),
  millfloor: (k, v) => { const r = rand(v * 41 + 7); k.px(0, 0, '#281c30', 16, 16); for (let j = 0; j < 4; j++) { const c = ['#584048', '#604850', '#503c48', '#5c4448'][(j + v) % 4]; k.px(0, j * 4, c, 16, 3); k.px(0, j * 4, '#705860', 16, 1); const x = 2 + r() * 12 | 0; k.px(x, j * 4, '#281c30', 1, 3); k.px(x + 2, j * 4 + 1, '#a09098'); k.px(r() * 12 | 0, j * 4 + 2, '#483440', 4, 1); } if (v === 1) { k.px(4, 6, '#c8b8b0', 3, 1); k.px(6, 5, '#c8b8b0'); } },
  // the sea bed under the desert: rippled sand that floods, salt rock that does not, and the timbers of a ship
  seabed: (k, v) => { const r = rand(v * 37 + 19); k.px(0, 0, '#3c4860', 16, 16); for (let y = 1; y < 16; y += 4) for (let x = 0; x < 16; x++) { const d = y + Math.round(Math.sin((x + v * 4) * .785) * .9); k.px(x, d, '#50607a'); k.px(x, d + 1, '#303a50'); } for (let i = 0; i < 3; i++) k.px(r() * 15 | 0, r() * 15 | 0, i ? '#68788c' : '#8898a4'); if (v === 1) { k.px(10, 9, '#d8c8b8', 3, 2); k.px(11, 8, '#f0e4d0'); k.px(10, 11, '#806c78', 3, 1); } if (v === 2) { k.px(3, 4, '#487868', 1, 4); k.px(5, 5, '#386058', 1, 3); } },
  saltrock: (k, v) => { const r = rand(v * 43 + 5); k.px(0, 0, '#788098', 16, 16); for (const [x, y, w, h] of [[0, 0, 8, 7], [9, 0, 7, 9], [0, 8, 8, 8], [9, 10, 7, 6]]) { k.px(x, y, ['#a8b0bc', '#b0b8c0', '#a0a8b8'][(x + y + v) % 3], w, h); k.px(x, y, '#d8dce0', w, 1); k.px(x, y + h - 1, '#8890a4', w, 1); } for (let i = 0; i < 3; i++) k.px(r() * 14 | 0, r() * 15 | 0, '#f0f0e8', 2, 1); },
  reefwall: (k, v, f, mask) => {
    if (mask & 4) { k.px(0, 0, '#181428', 16, 16); if (!(mask & 1)) k.px(0, 0, '#40405c', 16, 2); if (!(mask & 2)) k.px(14, 0, '#40405c', 2, 16); if (!(mask & 8)) k.px(0, 0, '#40405c', 2, 16); return; }
    const r = rand(v * 47 + 3); k.px(0, 0, '#282440', 16, 16); k.px(0, 0, '#686c88', 16, 2); for (let i = 0; i < 4; i++) k.ball(2 + i * 4 + r() * 2, 8 + (i % 2) * 3, 3.4, 6.2, ['#302c48', '#403f5c', '#545672', '#70748c'], { rim: '#1c1830', light: -.05 }); k.px(0, 14, '#181428', 16, 2);
    if (v === 1) for (const [x, h] of [[4, 5], [6, 8], [8, 4]]) { k.px(x, 14 - h, '#b85868', 1, h); k.px(x, 14 - h, '#f0a090'); } if (v === 2) { k.px(10, 7, '#e0c8a8', 2, 2); k.px(12, 10, '#b89888', 2, 2); }
  },
  deck: (k, v) => { const r = rand(v * 31 + 9); k.px(0, 0, '#282034', 16, 16); for (let j = 0; j < 4; j++) { k.px(0, j * 4, ['#5c5460', '#645c68', '#544c5c', '#605864'][(j + v) % 4], 16, 3); k.px(0, j * 4, '#7c7480', 16, 1); const x = 2 + r() * 12 | 0; k.px(x, j * 4, '#282034', 1, 3); k.px(x + 1, j * 4 + 1, '#b0a8a8'); } if (v === 2) { k.px(5, 6, '#407068', 4, 1); k.px(6, 7, '#588878', 2, 1); } if (v === 3) k.px(9, 9, '#d8dce0', 4, 1); },
  hull: (k, v, f, mask) => {
    if (mask & 4) { k.px(0, 0, '#14101c', 16, 16); if (!(mask & 1)) k.px(0, 0, '#50485c', 16, 2); if (!(mask & 2)) k.px(14, 0, '#50485c', 2, 16); if (!(mask & 8)) k.px(0, 0, '#50485c', 2, 16); return; }
    k.px(0, 0, '#201828', 16, 16); k.px(0, 0, '#a08c84', 16, 2); for (let y = 3; y < 15; y += 4) { k.px(0, y, '#54465a', 16, 3); k.px(0, y, '#786878', 16, 1); k.px(v * 4 + 2, y + 1, '#c0b0a0'); } k.px(3, 2, '#342838', 2, 14); k.px(3, 2, '#8c7880', 1, 14); if (v === 1) { k.px(9, 9, '#d0c0b0', 2, 2); k.px(12, 11, '#a89890', 2, 2); k.px(8, 12, '#a89890', 2, 2); }
  },
  millbed: (k, v) => { const r = rand(v * 29 + 11); k.px(0, 0, '#203040', 16, 16); for (const [x, y, w] of [[0, 0, 7], [8, 0, 8], [0, 8, 11], [12, 8, 4]]) { k.px(x, y, ['#304858', '#385060', '#2c4450'][(x + y + v) % 3], w, 7); k.px(x, y, '#48687a', w, 1); } for (let i = 0; i < 4; i++) { const x = r() * 13 | 0, y = r() * 14 | 0; k.px(x, y, i % 2 ? '#387058' : '#78a8b8', 2, 1); } if (v === 3) { k.px(5, 9, '#48906c', 1, 4); k.px(7, 8, '#387058', 1, 5); } },
  millwall: (k, v, f, mask) => {
    if (mask & 4) { k.px(0, 0, '#181420', 16, 16); k.px(0, 0, '#342838', 16, 2); if (!(mask & 2)) k.px(14, 0, '#50405a', 2, 16); if (!(mask & 8)) k.px(0, 0, '#50405a', 2, 16); return; }
    k.px(0, 0, '#281c30', 16, 16); k.px(0, 0, '#a88868', 16, 2); k.px(0, 2, '#785850', 16, 2); for (let x = 0; x < 16; x += 4) { k.px(x, 4, (x / 4 + v) % 3 ? '#705058' : '#785c5c', 3, 8); k.px(x, 4, '#907070', 1, 8); } k.px(0, 12, '#584850', 16, 1); k.px(0, 13, '#485868', 16, 3); k.px(0, 13, '#70889a', 16, 1); k.px(v * 4 + 1, 13, '#281c30', 1, 3);
  },
  kilnwall: (k, v, f, mask) => {
    if (mask & 4) { k.px(0, 0, '#201420', 16, 16); k.px(0, 0, '#38202c', 16, 2); if (!(mask & 2)) k.px(14, 0, '#50303c', 2, 16); if (!(mask & 8)) k.px(0, 0, '#50303c', 2, 16); return; }
    k.px(0, 0, '#38202c', 16, 16); for (let y = 0; y < 4; y++) for (let x = -1; x < 2; x++) { const a = x * 9 + (y % 2) * 5; k.px(a, y * 4, ['#8c4840', '#7c3c3c', '#985444'][(x + y + v + 3) % 3], 8, 3); k.px(a, y * 4, '#b87058', 8, 1); } k.px(0, 14, '#281420', 16, 2); k.px(0, 0, '#c89070', 16, 1);
  },
  // the hive: old comb underfoot, sealed cells for walls; and the playhouse: black boards, and red curtains where a wall should be
  hardhoney: (k, v) => { k.px(0, 0, '#c87828', 16, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const t = (x + y * 2 + v * 5) % 23; k.px(x, y, t < 2 ? '#f8f0b0' : t < 5 ? '#f0c860' : t < 12 ? '#e0a040' : '#c88030'); } if (v === 1) { k.px(5, 6, '#a05820', 5, 3); k.px(5, 6, '#f8e8a8', 2, 1); } if (v === 2) for (let i = 0; i < 5; i++) { k.px(3 + i, 9 - i, '#f8f0c0'); k.px(8 + i, 12 - i, '#a86028'); } },
  comb: (k, v) => { const r = rand(v * 53 + 9); k.px(0, 0, '#784828', 16, 16); for (let j = 0; j < 3; j++) for (let i = -1; i < 2; i++) { const x = i * 10 + (j % 2) * 5 + 1, y = j * 5 + 1, c = ['#a06830', '#985c2c', '#a87438'][(i + j + v + 3) % 3]; k.px(x + 1, y, c, 7, 4); k.px(x, y + 1, c, 9, 2); k.px(x + 1, y, '#c89048', 6, 1); } if (v === 1) { const x = r() * 9 | 0; k.px(x + 2, 6, '#f0c050', 4, 3); k.px(x + 2, 6, '#f8f0a8', 2, 1); } if (v === 2) k.px(4, 11, '#583020', 5, 3); },
  combwall: (k, v, f, mask) => {
    if (mask & 4) { k.px(0, 0, '#281420', 16, 16); if (!(mask & 1)) k.px(0, 0, '#a86c30', 16, 2); if (!(mask & 2)) k.px(14, 0, '#704428', 2, 16); if (!(mask & 8)) k.px(0, 0, '#704428', 2, 16); return; }
    k.px(0, 0, '#482028', 16, 16); for (let j = 0; j < 3; j++) for (let i = -1; i < 2; i++) { const x = i * 10 + (j % 2) * 5 + 1, y = j * 5, full = (i * 3 + j * 5 + v) % 4; k.px(x + 1, y, '#d89840', 7, 5); k.px(x, y + 1, '#d89840', 9, 3); k.px(x + 2, y + 1, full === 0 ? '#281018' : full === 1 ? '#b85828' : '#f0c868', 5, 3); k.px(x + 2, y + 1, full === 0 ? '#502030' : '#f8e8a0', 3, 1); } k.px(0, 0, '#f0c060', 16, 1); k.px(0, 15, '#281420', 16, 1);
  },
  boards: (k, v) => { const r = rand(v * 61 + 3); k.px(0, 0, '#201828', 16, 16); for (let j = 0; j < 4; j++) { k.px(0, j * 4, ['#4c3438', '#54393c', '#483034', '#503638'][(j + v) % 4], 16, 3); k.px(0, j * 4, '#6c4c48', 16, 1); k.px(2 + r() * 12 | 0, j * 4, '#201828', 1, 3); } if (v === 2) { k.px(5, 9, '#806058', 2, 1); k.px(11, 1, '#806058'); } if (v === 1) k.px(2, 13, '#90706c'); },
  curtain: (k, v, f, mask) => {
    if (mask & 4) { k.px(0, 0, '#180c1c', 16, 16); if (!(mask & 1)) k.px(0, 0, '#601428', 16, 2); if (!(mask & 2)) k.px(14, 0, '#401020', 2, 16); if (!(mask & 8)) k.px(0, 0, '#401020', 2, 16); return; }
    k.each((x, y) => { const s = Math.sin((x + v * 4) * .785 + Math.sin(y * .3) * .4); return y < 2 ? '#d09840' : y > 13 ? (y === 14 ? '#e0b050' : '#281020') : s > .55 ? '#d84848' : s > -.1 ? '#b02038' : s > -.7 ? '#801830' : '#501028'; });
  },
  ash: UNLIT.ash, palemoss: blend(UNLIT.ash, UNLIT.palemoss, [R.pale[0], R.pale[2]], 1), boneyard: blend(UNLIT.ash, UNLIT.boneyard, [R.bonedust[0], R.bonedust[1]], 1), scorch: blend(UNLIT.ash, UNLIT.scorch, [R.scorch[0], R.scorch[2]], 1),
  mere: blend(UNLIT.ash, UNLIT.mere, [R.mere[0], R.mere[2]], 1), nightsoil: blend(UNLIT.ash, UNLIT.nightsoil, [R.night[0], R.night[2]], 1), heartsoil: blend(UNLIT.ash, UNLIT.heartsoil, [R.heart[0], R.heart[3]], 1),
  lava: blend(UNLIT.scorch, molten, [R.lava[3], R.scorch[0]]), blackwater: blend(UNLIT.mere, tar, [R.tar[3], R.tar[0]]),
  river: blend(grass, stream, ['#e8f8f8', R.stream[0]]),
  snow: blend(grass, speck(R.snow, 2), [R.snow[0], R.snow[1]]),
  bridge: k => { k.px(0, 0, R.water[0], 16, 16); planks(k); k.px(0, 0, R.wood[0], 16, 1); k.px(0, 1, R.wood[4], 16, 2); k.px(0, 3, R.wood[0], 16, 1); k.px(0, 13, R.wood[0], 16, 1); k.px(0, 14, R.wood[4], 16, 1); k.px(0, 15, R.wood[0], 16, 1); },
  hill: (k, v) => { grass(k, v); k.ball(8, 12, 8, 9, R.grass, { light: .05 }); k.px(0, 13, R.grass[0], 16, 1); },
  counter: k => k.c.drawImage(scenery('counter'), 0, 0),
  flagstone: (k, v) => k.c.drawImage(scenery(v === 3 ? 'flagstone2' : 'flagstone'), 0, 0),
  blankpage: (k, v) => k.c.drawImage(scenery(v % 4 === 3 ? 'blankpage2' : 'blankpage'), 0, 0),
  nightfloor: (k, v) => k.c.drawImage(scenery(v === 3 ? 'nightfloor2' : 'nightfloor'), 0, 0),
  nightsky: (k, v) => k.c.drawImage(scenery(['nightsky', 'nightsky2', 'nightsky', 'nightsky3'][v]), 0, 0),
  stonewall: (k, v, f, mask) => k.c.drawImage(scenery(mask & 4 ? 'walltop' : 'stonewall'), 0, 0),
  cavefloor: caveFloor, void: k => k.px(0, 0, '#080810', 16, 16),
  cavewall: (k, v, f, mask) => {
    if (mask & 4) { k.px(0, 0, R.cave[0], 16, 16); if (!(mask & 1)) k.px(0, 0, R.cave[3], 16, 2); if (!(mask & 2)) k.px(14, 0, R.cave[3], 2, 16); if (!(mask & 8)) k.px(0, 0, R.cave[3], 2, 16); return; }
    const r = rand(v * 41 + 1); k.px(0, 0, R.cave[1], 16, 16); k.px(0, 0, R.cave[4], 16, 2);
    for (let i = 0; i < 4; i++) k.ball(2 + i * 4 + r() * 2, 8 + (i % 2) * 3, 3.6, 6.5, R.cave.slice(1), { rim: R.cave[0], light: -.05 });
    k.px(0, 14, R.cave[0], 16, 2);
  },
  wall: (k, v, f, mask) => {
    if (mask & 4) { k.px(0, 0, R.wood[0], 16, 16); k.px(2, 2, R.wood[1], 12, 12); return; }
    k.px(0, 0, R.plaster[2], 16, 16); k.px(0, 0, R.wood[0], 16, 1); k.px(0, 1, R.wood[2], 16, 2); k.px(0, 3, R.plaster[1], 16, 2); k.px(0, 11, R.wood[2], 16, 4); k.px(0, 11, R.wood[3], 16, 1); k.px(0, 15, R.wood[0], 16, 1);
  },
  rug: blend(planks, k => { k.px(0, 0, R.roof[2], 16, 16); for (let i = 0; i < 16; i += 8) { k.px(i + 3, 3, '#f0c860', 2, 2); k.px(i + 3, 11, '#f0c860', 2, 2); } }, ['#f0c860'], 1),
};
/** One mountain; `white` lowers the snow line. */
function peak(k, v, white) {
  const px = 9 + v % 3, top = v % 2 * 3;
  k.each((x, y) => {
    const h = y - top, half = h * .42 + Math.sin(y * 1.3 + v) * .8; if (h < 0 || Math.abs(x - px) > half + .6) return null;
    if (Math.abs(x - px) > half - .6) return R.rock[0];
    const lit = x < px + Math.sin(y * .9) * 1.6, snow = h < 7 + white + Math.sin(x * 2) * 1.5;
    return snow ? (lit ? '#f8f8f8' : '#a8b0d0') : R.rock[Math.max(0, Math.min(4, Math.floor((lit ? 3.4 : 1.5) + dith(x, y) * 1.5 + Math.sin(x + y * .8) * .5)))];
  });
}
// Tiles that also stand up and overlap the row above: [width, height, painter]
const TALL = {
  tree: [24, 32, treeArt],
  forest: [20, 22, k => { k.ball(10, 19, 9, 3, [R.grass[0]]); k.ball(5, 14, 5, 6, R.leaf, { rim: R.leaf[0], tex: .15 }); k.ball(15, 14, 5, 6, R.leaf, { rim: R.leaf[0], tex: .15, light: -.08 }); k.ball(10, 9, 6.5, 8, R.leaf, { rim: R.leaf[0], tex: .15 }); }],
  pine: [18, 26, k => { k.ball(9, 23, 8, 3, [R.snow[1]]); k.px(8, 19, R.wood[0], 3, 6);
    for (let i = 0; i < 3; i++) k.each((x, y) => { const t = y - (1 + i * 6); if (t < 0 || t > 9) return null; const hw = 1 + t * (.6 + i * .08), d = Math.abs(x + .5 - 9); return d > hw ? null : d > hw - 1 || t > 8 ? '#123038' : t < 4 && x < 10 || (x * 3 + y) % 7 === 0 ? '#e4ecf8' : ['#1c4c50', '#2c6c68', '#48908a'][x < 8 ? 2 : x < 12 ? 1 : 0]; }); }],
  mountain: [20, 28, (k, v) => peak(k, v, 0)], snowpeak: [20, 28, (k, v) => peak(k, v, 13)],
  // a burnt tree, a grove of pale caps that light the ground, and a tooth of black glass
  cinderwood: [22, 28, (k, v) => { k.ball(11, 26, 7, 2, [R.ash[0]]); const t = v % 2 ? 1 : -1; for (let y = 4; y < 27; y++) { const w = 1 + (y > 12) + (y > 20), x = 10 + Math.sin(y * .3 + v) * 1.4 | 0; k.px(x, y, '#141018', w + 2, 1); k.px(x + 1, y, R.ash[2], w > 1 ? w - 1 : 1, 1); } for (const [y, l, s] of [[8, 7, t], [13, 8, -t], [5, 5, -t]]) for (let i = 0; i < l; i++) { k.px(11 + s * i, y - i * .7 | 0, '#141018', 2, 2); if (i < l - 3) k.px(11 + s * i, y - i * .7 | 0, R.ash[2]); } if (v === 2) { k.px(11, 19, '#f07820'); k.px(10, 21, '#c04018'); } }],
  palecaps: [22, 26, (k, v) => { k.ball(11, 24, 9, 2, [R.pale[0]]); for (const [x, y, r] of v % 2 ? [[6, 12, 5], [15, 7, 6]] : [[15, 13, 5], [7, 6, 6]]) { k.px(x - 1, y, R.bonedust[3], 3, 24 - y); k.px(x + 1, y, R.bonedust[1], 1, 24 - y); k.ball(x, y, r + .5, r * .8, ['#2c5870', '#489098', '#80d0b8', '#d8f8e0'], { rim: '#183040' }); k.px(x - r + 1, y + 2, '#802858', r * 2 - 2, 2); k.px(x - 2, y - 2, '#f0fff0', 2, 1); } }],
  blackglass: [20, 30, (k, v) => { for (const [x, w, y] of v % 2 ? [[6, 5, 9], [14, 5, 3]] : [[13, 6, 7], [5, 4, 1 + v], [17, 3, 14]]) k.each((a, b) => { const t = b - y, d = a - x - Math.sin(y) * t * .04; if (t < 0) return null; const hw = Math.min(w, 1 + t * .5); return Math.abs(d) > hw ? null : Math.abs(d) > hw - 1 ? '#08060c' : d < -hw * .3 ? '#584c78' : d < hw * .2 ? '#302844' : '#1c1428'; }); k.px(v % 2 ? 12 : 4, 9, '#b0a0e0', 1, 5); k.px(0, 29, '#08060c', 20, 1); }],
  fence: [16, 18, k => { for (const y of [6, 11]) { k.px(0, y, R.wood[3], 16, 2); k.px(0, y + 2, R.wood[0], 16, 1); } for (const x of [2, 11]) { k.px(x - 1, 2, R.wood[0], 5, 15); k.px(x, 3, R.wood[3], 3, 13); k.px(x, 3, R.wood[4], 1, 13); } }],
  crystal: [16, 24, k => { for (const [x, w, y, h] of [[8, 4, 3, 19], [4, 3, 10, 12], [12, 3, 8, 14]]) k.each((a, b) => { const t = b - y; if (t < 0 || t > h) return null; const hw = Math.min(w, t * .9); const d = a - x; return Math.abs(d) > hw ? null : Math.abs(d) > hw - 1 ? '#203070' : d < 0 ? '#a0f0f8' : '#48a0e0'; }); }],
};

const cache = new Map();
const memo = (key, make) => { let v = cache.get(key); if (!v) cache.set(key, v = make()); return v; };
export const tileNames = () => new Set([...Object.keys(FLAT), ...Object.keys(TALL)]);

/** Flat layer of a tile. `base` is the ground drawn under standing tiles. */
export function drawGround(c, def, mask, tx, ty, sx, sy, frame) {
  const name = FLAT[def.art] ? def.art : def.base || 'grass', v = hash(tx, ty) & 3;
  if (!def.blend || !FLAT[name]) mask = 0;
  const f = def.animated ? (frame >> 4) & 3 : 0;
  c.drawImage(memo(`${name}|${v}|${mask}|${f}`, () => { const k = kit(16, 16); FLAT[name](k, v, f, mask); return k.cv; }), sx, sy);
}
/** Water over one tile of sea bed: a thin shine when it is about to come in, then all of it. mask: N1 E2 S4 W8 where the ground is higher. */
export function drawTide(c, full, mask, tx, ty, sx, sy, frame) {
  const f = (frame >> 4) & 3, v = hash(tx, ty) & 3;
  c.drawImage(memo(`tide|${full}|${v}|${mask}|${f}`, () => {
    const k = kit(16, 16), q = (f + v) & 3;
    if (!full) { for (const [x, y, w] of [[2, 3, 5], [9, 7, 6], [4, 12, 7]]) { k.px((x + q * 2) % 12, y, '#90c8d8', w, 1); k.px((x + q * 2) % 12 + 1, y + 1, '#587c98', w - 1, 1); } return k.cv; }
    k.px(0, 0, '#204868', 16, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (Math.sin((x + y * 2) * .4 + q * 1.57) + Math.sin(y * .8 + v) > .9) k.px(x, y, '#2c6088');
    for (const [x, y, w] of [[1, 3, 5], [9, 6, 6], [3, 10, 6], [11, 13, 4]]) k.px((x + q) % 13, y, '#70b0c8', Math.min(w, 16 - (x + q) % 13), 1);
    const foam = (a, b, w, h) => k.px(a, b, '#d8f0f0', w, h); if (mask & 1) { foam(0, 0, 16, 1); foam(q * 3, 1, 5, 1); } if (mask & 4) foam(0, 15, 16, 1); if (mask & 8) foam(0, 0, 1, 16); if (mask & 2) foam(15, 0, 1, 16);
    return k.cv;
  }), sx, sy);
}
export const isTall = def => !!TALL[def.art];
export function drawTall(c, def, tx, ty, sx, sy) {
  const [w, h, fn] = TALL[def.art], v = hash(tx, ty) & 3;
  c.drawImage(memo(`${def.art}^${v}`, () => { const k = kit(w, h); fn(k, v); return k.cv; }), sx + (TILE - w >> 1), sy + TILE - h);
}

// Neighbour bits for blending tiles: N1 E2 S4 W8 NE16 SE32 SW64 NW128. The map edge counts as more of the same.
const BIT = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8], [1, -1, 16], [1, 1, 32], [-1, 1, 64], [-1, -1, 128]];
export function tileMask(map, def, x, y) {
  let mask = 0, beside = 0, corner = 0;
  for (const [dx, dy, b] of BIT) {
    const t = tileAt(map, x + dx, y + dy); if (!t || def.blend.includes(t.name)) { mask |= b; continue; }
    const g = BESIDE.findIndex(q => q?.tile === t.name); if (b < 16) beside = Math.max(beside, g); else corner = Math.max(corner, g);
  }
  return mask | ((mask & 15) === 15 ? corner : beside) << 8;      // only a cut corner asks its diagonal neighbours
}
/** One 16x16 picture of a tile as RGBA bytes, standing tiles seen from above. Used by the airship view. */
export function tilePixels(def, mask) {
  const k = kit(16, 16); drawGround(k.c, def, mask, 0, 0, 0, 0, 0);
  if (isTall(def)) { const [w, h, fn] = TALL[def.art], t = kit(w, h); fn(t, 0); k.c.drawImage(t.cv, 0, 0, w, h, 0, 0, 16, 16); }
  return k.c.getImageData(0, 0, 16, 16).data;
}

// ---- props: larger scenery placed by map JSON. w/h in pixels, solid in tiles ----
const shadow = (k, w, h) => { k.c.fillStyle = 'rgba(10,20,40,.28)'; k.c.fillRect(2, h - 3, w - 2, 3); };
/** Cloth hung from a beam, in heavy folds. */
function cloth(k, c) { k.px(0, 0, '#281c30', 16, 4); k.px(0, 1, '#a88868', 16, 2); k.each((x, y) => { const f = Math.sin(x * 1.15 + Math.sin(y * .14) * .8); return y > 29 + (x % 5 < 2 ? 1 : 0) ? null : y === 29 ? c[0] : f > .6 ? c[3] : f > -.1 ? c[2] : f > -.75 ? c[1] : c[0]; }, 0, 4, 16, 32); for (const x of [2, 8, 13]) k.px(x, 3, '#e8d8a8', 2, 2); }
/** A lamp on a pole. Ours stand still; the other kind sway. */
function wayLight(k, d) {
  shadow(k, 20, 30); k.px(8, 12, '#1c1424', 4, 17); k.px(9, 12, '#807080', 2, 16); k.px(5 + d, 2, '#1c1424', 10, 12); k.px(6 + d, 3, '#f8c848', 8, 10); k.px(8 + d, 5, '#fff8d8', 4, 6); k.px(7 + d, 0, '#1c1424', 6, 3); k.px(8 + d, 1, '#907c88', 4, 1);
}
export const PROPS = {
  house: { w: 80, h: 80, solid: [5, 3], paint: (k, o) => {
    const roof = R[o.roof || 'roof']; shadow(k, 80, 80);
    k.px(5, 44, R.wood[0], 70, 34); k.px(6, 44, R.plaster[2], 68, 33); k.px(6, 44, R.plaster[0], 68, 5); k.px(6, 49, R.plaster[1], 68, 2);
    for (let y = 70; y < 77; y += 3) for (let x = 6 + y % 2 * 3; x < 74; x += 7) { k.px(x, y, R.stone[2], 6, 2); k.px(x, y, R.stone[3], 5, 1); }
    for (const x of [6, 28, 48, 71]) { k.px(x, 46, R.wood[1], 3, 31); k.px(x, 46, R.wood[3], 1, 31); }
    k.px(31, 53, R.wood[0], 18, 24); k.px(33, 55, R.wood[2], 14, 22); for (const x of [36, 40, 44]) k.px(x, 55, R.wood[1], 1, 22); k.px(33, 55, R.wood[3], 14, 1); k.px(44, 66, '#f8d860', 2, 2);
    for (const x of [12, 55]) { k.px(x, 54, R.wood[0], 13, 13); k.px(x + 1, 55, '#f8d060', 11, 11); k.px(x + 1, 55, '#f8f0a8', 5, 5); k.px(x + 6, 55, R.wood[1], 1, 11); k.px(x + 1, 60, R.wood[1], 11, 1); k.px(x - 1, 67, R.wood[3], 15, 2); }
    k.each((x, y) => {                                         // hipped tile roof
      if (y < 8 || y > 47) return null; const s = Math.max(0, (24 - y) * .55), l = s, r = 79 - s; if (x < l || x > r) return null;
      if (y > 45 || x < l + 1 || x > r - 1 || y < 9) return roof[0];
      const row = Math.floor((y - 8) / 5), c = (x + row * 4) % 8, e = (y - 8) % 5; if (e === 4) return roof[0];
      return roof[c === 0 ? 0 : e === 0 ? 3 : c > 5 ? 1 : 2];
    });
    if (o.sign) { k.px(54, 53, R.plaster[2], 17, 16); k.c.drawImage(scenery('sign_' + o.sign), 54, 53); }
    k.px(9, 8, roof[3], 62, 2); k.px(57, 0, R.stone[0], 11, 17); k.px(58, 1, R.stone[2], 9, 15); k.px(58, 1, R.stone[3], 4, 15); k.px(56, 0, R.stone[4], 13, 3);
  } },
  greatlamp: { w: 48, h: 96, solid: [3, 2], lit: { r: 150, y: 24, color: 'warm' }, paint: (k, o, st) => {
    k.ball(24, 87, 23, 9, R.stone, { rim: R.stone[0] }); k.ball(24, 82, 17, 7, R.stone, { rim: R.stone[0], light: .1 });
    k.each((x, y) => { if (y < 34 || y > 82) return null; const hw = 4 + (y - 34) * .06, d = x + .5 - 24; if (Math.abs(d) > hw) return null; if (Math.abs(d) > hw - 1) return R.stone[0]; if (y % 12 < 2) return '#c8a048'; return R.stone[Math.max(1, Math.min(4, Math.floor(3.3 - d * .45 + dith(x, y))))]; });
    k.px(12, 31, '#604818', 24, 4); k.px(13, 31, '#d8b058', 22, 2); k.px(14, 9, '#201828', 20, 22); k.px(15, 10, '#384060', 18, 20); k.px(16, 11, '#586890', 5, 17);
    if (st === 'lit') { k.px(15, 10, '#f8c040', 18, 20); k.ball(24, 21, 9, 10, ['#f8d060', '#f8e890', '#ffffff'], { light: .1 }); } k.px(23, 10, '#604818', 2, 20); k.px(14, 9, '#a07830', 2, 22); k.px(32, 9, '#604818', 2, 22);
    k.each((x, y) => { const d = Math.abs(x + .5 - 24); return y < 9 && d < 2 + y * 1.4 ? (d > .8 + y * 1.4 ? '#402808' : x < 24 ? '#d8b058' : '#906828') : null; }); k.px(23, 0, '#f8e090', 2, 3);
  } },
  lamp: { w: 16, h: 36, solid: [1, 1], light: { r: 44, y: 8, color: 'warm' }, paint: k => { k.px(6, 14, '#201828', 4, 20); k.px(7, 14, '#686880', 2, 20); k.px(4, 32, '#201828', 8, 4); k.px(5, 32, '#686880', 6, 2); k.px(3, 3, '#201828', 10, 12); k.px(4, 4, '#f8c848', 8, 10); k.px(6, 6, '#f8f8d8', 4, 6); k.px(5, 1, '#201828', 6, 2); } },
  // ---- bees, and people who live with them
  skep: { w: 18, h: 22, solid: [1, 1], paint: k => { shadow(k, 18, 22); for (let y = 0; y < 18; y++) { const q = Math.round(Math.sqrt(1 - ((17 - y) / 18) ** 2) * 7.5) + 1; k.px(9 - q, y + 1, '#482820', q * 2, 1); k.px(10 - q, y + 1, y % 3 === 2 ? '#885828' : '#d8a040', q * 2 - 2, 1); if (y % 3 !== 2) k.px(10 - q, y + 1, '#f8d878', Math.max(1, q - 4), 1); } k.px(7, 13, '#281420', 4, 4); k.px(3, 8, '#f8f0a0'); k.px(14, 4, '#f8f0a0'); } },
  waxtray: { w: 30, h: 20, solid: [2, 1], paint: k => { shadow(k, 30, 20); k.px(0, 6, '#402018', 30, 10); k.px(1, 7, '#986030', 28, 3); k.px(1, 7, '#c89050', 28, 1); k.px(2, 15, '#402018', 3, 4); k.px(25, 15, '#402018', 3, 4); for (let i = 0; i < 7; i++) { const h = 4 + i * 5 % 4; k.px(3 + i * 4, 8 - h, '#c8a068', 3, h); k.px(3 + i * 4, 8 - h, '#f8f0c8', 2, h); k.px(4 + i * 4, 7 - h, '#483028'); } } },
  tapers: { w: 18, h: 26, solid: [1, 1], light: { r: 40, y: 6, color: 'fire' }, paint: k => { shadow(k, 18, 26); k.px(8, 14, '#201420', 3, 9); k.px(4, 22, '#201420', 11, 3); k.px(5, 22, '#807080', 9, 1); k.px(1, 12, '#201420', 16, 4); k.px(2, 13, '#a07888', 14, 1); for (const [x, h] of [[2, 6], [6, 8], [10, 7], [14, 5]]) { k.px(x, 12 - h, '#b08860', 3, h); k.px(x, 12 - h, '#f8f0d0', 2, h); k.px(x, 9 - h, '#f09030', 2, 3); k.px(x, 10 - h, '#f8f0a0', 1, 2); } } },
  waxdoor: { w: 16, h: 24, solid: [1, 1], paint: k => { k.px(0, 2, '#582c20', 16, 22); k.px(1, 3, '#e0a848', 14, 20); k.each((x, y) => { const s = Math.sin(x * 1.3) * 1.5 + y; return s < 9 + (x * 5 % 7) ? '#f8e8a8' : s < 13 + (x * 5 % 7) ? '#f0c868' : null; }, 1, 3, 15, 23); for (const [x, y] of [[4, 15], [10, 12], [8, 19]]) { k.px(x, y, '#b87030', 3, 2); k.px(x, y, '#f8f0c0'); } k.px(0, 2, '#f8f8d8', 16, 1); } },
  draught: { w: 16, h: 16, solid: [0, 0], frames: 8, paint: (k, o, st) => { const t = +st || 0; k.each((x, y) => { const s = Math.sin((x - t * 2) * .785 + y * .5) + (y % 5 === 1 ? .6 : -1.2); return s > 1.1 ? '#e8f8f8' : s > .7 ? '#98c8d8' : null; }); } },
  cocoon: { w: 16, h: 32, solid: [1, 1], paint: k => { shadow(k, 16, 32); k.ball(8, 18, 7.5, 13.5, ['#804820', '#c88838', '#f0c868', '#f8f0b8'], { rim: '#402020' }); k.ball(8, 12, 4, 4.6, ['#886050', '#c8a080', '#f0d8b0'], { rim: '#a06830' }); k.px(6, 12, '#402020', 2, 1); k.px(9, 12, '#402020', 2, 1); k.px(7, 15, '#804838', 3, 1); for (const y of [20, 24, 27]) k.px(4, y, '#a86830', 9, 1); } },
  honeycell: { w: 16, h: 20, solid: [1, 1], light: { r: 22, y: 10, color: 'warm' }, paint: k => { k.px(3, 1, '#482028', 10, 19); k.px(1, 4, '#482028', 14, 13); k.px(3, 2, '#d89840', 10, 17); k.px(2, 5, '#d89840', 12, 11); k.px(4, 4, '#a04818', 8, 13); k.px(3, 6, '#a04818', 10, 9); k.px(4, 8, '#f0a028', 8, 9); k.px(4, 8, '#f8e080', 8, 1); k.px(5, 10, '#f8d058', 2, 4); } },
  hive: { w: 40, h: 46, solid: [0, 0], paint: k => { shadow(k, 40, 46); for (let y = 0; y < 42; y++) { const u = (41 - y) / 42, q = Math.round(Math.sqrt(1 - u * u) * 17 + Math.sin(y * .7) * .8) + 1; k.px(20 - q, y + 2, '#381820', q * 2, 1); k.px(21 - q, y + 2, y % 6 > 3 ? '#885028' : '#c88838', q * 2 - 2, 1); if (y % 6 < 4) k.px(22 - q, y + 2, y % 6 ? '#e0b058' : '#f8e098', Math.max(1, q - 5), 1); } k.ball(20, 38, 6, 8, ['#180c18', '#281420'], { rim: '#583020' }); for (const [x, y] of [[10, 18], [28, 12], [26, 26], [13, 29], [19, 8]]) { k.px(x, y, '#281420', 4, 3); k.px(x + 1, y + 1, '#f8c848', 2, 1); } for (const [x, y] of [[2, 12], [35, 8], [37, 22], [5, 4]]) { k.px(x, y, '#281820', 2, 1); k.px(x, y - 1, '#e8f0f0', 2, 1); } k.px(8, 1, '#e8f0f8', 24, 1); k.px(12, 0, '#f8f8f8', 16, 2); } },
  // ---- the travelling players
  bigtop: { w: 42, h: 40, solid: [0, 0], paint: k => { shadow(k, 42, 40); const tent = (x0, w, top, h, a, b) => { for (let y = 0; y < h; y++) { const q = y < h * .55 ? Math.round(2 + (y / (h * .55)) ** 1.4 * (w / 2 - 2)) : w / 2 | 0; for (let d = -q; d < q; d++) { const s = Math.floor((d / q + 1) * 3.99), c = s % 2 ? a : b; k.px(x0 + d, top + y, d === -q || d === q - 1 ? '#301828' : c[d < -q * .3 ? 1 : 0], 1, 1); } if (y === Math.round(h * .55)) k.px(x0 - q, top + y, '#f0c860', q * 2, 2); } k.px(x0 - 1, top - 5, '#301828', 2, 6); k.px(x0 + 1, top - 5, '#f8c848', 6, 3); }; tent(31, 20, 14, 24, ['#305088', '#5888c8'], ['#d0c8b8', '#f8f0d8']); tent(14, 28, 6, 32, ['#a02838', '#d85050'], ['#d8c8b0', '#f8f0d8']); k.px(11, 27, '#201020', 7, 12); } },
  tent: { w: 52, h: 48, solid: [3, 2], paint: (k, o) => { shadow(k, 52, 48); const a = { blue: ['#284880', '#5080c0'], green: ['#286048', '#58a070'], gold: ['#a86828', '#e0a848'] }[o.roof] || ['#982838', '#d85050'], b = ['#c8b8a8', '#f8f0d8']; for (let y = 0; y < 42; y++) { const q = y < 22 ? Math.round(2 + (y / 22) ** 1.3 * 23) : 24; for (let d = -q; d < q; d++) { const s = Math.floor((d / q + 1) * 4.99), c = s % 2 ? b : a; k.px(26 + d, y + 5, d === -q || d === q - 1 ? '#301828' : c[d < -q * .25 ? 1 : 0]); } } for (let x = 2; x < 50; x++) k.px(x, 27 + (x % 8 < 4 ? 1 : 0), '#f0c860', 1, 3); k.px(25, 0, '#301828', 2, 6); k.px(27, 0, '#f8c848', 8, 4); k.each((x, y) => (Math.abs(x - 26) < (y - 26) * .38 ? '#180c18' : null), 16, 27, 37, 47); } },
  playhouse: { w: 116, h: 104, solid: [7, 4], light: { r: 70, y: 74, color: 'warm' }, paint: k => { shadow(k, 116, 104);
    k.px(4, 34, '#281828', 108, 68); k.px(6, 36, '#b87858', 104, 64); for (let y = 38; y < 100; y += 5) for (let x = 6 + y % 2 * 4; x < 110; x += 9) k.px(x, y, '#98584c', 8, 1); k.px(0, 28, '#281828', 116, 9); k.px(1, 29, '#f0d8a0', 114, 3); k.px(1, 32, '#c09058', 114, 4);
    k.each((x, y) => (Math.abs(x - 58) < (y - 2) * 1.9 && y < 29 ? (Math.abs(x - 58) > (y - 5) * 1.9 || y > 26 ? '#f0d8a0' : '#80283c') : null), 0, 2, 116, 30); k.ball(50, 19, 6, 6.5, ['#c8b090', '#f8f0d8'], { rim: '#281828' }); k.ball(66, 19, 6, 6.5, ['#a09088', '#d8ccc0'], { rim: '#281828' }); for (const [x, s] of [[50, 1], [66, -1]]) { k.px(x - 3, 17, '#281828', 2, 2); k.px(x + 1, 17, '#281828', 2, 2); for (let i = -3; i < 4; i++) k.px(x + i, 22 + Math.round(s * (1 - i * i * .22)), '#281828'); }
    for (const x of [12, 30, 82, 100]) { k.px(x - 4, 37, '#281828', 9, 64); k.px(x - 3, 37, '#c8b898', 7, 63); k.px(x - 3, 37, '#f8f0d8', 3, 63); k.px(x + 3, 37, '#907870', 1, 63); k.px(x - 5, 37, '#f0d8a0', 11, 3); k.px(x - 5, 97, '#f0d8a0', 11, 4); }
    k.px(36, 48, '#281828', 44, 53); for (let x = 37; x < 79; x++) { const s = Math.sin(x * .9); k.px(x, 49, s > .4 ? '#d84848' : s > -.4 ? '#a82038' : '#681428', 1, 22 + Math.abs(x - 58) * 1.2 | 0); } k.px(36, 47, '#f0c860', 44, 3); k.px(50, 74, '#100810', 16, 27); for (let x = 38; x < 80; x += 5) { k.px(x, 44, '#f8f0a0', 2, 2); } for (const x of [18, 88]) { k.px(x, 56, '#281828', 9, 15); k.px(x + 1, 57, '#f0e8c8', 7, 13); k.px(x + 2, 59, '#a82038', 5, 2); k.px(x + 2, 63, '#584058', 5, 1); k.px(x + 2, 66, '#584058', 4, 1); } } },
  ticketbooth: { w: 32, h: 42, solid: [2, 1], light: { r: 34, y: 18, color: 'warm' }, paint: k => { shadow(k, 32, 42); k.px(1, 8, '#301828', 30, 33); k.px(2, 9, '#a82840', 28, 31); for (let x = 4; x < 30; x += 6) k.px(x, 27, '#d85858', 3, 13); k.px(0, 3, '#301828', 32, 7); for (let x = 0; x < 32; x++) k.px(x, 4, (x >> 2) % 2 ? '#f8f0d8' : '#d84848', 1, 5); k.px(6, 12, '#201020', 20, 13); k.px(7, 13, '#584060', 18, 11); k.px(4, 25, '#f0c860', 24, 2); } },
  playbill: { w: 16, h: 24, solid: [1, 1], paint: k => { k.px(1, 1, '#301828', 14, 21); k.px(2, 2, '#f0e0b8', 12, 19); k.px(3, 4, '#a82038', 10, 2); k.px(4, 8, '#58404c', 8, 1); k.ball(8, 13, 3, 3.4, ['#907870', '#f8f8f0'], { rim: '#301828' }); k.px(4, 18, '#58404c', 8, 1); k.px(2, 22, '#402020', 2, 2); k.px(12, 22, '#402020', 2, 2); } },
  seats: { w: 16, h: 18, solid: [1, 1], paint: k => { k.px(1, 2, '#281020', 14, 16); k.px(2, 3, '#a82038', 12, 9); k.px(2, 3, '#d85050', 12, 2); k.px(1, 11, '#281020', 14, 1); k.px(2, 12, '#801830', 12, 3); k.px(0, 8, '#d09840', 2, 8); k.px(14, 8, '#d09840', 2, 8); k.px(7, 6, '#d09840', 2, 2); } },
  footlights: { w: 16, h: 12, solid: [1, 1], light: { r: 24, y: 2, color: 'warm' }, paint: k => { for (const x of [1, 9]) { k.ball(x + 3, 7, 3.6, 4.4, ['#906030', '#e0b048', '#f8f0a8'], { rim: '#301828' }); k.px(x + 2, 2, '#f8f8d0', 3, 3); } } },
  scenerope: { w: 16, h: 34, solid: [1, 1], states: ['', 'forest', 'sea', 'palace'], paint: (k, o, st) => { const c = { forest: ['#286048', '#70b868'], sea: ['#284880', '#68a8e0'], palace: ['#982838', '#f0a048'] }[st] || ['#685868', '#b0a0a8']; for (const x of [4, 11]) { k.px(x, 0, '#281c20', 3, 24); for (let y = 0; y < 24; y += 2) k.px(x + 1, y + (x & 1), '#d8b878'); } k.px(1, 22, '#281c20', 14, 11); k.px(2, 23, c[0], 12, 9); k.px(2, 23, c[1], 12, 3); k.px(4, 27, '#f8f0d0', 8, 1); k.px(4, 29, '#f8f0d0', 6, 1); } },
  flattree: { w: 18, h: 36, solid: [1, 1], paint: k => { k.px(7, 20, '#402018', 5, 15); k.px(8, 20, '#986038', 2, 15); k.ball(9, 12, 8.8, 11.6, ['#205840', '#388850', '#70b860', '#b8e088'], { rim: '#102828' }); for (const [x, y] of [[5, 8], [11, 6], [9, 14], [4, 15], [13, 13]]) k.px(x, y, '#d8f0a0', 2, 1); k.px(14, 24, '#685040', 1, 11); k.px(12, 33, '#685040', 6, 2); } },
  flatwave: { w: 18, h: 22, solid: [1, 1], paint: k => { k.each((x, y) => { const h = 7 + Math.sin(x * .8) * 3; if (y < h) return null; return y < h + 1.4 ? '#102848' : y < h + 4 ? '#f0f8f8' : Math.sin(x * .8 + y * .7) > .3 ? '#78b8e0' : y < 15 ? '#3878b8' : '#285090'; }); k.px(14, 12, '#685040', 1, 10); } },
  flatwall: { w: 18, h: 36, solid: [1, 1], paint: k => { k.px(0, 4, '#281828', 18, 31); for (const x of [0, 7, 13]) k.px(x, 1, '#281828', 5, 6); for (const x of [1, 8, 14]) k.px(x, 2, '#d8c8d0', 3, 4); k.px(1, 6, '#b09cb0', 16, 28); for (let y = 8; y < 34; y += 5) for (let x = 1 + y % 2 * 3; x < 16; x += 7) { k.px(x, y, '#887090', 6, 1); k.px(x, y + 1, '#d8c8d0', 5, 1); } k.px(6, 14, '#281828', 6, 9); k.px(7, 15, '#f8d868', 4, 7); } },
  flatbridge: { w: 16, h: 16, solid: [0, 0], paint: (k, o) => { const c = { sea: ['#284878', '#5890c8', '#a8d8f0'], palace: ['#702838', '#c04848', '#f0c060'] }[o.look] || ['#684028', '#b87848', '#e8c088']; for (let x = 0; x < 16; x += 4) { k.px(x, 1, c[1], 3, 14); k.px(x, 1, c[2], 1, 14); k.px(x + 3, 1, c[0], 1, 14); } k.px(0, 0, c[0], 16, 1); k.px(0, 15, c[0], 16, 1); } },
  spotlight: { w: 16, h: 16, solid: [0, 0], light: { r: 46, y: 8, color: 'warm' }, paint: k => k.each((x, y) => { const d = Math.hypot(x - 7.5, (y - 7.5) * 1.2); return d < 7.8 && d > 6.6 ? '#f8e8a8' : d <= 6.6 && dith(x, y) > .1 ? '#a88868' : null; }) },
  trunk: { w: 16, h: 18, solid: [1, 1], paint: k => { k.px(0, 3, '#281820', 16, 15); k.px(1, 4, '#8c4c38', 14, 13); k.px(1, 4, '#c07850', 14, 3); k.px(3, 3, '#d8a848', 2, 15); k.px(11, 3, '#d8a848', 2, 15); k.px(7, 8, '#f8d868', 2, 3); k.px(6, 13, '#f0e8c8', 4, 2); } },
  usher: { w: 18, h: 42, solid: [1, 1], paint: k => { k.px(4, 17, '#280c18', 10, 21); k.px(5, 18, '#a02038', 8, 20); k.px(5, 18, '#d84848', 2, 20); k.px(8, 18, '#f0c860', 2, 16); for (const y of [20, 24, 28]) { k.px(6, y, '#f8f0a0'); k.px(11, y, '#f8f0a0'); } for (const s of [-1, 1]) { k.px(9 + s * 6 - 1, 18, '#280c18', 3, 17); k.px(9 + s * 6, 18, '#801830', 1, 14); k.px(9 + s * 6 - 1, 32, '#f8f0e8', 3, 4); } k.ball(9, 11, 5, 6.4, ['#a89898', '#e0d8d0', '#f8f8f0'], { rim: '#281820' }); k.px(4, 2, '#280c18', 10, 5); k.px(5, 2, '#c03040', 8, 4); k.px(4, 6, '#f0c860', 10, 1); k.px(6, 10, '#180c18', 2, 2); k.px(10, 10, '#180c18', 2, 2); k.px(5, 13, '#180c18', 8, 3); for (let x = 6; x < 13; x += 2) k.px(x, 13, '#f8f8f0', 1, 3); k.px(5, 38, '#180c18', 3, 3); k.px(10, 38, '#180c18', 3, 3); } },
  well: { w: 32, h: 38, solid: [2, 1], paint: k => { shadow(k, 32, 38); k.ball(16, 28, 15, 9, R.stone, { rim: R.stone[0], tex: .1 }); k.ball(16, 24, 11, 5, ['#102040', '#204880']); k.px(3, 8, R.wood[0], 4, 18); k.px(25, 8, R.wood[0], 4, 18); k.px(4, 8, R.wood[3], 2, 18); k.px(26, 8, R.wood[3], 2, 18); for (let i = 0; i < 9; i++) k.px(0 + (8 - i) * .7 | 0, i + 1, i === 0 || i === 8 ? R.roof[0] : R.roof[i % 3 ? 2 : 1], 32 - ((8 - i) * .7 | 0) * 2, 1); } },
  sign: { w: 16, h: 18, solid: [1, 1], paint: k => { k.px(6, 10, R.wood[0], 4, 8); k.px(7, 10, R.wood[2], 2, 7); k.px(0, 1, R.wood[0], 16, 11); k.px(1, 2, R.wood[3], 14, 9); k.px(1, 2, R.wood[4], 14, 1); k.px(3, 5, R.wood[1], 9, 1); k.px(3, 8, R.wood[1], 7, 1); } },
  chest: { w: 16, h: 16, solid: [1, 1], states: ['closed', 'open'], paint: (k, o, st) => { k.px(1, 3, '#201010', 14, 13); k.px(2, 9, R.wood[2], 12, 6); k.px(2, 9, R.wood[3], 12, 1); if (st === 'open') { k.px(2, 4, '#100808', 12, 5); k.px(1, 1, '#201010', 14, 4); k.px(2, 2, R.wood[2], 12, 2); } else { k.px(2, 4, R.wood[3], 12, 4); k.px(2, 4, R.wood[4], 12, 1); k.px(2, 8, '#201010', 12, 1); k.px(6, 6, '#f8d860', 4, 5); k.px(7, 8, '#604010', 2, 2); } for (const x of [3, 12]) k.px(x, 4, '#d8a840', 1, 11); } },
  bed: { w: 16, h: 32, solid: [1, 2], paint: k => { k.px(0, 2, R.wood[0], 16, 30); k.px(1, 3, R.wood[3], 14, 4); k.px(1, 7, '#f0f0f8', 14, 24); k.px(3, 8, '#f8f8f8', 10, 6); k.px(3, 13, '#b8b8d0', 10, 1); k.px(1, 16, R.blue[2], 14, 14); k.px(1, 16, R.blue[3], 14, 2); k.px(1, 29, R.blue[0], 14, 2); } },
  table: { w: 32, h: 24, solid: [2, 1], paint: k => { k.px(2, 14, R.wood[0], 4, 10); k.px(26, 14, R.wood[0], 4, 10); k.px(0, 2, R.wood[0], 32, 15); k.px(1, 3, R.wood[3], 30, 10); k.px(1, 3, R.wood[4], 30, 1); k.px(1, 13, R.wood[2], 30, 3); k.px(7, 5, '#f0f0f8', 7, 5); k.px(8, 6, '#c89050', 5, 3); k.px(21, 2, '#a03838', 4, 6); k.px(21, 2, '#e87860', 2, 4); } },
  shelf: { w: 32, h: 30, solid: [2, 1], paint: k => { k.px(0, 0, R.wood[0], 32, 30); k.px(1, 1, R.wood[2], 30, 28); for (const y of [4, 16]) { k.px(2, y, '#281810', 28, 10); const cs = ['#c04848', '#4878b8', '#e0b048', '#48985a', '#8858a8']; for (let i = 0; i < 13; i++) if (i % 5 !== 4 || y > 9) k.px(3 + i * 2, y + 2 + i * 3 % 3, cs[(i * 3 + y) % 5], 2, 8 - i * 3 % 3); k.px(1, y + 10, R.wood[3], 30, 2); } } },
  hearth: { w: 32, h: 34, solid: [2, 1], light: { r: 52, y: 24, color: 'fire' }, paint: k => { k.px(0, 2, R.stone[0], 32, 32); for (let y = 3; y < 33; y += 5) for (let x = 1 - y % 2 * 3; x < 31; x += 7) k.px(Math.max(1, x), y, R.stone[2 + (x + y) % 2], 6, 4); k.px(0, 0, R.stone[4], 32, 4); k.px(7, 13, '#180c10', 18, 21); k.ball(16, 28, 7, 8, ['#b82818', '#e86020', '#f8a030', '#f8e080'], { light: .15 }); k.px(9, 31, R.wood[1], 14, 3); } },
  // shop furniture, stamped from js/art/scenery.js
  potions: { w: 32, h: 28, solid: [2, 1], paint: k => k.c.drawImage(scenery('potions'), 0, 0) },
  tomes: { w: 32, h: 28, solid: [2, 1], paint: k => k.c.drawImage(scenery('tomes'), 0, 0) },
  rack: { w: 32, h: 24, solid: [2, 1], paint: k => k.c.drawImage(scenery('rack'), 0, 0) },
  armor: { w: 16, h: 22, solid: [1, 1], paint: k => k.c.drawImage(scenery('armor'), 0, 0) },
  robe: { w: 16, h: 21, solid: [1, 1], paint: k => k.c.drawImage(scenery('robe'), 0, 0) },
  anvil: { w: 16, h: 13, solid: [1, 1], paint: k => k.c.drawImage(scenery('anvil'), 0, 0) },
  barrel: { w: 16, h: 17, solid: [1, 1], paint: k => k.c.drawImage(scenery('barrel'), 0, 0) },
  crate: { w: 16, h: 15, solid: [1, 1], paint: k => k.c.drawImage(scenery('crate'), 0, 0) },
  orb: { w: 16, h: 20, solid: [1, 1], paint: k => k.c.drawImage(scenery('orb'), 0, 0) },
  cauldron: { w: 16, h: 16, solid: [1, 1], paint: k => k.c.drawImage(scenery('cauldron'), 0, 0) },
  ledger: { w: 14, h: 7, solid: [1, 1], paint: k => k.c.drawImage(scenery('ledger'), 0, 0) },
  scales: { w: 14, h: 10, solid: [1, 1], paint: k => k.c.drawImage(scenery('scales'), 0, 0) },
  // scenes of the heroes' own tales
  note: { w: 10, h: 8, solid: [0, 0], paint: k => k.c.drawImage(scenery('note'), 0, 0) },
  lectern: { w: 16, h: 20, solid: [1, 1], states: ['', 'shut'], light: { r: 30, y: 6, color: 'cool' }, paint: (k, o, st) => k.c.drawImage(scenery(st === 'shut' ? 'lectern_shut' : 'lectern'), 0, 0) },
  bucket: { w: 12, h: 8, solid: [0, 0], paint: k => k.c.drawImage(scenery('bucket'), 0, 0) },
  duskling: { w: 20, h: 19, solid: [1, 1], states: ['', 'lit'], lit: { r: 46, y: 12, color: 'warm' }, paint: (k, o, st) => k.c.drawImage(scenery(st ? 'duskling_lit' : 'duskling'), st ? 0 : 3, 0) },
  brazier: { w: 16, h: 24, solid: [1, 1], states: ['', 'lit'], lit: { r: 52, y: 7, color: 'fire' }, paint: (k, o, st) => k.c.drawImage(scenery(st ? 'brazier_lit' : 'brazier'), 0, 0) },
  font: { w: 16, h: 24, solid: [1, 1], states: ['', 'lit'], lit: { r: 52, y: 7, color: 'cool' }, paint: (k, o, st) => k.c.drawImage(scenery(st ? 'font_lit' : 'font'), 0, 0) },
  sealdoor: { w: 32, h: 32, solid: [2, 1], paint: k => k.c.drawImage(creature('sealdoor'), 0, 0) },
  firewood: { w: 16, h: 12, solid: [1, 1], paint: k => k.c.drawImage(scenery('firewood'), 0, 0) },
  beacon: { w: 32, h: 44, solid: [2, 1], states: ['', 'lit'], lit: { r: 130, y: 12, color: 'fire' }, paint: (k, o, st) => k.c.drawImage(creature(st ? 'beacon1' : 'beacon0'), 0, 0) },
  bigflame: { w: 32, h: 44, solid: [2, 1], light: { r: 110, y: 16, color: 'warm' }, lit: { r: 130, y: 16, color: 'warm' }, paint: (k, o, st) => k.c.drawImage(creature(st ? 'flame1' : 'flame0'), 0, 0) },
  savelamp: { w: 12, h: 19, solid: [1, 1], light: { r: 44, y: 6, color: 'cool' }, paint: k => k.c.drawImage(scenery('savelamp'), 0, 0) },
  candles: { w: 9, h: 10, solid: [1, 1], light: { r: 40, y: 3, color: 'warm' }, paint: k => k.c.drawImage(scenery('candles'), 0, 0) },
  town: { w: 32, h: 30, solid: [0, 0], paint: k => { for (const [x, y, r] of [[1, 4, R.roof], [16, 2, R.blue], [8, 13, R.roof]]) { k.px(x + 1, y + 7, R.wood[0], 13, 9); k.px(x + 2, y + 7, R.plaster[2], 11, 8); k.px(x + 4, y + 10, '#f8c848', 2, 3); k.px(x + 8, y + 10, R.wood[1], 3, 5); for (let i = 0; i < 8; i++) k.px(x + Math.max(0, 5 - i), y + i, i === 7 ? r[0] : r[i % 3 ? 2 : 3], 15 - Math.max(0, 5 - i) * 2, 1); } } },
  // the glassworks: daylight on iron-footed mirrors, mirrors that lie, falling sand, and the Great Furnace
  glassworks: { w: 34, h: 40, solid: [0, 0], paint: (k, o) => { shadow(k, 34, 40); for (const [x, y] of [[5, 6], [24, 2]]) { k.px(x, y, '#381c28', 6, 24); k.px(x + 1, y, '#a05848', 3, 24); k.px(x + 1, y, '#d08868', 1, 24); k.px(x - 1, y, '#58303c', 8, 2); } k.px(1, 20, '#281420', 32, 19); k.px(2, 21, '#8c4840', 30, 17); for (let y = 22; y < 38; y += 3) for (let x = 2 + y % 2 * 3; x < 31; x += 6) k.px(x, y, '#6c343c', 5, 1); k.px(0, 18, '#384858', 34, 3); k.px(0, 18, '#88b0b8', 34, 1); for (const x of [5, 24]) { k.px(x, 25, '#183040', 6, 6); k.px(x + 1, 26, '#70c0c8', 2, 4); k.px(x + 1, 26, '#d8f8f0', 1, 2); } k.px(13, 26, '#180c18', 8, 12); k.px(14, 25, '#180c18', 6, 1); } },
  turnmirror: { w: 16, h: 30, solid: [1, 1], states: ['', 'turned'], paint: (k, o, st) => { k.ball(8, 28, 7, 2, ['#201420']); k.px(7, 22, '#504858', 2, 6); k.px(3, 27, '#685c70', 10, 2); if (st) { k.ball(8, 12, 7.5, 12, ['#a86830', '#e0b050'], { rim: '#38202c' }); k.ball(8, 12, 5.5, 10, ['#305878', '#68a0c0', '#b8e8f0', '#f8f8f8'], {}); k.px(5, 6, '#f8f8f8', 1, 7); k.px(7, 5, '#e0f8f8', 1, 4); } else { k.px(5, 1, '#38202c', 6, 23); k.px(6, 2, '#e0b050', 2, 21); k.px(8, 2, '#90c8d8', 1, 21); k.px(9, 2, '#a86830', 1, 21); } } },
  beamh: { w: 16, h: 16, solid: [0, 0], paint: k => { for (let x = 0; x < 16; x++) { k.px(x, 7, '#f8f8e0', 1, 2); if (x % 2) { k.px(x, 6, '#f8e8a0'); k.px(x, 9, '#f8e8a0'); } else if (x % 4 === 0) { k.px(x, 5, '#e0c070'); k.px(x, 10, '#e0c070'); } } }, light: { r: 20, y: 8, color: 'fire' } },
  beamv: { w: 16, h: 16, solid: [0, 0], paint: k => { for (let y = 0; y < 16; y++) { k.px(7, y, '#f8f8e0', 2, 1); if (y % 2) { k.px(6, y, '#f8e8a0'); k.px(9, y, '#f8e8a0'); } else if (y % 4 === 0) { k.px(5, y, '#e0c070'); k.px(10, y, '#e0c070'); } } }, light: { r: 20, y: 8, color: 'fire' } },
  sunport: { w: 16, h: 24, solid: [1, 1], light: { r: 40, y: 16, color: 'fire' }, paint: k => { k.px(0, 0, '#38202c', 16, 24); k.px(1, 1, '#685c70', 14, 22); k.px(1, 1, '#a898a8', 14, 1); k.ball(9, 16, 6, 6, ['#b87828', '#f8c850', '#f8f8d0'], { rim: '#281420' }); k.px(8, 14, '#f8f8f0', 8, 4); for (const [x, y] of [[3, 3], [12, 3], [3, 21], [12, 21]]) k.px(x, y, '#281420'); } },
  grate: { w: 16, h: 24, solid: [1, 1], paint: k => { k.px(0, 0, '#201420', 16, 24); for (let x = 1; x < 16; x += 4) { k.px(x, 0, '#504858', 2, 24); k.px(x, 0, '#9088a0', 1, 24); } for (const y of [4, 19]) k.px(0, y, '#685c70', 16, 2); k.ball(8, 12, 4, 4, ['#284868', '#70c0c8', '#e8f8f8'], { rim: '#181020' }); } },
  tallmirror: { w: 18, h: 34, solid: [1, 1], light: { r: 26, y: 18, color: 'cool' }, paint: k => { k.px(1, 2, '#38202c', 16, 32); k.px(2, 1, '#38202c', 14, 1); k.px(2, 2, '#a86830', 14, 31); k.px(2, 2, '#e0b050', 1, 31); k.px(2, 2, '#f8e090', 14, 1); k.px(4, 5, '#182848', 10, 26); k.each((x, y) => (Math.abs(x - 4 + (y - 5) * .5 - 6) < 1.6 || Math.abs(x - 4 + (y - 5) * .5 - 13) < 1 ? '#b8e0e8' : dith(x, y) > .2 ? '#5088a8' : '#305878'), 4, 5, 14, 31); k.ball(9, 3, 3, 2.5, ['#a86830', '#f8e090'], { rim: '#38202c' }); } },
  lever: { w: 16, h: 18, solid: [1, 1], states: ['', 'down'], paint: (k, o, st) => { k.px(2, 11, '#201420', 12, 7); k.px(3, 12, '#685c70', 10, 5); k.px(3, 12, '#a898a8', 10, 1); for (let i = 0; i < 10; i++) { const x = st ? 8 + i * .6 : 8 - i * .6; k.px(x | 0, 12 - i, '#281420', 3, 1); k.px((x | 0) + 1, 12 - i, '#c8a070'); } k.ball(st ? 14 : 3, 3, 2.4, 2.4, st ? ['#206848', '#58c080'] : ['#801828', '#e05848'], { rim: '#281420' }); } },
  sandfall: { w: 16, h: 32, solid: [1, 1], paint: k => { const r = rand(5); for (let x = 0; x < 16; x++) { const a = (x === 0 || x === 15) ? 3 : 0; for (let y = a; y < 30; y++) k.px(x, y, ['#a87840', '#d8a858', '#f0cc80', '#c89048'][(x * 5 + (y >> 2) * 3 + (r() * 1.4 | 0)) % 4]); } k.ball(8, 29, 8, 3, ['#b88848', '#e8c070', '#f8e0a0'], {}); k.px(0, 0, '#281420', 16, 2); } },
  bottles: { w: 32, h: 30, solid: [2, 1], paint: k => { shadow(k, 32, 30); k.px(0, 0, '#281420', 32, 30); k.px(1, 1, '#785040', 30, 28); k.px(2, 2, '#180c18', 28, 26); for (const y of [13, 27]) { k.px(1, y, '#a87050', 30, 2); for (let i = 0; i < 5; i++) { const h = 7 + (i * 3 + y) % 4, a = 3 + i * 5 + i % 2, c = [['#184858', '#3890a0', '#b0f0e8'], ['#601838', '#b84868', '#f8b8c0'], ['#584010', '#c89030', '#f8e890'], ['#203870', '#5078c8', '#c0d8f8']][(i * 3 + y) % 4]; k.px(a, y - h, c[0], 5, h); k.px(a + 1, y - h + 1, c[1], 3, h - 1); k.px(a + 1, y - h + 1, c[2], 1, 3); k.px(a + 2, y - h - 1, c[1]); } } } },
  glassfurnace: { w: 80, h: 76, solid: [5, 2], states: ['', 'lit'], lit: { r: 110, y: 50, color: 'fire' }, paint: (k, o, st) => {
    shadow(k, 80, 76); for (const x of [10, 58]) { k.px(x, 0, '#281420', 12, 36); k.px(x + 1, 0, '#7c3c3c', 10, 36); k.px(x + 2, 0, '#b87058', 3, 36); k.px(x - 1, 4, '#504858', 14, 3); k.px(x - 1, 4, '#9088a0', 14, 1); }
    k.ball(40, 50, 39, 32, ['#38202c', '#6c343c', '#8c4840', '#b87058', '#d89878'], { rim: '#1c101c', tex: .05, light: -.1 }); for (let y = 24; y < 74; y += 6) for (let x = 4 + y % 4 * 2; x < 76; x += 10) if (Math.hypot((x - 40) / 36, (y - 50) / 29) < .95) k.px(x, y, '#50283a', 8, 1);
    for (let a = 0; a < 13; a++) { const t = Math.PI + a / 12 * Math.PI; k.ball(40 + Math.cos(t) * 19, 58 + Math.sin(t) * 21, 3.4, 3.4, ['#685c70', '#b0a0b0'], { rim: '#1c101c' }); }
    k.each((x, y) => { const d = Math.hypot((x - 40) / 16, Math.min(0, y - 56) / 18); return d > 1 ? null : st ? (d < .35 && y > 52 ? '#f8f8c8' : d < .6 ? '#f8d050' : d < .82 ? '#f08020' : '#a02010') : d > .8 ? '#281420' : '#0c0810'; }, 22, 36, 58, 76);
    for (const [x, y] of [[14, 52], [66, 52]]) { k.ball(x, y, 4, 4, st ? ['#a02010', '#f89028', '#f8f0a0'] : ['#100810', '#181018'], { rim: '#1c101c' }); } } },
  // the stilled mill: water that is only ever in one basin, red and blue cloth, looms, and the wheel
  millhouse: { w: 36, h: 40, solid: [0, 0], paint: k => { shadow(k, 36, 40); k.px(10, 14, '#281c30', 25, 25); k.px(11, 15, '#c8b090', 23, 23); for (const y of [20, 28]) k.px(11, y, '#785850', 23, 2); for (const x of [11, 21, 32]) k.px(x, 15, '#785850', 2, 23); for (let i = 0; i < 12; i++) k.px(21 - i, 3 + i, i % 3 ? '#486890' : '#304870', 3 + i * 2, 1); k.px(9, 15, '#203058', 27, 2); k.px(25, 23, '#281c30', 5, 5); k.px(26, 24, '#f8c848', 3, 3); k.px(20, 30, '#201828', 7, 9);
    for (let a = 0; a < 8; a++) for (let d = 0; d < 11; d++) k.px(10 + Math.cos(a * .785) * d | 0, 28 + Math.sin(a * .785) * d | 0, '#986030', 2, 1); k.each((x, y) => { const d = Math.hypot(x - 10.5, y - 28.5); return d > 10.5 || d < 8 ? null : d > 9.6 ? '#402030' : (x + y) % 3 ? '#a87048' : '#d8a870'; }, 0, 18, 22, 40); k.ball(10, 28, 2, 2, ['#402030', '#d8a870']); } },
  flood: { w: 16, h: 16, solid: [1, 1], paint: k => { k.px(0, 0, '#284878', 16, 16); for (const [x, y, w] of [[1, 2, 5], [9, 5, 6], [3, 9, 6], [11, 13, 4], [0, 14, 3]]) { k.px(x, y, '#4878a8', w, 1); k.px(x + 1, y + 1, '#203860', w, 1); } k.px(4, 3, '#a8d8e8', 2, 1); k.px(12, 10, '#88b8d8', 2, 1); } },
  pontoon: { w: 16, h: 16, solid: [0, 0], paint: k => { k.px(0, 0, '#284878', 16, 16); k.px(0, 1, '#201828', 16, 14); for (const y of [2, 6, 10]) { k.px(0, y, '#b88858', 16, 3); k.px(0, y, '#e0b880', 16, 1); k.px(5 + y % 4, y + 1, '#785040', 4, 1); } for (const x of [2, 13]) k.px(x, 1, '#e8e0c8', 1, 13); k.px(0, 15, '#a8d8e8', 16, 1); } },
  ledge: { w: 16, h: 16, solid: [1, 1], paint: k => { k.px(0, 0, '#181420', 16, 16); k.px(0, 0, '#705860', 16, 3); k.px(0, 3, '#485868', 16, 8); for (const x of [3, 9, 14]) k.px(x, 3, '#304050', 1, 8); k.px(2, 2, '#e8e0c8', 1, 9); k.px(13, 2, '#e8e0c8', 1, 7); } },
  valve: { w: 20, h: 24, solid: [1, 1], paint: k => { k.ball(10, 22, 8, 2, ['#201420']); k.px(8, 10, '#383048', 4, 13); k.px(9, 10, '#8888a0', 1, 13); for (let a = 0; a < 6; a++) for (let d = 0; d < 8; d++) k.px(10 + Math.cos(a * 1.047) * d | 0, 9 + Math.sin(a * 1.047) * d | 0, '#b03838', 2, 1); k.each((x, y) => { const d = Math.hypot(x - 9.5, y - 8.5); return d > 9 || d < 6.3 ? null : d > 8.2 ? '#381020' : x + y < 17 ? '#f08060' : '#b83840'; }, 0, 0, 20, 18); k.ball(10, 9, 2.4, 2.4, ['#585068', '#d8d8e0'], { rim: '#281828' }); } },
  redcloth: { w: 16, h: 32, solid: [1, 1], paint: k => cloth(k, ['#501028', '#882038', '#c03c48', '#e87868']) },
  bluecloth: { w: 16, h: 32, solid: [1, 1], paint: k => cloth(k, ['#182050', '#2c4088', '#4870b8', '#88b0e0']) },
  cord: { w: 16, h: 28, solid: [1, 1], states: ['', 'blue'], paint: (k, o, st) => { k.px(2, 0, '#281c30', 12, 5); k.px(3, 1, '#a88868', 10, 3); k.px(7, 4, '#281c30', 3, 16); k.px(8, 4, '#e8d8a8', 1, 16); for (let y = 5; y < 20; y += 3) k.px(8, y, '#a88858'); k.ball(8, 22, 4, 5, st ? ['#182050', '#4870b8', '#a8d0f0'] : ['#501028', '#c03c48', '#f8a088'], { rim: '#181020' }); } },
  loom: { w: 48, h: 42, solid: [3, 1], states: ['', 'on'], paint: (k, o, st) => { shadow(k, 48, 42); for (const x of [1, 42]) { k.px(x, 2, '#281c30', 5, 39); k.px(x + 1, 3, '#986840', 3, 37); k.px(x + 1, 3, '#d0a068', 1, 37); } for (const y of [2, 20]) { k.px(1, y, '#281c30', 46, 5); k.px(2, y + 1, '#a87848', 44, 3); k.px(2, y + 1, '#d8b078', 44, 1); } for (let x = 7; x < 42; x += 2) k.px(x, 7, st ? '#f8f0d8' : '#a098a0', 1, 13); k.px(6, 25, '#281c30', 36, 14); k.px(7, 25, st ? '#e8d8b0' : '#988c90', 34, 13); for (let y = 26; y < 38; y += 3) k.px(7, y, st ? '#f8f8e8' : '#b0a8a8', 34, 1); k.px(18, 14, '#281c30', 12, 4); k.px(19, 15, '#c04048', 10, 2); } },
  bolts: { w: 32, h: 30, solid: [2, 1], paint: k => { shadow(k, 32, 30); k.px(0, 0, '#281420', 32, 30); k.px(1, 1, '#785850', 30, 28); k.px(2, 2, '#180c18', 28, 26); for (const y of [2, 15]) { k.px(1, y + 11, '#a88068', 30, 2); for (let i = 0; i < 4; i++) { const c = [['#601830', '#b83848', '#f09080'], ['#203868', '#4870b0', '#a0c8e8'], ['#685848', '#c8b898', '#f8f0d8'], ['#284838', '#58886c', '#b0d0a0']][(i * 3 + y) % 4]; k.ball(6 + i * 7, y + 7, 3.6, 4, c, { rim: '#180c18' }); k.px(5 + i * 7, y + 7, c[0], 2, 1); } } } },
  dummy: { w: 16, h: 32, solid: [1, 1], paint: k => { k.ball(8, 30, 6, 2, ['#201420']); k.px(7, 22, '#785040', 2, 8); k.ball(8, 15, 6, 9, ['#383050', '#58507c', '#8880a8'], { rim: '#181020' }); k.px(8, 8, '#181020', 1, 15); for (let y = 9; y < 22; y += 3) k.px(7, y, '#f0e0b0', 3, 1); k.ball(8, 4, 3.4, 4, ['#806068', '#c0a098', '#f0e0c8'], { rim: '#181020' }); k.px(6, 4, '#181020'); k.px(9, 4, '#181020'); k.px(5, 6, '#b83848', 6, 1); } },
  hole: { w: 16, h: 16, solid: [0, 0], paint: k => { k.each((x, y) => { const d = Math.hypot((x - 7.5) / 7.5, (y - 8) / 6.5) + Math.sin(x * 2.1 + y) * .08; return d > 1 ? null : d > .84 ? '#a88070' : d > .7 ? '#382838' : '#08060c'; }, 0, 0, 16, 16); k.px(1, 6, '#c8a080', 4, 1); k.px(11, 11, '#c8a080', 4, 1); } },
  cogs: { w: 32, h: 34, solid: [2, 1], states: ['', 'on'], paint: (k, o, st) => { const cog = (x, y, r, t) => { for (let a = 0; a < t; a++) { const q = a * 2 * Math.PI / t + (st ? .25 : 0); k.px(x - 1.5 + Math.cos(q) * (r + 1) | 0, y - 1.5 + Math.sin(q) * (r + 1) | 0, '#c09060', 3, 3); } k.ball(x, y, r, r, ['#583840', '#906048', '#c89860', '#f0d098'], { rim: '#281828' }); k.ball(x, y, r * .55, r * .55, ['#201828', '#483040']); k.ball(x, y, 1.8, 1.8, ['#a0a0b0', '#e0e0e8']); }; cog(11, 20, 10, 10); cog(24, 9, 6.5, 8); } },
  greatwheel: { w: 96, h: 92, solid: [6, 2], states: ['', 'on'], paint: (k, o, st) => { k.px(0, 62, '#182848', 96, 30); const cx = 48, cy = 46; for (let a = 0; a < 12; a++) { const q = a * Math.PI / 6 + (st ? .2 : 0); for (let d = 0; d < 40; d++) k.px(cx - 1 + Math.cos(q) * d | 0, cy - 1 + Math.sin(q) * d | 0, d % 7 ? '#805040' : '#583838', 3, 3); for (let d = 34; d < 46; d++) for (let t = -1; t < 2; t++) k.px(cx + Math.cos(q) * d - Math.sin(q) * t | 0, cy + Math.sin(q) * d + Math.cos(q) * t | 0, t < 0 ? '#e0b078' : '#a87048', 2, 2); }
    k.each((x, y) => { const d = Math.hypot(x - cx, y - cy); return d > 42 || d < 26 || (d < 36 && d > 29) ? null : d > 41 || d < 27 ? '#301c28' : (Math.atan2(y - cy, x - cx) * 12 | 0) % 3 ? '#986048' : '#c08858'; }, 2, 0, 94, 92); k.ball(cx, cy, 7, 7, ['#383048', '#686880', '#a8a8b8', '#e0e0e8'], { rim: '#181020' });
    for (let x = 0; x < 96; x++) for (let y = 72 + (Math.sin(x * .3) * 2 | 0); y < 92; y++) k.px(x, y, y % 5 === 0 && (x + y) % 9 < 5 ? '#6898c0' : '#284878'); for (let x = 4; x < 92; x += 11) k.px(x, 73 + x % 3, '#c8e8f0', 5, 1); } },
  // the older dungeons: roots that fear fire, an ore cart, bellflowers, and a stair that turns
  roots: { w: 16, h: 26, solid: [1, 1], paint: k => { k.px(0, 22, '#181020', 16, 4); for (const [x, b, c] of [[1, 1.5, '#584038'], [5, -1.6, '#785848'], [9, 1.8, '#68483c'], [13, -1.2, '#8c6c50']]) for (let y = 0; y < 26; y++) { const q = x + Math.sin(y * .32 + x) * b | 0; k.px(q - 1, y, '#201420', 4, 1); k.px(q, y, c, 2, 1); k.px(q, y, '#a88860'); } for (const [x, y] of [[3, 6], [10, 11], [6, 18], [13, 20]]) { k.px(x, y, '#f0e0b0', 2, 1); k.px(x + 1, y - 1, '#f0e0b0'); } k.px(7, 9, '#e04828', 2, 1); k.px(2, 14, '#e04828', 2, 1); } },
  cart: { w: 26, h: 24, solid: [1, 1], paint: k => { shadow(k, 26, 24); k.px(2, 5, '#181020', 22, 14); for (let y = 6; y < 18; y++) { const d = y > 13 ? y - 13 : 0; k.px(3 + d, y, '#685c70', 20 - d * 2, 1); k.px(3 + d, y, '#a898a8', 2, 1); k.px(21 - d, y, '#403848', 2, 1); } k.px(2, 5, '#c0b0b8', 22, 1); for (const x of [8, 17]) k.px(x, 6, '#483c50', 1, 11); for (const [x, y, c] of [[4, 2, '#302838'], [9, 1, '#483c50'], [14, 2, '#281c30'], [18, 3, '#403448']]) k.ball(x + 2, y + 2, 4, 3, [c, '#786c80'], { rim: '#181020' }); for (const x of [7, 18]) k.ball(x, 20, 3.4, 3.4, ['#403848', '#9088a0', '#d0c8d0'], { rim: '#181020' }); } },
  // the harbour under the desert
  low_harbour: { w: 34, h: 40, solid: [0, 0], paint: k => { shadow(k, 34, 40); for (const x of [4, 14, 24]) { k.px(x, 20, '#281c30', 4, 19); k.px(x + 1, 20, '#806858', 2, 18); k.px(x + 1, 20, '#b89878', 1, 18); } k.px(0, 22, '#281c30', 33, 7); k.px(1, 23, '#987860', 31, 4); k.px(1, 23, '#d0b090', 31, 1); for (let x = 5; x < 32; x += 5) k.px(x, 23, '#604840', 1, 4); k.px(26, 2, '#281c30', 3, 20); k.px(27, 3, '#a08068', 1, 19); k.px(19, 2, '#281c30', 9, 2); k.px(18, 4, '#281c30', 7, 9); k.px(19, 5, '#406878', 5, 7); k.px(20, 6, '#90c0c0', 2, 4); k.px(0, 36, '#e8c890', 34, 4); k.px(3, 35, '#f0d8a8', 9, 1); k.px(20, 35, '#f0d8a8', 11, 1); } },
  shipribs: { w: 64, h: 54, solid: [4, 2], paint: k => { shadow(k, 64, 54); for (let i = 0; i < 6; i++) { const x = 4 + i * 10, h = [30, 42, 48, 46, 38, 26][i]; for (let y = 0; y < h; y++) { const t = y / h, a = x + Math.sin(t * 2.4) * 7 * (i < 3 ? -1 : 1) + (i < 3 ? 5 : 0) | 0, w = 3 + t * 2 | 0; k.px(a, 50 - h + y, '#1c1424', w + 2, 1); k.px(a + 1, 50 - h + y, '#685860', w, 1); k.px(a + 1, 50 - h + y, '#a89890', 1, 1); } } k.px(0, 44, '#1c1424', 64, 9); k.px(1, 45, '#584a54', 62, 7); k.px(1, 45, '#90807c', 62, 1); for (let x = 7; x < 62; x += 9) { k.px(x, 46, '#30242c', 1, 6); k.px(x + 2, 47, '#c8b8a0', 1, 1); } for (const x of [12, 33, 51]) { k.px(x, 41, '#386058', 2, 9); k.px(x + 2, 43, '#508070', 1, 6); } } },
  mast: { w: 44, h: 84, solid: [1, 1], paint: k => { shadow(k, 44, 84); k.px(19, 0, '#1c1424', 7, 83); k.px(20, 1, '#685860', 5, 81); k.px(20, 1, '#a89890', 1, 81); k.px(1, 12, '#1c1424', 42, 5); k.px(2, 13, '#786870', 40, 3); k.px(2, 13, '#b0a098', 40, 1); k.each((x, y) => { const d = y - 17, e = 30 + Math.sin(x * 1.3) * 5 - (x > 26 ? 9 : 0); return d > e || x > 18 && x < 27 || Math.sin(x * .9 + y * .7) + Math.sin(y * .31 + x * .2) > 1.72 ? null : d > e - 2 ? '#403c50' : Math.sin(x * .55 + y * .06) > .2 ? '#98a0a8' : '#707890'; }, 4, 17, 40, 54); for (const y of [30, 52, 70]) { k.px(18, y, '#c8b088', 9, 2); k.px(18, y + 1, '#786048', 9, 1); } } },
  rowboat: { w: 40, h: 22, solid: [2, 1], paint: k => { shadow(k, 40, 22); k.each((x, y) => { const u = Math.abs(x - 19.5) / 20, t = 3 + u * u * -3, b = 20 - u ** 3 * 12; return y < t || y > b ? null : y < t + 1 || y > b - 1 ? '#1c1424' : y < 9 - u * 3 ? '#30242c' : (y - 9) % 4 === 0 ? '#3c3038' : y < 11 ? '#a08c80' : '#685660'; }); k.px(10, 5, '#88746c', 3, 5); k.px(26, 5, '#88746c', 3, 5); k.px(15, 15, '#c8b8a0', 2, 2); } },
  anchor: { w: 28, h: 34, solid: [1, 1], paint: k => { shadow(k, 28, 34); const q = (x, y, w, h) => { k.px(x - 1, y - 1, '#181420', w + 2, h + 2); }; q(12, 6, 4, 24); q(6, 9, 16, 3); k.ball(14, 4, 4, 4, ['#485068', '#8890a0'], { rim: '#181420' }); k.px(13, 3, '#181420', 2, 2); k.each((x, y) => { const d = Math.hypot(x - 14, y - 18); return y < 20 || d > 12.5 || d < 8 ? null : d > 11.5 || d < 9 ? '#181420' : '#606880'; }); k.px(12, 6, '#606880', 4, 24); k.px(12, 6, '#a8b0bc', 1, 24); k.px(6, 9, '#606880', 16, 3); k.px(6, 9, '#a8b0bc', 16, 1); for (const x of [1, 23]) k.px(x, 18, '#606880', 4, 4); for (const [x, y] of [[13, 14], [8, 27], [19, 28]]) k.px(x, y, '#b07850', 2, 2); } },
  shipbell: { w: 20, h: 32, solid: [1, 1], states: ['', 'rung'], paint: (k, o, st) => { shadow(k, 20, 32); for (const x of [1, 16]) { k.px(x, 2, '#1c1424', 3, 29); k.px(x + 1, 3, '#907c78', 1, 27); } k.px(0, 1, '#1c1424', 20, 4); k.px(1, 2, '#a08c84', 18, 2); const c = st ? ['#805028', '#d8a040', '#f8e090'] : ['#284848', '#508078', '#88b0a0']; for (let y = 0; y < 14; y++) { const w = y < 3 ? 2 + y : y > 11 ? 7 : 4.5 + y * .12; k.px(10 - w - 1, 6 + y, '#181420', w * 2 + 2, 1); k.px(10 - w, 6 + y, c[1], w * 2, 1); k.px(10 - w, 6 + y, c[2], 2, 1); k.px(10 + w - 2, 6 + y, c[0], 2, 1); } k.px(9 + (st ? 2 : 0), 20, '#181420', 3, 4); } },
  buoy: { w: 20, h: 32, solid: [1, 1], states: ['', 'lit'], lit: { r: 46, y: 6, color: 'warm' }, paint: (k, o, st) => { shadow(k, 20, 32); k.ball(10, 24, 8, 7, ['#481828', '#a03848', '#d86858', '#f0a888'], { rim: '#181020' }); k.px(2, 23, '#d8dce0', 16, 3); for (const x of [5, 14]) k.px(x, 9, '#1c1424', 1, 10); k.px(4, 9, '#1c1424', 12, 1); k.px(6, 2, '#1c1424', 8, 8); k.px(7, 3, st ? '#f8c848' : '#385060', 6, 6); k.px(8, 4, st ? '#ffffff' : '#587888', 2, 3); k.px(8, 0, '#1c1424', 4, 2); } },
  pierpost: { w: 12, h: 26, solid: [1, 1], paint: k => { shadow(k, 12, 26); k.px(1, 0, '#281c30', 10, 25); k.px(2, 1, '#806858', 8, 23); k.px(2, 1, '#c0a080', 2, 23); k.px(8, 1, '#584440', 2, 23); k.px(2, 1, '#d8c0a0', 8, 2); k.px(1, 9, '#e0d0a8', 10, 3); k.px(1, 11, '#a08860', 10, 1); } },
  coral: { w: 22, h: 24, solid: [1, 1], paint: k => { k.ball(11, 22, 9, 2, ['#181428']); for (const [a, b, c, h] of [[11, 22, 11, 20], [10, 16, 4, 11], [12, 14, 18, 11], [9, 11, 6, 8], [13, 9, 17, 7]]) for (let i = 0; i < h; i++) { const x = a + (c - a) * Math.min(1, i / (h * .5)) | 0; k.px(x - 1, b - i, '#481838', 4, 1); } for (const [a, b, c, h] of [[11, 22, 11, 20], [10, 16, 4, 11], [12, 14, 18, 11], [9, 11, 6, 8], [13, 9, 17, 7]]) for (let i = 0; i < h - 1; i++) { const x = a + (c - a) * Math.min(1, i / (h * .5)) | 0; k.px(x, b - i, i > h - 4 ? '#f8c0a8' : '#c05070', 2, 1); } } },
  helm: { w: 28, h: 34, solid: [1, 1], paint: k => { shadow(k, 28, 34); k.px(11, 18, '#1c1424', 6, 15); k.px(12, 18, '#806c70', 4, 14); for (let a = 0; a < 8; a++) for (let d = 3; d < 13; d++) { const x = 13 + Math.cos(a * .785) * d | 0, y = 13 + Math.sin(a * .785) * d | 0; k.px(x, y, '#604848', 2, 2); k.px(x, y, '#a88878'); } k.each((x, y) => { const d = Math.hypot(x - 13.5, y - 13.5); return d > 10 || d < 6.8 ? null : d > 9.2 || d < 7.6 ? '#281c30' : x + y < 26 ? '#d0b090' : '#906c60'; }); k.ball(13.5, 13.5, 3, 3, ['#805028', '#e0b060'], { rim: '#281c30' }); } },
  // for the errands
  farlight: { w: 20, h: 30, solid: [1, 1], light: { r: 40, y: 8, color: 'warm' }, paint: k => wayLight(k, 0) },
  falselight: { w: 20, h: 30, solid: [1, 1], frames: 16, light: { r: 40, y: 8, color: 'warm' }, paint: (k, o, st) => wayLight(k, Math.round(Math.sin(+st * Math.PI / 8) * 1.6)) },
  // a coffer with no lid, for somebody in particular; and a place where the ground has been turned over
  relic: { w: 24, h: 24, solid: [1, 1], states: ['', 'open'], light: { r: 26, y: 12, color: 'cool' }, paint: (k, o, st) => { shadow(k, 24, 24); k.px(1, 6, '#181028', 22, 17); k.px(2, 7, '#383058', 20, 15); k.px(2, 7, '#685c90', 20, 3); k.px(3, 7, '#a8a0c8', 18, 1); k.px(2, 20, '#282040', 20, 2); for (const x of [4, 18]) { k.px(x, 7, '#785020', 2, 15); k.px(x, 7, '#e0a848', 1, 15); } if (st) { k.px(6, 8, '#080410', 12, 8); k.px(7, 14, '#4870a0', 10, 2); k.px(9, 15, '#a8e0f0', 6, 1); } else { k.px(8, 9, '#181028', 8, 10); k.px(9, 10, '#587090', 6, 8); k.px(10, 11, '#a8e0f0', 4, 6); k.px(11, 12, '#f8f8f8', 2, 3); } } },
  xmark: { w: 16, h: 14, solid: [1, 1], paint: k => { k.ball(8, 9, 7, 4, ['#402838', '#704838', '#a87048', '#c89868'], { tex: .3 }); for (let i = 0; i < 8; i++) { k.px(4 + i, 4 + i, '#48102c', 2, 1); k.px(11 - i, 4 + i, '#48102c', 2, 1); k.px(4 + i, 3 + i, '#d04040', 2, 1); k.px(11 - i, 3 + i, '#e86050', 2, 1); } } },
  goat: { w: 24, h: 24, solid: [1, 1], states: ['', 'bell', 'snow'], paint: (k, o, st) => { shadow(k, 24, 24); const snow = st === 'snow', O = snow ? '#405888' : '#282038', A = snow ? '#90b0d8' : '#8890a8', B = snow ? '#c8e0f0' : '#d0d0d8', C = snow ? '#f8f8f8' : '#f8f4e8'; for (const x of [4, 8, 14, 17]) { k.px(x - 1, 15, O, 4, 9); k.px(x, 15, A, 2, 7); k.px(x, 22, '#403048', 2, 1); } k.ball(11, 13, 9, 6, [A, B, C], { rim: O, tex: .2 }); k.px(0, 8, O, 3, 5); k.px(1, 9, B, 2, 3); k.ball(18, 7, 5, 4.4, [A, B, C], { rim: O }); k.px(20, 7, O, 4, 4); k.px(20, 8, C, 3, 2); k.px(22, 8, '#c08080'); k.px(18, 5, O, 2, 2); k.px(18, 5, '#f8d860'); k.px(20, 11, O, 2, 4); k.px(20, 11, B, 1, 3); for (const [x, y] of [[14, 2], [13, 1], [12, 1], [11, 2], [10, 3]]) { k.px(x, y - 1, O, 2, 3); k.px(x, y, snow ? C : '#c8a878', 1, 1); } k.px(12, 6, O, 3, 3); k.px(12, 7, B, 2, 1); if (snow) { k.px(13, 10, '#b02838', 7, 3); k.px(13, 10, '#f07868', 7, 1); k.px(13, 13, '#b02838', 2, 5); } else if (st) { k.px(14, 11, '#b02838', 5, 2); k.px(15, 13, O, 4, 4); k.px(16, 13, '#f8d050', 2, 3); } } },
  chick: { w: 14, h: 15, solid: [1, 1], states: ['', 'odd'], paint: (k, o, st) => { shadow(k, 14, 15); const O = '#302038', [a, b, c] = st ? ['#382858', '#584880', '#8878b0'] : ['#c07828', '#f0b840', '#f8e898']; k.px(4, 11, O, 2, 4); k.px(8, 11, O, 2, 4); k.px(4, 12, '#e08848', 1, 2); k.px(8, 12, '#e08848', 1, 2); k.ball(7, 8, 5.5, 4.6, [a, b, c], { rim: O }); k.ball(8, 4, 3.8, 3.6, [a, b, c], { rim: O }); k.px(9, 3, O, 1, 2); k.px(11, 4, O, 3, 2); k.px(11, 4, '#f08038', 2, 1); if (st) { k.px(6, 3, '#f8f8f8', 2, 2); k.px(9, 3, '#f8f8f8', 2, 2); k.px(7, 3, O); k.px(10, 3, O); k.px(3, 0, '#f0b840', 1, 5); k.px(2, 1, '#f8e898', 1, 3); } else { k.px(6, 0, c, 1, 2); k.px(8, 0, c, 1, 1); } } },
  postbox: { w: 16, h: 28, solid: [1, 1], paint: k => { shadow(k, 16, 28); const O = '#201428'; k.px(6, 17, O, 4, 11); k.px(7, 17, '#806068', 2, 10); k.px(1, 3, O, 14, 16); k.px(3, 0, O, 10, 4); k.px(4, 1, '#f08068', 8, 2); k.px(2, 3, '#b82c40', 12, 15); k.px(2, 3, '#f08068', 12, 1); k.px(2, 4, '#d84850', 3, 13); k.px(12, 4, '#701c38', 2, 14); k.px(4, 6, O, 8, 3); k.px(4, 9, '#f08068', 8, 1); k.px(5, 11, '#f8f0d8', 6, 5); k.px(6, 12, '#988898', 4, 1); k.px(6, 14, '#988898', 3, 1); } },
  pigeonholes: { w: 32, h: 34, solid: [2, 1], paint: k => { k.px(0, 0, '#201428', 32, 34); k.px(1, 1, '#805040', 30, 32); k.px(1, 1, '#c89060', 30, 1); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = 2 + i * 7 + (i > 1 ? 1 : 0), y = 3 + j * 7; k.px(x, y, '#180c1c', 6, 5); k.px(x, y + 5, '#c89060', 6, 1); const n = (i * 7 + j * 5) % 4; if (n) { k.px(x + 1, y + 5 - n, '#e8dcc0', 3, n); k.px(x + 1, y + 5 - n, '#f8f8f0', 3, 1); if (n > 1) k.px(x + 2, y + 3, '#b82c40'); } if (n === 3) k.px(x + 4, y + 2, '#c0b098', 1, 3); } k.px(1, 31, '#583040', 30, 2); } },
  letters: { w: 24, h: 14, solid: [1, 1], paint: k => { shadow(k, 24, 14); for (const [x, y, c] of [[0, 7, '#c8b898'], [13, 7, '#d8c8a8'], [5, 8, '#f0e8d0'], [3, 3, '#e8dcc0'], [12, 3, '#f8f4e0'], [8, 0, '#f0e8d0']]) { k.px(x, y, '#302438', 10, 6); k.px(x + 1, y + 1, c, 8, 4); k.px(x + 2, y + 1, '#a09088'); k.px(x + 7, y + 1, '#a09088'); k.px(x + 3, y + 2, '#a09088', 4, 1); k.px(x + 4, y + 3, '#b82c40', 2, 1); } } },
  girder: { w: 18, h: 22, solid: [1, 1], paint: k => { shadow(k, 18, 22); for (const y of [0, 7, 14]) { k.px(0, y, '#201c30', 18, 8); k.px(1, y + 1, '#687088', 16, 6); k.px(1, y + 1, '#b0b8c8', 16, 1); k.px(1, y + 3, '#404860', 16, 2); k.px(1, y + 6, '#485068', 16, 1); for (const x of [2, 8, 14]) k.px(x, y + 2, '#d08848', 2, 1); } k.px(5, 0, '#907048', 2, 22); k.px(12, 0, '#907048', 2, 22); } },
  rails: { w: 16, h: 16, solid: [0, 0], paint: k => { for (let x = 1; x < 16; x += 5) { k.px(x, 2, '#402c30', 3, 13); k.px(x, 2, '#785848', 2, 12); } for (const y of [4, 11]) { k.px(0, y, '#302838', 16, 2); k.px(0, y, '#a8a0b0', 16, 1); } } },
  bellflower: { w: 20, h: 28, solid: [1, 1], states: ['red', 'blue', 'gold'], light: { r: 26, y: 10, color: 'cool' }, paint: (k, o, st) => { const c = { red: ['#601028', '#b83048', '#f08878', '#f8d8c0'], blue: ['#202860', '#4868b8', '#88b8e8', '#e0f0f8'], gold: ['#704010', '#c88828', '#f0d058', '#f8f8d0'] }[st || 'red']; k.ball(10, 26, 7, 2, ['#183020']); for (let y = 6; y < 27; y++) k.px(9 + Math.sin(y * .25) * 2 | 0, y, '#387040', 2, 1); for (const [x, s] of [[3, 1], [14, -1]]) for (let i = 0; i < 5; i++) k.px(x + i * s, 22 - i % 3, i % 2 ? '#58a050' : '#387040', 2, 3); for (let y = 0; y < 13; y++) { const w = (y > 10 ? y - 2 : 2 + Math.sqrt(y) * 1.5) | 0; k.px(10 - w, y + 1, c[0], w * 2, 1); k.px(11 - w, y + 1, c[1], w * 2 - 2, 1); k.px(11 - w, y + 1, c[2], Math.max(1, w - 2), 1); k.px(12 - w, y + 1, c[3]); } k.px(9, 14, '#f8f0b0', 2, 3); } },
  fernwall: { w: 16, h: 30, solid: [1, 1], paint: k => { k.px(0, 27, '#102818', 16, 3); for (const [x, l, c] of [[2, 1, '#286038'], [13, -1, '#205030'], [8, .2, '#388048'], [5, -.5, '#48984c'], [11, .6, '#2c6c3c']]) for (let i = 0; i < 27; i++) { const q = x + Math.sin(i * .16) * 3 * l | 0, y = 28 - i, w = Math.max(1, 5 - i * .16) | 0; k.px(q - w, y, c, w * 2 + 1, 1); if (i % 3 === 0) { k.px(q - w - 1, y - 1, '#78c060', 2, 1); k.px(q + w, y - 1, '#78c060', 2, 1); } k.px(q, y, '#a8d878'); } } },
  feather: { w: 14, h: 12, solid: [0, 0], states: ['', 'wing'], paint: (k, o, st) => { if (st) { k.ball(5, 6, 5, 4, ['#686078', '#b0a8c0', '#e8e0f0'], { rim: '#302840' }); k.px(4, 5, '#483c60', 2, 2); k.px(9, 4, '#8880a0', 2, 1); return; } for (let i = 0; i < 12; i++) { const y = 10 - i * .8 | 0, w = i < 3 ? 0 : 2; k.px(i, y - w, '#a86020', 2, w * 2 + 1); k.px(i, y - w + 1, '#f0b848', 2, Math.max(1, w * 2 - 1)); k.px(i, y, '#f8f0c0', 2, 1); } } },
  gap: { w: 16, h: 16, solid: [1, 1], paint: k => { k.px(0, 0, '#08060c', 16, 16); k.px(2, 5, '#181420', 5, 1); k.px(9, 11, '#181420', 4, 1); } },
  spindle: { w: 18, h: 44, solid: [1, 1], paint: k => { k.ball(9, 41, 8, 3, ['#181020']); for (let x = 3; x < 15; x++) k.px(x, 0, ['#402838', '#704838', '#a87048', '#d8a868', '#f0d090', '#d8a868', '#b88050', '#986040', '#805038', '#683c38', '#502c34', '#382030'][x - 3], 1, 41); for (let y = 2; y < 40; y += 6) for (let x = 3; x < 15; x++) k.px(x, y + (x >> 1) % 6, '#402838'); for (const y of [0, 20, 37]) { k.px(2, y, '#302838', 14, 4); k.px(2, y, '#b0a8b8', 14, 1); } } },
  fogbell: { w: 48, h: 52, solid: [3, 2], paint: k => { shadow(k, 48, 52); for (const x of [1, 42]) { k.px(x, 2, '#281820', 5, 49); k.px(x + 1, 2, '#986840', 3, 48); k.px(x + 1, 2, '#c89858', 1, 48); } k.px(0, 1, '#281820', 48, 6); k.px(1, 2, '#a87848', 46, 4); k.px(1, 2, '#d8a868', 46, 1); k.px(20, 6, '#383040', 8, 5); for (let y = 0; y < 30; y++) { const w = y < 5 ? 5 + y * 1.4 : y > 24 ? 13 + (y - 24) * .9 : 12 + y * .05; k.px(24 - w, 10 + y, '#201c28', w * 2, 1); for (let x = -w + 1 | 0; x < w - 1; x++) { const t = (x + w) / (w * 2); k.px(24 + x, 10 + y, t < .12 ? '#488070' : t < .3 ? '#90c0a0' : t < .42 ? '#d8e8c0' : t < .62 ? '#689c88' : t < .82 ? '#3c6c68' : '#284850'); } } k.px(11, 33, '#284850', 26, 1); k.ball(24, 43, 4, 4, ['#383040', '#807888', '#c8c0c8'], { rim: '#181020' }); } },
  // the foundry's belts and the Conclave's examination halls
  belt: { w: 16, h: 16, solid: [0, 0], frames: 4, paint: (k, o, st) => { const d = st.slice(0, -1), f = +st.slice(-1) * 2, v = d === 'up' || d === 'down', s = d === 'left' || d === 'up' ? -1 : 1, put = (a, b, c, w, h) => v ? k.px(b, a, c, h, w) : k.px(a, b, c, w, h);
    put(0, 1, '#181420', 16, 14); put(0, 3, '#3c3444', 16, 10); for (const y of [1, 13]) { put(0, y, '#786c80', 16, 2); put(0, y, '#b0a4b0', 16, 1); } for (let x = 0; x < 16; x += 4) { put(x, 1, '#483c50', 1, 2); put(x, 13, '#483c50', 1, 2); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) for (let w = 0; w < 2; w++) { const x = (((s > 0 ? i : 4 - i) + w + r * 8 + s * f) % 16 + 16) % 16; put(x, 3 + i, w ? '#e0a040' : '#a86830', 1, 1); put(x, 12 - i, w ? '#e0a040' : '#a86830', 1, 1); } } },
  ingots: { w: 16, h: 16, solid: [1, 1], light: { r: 22, y: 8, color: 'fire' }, paint: (k, o) => { const c = { red: ['#602820', '#b05838', '#e89868', '#f8d8b0'], grey: ['#404858', '#8090a0', '#b8c8d0', '#f0f8f8'], wax: ['#806030', '#d0a850', '#f0d890', '#f8f8e0'] }[o.facing || 'red']; shadow(k, 16, 16); for (const [x, y] of [[0, 10], [8, 10], [4, 5]]) { k.px(x, y, '#181020', 8, 6); k.px(x + 1, y + 1, c[1], 6, 4); k.px(x + 1, y + 1, c[2], 6, 1); k.px(x + 1, y + 1, c[3], 2, 1); k.px(x + 1, y + 4, c[0], 6, 1); } } },
  crucible: { w: 34, h: 40, solid: [2, 1], light: { r: 46, y: 20, color: 'fire' }, states: ['', 'done'], paint: (k, o, st) => { shadow(k, 34, 40); for (const x of [0, 30]) { k.px(x, 4, '#181020', 4, 35); k.px(x + 1, 4, '#685c70', 2, 34); k.px(x + 1, 4, '#a89cb0', 1, 34); } k.px(0, 2, '#181020', 34, 5); k.px(1, 3, '#786c80', 32, 3); k.px(1, 3, '#c0b0c0', 32, 1); k.px(16, 6, '#483c50', 2, 6); for (let y = 0; y < 20; y++) { const w = 12 - (y > 12 ? (y - 12) * .9 : 0) | 0; k.px(17 - w, 12 + y, '#181020', w * 2, 1); for (let x = -w + 1; x < w - 1; x++) k.px(17 + x, 12 + y, x < -w * .5 ? '#887880' : x < w * .2 ? '#605460' : '#403444'); } k.px(6, 12, '#a02818', 22, 3); k.px(7, 12, '#f07828', 20, 2); k.px(10, 12, '#f8d860', 12, 1); for (const [x, h] of [[9, 7], [14, 4], [23, 9]]) { k.px(x, 14, '#f07828', 2, h); k.px(x, 14, '#f8d860', 1, h - 2); } k.px(9, 34, '#302430', 16, 5); k.px(10, 34, '#806858', 14, 2); if (st === 'done') k.px(13, 34, '#f0c050', 8, 1); } },
  bellmould: { w: 32, h: 36, solid: [2, 1], paint: k => { shadow(k, 32, 36); for (let y = 0; y < 34; y++) { const w = (y < 6 ? 5 + y * 1.1 : y > 27 ? 12 + (y - 27) * .55 : 11 + y * .03) | 0; k.px(16 - w, y + 1, '#201420', w * 2, 1); for (let x = -w + 1; x < w - 1; x++) { const t = (x + w) / (w * 2); k.px(16 + x, y + 1, t < .2 ? '#c09070' : t < .45 ? '#a07058' : t < .75 ? '#785048' : '#503438'); } } for (const y of [9, 27]) { k.px(5, y, '#503438', 22, 1); k.px(5, y + 1, '#c89878', 22, 1); } for (const x of [10, 18]) { k.px(x, 13, '#201018', 5, 5); k.px(x + 1, 14, '#080408', 3, 4); } k.px(11, 21, '#201018', 11, 5); for (let x = 12; x < 22; x += 3) { k.px(x, 21, '#e0c8a0', 1, 2); k.px(x + 1, 24, '#c0a080', 1, 2); } } },
  desk: { w: 16, h: 19, solid: [1, 1], paint: k => { shadow(k, 16, 19); k.px(0, 5, '#201420', 16, 8); k.px(1, 6, '#a87048', 14, 4); k.px(1, 6, '#d8a068', 14, 1); k.px(1, 10, '#704838', 14, 2); for (const x of [1, 13]) { k.px(x, 12, '#201420', 2, 7); k.px(x, 12, '#805040', 1, 6); } k.px(4, 5, '#c8c0b0', 7, 4); k.px(4, 4, '#f8f0e0', 7, 4); for (const y of [5, 7]) k.px(5, y, '#8880a0', 5, 1); k.px(12, 2, '#302840', 2, 4); k.px(13, 0, '#e8e0f0', 1, 3); } },
  seal: { w: 16, h: 16, solid: [0, 0], light: { r: 26, y: 8, color: 'cool' }, paint: k => { k.ball(8, 8, 7.5, 7.5, ['#302858', '#5850a0', '#8880d0']); k.ball(8, 8, 5.5, 5.5, ['#181830']); for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) if ((x - 7.5) ** 2 + (y - 7.5) ** 2 < 24) k.px(x, y, x < 8 ? '#282040' : '#f0f0f8'); k.px(6, 5, '#f0f0f8', 2, 2); k.px(8, 9, '#282040', 2, 2); } },
  // under Oathkeep, and behind the three bolts
  icepillar: { w: 18, h: 30, solid: [1, 1], paint: k => { shadow(k, 18, 30); for (const [x, w, h, c] of [[1, 6, 17, 0], [11, 6, 13, 1], [5, 9, 28, 0]]) for (let y = 0; y < h; y++) { const q = Math.min(w, 2 + y * .9) | 0, a = x + (w - q >> 1), yy = 29 - h + y; k.px(a, yy, '#203858', q, 1); if (q > 2) { k.px(a + 1, yy, c ? '#6898b8' : '#80b0d0', q - 2, 1); k.px(a + 1, yy, '#e8f8f8', Math.max(1, q * .3 | 0), 1); k.px(a + q - 2, yy, '#486890', 1, 1); } } for (const [x, y] of [[9, 9], [8, 17], [11, 22]]) k.px(x, y, '#f8f8f8', 1, 3); } },
  trolley: { w: 18, h: 24, solid: [1, 1], paint: k => { shadow(k, 18, 24); k.px(0, 3, '#201420', 18, 18); k.px(1, 4, '#805040', 16, 16); k.px(1, 4, '#c08858', 16, 1); k.px(1, 4, '#a87048', 1, 16); for (const y of [6, 13]) { k.px(2, y, '#281820', 14, 6); const c = ['#a04048', '#486898', '#c0a058', '#507850', '#885880', '#b86840', '#587090']; for (let i = 0; i < 7; i++) { const h = 4 + (i * 3 + y) % 2; k.px(2 + i * 2, y + 6 - h, c[(i + y) % 7], 2, h); k.px(2 + i * 2, y + 7 - h, '#f0d8a0', 1, 1); } } k.px(0, 0, '#201420', 2, 5); k.px(16, 0, '#201420', 2, 5); k.px(0, 0, '#d0a068', 18, 2); for (const x of [3, 14]) k.ball(x, 22, 2.2, 2.2, ['#302838', '#8880a0', '#c8c0d0'], { rim: '#181020' }); } },
  plate: { w: 16, h: 16, solid: [0, 0], paint: k => { k.px(1, 1, '#201c38', 14, 14); k.px(2, 2, '#807098', 12, 12); k.px(2, 2, '#c8b8d8', 12, 1); k.px(2, 2, '#c8b8d8', 1, 12); k.px(3, 13, '#504468', 11, 1); k.px(13, 3, '#504468', 1, 11); k.px(5, 4, '#e0b860', 6, 8); k.px(6, 5, '#604c70', 4, 6); k.px(7, 5, '#e0b860', 1, 6); } },
  coatstand: { w: 20, h: 34, solid: [1, 1], paint: k => { shadow(k, 20, 34); k.px(9, 2, '#302030', 2, 31); for (let y = 0; y < 23; y++) { const w = y < 4 ? 4 + y : 7 + (y > 15 ? 1 : 0); k.px(10 - w, 6 + y, '#182038', w * 2, 1); k.px(11 - w, 6 + y, y % 5 === 4 ? '#405880' : '#587898', w * 2 - 2, 1); k.px(11 - w, 6 + y, '#a8c8d8', 2, 1); k.px(10, 6 + y, '#283858', 1, 1); } for (const y of [12, 17, 22]) k.px(12, y, '#e0c070', 1, 1); k.ball(10, 5, 5, 4, ['#384868', '#7890a8', '#c0d8e0'], { rim: '#182038' }); for (const [x, h] of [[4, 5], [8, 3], [13, 6], [16, 4]]) k.px(x, 28, '#e0f4f8', 1, h); } },
  // inside the Spire
  watcher: { w: 18, h: 42, solid: [1, 1], paint: k => { k.each((x, y) => { if (y < 2 || y > 40) return null; const q = Math.abs(x + .5 - 9), w = y < 13 ? 3.2 - Math.abs(y - 7) * .22 : y < 17 ? 1.6 : y < 34 ? 3.6 + (y - 17) * .13 + Math.sin(y * 1.1) * .4 : 5.6 + Math.sin(x * 2.1) * 1.4 - (y - 34) * .25; if (q > w) return null; return q > w - 1 ? '#080410' : ['#181028', '#281c40', '#382858'][Math.max(0, Math.min(2, Math.floor(1.6 - (x - 9) * .3 + dith(x, y) * .8)))]; }); for (const s of [-1, 1]) { for (let i = 0; i < 19; i++) k.px(9 + s * (5 + (i > 9 ? 1 : 0)) - (s < 0 ? 1 : 0), 17 + i, i > 15 ? '#685890' : '#181028'); k.px(9 + s * 7 - (s < 0 ? 1 : 0), 34, '#685890', 1, 4); k.px(9 + s * 2 - 1, 6, '#f8f8f8', 2, 2); k.px(9 + s * 2 - (s > 0 ? 1 : 0), 7, '#70e0f0'); } k.px(7, 10, '#080410', 4, 1); for (const x of [7, 9]) k.px(x, 10, '#b8a8d0'); } },
  twolamp: { w: 16, h: 28, solid: [1, 1], states: ['', 'hot'], light: { r: 30, y: 8, color: 'cool' }, lit: { r: 46, y: 8, color: 'fire' }, paint: (k, o, st) => { shadow(k, 16, 28); k.px(6, 15, '#201828', 4, 11); k.px(7, 15, '#786888', 1, 11); k.px(3, 25, '#201828', 10, 3); k.px(4, 25, '#9888a8', 8, 1); k.px(1, 13, '#201828', 14, 4); k.px(2, 14, '#181420', 6, 2); k.px(8, 14, '#f0e8f0', 6, 2); const c = st ? ['#a02818', '#f07028', '#f8c848', '#f8f8d0'] : ['#183078', '#3878c8', '#80d0f0', '#f0f8f8']; for (let y = 0; y < 13; y++) { const w = y < 8 ? y * .62 : 5 - (y - 8) * .5, a = Math.round(8 - w + Math.sin(y * 1.3) * .8); for (let x = a; x < a + Math.round(w * 2); x++) { const d = Math.abs(x - 7.5) + Math.abs(y - 9) * .5; k.px(x, y, c[d < 1.5 ? 3 : d < 2.8 ? 2 : d < 4.2 ? 1 : 0]); } } } },
  towershield: { w: 18, h: 30, solid: [1, 1], paint: k => { shadow(k, 18, 30); k.each((x, y) => { if (y > 28) return null; const q = Math.abs(x + .5 - 9), w = y < 4 ? 5 + y : y < 20 ? 8.4 : 8.4 - (y - 20) * .75; if (q > w) return null; if (q > w - 1 || y === 0) return '#181828'; if (q > w - 2.3) return x < 9 ? '#e0c070' : '#a07038'; const s = 2 - (x - 9) * .2 - y * .03 + dith(x, y) * .8; return ['#283850', '#405878', '#6080a0', '#98b8c8'][Math.max(0, Math.min(3, Math.floor(s)))]; }); k.px(6, 9, '#281c30', 6, 9); k.px(7, 10, '#e8c870', 4, 7); k.px(7, 10, '#f8f0b0', 1, 7); k.px(8, 12, '#685030', 2, 1); k.px(8, 14, '#685030', 2, 1); for (const [x, h] of [[4, 3], [13, 4]]) k.px(x, 24, '#d8f0f8', 1, h); } },
  // where travellers on the Unlit Shore sleep: one tent, one fire, no neighbours
  camp: { w: 32, h: 26, solid: [1, 1], light: { r: 46, y: 18, color: 'fire' }, paint: k => { shadow(k, 32, 26); for (let y = 0; y < 19; y++) { const w = 2 + y * .58 | 0; k.px(12 - w, 4 + y, '#282030', w * 2 + 1, 1); k.px(13 - w, 4 + y, y % 5 ? '#a89878' : '#887860', w, 1); k.px(13, 4 + y, '#584c50', Math.max(0, w - 1), 1); } k.px(11, 13, '#100c14', 4, 10); k.px(12, 1, '#282030', 1, 5); k.px(24, 21, R.wood[1], 7, 2); k.px(25, 15, '#f07820', 5, 6); k.px(26, 12, '#f8b038', 3, 7); k.px(27, 14, '#f8f0a0', 1, 5); } },
  cavemouth: { w: 16, h: 22, solid: [0, 0], paint: k => { k.ball(8, 13, 8, 12, R.rock, { rim: R.rock[0], tex: .12 }); k.ball(8, 17, 5, 7, ['#080810']); k.px(4, 20, '#080810', 8, 2); } },
  grove: { w: 28, h: 26, solid: [0, 0], paint: k => { for (const [x, y] of [[7, 10], [20, 9], [14, 15]]) { k.px(x - 1, y + 5, R.wood[1], 3, 6); k.ball(x, y, 7, 8, ['#0c2c30', '#185048', '#2c7860', '#60a878'], { rim: '#0c2028', tex: .15 }); } k.ball(14, 23, 4, 3, ['#080810']); } },
  lighthouse: { w: 18, h: 40, solid: [0, 0], paint: k => {
    k.ball(9, 37, 9, 3, R.rock, { rim: R.rock[0] }); k.each((x, y) => { if (y < 12 || y > 37) return null; const hw = 3.5 + (y - 12) * .09, d = x + .5 - 9; if (Math.abs(d) > hw) return null; if (Math.abs(d) > hw - 1) return R.stone[0]; const red = (y - 12) % 10 > 5; return red ? R.roof[d < 0 ? 3 : 2] : d < 0 ? '#f8f8f8' : '#b8b8d0'; });
    k.px(3, 11, R.stone[0], 12, 2); k.px(5, 5, '#201828', 8, 6); k.px(6, 6, '#586890', 6, 5); for (let i = 0; i < 5; i++) k.px(8 - i, i, R.roof[i === 4 ? 0 : 2], 2 + i * 2, 1); k.px(7, 32, '#201828', 4, 6); } },
  keep: { w: 34, h: 38, solid: [0, 0], paint: (k, o) => {
    const roof = o.roof === 'sand' ? ['#906830', ...R.sand] : R[o.roof || 'roof'], tower = (x, w, y) => { k.px(x, y, R.stone[0], w, 36 - y); k.px(x + 1, y + 1, R.stone[3], w - 2, 35 - y); k.px(x + 1, y + 1, R.stone[4], 2, 35 - y); k.px(x + w - 3, y + 1, R.stone[2], 2, 35 - y); const c = roof.length - 1; for (let i = 0; i < 9; i++) { const hw = i * w / 16 + .5; k.px(Math.round(x + w / 2 - hw), y - 8 + i, i === 8 ? roof[0] : roof[Math.min(c, i % 3 ? 1 : 2)], Math.round(hw * 2), 1); } };
    tower(1, 9, 17); tower(24, 9, 17); tower(10, 14, 10); k.px(1, 27, R.stone[0], 32, 10); k.px(2, 28, R.stone[3], 30, 8); for (let x = 2; x < 32; x += 6) k.px(x, 25, R.stone[4], 3, 3);
    k.px(13, 27, '#181020', 8, 10); k.px(15, 15, '#f8d060', 3, 5); k.px(4, 21, '#f8d060', 2, 3); k.px(28, 21, '#f8d060', 2, 3); } },
  spire: { w: 22, h: 52, solid: [0, 0], paint: k => { k.each((x, y) => { const hw = 1 + y * .15 + Math.sin(y * .55) * .8, d = x + .5 - 11 - Math.sin(y * .12) * 1.5; if (Math.abs(d) > hw || y > 49) return null; if (Math.abs(d) > hw - 1) return '#100818'; return ['#281838', '#483060', '#705090', '#a888c8'][Math.max(0, Math.min(3, Math.floor(2 - d * .4 + dith(x, y))))]; }); for (const y of [16, 26, 37]) k.px(10, y, '#80f0f8', 2, 4); k.ball(11, 49, 11, 3, R.rock, { rim: R.rock[0] }); } },
  boat: { w: 32, h: 34, solid: [2, 1], paint: k => { k.px(15, 1, R.wood[0], 3, 24); for (let i = 0; i < 18; i++) k.px(18, 3 + i, i % 5 === 4 ? '#c8c0a8' : '#f0ead8', 2 + i * .6 | 0, 1); for (let i = 0; i < 9; i++) k.px(1 + i * .8 | 0, 23 + i, i === 0 ? R.wood[4] : i === 8 ? R.wood[0] : R.wood[i % 3 ? 2 : 1], 30 - (i * .8 | 0) * 2, 1); k.px(3, 32, '#c0e8f8', 26, 1); } },
  strider: { w: 28, h: 30, solid: [1, 1], paint: (k, o) => { const side = o.facing === 'left', cv = birdCanvas(side ? 'side' : 'down', 0); k.c.drawImage(cv, 0, 0); } },
  airship: { w: 46, h: 44, solid: [3, 1], paint: k => k.c.drawImage(shipSide(), 0, 0) },
  beast: { w: 128, h: 120, solid: [4, 2], light: { r: 84, y: 60, color: 'cool' }, paint: (k, o) => { const m = monsterCanvas(db.enemies[o.enemy]); k.c.drawImage(m, 128 - m.width >> 1, 120 - m.height); } },      // the enemy itself, waiting
  lure: { w: 32, h: 30, solid: [2, 1], light: { r: 58, y: 12, color: 'warm' }, paint: k => { k.ball(16, 12, 8, 8, ['#b87818', '#f8c840', '#f8f0a0', '#ffffff'], { light: .2 }); for (const [x, y] of [[3, 9], [28, 9], [16, 0], [6, 20], [26, 20]]) k.px(x, y, '#f8f0a0', 2, 2); } },
  furnace: { w: 64, h: 56, solid: [4, 2], light: { r: 66, y: 34, color: 'fire' }, paint: k => { shadow(k, 64, 56); k.px(14, 0, R.stone[0], 10, 22); k.px(15, 1, R.stone[2], 8, 20); k.px(42, 4, R.stone[0], 9, 18); k.px(43, 5, R.stone[2], 7, 16); k.ball(32, 34, 31, 22, R.stone, { rim: R.stone[0], tex: .06, light: -.12 }); for (let x = 8; x < 58; x += 8) k.px(x, 22, '#d8a840', 2, 2); k.ball(32, 38, 15, 12, ['#100810'], { }); k.ball(32, 40, 11, 8, ['#a01810', '#e85018', '#f8a030', '#f8f0a0'], { light: .12, tex: .15 }); for (let x = 22; x < 44; x += 5) k.px(x, 28, R.stone[0], 2, 22); } },
  stairsdown: { w: 16, h: 16, solid: [0, 0], paint: k => { k.px(0, 0, R.cave[0], 16, 16); for (let i = 0; i < 4; i++) { k.px(1, 1 + i * 4, R.cave[4 - i], 14, 2); k.px(1, 3 + i * 4, R.cave[Math.max(0, 2 - i)], 14, 1); } } },
  stairsup: { w: 16, h: 16, solid: [0, 0], paint: k => { k.px(0, 0, R.cave[0], 16, 16); for (let i = 0; i < 4; i++) { k.px(1, 1 + i * 4, i ? R.cave[4] : '#a898b0', 14, 2); k.px(1, 3 + i * 4, R.cave[2], 14, 1); } }, light: { r: 30, y: 8, color: 'cool' } },
  spring: { w: 32, h: 20, solid: [2, 1], light: { r: 40, y: 10, color: 'fire' }, paint: k => { k.ball(16, 11, 16, 9, R.rock, { rim: R.rock[0], tex: .1 }); k.ball(16, 10, 12, 6, ['#a04818', '#e08030', '#f8c060', '#f8f0b0'], { light: .1 }); k.px(10, 8, '#fff8d8', 5, 1); k.px(18, 11, '#fff8d8', 4, 1); } },
  briar: { w: 72, h: 48, solid: [4, 2], light: { r: 60, y: 26, color: 'fire' }, paint: k => {
    const vine = [R.leaf[0], '#1c4830', '#2f7040', '#68a048'];
    for (const [cx, cy, rr, a0, a1, w] of [[36, 46, 32, 3.2, 6.2, 4.5], [30, 44, 22, 3.3, 6, 4], [44, 46, 24, 3.2, 5.9, 4], [36, 30, 18, .3, 2.9, 3.5]])
      for (let i = 0; i <= 44; i++) { const t = a0 + (a1 - a0) * i / 44, x = cx + Math.cos(t) * rr, y = cy + Math.sin(t) * rr * .95; k.ball(x, y, w, w, vine, { light: .04 }); if (i % 7 === 3) { k.px(x | 0, (y | 0) - w - 2, '#f0d060', 1, 4); k.px((x | 0) - 1, (y | 0) - w, '#a07828', 3, 2); } }
    for (const [x, y] of [[14, 28], [36, 14], [58, 26]]) { k.ball(x, y, 6, 5, ['#581038', '#a02058', '#e05080', '#f8a8b0'], { rim: '#381028' }); k.px(x - 1, y - 1, '#f8d860', 3, 2); }
  } },
  light: { w: 16, h: 16, solid: [0, 0], paint: k => { k.px(2, 0, '#c0d0f8', 12, 6); k.px(3, 6, '#90a8e0', 10, 5); k.px(4, 11, '#6078b8', 8, 5); }, light: { r: 34, y: 8, color: 'cool' } },
};
export function propCanvas(p, state = '') { return memo(`prop|${p.type}|${p.roof || ''}|${p.sign || ''}|${p.facing || ''}|${p.enemy || ''}|${state}`, () => { const d = PROPS[p.type], k = kit(d.w, d.h); d.paint(k, p, state); return k.cv; }); }

// ---- lighting: a multiply layer with soft, dithered pools of light ----
const LIGHT = { warm: [255, 214, 140], fire: [255, 170, 90], cool: [150, 180, 255], lantern: [255, 226, 170] };
const glow = (r, color) => memo(`glow|${r}|${color}`, () => {
  const k = kit(r * 2, r * 2), im = k.c.createImageData(r * 2, r * 2), col = LIGHT[color];
  for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) {
    const d = Math.hypot(x - r + .5, (y - r + .5) * 1.12) / r, a = Math.max(0, Math.min(1, Math.ceil((1.05 - d) * 7 + dith(x, y)) / 6)), i = (y * r * 2 + x) * 4;
    im.data.set([...col, d < 1 ? a * 255 : 0], i);
  }
  k.c.putImageData(im, 0, 0); return k.cv;
});
let lightCv;
export function drawLights(c, ambient, lights, w, h) {
  lightCv ||= kit(w, h); const l = lightCv.c;
  l.globalCompositeOperation = 'source-over'; l.fillStyle = ambient; l.fillRect(0, 0, w, h); l.globalCompositeOperation = 'lighter';
  for (const { x, y, r, color } of lights) if (x > -r && y > -r && x < w + r && y < h + r) l.drawImage(glow(r, color), Math.round(x - r), Math.round(y - r));
  c.globalCompositeOperation = 'multiply'; c.drawImage(lightCv.cv, 0, 0); c.globalCompositeOperation = 'source-over';
}

// ---- battle backdrops ----
/** The little flame in the leader's hand. */
export function drawTaper(c, x, y, frame) { const q = frame >> 3 & 1; c.fillStyle = '#b08860'; c.fillRect(x, y, 3, 7); c.fillStyle = '#f8f0d0'; c.fillRect(x, y, 2, 7); c.fillStyle = '#e87828'; c.fillRect(x - q + 1, y - 5, 2, 5); c.fillRect(x, y - 3, 3, 3); c.fillStyle = '#f8f0a0'; c.fillRect(x + 1, y - 3, 1, 3); }

export const BACKDROPS = ['hive', 'stage', 'seafloor', 'glassworks', 'mill', 'unlit', 'palewood', 'scorch', 'heart', 'field', 'forest', 'cave', 'tower', 'snow', 'page', 'night', 'gloom'];
export const backdrop = name => memo('bg|' + name, () => {
  const k = kit(256, 160), sky = { field: ['#3068b8', '#5898d8', '#90c8f0', '#d0e8f8'], forest: ['#183828', '#205038', '#2c6840', '#488850'], cave: ['#0c0a14', '#181420', '#221c2c', '#2c2434'], mill: ['#201828', '#2c2034', '#382a3c', '#443444'], hive: ['#200c14', '#38141c', '#582420', '#884024'], stage: ['#180818', '#280c20', '#38102c', '#481830'], seafloor: ['#08101c', '#0e1c30', '#142c44', '#1c4058'], tower: ['#282430', '#383440', '#484450', '#585060'], snow: ['#283058', '#405084', '#6880b0', '#a0b8d4'], page: ['#b8a8a8', '#d4c8b8', '#e8e0cc', '#f4f0e0'], night: ['#100c34', '#18144c', '#241c64', '#3c2c7c', '#604090'], gloom: ['#1c1838', '#2c2450', '#483868', '#70587c', '#a88090'], unlit: ['#08080c', '#14141c', '#24242c', '#3c3840', '#58505c'], palewood: ['#081420', '#0c2430', '#143c44', '#205458'], scorch: ['#100810', '#280c18', '#581820', '#a03820', '#e07828'], heart: ['#080410', '#14081c', '#280c28', '#481030', '#801838'], glassworks: ['#180c18', '#241420', '#38202c', '#482834'] }[name];
  const gr = name === 'cave' ? R.cave : name === 'mill' ? ['#302430', '#443440', '#584450', '#705860'] : name === 'hive' ? ['#602c20', '#885028', '#b07830', '#e0b050'] : name === 'stage' ? ['#382430', '#503438', '#705048', '#987060'] : name === 'seafloor' ? ['#28344c', '#344460', '#445874', '#5c7088'] : name === 'tower' ? R.wood.slice(0, 4) : name === 'snow' ? R.snow : name === 'night' ? ['#1c1848', '#28245c', '#383074', '#4c4490'] : name === 'gloom' ? R.gloom.slice(0, 4) : name === 'unlit' ? R.ash.slice(0, 4) : name === 'palewood' ? R.pale.slice(0, 4) : name === 'scorch' ? R.scorch.slice(0, 4) : name === 'heart' ? R.heart.slice(0, 4) : name === 'glassworks' ? ['#40303c', '#503c48', '#604c54', '#786468'] : name === 'page' ? ['#c8bcb0', '#e0d8c8', '#f0ecdc', '#f8f4e8'] : R.grass, hz = 78, r = rand(12);
  const band = (ramp, t, x, y) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(t * ramp.length + dith(x, y))))];
  k.each((x, y) => y < hz ? band(sky, y / hz, x, y) : y < hz + 3 ? gr[0] : null);
  if (name === 'field') {
    for (const [cx, cy, s] of [[40, 22, 1], [150, 14, .8], [215, 34, 1.1]]) for (const [dx, dy, rr] of [[-14, 3, 8], [0, 0, 12], [14, 4, 9]]) k.ball(cx + dx * s, cy + dy, rr * s * 1.3, rr * s * .7, ['#b8d8f0', '#e0f0f8', '#f8f8f8', '#f8f8f8']);
    k.each((x, y) => { const h = 52 + Math.abs((x * .9 + 20) % 64 - 32) * .7 + Math.sin(x * .4) * 1.5; return y > h && y < hz ? (y < h + 5 ? '#e8f0f8' : ((x * .9 + 20) % 64 < 32) ? '#7088b0' : '#506898') : null; });
    k.each((x, y) => { const h = 70 + Math.sin(x * .05) * 4 + Math.sin(x * .13) * 2; return y > h && y < hz + 6 ? (y < h + 2 ? '#58a848' : '#2f7840') : null; });
  } else if (name === 'forest') {
    for (let i = 0; i < 12; i++) { const x = i * 23 + r() * 8; k.px(x | 0, 0, '#102820', 9, hz + 4); k.px((x | 0) + 2, 0, '#1c3c2c', 3, hz + 4); }
    for (let i = 0; i < 8; i++) { const x = i * 36 + r() * 12 | 0; k.px(x, 0, R.wood[0], 15, hz + 8); k.px(x + 2, 0, R.wood[1], 9, hz + 7); k.px(x + 3, 0, R.wood[2], 3, hz + 7); }
    for (let i = 0; i < 16; i++) k.ball(i * 18, 4 + i * 7 % 9, 17, 15, R.leaf.slice(0, 4), { tex: .18, light: -.08 });
    for (let i = 0; i < 14; i++) k.ball(i * 20, hz + 1, 13, 8, R.leaf.slice(0, 4), { tex: .16 });
  } else if (name === 'tower') {                                 // round lighthouse room: blocks, night windows, boards
    for (let y = 0; y < hz; y += 9) for (let x = (y / 9 % 2) * -10; x < 256; x += 20) { k.px(x, y, '#201c28', 20, 1); k.px(x, y, '#201c28', 1, 9); k.px(x + 1, y + 1, '#686070', 18, 1); }
    for (const x of [28, 112, 196]) { k.px(x, 18, '#181420', 32, 44); k.px(x + 3, 21, '#102048', 26, 38); k.px(x + 3, 44, '#183868', 26, 15); for (let i = 0; i < 5; i++) k.px(x + 5 + r() * 21 | 0, 23 + r() * 18 | 0, '#c0d8f8'); k.px(x + 15, 21, '#181420', 2, 38); k.px(x - 2, 62, '#787080', 36, 3); }
    k.px(0, hz - 4, '#402818', 256, 7); k.px(0, hz - 4, '#986030', 256, 1);
  } else if (name === 'snow') {                                  // night over the peaks, seen from the keep's gate
    for (let i = 0; i < 40; i++) k.px(r() * 256 | 0, r() * 44 | 0, i % 3 ? '#c8d8f0' : '#f8f4e0');
    for (const [far, base, lit, dark, cap] of [[46, 40, '#5870a8', '#3c5088', '#a8c0dc'], [34, 58, '#7c90bc', '#50649c', '#e4ecf4']]) k.each((x, y) => { const u = (x + far * 3) % far - far / 2, h = base - 16 + Math.abs(u) * .9 + Math.sin(x * .6) * 1.5; return y > h && y < hz + 2 ? (y < h + 6 + Math.sin(x * 1.3) * 2 ? cap : u < 0 ? lit : dark) : null; });
    for (let y = hz - 14; y < hz; y += 7) for (let x = (y % 2) * -8; x < 256; x += 16) { k.px(x, y, '#282c50', 16, 7); k.px(x + 1, y + 1, '#606c98', 14, 5); k.px(x + 1, y + 1, '#8c9cc0', 14, 1); }
    for (let x = 0; x < 256; x += 24) { k.px(x, hz - 23, '#282c50', 14, 9); k.px(x + 1, hz - 22, '#606c98', 12, 8); k.px(x, hz - 24, '#e4ecf8', 14, 3); }
  } else if (name === 'night') {                                 // the top of the Spire: the whole world below, and seven lights in it
    for (let i = 0; i < 90; i++) { const x = r() * 256 | 0, y = r() * 62 | 0; k.px(x, y, i % 5 ? '#8c88c8' : '#f0ecf8'); if (i % 11 === 0) { k.px(x - 1, y, '#8c88c8', 3, 1); k.px(x, y - 1, '#8c88c8', 1, 3); k.px(x, y, '#fffcf0'); } }
    k.each((x, y) => { const h = 66 + Math.sin(x * .06) * 3 + Math.sin(x * .17) * 1.5; return y > h && y < hz + 3 ? (y < h + 1.5 ? '#302870' : '#141040') : null; });
    for (const [x, y] of [[14, 72], [52, 70], [87, 74], [126, 71], [163, 74], [201, 70], [239, 73]]) { k.px(x - 1, y, '#c87038', 3, 1); k.px(x, y - 1, '#c87038', 1, 3); k.px(x, y, '#f8e890'); }
    k.px(0, hz, '#605098', 256, 1); k.px(0, hz + 1, '#383074', 256, 2);
  } else if (name === 'gloom') {                                 // dead trees against a light that is not coming back
    k.each((x, y) => { const h = 62 + Math.sin(x * .045) * 5 + Math.sin(x * .15) * 1.5; return y > h && y < hz + 3 ? '#3c3058' : null; });
    for (let i = 0; i < 9; i++) {
      const x = 8 + i * 30 + r() * 10 | 0, top = 14 + r() * 22 | 0, near = i % 2, col = near ? '#1c1434' : '#302450';
      k.each((a, b) => (Math.abs(a - x - Math.sin(b * .12 + i) * 2) < 1 + (b - top) * (near ? .07 : .045) ? col : null), x - 9, top, x + 10, hz + 3);
      for (let j = 0; j < 5; j++) { const s = j % 2 ? 1 : -1, y = top + 6 + j * 8; for (let n = 0; n < 15 - j; n++) k.px(x + s * n | 0, y - n * .8 | 0, col, 2, n < 6 ? 2 : 1); }
    }
    for (let i = 0; i < 7; i++) { k.px(14 + i * 37, hz - 3 - i % 3, '#b8d0e0', 2, 1); }
  } else if (name === 'hive') {                                  // cells up to the roof. Some are full of honey, and some are looking out
    for (let j = -1; j < 8; j++) for (let i = -1; i < 14; i++) { const x = i * 20 + (j & 1) * 10 + 8, y = j * 13 + 4, t = (i * 7 + j * 11 + 90) % 9, c = t < 3 ? ['#a04818', '#e09028', '#f8d868'] : t < 5 ? ['#c08838', '#e8c068', '#f8f0b0'] : ['#14080e', '#200c14', '#30141c']; k.each((a, b) => { const u = Math.abs(a - x), v = Math.abs(b - y), d = Math.max(u * .9 + v * .28, v * 1.28) ; return b > hz + 2 || d > 9.2 ? null : d > 7.6 ? (b < y ? '#d89840' : '#7c4020') : c[d < 3 ? 2 : d < 6 ? 1 : 0]; }, Math.max(0, x - 12), Math.max(0, y - 9), Math.min(256, x + 13), Math.min(hz + 3, y + 10)); if (t === 7) { k.px(x - 3, y - 1, '#f8c848', 2, 2); k.px(x + 2, y - 1, '#f8c848', 2, 2); } }
    for (const [x, q] of [[30, 26], [92, 15], [150, 30], [206, 19], [238, 12]]) { k.px(x, 0, '#e8b048', 4, q); k.px(x, 0, '#f8e8a0', 1, q); k.ball(x + 2, q, 3.4, 4.4, ['#b86820', '#f0b840', '#f8f0b0']); }
  } else if (name === 'stage') {                                 // seen from the boards: the house is full, and nobody blinks
    for (let j = 0; j < 5; j++) for (let i = 0; i < 26 - j; i++) { const x = (j & 1) * 5 + i * 10 + j * 2, y = 24 + j * 11; k.ball(x, y + 7, 5, 5, ['#200c20', '#381830']); k.ball(x, y, 3.2, 3.8, j < 2 ? ['#483048', '#685068'] : ['#685068', '#a898a8', '#e0d8d0']); k.px(x - 2, y, '#100810', 1, 1); k.px(x + 1, y, '#100810', 1, 1); if ((i * 5 + j * 3) % 7 === 0) k.px(x - 1, y + 2, '#100810', 3, 1); }
    k.each((x, y) => { const q = 30 + Math.sin(y * .05) * 7 + y * .06, d = Math.min(x, 255 - x); if (y > hz + 2 || (d > q && y > 12 + Math.abs(Math.sin(x * .049)) * 7)) return null; const s = Math.sin(d * .8 + Math.sin(y * .1) * .5); return d <= q || y < 9 ? (s > .5 ? '#d04048' : s > -.2 ? '#a02038' : '#601028') : '#e0b050'; });
    for (let x = 10; x < 256; x += 21) { k.ball(x, hz + 1, 6, 4, ['#906030', '#e0b048', '#f8f8d0'], { rim: '#281020' }); k.px(x - 1, hz - 5, '#f8f8d8', 3, 3); }
  } else if (name === 'seafloor') {                              // no sky at all: wrecks, one light a long way off, and something going past
    k.each((x, y) => { const d = Math.hypot((x - 196) * .7, y - 26); return d < 7 ? '#e8f0c8' : d < 13 ? (dith(x, y) > 0 ? '#90b8a8' : '#487c84') : d < 30 && dith(x, y) > .1 + (d - 13) * .02 ? '#285868' : null; }, 0, 0, 256, hz); for (let i = 0; i < 46; i++) k.px(196 - i * 2, 26 + i * .7 | 0, i % 2 ? '#2c6070' : '#244c60', 3, 1);
    k.each((x, y) => { const u = (x - 30) / 84, t = 20 + Math.sin(u * 3.1) * -10, h = Math.sin(Math.min(1, Math.max(0, u)) * 3.1416) ** .7 * 13; return u < 0 || u > 1.12 ? null : u > .96 ? (Math.abs(y - t) < (u - .96) * 90 ? '#060c16' : null) : Math.abs(y - t) < h ? '#060c16' : null; }, 20, 0, 130, 50);
    for (const [x0, n, q] of [[4, 5, 30], [150, 6, 38], [226, 3, 24]]) for (let i = 0; i < n; i++) for (let y = 0; y < q - Math.abs(i - n / 2) * 4; y++) { const x = x0 + i * 11 + Math.sin(y * .07) * 7 * (i < n / 2 ? 1 : -1) | 0; k.px(x, hz + 2 - y, '#0a1220', 4, 1); k.px(x, hz + 2 - y, '#22384c'); }
  } else if (name === 'mill') {                                  // beams, still wheels, and long cloths that nobody is moving
    k.each((x, y) => y > hz + 2 ? null : x % 12 === 0 ? '#1c1424' : x % 12 === 1 ? '#483840' : null);
    for (const [x, y, q] of [[56, 40, 27], [110, 22, 15], [204, 46, 31]]) { for (let a = 0; a < q / 2; a++) { const t = a * 4 * Math.PI / q; k.px(x - 2 + Math.cos(t) * (q + 2) | 0, y - 2 + Math.sin(t) * (q + 2) | 0, '#584040', 5, 5); } k.ball(x, y, q, q, ['#201828', '#3c2c38', '#584048', '#785c58'], { rim: '#140e1a' }); k.ball(x, y, q * .6, q * .6, ['#140e1a', '#201828']); for (let a = 0; a < 6; a++) for (let d = 0; d < q * .7; d++) k.px(x + Math.cos(a * 1.05) * d | 0, y + Math.sin(a * 1.05) * d | 0, '#503c44', 3, 3); k.ball(x, y, 4, 4, ['#585068', '#a0a0b0']); }
    for (const [x0, w, c] of [[6, 20, ['#380c20', '#601830', '#882c40']], [134, 26, ['#38343c', '#686068', '#98908c']], [84, 14, ['#141c40', '#243468', '#385090']], [238, 18, ['#380c20', '#601830', '#882c40']]]) k.each((x, y) => c[1 + Math.round(Math.sin((x - x0) * .8 + y * .03))], x0, 0, Math.min(256, x0 + w), 70 + x0 % 9);
    for (const y of [0, 9]) { k.px(0, y, '#140e1a', 256, 5); k.px(0, y, '#685048', 256, 2); }
  } else if (name === 'glassworks') {                            // brick arches, racks of bottles, and a little light in every one
    k.each((x, y) => { const row = y >> 3, b = (x + (row % 2) * 8) % 16; return y > hz + 2 ? null : y % 8 === 7 || b === 15 ? '#1c101c' : y % 8 === 0 ? '#58303c' : null; });
    for (const x0 of [34, 128, 222]) { k.each((x, y) => { const d = Math.hypot(x - x0, Math.min(0, y - 42)) ; return y > hz + 2 || d > 27 ? null : d > 23 ? (y % 6 ? '#a06050' : '#683840') : '#100814'; }, x0 - 28, 14, x0 + 28, hz + 3);
      for (const y of [44, 60, 76]) { k.px(x0 - 22, y, '#785040', 45, 2); for (let i = 0; i < 7; i++) { const h = 6 + (i * 5 + y) % 5, c = [['#184858', '#3890a0', '#b0f0e8'], ['#601838', '#b84868', '#f8b8c0'], ['#584010', '#c89030', '#f8e890'], ['#203870', '#5078c8', '#c0d8f8']][(i + y) % 4], a = x0 - 20 + i * 6; k.px(a, y - h, c[0], 5, h); k.px(a + 1, y - h + 1, c[1], 3, h - 2); k.px(a + 1, y - h + 1, c[2], 1, 3); k.px(a + 2, y - h - 2, c[0], 1, 2); } } }
    for (const x of [81, 175]) { k.px(x - 1, 0, '#181018', 2, 26); k.ball(x, 32, 7, 7, ['#802010', '#e06820', '#f8b848', '#f8f0b0'], { rim: '#281018' }); }
  } else if (name === 'unlit') {                                 // glass teeth and burnt trunks, and no light behind them at all
    for (let i = 0; i < 13; i++) { const x = i * 21 + r() * 9, top = 22 + r() * 34, w = 3 + r() * 6; k.each((a, b) => { const d = a - x - (b - top) * .08, hw = Math.min(w, 1 + (b - top) * .3); return b < top || Math.abs(d) > hw ? null : d < -hw * .35 ? '#4c4468' : d < hw * .2 ? '#282038' : '#14101c'; }, Math.max(0, x - 12 | 0), top | 0, Math.min(256, x + 16 | 0), hz + 3); }
    for (let i = 0; i < 26; i++) k.px(r() * 256 | 0, 8 + r() * 64 | 0, i % 4 ? '#484450' : '#8c8490');
  } else if (name === 'palewood') {                              // caps as big as houses, lit from underneath
    for (let i = 0; i < 9; i++) { const x = 6 + i * 31 + r() * 8 | 0, y = 16 + (i * 29) % 34, s = 13 + (i * 7) % 11, far = i % 2; k.px(x - 2, y, far ? '#183c44' : '#8c8480', 5, hz + 4 - y); k.px(x + 1, y, far ? '#102c34' : '#584c58', 2, hz + 4 - y); k.ball(x, y, s, s * .6, far ? ['#102c38', '#1c4850', '#2c6468'] : ['#2c5870', '#489098', '#80d0b8', '#d8f8e0'], { rim: '#081820' }); k.ball(x, y + s * .35, s * .8, 3, far ? ['#183038'] : ['#501840', '#a03868']); }
    for (let i = 0; i < 44; i++) k.px(r() * 256 | 0, r() * hz | 0, i % 3 ? '#489890' : '#d0ffe8');
  } else if (name === 'scorch') {                                // burning mountains
    k.each((x, y) => { const u = Math.abs((x + 30) % 92 - 46), h = 26 + u * .85 + Math.sin(x * .5) * 1.6; if (y < h || y > hz + 3) return null; return u < 6 && y < h + 5 ? '#f8d060' : Math.abs((x + 30) % 92 - 46 + Math.sin(y * .22) * 5) < 1.6 ? (y % 5 ? '#e05818' : '#f8b040') : (x + 30) % 92 < 46 ? '#401824' : '#240c18'; });
    for (let i = 0; i < 40; i++) k.px(r() * 256 | 0, r() * hz | 0, i % 3 ? '#e06020' : '#f8d868');
  } else if (name === 'heart') {                                 // the sky has a pulse, and eyes
    for (let i = 0; i < 9; i++) k.each((x, y) => Math.abs(x - 128 - Math.sin(y * .06 + i) * 9 - (i - 4) * (4 + y * .42)) < .9 + (hz - y) * .01 ? '#68142c' : null, 0, 0, 256, hz + 2);
    k.ball(128, 24, 30, 15, ['#380c1c', '#801830', '#c83048', '#f0a080'], { rim: '#14040c' }); k.ball(128, 24, 11, 13, ['#14040c', '#280818']); k.px(122, 14, '#f8e8d0', 3, 4);
    for (const [x, y] of [[22, 40], [60, 18], [196, 20], [236, 44], [88, 54], [172, 56]]) { k.ball(x, y, 8, 4, ['#581020', '#d0b0a0'], { rim: '#14040c' }); k.px(x - 1, y - 3, '#14040c', 2, 6); }
  } else if (name === 'page') {                                  // lines of writing that fade towards the top
    for (let y = 8; y < hz; y += 9) { let x = 10 + r() * 8 | 0; while (x < 244) { const w = 5 + r() * 20 | 0; k.px(x, y, y < 30 ? '#c4b8b0' : y < 56 ? '#a898a4' : '#80708c', Math.min(w, 246 - x), 2); x += w + 5; } }
    k.px(24, 0, '#d89090', 1, hz + 2); k.px(0, hz, '#907c90', 256, 1); k.px(0, hz + 1, '#d4c8b8', 256, 2);
  } else {
    for (let i = 0; i < 17; i++) { const h = 24 + r() * 34; k.each((x, y) => Math.abs(x - i * 16) < (h - y) * .2 ? (x < i * 16 ? R.cave[2] : R.cave[1]) : null, 0, 0, 256, 60); }
    for (let i = 0; i < 12; i++) k.ball(i * 24, hz - 2, 17, 10 + r() * 12, R.cave.slice(0, 4), { tex: .08, light: -.12 });
    for (const x of [30, 120, 214]) k.each((a, b) => { const t = b - 48, d = a - x, hw = Math.min(4, t * .5); return t < 0 || Math.abs(d) > hw ? null : d < 0 ? '#a0f0f8' : '#4090d8'; }, x - 5, 48, x + 5, hz + 2);
  }
  k.each((x, y) => { if (y < hz + 3) return null; const t = (y - hz) / 82, s = Math.sin(x * .08 / (t + .3) + y * .7) * Math.sin(y * 9 / (y - hz + 8)); return band(gr, .32 + t * .4 + s * .14, x, y); }, 0, hz);
  return k.cv;
});
