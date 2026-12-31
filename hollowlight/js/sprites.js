// Character sprites: 16x24 pixel templates drawn as text, recoloured and dressed
// from data/sprites.json. No image files are used anywhere in the game.
//
// Template letters: o outline | h H j hair (mid, light, shade) | s S skin | e eye
// c C d cloth (mid, light, shade) | b trim | p P legs | t boots
// Letters added by the "mods" below: k K l cape | w v beard/white

const TEMPLATES = {
  dn0: `
................
....oooooooo....
...ohhHHHhhho...
..ohhHHHHhhhho..
..ohHHhhhhhhho..
.ohhhhhhhhhhhjo.
.ohhhhjhhjhhhjo.
.ohhjsshjsshjjo.
.ojjsssssssssjo.
.ojsesssssesjjo.
..osesssssesSo..
..oSsssSsssSSo..
...ooSssssSoo...
..occobbbbocco..
.occCcbCCbcccdo.
.ocCoccCCccocdo.
.osSoccCcccoSso.
..ooobbbbbbooo..
...occcddcccdo..
...oppPooppPo...
...oppPooppPo...
...ottoo.otto...
...ooo....ooo...
................`,
  dn1: `
................
................
....oooooooo....
...ohhHHHhhho...
..ohhHHHHhhhho..
..ohHHhhhhhhho..
.ohhhhhhhhhhhjo.
.ohhhhjhhjhhhjo.
.ohhjsshjsshjjo.
.ojjsssssssssjo.
.ojsesssssesjjo.
..osesssssesSo..
..oSsssSsssSSo..
...ooSssssSoo...
..occobbbbocco..
.occCcbCCbccco..
.oCoccCCcccodo..
.osoccCcccdosSo.
..oobbbbbbbooo..
...occcddcddo...
...oppPoopppo...
...oppPo.ottoo..
...otto...oo....
...ooo..........`,
  up0: `
................
....oooooooo....
...ohhHHHhhho...
..ohhHHHHhhhho..
..ohHHHhhhhhho..
.ohhHhhhhhhhhjo.
.ohhhhhhhhhhhjo.
.ohhhhhhhhhhjjo.
.ohhhhhhhhhhjjo.
.ojhhhhhhhhhjjo.
..ojhhjhhjhjjo..
..oojjhjjhjjoo..
...oojjjjjjoo...
..occoojjoocco..
.occCccccccccdo.
.ocCoccCCccocdo.
.osSoccccccoSso.
..ooobbbbbbooo..
...occcddcccdo..
...oppPooppPo...
...oppPooppPo...
...ottoo.otto...
...ooo....ooo...
................`,
  up1: `
................
................
....oooooooo....
...ohhHHHhhho...
..ohhHHHHhhhho..
..ohHHHhhhhhho..
.ohhHhhhhhhhhjo.
.ohhhhhhhhhhhjo.
.ohhhhhhhhhhjjo.
.ohhhhhhhhhhjjo.
.ojhhhhhhhhhjjo.
..ojhhjhhjhjjo..
..oojjhjjhjjoo..
...oojjjjjjoo...
..occoojjoocco..
.occCccccccccdo.
.oCoccCCcccodo..
.osoccccccdosSo.
..oobbbbbbbooo..
...occcddcddo...
...oppPoopppo...
...oppPo.ottoo..
...otto...oo....
...ooo..........`,
  sd0: `
................
....ooooooo.....
...ohhHHhhhoo...
..ohHHHHhhhhho..
..ohHHhhhhhhhjo.
.ohhhhhhhhhhhjo.
.ohhhhhhjhhhhjo.
.ojhjsshjjhhhjo.
..osssssjsshhjo.
..osesssssSjjjo.
..osesssssSjjo..
..osssssSSSjo...
...ooSssSSoo....
....obbbbcdo....
...occCccccdo...
...occCCoccdo...
...occcosSodo...
...obbbooobbo...
...occcdccddo...
...oppppPPPo....
....oppPPPo.....
....otttto......
....oooooo......
................`,
  sd1: `
................
................
....ooooooo.....
...ohhHHhhhoo...
..ohHHHHhhhhho..
..ohHHhhhhhhhjo.
.ohhhhhhhhhhhjo.
.ohhhhhhjhhhhjo.
.ojhjsshjjhhhjo.
..osssssjsshhjo.
..osesssssSjjjo.
..osesssssSjjo..
..osssssSSSjo...
...ooSssSSoo....
....obbbbcdo....
...occCccccdo...
..osScCCcoddo...
..ooobbbbbosSo..
...occcdccdoo...
..oppppooPPPo...
.oppPoo..oPPPo..
.otto.....otto..
.oooo.....oooo..
................`,
  atk: `
................
................
....ooooooo.....
...ohhHHhhhoo...
..ohHHHHhhhhho..
..ohHHhhhhhhhjo.
.ohhhhhhhhhhhjo.
.ohhhhhhjhhhhjo.
.ojhjsshjjhhhjo.
..osssssjsshhjo.
..osesssssSjjjo.
..osesssssSjjo..
..osssssSSSjo...
oo.ooSssSSoo....
osoooobbbbcdo...
osSCcccCcccdo...
.oooCccCccddo...
....obbbbbbbo...
...occccdcddo...
..oppppPoPPPPo..
.oppppo...oPPPo.
.ottoo.....otto.
.oooo......oooo.
................`,
  ko: `
................
................
................
................
................
................
................
....ooooooo.....
...ohhHHhhhoo...
..ohHHHHhhhhho..
..ohHHhhhhhhhjo.
.ohhhhhhhhhhhjo.
.ohhhhhhjhhhhjo.
.ojhjsshjjhhhjo.
..osssssjsshhjo.
..oSssssssSjjjo.
..osooosssSjjo..
..osssssSSSjo...
...ooSssSSoooo..
..occcbbbccccdo.
..osScCCccccddo.
.oppppPooPPPPPo.
.otttoppppPPtto.
.oooooooooooooo.`,
};

/** Frame order inside a sheet. Side frames face left; flip them for right. */
export const FRAMES = Object.keys(TEMPLATES);

const parse = t => {
  const g = t.trim().split('\n').map(r => r.padEnd(16, '.').split(''));
  while (g.length < 24) g.push(Array(16).fill('.'));
  return g;
};
const topRow = g => g.findIndex(r => r.includes('o'));
const view = n => n.slice(0, 2);                       // dn, up, sd, at(k), ko
const lift = n => (/[01]$/.test(n) ? +n[2] : 1);       // step frames sit 1px lower

/** Costume pieces. Each edits a letter grid in place: (grid, frameName). */
const MODS = {
  long(g, n) {
    if (n === 'ko') return;
    const k = view(n) === 'sd' || n === 'atk' ? (n === 'sd0' ? 0 : 1) : lift(n);
    if (view(n) === 'up') {
      for (let y = 12 + k; y < 19 + k; y++) {
        for (let x = 4; x < 12; x++) g[y][x] = y < 18 + k ? 'jhhhHhhj'[x - 4] : 'o';
        g[y][3] = g[y][12] = 'o';
      }
    } else if (view(n) === 'dn') {
      for (let y = 10 + k; y < 17 + k; y++) {
        [[0, 'o'], [1, 'h'], [2, 'j'], [13, 'h'], [14, 'j'], [15, 'o']].forEach(([x, c]) => { g[y][x] = c; });
      }
      [1, 2, 13, 14].forEach(x => { g[17 + k][x] = 'o'; });
    } else {
      for (let y = 10 + k; y < 18 + k; y++) for (let i = 0; i < 4; i++) g[y][11 + i] = 'hhjo'[i];
      [11, 12, 13].forEach(x => { g[18 + k][x] = 'o'; });
    }
  },
  robe(g, n) {
    if (n === 'atk' || n === 'ko') return;
    const [a, b] = view(n) === 'sd' ? [3, 12] : [2, 13];
    for (let y = 18 + lift(n); y < 21; y++) {
      for (let x = a; x <= b; x++) g[y][x] = (x + y) % 4 ? 'c' : 'd';
      g[y][a + 1] = 'C'; g[y][b - 1] = 'd'; g[y][a] = g[y][b] = 'o';
    }
    for (let x = a + 1; x < b; x++) { g[21][x] = 'b'; g[22][x] = x === 6 || x === 9 ? 't' : 'o'; }
    g[21][a] = g[21][b] = 'o'; g[23].fill('.');
  },
  cape(g, n) {
    if (n === 'atk' || n === 'ko') return;
    const k = lift(n);
    if (view(n) === 'up') {
      for (let y = 13 + k; y < 21; y++) {
        for (let x = 3; x < 13; x++) g[y][x] = 'kKkkkkKkkl'[x - 3];
        g[y][2] = g[y][13] = 'o';
      }
      for (let x = 3; x < 13; x++) g[20 + k][x] = 'o';
    } else if (view(n) === 'sd') {
      for (let y = 13 + k; y < 21; y++) {
        const w = 11 + Math.floor((y - 13) / 3);
        for (let x = 11; x < w + 3; x++) g[y][x] = x < w + 1 ? 'k' : 'l';
        if (w + 3 < 16) g[y][w + 3] = 'o';
      }
      for (let x = 11; x < 15; x++) g[21][x] = 'o';
    } else {
      for (let y = 14 + k; y < 21; y++) { g[y][y < 17 ? 1 : 2] = 'k'; g[y][y < 17 ? 14 : 13] = 'l'; }
    }
  },
  hat(g) {
    const top = topRow(g), swap = { h: 'c', H: 'C', j: 'd' };
    for (let y = top; y < top + 6; y++) for (let x = 0; x < 16; x++) g[y][x] = swap[g[y][x]] || g[y][x];
    for (let x = 1; x < 15; x++) if (g[top + 5][x] !== '.') g[top + 5][x] = 'b';
  },
  plume(g, n) {
    const t = topRow(g), x = view(n) === 'dn' ? 11 : view(n) === 'up' ? 4 : 10;
    [[0, 1, 'w'], [1, 1, 'w'], [1, 0, 'w'], [2, 0, 'v'], [0, 2, 'w'], [1, 2, 'v']].forEach(([dx, dy, c]) => { g[Math.max(0, t - 1 + dy)][x + dx] = c; });
  },
  beard(g, n) {
    if (view(n) === 'up' || n === 'ko') return;
    let eye = 0; g.forEach((r, y) => { if (r.includes('e')) eye = y; });
    const [a, b] = view(n) === 'dn' ? [4, 11] : [2, 8];
    for (let y = eye + 1; y < eye + 5; y++) for (let x = a; x <= b; x++) if ('sSbcCo'.includes(g[y][x])) g[y][x] = (x + y) % 3 ? 'w' : 'v';
  },
  spiky(g) {
    const t = topRow(g);
    [[3, 0], [6, 1], [9, 1], [12, 0]].forEach(([x, h]) => {
      g[Math.max(0, t - h)][x] = 'o';
      if (h) { g[t][x] = 'H'; g[t][x - 1] = 'o'; }
    });
    g[t + 1][2] = g[t + 2][1] = g[t + 3][1] = 'o';
  },
};

const BASE = { o: '#201828', e: '#202040', w: '#f8f8f8', v: '#b8b8c8', s: '#f8d0a0', S: '#d89868', b: '#f0c840', t: '#704020' };

function palette(look) {
  const p = { ...BASE };
  const put = (letters, list) => list && [...letters].forEach((l, i) => { p[l] = list[i]; });
  put('jhH', look.hair); put('dcC', look.cloth); put('pP', look.legs || ['#5868a8', '#384070']);
  put('kKl', look.cape || ['#c03838', '#e86858', '#801830']); put('sS', look.skin);
  if (look.boots) p.t = look.boots;
  if (look.trim) p.b = look.trim;
  if (look.eye) p.e = look.eye;
  return p;
}

const sheets = {};

/** Build one 16x24-per-frame canvas for every entry of data/sprites.json. */
export function buildSprites(defs) {
  for (const [id, look] of Object.entries(defs)) {
    const cv = document.createElement('canvas');
    cv.width = 16 * FRAMES.length; cv.height = 24;
    const c = cv.getContext('2d'), pal = palette(look);
    FRAMES.forEach((name, i) => {
      const g = parse(TEMPLATES[name]);
      for (const m of look.mods || []) MODS[m](g, name);
      g.forEach((row, y) => row.forEach((l, x) => {
        if (l !== '.') { c.fillStyle = pal[l]; c.fillRect(i * 16 + x, y, 1, 1); }
      }));
    });
    sheets[id] = cv;
  }
}
export const spriteMods = () => Object.keys(MODS);

/** Draw one frame with its top-left corner at x,y. */
export function drawFrame(c, id, frame, x, y, flip = false) {
  const sx = FRAMES.indexOf(frame) * 16;
  x = Math.round(x); y = Math.round(y);
  if (!flip) { c.drawImage(sheets[id], sx, 0, 16, 24, x, y, 16, 24); return; }
  c.save(); c.translate(x + 16, y); c.scale(-1, 1);
  c.drawImage(sheets[id], sx, 0, 16, 24, 0, 0, 16, 24); c.restore();
}

/** Walking pose. facing: up/down/left/right; phase: 0..3 step counter. */
export function drawActor(c, id, facing, phase, x, y) {
  const step = phase & 1;
  if (facing === 'down') drawFrame(c, id, 'dn' + step, x, y, phase === 3);
  else if (facing === 'up') drawFrame(c, id, 'up' + step, x, y, phase === 3);
  else drawFrame(c, id, 'sd' + step, x, y, facing === 'right');
}

/** Head only, 16x13, for the turn-order strip. */
export const drawFace = (c, id, x, y) => c.drawImage(sheets[id], 0, 0, 16, 13, x, y, 16, 13);

/** 16x14 face crop drawn at double size inside a framed plate. */
export function drawPortrait(c, id, x, y) {
  c.fillStyle = '#f8f8f8'; c.fillRect(x, y, 36, 34);
  c.fillStyle = '#383870'; c.fillRect(x + 1, y + 1, 34, 32);
  c.imageSmoothingEnabled = false;
  c.drawImage(sheets[id], 0, 0, 16, 15, x + 2, y + 3, 32, 30);
}
