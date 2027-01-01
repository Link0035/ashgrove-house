// Step 1 of the SNES build: runs the web game's own drawing code and dumps maps, people and dialogue to build/export.json.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), MAPS = ['wickhollow', 'wick_inn', 'wick_gear', 'wick_item', 'wick_magic', 'osric_house'];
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
  const out = await page.evaluate(async ids => {
    const [{ db, tileAt, isSolid, covers, dialogueRef }, T, S, U, story, party] = await Promise.all(['data', 'tiles', 'sprites', 'ui', 'story', 'party'].map(f => import(`/js/${f}.js`)));
    party.newGame(); const check = party.check, game = hollowlight.party.game; game.flags = {};
    const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d', { willReadFrequently: true })]; };
    function picture(m) {
      const w = m.w * 16, h = m.h * 16, [gc, g] = canvas(w, h), [oc, o] = canvas(w, h), [tc, t] = canvas(w, h), objects = [];
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        const d = tileAt(m, x, y); T.drawGround(g, d, d.blend ? T.tileMask(m, d, x, y) : 0, x, y, x * 16, y * 16, 0);
        if (T.isTall(d)) objects.push([y * 16 + 15, c => T.drawTall(c, d, x, y, x * 16, y * 16)]);
      }
      for (const p of m.props) {
        if (!check(p.if)) continue;
        const d = T.PROPS[p.type], [ox, oy] = p.offset || [0, 0], bottom = (p.at[1] + (d.solid[1] || 1)) * 16 + oy;
        const state = p.item ? (game.flags[p.flag] ? 'open' : 'closed') : p.state?.find(s => check(s.if))?.state || '';
        objects.push([bottom - 1, c => c.drawImage(T.propCanvas(p, state), p.at[0] * 16 + ox + (d.solid[0] ? (d.solid[0] * 16 - d.w) >> 1 : 0), bottom - d.h)]);
      }
      objects.sort((a, b) => a[0] - b[0]);
      const over = new Set();                                  // 8x8 tiles that hide whoever walks behind them
      for (const [key, draw] of objects) {
        draw(o); t.clearRect(0, 0, w, h); draw(t); const px = t.getImageData(0, 0, w, h).data;
        for (let y = 0; y < h; y++) if (key > (y >> 4) * 16 + 15) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] && !isSolid(m, x >> 4, y >> 4, T.PROPS, check)) over.add((y >> 3) * m.w * 2 + (x >> 3));
      }
      return { ground: gc.toDataURL(), objects: oc.toDataURL(), over: [...over] };
    }
    const maps = ids.map(id => {
      const m = db.maps[id], pics = [picture(m)], chests = m.props.filter(p => p.item);
      for (const c of chests) { game.flags[c.flag] = true; pics.push(picture(m)); delete game.flags[c.flag]; }
      const cells = []; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) cells.push((isSolid(m, x, y, T.PROPS, check) ? 1 : 0) + (tileAt(m, x, y).counter ? 2 : 0));
      const area = r => r.size || T.PROPS[r.type]?.solid?.map(v => v || 1) || [1, 1];
      return { id, name: m.name, w: m.w, h: m.h, cells, pics, ambient: m.light?.find(l => check(l.if))?.ambient, npcs: m.npcs, triggers: m.triggers.map(r => ({ ...r, size: r.size || [1, 1] })),
        talk: [...m.props, ...m.spots].filter(p => p.dialogue && check(p.if)).map(p => ({ at: p.at, size: area(p), dialogue: p.dialogue })),
        chests: chests.map(c => ({ at: c.at, flag: c.flag, item: c.item, count: c.count, name: party.itemDef(c.item).name })) };
    });
    // dialogue, already broken into lines of the box
    const WIDTH = 212, dialogues = {}, lines = s => U.wrap(story.withDirections(s), WIDTH);
    for (const [id, d] of Object.entries(db.dialogues)) dialogues[id] = { start: d.start, nodes: Object.fromEntries(Object.entries(d.nodes).map(([n, v]) => [n, { ...v, text: v.text?.map(lines), choices: v.choices?.map(c => ({ ...c, width: U.textWidth(c.text) })) }])) };
    // people: six walking frames side by side
    const who = new Set([...db.game.party.map(p => db.characters[p].sprite), ...maps.flatMap(m => m.npcs.map(n => n.sprite))]), sprites = {};
    for (const id of who) { const [cv, c] = canvas(96, 32); ['dn0', 'dn1', 'up0', 'up1', 'sd0', 'sd1'].forEach((f, i) => S.drawFrame(c, id, f, i * 16, 8)); sprites[id] = cv.toDataURL(); }
    // the title picture, 256x224
    const [tv, t] = canvas(256, 224), night = T.backdrop('night'); t.imageSmoothingEnabled = false; t.fillStyle = '#181440'; t.fillRect(0, 0, 256, 224); t.drawImage(night, 0, 0, night.width, night.height, 0, 30, 256, Math.round(night.height * 256 / night.width));
    const word = 'Hollowlight', [wc, w] = canvas(U.textWidth(word) + 1, 10); U.text(w, word, 0, 0, '#f8d860'); const k = 4, x0 = Math.round((256 - wc.width * k) / 2); t.drawImage(wc, x0, 42, wc.width * k, 10 * k);
    db.game.party.forEach((p, i) => S.drawFrame(t, db.characters[p].sprite, 'dn0', 80 + i * 27, 118));
    // font: width and eight rows per character
    const font = []; for (let ch = 32; ch < 127; ch++) { const s = String.fromCharCode(ch), fw = U.textWidth(s) - 1, [, f] = canvas(8, 10); U.text(f, s, 0, 0, '#ffffff'); const px = f.getImageData(0, 0, 8, 8).data, rows = []; for (let y = 0; y < 8; y++) { let b = 0; for (let x = 0; x < 8; x++) if (px[(y * 8 + x) * 4] === 255) b |= 128 >> x; rows.push(b); } font.push([fw, ...rows]); }
    return { maps, dialogues, sprites, party: db.game.party.map(p => db.characters[p].sprite), title: tv.toDataURL(), font, start: db.game.start, gold: db.game.gold, items: db.game.items, itemIds: [...Object.keys(db.items), ...Object.keys(db.equipment)], itemNames: Object.fromEntries([...Object.entries(db.items), ...Object.entries(db.equipment)].map(([i, v]) => [i, v.name])) };
  }, MAPS);
  fs.mkdirSync(path.join(__dirname, 'build'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'build/export.json'), JSON.stringify(out));
  await browser.close(); server.close(); console.log(`exported ${out.maps.length} maps, ${Object.keys(out.sprites).length} people`);
});
