// Step 1 of the SNES build: runs the web game's own drawing code and dumps maps, the world, people, battle art and dialogue to build/export.json.
require('./sound.cjs');
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHIP = JSON.parse(fs.readFileSync(path.join(__dirname, 'ship.json')));
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, q.url === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
server.listen(0, async () => {
  const browser = await chromium.launch(), page = await browser.newPage(), base = `http://localhost:${server.address().port}/`;
  page.on('pageerror', e => { console.error(e); process.exitCode = 1; });
  await page.route(/fonts\./, r => r.abort()); await page.goto(base); await page.waitForFunction(() => window.hollowlight);
  const out = await page.evaluate(async ({ maps: ids, world: area, keys: names, later, never, moved, still, nodes }) => {
    const keys = s => names.reduce((t, [a, b]) => t.replaceAll(a, b), s);
    const [{ db, tileAt, isSolid }, T, S, U, story, party, M, V, F] = await Promise.all(['data', 'tiles', 'sprites', 'ui', 'story', 'party', 'monsters', 'vehicles', 'flight'].map(f => import(`/js/${f}.js`)));
    for (const [k, v] of Object.entries(nodes)) { const [f, n] = k.split('#'); db.dialogues[f].nodes[n] = v; }       // what is said differently in this version
    party.newGame(); const check = party.check, game = hollowlight.party.game; game.flags = {};
    const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d', { willReadFrequently: true })]; };
    /** Where a prop is drawn, and its picture as it looks right now. */
    function placed(p) {
      const d = T.PROPS[p.type], [ox, oy] = p.offset || [0, 0], bottom = (p.at[1] + (d.solid[1] || 1)) * 16 + oy;
      const state = p.item ? (game.flags[p.flag] ? 'open' : 'closed') : (p.state?.find(s => check(s.if))?.state || '') + (p.type === 'belt' ? 0 : '');
      return { cv: T.propCanvas(p, state), x: p.at[0] * 16 + ox + (d.solid[0] ? (d.solid[0] * 16 - d.w) >> 1 : 0), y: bottom - d.h, bottom };
    }
    function picture(m) {
      const w = m.w * 16, h = m.h * 16, [gc, g] = canvas(w, h), [oc, o] = canvas(w, h), [tc, t] = canvas(w, h), objects = [];
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        const d = tileAt(m, x, y); T.drawGround(g, d, d.blend ? T.tileMask(m, d, x, y) : 0, x, y, x * 16, y * 16, 0);
        if (T.isTall(d)) objects.push([y * 16 + 15, c => T.drawTall(c, d, x, y, x * 16, y * 16), x * 16 - 16, y * 16 - 48, 48, 64]);
      }
      for (const p of m.props) if (check(p.if)) { const q = placed(p); objects.push([q.bottom - 1, c => c.drawImage(q.cv, q.x, q.y), Math.floor(q.x), Math.floor(q.y), q.cv.width + 1, q.cv.height + 1]); }
      objects.sort((a, b) => a[0] - b[0]);
      const over = new Set();                                  // 8x8 tiles that hide whoever walks behind them
      for (const [key, draw, ax, ay, aw, ah] of objects) {
        const x0 = Math.max(0, ax), y0 = Math.max(0, ay), x1 = Math.min(w, ax + aw), y1 = Math.min(h, ay + ah); draw(o); if (x1 <= x0 || y1 <= y0) continue;
        t.clearRect(0, 0, w, h); draw(t); const px = t.getImageData(x0, y0, x1 - x0, y1 - y0).data;
        for (let y = y0; y < y1; y++) if (key > (y >> 4) * 16 + 15) for (let x = x0; x < x1; x++) if (px[((y - y0) * (x1 - x0) + x - x0) * 4 + 3] && !isSolid(m, x >> 4, y >> 4, T.PROPS, check)) over.add((y >> 3) * m.w * 2 + (x >> 3));
      }
      return { ground: gc.toDataURL(), objects: oc.toDataURL(), over: [...over] };
    }
    const size = r => r.size || T.PROPS[r.type]?.solid?.map(v => v || 1) || [1, 1];
    /** What a trigger waits for. A fight that is over is the engine's own affair. */
    const waits = t => { const c = { ...t.if }; if (t.kind === 'battle') delete c[t.flag]; return Object.keys(c).length ? c : undefined; };
    /** How a map looks and behaves with the flags as they are. */
    function look(m) {
      const cells = []; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) cells.push((isSolid(m, x, y, T.PROPS, check) ? 1 : 0) + (tileAt(m, x, y).counter ? 2 : 0) + (tileAt(m, x, y).slick ? 4 : 0));
      return { ...picture(m), cells, belts: m.props.filter(p => p.type === 'belt' && check(p.if)).map(p => [...p.at, p.state.find(s => check(s.if)).state]), open: m.triggers.map(t => check(waits(t))), talk: [...m.props, ...m.spots].filter(p => p.dialogue && check(p.if)).map(p => ({ at: p.at, size: size(p), dialogue: p.dialogue })) };
    }
    // people who stand somewhere else here, because a map holds four of them beside the party
    for (const [who, { map, at, facing }] of Object.entries(moved)) for (const m of Object.values(db.maps)) { const n = m.npcs.find(n => n.id === who); if (n && m.id !== map) { m.npcs.splice(m.npcs.indexOf(n), 1); db.maps[map].npcs.push({ ...n, at, facing }); break; } }
    const maps = ids.map(id => {
      const m = db.maps[id], flags = new Set(); for (const p of m.props) for (const k of [...Object.keys(p.if || {}), ...(p.state || []).flatMap(s => Object.keys(s.if)), ...(p.item ? [p.flag] : [])]) flags.add(k); for (const t of m.triggers) for (const k of Object.keys(waits(t) || {})) flags.add(k);
      const names = []; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) names.push(tileAt(m, x, y).name);
      const base = look(m), team = new Map([...flags].filter(f => !later.includes(f) && !still.includes(f)).map(f => [f, [f]]));
      for (const c of [...m.props.flatMap(p => [p.if, ...(p.state || []).map(s => s.if)]), ...m.triggers.map(waits)]) { const k = Object.keys(c || {}).filter(f => team.has(f)); for (const f of k) { const all = [...new Set([...team.get(k[0]), ...team.get(f)])]; for (const g of all) team.set(g, all); } }
      const teams = [...new Set(team.values())], states = t => Array.from({ length: (1 << t.length) - 1 }, (_, n) => Object.fromEntries(t.map((f, i) => [f, !!(n + 1 >> i & 1)]))).filter(on => !never.some(l => l.every(f => on[f])));
      const seenWith = on => { Object.assign(game.flags, on); const v = { if: on, ...look(m) }; for (const f in on) delete game.flags[f]; return v; }, variants = teams.flatMap(states).map(seenWith);
      // two things on one square that change for different reasons: a chest under water
      const wants = t => m.props.filter(p => [p.item && p.flag, ...Object.keys(p.if || {})].some(f => t.includes(f))).map(p => String(p.at));
      const pairs = teams.flatMap((a, i) => teams.slice(i + 1).filter(b => { const at = new Set(wants(a)); return wants(b).some(p => at.has(p)); }).flatMap(b => states(a).flatMap(x => states(b).map(y => seenWith({ ...x, ...y })))));
      return { id, music: m.music, name: m.name, w: m.w, h: m.h, base, variants, pairs, names, light: m.light, twin: m.twin, push: m.push, save: !!m.save, rest: !!m.rest, npcs: [...m.npcs, ...(m.push?.at || []).map((at, i) => ({ id: `${m.push.type}${i}`, sprite: m.push.type, at, facing: 'down', if: { [m.push.flag]: false }, dialogue: null }))], encounters: m.encounters, triggers: m.triggers.map(r => ({ ...r, if: waits(r), size: r.size || [1, 1] })),
        chests: m.props.filter(p => p.item || p.gold).map(c => ({ at: c.at, flag: c.flag, item: c.item, gold: c.gold, count: c.count || 1, name: c.item && party.itemDef(c.item).name })) };
    });
    // the whole world, three continents with sea between them. Places are counted from `at` and go round, so that saves from the days of one continent still fit
    const wm = db.maps.world, { at: [X0, Y0], size: [W, H], regions } = area, wx = x => (x + X0) % wm.w, lx = x => (x - X0 + wm.w) % wm.w, at2 = (x, y) => tileAt(wm, wx(x), y + Y0), solidAt = (x, y, by) => isSolid(wm, wx(x), y + Y0, T.PROPS, check, by);
    const cells = [], zones = [], used = new Map(), open = wm.places.filter(p => !p.secret), zoneOf = (n, X, Y) => {             // 1, 2, ... into the list of encounters met here; 0 is safe
      const near = open.reduce((a, b) => (Math.hypot(b.at[0] - X, b.at[1] - Y) < Math.hypot(a.at[0] - X, a.at[1] - Y) ? b : a)).id, z = n === 'gloom' ? wm.glooms.reduce((a, b) => (Math.hypot(b.at[0] - X, b.at[1] - Y) < Math.hypot(a.at[0] - X, a.at[1] - Y) ? b : a)) : wm.encounters.find(e => e.tiles.includes(n) && (!e.near || e.near.includes(near)));
      if (z?.text && !z.lines) z.lines = z.text.map(s => U.wrap(s, 212));
      if (z && !used.has(z)) used.set(z, used.size + 1); return z ? used.get(z) : 0;
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {       // $80 solid, $40 not open ground, both: a strider gets through
      const d = at2(x, y), s = solidAt(x, y), c = s ? (solidAt(x, y, 'bird') ? 0x80 : 0xc0) : d.land ? 0 : 0x40; cells.push(c); zones.push(c & 0x80 && c !== 0xc0 ? 0 : zoneOf(d.name, wx(x), y + Y0));
    }
    const pieces = regions.map(([rx, ry, rw, rh]) => {               // what a region shows: everything no further than a screen from where one can stand
      const near = new Uint8Array(rw * rh), here = (x, y) => x >= rx && y >= ry && x < rx + rw && y < ry + rh, spot = (x, y) => (y - ry) * rw + x - rx;
      for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) if (cells[y * W + x] !== 0x80 || at2(x, y).name !== 'deep') for (let j = -8; j < 9; j++) for (let i = -9; i < 10; i++) if (here(x + i, y + j)) near[spot(x + i, y + j)] = 1;
      const [gc, g] = canvas(rw * 16, rh * 16), [oc, o] = canvas(rw * 16, rh * 16), over = new Set(), objects = [];
      for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) {
        if (!near[spot(x, y)]) continue; const d = at2(x, y), X = wx(x), Y = y + Y0, px = (x - rx) * 16, py = (y - ry) * 16;
        T.drawGround(g, d, d.blend ? T.tileMask(wm, d, X, Y) : 0, X & 1, Y & 1, px, py, 0);      // fewer variants than on the web, so that the tiles fit
        if (T.isTall(d)) { const [tc, t] = canvas(48, 64); T.drawTall(t, d, X & 1, Y & 1, 16, 48); objects.push([py + 15, tc, px - 16, py - 48]); }
      }
      const marks = []; for (const p of wm.props) { const x = lx(p.at[0]), y = p.at[1] - Y0; if (!check(p.if) || !here(x, y) || !near[spot(x, y)]) continue; const q = placed(p), dx = (x - rx - p.at[0]) * 16, dy = (-ry - Y0) * 16; objects.push([q.bottom - 1 + dy, q.cv, q.x + dx, q.y + dy]); marks.push([q.x + dx + rx * 16, q.y + dy + ry * 16, q.cv.width, q.cv.height]); }
      objects.sort((a, b) => a[0] - b[0]);
      for (const [key, cv, x0, y0] of objects) {
        o.drawImage(cv, x0, y0); const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
        for (let y = 0; y < cv.height; y++) { const Y = y0 + y; if (Y >= 0 && key > (Y >> 4) * 16 + 15) for (let x = 0; x < cv.width; x++) if (px[(y * cv.width + x) * 4 + 3]) over.add((Y >> 3) * rw * 2 + (x0 + x >> 3)); }
      }
      return { rect: [rx, ry, rw, rh], ground: gc.toDataURL(), objects: oc.toDataURL(), over: [...over], near: Array.from(near).join(''), marks };
    });
    const sea = (() => { const [c, g] = canvas(16, 16), d = at2(0, 0); T.drawGround(g, d, d.blend ? T.tileMask(wm, d, wx(0), Y0) : 0, 0, 0, 0, 0, 0); return c.toDataURL(); })();
    const world = { music: wm.music, w: W, h: H, at: [X0, Y0], pieces, sea, cells, zones, mooring: [lx(wm.airship[0]), wm.airship[1] - Y0], encounters: [...used.keys()], triggers: wm.triggers.map(t => ({ ...t, local: [lx(t.at[0]), t.at[1] - Y0], size: t.size || [1, 1] })), places: wm.places };
    // the airship: from behind, level and leaning, from the side, a sky that goes round, and what is said on board
    const sheetOf = (cvs, w, h) => { const [c, g] = canvas(w * cvs.length, h); cvs.forEach((v, i) => g.drawImage(v, i * w + (w - v.width >> 1), h - v.height)); return c.toDataURL(); };
    const ship = { rear: sheetOf([-1, 0, 1].map(V.shipRear), 80, 64), side: sheetOf([V.shipSide()], 48, 48) };
    { const [c, k] = canvas(256, 64), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], ramp = ['#3878c8', '#5090d8', '#70a8e0', '#90c0e8', '#a8cfea', '#b8d6ec'];
      for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) { k.fillStyle = ramp[Math.max(0, Math.min(5, Math.floor(y / 60 * 6 + B[(y & 3) * 4 + (x & 3)] / 16 - .5)))]; k.fillRect(x, y, 1, 1); }
      for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) for (const wrap of [-256, 0, 256]) { const x = i * 43 + j * 9 + wrap, y = 32 + (i * 13) % 18 - (j % 3) * 3, r = 5 + (i + j * 2) % 5; for (const [col, dy] of [['#d8e8f4', 2], ['#fff', 0]]) { k.fillStyle = col; k.fillRect(x - r, y + dy, r * 2.4 | 0, 3); k.fillRect(x - r * .6 | 0, y + dy - 3, r * 1.4 | 0, 3); } }
      ship.sky = c.toDataURL(); }
    ship.notes = ['Up flies, Left and Right turn, A lands', 'Nowhere to land here'].map(s => { const [c, g] = canvas(256, 24), w = U.textWidth(s) + 20; U.win(g, 256 - w >> 1, 2, w, 20); U.text(g, s, 128, 8, undefined, 'center'); return c.toDataURL(); });
    // dialogue, already broken into lines of the box
    const WIDTH = 212, dialogues = {}, lines = s => U.wrap(story.withDirections(keys(s)), WIDTH);
    for (const [id, d] of Object.entries(db.dialogues)) dialogues[id] = { start: d.start, nodes: Object.fromEntries(Object.entries(d.nodes).map(([n, v]) => [n, { ...v, text: v.text?.map(lines), choices: v.choices?.map(c => ({ ...c, width: U.textWidth(c.text) })) }])) };
    // people: six walking frames side by side
    const who = new Set([...db.game.party.map(p => db.characters[p].sprite), ...maps.flatMap(m => m.npcs.map(n => n.sprite))]), sprites = {};
    for (const id of who) { const [cv, c] = canvas(96, 32); if (T.PROPS[id]) { const p = T.propCanvas({ type: id, at: [0, 0] }, ''), h = p.height; for (let i = 0; i < 6; i++) { c.drawImage(p, 0, 0, 8, h, i * 16, 32 - h, 8, h); c.drawImage(p, p.width - 8, 0, 8, h, i * 16 + 8, 32 - h, 8, h); } sprites[id] = cv.toDataURL(); continue; } ['dn0', 'dn1', 'up0', 'up1', 'sd0', 'sd1'].forEach((f, i) => S.drawFrame(c, id, f, i * 16, 8)); sprites[id] = cv.toDataURL(); }
    // striders in a sheet of 32x32 pictures, four to a row: down, up, side with two steps each, then the same wading
    const [bv, b] = canvas(128, 96); ['down', 'up', 'left'].forEach((f, i) => { for (let k = 0; k < 4; k++) {
      const n = (k >> 1) * 6 + i * 2 + (k & 1), x = (n & 3) * 32, y = (n >> 2) * 32, deep = k >> 1 ? 6 : 0; b.save(); b.beginPath(); b.rect(x, y, 32, 32); b.clip(); V.drawBird(b, f, k & 1, x + 8, y + 16 + deep); b.restore();
      if (deep) { b.fillStyle = '#e8f8f8'; b.fillRect(x + 9 - (k & 1), y + 30, 14 + (k & 1) * 2, 1); }
    } });
    // battle: six poses for each hero, their faces, every enemy that can turn up, the scenery, and small things
    const heroes = db.game.party.map(p => { const [cv, c] = canvas(64 * 6, 48), id = db.characters[p].sprite; ['ready', 'atk', 'kneel', 'ko'].forEach((n, i) => S.drawStance(c, id, n, i * 64 + 32, 42)); ['dn0', 'dn1'].forEach((f, i) => S.drawFrame(c, id, f, (i + 4) * 64 + 24, 18)); const [fv, f] = canvas(16, 16); S.drawFace(f, id, 0, 1); return { cells: cv.toDataURL(), face: fv.toDataURL() }; });
    const groups = [...maps, world].flatMap(m => [...m.encounters.flatMap(z => z.groups), ...m.triggers.filter(t => t.battle).map(t => t.battle.enemies)]), foes = {};
    for (const id of new Set(groups.flat())) { const d = db.enemies[id], cv = M.monsterCanvas(d); foes[id] = { art: cv.toDataURL(), w: cv.width, h: cv.height, icon: M.monsterIcon(d).toDataURL() }; }
    const scenes = Object.fromEntries([...new Set(['field', 'forest', 'cave', 'gloom', ...world.encounters.map(z => z.backdrop || 'gloom'), ...maps.flatMap(m => [...m.encounters.map(z => z.backdrop), ...m.triggers.filter(t => t.battle).map(t => t.battle.backdrop)])])].map(n => [n, T.backdrop(n).toDataURL()]));
    const [uv, u] = canvas(128, 128); U.hand(u, 0, 0); ['#f8f8f8', '#58d068', '#58a0f8', '#c890f0'].forEach((c, j) => { for (let i = 0; i < 10; i++) U.text(u, i, i * 8 + 1, 16 + j * 16, c); });
    const words = { weak: ['Weak!', '#f8d860'], resist: ['Resist', '#f8f8f8'], miss: ['No effect', '#f8f8f8'], poison: ['Poison', '#c890f0'], cured: ['Cured', '#58d068'], guard: ['Guarded', '#58a0f8'], pushed: ['Pushed', '#f8d860'], haste: ['Hurried', '#f8d860'], known: ['Expected', '#a8a8c8'], lines: [db.maps.library_page.triggers.find(t => t.battle).battle.doom.label, '#f8d860'] };
    const drawn = Object.entries(words).map(([k, [s, c]]) => { const [cv, x] = canvas(64, 16); if (k === 'lines') { x.fillStyle = 'rgb(24,24,40)'; x.fillRect(0, 0, 64, 8); } U.text(x, s, k === 'lines' ? 2 : 0, 0, c); return [k, cv.toDataURL(), Math.ceil((U.textWidth(s) + (k === 'lines' ? 11 : 1)) / 8)]; });
    // the belts: a row for each direction, four pictures of each
    const [ev, ec] = canvas(64, 64); ['down', 'up', 'left', 'right'].forEach((d, j) => { for (let i = 0; i < 4; i++) ec.drawImage(T.propCanvas({ type: 'belt', at: [0, 0] }, d + i), i * 16, j * 16); });
    // the title picture, 256x224
    const [tv, t] = canvas(256, 224), night = T.backdrop('night'); t.imageSmoothingEnabled = false; t.fillStyle = '#181440'; t.fillRect(0, 0, 256, 224); t.drawImage(night, 0, 0, night.width, night.height, 0, 30, 256, Math.round(night.height * 256 / night.width));
    const word = 'Hollowlight', [wc, w] = canvas(U.textWidth(word) + 1, 10); U.text(w, word, 0, 0, '#f8d860'); const k = 4, x0 = Math.round((256 - wc.width * k) / 2); t.drawImage(wc, x0, 42, wc.width * k, 10 * k);
    db.game.party.forEach((p, i) => S.drawFrame(t, db.characters[p].sprite, 'dn0', 80 + i * 27, 118));
    // font: width and eight rows per character
    const font = []; for (let ch = 32; ch < 127; ch++) { const s = String.fromCharCode(ch), fw = U.textWidth(s) - 1, [, f] = canvas(8, 10); U.text(f, s, 0, 0, '#ffffff'); const px = f.getImageData(0, 0, 8, 8).data, rows = []; for (let y = 0; y < 8; y++) { let b = 0; for (let x = 0; x < 8; x++) if (px[(y * 8 + x) * 4] === 255) b |= 128 >> x; rows.push(b); } font.push([fw, ...rows]); }
    const chapters = story.chapters().slice(0, 8).map(c => ({ places: c.places, title: c.title, goal: story.withDirections(c.goal) }));
    // the map page: the same piece of the world at three quarters of a pixel a square. Rivers and roads are thin, so they win over what lies next to them
    const pic = F.worldPicture(wm), pc = pic.getContext('2d').getImageData(0, 0, pic.width, pic.height).data, px = pic.width / wm.w, thin = ['bridge', 'river', 'path'];
    const mapOf = (N, M, w, h) => { const [mv, mc] = canvas(N, M); for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) {
      const at = []; for (const j of new Set([Math.floor(y * h / M), Math.ceil((y + 1) * h / M) - 1])) for (const i of new Set([Math.floor(x * w / N), Math.ceil((x + 1) * w / N) - 1])) at.push([wx(i), j + Y0]);
      const [i, j] = (w < 300 ? thin : []).map(n => at.find(([i, j]) => tileAt(wm, i, j).name === n)).find(Boolean) || at[0], o = (Math.floor(j * px) * pic.width + Math.floor(i * px)) * 4; mc.fillStyle = `rgb(${pc[o]},${pc[o + 1]},${pc[o + 2]})`; mc.fillRect(x, y, 1, 1);
    } return mv.toDataURL(); };
    return { maps, world, mapPicture: mapOf(192, 192, 256, 256), worldPicture: mapOf(192, 144, W, H), cornerPicture: mapOf(64, 48, W, H), ship, glooms: wm.glooms.map(({ id, name, at }) => ({ id, name, at })), chapters, dialogues, sprites, belts: ev.toDataURL(), birds: bv.toDataURL(), battle: { heroes, foes, scenes, ui: uv.toDataURL(), words: drawn }, party: db.game.party.map(p => db.characters[p].sprite), title: tv.toDataURL(), font, start: db.game.start, gold: db.game.gold, items: db.game.items,
      itemNames: Object.fromEntries([...Object.entries(db.items), ...Object.entries(db.equipment)].map(([i, v]) => [i, v.name])) };
  }, SHIP);
  fs.mkdirSync(path.join(__dirname, 'build'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'build/export.json'), JSON.stringify(out));
  await browser.close(); server.close(); console.log(`exported ${out.maps.length} maps, the world around them, ${Object.keys(out.sprites).length} people, ${Object.keys(out.battle.foes).length} kinds of enemy`);
});
