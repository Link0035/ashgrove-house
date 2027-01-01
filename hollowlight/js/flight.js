// Airship flight: a Mode 7 style view of the world map, drawn one scanline at a time.
// Not a game state of its own: overworld.js hands control over while the party is flying.
import { W, H, TILE, stats } from './engine.js';
import { input } from './input.js';
import { sfx } from './audio.js';
import { check } from './party.js';
import { tileAt } from './data.js';
import { tilePixels, propCanvas, tileMask } from './tiles.js';
import { shipRear } from './vehicles.js';
import { text, win, textWidth } from './ui.js';

const HORIZON = 58, SHIP_Y = 151, ZOOM = 1.5, FOCAL = 150;     // ground scale is 1:ZOOM under the ship
const CRUISE = 4, BOOST = 8, TURN = .028;
const HAZE = [184, 214, 236];
let ship, note = '', noteT = 0;

// ---- terrain texture: one 16x16 picture per tile look, plus two smaller copies for the distance ----
const textures = new Map();
function textureOf(map) {
  if (textures.has(map)) return textures.get(map);
  const grid = new Uint16Array(map.w * map.h), ids = new Map(), near = [], mid = [], far = [];
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const t = tileAt(map, x, y), mask = t.blend ? tileMask(map, t, x, y) : 0, key = t.char + mask;
    let id = ids.get(key);
    if (id === undefined) {
      ids.set(key, id = ids.size); const px = tilePixels(t, mask);                  // RGBA bytes
      const mean = (x0, y0, n) => { const s = [0, 0, 0]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) s[k] += px[((y0 + j) * 16 + x0 + i) * 4 + k]; return s.map(v => v / n / n); };
      const pack = ([r, gr, b]) => (255 << 24 | b << 16 | gr << 8 | r) >>> 0;
      for (let i = 0; i < 256; i++) near.push(pack([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]));
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) mid.push(pack(mean(i * 4, j * 4, 4)));
      far.push(pack(mean(0, 0, 16)));
    }
    grid[y * map.w + x] = id;
  }
  const t = { grid, near: Uint32Array.from(near), mid: Uint32Array.from(mid), far: Uint32Array.from(far) };
  textures.set(map, t); return t;
}
/** The whole world at one pixel per tile, for the map screen and the corner map. */
const pictures = new Map();
export function worldPicture(map) {
  if (!pictures.has(map)) {
    const t = textureOf(map), cv = document.createElement('canvas'); cv.width = map.w; cv.height = map.h;
    const c = cv.getContext('2d'), im = c.createImageData(map.w, map.h), px = new Uint32Array(im.data.buffer);
    for (let i = 0; i < px.length; i++) px[i] = t.far[t.grid[i]];
    c.putImageData(im, 0, 0); pictures.set(map, cv);
  }
  return pictures.get(map);
}

const open = (map, x, y) => tileAt(map, x, y)?.land && !map.triggers.some(t => t.at[0] === x && t.at[1] === y);
/** The free tile beside a moored ship where the party steps off, or undefined. */
export const landingSpot = (map, x, y) => [[x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]].find(p => open(map, ...p));
const canLand = (map, x, y) => open(map, x, y) && landingSpot(map, x, y);

export const flight = {
  start(map, [x, y]) {
    textureOf(map);
    ship = { map, x: x * TILE + 8, y: y * TILE + 8, dir: 0, speed: 0, bank: 0, height: .3, goal: 1, landing: null };
    note = 'Up flies, Left and Right turn, Z lands'; noteT = 240; sfx('takeoff');
  },
  /** Returns the tile [x, y] once the ship has touched down, otherwise null. */
  update() {
    const s = ship, turn = input.held('right') - input.held('left'); if (noteT) noteT--;
    s.height += Math.sign(s.goal - s.height) * Math.min(.014, Math.abs(s.goal - s.height));
    if (s.landing) return s.height <= .3 ? s.landing : null;
    s.dir += turn * TURN; s.bank = turn;
    const want = input.held('up') ? (input.held('b') ? BOOST : CRUISE) : input.held('down') ? -2 : 0;
    s.speed += Math.sign(want - s.speed) * Math.min(.12, Math.abs(want - s.speed));
    const w = s.map.w * TILE, h = s.map.h * TILE;              // the world is round: edges join up
    s.x = (s.x + Math.sin(s.dir) * s.speed + w) % w; s.y = (s.y - Math.cos(s.dir) * s.speed + h) % h;
    if (input.pressed('a')) {
      const at = [Math.floor(s.x / TILE), Math.floor(s.y / TILE)];
      if (canLand(s.map, ...at)) { s.landing = at; s.goal = .29; s.speed = 0; s.bank = 0; sfx('land'); } else { note = 'Nowhere to land here'; noteT = 80; sfx('deny'); }
    }
    return null;
  },
  draw(c) { drawSky(c); drawGround(c); drawPlaces(c); drawShip(c); drawCorner(c); },
  /** For the credits: the view from the deck, flying itself in a slow curve, without ship or instruments. */
  /** The tile below the ship, or null while it is landing. */
  tile: () => ship.landing ? null : [Math.floor(ship.x / TILE), Math.floor(ship.y / TILE)],
  cruise(map, [x, y], dir) { textureOf(map); ship = { map, x: x * TILE, y: y * TILE, dir, speed: 2.2, bank: 0, height: 1, goal: 1, landing: null }; note = ''; noteT = 0; },
  drift() {
    const s = ship, w = s.map.w * TILE, h = s.map.h * TILE, turn = Math.sin(stats.frame / 420) * .0022; s.dir += turn; s.bank = Math.abs(turn) > .0016 ? Math.sign(turn) : 0;
    s.x = (s.x + Math.sin(s.dir) * s.speed + w) % w; s.y = (s.y - Math.cos(s.dir) * s.speed + h) % h;
  },
  drawView(c) { drawSky(c); drawGround(c); drawPlaces(c); },
  peek: () => ({ x: ship.x / TILE, y: ship.y / TILE, dir: ship.dir, landing: !!ship.landing }),
  /** Tests steer by setting these directly. */
  steer(x, y) { ship.x = x * TILE + 8; ship.y = y * TILE + 8; ship.speed = 0; },
};

let sky;
function drawSky(c) {
  if (!sky) {
    sky = document.createElement('canvas'); sky.width = 512; sky.height = HORIZON; const k = sky.getContext('2d'), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const ramp = ['#3878c8', '#5090d8', '#70a8e0', '#90c0e8', '#a8cfea', `rgb(${HAZE})`];
    for (let y = 0; y < HORIZON; y++) for (let x = 0; x < 512; x++) { k.fillStyle = ramp[Math.max(0, Math.min(5, Math.floor(y / HORIZON * 6 + B[(y & 3) * 4 + (x & 3)] / 16 - .5)))]; k.fillRect(x, y, 1, 1); }
    for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) { const x = i * 47 + j * 9, y = 30 + (i * 13) % 18 - (j % 3) * 3, r = 5 + (i + j * 2) % 5; for (const [col, dy] of [['#d8e8f4', 2], ['#fff', 0]]) { k.fillStyle = col; k.fillRect(x - r, y + dy, r * 2.4, 3); k.fillRect(x - r * .6, y + dy - 3, r * 1.4, 3); } }
  }
  const off = ((ship.dir / (Math.PI * 2) * 1024) % 512 + 512) % 512 | 0;
  c.drawImage(sky, -off, 0); if (off > 256) c.drawImage(sky, 512 - off, 0);
}

let frame, buf;
function drawGround(c) {
  frame ||= c.createImageData(W, H - HORIZON); buf ||= new Uint32Array(frame.data.buffer);
  const { map, x: px, y: py, dir, height } = ship, t = textureOf(map), mx = map.w - 1, rowsHigh = map.h, bits = Math.log2(map.w);
  const sin = Math.sin(dir), cos = Math.cos(dir), base = ZOOM * height;
  for (let row = 0, i = 0; row < H - HORIZON; row++) {
    const scale = base * (SHIP_Y - HORIZON) / (row + 1), depth = (scale - base) * FOCAL;
    let u = px + sin * depth - cos * scale * W / 2, v = py - cos * depth - sin * scale * W / 2;
    const du = cos * scale, dv = sin * scale, fog = Math.min(1, Math.max(0, (scale - 5) / 26));
    for (let x = 0; x < W; x++, i++, u += du, v += dv) {
      const a = Math.floor(u), b = Math.floor(v); let r0 = (b >> 4) % rowsHigh; if (r0 < 0) r0 += rowsHigh;
      const id = t.grid[(r0 << bits) + (a >> 4 & mx)];
      let col = scale < 2 ? t.near[(id << 8) + ((b & 15) << 4) + (a & 15)] : scale < 7 ? t.mid[(id << 4) + (b & 12) + ((a & 15) >> 2)] : t.far[id];
      if (fog) { const r = col & 255, g = col >> 8 & 255, l = col >> 16 & 255; col = (255 << 24 | l + (HAZE[2] - l) * fog << 16 | g + (HAZE[1] - g) * fog << 8 | r + (HAZE[0] - r) * fog) >>> 0; }
      buf[i] = col;
    }
  }
  c.putImageData(frame, 0, HORIZON);
}
const wrapNear = (d, size) => ((d + size / 2) % size + size) % size - size / 2;
/** Towns and dungeons stand upright on the turning ground. */
function drawPlaces(c) {
  const { map, dir, height } = ship, sin = Math.sin(dir), cos = Math.cos(dir), base = ZOOM * height;
  map.props.filter(p => check(p.if)).map(p => {
    const dx = wrapNear(p.at[0] * TILE + 8 - ship.x, map.w * TILE), dy = wrapNear(p.at[1] * TILE + 12 - ship.y, map.h * TILE);
    return { p, scale: (dx * sin - dy * cos) / FOCAL + base, side: dx * cos + dy * sin };
  }).filter(o => o.scale > .25 && o.scale < 13).sort((a, b) => b.scale - a.scale).forEach(({ p, scale, side }) => {
    const cv = propCanvas(p), k = 1.7 / scale, w = cv.width * k, h = cv.height * k, x = W / 2 + side / scale, y = HORIZON + base * (SHIP_Y - HORIZON) / scale;
    if (x + w > 0 && x - w < W && y - h < H) c.drawImage(cv, Math.round(x - w / 2), Math.round(y - h), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  });
}
function drawShip(c) {
  const lift = ship.height * 26, bob = Math.sin(stats.frame / 22) * 2, cv = shipRear(ship.bank);
  c.fillStyle = 'rgba(10,20,40,.32)'; for (let i = -4; i <= 4; i++) { const w = Math.sqrt(20 - i * i) * 5; c.fillRect(W / 2 - w, SHIP_Y + 8 + i, w * 2, 1); }
  c.drawImage(cv, W / 2 - 38, Math.round(SHIP_Y - 54 - lift + bob));
  if (noteT) { const w = textWidth(note) + 20; win(c, (W - w) >> 1, 8, w, 20); text(c, note, W / 2, 14, undefined, 'center'); }
}
function drawCorner(c) {
  const { map } = ship, h = Math.round(64 * map.h / map.w), x = W - 74, y = H - 10 - h; c.fillStyle = '#181828'; c.fillRect(x - 2, y - 2, 68, h + 4); c.fillStyle = '#f8f8f8'; c.fillRect(x - 1, y - 1, 66, h + 2);
  c.drawImage(worldPicture(map), x, y, 64, h);
  const sx = x + ship.x / TILE / map.w * 64, sy = y + ship.y / TILE / map.h * h;
  c.fillStyle = stats.frame >> 4 & 1 ? '#fff' : '#f83838'; c.fillRect(sx - 1, sy - 1, 3, 3); c.fillRect(Math.round(sx + Math.sin(ship.dir) * 4), Math.round(sy - Math.cos(ship.dir) * 4), 1, 1);
}
