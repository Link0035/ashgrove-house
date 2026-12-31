// Builds character sheets from the letter grids in js/art/people.js and the looks in data/sprites.json.
import { HEADS, BODIES, LEGS, BATTLE, KNEEL, FALLEN, WEAPONS, WEAPON_COLOURS } from './art/people.js';
import { Pixels, gridProblems } from './art/grid.js';

const OUTLINE = '#1c1230';
/** Look -> one colour per palette letter. Each ramp runs from a cool shadow to a warm light. */
export function palette(look) {
  const p = { k: OUTLINE }, put = (letters, list) => [...letters].forEach((l, i) => { p[l] = list[i]; });
  put('jhH', look.hair); put('dcC', look.cloth); put('qrR', look.cape || look.cloth); put('Ss', look.skin || ['#b86858', '#f8c898']);
  p.b = look.trim || '#f0c048'; p.p = look.legs || '#5a6490'; p.t = look.boots || '#744038'; return p;
}

const FACING = { dn: 'front', up: 'front', sd: 'side' }, PAD = [12, 10];     // battle cells leave room for weapons
/** Walking frames in sheet order, 16x24 each. */
const WALK = ['dn0', 'dn1', 'up0', 'up1', 'sd0', 'sd1'];
const sheets = {}, stances = {};

function walkFrame(sheet, look, pal, name, x) {
  const view = name.slice(0, 2), step = +name[2], drop = look.small ? 3 : 0, long = look.body === 'robe';
  // the upper body dips one pixel on each stride, over legs that stay planted
  const legs = LEGS[FACING[view]][step];
  sheet.stamp(long ? legs.trim().split('\n').slice(-3) : legs, pal, x, long ? 21 : 18);
  sheet.stamp(BODIES[look.body][view], pal, x, 10 + step + drop - (long && step ? 1 : 0));
  sheet.stamp(HEADS[look.head][view], pal, x, step + drop);
}
function stance(look, pal, { head, y, body, weapon, front }) {
  const p = new Pixels(56, 44), [ox, oy] = PAD;
  if (weapon) p.stamp(WEAPONS[weapon[0]], WEAPON_COLOURS, ox + weapon[1], oy + weapon[2]);
  p.stamp(body, pal, ox, oy + y);
  if (head) p.stamp(HEADS[look.head].sd, pal, ox + head[0], oy + head[1]);
  if (front) p.stamp(WEAPONS[front[0]], WEAPON_COLOURS, ox + front[1], oy + front[2]);
  return p.done();
}

export function buildSprites(defs) {
  for (const [id, look] of Object.entries(defs)) {
    const pal = palette(look), sheet = new Pixels(16 * WALK.length, 24);
    WALK.forEach((name, i) => walkFrame(sheet, look, pal, name, i * 16)); sheets[id] = sheet.done();
    if (look.battle) stances[id] = { ...Object.fromEntries(Object.entries(BATTLE[look.battle]).map(([k, s]) => [k, stance(look, pal, s)])), kneel: stance(look, pal, KNEEL), ko: stance(look, pal, FALLEN) };
  }
}
/** Everything wrong with the character art, for validate(). */
export function spriteProblems(defs) {
  const bad = [];
  for (const [id, look] of Object.entries(defs)) {
    if (!HEADS[look.head] || !BODIES[look.body]) { bad.push(`sprites.json: ${id} uses unknown head "${look.head}" or body "${look.body}"`); continue; }
    if (look.battle && !BATTLE[look.battle]) bad.push(`sprites.json: ${id} uses unknown battle stance "${look.battle}"`);
    const pal = palette(look);
    for (const v of ['dn', 'up', 'sd']) bad.push(...gridProblems(`${look.head} head ${v}`, HEADS[look.head][v], pal, { width: 16, height: 15 }), ...gridProblems(`${look.body} body ${v}`, BODIES[look.body][v], pal, { width: 16, height: 14 }));
    if (new Set(Object.values(pal)).size > 15) bad.push(`sprites.json: ${id} has more than 15 colours`);
  }
  for (const [n, list] of Object.entries(LEGS)) list.forEach((g, i) => bad.push(...gridProblems(`${n} legs ${i}`, g, palette(Object.values(defs)[0]), { width: 16, height: 6 })));
  for (const [n, set] of Object.entries({ ...BATTLE, shared: { KNEEL, FALLEN } })) for (const [k, s] of Object.entries(set)) bad.push(...gridProblems(`${n} ${k}`, s.body, palette(Object.values(defs)[0]), { width: 32, height: 32 - s.y }));
  for (const [n, g] of Object.entries(WEAPONS)) bad.push(...gridProblems(n, g, WEAPON_COLOURS));
  return [...new Set(bad)];
}

/** Draw a walking frame with its top-left corner at x,y. */
export function drawFrame(c, id, frame, x, y, flip = false) {
  const sx = WALK.indexOf(frame) * 16; x = Math.round(x); y = Math.round(y);
  if (!flip) { c.drawImage(sheets[id], sx, 0, 16, 24, x, y, 16, 24); return; }
  c.save(); c.translate(x + 16, y); c.scale(-1, 1); c.drawImage(sheets[id], sx, 0, 16, 24, 0, 0, 16, 24); c.restore();
}
/** Battle stance: ready, atk, kneel or ko. x,y is where the feet stand. */
export function drawStance(c, id, name, x, y) { c.drawImage(stances[id][name], Math.round(x) - 16 - PAD[0], Math.round(y) - 32 - PAD[1]); }

/** Walking pose. facing: up/down/left/right; phase: 0..3 step counter. */
export function drawActor(c, id, facing, phase, x, y) {
  const step = phase & 1;
  if (facing === 'down') drawFrame(c, id, 'dn' + step, x, y, phase === 3);
  else if (facing === 'up') drawFrame(c, id, 'up' + step, x, y, phase === 3);
  else drawFrame(c, id, 'sd' + step, x, y, facing === 'right');
}
/** Head only, 16x12, for the turn-order strip. */
export const drawFace = (c, id, x, y) => c.drawImage(sheets[id], 0, 0, 16, 12, x, y + 1, 16, 12);
/** Head and shoulders at double size inside a framed plate. */
export function drawPortrait(c, id, x, y) {
  c.fillStyle = '#f8f8f8'; c.fillRect(x, y, 36, 34); c.fillStyle = '#383870'; c.fillRect(x + 1, y + 1, 34, 32);
  c.imageSmoothingEnabled = false; c.drawImage(sheets[id], 0, 0, 16, 16, x + 2, y + 1, 32, 32);
}
