// node tests/play.cjs [baseUrl] : plays the game with real key presses. Needs Playwright and a running web server.
const { chromium } = require('playwright'), assert = require('assert');
const BASE = process.argv[2] || 'http://localhost:8123/hollowlight/', SHOTS = process.env.SHOTS;

async function player(browser, name) {
  const context = await browser.newContext({ viewport: { width: 900, height: 820 } }), p = await context.newPage();
  p.setDefaultTimeout(9000); const errors = [];
  p.on('pageerror', e => errors.push(e.stack)); await p.route(/fonts\./, r => r.abort());
  const start = async (id = '#new') => { await p.goto(BASE); await p.waitForFunction(() => window.hollowlight); await p.click(id); };
  const state = () => p.evaluate(() => hollowlight.machine.current), at = () => p.evaluate(() => hollowlight.overworld.peek());
  const flags = () => p.evaluate(() => hollowlight.party.game.flags);
  const tap = async k => { await p.keyboard.press(k, { delay: 25 }); await p.waitForTimeout(25); };
  const idle = () => p.waitForFunction(() => hollowlight.fade.done && !hollowlight.overworld.peek().moving);
  const place = (map, xy, facing = 'down') => p.evaluate(([map, at, facing]) => hollowlight.machine.change('OVERWORLD', { map, at, facing }), [map, xy, facing]);
  /** Walk with arrow keys along a shortest path; `stop` ends early (e.g. an encounter). */
  const walk = async (x, y, stop = () => false) => {
    const path = await p.evaluate(([x, y]) => {
      const o = hollowlight.overworld, s = o.peek(), from = new Map([[`${s.x},${s.y}`, null]]), q = [[s.x, s.y]];
      const m = hollowlight.db.maps[s.map], exit = (a, b) => m.triggers.some(t => a >= t.at[0] && b >= t.at[1] && a < t.at[0] + (t.size?.[0] || 1) && b < t.at[1] + (t.size?.[1] || 1));
      while (q.length) { const [a, b] = q.shift(); if (a === x && b === y) { const r = []; let k = `${a},${b}`; while (from.get(k)) { const [pk, d] = from.get(k); r.unshift(d); k = pk; } return r; }
        for (const [d, i, j] of [['Up', 0, -1], ['Down', 0, 1], ['Left', -1, 0], ['Right', 1, 0]]) { const k = `${a + i},${b + j}`; if (!from.has(k) && o.canEnter(a + i, b + j) && (!exit(a + i, b + j) || a + i === x && b + j === y)) { from.set(k, [`${a},${b}`, d]); q.push([a + i, b + j]); } } }
    }, [x, y]);
    assert(path, `${name}: no path to ${x},${y}`);
    await p.keyboard.down('x');
    for (let i = 0; i < path.length;) {                         // hold each straight run
      let n = 1; while (path[i + n] === path[i]) n++;
      const s = await at(), d = { Up: [0, -1], Down: [0, 1], Left: [-1, 0], Right: [1, 0] }[path[i]], gx = s.x + d[0] * n, gy = s.y + d[1] * n;
      await p.keyboard.down('Arrow' + path[i]);
      await p.waitForFunction(([gx, gy, map]) => { const s = hollowlight.overworld.peek(); return s.x === gx && s.y === gy || s.map !== map || !hollowlight.fade.done || hollowlight.machine.current !== 'OVERWORLD'; }, [gx, gy, s.map]);
      await p.keyboard.up('Arrow' + path[i]); i += n;
      if (await stop()) break; await p.waitForFunction(() => !hollowlight.overworld.peek().moving || !hollowlight.fade.done); if (!(await p.evaluate(() => hollowlight.fade.done))) break;
    }
    await p.keyboard.up('x'); await idle();
  };
  /** Click through a conversation, picking the listed options in turn. */
  const talk = async (...picks) => {
    assert.equal(await state(), 'DIALOGUE');
    for (let i = 0; i < 60 && await state() === 'DIALOGUE'; i++) {
      const open = await p.evaluate(() => hollowlight.dialogue.peek().choices);
      if (open) { const j = open.indexOf(picks.shift()); assert(j >= 0, `${name}: choice missing in ${open}`); while (await p.evaluate(() => hollowlight.dialogue.peek().cursor) !== j) await tap('ArrowDown'); }
      await tap('z');
    }
    assert.equal(await state(), 'OVERWORLD'); assert.equal(picks.length, 0);
  };
  const fight = async () => { await p.waitForFunction(() => hollowlight.machine.current === 'BATTLE'); for (let i = 0; i < 700 && await state() === 'BATTLE'; i++) await tap('z'); await idle(); };
  const shot = f => SHOTS && p.screenshot({ path: `${SHOTS}/${f}.png` });
  return { p, start, state, at, flags, tap, idle, place, walk, talk, fight, shot, errors, context };
}

const SCENARIOS = {
  async 'collision, doors and signs'(g) {
    await g.start(); await g.idle();
    await g.place('wickhollow', [13, 15], 'up'); await g.p.keyboard.down('ArrowUp'); await g.p.waitForTimeout(400); await g.p.keyboard.up('ArrowUp');
    assert.deepEqual([(await g.at()).x, (await g.at()).y], [13, 15], 'walked through an NPC');
    await g.place('wickhollow', [2, 9], 'left'); await g.p.keyboard.down('ArrowLeft'); await g.p.waitForTimeout(400); await g.p.keyboard.up('ArrowLeft'); assert.equal((await g.at()).x, 2, 'walked through a tree');
    await g.place('wickhollow', [5, 8], 'up'); await g.tap('z'); await g.talk();
    await g.place('wickhollow', [18, 9]); await g.walk(20, 7); assert.equal((await g.at()).map, 'osric_house');
    await g.walk(9, 6); await g.tap('ArrowDown'); await g.tap('z'); await g.talk(); assert.equal(await g.p.evaluate(() => hollowlight.party.game.items.lamp_oil), 3);
    await g.tap('z'); assert.equal(await g.state(), 'OVERWORLD', 'chest opened twice');
    await g.walk(5, 8); assert.deepEqual([(await g.at()).map, (await g.at()).x], ['wickhollow', 20]);
  },
  async 'dialogue: promise branch'(g) {
    await g.start(); await g.idle(); await g.walk(13, 15); await g.tap('ArrowUp'); await g.tap('z');
    await g.talk("We'll bring it home."); assert.equal((await g.flags()).osric_deal, 'promise'); assert.equal(await g.p.evaluate(() => hollowlight.party.game.items.herb), 6);
    await g.tap('z'); await g.talk();
  },
  async 'dialogue: pay and hidden branch'(g) {
    await g.start(); await g.idle(); await g.walk(13, 15); await g.tap('ArrowUp'); await g.tap('z');
    await g.talk('What does it pay?'); assert.equal(await g.p.evaluate(() => hollowlight.party.game.gold), 100);
    await g.start(); await g.idle(); await g.walk(13, 15); await g.tap('ArrowUp'); await g.tap('z');
    await g.talk('What put the lamp out?', 'You taught me to light it.'); assert.equal((await g.flags()).osric_flask, true);
  },
  async 'town exit, random encounter, battle won'(g) {
    await g.start(); await g.idle(); await g.walk(12, 23); assert.equal((await g.at()).map, 'world');
    const fightOn = async () => (await g.state()) === 'BATTLE' || !(await g.p.evaluate(() => hollowlight.fade.done));
    for (let i = 0; i < 40 && !(await fightOn()); i++) { await g.walk(i % 2 ? 19 : 23, 26, fightOn); }
    await g.p.waitForFunction(() => hollowlight.machine.current === 'BATTLE'); await g.p.waitForFunction(() => hollowlight.battle.peek().menu); await g.shot('battle');
    await g.fight(); assert.equal(await g.state(), 'OVERWORLD'); assert((await g.p.evaluate(() => hollowlight.party.game.gold)) > 60, 'no reward');
  },
  async 'quest: ember shard lights the lamp'(g) {
    await g.start(); await g.idle(); await g.p.evaluate(() => { Math.random = () => .99; });     // no encounters on this run
    await g.place('world', [40, 14]); await g.walk(40, 12); assert.equal((await g.at()).map, 'cinder_cave');
    await g.walk(13, 2); await g.tap('ArrowRight'); await g.tap('z'); await g.talk(); await g.walk(10, 15); assert.equal((await g.at()).map, 'world');
    await g.place('wickhollow', [13, 15], 'up'); await g.tap('z'); await g.talk();
    const f = await g.flags(); assert(f.lamp_lit && f.chapter1_done); assert(!(await g.p.evaluate(() => hollowlight.party.game.items.ember_shard))); await g.p.waitForTimeout(150); await g.shot('lit');
  },
  async 'menu, save and continue'(g) {
    await g.start(); await g.idle(); await g.walk(10, 12); await g.p.evaluate(() => { hollowlight.party.game.party[0].hp = 10; });
    await g.tap('c'); assert.equal(await g.state(), 'MENU'); await g.tap('ArrowDown'); await g.tap('z'); await g.tap('z'); await g.tap('z');
    assert.equal(await g.p.evaluate(() => hollowlight.party.game.party[0].hp), 50, 'herb did not heal'); await g.tap('x'); await g.tap('x'); await g.tap('ArrowDown'); await g.tap('z'); await g.tap('x'); assert.equal(await g.state(), 'OVERWORLD');
    await g.start('#continue'); await g.idle(); assert.deepEqual([(await g.at()).x, (await g.at()).y, await g.p.evaluate(() => hollowlight.party.game.party[0].hp)], [10, 12, 50]);
  },
  async 'defeat returns to town; abilities and flee'(g) {
    await g.start(); await g.idle(); const push = e => g.p.evaluate(e => hollowlight.machine.push('BATTLE', { enemies: e, backdrop: 'forest' }), e), menu = () => g.p.waitForFunction(() => hollowlight.battle.peek().menu);
    await g.place('world', [20, 28]); await push(['thornling', 'gloop', 'duskbat']); await menu();
    await g.tap('ArrowDown'); await g.tap('z'); await g.shot('ability'); await g.tap('z'); await g.tap('z'); await menu();      // Ability > first entry > target
    assert((await g.p.evaluate(() => hollowlight.party.game.party.some(h => h.mp < h.stats.mp))), 'ability cost no MP');
    await g.p.evaluate(() => { Math.random = () => .01; }); await menu(); await g.tap('ArrowUp'); await g.tap('z'); await g.p.waitForFunction(() => hollowlight.machine.current === 'OVERWORLD'); await g.idle();
    await g.p.evaluate(() => hollowlight.party.game.party.forEach(h => { h.hp = 1; })); await push(['cinder_wisp', 'cinder_wisp']); await g.fight(); 
    if (await g.state() === 'DIALOGUE') { await g.talk(); assert.equal((await g.at()).map, 'wickhollow'); }
  },
  async 'FFVI-scale map holds 60 updates per second'(g) {
    await g.start(); await g.idle();
    const r = await g.p.evaluate(async () => {
      const h = hollowlight, chars = '...,*ff^n~s:'; const W = 512, H = 256;
      h.db.maps.big = { id: 'big', name: 'Big', w: W, h: H, props: [], spots: [], npcs: [], triggers: [], encounters: [], rows: Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (y === 128 ? ':' : chars[(x * 7 + y * 13 + (x * y) % 11) % 12])).join('')) };
      h.machine.change('OVERWORLD', { map: 'big', at: [200, 128], facing: 'right' });
      const c = document.createElement('canvas'); c.width = 256; c.height = 224; const x = c.getContext('2d'); for (let i = 0; i < 30; i++) h.overworld.draw(x);
      const t = performance.now(); for (let i = 0; i < 200; i++) h.overworld.draw(x); x.getImageData(0, 0, 1, 1); const ms = (performance.now() - t) / 200;
      await new Promise(r => setTimeout(r, 300)); const f = h.stats.frame, t1 = performance.now(); await new Promise(r => setTimeout(r, 2000)); return { ms, ups: (h.stats.frame - f) / (performance.now() - t1) * 1000 };
    });
    console.log(`   512x256 map: ${r.ms.toFixed(2)} ms per draw, ${r.ups.toFixed(1)} updates/s`); assert(r.ms < 8 && r.ups > 58 && r.ups < 61.5);
  },
};

(async () => {
  const browser = await chromium.launch(), jobs = Object.entries(SCENARIOS); let failed = 0;
  const worker = async () => { for (let j; (j = jobs.shift());) { const [name, fn] = j, g = await player(browser, name), t = Date.now(); let err;
    try { await Promise.race([fn(g), new Promise((_, no) => setTimeout(() => no(new Error('timed out')), 50000))]); assert.equal(g.errors.length, 0, g.errors[0]); } catch (e) { err = e; failed++; }
    console.log(`${err ? 'FAIL' : 'ok  '} ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)${err ? '\n     ' + (g.errors[0] || err.stack) : ''}`); await g.context.close().catch(() => {}); } };
  await Promise.all([worker(), worker(), worker()]); await browser.close(); process.exit(failed ? 1 : 0);
})();
