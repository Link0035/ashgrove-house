// OVERWORLD state: any tile map (town, interior, cave or world map).
import { ctx, W, H, TILE, State, machine, fade, stats } from './engine.js';
import { input } from './input.js';
import { sfx, music } from './audio.js';
import { db, tileAt, covers, isSolid } from './data.js';
import { game, check, addItem, itemDef } from './party.js';
import { drawActor } from './sprites.js';
import { PROPS, propCanvas, drawGround, drawTall, isTall, drawLights } from './tiles.js';
import { text, textWidth, win } from './ui.js';

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
const WALK = 2, RUN = 4;                                       // pixels per frame; both divide 16

let map, hero, npcs, trail, bumpWait = 0, banner = 0, safeSteps = 0, pending = null;
                                                               // pending: the scripted battle in progress

// ---- moving things ----
const makeActor = (sprite, at, facing) => ({ sprite, x: at[0], y: at[1], px: at[0] * TILE, py: at[1] * TILE, facing, phase: 0, dist: 0, moving: false });
function step(a, dir) { a.facing = dir; a.x += DIRS[dir][0]; a.y += DIRS[dir][1]; a.moving = true; }
/** Slide toward the logical tile. Returns true on the frame it arrives. */
function slide(a, speed) {
  if (!a.moving) return false;
  a.px += Math.sign(a.x * TILE - a.px) * speed; a.py += Math.sign(a.y * TILE - a.py) * speed;
  a.dist += speed; a.phase = (a.dist >> 3) & 3;
  if (a.px === a.x * TILE && a.py === a.y * TILE) { a.moving = false; return true; }
  return false;
}
const found = (list, x, y, size) => list.find(r => check(r.if) && covers(r, x, y, size?.(r)));
const npcAt = (x, y) => npcs.find(n => n.x === x && n.y === y);
export const canEnter = (x, y) => !isSolid(map, x, y, PROPS, check) && !npcAt(x, y);

/** Put the party on a map. */
export function enterMap(id, at, facing) {
  map = db.maps[id];
  hero = makeActor(null, at, facing);
  trail = game.party.slice(1).map(() => makeActor(null, at, facing));
  npcs = map.npcs.map(n => Object.assign(makeActor(n.sprite, n.at, n.facing), { def: n, home: n.at, wait: 60 }));
  banner = 150; safeSteps = 4; remember(); music(map.music);
}
function remember() { game.where = { map: map.id, at: [hero.x, hero.y], facing: hero.facing }; }

function moveHero() {
  const speed = input.held('b') ? RUN : WALK;
  if (slide(hero, speed) && arrive()) return;
  trail.forEach(t => slide(t, speed));
  if (hero.moving) return;
  const dir = input.dir();
  if (!dir) { hero.phase = 0; trail.forEach(t => { t.phase = 0; }); bumpWait = 0; return; }
  hero.facing = dir;
  const [dx, dy] = DIRS[dir];
  if (!canEnter(hero.x + dx, hero.y + dy)) { hero.phase = 0; if (--bumpWait <= 0) { sfx('bump'); bumpWait = 24; } return; }
  // followers step into the tile the one ahead is leaving
  let ahead = { x: hero.x, y: hero.y };
  for (const t of trail) {
    const old = { x: t.x, y: t.y }, d = Object.keys(DIRS).find(k => t.x + DIRS[k][0] === ahead.x && t.y + DIRS[k][1] === ahead.y);
    if (d) step(t, d);
    ahead = old;
  }
  step(hero, dir);
}

/** Called once per finished step. Returns true if it started something. */
function arrive() {
  remember();
  const t = found(map.triggers, hero.x, hero.y);
  if (t?.kind === 'battle') { pending = t; hero.phase = 0; if (t.before) machine.push(State.DIALOGUE, { ref: t.before }); else startBattle(t.battle); return true; }
  if (t) {
    sfx(t.kind === 'door' ? 'door' : 'stairs');
    fade.start(() => enterMap(t.to.map, t.to.at, t.to.facing));
    return true;
  }
  if (safeSteps > 0) { safeSteps--; return false; }
  const name = tileAt(map, hero.x, hero.y).name, zone = map.encounters.find(z => z.tiles.includes(name));
  if (zone && Math.random() < zone.rate) {
    const group = zone.groups[Math.floor(Math.random() * zone.groups.length)];
    startBattle({ enemies: group, backdrop: zone.backdrop }); return true;
  }
  return false;
}

function startBattle(params) {
  safeSteps = 6; sfx('encounter'); music(null);
  fade.start(() => machine.push(State.BATTLE, params), 'battle', 26);
}

/** Talk to, read or open whatever the hero is facing. */
function interact() {
  const x = hero.x + DIRS[hero.facing][0], y = hero.y + DIRS[hero.facing][1], n = npcAt(x, y);
  if (n) { if (n.moving) return; n.facing = OPPOSITE[hero.facing]; machine.push(State.DIALOGUE, { ref: n.def.dialogue }); return; }
  const chest = found(map.props.filter(p => p.item), x, y);
  if (chest) {
    if (game.flags[chest.flag]) return;
    game.flags[chest.flag] = true; addItem(chest.item, chest.count); sfx('chest');
    machine.push(State.DIALOGUE, { lines: [`Found ${itemDef(chest.item).name}${chest.count > 1 ? ` x${chest.count}` : ''}.`] }); return;
  }
  const thing = found([...map.props, ...map.spots].filter(p => p.dialogue), x, y, p => p.size || PROPS[p.type]?.solid);
  if (thing) machine.push(State.DIALOGUE, { ref: thing.dialogue });
}

function wanderNpcs() {
  for (const n of npcs) {
    slide(n, 1);
    if (!n.def.wander || n.moving || --n.wait > 0) continue;
    n.wait = 40 + Math.random() * 120 | 0; n.phase = 0;
    const d = Object.keys(DIRS)[Math.random() * 4 | 0], x = n.x + DIRS[d][0], y = n.y + DIRS[d][1];
    const party = [hero, ...trail].some(a => a.x === x && a.y === y);
    if (Math.abs(x - n.home[0]) + Math.abs(y - n.home[1]) <= n.def.wander && canEnter(x, y) && !party) step(n, d);
  }
}

// ---- drawing ----
const BIT = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8], [1, -1, 16], [1, 1, 32], [-1, 1, 64], [-1, -1, 128]];
const maskAt = (def, x, y) => BIT.reduce((m, [dx, dy, b]) => { const t = tileAt(map, x + dx, y + dy); return m | (!t || def.blend.includes(t.name) ? b : 0); }, 0);
const camAxis = (p, size, view) => (size <= view ? (size - view) >> 1 : Math.max(0, Math.min(size - view, p + 8 - (view >> 1))));
export const camera = () => ({ x: camAxis(hero.px, map.w * TILE, W), y: camAxis(hero.py, map.h * TILE, H) });

function drawMap(c) {
  const cam = camera(), x0 = Math.floor(cam.x / TILE), y0 = Math.floor(cam.y / TILE);
  const sprites = [];                                          // everything that stands up, sorted by its feet
  if (map.w * TILE < W || map.h * TILE < H) { c.fillStyle = '#080810'; c.fillRect(0, 0, W, H); }
  for (let y = y0; y <= y0 + 17; y++) for (let x = x0 - 1; x <= x0 + 17; x++) {
    const t = tileAt(map, x, y); if (!t) continue;
    const sx = x * TILE - cam.x, sy = y * TILE - cam.y;
    if (y <= y0 + 14) drawGround(c, t, t.blend ? maskAt(t, x, y) : 0, x, y, sx, sy, stats.frame);
    if (isTall(t)) sprites.push([y * TILE + 15, () => drawTall(c, t, x, y, sx, sy)]);
  }
  const lights = [];
  for (const p of map.props) {
    if (!check(p.if)) continue;
    const d = PROPS[p.type], [ox, oy] = p.offset || [0, 0], bottom = (p.at[1] + (d.solid[1] || 1)) * TILE + oy;
    const sx = p.at[0] * TILE + ox - cam.x + (d.solid[0] ? (d.solid[0] * TILE - d.w) >> 1 : 0), sy = bottom - d.h - cam.y;
    const state = p.item ? (game.flags[p.flag] ? 'open' : 'closed') : p.state?.find(s => check(s.if))?.state || '';
    if (sx < W && sx + d.w > 0 && sy < H && sy + d.h > 0) sprites.push([bottom - 1, () => c.drawImage(propCanvas(p, state), sx, sy)]);
    const l = state === 'lit' ? d.lit : d.light;
    if (l) lights.push({ x: sx + d.w / 2, y: sy + l.y, r: l.r, color: l.color });
  }
  const actor = (a, id, nudge) => sprites.push([a.py + 15 + nudge, () => { c.fillStyle = 'rgba(16,16,40,.3)'; c.fillRect(a.px - cam.x + 3, a.py - cam.y + 13, 10, 3); drawActor(c, id, a.facing, a.phase, a.px - cam.x, a.py - cam.y - 9); }]);
  npcs.forEach(n => actor(n, n.sprite, 0));
  trail.forEach((t, i) => actor(t, db.characters[game.party[i + 1].id].sprite, -.2 - i * .1));
  actor(hero, db.characters[game.party[0].id].sprite, 0);
  sprites.sort((a, b) => a[0] - b[0]).forEach(s => s[1]());
  const amb = map.light?.find(l => check(l.if))?.ambient;
  if (amb) {
    if (map.lantern) lights.push({ x: hero.px - cam.x + 8, y: hero.py - cam.y, r: map.lantern + (stats.frame >> 3) % 2, color: 'lantern' });
    drawLights(c, amb, lights, W, H);
  }
}

export const overworld = {
  /** params: { map, at, facing } */
  enter(p) { enterMap(p.map, p.at, p.facing); },
  resume(result) {
    if (pending) {                                             // before-talk -> battle -> after-talk
      if (result === undefined) { startBattle(pending.battle); return; }
      const t = pending; pending = null;
      if (result === 'victory') { game.flags[t.flag] = true; music(map.music); if (t.after) machine.push(State.DIALOGUE, { ref: t.after }); return; }
    }
    if (result === 'defeat') {                                 // no game over: wake in town, purse lighter
      game.party.forEach(h => { h.hp = h.stats.hp; h.mp = h.stats.mp; }); game.gold = Math.floor(game.gold / 2);
      const s = db.game.start; enterMap(s.map, s.at, s.facing);
      machine.push(State.DIALOGUE, { lines: ['You wake by the Great Lamp. Someone carried you home, and kept half your gold for the trouble.'] });
    } else music(map.music);
  },
  update() {
    game.frames++; if (banner) banner--;
    wanderNpcs();
    if (!hero.moving) {
      if (input.pressed('a')) { interact(); return; }
      if (input.pressed('menu')) { sfx('confirm'); machine.push(State.MENU); return; }
    }
    moveHero();
  },
  draw(c = ctx) {
    drawMap(c);
    if (banner > 0 && machine.current === State.OVERWORLD) {
      const w = textWidth(map.name) + 24, y = 10 - Math.max(0, 12 - Math.min(banner, 150 - banner)) * 3;
      win(c, (W - w) >> 1, y, w, 20); text(c, map.name, W / 2, y + 6, undefined, 'center');
    }
  },
  canEnter,
  /** Read-only view for tests and debugging. */
  peek: () => ({ map: map.id, x: hero.x, y: hero.y, moving: hero.moving, facing: hero.facing }),
};
