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
  const spot = (id, dx = 0, dy = 1) => p.evaluate(([id, dx, dy]) => { const [x, y] = hollowlight.db.maps.world.places.find(q => q.id === id).at; return [x + dx, y + dy]; }, [id, dx, dy]);
  const place = (map, xy, facing = 'down') => p.evaluate(([map, at, facing]) => hollowlight.machine.change('OVERWORLD', { map, at, facing }), [map, xy, facing]);
  /** Walk with arrow keys along a shortest path; `stop` ends early (e.g. an encounter). */
  const walk = async (x, y, stop = () => false) => {
    const path = await p.evaluate(([x, y]) => {
      const o = hollowlight.overworld, s = o.peek(), from = new Map([[`${s.x},${s.y}`, null]]), q = [[s.x, s.y]];
      const m = hollowlight.db.maps[s.map], exit = (a, b) => m.triggers.some(t => hollowlight.party.check(t.if) && a >= t.at[0] && b >= t.at[1] && a < t.at[0] + (t.size?.[0] || 1) && b < t.at[1] + (t.size?.[1] || 1));
      while (q.length) { const [a, b] = q.shift(); if (a === x && b === y) { const r = []; let k = `${a},${b}`; while (from.get(k)) { const [pk, d] = from.get(k); r.unshift(d); k = pk; } return r; }
        for (const [d, i, j] of [['Up', 0, -1], ['Down', 0, 1], ['Left', -1, 0], ['Right', 1, 0]]) { const k = `${a + i},${b + j}`; if (!from.has(k) && o.canEnter(a + i, b + j) && (!exit(a + i, b + j) || a + i === x && b + j === y)) { from.set(k, [`${a},${b}`, d]); q.push([a + i, b + j]); } } }
    }, [x, y]);
    assert(path, `${name}: no path to ${x},${y}`);
    await p.keyboard.down('x');
    for (let i = 0; i < path.length;) {                         // hold each straight run
      let n = 1; while (path[i + n] === path[i]) n++;
      const s = await at(), d = { Up: [0, -1], Down: [0, 1], Left: [-1, 0], Right: [1, 0] }[path[i]], gx = s.x + d[0] * n, gy = s.y + d[1] * n;
      await p.keyboard.down('Arrow' + path[i]);
      await p.waitForFunction(([gx, gy, map, dx, dy]) => { const s = hollowlight.overworld.peek(); return (s.x - gx) * dx + (s.y - gy) * dy >= 0 || s.map !== map || !hollowlight.fade.done || hollowlight.machine.current !== 'OVERWORLD'; }, [gx, gy, s.map, ...d]);
      await p.keyboard.up('Arrow' + path[i]); i += n;
      if (await stop()) break; await p.waitForFunction(() => !hollowlight.overworld.peek().moving || !hollowlight.fade.done); if (!(await p.evaluate(() => hollowlight.fade.done))) break;
      const q = await at(); if (q.map === s.map && (q.x !== gx || q.y !== gy) && await state() === 'OVERWORLD') { await p.keyboard.up('x'); return walk(x, y, stop); }   // overshot on a busy machine: find the way again
    }
    await p.keyboard.up('x'); await idle();
  };
  /** Click through a conversation, picking the listed options in turn. */
  const talk = async (...picks) => {
    assert.equal(await state(), 'DIALOGUE');
    for (let i = 0; i < 60 && await state() === 'DIALOGUE'; i++) {
      const { asking, choices: open } = await p.evaluate(() => hollowlight.dialogue.peek()); if (asking && !open) { await p.waitForTimeout(40); continue; }
      if (open) { const j = open.indexOf(picks.shift()); assert(j >= 0, `${name}: choice missing in ${open}`); while (await p.evaluate(() => hollowlight.dialogue.peek().cursor) !== j) await tap('ArrowDown'); }
      await tap('z');
    }
    assert.equal(await state(), 'OVERWORLD'); assert.equal(picks.length, 0);
  };
  /** Story flags, a level 9 party and a fat purse, for testing late scenes. */
  const ready = f => p.evaluate(f => { const { party } = hollowlight; Object.assign(party.game.flags, f); party.game.gold = 500; party.game.party.forEach(h => { while (h.level < 9) party.gainExp(h, 500); }); party.restParty(); }, f);
  /** Like talk(), but the conversation leads on to another state, and may pause while the screen is dark. */
  const talkTo = async (want, ...picks) => {
    for (let i = 0; i < 300 && await state() !== want; i++) {
      const { asking, choices: open } = await p.evaluate(() => hollowlight.fade.done && hollowlight.machine.current === 'DIALOGUE' ? hollowlight.dialogue.peek() : {}); if (asking && !open) { await p.waitForTimeout(40); continue; }
      if (open) { const j = open.indexOf(picks.shift()); assert(j >= 0, `${name}: choice missing in ${open}`); while (await p.evaluate(() => hollowlight.dialogue.peek().cursor) !== j) await tap('ArrowDown'); }
      if (await state() === 'DIALOGUE') await tap('z'); else await p.waitForTimeout(40);
    }
    assert.equal(await state(), want); assert.equal(picks.length, 0);
  };
  /** In battle: move the cursor to a menu entry (or target) by name and confirm. */
  const choose = async label => {
    await p.waitForFunction(() => { const b = hollowlight.battle.peek(); return b.menu || b.targets; });
    for (let i = 0; i < 12; i++) { const b = await p.evaluate(() => hollowlight.battle.peek()); if ((b.targets ? b.targets[0] : b.menu[b.cursor]) === label) {
        await tap('z'); await p.waitForFunction(old => { const n = hollowlight.battle.peek(); return JSON.stringify([n.menu, n.sub, n.targets]) !== old; }, JSON.stringify([b.menu, b.sub, b.targets])); return;
      }
      await tap('ArrowDown'); await p.waitForFunction(old => { const n = hollowlight.battle.peek(); return (n.targets ? n.targets[0] : n.menu?.[n.cursor]) !== old; }, b.targets ? b.targets[0] : b.menu[b.cursor]);
    }
    assert.fail(`${name}: "${label}" not found`);
  };
  /** Wait for a hero's menu, letting everyone before them defend. */
  const turnOf = async who => { for (let i = 0; i < 20; i++) { await p.waitForFunction(() => hollowlight.battle.peek().menu); if ((await p.evaluate(() => hollowlight.battle.peek().active)) === who) return; await choose('Defend'); await p.waitForFunction(() => !hollowlight.battle.peek().menu); } assert.fail('turn never came'); };
  const fight = async () => { await p.waitForFunction(() => hollowlight.machine.current === 'BATTLE'); for (let i = 0; i < 700 && await state() === 'BATTLE'; i++) await tap('z'); await idle(); };
  /** In the main menu: go to an entry by name and open it. */
  const entry = async label => { for (let i = 0; i < 12; i++) { if ((await p.evaluate(() => hollowlight.menu.peek().entry)) === label) return tap('z'); await tap('ArrowDown'); } assert.fail(`${name}: no "${label}" in the menu`); };
  const shot = f => SHOTS && p.screenshot({ path: `${SHOTS}/${f}.png` });
  return { p, start, state, at, flags, tap, idle, place, spot, walk, talk, talkTo, ready, fight, choose, turnOf, entry, shot, errors, context };
}

/** No chance encounters, and the named enemies fall to one blow: for checking puzzles, not difficulty. */
const calm = async (g, ...weak) => { await g.start(); await g.idle(); await g.p.evaluate(w => { Math.random = () => .99; for (const n of w) Object.assign(hollowlight.db.enemies[n].stats, { hp: 5, str: 1, mag: 1 }); }, weak); };
const user = g => async (key, ...picks) => { await g.tap(key); await g.tap('z'); await g.talkTo('OVERWORLD', ...picks); };
const boss = async g => { while (await g.state() === 'DIALOGUE') await g.tap('z'); await g.fight(); if (await g.state() === 'DIALOGUE') await g.talk(); };
/** One step at a time, as U, D, L and R. */
const steps = async (g, path) => { for (const c of path) { const key = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' }[c], { x, y } = await g.at(); await g.p.keyboard.down(key); await g.p.waitForFunction(([x, y]) => { const s = hollowlight.overworld.peek(); return s.x !== x || s.y !== y; }, [x, y]); await g.p.keyboard.up(key); await g.p.waitForFunction(() => !hollowlight.overworld.peek().moving); } };
/** One push in each direction, waiting for the ice to finish with them. */
const slip = async (g, path) => { for (const c of path) { await steps(g, c); await g.p.waitForFunction(() => { const s = hollowlight.overworld.peek(); window.still = s.moving ? 0 : (window.still || 0) + 1; return window.still > 4; }); await g.p.evaluate(() => { window.still = 0; }); } };
/** A step at a time, reading whatever turns up on the way. */
const follow = async (g, path) => { for (const c of path) { await steps(g, c); if (await g.state() === 'DIALOGUE') { await g.talk(); await g.idle(); } } };
/** The last step onto a stair. */
/** The same, where the wind may take over after a step. */
const gale = async (g, path) => { for (const c of path) { await steps(g, c); await g.p.waitForFunction(() => { const p = hollowlight.overworld.peek(); return !p.moving && !p.blown; }); } };
const leave = async (g, map, d = 'U') => { const key = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' }[d]; await g.p.keyboard.down(key); await g.p.waitForFunction(m => hollowlight.overworld.peek().map === m, map); await g.p.keyboard.up(key); await g.idle(); };
/** Through the belt halls: "9r" rides right into room 9, "pull" works the lever in this room. Rooms are 5 by 4, in rows of four. */
const ride = async (g, plan) => {
  for (const s of plan.split(' ')) {
    const { x, y } = await g.at(), rx = 1 + 8 * ((x - 1) >> 3), ry = 2 + 7 * Math.floor((y - 2) / 7);
    if (s === 'pull') { await g.walk(rx + 3, ry + 1); await g.tap('ArrowUp'); await g.tap('z'); await g.talkTo('OVERWORLD', (await g.flags())[await g.p.evaluate(([a, b]) => { const h = hollowlight, p = h.db.maps[h.overworld.peek().map].props.find(p => p.type === 'lever' && p.at[0] === a && p.at[1] === b); return Object.keys(p.state[0].if)[0]; }, [rx + 3, ry])] ? 'Push it back up.' : 'Pull it.'); continue; }
    const n = parseInt(s), d = s.slice(-1), tx = 1 + 8 * (n % 4), ty = 2 + 7 * (n >> 2), [fx, fy, key] = { r: [rx + 4, ry + 1, 'ArrowRight'], l: [rx, ry + 1, 'ArrowLeft'], d: [rx + 2, ry + 3, 'ArrowDown'], u: [rx + 2, ry, 'ArrowUp'] }[d];
    await g.walk(fx, fy); await g.p.keyboard.down(key); await g.p.waitForFunction(([x, y]) => { const s = hollowlight.overworld.peek(); return s.x >= x && s.x < x + 5 && s.y >= y && s.y < y + 4; }, [tx, ty]); await g.p.keyboard.up(key); await g.p.waitForFunction(() => !hollowlight.overworld.peek().moving);
  }
};

/** Stand next to somebody (by id) or something (by place) and talk to them; the conversation may move everyone elsewhere. */
const ask = async (g, map, who, ...picks) => {
  const to = Array.isArray(who) ? who : await g.p.evaluate(([m, w]) => { const n = hollowlight.db.maps[m].npcs.find(n => n.id === w); delete n.wander; return n.at; }, [map, who]);
  await g.place(map, to, 'up'); await g.idle(); const [x, y, f] = await g.p.evaluate(([x, y]) => [[x, y + 1, 'up'], [x - 1, y, 'right'], [x + 1, y, 'left'], [x, y - 1, 'down']].find(([a, b]) => hollowlight.overworld.canEnter(a, b)), to);
  await g.place(map, [x, y], f); await g.idle(); await g.tap('z'); assert.equal(await g.state(), 'DIALOGUE', `${map}: nobody at ${to}`); await g.talkTo('OVERWORLD', ...picks); await g.idle();
};
const errand = (g, id) => g.p.evaluate(async id => { const e = (await import('./js/story.js')).errand(id); return [e.state, e.n, e.count]; }, id);
const owns = (g, item) => g.p.evaluate(i => hollowlight.party.game.items[i] || 0, item);

const SCENARIOS = {
  async 'collision, doors and signs'(g) {
    await g.start(); await g.idle();
    await g.place('wickhollow', [13, 15], 'up'); await g.p.keyboard.down('ArrowUp'); await g.p.waitForTimeout(400); await g.p.keyboard.up('ArrowUp');
    assert.deepEqual([(await g.at()).x, (await g.at()).y], [13, 15], 'walked through an NPC');
    await g.place('wickhollow', [2, 9], 'left'); await g.p.keyboard.down('ArrowLeft'); await g.p.waitForTimeout(400); await g.p.keyboard.up('ArrowLeft'); assert.equal((await g.at()).x, 2, 'walked through a tree');
    await g.place('wickhollow', [15, 19], 'up'); await g.tap('z'); await g.talk();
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
    for (let i = 0; i < 40 && !(await fightOn()); i++) { await g.walk(...await g.spot('wickhollow', i % 2 ? -3 : 3, 2), fightOn); }
    await g.p.waitForFunction(() => hollowlight.machine.current === 'BATTLE'); await g.p.waitForFunction(() => hollowlight.battle.peek().menu); await g.shot('battle');
    await g.fight(); assert.equal(await g.state(), 'OVERWORLD'); assert((await g.p.evaluate(() => hollowlight.party.game.gold)) > 60, 'no reward');
  },
  async 'quest: ember shard lights the lamp'(g) {
    await g.start(); await g.idle(); await g.p.evaluate(() => { Math.random = () => .99; });     // no encounters on this run
    await g.place('world', await g.spot('cinder_cave')); await g.walk(...await g.spot('cinder_cave', 0, 0)); assert.equal((await g.at()).map, 'cinder_cave');
    await g.walk(15, 2); assert.equal((await g.at()).map, 'cinder_galleries'); await g.place('cinder_works', [28, 17], 'up'); await g.walk(29, 15); assert.equal((await g.at()).map, 'cinder_depths');
    await g.p.evaluate(() => { hollowlight.db.enemies.briar_queen.stats.hp = 60; });           // this checks the story flow, not the difficulty
    assert.equal(await g.p.evaluate(() => hollowlight.overworld.canEnter(9, 2)), false, 'briar should block the way');
    await g.walk(9, 5); await g.p.waitForTimeout(100); assert.equal(await g.state(), 'DIALOGUE'); await g.shot('briar'); while (await g.state() === 'DIALOGUE') await g.tap('z');
    await g.p.waitForFunction(() => hollowlight.machine.current === 'BATTLE' && hollowlight.battle.peek().menu); assert.equal(await g.p.evaluate(() => hollowlight.battle.peek().off[5]), true, 'can flee a boss');
    for (let i = 0; i < 700 && await g.state() === 'BATTLE'; i++) await g.tap('z'); await g.idle(); await g.talk(); assert((await g.flags()).queen_down); assert(await g.p.evaluate(() => hollowlight.party.game.items.thorn_edge), 'no boss drop');
    await g.walk(9, 2); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); await g.walk(5, 9); await g.tap('ArrowUp'); await g.tap('z'); await g.talkTo('OVERWORLD', 'Ride up to the daylight.'); await g.idle(); await g.walk(10, 15); assert.equal((await g.at()).map, 'world');
    await g.place('wickhollow', [13, 15], 'up'); await g.tap('z'); await g.talk();
    const f = await g.flags(); assert(f.lamp_lit && f.chapter1_done); assert(!(await g.p.evaluate(() => hollowlight.party.game.items.ember_shard))); await g.p.waitForTimeout(150); await g.shot('lit');
  },
  async 'saving: towns, overworld and save lamps'(g) {
    await g.start(); await g.idle(); await g.p.evaluate(() => { Math.random = () => .9; });
    const KEY = 'hollowlight.save', wipe = () => g.p.evaluate(k => localStorage.removeItem(k), KEY), where = () => g.p.evaluate(k => JSON.parse(localStorage[k] || 'null')?.where, KEY);
    const menuSave = async shot => { await wipe(); await g.tap('c'); await g.entry('Save'); if (shot) await g.shot(shot); await g.tap('x'); await g.idle(); assert.equal(await g.state(), 'OVERWORLD'); return where(); };
    const [x, y] = await g.spot('wickhollow', 0, 1);
    for (const [map, at] of [['wickhollow', [12, 16]], ['fernreach', [11, 11]], ['saltmere', [12, 10]], ['emberholt', [10, 12]], ['wick_inn', [3, 5]], ['world', [x, y]]]) { await g.place(map, at, 'down'); assert.equal((await menuSave())?.map, map, `could not save in ${map}`); }
    await g.place('spire_3', [10, 8], 'up'); assert.equal(await menuSave('save_no'), undefined, 'a dungeon should need a save lamp');
    await g.tap('z'); await g.talk('Not now.'); assert.equal(await where(), undefined); await g.tap('z'); await g.talk('Save.'); assert.equal((await where()).map, 'spire_3'); await g.shot('save_lamp');
    await g.start('#continue'); await g.idle(); assert.deepEqual([(await g.at()).map, (await g.at()).x, (await g.at()).y], ['spire_3', 10, 8]);
  },
  ...Object.fromEntries([0, 1, 2].map(k => [`saving: every lamp can be walked up to, part ${k + 1}`, async g => {
    await g.start(); await g.idle(); await g.p.evaluate(() => { Math.random = () => .9; }); const where = () => g.p.evaluate(() => JSON.parse(localStorage['hollowlight.save'] || 'null')?.where);
    for (const [map, [lx, ly]] of (await g.p.evaluate(() => Object.values(hollowlight.db.maps).flatMap(m => (m.props || []).filter(p => p.type === 'savelamp' && p.dialogue === 'signs#save').map(p => [m.id, p.at])))).filter((_, i) => i % 3 === k)) { await g.place(map, [lx, ly + 1], 'up'); await g.tap('z'); assert.equal(await g.state(), 'DIALOGUE', `no lamp in ${map}`); await g.talk('Save.'); assert.equal((await where()).map, map); }
  }])),
  async 'world map: M key, place names, in the air and indoors'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, lamp_lit: true, has_strider: true, has_airship: true, seen_wickhollow: true, seen_fernreach: true, seen_saltmere: true, seen_emberholt: true }); await g.p.evaluate(() => { Math.random = () => .9; });
    await g.tap('m'); assert.equal(await g.state(), 'MENU'); await g.shot('worldmap_town'); await g.tap('m'); assert.equal(await g.state(), 'OVERWORLD');
    const [x, y] = await g.spot('fernreach', 0, 1); await g.place('world', [x, y], 'down'); await g.p.waitForTimeout(2600); await g.shot('corner');
    await g.tap('m'); for (let i = 0; i < 3; i++) await g.tap('ArrowRight'); await g.shot('worldmap'); await g.tap('x'); assert.equal(await g.state(), 'OVERWORLD', 'the map should close straight back to the world');
    await g.tap('c'); for (let i = 0; i < 4; i++) await g.tap('ArrowDown'); await g.tap('z'); await g.tap('x'); assert.equal(await g.state(), 'MENU', 'opened from the menu, it goes back to the menu'); await g.tap('x');
    // in the air: map, save, and load again still flying
    const [ax, ay] = (await g.at()).mooring; await g.place('world', [ax, ay + 1], 'up'); await g.tap('z'); await g.p.waitForFunction(() => hollowlight.overworld.peek().ride === 'air' && hollowlight.fade.done);
    await g.p.keyboard.down('ArrowUp'); await g.p.waitForTimeout(1500); await g.p.keyboard.up('ArrowUp'); await g.p.waitForTimeout(900);
    await g.tap('m'); assert.equal(await g.state(), 'MENU'); await g.shot('worldmap_air'); await g.tap('x'); await g.tap('c'); await g.entry('Save'); await g.tap('x');
    const at = await g.p.evaluate(() => JSON.parse(localStorage['hollowlight.save']).where.at); assert(Math.abs(at[1] - ay) + Math.abs(at[0] - ax) > 3, 'the save should hold where the ship is');
    await g.start('#continue'); await g.idle(); assert.equal((await g.at()).ride, 'air'); assert.deepEqual(await g.p.evaluate(async () => (await import('/hollowlight/js/flight.js')).flight.tile()), at); await g.shot('air_loaded');
  },
  async 'a quick second press on a slow frame counts'(g) {
    await g.start(); await g.idle();
    const n = await g.p.evaluate(async () => { const { input, pollInput } = await import('/hollowlight/js/input.js'); hollowlight.machine.update = () => {}; input.clear(); let n = 0; const poll = () => { pollInput(); if (input.pressed('down')) n++; }; document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown', bubbles: true })); poll(); poll(); document.body.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowDown', bubbles: true })); document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown', bubbles: true })); poll(); poll(); document.body.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowDown', bubbles: true })); return n; });
    assert.equal(n, 2);
  },
  async 'menu: cheats multiply EXP and gold, and are saved'(g) {
    await g.start(); await g.idle(); await g.p.evaluate(() => { Math.random = () => .99; });
    const win = async () => { const was = await g.p.evaluate(() => { const h = hollowlight, id = Object.keys(h.db.enemies).find(k => h.db.enemies[k].exp && !h.db.enemies[k].phases), e = h.db.enemies[id]; Object.assign(e.stats, { hp: 1, str: 1, mag: 1, spd: 1 }); const p = h.party.game; p.party.forEach(x => { x.level = 30; x.exp = 0; }); h.machine.push('BATTLE', { enemies: [id], backdrop: 'field' }); return { gold: p.gold, e: e.exp, g: e.gold }; }); await g.fight(); const [gold, exp] = await g.p.evaluate(() => [hollowlight.party.game.gold, hollowlight.party.game.party[0].exp]); return [exp / was.e, (gold - was.gold) / was.g]; };
    assert.deepEqual(await win(), [1, 1]); await g.tap('c'); await g.entry('Cheats'); await g.tap('ArrowLeft'); await g.tap('ArrowDown'); for (let i = 0; i < 3; i++) await g.tap('z'); await g.shot('cheats'); await g.tap('x'); await g.entry('Save'); await g.tap('x'); assert.deepEqual(await win(), [20, 8]);
    await g.start('#continue'); await g.idle(); assert.deepEqual(await g.p.evaluate(() => ({ ...hollowlight.party.game.cheats })), { exp: 20, gold: 8 });
    await g.p.evaluate(() => { for (let i = 0; i < 5; i++) hollowlight.party.gainExp(hollowlight.party.game.party[0], 1e6); }); assert.equal(await g.p.evaluate(() => hollowlight.party.game.party[0].level), 99);
  },
  async 'menu, save and continue'(g) {
    await g.start(); await g.idle(); await g.walk(10, 12); await g.p.evaluate(() => { hollowlight.party.game.party[0].hp = 10; });
    await g.tap('c'); assert.equal(await g.state(), 'MENU'); await g.tap('ArrowDown'); await g.tap('ArrowDown'); await g.tap('z'); await g.tap('z'); await g.tap('z');
    assert.equal(await g.p.evaluate(() => hollowlight.party.game.party[0].hp), 50, 'herb did not heal'); await g.tap('x'); await g.tap('x'); await g.tap('ArrowDown'); await g.tap('ArrowDown'); await g.tap('z'); await g.shot('map'); await g.tap('x'); await g.entry('Save'); await g.tap('x'); assert.equal(await g.state(), 'OVERWORLD');
    await g.p.evaluate(() => { const k = 'hollowlight.save', s = JSON.parse(localStorage[k]); s.party.forEach(h => delete h.equipment); localStorage[k] = JSON.stringify(s); });   // like a Phase 1 save
    await g.start('#continue'); await g.idle(); assert.deepEqual([(await g.at()).x, (await g.at()).y, await g.p.evaluate(() => hollowlight.party.game.party[0].hp)], [10, 12, 50]);
  },
  async 'defeat returns to town; abilities and flee'(g) {
    await g.start(); await g.idle(); const push = e => g.p.evaluate(e => hollowlight.machine.push('BATTLE', { enemies: e, backdrop: 'forest' }), e), menu = () => g.p.waitForFunction(() => hollowlight.battle.peek().menu);
    await g.place('world', await g.spot('wickhollow')); await push(['thornling', 'gloop', 'duskbat']); await menu();
    await g.choose('Ability'); await g.shot('ability'); await g.tap('z'); await g.tap('z'); await menu();      // Ability > first entry > target
    assert((await g.p.evaluate(() => hollowlight.party.game.party.some(h => h.mp < h.stats.mp))), 'ability cost no MP');
    await g.p.evaluate(() => { Math.random = () => .01; }); await menu(); await g.tap('ArrowUp'); await g.tap('z'); await g.p.waitForFunction(() => hollowlight.machine.current === 'OVERWORLD'); await g.idle();
    await g.p.evaluate(() => hollowlight.party.game.party.forEach(h => { h.hp = 1; })); await push(['cinder_wisp', 'cinder_wisp']); await g.fight(); 
    if (await g.state() === 'DIALOGUE') { await g.talk(); assert.equal((await g.at()).map, 'wickhollow'); }
  },
  async 'equipment changes stats and attack element'(g) {
    await g.start(); await g.idle(); const hero = i => g.p.evaluate(i => { const h = hollowlight.party.game.party[i]; return { ...h.stats, ...h.equipment }; }, i), before = await hero(0);
    await g.p.evaluate(() => { hollowlight.party.addItem('iron_sabre', 1); });
    await g.tap('c'); await g.tap('ArrowDown'); await g.tap('z'); await g.tap('z'); await g.tap('z'); await g.shot('equip'); await g.tap('z');
    const after = await hero(0); assert.equal(after.weapon, 'iron_sabre'); assert.equal(after.str, before.str + 3); assert.equal(await g.p.evaluate(() => hollowlight.party.game.items.short_sword), 1);
    await g.tap('ArrowUp'); await g.tap('z'); await g.tap('z'); assert.equal((await hero(0)).accessory, 'warm_stone');      // up wraps to the accessory slot
    await g.tap('ArrowUp'); await g.tap('ArrowDown'); await g.tap('z'); await g.tap('z'); assert.equal((await hero(0)).accessory, null, 'Remove did not work');
  },
  async 'shops: buy, wear, sell, learn'(g) {
    await g.start(); await g.idle(); const G = () => g.p.evaluate(() => { const { gold, items, party } = hollowlight.party.game; return { gold, items, party }; }), shop = () => g.p.evaluate(() => hollowlight.shop.peek());
    const browse = async map => { const [x, y] = await g.p.evaluate(m => hollowlight.db.maps[m].npcs[0].at, map); await g.place(map, [x, y + 2], 'up'); await g.idle(); await g.tap('z'); for (let i = 0; i < 40 && await g.state() === 'DIALOGUE'; i++) await g.tap('z'); assert.equal(await g.state(), 'SHOP'); };
    const point = async label => { for (let i = 0; i < 20; i++) { const s = await shop(); if (s.goods[s.cursor] === label) return; await g.tap('ArrowDown'); } assert.fail(`${label} is not for sale`); };
    const leave = async () => { await g.tap('x'); await g.talk(); };
    await g.walk(5, 7); assert.equal((await g.at()).map, 'wick_gear', 'the shop door leads elsewhere');
    await browse('wick_gear'); assert((await shop()).off[(await shop()).goods.indexOf('Iron Sabre')], 'could buy with 60 gold'); await g.shot('shop_poor');
    await g.p.evaluate(() => { hollowlight.party.game.gold = 1000; }); await leave(); await browse('wick_gear');
    await point('Iron Sabre'); await g.shot('shop_gear'); await g.tap('z'); await g.tap('ArrowRight'); assert.equal((await shop()).n, 2); await g.tap('ArrowLeft'); await g.tap('z'); assert.equal((await shop()).step, 'wear'); await g.shot('shop_wear'); await g.tap('z');
    let s = await G(); assert.equal(s.gold, 910); assert.equal(s.party[0].equipment.weapon, 'iron_sabre'); assert.equal(s.items.short_sword, 1); assert(!s.items.iron_sabre);
    await g.tap('ArrowRight'); assert.equal((await shop()).mode, 'sell'); await point('Short Sword'); await g.shot('shop_sell'); await g.tap('z'); await g.tap('z'); s = await G(); assert.equal(s.gold, 920); assert(!s.items.short_sword); await leave();
    await browse('wick_item'); await point('Herb'); await g.tap('z'); await g.tap('ArrowUp'); await g.tap('ArrowUp'); await g.shot('shop_count'); await g.tap('z'); s = await G(); assert.equal(s.gold, 896); assert.equal(s.items.herb, 6); await leave();
    await browse('wick_magic'); await point('Wildfire'); await g.tap('z'); await g.shot('shop_magic'); await g.tap('ArrowDown'); assert.equal((await shop()).pick, 3, 'the list should skip heroes who cannot learn'); await g.tap('z'); s = await G(); assert.equal(s.gold, 806); assert.deepEqual(s.party[3].learned, ['wildfire']); await leave();
    await g.p.evaluate(() => { hollowlight.party.game.party[0].hp = 5; }); await g.tap('c'); for (let i = 0; i < 3; i++) await g.tap('ArrowDown'); await g.tap('z'); for (let i = 0; i < 3; i++) await g.tap('ArrowDown'); await g.tap('z'); await g.shot('magic_menu'); await g.tap('ArrowDown'); await g.tap('ArrowDown'); await g.tap('z'); await g.tap('z'); await g.shot('magic_cast'); assert((await G()).party[0].hp > 5, 'Mend All did nothing'); await g.tap('x'); await g.tap('x'); await g.tap('x'); await g.entry('Save'); await g.start('#continue'); await g.idle();
    assert.deepEqual((await G()).party[3].learned, ['wildfire'], 'the spell was not saved');
    await g.place('world', await g.spot('wickhollow')); await g.p.evaluate(() => hollowlight.machine.push('BATTLE', { enemies: ['gloop'], backdrop: 'field' })); await g.turnOf('Maeve'); await g.choose('Ability'); assert((await g.p.evaluate(() => hollowlight.battle.peek().menu)).includes('Wildfire'));
  },
  async 'new spells in battle'(g) {
    await g.start(); await g.idle(); await g.place('world', await g.spot('wickhollow')); const peek = () => g.p.evaluate(() => hollowlight.battle.peek()), rest = () => g.p.waitForFunction(() => !hollowlight.battle.peek().menu && !hollowlight.battle.peek().targets);
    await g.p.evaluate(() => { const { party, db, machine } = hollowlight; party.game.party.forEach(h => { while (h.level < 9) party.gainExp(h, 500); h.hp = h.stats.hp; h.mp = h.stats.mp; }); for (const [i, ids] of [[1, ['tailwind']], [2, ['rekindle', 'ward']], [3, ['lull', 'dawn']]]) ids.forEach(id => party.learn(party.game.party[i], id)); Object.assign(db.enemies.gloop.stats, { hp: 900, str: 1, mag: 1, spd: 4 }); machine.push('BATTLE', { enemies: ['gloop', 'gloop'], backdrop: 'field' }); });
    await g.turnOf('Bram'); await g.choose('Ability'); let b = await peek(); assert(b.off[b.menu.indexOf('Rekindle')], 'Rekindle offered with nobody down'); await g.choose('Ward'); await g.choose('Bram'); await rest(); await g.p.waitForFunction(() => hollowlight.battle.peek().statuses[2].guard === 2);
    await g.turnOf('Sable'); await g.choose('Ability'); await g.choose('Tailwind'); await g.choose('Sable'); await rest(); await g.turnOf('Maeve'); await g.choose('Ability'); await g.choose('Lull'); await g.tap('z'); await rest();
    await g.p.evaluate(() => { hollowlight.party.game.party[0].hp = 0; }); await g.turnOf('Bram'); await g.choose('Ability'); await g.choose('Rekindle'); await g.choose('Wren'); await rest(); await g.p.waitForFunction(() => hollowlight.party.game.party[0].hp > 0);
  },
  async 'tale: Wren and the lamp'(g) {
    await g.start(); await g.idle(); await g.ready({ lamp_lit: true, chapter1_done: true, has_strider: true, chapter3_done: true, met_ottoline: true, night_wren: 'bed' }); const tale = () => g.p.evaluate(() => hollowlight.tale('wren').n);
    await g.place('wickhollow', [12, 13], 'up'); await g.tap('z'); await g.shot('tale_choice'); await g.talk('Tell them the rest.'); assert.equal(await tale(), 1);
    for (const [map, at] of [['fern_inn', [3, 7]], ['salt_inn', [3, 7]]]) { await g.place(map, at, 'up'); await g.tap('z'); await g.talk(); }
    await g.place('wickhollow', [12, 13], 'up'); await g.tap('z'); await g.talk(); assert.equal((await g.at()).map, 'wickhollow', 'the hatch opened with a note missing');
    await g.place('ember_inn', [9, 7], 'up'); await g.tap('z'); await g.talk('He should have told you.'); assert.equal(await tale(), 2);
    await g.place('wickhollow', [12, 13], 'up'); await g.tap('z'); await g.talk('Climb.'); await g.idle(); assert.equal((await g.at()).map, 'lamp_stair'); await g.walk(5, 2); assert.equal((await g.at()).map, 'lamp_top');
    await g.walk(6, 6, async () => await g.state() !== 'OVERWORLD'); await g.p.evaluate(() => { hollowlight.db.enemies.shade.stats.str = 900; }); await g.talkTo('BATTLE'); await g.fight(); await g.talk(); let s = await g.at(); assert.deepEqual([s.map, s.x, s.y], ['lamp_top', 6, 8], 'a lost trial should restart at the door'); assert.equal(await g.p.evaluate(() => hollowlight.party.game.gold), 500, 'a lost trial cost gold');
    await g.p.evaluate(() => { const e = hollowlight.db.enemies.shade; e.stats.str = 1; e.stats.hp = 30; }); await g.walk(6, 6, async () => await g.state() !== 'OVERWORLD'); await g.talkTo('BATTLE'); await g.turnOf('Wren'); assert.equal((await g.p.evaluate(() => hollowlight.battle.peek().heroes)).length, 1); await g.shot('trial_wren'); await g.fight(); await g.talk('"Come in. Sit by the fire."');
    assert.equal(await tale(), 3); assert.equal(await g.p.evaluate(() => hollowlight.party.commandOf(hollowlight.party.game.party[0]).name), 'Lanternfall'); assert(await g.p.evaluate(() => hollowlight.party.game.items.lamplighters_flask)); assert.equal(await g.state(), 'OVERWORLD');
    await g.tap('c'); await g.entry('Tales'); await g.shot('tales'); await g.tap('x'); await g.tap('x');
    await g.p.evaluate(() => { Object.assign(hollowlight.db.enemies.gloop.stats, { hp: 400, str: 1 }); hollowlight.machine.push('BATTLE', { enemies: ['gloop', 'gloop'], backdrop: 'field' }); }); await g.turnOf('Wren'); await g.choose('Attack'); await g.choose('Gloop A'); await g.p.waitForFunction(() => !hollowlight.battle.peek().menu); await g.turnOf('Wren'); const old = await g.p.evaluate(() => hollowlight.battle.peek().enemies); await g.choose('Lanternfall'); await g.tap('z'); await g.p.waitForFunction(o => hollowlight.battle.peek().enemies.every((h, i) => h < o[i]), old);
  },
  async 'tale: Sable and the hearing'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, has_strider: true, chapter3_done: true, has_airship: true, met_wick_magic: true, met_salt_magic: true });
    const buy = async (map, pick) => { const [x, y] = await g.p.evaluate(m => hollowlight.db.maps[m].npcs[0].at, map); await g.place(map, [x, y + 2], 'up'); await g.idle(); await g.tap('z'); await g.talkTo('SHOP', pick); await g.tap('x'); await g.talk(); };
    await buy('wick_magic', 'Tick both boxes.'); await buy('salt_magic', '"My sister needed both."'); assert.equal(await g.p.evaluate(() => hollowlight.tale('sable').n), 2);
    await g.place('world', await g.spot('conclave')); await g.walk(...await g.spot('conclave', 0, 0)); assert.equal((await g.at()).map, 'conclave_hall');
    await g.walk(8, 2); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); assert.equal((await g.at()).map, 'conclave_hall', 'the court opened too early');
    await g.place('conclave_hall', [2, 4], 'up'); await g.tap('z'); await g.talk('Cast Fire on it.'); assert(!(await g.flags()).seal_black); await g.tap('z'); await g.talk('Cast Mend on it.');
    await g.place('conclave_hall', [14, 4], 'up'); await g.tap('z'); await g.talk('Cast Fire on it.'); await g.shot('conclave'); await g.place('conclave_hall', [8, 2], 'up'); await g.tap('z'); await g.talk(); await g.idle(); assert.equal((await g.at()).map, 'cn_rooms', 'the examination comes before the court');
    await g.p.evaluate(() => { hollowlight.party.game.flags.invigilator_down = true; }); await g.place('conclave_hall', [8, 2], 'up'); await g.tap('z'); await g.talk('To the court.'); await g.idle(); assert.equal((await g.at()).map, 'conclave_court');
    await g.walk(7, 7, async () => await g.state() !== 'OVERWORLD'); await g.p.evaluate(() => { const s = hollowlight.db.enemies.examiner.stats; s.str = s.mag = 1; }); await g.talkTo('BATTLE', '"Busy."');
    const hit = async () => { await g.turnOf('Sable'); const a = (await g.p.evaluate(() => hollowlight.battle.peek().enemies))[0]; await g.choose('Attack'); await g.choose('The Examiner'); await g.p.waitForFunction(x => hollowlight.battle.peek().enemies[0] < x, a); return a - (await g.p.evaluate(() => hollowlight.battle.peek().enemies))[0]; };
    const first = await hit(), second = await hit(); assert(second < first * .4, `a repeated action should be expected: ${first}, ${second}`);
    await g.p.evaluate(() => { hollowlight.party.game.party[1].stats.str = 9999; }); await g.turnOf('Sable'); await g.choose('Ability'); await g.choose('Fire'); await g.choose('The Examiner'); await g.p.waitForFunction(() => !hollowlight.battle.peek().menu); await g.fight(); await g.talk('"Keep it. Open the doors."');
    const f = await g.flags(); assert(f.chapter5_done); assert.equal(f.sable_path, 'free'); assert.equal((await g.p.evaluate(() => hollowlight.tale('sable'))).step, null);
  },
  async 'older dungeons: the ice under Oathkeep'(g) {
    await calm(g); const use = user(g); await g.place('oathkeep', [18, 3], 'up'); await g.walk(18, 2); await g.p.keyboard.down('ArrowRight'); await g.p.waitForFunction(() => hollowlight.overworld.peek().map === 'ok_cistern'); await g.p.keyboard.up('ArrowRight'); await g.idle();
    await g.walk(12, 15); await slip(g, 'U'); assert((await g.at()).y < 13, 'the ice did not carry them'); await slip(g, 'RULDLURDRDRULURU'); await use('ArrowUp'); assert((await g.flags()).chest_oc1);
    await g.place('ok_cistern', [12, 15], 'up'); await slip(g, 'URULDLURU'); await g.idle(); assert.equal((await g.at()).y <= 5, true, 'did not get across'); await g.walk(3, 2); await use('ArrowLeft'); assert((await g.flags()).wood_2);
    await g.place('ok_stores', [1, 18], 'up'); await slip(g, 'UURDLURDLURDLU'); assert((await g.at()).y <= 5, 'did not get across the stores'); await g.shot('ok_stores');
  },
  async 'older dungeons: the Muster is called'(g) {
    await calm(g, 'muster'); const use = user(g); await g.place('ok_barracks', [6, 12], 'up'); await g.walk(6, 9, async () => await g.state() !== 'OVERWORLD'); await boss(g); assert((await g.flags()).muster_down);
    await g.walk(4, 4); await use('ArrowUp'); assert((await g.flags()).chest_ob1); await g.place('ok_barracks', [20, 6], 'right'); await use('ArrowRight'); assert((await g.flags()).wood_3);
    await g.walk(24, 3); await g.p.keyboard.down('ArrowUp'); await g.p.waitForFunction(() => hollowlight.overworld.peek().map === 'oathkeep'); await g.p.keyboard.up('ArrowUp'); await g.idle(); assert.deepEqual([(await g.at()).x, (await g.at()).y], [1, 3]);
  },
  async 'older dungeons: the trolleys go on the plates'(g) {
    await calm(g); const use = user(g), blocks = () => g.p.evaluate(() => hollowlight.overworld.peek().blocks);
    for (const [map, at, plan, flag, next] of [['lb_returns', [5, 10], '3,4R 4,4R 4,8U 4,7U 4,6R 5,4R 5,6R 6,4R 6,6R', 'lb_1', 'lb_drafts'], ['lb_reshelving', [6, 12], '4,6L 3,6D 3,7D 3,8D 3,9D 3,10L 2,10D 4,7R 5,7R 6,7R 7,7R 8,7R 9,7D 9,8D 9,9L', 'lb_2', 'lb_bindery']]) {
      await g.place(map, at, 'up'); const before = await blocks();
      for (const [n, s] of plan.split(' ').entries()) {
        const d = s.slice(-1), [x, y] = s.slice(0, -1).split(',').map(Number), [dx, dy] = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }[d]; await g.walk(x - dx, y - dy); await steps(g, d); assert((await blocks()).some(b => b[0] === x + dx && b[1] === y + dy), `${map}: ${s} did not move`);
        if (n === 0) { await g.walk(...at); await g.walk(at[0], at[1]); await use('ArrowRight', 'Pull it.'); await g.idle(); assert.deepEqual(await blocks(), before, 'the cord did not put them back'); await g.walk(x - dx, y - dy); await steps(g, d); }
      }
      assert((await g.flags())[flag]); await g.shot(map); const [ex, ey] = await g.p.evaluate(([m, n]) => hollowlight.db.maps[m].triggers.find(t => t.to.map === n).at, [map, next]); await g.walk(ex, ey + 1); await g.p.keyboard.down('ArrowUp'); await g.p.waitForFunction(n => hollowlight.overworld.peek().map === n, next); await g.p.keyboard.up('ArrowUp'); await g.idle();
    }
  },
  async 'older dungeons: the Unbound is sewn up'(g) {
    await calm(g, 'unbound'); await g.place('lb_bindery', [12, 11], 'up'); await g.walk(12, 9, async () => await g.state() !== 'OVERWORLD'); await boss(g); assert((await g.flags()).unbound_down);
    for (const [flags, pick, map] of [[{ chapter7_done: true }, 'To the closed shelves.', 'lb_returns'], [{}, 'To the last page.', 'library_page']]) { await g.p.evaluate(f => Object.assign(hollowlight.party.game.flags, f), flags); await g.place('library', [8, 2], 'up'); await g.tap('z'); await g.talkTo('OVERWORLD', pick); await g.idle(); assert.equal((await g.at()).map, map); }
  },
  async 'tale: Bram holds the gate'(g) {
    await g.start(); await g.idle(); await g.ready({ has_strider: true, chapter1_done: true, met_ottoline: true, has_airship: true });
    await g.place('fern_inn', [6, 8], 'left'); await g.tap('z'); await g.talk('"You have the wrong man."'); assert(await g.p.evaluate(() => hollowlight.overworld.canEnter(5, 8)), 'Ilse should have left');
    await g.place('ember_inn', [7, 7], 'right'); await g.tap('z'); await g.talk(); assert((await g.flags()).bram_2);
    await g.p.evaluate(() => { Math.random = () => .9; }); await g.place('world', await g.spot('oathkeep')); await g.walk(...await g.spot('oathkeep', 0, 0)); assert.equal((await g.at()).map, 'oathkeep');
    for (const [map, at, f] of [['oathkeep', [3, 12], 'left'], ['ok_cistern', [3, 2], 'left'], ['ok_barracks', [20, 6], 'right']]) { await g.place(map, at, f); await g.tap('z'); await g.talk(); }
    await g.place('oathkeep', [9, 3], 'up'); await g.tap('z'); await g.talk(); await g.shot('oathkeep'); await g.walk(10, 7, async () => await g.state() !== 'OVERWORLD'); await g.p.evaluate(() => { const s = hollowlight.db.enemies.sentinel.stats; s.str = s.mag = 1; s.spd = 60; }); await g.talkTo('BATTLE');
    await g.turnOf('Bram'); await g.shot('trial_bram'); for (let i = 0; i < 20 && await g.state() === 'BATTLE' && !(await g.p.evaluate(() => hollowlight.battle.peek().ending)); i++) { if (await g.p.evaluate(() => !!hollowlight.battle.peek().menu)) await g.choose('Defend'); await g.p.waitForFunction(() => hollowlight.battle.peek().menu || hollowlight.battle.peek().ending); }
    assert.equal(await g.p.evaluate(() => hollowlight.battle.peek().ending), 'victory'); await g.fight(); await g.talk('"Leave it empty."'); const f = await g.flags(); assert(f.chapter6_done); assert(!(await g.p.evaluate(() => hollowlight.party.game.items.bent_plate)));
    await g.p.evaluate(() => hollowlight.machine.push('BATTLE', { enemies: ['gloop'], backdrop: 'snow' })); await g.turnOf('Bram'); await g.choose('Open Gate'); await g.p.waitForFunction(() => hollowlight.battle.peek().statuses.slice(0, 4).filter(s => s.guard).length >= 3);
  },
  async 'tale: Maeve and the last page'(g) {
    await g.start(); await g.idle(); await g.ready({ has_strider: true, chapter1_done: true, met_ottoline: true, has_airship: true, met_fern_magic: true, met_ember_magic: true });
    const visit = async (map, ...pick) => { const [x, y] = await g.p.evaluate(m => hollowlight.db.maps[m].npcs[0].at, map); await g.place(map, [x, y + 2], 'up'); await g.idle(); await g.tap('z'); await g.talkTo('SHOP', ...pick); await g.tap('x'); await g.talk(); };
    await visit('fern_magic', '"It says it will rain."'); await visit('ember_magic'); await g.p.evaluate(() => { Math.random = () => .9; });
    await g.place('world', await g.spot('library')); await g.walk(...await g.spot('library', 0, 0)); assert.equal((await g.at()).map, 'library');
    for (const [x, y] of [[3, 6], [16, 9], [5, 12]]) { await g.walk(x, y); await g.tap('ArrowUp'); await g.tap('z'); await g.talk('Close the book.'); } await g.shot('library');
    await g.walk(8, 2); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); await g.idle(); assert.equal((await g.at()).map, 'lb_returns'); await g.place('lb_bindery', [12, 8], 'up'); await g.walk(12, 4); await g.p.keyboard.down('ArrowUp'); await g.p.waitForFunction(() => hollowlight.overworld.peek().map === 'library_page'); await g.p.keyboard.up('ArrowUp'); await g.idle();
    await g.p.evaluate(() => { hollowlight.db.enemies.lastpage.stats.hp = 30; }); await g.walk(7, 7, async () => await g.state() !== 'OVERWORLD'); await g.talkTo('BATTLE'); await g.fight(); await g.talk('"We write it together."'); assert.equal(await g.p.evaluate(() => hollowlight.party.commandOf(hollowlight.party.game.party[3]).name), 'Four Hands'); assert((await g.flags()).chapter7_done);
  },
  async 'tale: Rewrite holds off the ending'(g) {
    await g.start(); await g.idle(); await g.ready({ maeve_1: true, maeve_2: true, maeve_told: true, has_airship: true }); await g.p.evaluate(() => { hollowlight.db.maps.library_page.triggers.find(t => t.battle).battle.doom.lines = 3; }); await g.place('library_page', [7, 9], 'up');
    await g.p.evaluate(() => { const s = hollowlight.db.enemies.lastpage.stats; s.str = s.mag = 1; s.spd = 24; }); await g.walk(7, 7, async () => await g.state() !== 'OVERWORLD'); await g.talkTo('BATTLE');
    const doom = () => g.p.evaluate(() => hollowlight.battle.peek().doom); await g.turnOf('Maeve'); while (await doom() > 1) { await g.choose('Defend'); await g.p.waitForFunction(() => !hollowlight.battle.peek().menu); await g.turnOf('Maeve'); } const d = await doom(); await g.choose('Rewrite'); await g.tap('z'); await g.p.waitForFunction(d => hollowlight.battle.peek().doom === d + 2, d); await g.shot('trial_maeve');
    for (let i = 0; i < 60 && !(await g.p.evaluate(() => hollowlight.battle.peek().ending)); i++) { if (await g.p.evaluate(() => !!hollowlight.battle.peek().menu)) await g.choose('Defend'); await g.p.waitForFunction(() => hollowlight.battle.peek().menu || hollowlight.battle.peek().ending); }
    assert.equal(await g.p.evaluate(() => hollowlight.battle.peek().ending), 'defeat', 'the page should end the fight'); await g.fight(); await g.talk(); assert.equal((await g.at()).map, 'library_page');
  },
  async 'tales: each path changes the command in battle'(g) {
    await g.start(); await g.idle(); await g.ready({ wren_path: 'burn', sable_path: 'free', bram_path: 'post', maeve_path: 'torn' });
    await g.p.evaluate(() => { Object.assign(hollowlight.db.enemies.gloop.stats, { hp: 2000, str: 1, mag: 1, spd: 6 }); hollowlight.machine.push('BATTLE', { enemies: ['gloop'], backdrop: 'field' }); });
    const mp = i => g.p.evaluate(i => hollowlight.battle.peek().mp[i], i), acted = () => g.p.waitForFunction(() => !hollowlight.battle.peek().menu);
    await g.turnOf('Sable'); let was = await mp(1); await g.choose('Open Door'); await g.choose('Fire'); await g.choose('Gloop'); await g.choose('Mend'); await g.choose('Wren'); await acted(); await g.turnOf('Maeve'); assert.equal(await mp(1), was - 2, 'Open Door should cost half of Fire');
    was = await mp(3); await g.choose('Strike Out'); await g.choose('Gloop'); await acted(); await g.turnOf('Wren'); assert.equal(await mp(3), was - 4);
    await g.choose('Attack'); await g.choose('Gloop'); await acted(); await g.turnOf('Wren'); await g.choose('Wickburn'); await g.choose('Gloop'); await acted(); await g.turnOf('Bram'); await g.choose('Long Watch'); await acted();
  },
  async 'chapter 9: the glassworks, light and mirrors'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, lamp_lit: true, has_strider: true, chapter3_done: true, has_airship: true, chapter5_done: true, chapter6_done: true, chapter7_done: true }); await g.p.evaluate(() => { for (const m of Object.values(hollowlight.db.maps)) m.encounters = []; });
    await g.place('world', await g.spot('glassworks', 0, 1), 'up'); await g.idle(); await g.walk(...await g.spot('glassworks', 0, 0)); assert.equal((await g.at()).map, 'gw_yard');
    await g.walk(6, 11); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); assert((await g.flags()).met_ilse); await g.walk(10, 2); assert.equal((await g.at()).map, 'gw_cooling');
    const turn = async (x, y, what) => { await g.walk(x, y + 1); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(what); };
    await turn(8, 7, 'Turn it.'); let f = await g.flags(); assert(f.gw_west && !f.gw_eye, 'the small eye should have seen the light'); await g.walk(3, 11); await g.tap('ArrowLeft'); await g.tap('z'); await g.talk(); assert(await g.p.evaluate(() => hollowlight.party.game.items.mirror_coat));
    await turn(8, 12, 'Turn it.'); await turn(16, 12, 'Turn it.'); assert((await g.flags()).gw_eye, 'the door stayed shut'); await g.shot('beam');
    await g.walk(16, 2); assert.equal((await g.at()).map, 'gw_gallery');
    const step = async x => { await g.walk(x, 3); await g.tap('ArrowUp'); await g.tap('z'); await g.talk('Step through.'); await g.idle(); return g.at(); };
    let p = await step(4); assert.deepEqual([p.x, p.y], [7, 9], 'a liar let them through'); p = await step(10); assert.equal(p.x, 20); p = await step(23); assert.equal(p.x, 7); await step(10); p = await step(17); assert.equal(p.map, 'gw_cellars'); await g.shot('gallery');
  },
  async 'chapter 9: the sand cellars and the Great Furnace'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, lamp_lit: true, has_strider: true, chapter3_done: true, has_airship: true, chapter5_done: true, chapter6_done: true, chapter7_done: true, met_ilse: true, gw_eye: true }); await g.p.evaluate(() => { for (const m of Object.values(hollowlight.db.maps)) m.encounters = []; for (const k of ['reflection', 'glassblower']) Object.assign(hollowlight.db.enemies[k].stats, { hp: 40, str: 1, mag: 1 }); });
    const fight = async () => { await g.talkTo('BATTLE'); await g.p.waitForFunction(() => hollowlight.battle.peek().menu); await g.fight(); await g.talk(); };
    await g.place('gw_cellars', [4, 5], 'down'); await g.walk(9, 5, async () => await g.state() === 'DIALOGUE'); await fight(); assert((await g.flags()).reflection_down);
    const pull = async x => { await g.walk(x, 4); await g.tap('ArrowUp'); await g.tap('z'); await g.talk('Pull it.'); }, falls = async () => { const f = await g.flags(); return [!!f.gw_f1, !!f.gw_f2, !!f.gw_f3].join(); };
    await pull(13); await pull(23); assert.equal(await falls(), 'false,true,false'); await pull(18); assert.equal(await falls(), 'true,false,false'); await pull(23); await pull(13); assert.equal(await falls(), 'true,true,true'); await g.shot('cellars');
    await g.walk(18, 20); assert.equal((await g.at()).map, 'gw_furnace'); await g.walk(10, 9, async () => await g.state() === 'DIALOGUE'); await g.shot('hale'); await fight(); assert(!(await g.flags()).glass_done);
    await g.walk(15, 7); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); assert((await g.flags()).glass_done && await g.p.evaluate(() => hollowlight.party.game.items.clear_pane)); await g.shot('furnace');
    await g.walk(3, 5); assert.equal((await g.at()).map, 'gw_yard'); await g.walk(6, 11); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); await g.walk(10, 16); assert.equal((await g.at()).map, 'world');
  },
  async 'chapter 10: a pier in the desert, and the first tide'(g) {
    await calm(g); await g.ready({ has_airship: true, has_strider: true, glass_done: true }); const use = user(g), tide = async () => (await g.at()).tide;
    await g.place('world', await g.spot('low_harbour', 0, 1), 'up'); await g.idle(); await g.walk(...await g.spot('low_harbour', 0, 0)); assert.equal((await g.at()).map, 'lh_pier'); await g.walk(12, 18); await use('ArrowUp'); assert((await g.flags()).met_nour); await g.shot('pier'); await g.walk(10, 5); assert.equal((await g.at()).map, 'lh_flats');
    await steps(g, 'UUUUUUUUU'); assert.deepEqual(await tide(), { wet: false, left: 3 }); await g.place('lh_flats', [2, 18], 'up'); await steps(g, 'UUUDUDUDUDU'); await g.shot('ebb'); await g.p.keyboard.down('ArrowDown'); await g.p.waitForFunction(() => hollowlight.machine.current === 'DIALOGUE'); await g.p.keyboard.up('ArrowDown'); await g.talk(); await g.idle();
    const s = await g.at(); assert(s.tide.wet); assert.equal(await g.p.evaluate(([x, y]) => hollowlight.db.tiles.saltrock.char === hollowlight.db.maps.lh_flats.rows[y][x], [s.x, s.y]), true, 'they should be back on the rock'); await g.shot('flood');
    await g.p.keyboard.down('ArrowUp'); await g.p.waitForFunction(() => hollowlight.overworld.peek().tide?.wet === false); await g.p.keyboard.up('ArrowUp');       // leaning on the water waits for it
    await g.place('lh_flats', [2, 18], 'up'); await steps(g, 'UUUUUUUUUUUUUDUDURRRRRRRRRDRRUDUDUUUUURRRRRRRR'); await leave(g, 'lh_wrecks', 'R');
  },
  async 'chapter 10: where the ships lie'(g) {
    await calm(g); await g.place('lh_wrecks', [2, 26], 'up'); await steps(g, 'UDUDUDUDUDUDUDUUUUUUURRRRUDUDRDDDDRRDDLL'); await g.shot('wrecks');
    await g.place('lh_wrecks', [2, 26], 'up'); await steps(g, 'UDUDUDUDUDUDUDUUUUUUURRRRUDUDRDDDDRRDDLLDUDUDRRRRRRRRRRUDUDUDUUUURRRRRDUDURUUUUUUURRRUDUDUUUURUUUURRUDUDUUUUUU'); await leave(g, 'lh_hold', 'R');
  },
  async 'chapter 10: four watches, and the crew'(g) {
    await calm(g, 'watchbelow'); const use = user(g), ring = async (x, t = 'Ring it.') => { await g.walk(x, 11); await use('ArrowUp', t); };
    await g.place('lh_hold', [15, 19], 'up'); await g.walk(15, 15, async () => await g.state() === 'DIALOGUE'); await g.talk(); await g.walk(3, 6); await use('ArrowUp');
    await ring(11); await ring(7); assert(!(await g.flags()).lh_b1, 'the wrong bell should stop the others'); await ring(11); await ring(22); await ring(7); await ring(18); assert((await g.flags()).lh_bells); await g.shot('bells');
    await g.walk(14, 6, async () => await g.state() === 'DIALOGUE'); await boss(g); assert((await g.flags()).watch_down); await g.walk(11, 4); await use('ArrowUp'); assert(await g.p.evaluate(() => hollowlight.party.game.items.patience_log));
    await g.walk(13, 17); assert.equal((await g.at()).map, 'lh_pier'); await g.walk(17, 6); assert.equal((await g.at()).map, 'lh_hold');
  },
  async 'chapter 10: fog on deck, and the town under it'(g) {
    await calm(g); const use = user(g), out = async d => { const [x, y] = { n: [11, 2], s: [11, 16], w: [2, 9], e: [20, 9] }[d]; await g.walk(x, y, async () => await g.state() === 'DIALOGUE'); await g.talkTo('OVERWORLD'); await g.idle(); return (await g.at()).map; };
    await g.place('lh_fog', [5, 13], 'up'); await g.walk(5, 12, async () => await g.state() === 'DIALOGUE'); await g.talk(); await g.walk(11, 9); await use('ArrowUp');
    await out('e'); await out('s'); assert(!(await g.flags()).fg1, 'a wrong turn should put the buoys out'); for (const d of 'ennw') assert.equal(await out(d), 'lh_fog'); assert((await g.flags()).fg4); await g.shot('fog'); assert.equal(await out('s'), 'lh_town');
    await g.p.evaluate(() => { const G = hollowlight.party.game; G.gold = 9000; G.party[0].hp = 3; }); await g.walk(6, 10); await use('ArrowUp', 'Stay a while.'); assert(await g.p.evaluate(() => hollowlight.party.game.party[0].hp > 30));
    await g.walk(14, 10); await g.tap('ArrowUp'); await g.tap('z'); await g.talkTo('SHOP'); await g.shot('chandler'); for (let i = 0; i < 20 && await g.state() === 'SHOP'; i++) await g.tap('x'); await g.talk(); await g.walk(18, 10); await g.tap('ArrowUp'); await g.tap('z'); await g.talkTo('SHOP'); for (let i = 0; i < 20 && await g.state() === 'SHOP'; i++) await g.tap('x'); await g.talk();
    await g.walk(29, 3); assert.equal((await g.at()).map, 'lh_deep');
  },
  async 'chapter 10: the long ebb'(g) {
    await calm(g); await g.place('lh_deep', [2, 30], 'up'); await steps(g, 'UDUDUDRDRRRUDUDUDUURRRUUULLLRLRLRLDUDUUUURURRRLRLRLDUURRRRUUUURLRLRLRRRRUUURRRRRUDUDUUUUURRRUUUUDUDUDUUURRURRRRRRU'); await g.shot('deep'); await leave(g, 'lh_light', 'R');
  },
  async 'chapter 10: the Held Sea, a ledger, and oil'(g) {
    await calm(g, 'heldsea'); const use = user(g); await g.ready({ has_airship: true, has_log: true, glass_done: true, chapter5_done: true, chapter6_done: true, chapter7_done: true, wren_done: true }); await g.place('lh_light', [3, 22], 'up'); await g.walk(10, 11, async () => await g.state() === 'DIALOGUE'); await boss(g); assert((await g.flags()).heldsea_down);
    await g.walk(12, 8); await use('ArrowUp', 'Write "Lost, with all hands".'); const f = await g.flags(); assert(f.harbour_done && f.patience_lost && !f.patience_home); assert(await g.p.evaluate(() => { const i = hollowlight.party.game.items; return i.harbour_oil && i.tide_glass; })); await g.shot('light');
    await g.walk(5, 5); assert.equal((await g.at()).map, 'lh_pier'); await g.walk(10, 5); assert.equal((await g.at()).tide, null, 'the tide should have gone home'); await g.place('dustwell', [16, 13], 'up'); await g.tap('z'); await g.talk('We have to think about it.');
    const [sx, sy] = await g.spot('spire', 0, 0); await g.place('world', [sx, sy + 1], 'up'); await g.walk(sx, sy, async () => await g.state() === 'DIALOGUE'); await g.talk('Go in.'); await g.idle(); assert.equal((await g.at()).map, 'spire_1');
    assert.equal(await g.p.evaluate(async () => { const { chapter } = await import('./js/story.js'), F = hollowlight.party.game.flags; delete F.harbour_done; return hollowlight.db.story.chapters.find(c => c.id === 'buried_sea').passed in F && chapter()?.id !== 'buried_sea'; }), true, 'a save from before this chapter should not be sent back');
  },
  async 'finale: up the Spire'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, lamp_lit: true, has_strider: true, chapter3_done: true, has_airship: true, chapter5_done: true, chapter6_done: true, chapter7_done: true });
    await g.p.evaluate(() => { Math.random = () => .9; }); const [sx, sy] = await g.spot('spire', 0, 0);
    await g.place('world', [sx, sy + 1], 'up'); await g.walk(sx, sy, async () => await g.state() === 'DIALOGUE'); await g.talk(); assert.equal((await g.at()).map, 'world', 'the Spire opened before every lamp was lit');
    await g.p.evaluate(() => Object.assign(hollowlight.party.game.flags, { wren_done: true, sable_path: 'chair', bram_path: 'gate', maeve_path: 'torn' }));
    await g.place('world', [sx, sy + 1], 'up'); await g.walk(sx, sy, async () => await g.state() === 'DIALOGUE'); await g.talk(); assert.equal((await g.at()).map, 'world', 'the Spire opened with a cracked lantern'); await g.p.evaluate(() => { hollowlight.party.game.flags.glass_done = true; });
    await g.place('world', [sx, sy + 1], 'up'); await g.walk(sx, sy, async () => await g.state() === 'DIALOGUE'); await g.talk(); assert.equal((await g.at()).map, 'world', 'the Spire opened with a dry lantern'); assert(!(await g.flags()).lantern_glazed); await g.p.evaluate(() => { hollowlight.party.game.flags.harbour_done = true; });
    await g.place('world', [sx, sy + 1], 'up'); await g.walk(sx, sy, async () => await g.state() === 'DIALOGUE'); await g.talk('Go in.'); await g.idle(); assert.equal((await g.at()).map, 'spire_1');
    const light = async (map, x, y, f = 'up') => { await g.place(map, [x, y], f); await g.tap('z'); await g.talk('Light it.'); };
    await light('spire_1', 2, 4); await light('spire_1', 14, 4); await light('spire_1', 2, 9, 'down'); assert(!(await g.p.evaluate(() => hollowlight.party.check({ sp_ember: true })))); await light('spire_1', 14, 9, 'down');
    await g.walk(8, 2); assert.equal((await g.at()).map, 'spire_2');
    await light('spire_2', 14, 7, 'down'); await light('spire_2', 2, 7, 'down'); assert(!(await g.flags()).sp_conc, 'the wrong order should put the lamps out');
    await light('spire_2', 14, 7, 'down'); await light('spire_2', 8, 7); await light('spire_2', 2, 7, 'down'); await g.shot('spire'); await g.walk(8, 2); assert.equal((await g.at()).map, 'sp_watch_1');
    await g.p.evaluate(() => { hollowlight.party.game.party[0].hp = 3; }); await g.place('spire_3', [6, 6], 'up'); await g.tap('z'); await g.talkTo('OVERWORLD', 'Rest here a while.', '"Nobody stays behind."'); assert((await g.flags()).spire_night); assert(await g.p.evaluate(() => hollowlight.party.game.party[0].hp > 50));
    await g.walk(7, 2); assert.equal((await g.at()).map, 'spire_top');
  },
  async 'finale: they only move when she is not looking'(g) {
    await calm(g); const eyes = () => g.p.evaluate(() => hollowlight.overworld.peek().watchers), start = map => g.p.evaluate(m => hollowlight.db.maps[m].watch.start, map);
    // pacing up and down in front of them ends one way, and after three times one of them loses interest
    await g.place('sp_watch_1', await start('sp_watch_1'), 'up'); await follow(g, 'U'); assert.equal((await eyes()).length, 2); const first = await eyes(); await follow(g, 'UUL'); assert.notDeepEqual(await eyes(), first, 'nothing moved');
    for (let n = 0; n < 3; n++) { let c = 0; while (await g.p.evaluate(() => hollowlight.overworld.peek().y) < 15) { await g.p.keyboard.down(c++ % 2 ? 'ArrowLeft' : 'ArrowRight'); await g.p.waitForTimeout(250); await g.p.keyboard.up('ArrowLeft'); await g.p.keyboard.up('ArrowRight'); await g.idle(); if (await g.state() === 'DIALOGUE') await g.talk(); assert(c < 90, 'nobody caught her'); } if (n < 2) await follow(g, 'UUUL'); }
    assert.equal((await eyes()).length, 1);
  },
  async 'finale: what Wren did not see'(g) {
    await calm(g); for (const [map, path, next, flag] of [['sp_watch_1', 'UUULUULLLLRLRRURURUUULLLDDDLDDRRURURUUURRRRU', 'sp_watch_2', 'sp_w1'], ['sp_watch_2', 'UUULLDLLUULRUURRRDRRRURURRDDRLLLUURRUUULLULLLDLLLULULU', 'sp_village', 'sp_w2']]) {
      await g.place(map, await g.p.evaluate(m => hollowlight.db.maps[m].watch.start, map), 'up'); for (const [i, c] of [...path].entries()) { await follow(g, c); if (i === 20) await g.shot(map); } assert((await g.flags())[flag], `${map}: did not get through`);
      await g.walk(...await g.p.evaluate(n => { const [x, y] = hollowlight.db.maps[hollowlight.overworld.peek().map].triggers.find(t => t.to?.map === n).at; return [x, y + 1]; }, next)); await leave(g, next); await g.idle(); assert.deepEqual(await g.p.evaluate(() => hollowlight.overworld.peek().watchers.length), await g.p.evaluate(() => hollowlight.db.maps[hollowlight.overworld.peek().map].watch?.at.length || 0));
    }
  },
  async 'finale: the street from memory'(g) {
    await calm(g, 'snuffer'); await g.place('sp_village', [17, 10], 'up'); await g.walk(17, 6, async () => await g.state() !== 'OVERWORLD'); await boss(g); assert((await g.flags()).snuffer_down); await g.shot('street');
    await g.walk(12, 3); await leave(g, 'spire_1'); await g.walk(2, 6); await leave(g, 'sp_village', 'L'); await g.walk(23, 3); await leave(g, 'sp_lamps');
  },
  async 'finale: what Sable argued'(g) {
    await calm(g); await g.p.evaluate(() => { hollowlight.party.game.flags.sp_s3 = true; }); const turn = async (x, y) => { await g.walk(x, y + 1); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); };
    await g.place('sp_lamps', [10, 16], 'up'); await turn(7, 14); assert(!(await g.flags()).sp_l1); await turn(7, 14); await turn(10, 14); await turn(13, 14); assert((await g.flags()).sp_l1, 'the first grate stayed shut');
    await g.walk(10, 10); await turn(10, 6); await turn(15, 7); assert(!(await g.flags()).sp_l2); await turn(7, 9); assert((await g.flags()).sp_l2, 'the ring did not agree'); await g.walk(10, 5); await g.walk(10, 4); await leave(g, 'sp_gate');
  },
  async 'finale: what Bram carried'(g) {
    await calm(g); await g.p.evaluate(() => { hollowlight.party.game.flags.sp_s4 = true; }); const use = user(g), at = () => g.p.evaluate(() => hollowlight.overworld.peek().blocks), from = await g.p.evaluate(() => hollowlight.db.dialogues.crown.nodes.again_yes.travel.at);
    await g.place('sp_gate', from, 'up'); const before = await at(); await slip(g, 'UURUULURDRUU'); assert.notDeepEqual(await at(), before, 'no shield moved'); await g.shot('shields'); await g.tap('z'); await g.talkTo('OVERWORLD', '"Once more, from the start!"'); await g.idle(); assert.deepEqual(await at(), before);
    await slip(g, 'UURUULURDRUULURDRDLLULU'); if (await g.state() === 'DIALOGUE') await g.talk(); const f = await g.flags(); assert(f.sp_g, 'the gate stayed shut'); await g.idle(); if ((await g.at()).y > 4) await slip(g, 'U'); if (await g.state() === 'DIALOGUE') await g.talk(); assert((await g.flags()).sp_s5);
    await g.walk(6, 3); await leave(g, 'sp_page'); await g.place('sp_gate', from, 'up'); await g.walk(4, 16); await g.p.keyboard.down('ArrowUp'); await g.p.waitForFunction(() => hollowlight.machine.top === 'DIALOGUE' || hollowlight.overworld.peek().y <= 15 && !hollowlight.overworld.peek().moving); await g.p.keyboard.up('ArrowUp'); await g.talkTo('OVERWORLD', 'Take the rope.'); await g.idle(); assert((await g.at()).y < 5);
  },
  async 'finale: what Maeve knew'(g) {
    await calm(g); await g.p.evaluate(() => { hollowlight.party.game.flags.sp_s6 = true; }); await g.place('sp_page', [7, 14], 'up'); await follow(g, 'UUUUR'); await g.idle(); assert.deepEqual([(await g.at()).x, (await g.at()).y], [7, 14], 'the wrong copy should not hold');
    await follow(g, 'UUUULLLLUUURRRRRRULLUUUU'); assert((await g.flags()).sp_page); await g.shot('page'); await g.walk(7, 2); await leave(g, 'sp_long');
  },
  async 'finale: the stair still being built'(g) {
    await calm(g, 'wright'); await g.place('sp_long', [3, 28], 'up'); await g.walk(24, 13); await g.walk(25, 7, async () => await g.state() !== 'OVERWORLD'); await boss(g); assert((await g.flags()).wright_down);
    await g.walk(20, 3); await leave(g, 'spire_1'); await g.walk(14, 6); await leave(g, 'sp_long', 'R'); await g.walk(31, 3); await leave(g, 'spire_3'); assert.deepEqual([(await g.at()).x, (await g.at()).y], [7, 8]);
  },
  async 'finale: defeat, and another try'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, lamp_lit: true, has_strider: true, chapter3_done: true, has_airship: true, chapter5_done: true, chapter6_done: true, chapter7_done: true, wren_done: true, wren_path: 'kindle', wren_mood: 'cross', sable_path: 'free', bram_path: 'post', maeve_path: 'shared' });
    await g.place('spire_top', [7, 9], 'up'); const tune = o => g.p.evaluate(o => Object.assign(hollowlight.db.enemies.hollow.stats, o), o), up = () => g.walk(7, 7, async () => await g.state() !== 'OVERWORLD');
    // everyone falls, and may try again
    await tune({ str: 9000, mag: 9000, spd: 400 }); await up(); await g.talkTo('BATTLE', '"Turn round and look at me."');
    await g.p.waitForFunction(() => hollowlight.battle.peek().ending === 'defeat', null, { timeout: 15000 }); await g.fight(); await g.talk(); assert.deepEqual([(await g.at()).map, (await g.at()).y], ['spire_top', 9]);
  },
  async 'finale: the last fight, and the ending'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, lamp_lit: true, has_strider: true, chapter3_done: true, has_airship: true, chapter5_done: true, chapter6_done: true, chapter7_done: true, wren_done: true, wren_path: 'kindle', wren_mood: 'cross', sable_path: 'free', bram_path: 'post', maeve_path: 'shared' });
    await g.place('spire_top', [7, 9], 'up'); const peek = () => g.p.evaluate(() => hollowlight.battle.peek()), tune = o => g.p.evaluate(o => Object.assign(hollowlight.db.enemies.hollow.stats, o), o), up = () => g.walk(7, 7, async () => await g.state() !== 'OVERWORLD');
    // no blow can finish it, and four looks end the fight, whatever the lamps do
    await tune({ hp: 400, str: 1, mag: 1, spd: 30 }); await up(); await g.talkTo('BATTLE', 'Turn the bucket round.'); await g.p.waitForFunction(() => hollowlight.battle.peek().menu); assert.equal((await peek()).lamps, undefined); await g.shot('final');
    await g.p.evaluate(() => { hollowlight.party.game.party.forEach(h => { h.stats.str = 900; h.stats.spd = 60; }); });
    for (let i = 0; i < 12; i++) { await g.p.waitForFunction(() => hollowlight.battle.peek().menu); const m = (await peek()).menu; if (m[0] === 'Look') break; await g.choose('Attack'); await g.choose('The Dark'); await g.p.waitForFunction(() => !hollowlight.battle.peek().menu); }
    assert.equal((await peek()).menu[0], 'Look', 'the dark should not fall to a blow'); assert.deepEqual((await peek()).enemies, [1]); await g.shot('look');
    for (let i = 0; i < 30 && !(await peek()).ending; i++) { await g.p.waitForFunction(() => hollowlight.battle.peek().menu || hollowlight.battle.peek().ending); if ((await peek()).ending) break; await g.choose('Look'); await g.p.waitForFunction(() => !hollowlight.battle.peek().menu); }
    assert.equal((await peek()).ending, 'victory'); assert.equal((await peek()).looks, 4); await g.fight(); await g.talkTo('ENDING', '"Take my lantern. Come and see."'); assert((await g.flags()).chapter8_done);
  },
  async 'finale: epilogue, credits and home'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, lamp_lit: true, chapter5_done: true, chapter6_done: true, chapter7_done: true, chapter8_done: true, beacon_laid: true, sable_path: 'chair', bram_path: 'gate', maeve_path: 'torn', ending: 'turns', has_strider: true, has_airship: true });
    await g.p.evaluate(() => hollowlight.machine.change('ENDING')); const q = () => g.p.evaluate(() => hollowlight.ending.peek()), seen = []; assert.equal((await q()).cards, 6);
    for (let i = 0; i < 200; i++) { const s = await q(); if (s.part !== 'cards') break; if (s.typed && !seen.includes(s.text)) seen.push(s.text); await g.tap('z'); }
    assert(seen.some(t => t.includes('fewer rulings')) && seen.some(t => t.includes('mountain road')) && !seen.some(t => t.includes('Biscuit')), 'the epilogue should follow the choices'); await g.p.waitForTimeout(1500); await g.shot('credits');
    await g.p.keyboard.down('z'); await g.p.waitForFunction(() => hollowlight.ending.peek().part === 'last', null, { timeout: 20000 }); await g.p.keyboard.up('z'); await g.p.waitForFunction(() => hollowlight.fade.done); await g.p.waitForTimeout(1000); await g.shot('the_end'); await g.tap('z'); await g.p.waitForFunction(() => hollowlight.machine.current === 'OVERWORLD'); await g.idle();
    assert.equal((await g.at()).map, 'wickhollow'); await g.place('wickhollow', [11, 15], 'up'); await g.tap('z'); await g.talk(); await g.tap('c'); for (let i = 0; i < 4; i++) await g.tap('ArrowDown'); await g.tap('z'); await g.shot('map_done'); await g.tap('x'); await g.tap('x'); assert.equal(await g.state(), 'OVERWORLD');
  },
  async 'night scenes at the inns, once each'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, lamp_lit: true, has_strider: true, chapter3_done: true, met_ottoline: true });
    for (const [map, stay, pick, flag] of [['wick_inn', 'Stay the night (10 gold)', '"Then we take turns."', 'night_wren'], ['fern_inn', 'Stay the night (18 gold)', 'Sit down beside him.', 'night_bram'], ['salt_inn', 'Stay the night (28 gold)', '"Send this one."', 'night_sable'], ['ember_inn', 'Stay the night (40 gold)', '"Read us the best part."', 'night_maeve']]) {
      const [x, y] = await g.p.evaluate(m => hollowlight.db.maps[m].npcs[0].at, map); await g.place(map, [x, y + 2], 'up'); await g.idle(); await g.tap('z'); await g.talkTo('OVERWORLD', stay, pick); assert((await g.flags())[flag], `${map}: no night scene`);
      await g.tap('z'); await g.talkTo('OVERWORLD', stay); } await g.shot('night');
  },
  async 'inns: pay, sleep, and no money'(g) {
    await g.start(); await g.idle(); const tired = () => g.p.evaluate(() => hollowlight.party.game.party.forEach(h => { h.hp = 3; h.mp = 0; })), full = () => g.p.evaluate(() => hollowlight.party.game.party.every(h => h.hp === h.stats.hp && h.mp === h.stats.mp)), gold = v => g.p.evaluate(v => (v === undefined ? hollowlight.party.game.gold : hollowlight.party.game.gold = v), v);
    await tired(); await g.place('wickhollow', [8, 15], 'up'); await g.tap('z'); await g.talk(); assert(!(await full()), 'the well should not restore MP');
    await g.walk(20, 17); assert.equal((await g.at()).map, 'wick_inn'); await g.walk(3, 5); await g.tap('ArrowUp'); await g.tap('z'); await g.talk('Not tonight.'); assert.equal(await gold(), 60);
    await g.tap('z'); const sleep = async pick => { for (let i = 0; i < 60; i++) { const c = await g.p.evaluate(() => hollowlight.dialogue.peek().choices); if (c) { await g.shot('inn'); while (await g.p.evaluate(() => { const d = hollowlight.dialogue.peek(); return d.choices[d.cursor]; }) !== pick) await g.tap('ArrowDown'); await g.tap('z'); break; } await g.tap('z'); } for (let i = 0; i < 100 && await g.state() === 'DIALOGUE'; i++) { await g.tap('z'); await g.p.waitForFunction(() => hollowlight.fade.done); await g.p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); } assert.equal(await g.state(), 'OVERWORLD'); };      // two frames, or a late press would greet the innkeeper again and pay twice
    await sleep('Stay the night (10 gold)'); assert.equal(await gold(), 50); assert(await full(), 'not rested');
    await gold(3); await tired(); await g.tap('z'); await sleep('We cannot pay.'); assert.equal(await gold(), 3); assert(await full());
    await g.p.evaluate(() => { hollowlight.party.game.party.forEach(h => { h.hp = 1; }); hollowlight.db.enemies.rust_husk.stats.str = 900; hollowlight.machine.push('BATTLE', { enemies: ['rust_husk', 'rust_husk'], backdrop: 'field' }); }); await g.fight(); await g.talk(); assert.equal((await g.at()).map, 'wick_inn', 'should wake at the inn');
    await g.p.evaluate(() => { const h = hollowlight; h.party.saveGame(); const k = 'hollowlight.save', s = JSON.parse(localStorage[k]); s.where = { map: 'wickhollow', at: [20, 16], facing: 'down' }; s.party.forEach(p => delete p.learned); localStorage[k] = JSON.stringify(s); });      // saved where a house now stands
    await g.start('#continue'); await g.idle(); const { x, y } = await g.at(); assert(await g.p.evaluate(([x, y]) => hollowlight.overworld.canEnter(x, y), [x, y]), 'loaded inside a wall');
  },
  async 'turn order, Finisher and Dualcast'(g) {
    await g.start(); await g.idle(); await g.place('world', await g.spot('wickhollow'));
    const peek = () => g.p.evaluate(() => hollowlight.battle.peek()), rest = () => g.p.waitForFunction(() => !hollowlight.battle.peek().menu && !hollowlight.battle.peek().targets);
    await g.p.evaluate(() => { const e = hollowlight.db.enemies.gloop; e.stats.hp = 900; e.stats.str = 1; e.stats.spd = 9; hollowlight.machine.push('BATTLE', { enemies: ['gloop', 'gloop'], backdrop: 'field' }); });
    await g.turnOf('Wren'); let b = await peek(); assert.equal(b.off[1], true, 'Finisher ready without Momentum'); assert.equal(b.order.length, 8); assert.equal(b.order[0], 'Wren');
    await g.choose('Attack'); await g.choose('Gloop B'); await rest(); await g.turnOf('Wren'); b = await peek(); assert.equal(b.off[1], false); const hp = b.enemies[1];
    await g.choose('Finisher'); await g.choose('Gloop B'); await rest(); await g.p.waitForFunction(hp => hollowlight.battle.peek().enemies[1] < hp, hp);
    await g.turnOf('Sable'); const mp = await g.p.evaluate(() => hollowlight.party.game.party[1].mp), e0 = (await peek()).enemies[0]; await g.choose('Dualcast'); await g.choose('Fire'); await g.choose('Gloop A'); await g.choose('Mend'); await g.choose('Sable'); await rest();
    await g.p.waitForFunction(e0 => hollowlight.battle.peek().enemies[0] < e0, e0); assert.equal(await g.p.evaluate(() => hollowlight.party.game.party[1].mp), mp - 4, 'second spell was not free');
  },
  async 'Rewrite and Oath'(g) {
    await g.start(); await g.idle(); await g.place('world', await g.spot('wickhollow'));
    const peek = () => g.p.evaluate(() => hollowlight.battle.peek()), rest = () => g.p.waitForFunction(() => !hollowlight.battle.peek().menu && !hollowlight.battle.peek().targets);
    await g.p.evaluate(() => { const e = hollowlight.db.enemies.gloop; Object.assign(e.stats, { hp: 900, str: 1, spd: 9 }); hollowlight.machine.push('BATTLE', { enemies: ['gloop', 'gloop'], backdrop: 'field' }); });
    await g.turnOf('Maeve'); await g.choose('Rewrite'); await g.choose('Gloop A'); await g.p.waitForFunction(() => hollowlight.battle.peek().acts[0] === 'Hesitates');
    await g.turnOf('Bram'); const total = (await peek()).enemies.reduce((a, b) => a + b); let hit = false;
    for (let i = 0; i < 4 && !hit; i++) {                        // enemies pick targets at random, so allow a few tries
      await g.turnOf('Bram'); await g.choose('Oath'); await rest();
      for (;;) { const b = await peek(); if (/^Counter/.test(b.message || '')) { hit = true; break; } if (b.menu && b.active === 'Bram') break; if (b.menu) { await g.choose('Defend'); await rest(); } else await g.p.waitForTimeout(40); }
    }
    assert(hit, 'no counter-attack'); await g.p.waitForFunction(t => hollowlight.battle.peek().enemies.reduce((a, b) => a + b) < t, total);
  },
  async 'the gloom: warning, harder fights, more EXP, and no striders'(g) {
    await g.start(); await g.idle(); await g.p.evaluate(() => { const f = hollowlight.party.game.flags; f.chapter1_done = f.has_strider = true; });
    const [y, edge, far] = await g.p.evaluate(() => { const { rows, glooms } = hollowlight.db.maps.world, [x, y] = glooms[0].at; let i = x; while (rows[y][i - 1] === 'G') i--; return [y, i, x]; });
    await g.p.evaluate(() => { Math.random = () => .99; });                                     // no fights until we ask for one
    await g.place('world', [edge - 1, y], 'right'); await g.tap('z'); assert.equal((await g.at()).ride, 'bird');
    await g.tap('ArrowRight'); await g.p.waitForFunction(() => hollowlight.machine.current === 'DIALOGUE'); assert((await g.flags()).seen_snuffed_field); while (await g.state() === 'DIALOGUE') await g.tap('z');
    await g.p.evaluate(() => { Math.random = () => 0; }); await g.walk(far, y); assert.equal(await g.state(), 'OVERWORLD', 'a battle started while riding');
    await g.tap('z'); while (await g.state() === 'DIALOGUE') await g.tap('z'); assert.equal((await g.at()).ride, 'bird', 'got down in the gloom');
    await g.p.evaluate(() => { Math.random = () => .99; }); await g.walk(edge - 1, y); await g.tap('z'); assert.equal((await g.at()).ride, null);
    await g.walk(edge + 2, y); await g.shot('gloom'); await g.tap('z'); while (await g.state() === 'DIALOGUE') await g.tap('z'); assert.equal((await g.at()).ride, null, 'a strider came into the gloom');
    await g.tap('c'); await g.entry('Save'); assert(await g.p.evaluate(() => localStorage.length > 0), 'the overworld must allow saving, here too'); await g.tap('x');
    // one fight: the enemies have the patch's strength, and the EXP its bonus, which fades for a strong party
    const sums = await g.p.evaluate(async () => {
      const { gloomBattle, lesson } = await import('./js/gloom.js'), { db, machine, party, battle } = hollowlight, q = db.maps.world.glooms[0]; Math.random = () => 0; const fight = gloomBattle(q); machine.push('BATTLE', fight);
      for (const e of Object.values(db.enemies)) if (e.stats) Object.assign(e, { keep: e.stats.hp }); window.expBefore = party.game.party[0].exp;
      return { hp: fight.enemies.map(e => Math.round(db.enemies[e].stats.hp * q.power)), exp: Math.round(fight.enemies.reduce((s, e) => s + db.enemies[e].exp, 0) * q.bonus), early: lesson(q, q.level), late: lesson(q, q.level + 2), never: lesson(q, 60) };
    });
    await g.p.waitForFunction(() => hollowlight.battle.peek().menu); assert.deepEqual(await g.p.evaluate(() => hollowlight.battle.peek().enemies), sums.hp);
    assert(sums.early === 1.5 && sums.late < 1 && sums.never === .2, 'the bonus does not fade'); await g.shot('gloom_fight');
    await g.p.evaluate(() => { for (const h of hollowlight.party.game.party) { h.stats.str = h.stats.mag = 9000; h.stats.hp = h.hp = 9000; } });
    await g.fight(); const won = await g.p.evaluate(() => { const { game, expFor } = hollowlight.party, h = game.party[0]; let n = h.exp; for (let l = 1; l < h.level; l++) n += expFor(l); return n; }); assert.equal(won, sums.exp, 'EXP bonus');
  },
  async 'striders: earned after chapter 1, cross rivers, never fight'(g) {
    await g.start(); await g.idle(); const ride = async () => (await g.at()).ride, enter = (x, y) => g.p.evaluate(([x, y]) => hollowlight.overworld.canEnter(x, y), [x, y]);
    await g.place('world', await g.spot('fernreach')); await g.tap('z'); assert.equal(await ride(), null, 'whistled without a whistle');
    await g.place('fernreach', [14, 12], 'right'); await g.tap('z'); await g.talk(); assert(!(await g.flags()).met_juna, 'chapter 1 was skipped');
    await g.p.evaluate(() => { hollowlight.party.game.flags.chapter1_done = true; hollowlight.db.enemies.mournmoth.stats.hp = hollowlight.db.enemies.thornling.stats.hp = 5; });
    await g.tap('z'); await g.talk('What is he called?', 'Where did he go?');
    await g.p.evaluate(() => { window.rnd = Math.random; Math.random = () => .5; });
    await g.place('fern_hollow', [6, 6], 'up'); await g.walk(6, 4); while (await g.state() === 'DIALOGUE') await g.tap('z'); await g.fight(); await g.talk(); assert((await g.flags()).biscuit_found);
    await g.place('fernreach', [14, 12], 'right'); await g.tap('z'); await g.talk(); assert((await g.flags()).has_strider);
    const [bank, wet, over] = await g.p.evaluate(() => { const { rows, places } = hollowlight.db.maps.world, [x, y] = places.find(p => p.id === 'reed_isle').at, land = '.,*s'; for (let j = y - 14; j < y + 14; j++) for (let i = x - 14; i < x + 14; i++) if (land.includes(rows[j][i]) && rows[j][i + 1] === 'w') { let k = i + 1; while (rows[j][k] === 'w') k++; if (land.includes(rows[j][k]) && land.includes(rows[j][k + 1])) return [[i, j], [i + 1, j], [k + 1, j]]; } });
    await g.place('world', bank, 'right');
    assert.equal(await enter(...wet), false, 'waded in on foot');
    await g.p.evaluate(() => { Math.random = () => 0; });                                      // every step on foot would now start a fight
    await g.tap('z'); assert.equal(await ride(), 'bird'); await g.walk(...wet); await g.shot('ride');
    await g.tap('z'); assert.equal(await ride(), 'bird', 'got down in the middle of a river');
    await g.tap('c'); await g.entry('Save'); await g.tap('x'); await g.start('#continue'); await g.idle(); assert.equal(await ride(), 'bird', 'loading a save dropped the party in the river');
    await g.p.evaluate(() => { Math.random = () => 0; }); await g.walk(...over); assert.equal(await g.state(), 'OVERWORLD', 'a battle started while riding');
    await g.tap('z'); assert.equal(await ride(), null); await g.p.evaluate(() => { Math.random = window.rnd || (() => .5); });
    await g.tap('z'); await g.place('saltmere', [2, 10]); assert.equal(await ride(), null, 'rode into town');
  },
  async 'chapter 3: the lighthouse'(g) {
    await g.start(); await g.idle(); await g.p.evaluate(() => { Math.random = () => .99; Object.assign(hollowlight.party.game.flags, { chapter1_done: true, has_strider: true }); hollowlight.db.enemies.lantern_angler.stats.hp = 40; });
    await g.place('saltmere', [13, 11], 'right'); await g.tap('z'); await g.talk('A light that is not yours?', 'We will go up.');
    await g.place('world', await g.spot('lighthouse'), 'up'); await g.walk(...await g.spot('lighthouse', 0, 0)); assert.equal((await g.at()).map, 'light_1'); await g.walk(12, 2); assert.equal((await g.at()).map, 'light_2'); await g.shot('tower'); await g.walk(1, 2); assert.equal((await g.at()).map, 'light_t1'); await g.place('light_bell', [13, 4], 'up'); await g.walk(14, 2); assert.equal((await g.at()).map, 'light_3');
    await g.walk(6, 7); while (await g.state() === 'DIALOGUE') await g.tap('z'); await g.p.waitForFunction(() => hollowlight.machine.current === 'BATTLE' && hollowlight.battle.peek().menu); await g.shot('angler'); await g.fight(); await g.talk();
    assert((await g.flags()).chapter3_done); await g.walk(7, 3); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); assert(await g.p.evaluate(() => hollowlight.party.game.items.great_lens));
    await g.place('saltmere', [13, 11], 'right'); await g.tap('z'); await g.talk(); assert((await g.flags()).pell_thanked);
  },
  async 'older dungeons: coals in the smoke galleries'(g) {
    await calm(g); const use = user(g), put = 'Put a coal in it.', take = 'Take the coal back.';
    await g.place('cinder_galleries', [3, 16], 'up'); await use('ArrowUp', put); await g.walk(17, 4); await use('ArrowUp', put); await g.shot('coals');
    await g.walk(3, 16); await use('ArrowUp', take); await g.walk(24, 10); await use('ArrowUp', put); await g.walk(26, 3); assert.equal((await g.at()).map, 'cinder_works');
    await g.place('cinder_galleries', [5, 16], 'up'); await use('ArrowUp', 'Pull the cord marked ALL OUT.'); const f = await g.flags(); assert(!f.cg_b0 && !f.cg_b1 && !f.cg_b2, 'a fire is still burning');
  },
  async 'older dungeons: ore carts and the foreman'(g) {
    await calm(g, 'foreman'); const use = user(g), on = 'All aboard.', home = 'Ride back.', cart = async () => { await g.walk(9, 17); await use('ArrowUp', on); await g.idle(); };
    await g.place('cinder_works', [8, 17], 'up'); await cart(); assert.deepEqual([(await g.at()).x, (await g.at()).y], [7, 6], 'ledge'); await g.walk(8, 6); await use('ArrowUp', home); await g.idle();
    await g.walk(6, 15); await use('ArrowUp', 'Pull it.'); await cart(); assert.equal((await g.at()).x, 14, 'office');
    await g.walk(17, 8); await boss(g); assert((await g.flags()).foreman_down); await g.walk(19, 5); await use('ArrowUp', 'Pull it.');
    await g.walk(13, 8); await use('ArrowUp', home); await g.idle(); await cart(); assert.equal((await g.at()).x, 24, 'the way down'); await g.walk(29, 15); assert.equal((await g.at()).map, 'cinder_depths');
    await g.p.evaluate(() => { hollowlight.party.game.flags.queen_down = true; }); await g.place('cinder_depths', [5, 9], 'up'); await use('ArrowUp', 'Ride up to the daylight.'); await g.idle(); assert.equal((await g.at()).map, 'cinder_cave');
  },
  async 'older dungeons: the song and the singing wood'(g) {
    await calm(g, 'chorister', 'mournmoth', 'thornling'); const use = user(g), bell = { blue: [5, 9], red: [8, 8], gold: [14, 9] }, ring = async c => { await g.walk(...bell[c]); await use('ArrowUp'); };
    await g.place('world', await g.spot('fern_hollow')); await g.walk(...await g.spot('fern_hollow', 0, 0)); assert.equal((await g.at()).map, 'fern_gate');
    await ring('gold'); await ring('blue'); await ring('blue'); assert(!(await g.flags()).fern_open);                  // as it is sung: wrong
    for (const c of ['blue', 'red', 'blue', 'gold']) await ring(c); assert((await g.flags()).fern_open); await g.shot('ferns');
    await g.walk(9, 0); await g.walk(0, 5); assert.equal((await g.at()).map, 'fern_wood_1', 'a wrong path should lead back');
    await g.walk(16, 5); await g.walk(7, 0); assert.equal((await g.at()).map, 'fern_wood_3'); await g.walk(7, 0); assert.equal((await g.at()).map, 'fern_glade'); await g.walk(6, 12);
    await g.walk(16, 5); assert.equal((await g.at()).map, 'fern_wood_4'); await g.walk(0, 5); assert.equal((await g.at()).map, 'fern_choir');
    await g.walk(8, 3); await boss(g); assert((await g.flags()).chorister_down); await g.walk(8, 0); assert.equal((await g.at()).map, 'fern_hollow');
    await g.walk(6, 4); await boss(g); assert((await g.flags()).biscuit_found); await g.walk(8, 15); assert.equal((await g.at()).map, 'world');
  },
  async 'older dungeons: the stair that turns'(g) {
    await calm(g); const use = user(g), turn = 'Give it a quarter turn.', go = async (x, y, map) => { await g.walk(x, y); assert.equal((await g.at()).map, map); };
    await g.place('light_t1', [9, 13], 'down'); assert.equal(await g.p.evaluate(() => hollowlight.overworld.canEnter(7, 8)), false, 'walked over the drop');
    await use('ArrowDown', turn); await go(16, 6, 'light_t2'); await go(16, 6, 'light_t3'); await g.shot('stair'); await g.walk(9, 13); await use('ArrowDown', turn);
    await go(2, 10, 'light_t2'); await g.walk(9, 3); await use('ArrowUp', turn); await use('ArrowUp', turn); await go(11, 2, 'light_t1'); await go(16, 6, 'light_t2'); await go(16, 6, 'light_t3'); await go(7, 2, 'light_bell');
  },
  async 'older dungeons: the old keeper'(g) {
    await calm(g, 'oldkeeper'); await g.place('light_bell', [8, 8], 'up'); await g.walk(8, 6); await boss(g); assert((await g.flags()).oldkeeper_down); await g.walk(14, 2); assert.equal((await g.at()).map, 'light_3');
    await g.p.evaluate(() => { hollowlight.party.game.flags.angler_down = true; }); await g.place('light_bell', [8, 10], 'down'); await g.walk(8, 12); assert.equal((await g.at()).map, 'light_1');
  },
  async 'older dungeons: belts, and a key to cast'(g) {
    await calm(g); const use = user(g); await g.place('fy_belts', [2, 18], 'up'); await g.walk(2, 17); await use('ArrowUp'); assert(!(await g.flags()).fy_key);
    await ride(g, '9r pull 5u 1u 0l 4d pull 5r 6r 2u 3r 7d 11d 10l'); await g.walk(21, 17); await use('ArrowUp'); await g.shot('belts');
    await ride(g, '11r'); await g.walk(29, 18); await use('ArrowDown'); await ride(g, '10l 6u 2u 3r 7d'); await g.walk(29, 10); await use('ArrowUp'); await ride(g, '6l 2u 1l 0l 4d pull 8d');
    await g.walk(2, 17); await use('ArrowUp'); assert((await g.flags()).fy_key); await g.walk(5, 21); assert.equal((await g.at()).map, 'fy_sort');
  },
  async 'older dungeons: three levers and the founder'(g) {
    await calm(g, 'founder'); const use = user(g); await g.place('fy_sort', [2, 18], 'up'); await ride(g, '4u 5r pull 6r 7r 11d 10l pull 6u 2u 1l 5d pull 4l 8d 9r 10r 11r 7u 3u'); await g.walk(29, 2); assert.equal((await g.at()).map, 'fy_moulds');
    await g.walk(13, 8); await boss(g); assert((await g.flags()).founder_down); await g.walk(13, 2); assert.equal((await g.at()).map, 'foundry_2');
    await g.p.evaluate(() => { hollowlight.party.game.flags.golem_down = true; }); await g.place('foundry_2', [4, 7], 'left'); await use('ArrowLeft', 'Ride it up.'); await g.idle(); assert.equal((await g.at()).map, 'foundry_1');
  },
  async 'older dungeons: the examination'(g) {
    await calm(g); const use = user(g); await g.place('cn_rooms', [10, 7], 'right'); assert.equal(await g.p.evaluate(() => hollowlight.overworld.canEnter(11, 7)), false);
    await g.walk(10, 6); await use('ArrowUp', 'Ona.'); await g.idle(); assert.deepEqual([(await g.at()).x, (await g.at()).y], [3, 12], 'a wrong answer leads back to the door');
    await g.walk(10, 6); await use('ArrowUp', 'Both of them.'); await g.walk(21, 6); await use('ArrowUp', 'Two.'); await g.shot('exam'); await g.walk(26, 11); await use('ArrowDown', 'Sable.'); await g.walk(28, 14); assert.equal((await g.at()).map, 'cn_mirror_1');
  },
  async 'older dungeons: the mirror halls'(g) {
    await calm(g); await g.place('cn_mirror_1', [4, 11], 'up'); await steps(g, 'L'); assert.deepEqual((await g.at()).twin, [13, 11], 'the reflection goes the other way'); await g.place('cn_mirror_1', [4, 11], 'up');
    await steps(g, 'RRURLULULUUR'); assert((await g.flags()).mr_1, 'both seals'); await g.walk(4, 1); assert.equal((await g.at()).map, 'cn_mirror_2');
    await steps(g, 'LLLUURLUURURDLLDDDUR'); await g.shot('mirror'); assert((await g.flags()).mr_2); await g.walk(1, 1); assert.equal((await g.at()).map, 'cn_stacks');
  },
  async 'older dungeons: the third glass and the invigilator'(g) {
    await calm(g, 'invigilator'); await g.place('cn_stacks', [24, 5], 'up'); await g.walk(24, 4); assert.equal((await g.at()).map, 'cn_mirror_3'); await steps(g, 'UUUUUULULULDRLURRR'); assert((await g.flags()).mr_3);
    await g.walk(2, 1); assert.equal((await g.at()).map, 'cn_prize'); await g.walk(4, 5); await user(g)('ArrowUp'); assert(await g.p.evaluate(() => hollowlight.party.game.items.reflected_sabre));
    await g.place('cn_stacks', [14, 9], 'up'); await g.walk(14, 8); await boss(g); assert((await g.flags()).invigilator_down); await g.walk(14, 2); assert.equal((await g.at()).map, 'conclave_court');
  },
  async 'hidden wall and secret boss'(g) {
    await g.start(); await g.idle(); await g.p.evaluate(() => { Math.random = () => .99; Object.assign(hollowlight.db.enemies.tide_rose.stats, { hp: 40, str: 1, mag: 1 }); });
    await g.place('light_1', [1, 4], 'right'); await g.shot('wall'); await g.walk(4, 4); assert.equal((await g.at()).map, 'light_0'); await g.shot('tide');
    await g.walk(7, 6); while (await g.state() === 'DIALOGUE') await g.tap('z'); await g.p.waitForFunction(() => hollowlight.machine.current === 'BATTLE' && hollowlight.battle.peek().menu); await g.shot('rose'); await g.fight(); if (await g.state() === 'DIALOGUE') await g.talk(); assert((await g.flags()).rose_down);
    await g.walk(13, 5); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); assert(await g.p.evaluate(() => hollowlight.party.game.items.tide_crown));
  },
  async 'chapter 4: Millrace, and one river for three basins'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, lamp_lit: true, has_strider: true, chapter3_done: true }); await g.p.evaluate(() => { for (const m of Object.values(hollowlight.db.maps)) m.encounters = []; });
    await g.place('saltmere', [14, 12], 'up'); await g.tap('z'); await g.talk(); await g.place('world', await g.spot('millrace', 0, 1), 'up'); await g.walk(...await g.spot('millrace', 0, 0)); assert.equal((await g.at()).map, 'millrace');
    await g.walk(10, 9); await g.walk(10, 5); assert.equal((await g.at()).map, 'mill_gear'); await g.walk(5, 7); await g.walk(22, 21); assert.equal((await g.at()).map, 'world');
    await g.place('world', await g.spot('mill', 0, 1), 'up'); await g.walk(...await g.spot('mill', 0, 0)); assert.equal((await g.at()).map, 'ml_yard'); await g.walk(8, 11); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); assert((await g.flags()).met_tamsin);
    await g.walk(11, 2); assert.equal((await g.at()).map, 'ml_sluice');
    const turn = async x => { await g.walk(x, 7); await g.tap('ArrowUp'); await g.tap('z'); await g.talk('Turn it.'); }, has = id => g.p.evaluate(id => hollowlight.party.game.items[id] || 0, id);
    await turn(4); await turn(15); await turn(15); assert(!(await g.flags()).ml_w2 && !(await g.flags()).ml_w3, 'the water should be back in the first basin');
    await g.walk(10, 2); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); assert((await g.flags()).ml_key); await g.shot('sluice');
    await g.walk(15, 8); await turn(15); await g.walk(26, 8); await turn(26); await g.walk(37, 6); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); assert((await g.flags()).ml_door); await g.walk(37, 4); assert.equal((await g.at()).map, 'ml_looms');
    await g.place('ml_sluice', [16, 10]); await g.walk(21, 13); await g.tap('ArrowDown'); await g.tap('z'); await g.talk(); assert(await has('silver_shuttle'), 'the chest on the bed of the second basin');
  },
  async 'chapter 4: red cloth, blue cloth, and a hole in the floor'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, lamp_lit: true, has_strider: true, chapter3_done: true, met_tamsin: true, ml_door: true }); await g.p.evaluate(() => { for (const m of Object.values(hollowlight.db.maps)) m.encounters = []; for (const k of ['seamstress', 'undertow']) Object.assign(hollowlight.db.enemies[k].stats, { hp: 40, str: 1, mag: 1 }); });
    const fight = async (...picks) => { await g.talkTo('BATTLE', ...picks); await g.p.waitForFunction(() => hollowlight.battle.peek().menu); await g.fight(); await g.talk(); }, pull = async (x, y) => { await g.walk(x, y + 1); await g.tap('ArrowUp'); await g.tap('z'); await g.talk('Pull it.'); };
    await g.place('ml_looms', [2, 15], 'up'); for (const at of [[5, 13], [11, 13], [17, 13], [5, 3]]) await pull(...at);
    await g.walk(21, 6, async () => await g.state() === 'DIALOGUE'); await g.shot('seam'); await fight(); assert((await g.flags()).seamstress_down); await g.walk(23, 3); assert.equal((await g.at()).map, 'ml_loft');
    await g.walk(16, 14); assert.equal((await g.at()).map, 'ml_under', 'the hole should drop them under the wheel'); await g.walk(26, 3); await g.tap('ArrowRight'); await g.tap('z'); await g.talk(); assert(await g.p.evaluate(() => hollowlight.party.game.items.mill_heart)); await g.walk(23, 2); assert.equal((await g.at()).map, 'ml_loft');
  },
  async 'chapter 4: three brakes, and what has hold of the wheel'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, lamp_lit: true, has_strider: true, chapter3_done: true, met_tamsin: true, ml_door: true, seamstress_down: true }); await g.p.evaluate(() => { for (const m of Object.values(hollowlight.db.maps)) m.encounters = []; for (const k of ['seamstress', 'undertow']) Object.assign(hollowlight.db.enemies[k].stats, { hp: 40, str: 1, mag: 1 }); });
    const fight = async (...picks) => { await g.talkTo('BATTLE', ...picks); await g.p.waitForFunction(() => hollowlight.battle.peek().menu); await g.fight(); await g.talk(); };
    await g.place('ml_loft', [4, 13], 'down');
    await g.walk(3, 14); assert.equal((await g.at()).map, 'ml_under');
    await g.walk(16, 20); await g.tap('ArrowDown'); await g.tap('z'); await g.talk(); assert.equal((await g.at()).y, 20, 'the pit door should be shut');
    for (const [x, y, to] of [[5, 16, 'ArrowUp'], [25, 19, 'ArrowDown'], [2, 6, 'ArrowUp']]) { assert(!(await g.flags()).ml_open); await g.walk(x, y); await g.tap(to); await g.tap('z'); await g.talk('Let it go.'); } assert((await g.flags()).ml_open);
    await g.walk(16, 22); assert.equal((await g.at()).map, 'ml_pit'); await g.walk(12, 9, async () => await g.state() === 'DIALOGUE'); await fight('"Hold my hand."'); assert((await g.flags()).undertow_down && !(await g.flags()).mill_done); await g.shot('wheel');
    await g.walk(3, 6); assert.equal((await g.at()).map, 'ml_yard'); await g.walk(8, 11); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); assert((await g.flags()).mill_done && await g.p.evaluate(() => hollowlight.party.game.items.lampcloth));
    // a game saved with the airship before this chapter existed is not sent back to it, and may still play it
    const goal = () => g.p.evaluate(async () => (await import('./js/story.js')).chapter().id); assert.equal(await goal(), 'four_seats'); await g.p.evaluate(() => { Object.assign(hollowlight.party.game.flags, { has_airship: true, mill_done: false }); }); assert.equal(await goal(), 'conclave');
    await g.place('emberholt', [13, 15], 'up'); await g.tap('z'); await g.talk(); assert(!await g.p.evaluate(() => hollowlight.party.game.items.lampcloth), 'Ottoline takes the spare cloth');
  },
  async 'chapter 5: the foundry, then the airship'(g) {
    await g.start(); await g.idle(); await g.p.evaluate(() => { Math.random = () => .99; const h = hollowlight; Object.assign(h.party.game.flags, { chapter1_done: true, has_strider: true, chapter3_done: true }); h.party.addItem('great_lens', 1); h.db.enemies.furnace_golem.stats.hp = 40; });
    assert.equal(await g.p.evaluate(() => hollowlight.overworld.peek().mooring), null);
    await g.place('emberholt', [13, 15], 'up'); await g.tap('z'); await g.talk('Is it finished?'); assert(!(await g.flags()).has_airship);
    await g.place('world', await g.spot('foundry'), 'up'); await g.walk(...await g.spot('foundry', 0, 0)); await g.walk(3, 2); assert.equal((await g.at()).map, 'fy_belts'); await g.place('fy_moulds', [13, 4], 'up'); await g.walk(13, 2); assert.equal((await g.at()).map, 'foundry_2');
    await g.walk(8, 5); while (await g.state() === 'DIALOGUE') await g.tap('z'); await g.p.waitForFunction(() => hollowlight.machine.current === 'BATTLE' && hollowlight.battle.peek().menu); await g.shot('golem'); await g.fight(); await g.talk();
    await g.walk(9, 2); await g.tap('ArrowUp'); await g.tap('z'); await g.talk();
    await g.place('emberholt', [13, 15], 'up'); await g.tap('z'); await g.talk(); assert(!(await g.flags()).has_airship, 'nothing to hang her from yet'); await g.p.evaluate(() => hollowlight.party.addItem('lampcloth', 1));
    await g.place('emberholt', [13, 15], 'up'); await g.tap('z'); await g.talk(); const items = await g.p.evaluate(() => hollowlight.party.game.items); assert((await g.flags()).has_airship && !items.great_lens && !items.heart_coil && !items.lampcloth);
    await g.walk(10, 19); const [sx, sy] = (await g.at()).mooring; await g.walk(sx, sy + 1); await g.tap('ArrowUp'); await g.shot('moored'); await g.tap('z'); await g.idle(); assert.equal((await g.at()).ride, 'air');
  },
  async 'airship: flies, refuses bad ground, lands anywhere open'(g) {
    await g.start(); await g.idle(); await g.p.evaluate(() => { Object.assign(hollowlight.party.game.flags, { has_airship: true, has_strider: true }); Math.random = () => .99; });
    const fly = async () => { if ((await g.at()).map !== 'world') await g.place('world', await g.spot('emberholt')); const [x, y] = (await g.at()).mooring; await g.place('world', [x, y + 1], 'up'); await g.idle(); await g.tap('z'); await g.idle(); assert.equal((await g.at()).ride, 'air'); await g.p.waitForTimeout(1000); }, pos = () => g.p.evaluate(() => hollowlight.flight.peek());
    await fly(); const a = await pos(); await g.p.keyboard.down('ArrowUp'); await g.p.waitForTimeout(700); await g.p.keyboard.down('ArrowRight'); await g.p.waitForTimeout(500); await g.p.keyboard.up('ArrowRight'); await g.p.keyboard.up('ArrowUp'); const b = await pos();
    assert(b.y < a.y - 3 && b.dir > .4, 'did not fly north and turn right'); await g.shot('fly');
    const to = (x, y) => g.p.evaluate(([x, y]) => hollowlight.flight.steer(x, y), [x, y]), land = async () => { await g.tap('z'); await g.p.waitForTimeout(1100); await g.idle(); };
    const [vx, vy] = await g.spot('sealed_valley', 0, 0), [cx, cy] = await g.spot('conclave', 0, 0); await to(256, 4); await land(); assert.equal((await g.at()).ride, 'air', 'landed on the sea'); await to(vx, vy); await land(); assert.equal((await g.at()).ride, 'air', 'landed on a doorway');
    await to(vx, vy - 3); await land(); let p = await g.at(); assert.equal(p.ride, null); assert.deepEqual(p.mooring, [vx, vy - 3]); assert.deepEqual([p.x, p.y], [vx, vy - 2]); await g.shot('valley'); await g.walk(vx, vy); assert.equal((await g.at()).map, 'sealed_valley');
    await g.walk(6, 8); await g.place('world', [vx, vy - 2], 'up'); await g.idle(); await g.tap('z'); await g.idle(); await to(cx, cy + 2); await g.p.waitForTimeout(1000); await land(); await g.walk(cx, cy); assert.equal((await g.at()).map, 'conclave_hall');
    await g.p.evaluate(() => { hollowlight.party.game.party.forEach(h => { h.hp = 1; }); hollowlight.db.enemies.rust_husk.stats.str = 900; hollowlight.machine.push('BATTLE', { enemies: ['rust_husk', 'rust_husk'], backdrop: 'field' }); }); await g.fight(); await g.talk();
    p = await g.at(); assert.equal(p.map, 'wickhollow'); assert.equal(await g.p.evaluate(() => hollowlight.party.game.airship), null, 'the ship was left overseas');
    const ms = await g.p.evaluate(() => { const h = hollowlight; h.party.game.ride = 'air'; h.machine.change('OVERWORLD', { map: 'world', at: [100, 120], facing: 'up' }); h.flight.start(h.db.maps.world, [100, 120]); const c = document.createElement('canvas'); c.width = 256; c.height = 224; const x = c.getContext('2d'); for (let i = 0; i < 20; i++) h.flight.draw(x); const t = performance.now(); for (let i = 0; i < 100; i++) h.flight.draw(x); x.getImageData(0, 0, 1, 1); return (performance.now() - t) / 100; });
    console.log(`   airship view: ${ms.toFixed(2)} ms per draw`); assert(ms < 10);
  },
  ...Object.fromEntries([['glassford', 'glass', 55], ['hearthmoor', 'hearth', 60], ['dustwell', 'dust', 65], ['waxcombe', 'wax', 40], ['motley', 'mot', 70], ['softly', 'soft', 80]].map(([town, k, bed]) => [`${town === 'waxcombe' || town === 'motley' ? 'shows' : 'the far continent'}: ${town}, its shops and inn`, async g => {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, has_strider: true, has_airship: true }); await g.p.evaluate(() => { const { game } = hollowlight.party; game.gold = 9000; for (const e of Object.values(hollowlight.db.maps)) { e.encounters = []; e.npcs.forEach(n => { delete n.wander; }); } });
    const gold = () => g.p.evaluate(() => hollowlight.party.game.gold);
      await g.place('world', await g.spot(town, 0, 2), 'up'); await g.idle(); await g.walk(...await g.spot(town, 0, 0)); assert.equal((await g.at()).map, town); await g.shot(town);
      for (const kind of ['gear', 'item', 'magic', 'inn']) {
        const [door, keeper] = await g.p.evaluate(([t, r]) => [hollowlight.db.maps[t].triggers.find(q => q.to.map === r).at, hollowlight.db.maps[r].npcs[0].at], [town, `${k}_${kind}`]);
        await g.walk(...door); assert.equal((await g.at()).map, `${k}_${kind}`); await g.walk(keeper[0], keeper[1] + 2); await g.tap('ArrowUp'); await g.tap('z');
        if (kind === 'inn') { const had = await gold(); await g.talkTo('OVERWORLD', `Stay the night (${bed} gold)`); assert.equal(await gold(), had - bed); } else { await g.talkTo('SHOP'); for (let i = 0; i < 4 && await g.state() === 'SHOP'; i++) await g.tap('x'); await g.talk(); }
        const out = await g.p.evaluate(r => hollowlight.db.maps[r].triggers[0].at, `${k}_${kind}`); await g.walk(...out); assert.equal((await g.at()).map, town);
      }
      const edge = await g.p.evaluate(t => hollowlight.db.maps[t].triggers.find(q => q.to.map === 'world').at, town); await g.walk(...edge); const p = await g.at(); assert.deepEqual([p.map, p.x, p.y], ['world', ...await g.spot(town)]);
  }])),
  async 'the far continent: three secrets'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, has_strider: true, has_airship: true }); await g.p.evaluate(() => { const { game } = hollowlight.party; game.gold = 9000; for (const e of Object.values(hollowlight.db.maps)) { e.encounters = []; e.npcs.forEach(n => { delete n.wander; }); } });
    for (const [cave, item] of [['ring_stones', 'stone_ring'], ['salt_cellar', 'salt_mail'], ['star_cave', 'star_rapier']]) {
      await g.place('world', await g.spot(cave, 0, 2), 'up'); await g.idle(); await g.walk(...await g.spot(cave, 0, 0)); assert.equal((await g.at()).map, cave);
      const [x, y] = await g.p.evaluate(([m, i]) => hollowlight.db.maps[m].props.find(q => q.item === i).at, [cave, item]); if (cave === 'ring_stones') { await g.walk(x + 1, y); await g.tap('ArrowLeft'); } else { await g.walk(x, y + 1); await g.tap('ArrowUp'); } await g.tap('z'); await g.talk(); assert(await g.p.evaluate(i => hollowlight.party.game.items[i], item), `${item} not found`);
    }
  },
  async 'the unlit shore: a landing, the town and the tall map'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, has_strider: true, has_airship: true }); await g.p.evaluate(() => { const { game } = hollowlight.party; game.gold = 20000; Math.random = () => .99; for (const e of Object.values(hollowlight.db.maps)) e.npcs.forEach(n => { delete n.wander; }); });
    await g.place('world', await g.spot('emberholt')); const [mx, my] = (await g.at()).mooring; await g.place('world', [mx, my + 1], 'up'); await g.idle(); await g.tap('z'); await g.idle(); await g.p.waitForTimeout(1000);
    const [tx, ty] = await g.spot('last_light', 0, 0); await g.p.evaluate(([x, y]) => hollowlight.flight.steer(x, y), [tx, ty + 2]); await g.shot('shore_air'); await g.tap('z'); await g.p.waitForTimeout(1100); await g.idle(); assert.equal((await g.at()).ride, null, 'could not land on the shore');
    await g.p.evaluate(() => { for (const m of Object.values(hollowlight.db.maps)) { m.hunt = m.encounters; m.encounters = []; } });
    await g.place('world', [tx, ty + 1], 'up'); await g.idle(); await g.walk(tx, ty); assert.equal((await g.at()).map, 'last_light'); await g.shot('last_light');
    for (const [id, want] of [['last_smith', 'SHOP'], ['last_grocer', 'SHOP'], ['last_mage', 'SHOP'], ['last_keeper', 'Stay the night (120 gold)']]) {
      const [x, y, side] = await g.p.evaluate(i => { const n = hollowlight.db.maps.last_light.npcs.find(q => q.id === i); return [...n.at, n.facing]; }, id);
      if (side === 'right') { await g.walk(x + 1, y); await g.tap('ArrowLeft'); } else { await g.walk(x, y + 1); await g.tap('ArrowUp'); } await g.tap('z');
      if (want === 'SHOP') { await g.talkTo('SHOP'); for (let i = 0; i < 4 && await g.state() === 'SHOP'; i++) await g.tap('x'); await g.talk(); } else { await g.p.evaluate(() => { hollowlight.party.game.party[0].hp = 1; }); await g.talkTo('OVERWORLD', want); assert(await g.p.evaluate(() => hollowlight.party.game.gold === 19880 && hollowlight.party.game.party[0].hp > 1)); }
    }
    await g.place('world', await g.spot('camp_heart', 0, 1), 'down'); await g.idle(); await g.p.evaluate(() => hollowlight.machine.push('MENU', { view: 'map' })); await g.p.waitForTimeout(900); await g.shot('shore_map'); await g.tap('x'); assert.equal(await g.state(), 'OVERWORLD');
  },
  ...Object.fromEntries([[0, 3], [3, 5], [5, 7]].map(([from, to]) => [`the unlit shore: camps ${from + 1} to ${to} and their hunting grounds`, async g => {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, has_strider: true, has_airship: true }); await g.p.evaluate(() => { Math.random = () => .99; for (const m of Object.values(hollowlight.db.maps)) { m.hunt = m.encounters; m.encounters = []; } });
    const camps = await g.p.evaluate(() => hollowlight.db.game.maps.filter(k => k.startsWith('camp_'))); assert.equal(camps.length, 7);
    for (const [i, c] of camps.entries()) { if (i < from || i >= to) continue;
      await g.place('world', await g.spot(c, 0, 1), 'up'); await g.idle(); await g.walk(...await g.spot(c, 0, 0)); assert.equal((await g.at()).map, c);
      const chests = await g.p.evaluate(c => hollowlight.db.maps[c].props.filter(p => p.item).map(p => [p.item, p.at]), c);
      for (const [item, [x, y]] of chests) { const n = await g.p.evaluate(k => hollowlight.party.game.items[k] || 0, item); await g.walk(x, y + 1); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); assert(await g.p.evaluate(k => hollowlight.party.game.items[k] || 0, item) > n, `${c}: no ${item}`); }
      if (i === from) { await g.p.evaluate(() => { hollowlight.party.game.party[0].hp = 1; }); await g.walk(6, 5); await g.tap('ArrowUp'); await g.tap('z'); await g.talk('Rest here.'); assert(await g.p.evaluate(() => hollowlight.party.game.party[0].hp > 1), 'the fire did not rest anyone'); }
      // step out, and the first fight must come from this ground and no other
      await g.p.evaluate(() => { const w = hollowlight.db.maps.world; w.encounters = w.hunt; Math.random = () => 0; }); await g.place('world', await g.spot(c, 0, 1), 'down'); await g.idle(); for (let n = 0; n < 24 && await g.state() !== 'BATTLE'; n++) { const k = n % 4 < 2 ? 'ArrowLeft' : 'ArrowRight'; await g.p.keyboard.down(k); await g.p.waitForTimeout(260); await g.p.keyboard.up(k); } assert.equal(await g.state(), 'BATTLE', `${c}: nothing attacked`);
      const ok = await g.p.evaluate(i => { const h = hollowlight, first = h.db.maps.world.hunt[i].groups[0].map(e => h.db.enemies[e].name); return h.battle.peek().names.every(n => first.some(f => n.startsWith(f))); }, i); assert(ok, `${c}: met somebody else's enemies`); if (i === 6) await g.shot('heart');
      await g.p.evaluate(() => { Math.random = () => .99; const w = hollowlight.db.maps.world; w.encounters = []; }); 
    }
  }])),
  async 'great beasts: wanted boards, second thoughts, a fight and its reward'(g) {
    await g.start(); await g.idle(); await g.ready({ chapter1_done: true, has_strider: true, has_airship: true }); await g.p.evaluate(() => { for (const e of Object.values(hollowlight.db.maps)) { e.encounters = []; e.npcs.forEach(n => { delete n.wander; }); } });
    const boards = await g.p.evaluate(() => Object.values(hollowlight.db.maps).flatMap(m => m.props.filter(p => p.dialogue?.startsWith('hunts#board')).map(p => [m.id, p.at]))); assert.equal(boards.length, 10);
    for (const [map, [x, y]] of boards) { await g.place(map, [x, y + 1], 'up'); await g.idle(); await g.tap('z'); await g.talk(); }
    const lairs = await g.p.evaluate(() => hollowlight.db.game.maps.filter(k => k.startsWith('lair_')).map(k => hollowlight.db.maps[k]).map(m => [m.id, m.triggers.find(t => t.kind === 'battle').at])); assert.equal(lairs.length, 12);
    const [lair, at] = lairs[0]; await g.place('world', await g.spot(lair, 0, 2), 'up'); await g.idle(); await g.walk(...await g.spot(lair, 0, 0)); assert.equal((await g.at()).map, lair); await g.shot('lair');
    await g.walk(...at); await g.talk('Back away, slowly.'); await g.idle(); assert.equal(await g.state(), 'OVERWORLD'); assert(!(await g.flags()).mossjaw_down);
    await g.p.evaluate(() => { const s = hollowlight.db.enemies.mossjaw.stats; s.hp = 60; s.str = s.mag = 1; }); await g.walk(at[0], at[1] + 2); await g.walk(...at);
    const had = await g.p.evaluate(() => [hollowlight.party.game.gold, hollowlight.party.game.party[0].level]); await g.talkTo('BATTLE', 'Fight!'); await g.p.waitForFunction(() => hollowlight.battle.peek().menu); await g.shot('beast'); await g.fight(); await g.talkTo('OVERWORLD');
    const now = await g.p.evaluate(() => [hollowlight.party.game.gold, hollowlight.party.game.party[0].level]); assert(now[0] >= had[0] + 2000 && now[1] > had[1], `reward: ${had} -> ${now}`); assert((await g.flags()).mossjaw_down);
    const [cx, cy] = await g.p.evaluate(m => hollowlight.db.maps[m].props.find(p => p.item === 'moss_charm').at, lair); await g.walk(cx, cy + 1); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); assert(await g.p.evaluate(() => hollowlight.party.game.items.moss_charm));
  },
  async 'errands: eight late letters, and the list in the menu'(g) {
    await calm(g); assert(await g.p.evaluate(async () => (await import('./js/story.js')).errands().every(e => e.state === 'shut')), 'somebody asks too early'); await g.ready({ chapter1_done: true });
    assert.deepEqual(await errand(g, 'post'), ['asking', 0, 0]); await ask(g, 'fernreach', 'fern_girl'); assert(!(await g.flags()).post_fern, 'a letter before the bag');
    await ask(g, 'wickhollow', 'nell', 'Who are they for?', 'Give us the bag.'); assert.equal(await owns(g, 'post_bag'), 1);
    const to = [['fern', 'fernreach', 'fern_girl'], ['salt', 'saltmere', 'salt_woman'], ['mill', 'millrace', 'mr_old'], ['ember', 'emberholt', 'ember_man'], ['hearth', 'hearthmoor', 'hearth_man'], ['dust', 'dustwell', 'dust_scribe'], ['glass', 'glassford', 'glass_old'], ['harbour', 'lh_town', 'lh_child']];
    for (const [i, [k, map, who]] of to.entries()) { await ask(g, map, who); assert((await g.flags())['post_' + k], k); assert.deepEqual(await errand(g, 'post'), ['taken', i === 7 ? 1 : 0, i === 7 ? 0 : i + 1]); }
    await g.p.evaluate(() => hollowlight.machine.push('MENU')); await g.entry('Errands'); await g.p.waitForTimeout(200); await g.shot('errands'); await g.tap('z'); await g.tap('x'); await g.tap('x'); for (let i = 0; i < 4 && await g.state() !== 'OVERWORLD'; i++) await g.tap('x');
    const exp = () => g.p.evaluate(() => hollowlight.party.game.party.map(h => h.level)), had = await exp(); await ask(g, 'wickhollow', 'nell'); assert.deepEqual(await errand(g, 'post'), ['done', 2, 0]); assert.equal(await owns(g, 'post_boots'), 1); assert.equal(await owns(g, 'post_bag'), 0); (await exp()).forEach((e, i) => assert(e > had[i], 'the reward teaches nothing'));
  },
  async 'errands: three strider chicks and one duskling'(g) {
    await calm(g); await g.ready({ chapter1_done: true, has_strider: true }); await ask(g, 'fernreach', 'fern_man', 'You should tell her.', 'All right. Where?');
    await ask(g, 'world', [98, 75]); await g.shot('chick'); await ask(g, 'world', [73, 99]); assert.deepEqual(await errand(g, 'chicks'), ['taken', 0, 2]); await ask(g, 'world', [70, 80]); await ask(g, 'world', [76, 73], '"What a lovely chick."');
    await ask(g, 'fernreach', 'fern_man'); const f = await g.flags(); assert(f.chicks_done && f.odd_kept); assert.equal(await owns(g, 'nest_down'), 1); await ask(g, 'fernreach', [18, 18]); await ask(g, 'fernreach', 'fern_man');
  },
  async 'errands: only the light that keeps still'(g) {
    await calm(g, 'secondlight'); await g.ready({ chapter1_done: true, chapter3_done: true }); await ask(g, 'saltmere', 'salt_woman', 'The lighthouse is lit now.', 'We will go.'); await ask(g, 'saltmere', 'salt_man', 'Row us out.'); assert.equal((await g.at()).map, 'sl_reef');
    const out = async d => { const [x, y] = { n: [8, 2], w: [1, 6], e: [15, 6] }[d]; await g.walk(8, 8, async () => await g.state() === 'DIALOGUE'); if (await g.state() === 'DIALOGUE') { await g.talk(); await g.walk(8, 8); } await g.walk(x, y); await g.p.keyboard.down({ n: 'ArrowUp', w: 'ArrowLeft', e: 'ArrowRight' }[d]); await g.p.waitForFunction(() => hollowlight.machine.current === 'DIALOGUE'); await g.p.keyboard.up({ n: 'ArrowUp', w: 'ArrowLeft', e: 'ArrowRight' }[d]); await g.talkTo('OVERWORLD'); await g.idle(); return g.flags(); };
    let f = await out('w'); assert(f.sl_1); await g.shot('reef'); f = await out('n'); assert(f.sl_2); f = await out('w'); assert(!f.sl_1 && !f.sl_2, 'a wrong light should lead back to the start'); for (const d of 'wne') await out(d); assert((await g.flags()).sl_3); await out('n'); assert.equal((await g.at()).map, 'sl_deep');
    await ask(g, 'sl_deep', [7, 3]); assert(!(await g.flags()).tobb_home); await g.place('sl_deep', [7, 10], 'up'); await g.walk(7, 8, async () => await g.state() !== 'OVERWORLD'); await boss(g); await g.idle(); await ask(g, 'sl_deep', [7, 3], 'Your name.'); assert.equal((await g.at()).map, 'saltmere');
    await ask(g, 'saltmere', 'salt_woman'); assert.equal((await errand(g, 'light'))[0], 'done'); assert.equal(await owns(g, 'still_lantern'), 1); await ask(g, 'saltmere', 'tobb');
  },
  async 'errands: twelve moths and their mother'(g) {
    await calm(g, 'holemother', 'cloth_moth'); await g.ready({ chapter1_done: true, mill_done: true }); await ask(g, 'millrace', 'mr_woman', 'Have you tried a candle?', 'We will deal with them.');
    const hunt = async n => { await g.p.evaluate(n => hollowlight.machine.push('BATTLE', { enemies: Array(n).fill('cloth_moth'), backdrop: 'mill' }), n); await g.fight(); };
    await hunt(3); assert.deepEqual(await errand(g, 'holes'), ['taken', 0, 3]); for (let i = 0; i < 3; i++) await hunt(3); assert((await g.flags()).holes_cut);
    await ask(g, 'millrace', 'mr_woman'); await g.place('millrace', [8, 16], 'down'); await g.idle(); await g.walk(8, 17); assert.equal((await g.at()).map, 'mr_store'); await g.walk(9, 8, async () => await g.state() !== 'OVERWORLD'); await boss(g); await ask(g, 'millrace', 'mr_woman'); assert.equal((await errand(g, 'holes'))[0], 'done'); assert.equal(await owns(g, 'darned_robe'), 1);
  },
  async 'errands: a bridge, as asked'(g) {
    await calm(g, 'unpaid'); await g.ready({ chapter1_done: true, has_airship: true }); await ask(g, 'emberholt', 'ember_man', 'Is it boring?', 'All right. We will ask.'); await ask(g, 'emberholt', 'ottoline', 'What if it falls down?'); assert((await g.flags()).bridge_plans);
    await ask(g, 'emberholt', 'ember_man', 'To the gorge.'); assert.equal((await g.at()).map, 'eb_gorge'); await g.walk(4, 9); await steps(g, 'URU'); await ask(g, 'eb_gorge', [5, 10]); const s = await g.at(); assert.deepEqual([s.map, s.x, s.y], ['eb_gorge', 4, 9], 'the cord should put everything back');
    await follow(g, 'UUUURRRRDRRDDLUDLLLDLUUULURRRRDRLURRDLDR'); assert((await g.flags()).eb_built, 'no bridge'); await g.shot('bridge'); await g.walk(15, 6); await g.walk(17, 3); assert.equal((await g.at()).map, 'eb_quarry');
    await g.walk(22, 7, async () => await g.state() !== 'OVERWORLD'); await boss(g); await ask(g, 'emberholt', 'ember_man', "Ottoline's Bridge."); assert.equal((await errand(g, 'bridge'))[0], 'done'); assert.equal(await owns(g, 'keystone_maul'), 1); await ask(g, 'eb_gorge', [16, 8]); await ask(g, 'emberholt', 'ember_man', 'Lead on.'); assert.equal((await g.at()).map, 'eb_gorge');
  },
  ...Object.fromEntries([['hm_caves_1', [7, 14], ['ULDRURDLULL', 'ULDRURDLULUU', 'ULDRURDLULURDLUU'], 1], ['hm_caves_2', [7, 17], ['URDRDD', 'URDRDLDRDLURULUU', 'ULL'], 4]].map(([map, from, paths, first]) => [`errands: goats ${first} to ${first + 2}`, async g => {
    await calm(g); await g.ready({ chapter1_done: true, goats_took: true });
    for (const [i, path] of paths.entries()) { await g.place(map, from, 'up'); await g.idle(); await slip(g, path.slice(0, -1)); await g.tap({ U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' }[path.at(-1)]); await g.tap('z'); await g.talkTo('OVERWORLD'); assert((await g.flags())['goat_' + (first + i)], `goat ${first + i}`); }
    assert.deepEqual(await errand(g, 'goats'), ['taken', 0, 3]);
  }])),
  async 'errands: a night with Gerald'(g) {
    await calm(g); await g.ready({ chapter1_done: true, has_airship: true }); await ask(g, 'hearthmoor', [6, 11]); await ask(g, 'hearthmoor', 'hearth_girl', 'What could six goats do?', 'Where are the caves?'); await g.place('hearthmoor', [4, 12], 'left'); await g.idle(); await g.walk(3, 12); assert.equal((await g.at()).map, 'hm_caves_1');
    await g.ready({ goat_1: true, goat_2: true, goat_3: true, goat_4: true, goat_5: true, goat_6: true }); await ask(g, 'hearthmoor', 'hearth_girl'); await ask(g, 'hearthmoor', [6, 11], 'Stand with them.'); assert((await g.flags()).gerald_up); await g.shot('gerald'); await ask(g, 'hearthmoor', 'hearth_girl'); assert.equal((await errand(g, 'goats'))[0], 'done'); assert.equal(await owns(g, 'gerald_mitts'), 1);
  },
  async 'errands: the ice caves can be crossed'(g) {
    await calm(g); await g.ready({ chapter1_done: true, goats_took: true }); await g.place('hm_caves_1', [7, 14], 'up'); await slip(g, 'ULDRULUR'); await leave(g, 'hm_caves_2'); await g.place('hm_caves_2', [7, 17], 'up'); await slip(g, 'URDRDLDRDLURULURU'); await g.walk(13, 3); await g.tap('ArrowUp'); await g.tap('z'); await g.talk(); assert.equal(await owns(g, 'horn_rapier'), 1);
  },
  async 'errands: tomorrow, in his own hand'(g) {
    await calm(g, 'tomorrow'); await g.ready({ chapter1_done: true, chapter7_done: true }); await ask(g, 'dustwell', 'dust_scribe', 'Let us read it.', 'Open it.'); assert.equal((await g.at()).map, 'db_1');
    await steps(g, 'ULUUULURRRRLLLLLLDRRDRRRRDRDRU'); assert((await g.flags()).db_1_met); await g.shot('page'); await g.walk(12, 8); assert.equal((await g.at()).map, 'db_2'); await steps(g, 'LUUDDLLLRUUUURULLRRRRRUULRDULL'); assert((await g.flags()).db_2_met); await g.walk(6, 2); assert.equal((await g.at()).map, 'db_last');
    await g.walk(7, 9, async () => await g.state() !== 'OVERWORLD'); await boss(g); await ask(g, 'db_last', [7, 4], 'Tear the page out.'); assert.equal((await g.at()).map, 'dustwell'); await ask(g, 'dustwell', 'dust_scribe'); assert.equal((await errand(g, 'book'))[0], 'done'); assert.equal(await owns(g, 'tomorrow_staff'), 1);
  },
  async 'errands: the town in the marble'(g) {
    await calm(g, 'holder'); await g.ready({ chapter1_done: true, glass_done: true }); await ask(g, 'glassford', 'glass_girl', 'Do not look into it!', 'Hold it up to the light.'); assert.equal((await g.at()).map, 'gm_town'); await ask(g, 'gm_town', 'gm_girl');
    await g.place('gm_town', [14, 17], 'down'); await g.idle(); await g.p.keyboard.down('ArrowDown'); await g.p.waitForFunction(() => hollowlight.machine.current === 'DIALOGUE'); await g.p.keyboard.up('ArrowDown'); await g.talkTo('OVERWORLD'); await g.idle(); assert((await g.at()).y < 6, 'the road should curve');
    const at = await g.p.evaluate(() => { const m = hollowlight.db.maps.gm_town, p = d => m.props.find(p => p.dialogue === 'favours#' + d); return { sign: p('gm_sign_0').at, lamp: p('gm_lamp_0').at, boat: p('gm_boat_0').at, house: p('gm_house_0').at }; });
    await g.place('gm_town', [10, 9], 'up'); await g.idle(); await g.walk(10, 8); assert.equal(await g.state(), 'OVERWORLD', 'it leaned in too soon');
    await ask(g, 'gm_town', at.sign); await ask(g, 'gm_town', at.lamp); await ask(g, 'gm_town', at.boat); await ask(g, 'gm_town', 'gm_old2'); assert.deepEqual(await errand(g, 'marble'), ['taken', 0, 4]);
    const door = await g.p.evaluate(([x, y]) => { const o = hollowlight.overworld; for (let j = y; j < y + 7; j++) for (let i = x; i < x + 6; i++) if (o.canEnter(i, j) && !o.canEnter(i, j - 1) && i > x && i < x + 4) return [i, j]; }, at.house); await g.place('gm_town', door, 'up'); await g.idle(); await g.tap('z'); await g.talk(); assert.deepEqual(await errand(g, 'marble'), ['taken', 1, 0]);
    await ask(g, 'gm_town', 'gm_girl'); await g.place('gm_town', [8, 8], 'right'); await g.idle(); await g.walk(10, 8, async () => await g.state() !== 'OVERWORLD'); await g.talkTo('BATTLE'); await g.p.waitForFunction(() => hollowlight.battle.peek().menu); await g.shot('holder'); await boss(g);
    await ask(g, 'gm_town', 'gm_girl', 'Shut your eyes.'); assert.equal((await g.at()).map, 'glassford'); await ask(g, 'glassford', 'glass_girl'); assert.equal((await errand(g, 'marble'))[0], 'done'); assert.equal(await owns(g, 'town_marble'), 1);
  },
  async 'errands: whoever is still up, and a supper'(g) {
    const done = ['chicks_done', 'light_done', 'holes_done', 'bridge_done', 'goats_done', 'book_done']; await calm(g, 'deadletter'); await g.ready({ chapter1_done: true, post_done: true, ...Object.fromEntries(done.map(k => [k, true])) });
    await ask(g, 'wickhollow', 'nell2'); assert.equal((await errand(g, 'dead'))[0], 'shut'); await g.ready({ marble_done: true }); assert.equal((await errand(g, 'dead'))[0], 'asking'); await ask(g, 'wickhollow', 'nell2', 'Post us.'); assert.equal((await g.at()).map, 'dl_hall');
    await ask(g, 'dl_hall', [3, 7], 'Glassford'); assert(!(await g.flags()).dl_a, 'a wrong address'); for (const [x, t] of [[3, 'Saltmere'], [6, 'Hearthmoor'], [12, 'Dustwell'], [15, 'Glassford']]) await ask(g, 'dl_hall', [x, 7], t); assert((await g.flags()).dl_open); await g.shot('office');
    await g.walk(9, 1); assert.equal((await g.at()).map, 'dl_stacks'); const up = await g.p.evaluate(() => hollowlight.db.maps.dl_stacks.props.find(p => p.type === 'stairsup').at); await g.walk(...up); assert.equal((await g.at()).map, 'dl_desk');
    await g.walk(7, 10, async () => await g.state() !== 'OVERWORLD'); await boss(g); await ask(g, 'dl_desk', [7, 4], 'Go home.'); assert.equal((await g.at()).map, 'wickhollow'); assert.equal(await owns(g, 'ninth_letter'), 1);
    await ask(g, 'wickhollow', 'nell2'); assert.equal((await errand(g, 'dead'))[0], 'done'); assert.equal(await owns(g, 'unlit_candle'), 1); for (const n of ['tobb', 'dell', 'liss', 'corin', 'anni', 'amb', 'tilly', 'pip']) await ask(g, 'wickhollow', 'sp_' + n); await g.place('wickhollow', [13, 15], 'up'); await g.p.waitForTimeout(900); await g.shot('supper');
  },
  async 'rounds: the third room'(g) {
    await calm(g, 'longguest'); await g.ready({ has_strider: true }); await ask(g, 'wick_inn', 'wick_guest', 'Perhaps you dreamed it.', 'We will look.', 'Put it out.'); assert.equal((await g.at()).map, 'rt_passage');
    const lamp = async i => { await g.place('rt_passage', [5 + 4 * (i % 3), 5 + 2 * (i / 3 | 0)], 'up'); await g.idle(); await g.tap('z'); if (await g.state() === 'DIALOGUE') await g.talk(); }, lit = async () => { const f = await g.flags(); return [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(i => f['rt_' + i]).length; };
    await lamp(0); assert.equal(await lit(), 3, 'a lamp and two neighbours'); await lamp(0); assert.equal(await lit(), 0); for (const i of [1, 3, 4, 8]) { assert(!(await g.flags()).rt_dark); await lamp(i); } assert((await g.flags()).rt_dark, 'still a light on');
    await g.place('rt_passage', [9, 5], 'up'); await g.idle(); await g.walk(9, 2); assert.equal((await g.at()).map, 'rt_room'); await g.walk(7, 8, async () => await g.state() !== 'OVERWORLD'); await boss(g); await ask(g, 'wick_inn', 'wick_guest'); assert.equal((await errand(g, 'room'))[0], 'done'); assert.equal(await owns(g, 'guest_nightcap'), 1);
  },
  async 'rounds: the strider cup'(g) {
    await calm(g); await g.ready({ has_strider: true }); await ask(g, 'fernreach', 'bex', 'What is the Strider Cup?', 'We are in.', 'Go!'); let s = await g.at(); assert.deepEqual([s.map, s.ride], ['world', 'bird']);
    const flags = id => g.p.evaluate(id => hollowlight.db.maps.world.races[id].flags, id), busy = async () => await g.state() !== 'OVERWORLD', left = () => g.p.evaluate(() => hollowlight.party.game.race);
    for (const f of await flags('feather')) { for (let i = 0; i < 4 && !await busy() && ((await g.at()).x !== f[0] || (await g.at()).y !== f[1]); i++) await g.walk(...f, busy); if ((await left())?.n === 1) await g.shot('race'); } await g.talk(); await g.idle(); assert((await g.flags()).cup_1); assert.equal((await g.at()).map, 'fernreach');
    await ask(g, 'fernreach', 'bex', 'Go!'); await g.p.evaluate(() => { hollowlight.party.game.race.left = 2; }); await g.walk(...(await flags('river'))[0], busy); await g.talk(); await g.idle(); assert(!(await g.flags()).cup_2, 'out of steps'); assert.equal((await g.at()).map, 'fernreach'); assert(!(await left()));
    const hop = async id => { const e = (await flags(id)); for (const [x, y] of e) { const from = await g.p.evaluate(([x, y]) => { const r = hollowlight.party.game.race; for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { hollowlight.machine.change('OVERWORLD', { map: 'world', at: [x + d[0], y + d[1]], facing: 'down' }); hollowlight.party.game.race = r; if (hollowlight.overworld.canEnter(x, y)) return d; } }, [x, y]); assert(from); await g.idle(); await g.walk(x, y, busy); } await g.talk(); await g.idle(); };
    await ask(g, 'fernreach', 'bex', 'Go!'); await hop('river'); assert((await g.flags()).cup_2); await ask(g, 'fernreach', 'bex', 'Go!'); await hop('moon'); await ask(g, 'fernreach', 'bex'); assert.equal((await errand(g, 'cup'))[0], 'done'); assert.equal(await owns(g, 'cup_spurs'), 1);
  },
  async 'rounds: eight corners of a map'(g) {
    await calm(g, 'hoarder'); await g.ready({ chapter1_done: true, has_strider: true, chapter3_done: true }); await ask(g, 'salt_inn', 'salt_guest', 'We love a map.');
    const marks = await g.p.evaluate(() => hollowlight.db.maps.world.props.filter(p => p.type === 'xmark').map(p => p.at)); assert.equal(marks.length, 8);
    for (const [i, at] of marks.entries()) { assert.deepEqual((await errand(g, 'corners')).slice(0, 2), ['taken', i]); await ask(g, 'world', at, ...(i === 7 ? ['Climb down.'] : [])); } assert.equal((await g.at()).map, 'tv_store');
    await steps(g, 'U' + 'UUURRURRRRLDLDDRRDRUUDLLLURR'); assert((await g.flags()).tv_open, 'the vault is still shut'); await g.walk(17, 4, async () => await g.state() !== 'OVERWORLD'); await g.shot('vault'); await boss(g); await ask(g, 'salt_inn', 'salt_guest'); assert.equal((await errand(g, 'corners'))[0], 'done'); assert.equal(await owns(g, 'compass_rose'), 1);
    await g.place('tv_store', [4, 11], 'down'); await g.idle(); await g.walk(4, 12, async () => await g.state() !== 'OVERWORLD'); await g.talk('Climb up.'); await g.idle(); assert.equal((await g.at()).map, 'world');
  },
  async "rounds: the hunter's list, both sides"(g) {
    await calm(g, 'nameless'); await g.ready({ chapter1_done: true, has_airship: true }); await ask(g, 'emberholt', 'dagny', 'Give us the list.');
    const hunt = async (art, n) => { const id = await g.p.evaluate(a => { const k = Object.keys(hollowlight.db.enemies).find(k => hollowlight.db.enemies[k].art === a && !hollowlight.db.enemies[k].boss); Object.assign(hollowlight.db.enemies[k].stats, { hp: 5, str: 1, mag: 1, def: 0, res: 0 }); return k; }, art); await g.p.evaluate(art => { const { id, n } = art; hollowlight.party.game.flags.list_slain = n - 2; hollowlight.machine.push('BATTLE', { enemies: [id, id], backdrop: 'forest' }); }, { id, n }); await g.fight(); await ask(g, 'emberholt', 'dagny'); };
    await hunt('wisp', 12); assert.deepEqual(await errand(g, 'list'), ['taken', 2, 0]); await hunt('husk', 15); await hunt('crag', 12); await ask(g, 'emberholt', 'dagny', 'Show us.'); assert.equal((await g.at()).map, 'hl_den');
    await g.walk(9, 4, async () => await g.state() !== 'OVERWORLD'); await boss(g); await ask(g, 'emberholt', 'dagny'); assert.equal((await errand(g, 'list'))[0], 'done'); assert.equal(await owns(g, 'hunters_mark'), 1);
  },
  async 'rounds: question nine'(g) {
    await calm(g); await g.ready({ chapter1_done: true, chapter5_done: true }); await ask(g, 'conclave_hall', 'clerk', 'Who wrote it?', 'We will go and ask.', 'Unlock it.'); assert.equal((await g.at()).map, 'qn_cellar');
    await ask(g, 'qn_cellar', [6, 20], 'Red'); let s = await g.at(); assert.deepEqual([s.x, s.y], [6, 24], 'a wrong answer'); assert(!(await g.flags()).q1_ok);
    await ask(g, 'qn_cellar', [3, 21]); await ask(g, 'qn_cellar', [6, 20], 'Blue'); await ask(g, 'qn_cellar', [8, 12], 'Lead'); await ask(g, 'qn_cellar', [8, 5], 'Birch'); await g.place('qn_cellar', [6, 24], 'up'); await g.idle(); await g.walk(6, 2);
    await g.tap('ArrowUp'); await g.tap('z'); await g.talk('Maeve picks up the pen.'); assert.equal((await g.flags()).nine_told, 'maeve'); await ask(g, 'conclave_hall', 'clerk'); assert.equal((await errand(g, 'nine'))[0], 'done'); assert.equal(await owns(g, 'ninth_answer'), 1);
  },
  async 'rounds: a whole night on the wall'(g) {
    await calm(g, 'lasthour', 'drift_husk', 'icethorn', 'oathless', 'glacierback', 'frost_wisp'); await g.ready({ chapter1_done: true, chapter6_done: true, chapter7_done: true }); await ask(g, 'oathkeep', 'thaw115', 'We will take the wall.', 'Ready.'); assert.equal((await g.at()).map, 'nw_wall');
    const busy = async () => await g.state() !== 'OVERWORLD'; await g.walk(3, 6, busy); await boss(g); await ask(g, 'nw_wall', [10, 6], 'Sit down.'); await g.walk(17, 6, busy); await boss(g); await ask(g, 'nw_wall', [10, 6], 'Sit down.'); await ask(g, 'nw_wall', [10, 6]); await g.walk(10, 3, busy); await boss(g); assert((await g.flags()).nw_3);
    await g.walk(6, 6, busy); await boss(g); assert((await g.flags()).dawn_up); await g.shot('dawn'); await ask(g, 'oathkeep', 'thaw115'); assert.equal((await errand(g, 'watch'))[0], 'done'); assert.equal(await owns(g, 'dawn_greatshield'), 1);
  },
  async 'relics: the smith, and the boxes that only look'(g) {
    await calm(g); await g.ready({ chapter1_done: true, has_airship: true, glass_done: true, met_last_gear: true }); await ask(g, 'light_bell', await g.p.evaluate(() => hollowlight.db.maps.light_bell.props.find(p => p.type === 'relic').at)); assert.equal(await owns(g, 'first_watch_mail'), 0);
    assert.equal((await errand(g, 'un_blade'))[0], 'asking'); assert(!(await g.p.evaluate(() => hollowlight.party.check(hollowlight.db.maps.lone_isle.props.find(p => p.type === 'stairsdown').if))), 'the stair should be hidden'); await ask(g, 'last_light', 'last_smith', 'We want to hear it.', 'Where are they hidden?'); for (const id of ['un_blade', 'un_rapier', 'un_mace', 'un_staff']) assert.deepEqual(await errand(g, id), ['taken', 0, 0]); assert.equal((await errand(g, 'four'))[0], 'shut');
  },
  ...Object.fromEntries([
    ['wren', 'w', 'lone_isle', 'light_bell', 'unlit_blade', 'first_watch_mail', 'un_blade', async g => { const up = await g.p.evaluate(() => hollowlight.db.maps.un_wren.props.find(p => p.type === 'stairsup').at); await g.walk(1, 15); await g.walk(...up); }],
    ['sable', 's', 'glass_isle', 'cn_stacks', 'two_flames', 'both_sides_coat', 'un_rapier', async g => { await steps(g, 'UUUULUULLURRRRRRDLDDLLLUUURRRR'); assert((await g.flags()).u_s_met, 'they never met'); await g.walk(3, 2); }],
    ['bram', 'b', 'sealed_valley', 'ok_barracks', 'last_post', 'forty_names', 'un_mace', async g => { await steps(g, 'URUUURRRRRURDDULLLDLLDLDDRRURUURRLLLURRR'); assert((await g.flags()).u_b_wall, 'there is a gap in the line'); await g.walk(13, 3); }],
    ['maeve', 'm', 'star_cave', 'lb_returns', 'open_page', 'unfinished_robe', 'un_staff', async g => { await slip(g, 'URULDRDLDLDRUL'); await leave(g, 'ux_maeve'); }],
  ].map(([who, k, top, box, weapon, armor, id, trial]) => [`relics: what was kept for ${who}`, async g => {
    await calm(g, 'nob_' + who); await g.ready({ chapter1_done: true, has_airship: true, glass_done: true, u_took: true }); const stair = await g.p.evaluate(m => hollowlight.db.maps[m].props.find(p => p.type === 'stairsdown').at, top); await g.place(top, [stair[0], stair[1] + 1], 'up'); await g.idle(); await g.walk(...stair); assert.equal((await g.at()).map, 'un_' + who);
    await g.p.keyboard.down('ArrowUp'); await g.p.waitForFunction(() => hollowlight.machine.current === 'DIALOGUE'); await g.p.keyboard.up('ArrowUp'); await g.talk(); await g.shot('trial_' + who); await trial(g); assert.equal((await g.at()).map, 'ux_' + who);
    await g.walk(7, 10, async () => await g.state() !== 'OVERWORLD'); if (await g.state() === 'OVERWORLD') await g.walk(7, 8, async () => await g.state() !== 'OVERWORLD'); await g.talkTo('BATTLE'); await g.p.waitForFunction(() => hollowlight.battle.peek().menu); await g.shot('nob_' + who); await boss(g); assert.equal(await owns(g, weapon), 1);
    await ask(g, box, await g.p.evaluate(m => hollowlight.db.maps[m].props.find(p => p.type === 'relic').at, box)); assert.equal(await owns(g, armor), 1); assert.equal((await errand(g, id))[0], 'done'); const r = await g.p.evaluate(([who, w, a]) => { const h = hollowlight.party.game.party[['wren', 'sable', 'bram', 'maeve'].indexOf(who)]; hollowlight.party.equip(h, 'weapon', w); hollowlight.party.equip(h, 'armor', a); return Object.values(h.gear || h.equipment || h.equip || {}); }, [who, weapon, armor]); assert(r.includes(weapon) && r.includes(armor), `${who} should be able to wear them: ${r}`);
  }])),
  async 'relics: the four who never came'(g) {
    await calm(g, 'four_wren', 'four_bram', 'four_sable', 'four_maeve'); await g.ready({ chapter1_done: true, has_airship: true, glass_done: true, met_last_gear: true, u_took: true, u_w_down: true, u_s_down: true, u_b_down: true, u_m_down: true }); await ask(g, 'last_light', 'last_smith', 'We will go and see them.');
    await g.place('ring_stones', [7, 9], 'up'); await g.idle(); await g.walk(7, 8); assert.equal((await g.at()).map, 'ur_under'); await g.walk(9, 10, async () => await g.state() !== 'OVERWORLD'); await g.talkTo('BATTLE'); await g.p.waitForFunction(() => hollowlight.battle.peek().menu); assert.equal((await g.p.evaluate(() => hollowlight.battle.peek().enemies)).length, 4); await g.shot('four'); await g.fight(); await g.talkTo('OVERWORLD'); await g.idle();
    assert((await g.flags()).four_done); assert.equal(await owns(g, 'eight_lanterns'), 4); await g.shot('eight'); await ask(g, 'last_light', 'last_smith', 'It suits you.'); assert.equal((await errand(g, 'four'))[0], 'done');
  },
  // ---- Waxcombe and its hive, Motley and its playhouse
  async 'shows: a taper, wax doors and a draught'(g) {
    await calm(g); const to = async (x, y, key) => { await g.walk(x, y); await g.tap(key); await g.tap('z'); }, fire = async () => (await g.at()).flame;
    await g.place('world', await g.spot('hive', 0, 1), 'up'); await g.idle(); await g.walk(...await g.spot('hive', 0, 0)); assert.equal((await g.at()).map, 'hv_mouth');
    await to(12, 10, 'ArrowUp'); await g.talk(); assert(!(await g.flags()).hv_d1, 'wax melted without a flame');
    await to(8, 12, 'ArrowLeft'); await g.talk(); assert.equal(await fire(), 26); await to(12, 10, 'ArrowUp'); assert((await g.flags()).hv_d1, 'the first door is still there'); assert.equal(await fire(), 20); await g.shot('taper');
    await g.walk(18, 7); await steps(g, 'R'); assert.equal(await fire(), 0, 'the draught did nothing'); await g.talk(); await g.idle(); await to(21, 4, 'ArrowUp'); await g.talk(); assert((await g.flags()).chest_hv2);
    await to(9, 8, 'ArrowLeft'); await to(3, 6, 'ArrowUp'); assert((await g.flags()).hv_d2); await to(3, 4, 'ArrowUp'); await g.talk(); assert.equal(await owns(g, 'comb_mail'), 1);
    await to(9, 8, 'ArrowLeft'); await to(12, 6, 'ArrowUp'); assert((await g.flags()).hv_d3); await to(9, 8, 'ArrowLeft'); for (let i = 0; i < 13; i++) await steps(g, 'RL'); assert.equal(await fire(), 0, 'a taper for ever'); await g.talk(); await g.walk(12, 2); assert.equal((await g.at()).map, 'hv_comb');
  },
  async 'shows: the long comb and the hard honey'(g) {
    await calm(g); const to = async (x, y, key) => { await g.walk(x, y); await g.tap(key); await g.tap('z'); }, lit = async f => assert((await g.flags())[f], `${f}: the taper did not get there`);
    await g.ready({ seen_tapers: true, seen_draught: true, seen_burnt: true }); await g.place('hv_comb', [4, 19], 'up');
    await to(6, 20, 'ArrowRight'); await to(24, 14, 'ArrowUp'); await lit('hv_c2'); await to(24, 9, 'ArrowRight'); await g.talk(); assert((await g.flags()).hv_s1); await to(25, 12, 'ArrowRight'); await g.talk(); assert.equal(await owns(g, 'bumble_charm'), 1);
    await to(6, 20, 'ArrowRight'); await to(12, 15, 'ArrowUp'); await lit('hv_c1'); await to(11, 12, 'ArrowLeft'); await to(18, 5, 'ArrowUp'); await lit('hv_c3'); await to(11, 12, 'ArrowLeft'); await to(5, 5, 'ArrowUp'); await lit('hv_c4'); await g.shot('comb');
    await g.walk(7, 2); assert.equal((await g.at()).map, 'hv_frozen'); await g.walk(7, 14); await slip(g, 'URDRULURDLDR'); await g.shot('honey'); await leave(g, 'hv_nursery');
  },
  async 'shows: three lamps, the beekeeper and the Queen'(g) {
    await calm(g, 'smoker', 'winterqueen'); const to = async (x, y, key) => { await g.walk(x, y); await g.tap(key); await g.tap('z'); };
    await g.ready({ has_strider: true }); await ask(g, 'waxcombe', 'wax_linnet', 'We do not like wasps.'); assert.equal((await errand(g, 'comb'))[0], 'asking'); await ask(g, 'waxcombe', 'wax_linnet', 'We will fetch him.'); assert.deepEqual(await errand(g, 'comb'), ['taken', 0, 0]);
    await g.ready({ seen_tapers: true, seen_draught: true, seen_burnt: true }); await g.place('hv_nursery', [13, 18], 'up');
    await to(12, 9, 'ArrowRight'); await to(4, 4, 'ArrowUp'); await g.talk(); assert((await g.flags()).hv_f1); await to(3, 15, 'ArrowLeft'); await g.talk();
    await to(14, 9, 'ArrowLeft'); await to(23, 4, 'ArrowUp'); await g.talk(); assert((await g.flags()).hv_f2); await to(24, 3, 'ArrowUp'); await g.talk();
    await to(14, 9, 'ArrowLeft'); await to(21, 12, 'ArrowRight'); await g.talk(); assert((await g.flags()).hv_f3); await to(21, 15, 'ArrowLeft'); await g.talk(); assert.equal(await owns(g, 'winter_honey'), 1); await g.shot('nursery'); await g.walk(13, 2); assert.equal((await g.at()).map, 'hv_hall');
    await g.walk(9, 5); await g.shot('smoker'); await boss(g); await g.idle(); assert((await g.flags()).smoker_down); await g.walk(9, 2); assert.equal((await g.at()).map, 'hv_throne');
    await g.walk(11, 11); await boss(g); await g.idle(); assert((await g.flags()).hive_open); await to(11, 4, 'ArrowUp'); await g.talk(); assert.equal(await owns(g, 'queens_crown'), 1);
    await ask(g, 'waxcombe', 'wax_linnet'); assert.equal((await errand(g, 'comb'))[0], 'done'); assert.equal(await owns(g, 'keepers_veil'), 1); await ask(g, 'waxcombe', 'wax_linnet'); await g.shot('waxcombe_summer');
  },
  async 'shows: ropes, holes and painted bridges'(g) {
    await calm(g); await g.place('motley', [17, 10], 'up'); await g.idle(); await g.walk(17, 8); assert.equal((await g.at()).map, 'ps_foyer'); await g.walk(10, 12); await g.talk(); await g.walk(8, 3); assert.equal((await g.at()).map, 'ps_flats');
    await g.walk(3, 14); await g.talk(); assert.equal((await g.flags()).stage, 'forest');
    for (const [x, y, s] of [[5, 13, 'palace'], [5, 8, 'forest'], [11, 8, 'sea'], [17, 8, 'palace'], [17, 3, 'forest']]) { await g.walk(x, y + 1); await g.tap('ArrowUp'); await g.tap('z'); await g.talk('Pull it.'); assert.equal((await g.flags()).stage, s); await g.shot('scene_' + s); }
    await g.walk(21, 4); await g.talk(); assert((await g.flags()).flats_done); await g.walk(22, 4); assert.equal((await g.at()).map, 'ps_under');
    await follow(g, 'U'); await follow(g, 'UULURRLDLURRRLDLDDRRRRULDULDR'); assert((await g.flags()).ps_marks, 'not on both marks'); await g.shot('marionette'); await g.walk(...await g.p.evaluate(() => hollowlight.db.maps.ps_under.triggers.find(t => t.to?.map === 'ps_gallery').at)); assert.equal((await g.at()).map, 'ps_gallery');
  },
  async 'shows: the ushers, the trunks, the horse'(g) {
    await calm(g, 'pantohorse'); await g.place('ps_gallery', [8, 16], 'up'); await follow(g, 'U'); await follow(g, 'UUURUURRUURUULU'); assert((await g.flags()).ps_clapped, 'caught by an usher'); await g.shot('ushers'); await g.walk(11, 3); assert.equal((await g.at()).map, 'ps_wings');
    await g.walk(22, 6); assert.equal((await g.at()).map, 'ps_store'); await g.walk(4, 10); await steps(g, 'URRDRULURRURRDRULLLLUURDLDRRRLLDRR'); assert((await g.flags()).ps_trunks, 'the trunks are not on their marks'); await g.shot('trunks');
    await g.walk(13, 3); await g.tap('ArrowRight'); await g.tap('z'); await g.talk(); assert.equal(await owns(g, 'two_masks'), 1); await g.walk(4, 12); await g.walk(11, 5); await boss(g); await g.idle(); assert((await g.flags()).horse_down); await g.walk(11, 2); assert.equal((await g.at()).map, 'ps_stage');
  },
  async 'shows: the Prompter, and three ways to end a play'(g) {
    await calm(g, 'prompter'); await g.ready({ chapter5_done: true }); await ask(g, 'motley', 'mot_fenella', 'Write the last page.', 'We will stop the show.'); assert.equal((await errand(g, 'show'))[0], 'taken');
    await g.place('ps_stage', [11, 14], 'up'); await g.walk(11, 11); await g.talkTo('BATTLE'); await g.p.waitForTimeout(900); await g.shot('prompter'); await boss(g); await g.idle(); assert((await g.flags()).show_over); const had = await g.flags();
    for (const [pick, end] of [['Everybody goes home.', 'happy'], ['One of them does not.', 'sad'], ['It just stops, and that is all right.', 'true']]) {
      await g.p.evaluate(f => { hollowlight.party.game.flags = { ...f, flats_done: true, ps_clapped: true, horse_down: true }; delete hollowlight.party.game.items.hollow_crown; }, had); await ask(g, 'motley', 'mot_fenella', pick); const f = await g.flags(); assert.equal(f.play_end, end); assert(f.play_done); assert.equal(await owns(g, 'hollow_crown'), 1); await ask(g, 'motley', 'mot_fenella'); await ask(g, 'motley', [12, 9]);
    }
    assert.equal((await errand(g, 'show'))[0], 'done'); await g.shot('motley_after');
  },
  // ---- What the Well Says, A Boat for Nobody, The Eighth Camp
  async 'wishes: an echo that holds the gates'(g) {
    await calm(g); await ask(g, 'dustwell', 'dust_girl'); assert.equal((await errand(g, 'well'))[0], 'shut', 'asked before the gulls'); await g.ready({ harbour_done: true }); assert.equal((await errand(g, 'well'))[0], 'asking'); await ask(g, 'dustwell', 'dust_man'); await ask(g, 'dustwell', 'dust_girl', 'We will get his voice back.'); assert.deepEqual(await errand(g, 'well'), ['taken', 0, 0]);
    await ask(g, 'dustwell', [15, 11], 'Climb down.'); assert.equal((await g.at()).map, 'wl_shaft'); await g.ready({ wl_heard: true }); await steps(g, 'UUUULLLLUUL'); assert(!(await g.flags()).wl_shaft_a, 'the gate opened by itself'); await steps(g, 'RRRRRU'); assert((await g.flags()).wl_shaft_a); await g.shot('echo'); await leave(g, 'wl_coins');
    await steps(g, 'UULLLLLLUULURRRRRRRUUULLLLRRRRRRRR'); assert((await g.flags()).wl_coins_b, 'two stones at once'); await g.shot('echo2'); await g.place('wl_coins', [11, 14], 'up'); await steps(g, 'UURRURDRRRRRRR'); await g.tap('ArrowRight'); await g.tap('z'); await g.talk(); assert.equal(await owns(g, 'wishing_penny'), 1); await g.walk(11, 1); assert.equal((await g.at()).map, 'wl_under');
  },
  async 'wishes: under the town'(g) {
    await calm(g); await g.ready({ wl_papa: true }); await g.place('wl_under', [12, 14], 'up'); await steps(g, 'URUUDDRRRRRRRRR'); await g.tap('ArrowRight'); await g.tap('z'); await g.talk(); assert.equal(await owns(g, 'echo_shell'), 1);
    await g.place('wl_under', [12, 14], 'up'); await steps(g, 'ULLLLLLLLLUUURRRRRRRRRUUURUULLLLLLLLLD'); await g.walk(12, 1); assert.equal((await g.at()).map, 'wl_deep');
    await g.place('wl_deep', [12, 14], 'up'); await steps(g, 'ULLLLLUULLLLULRLRRRRRRRRRRUULLRRDDRRRRRRRRRD'); assert((await g.flags()).wl_deep_b); await g.shot('echo3'); await g.walk(12, 1); assert.equal((await g.at()).map, 'wl_mouth');
  },
  async 'wishes: the Wishing, and the last coin'(g) {
    await calm(g, 'wishing'); await g.ready({ harbour_done: true, well_took: true, wl_papa: true }); await g.place('wl_mouth', [10, 14], 'up'); await g.walk(10, 11); await g.talkTo('BATTLE', '"We have what we want."'); await boss(g); await g.idle(); assert((await g.flags()).wishing_down); await g.shot('wishes'); const had = await g.flags();
    for (const [pick, end] of [['"Rain. Just once, for Dustwell."', 'rain'], ['"Put it back in the well."', 'back'], ['"Give it to your Papa."', 'papa']]) { await g.p.evaluate(f => { hollowlight.party.game.flags = { ...f }; delete hollowlight.party.game.items.come_up_again; }, had); await ask(g, 'dustwell', 'dust_girl', pick); const f = await g.flags(); assert.equal(f.well_end, end); assert(f.well_done); assert.equal(await owns(g, 'come_up_again'), 1); await ask(g, 'dustwell', 'dust_girl'); await ask(g, 'dustwell', 'dust_man'); }
    assert.equal((await errand(g, 'well'))[0], 'done');
  },
  async 'wishes: stones that hold you once'(g) {
    await calm(g); await g.ready({ glass_done: true }); await ask(g, 'glassford', 'glass_old', 'We will see where it goes.'); assert.equal((await errand(g, 'boat'))[0], 'taken'); await ask(g, 'glassford', [19, 16], 'Get in.'); assert.equal((await g.at()).map, 'bt_landing'); await g.walk(8, 1); assert.equal((await g.at()).map, 'bt_one');
    await g.walk(6, 12); await steps(g, 'UU'); assert.equal((await g.at()).sunk, 1); assert(!(await g.p.evaluate(() => hollowlight.overworld.canEnter(6, 11))), 'a stone held twice');
    await steps(g, 'U'); await g.shot('stones'); await g.place('bt_one', [6, 12], 'up');
    await steps(g, 'U' + 'UUURDDRRRULLUU'); assert((await g.flags()).bt_s1, 'not every stone was used'); await g.shot('stones_done'); await g.walk(8, 2); assert.equal((await g.at()).map, 'bt_two');
  },
  async 'wishes: getting wet'(g) {
    await calm(g); await g.place('bt_three', [9, 15], 'up'); await steps(g, 'UUURD'); assert.equal((await g.at()).sunk, 4);
    await g.place('bt_three', [9, 15], 'up'); await steps(g, 'UUULD'); await steps(g, 'L'); await steps(g, 'U'); await steps(g, 'U'); assert(!(await g.flags()).wet_bt_three); await steps(g, 'RRRR'); await steps(g, 'DD'); await steps(g, 'L'); await steps(g, 'U'); await g.p.waitForFunction(() => hollowlight.machine.current === 'DIALOGUE'); await g.talk(); await g.idle(); assert((await g.flags()).wet_bt_three); assert.equal((await g.at()).sunk, 0, 'the stones did not come back');
  },
  async 'wishes: two wider waters'(g) {
    await calm(g); await g.place('bt_two', [6, 13], 'up'); await steps(g, 'U' + 'ULURRDRUURDDRRULURULLLLU'); assert((await g.flags()).bt_s2); await g.walk(8, 2); assert.equal((await g.at()).map, 'bt_garden'); await ask(g, 'bt_garden', [9, 7]); await g.walk(10, 2); assert.equal((await g.at()).map, 'bt_three');
    await g.walk(9, 15); await steps(g, 'U' + 'ULLLLLURRRUUURDDDRUUURDDDDRUUUUULLLLU'); assert((await g.flags()).bt_s3); await g.walk(8, 2); assert.equal((await g.at()).map, 'bt_house');
  },
  async 'wishes: the ferryman, and a name'(g) {
    await calm(g, 'ferrycoat'); await g.ready({ glass_done: true, boat_took: true, bt_s1: true, bt_s2: true, bt_s3: true }); await g.place('bt_house', [11, 13], 'up'); await g.walk(11, 11); await boss(g); await g.idle(); assert((await g.flags()).ferry_down); const had = await g.flags();
    await ask(g, 'bt_house', 'bt_odile', '"Nobody."', '"Delio."', '"We had better look again."'); assert(!(await g.flags()).odile_named);
    for (const [pick, end] of [['"She could come here."', 'stay'], ['"Come and see her."', 'home']]) { await g.p.evaluate(f => { hollowlight.party.game.flags = { ...f }; delete hollowlight.party.game.items.two_cups; }, had); await ask(g, 'bt_house', 'bt_odile', '"Odile."', pick); assert.equal((await g.flags()).boat_end, end); await ask(g, 'glassford', 'glass_old'); assert((await g.flags()).boat_done); assert.equal(await owns(g, 'two_cups'), 1); await ask(g, 'glassford', 'glass_old'); }
    await g.shot('odile'); await ask(g, 'glassford', 'glass_odile'); await ask(g, 'bt_house', [11, 5]); assert.equal((await errand(g, 'boat'))[0], 'done');
  },
  async 'wishes: three logs, and doors that count'(g) {
    await calm(g); await g.ready({ glass_done: true }); await ask(g, 'last_light', 'last_guide', 'What is at the eighth?', 'We will go and count.'); for (const [k, m] of [['ash', 'camp_ash'], ['pale', 'camp_pale'], ['ribs', 'camp_ribs']]) { assert(!(await g.flags())['wood_' + k]); await ask(g, m, [6, 4], 'Keep going.'); assert((await g.flags())['wood_' + k], k); } assert.deepEqual(await errand(g, 'camp'), ['taken', 1, 0]);
    await ask(g, 'last_light', 'last_guide', '"Four. Show us."'); assert.equal((await g.at()).map, 'ec_way'); await g.ready({ ec_in: true }); await g.walk(13, 12); await steps(g, 'DRDL'); assert((await g.flags()).ec_way_a, 'four people on four marks'); await g.shot('marks'); await g.walk(6, 9); await g.walk(5, 5); await steps(g, 'RRDD'); assert((await g.flags()).ec_way_b); await g.walk(10, 1); assert.equal((await g.at()).map, 'ec_camp');
    assert.equal((await g.at()).people, 4); await steps(g, 'UUU'); await g.walk(6, 5); await steps(g, 'RRRRR'); assert(!(await g.flags()).ec_camp_c, 'four people counted as five'); await ask(g, 'ec_camp', [9, 8], 'Sleep, and take turns to watch.'); await g.walk(6, 5); assert.equal((await g.at()).people, 5); await steps(g, 'RRRRR'); assert((await g.flags()).ec_camp_c); await g.shot('five'); await g.walk(9, 1); assert.equal((await g.at()).map, 'ec_rows');
  },
  async 'wishes: five of them, and then four'(g) {
    await calm(g, 'thefifth'); await g.ready({ glass_done: true, ec_took: true, ec_slept: true, wood_ash: true, wood_pale: true, wood_ribs: true }); await g.place('ec_rows', [10, 18], 'up'); await g.walk(8, 17); await steps(g, 'RRRRR'); assert((await g.flags()).ec_rows_d); await g.walk(4, 11); await steps(g, 'RRRDD'); assert((await g.flags()).ec_rows_e); await g.walk(3, 8); await g.walk(4, 7); await steps(g, 'UURRD'); assert((await g.flags()).ec_rows_f); await g.shot('rows'); await g.walk(10, 1); assert.equal((await g.at()).map, 'ec_fire');
    await g.walk(10, 12); assert.equal((await g.at()).people, 5); await g.walk(10, 10); await g.talkTo('BATTLE', '"There are four of us."'); await boss(g); await g.idle(); assert((await g.flags()).fifth_down); await g.walk(10, 8); assert.equal((await g.at()).people, 4, 'one of them is still there'); const had = await g.flags(); await g.shot('ione');
    for (const [pick, end] of [['"That you kept the fire."', 'stay'], ['"Tell him yourself. Come home."', 'home']]) { await g.p.evaluate(f => { hollowlight.party.game.flags = { ...f }; delete hollowlight.party.game.items.five_notches; }, had); await ask(g, 'ec_fire', 'ec_ione', pick); assert.equal((await g.flags()).ione_end, end); await ask(g, 'last_light', 'last_guide'); assert((await g.flags()).ec_done); assert.equal(await owns(g, 'five_notches'), 1); }
    await ask(g, 'last_light', 'last_ione'); await ask(g, 'last_light', 'last_guide', 'We will manage.'); assert.equal((await errand(g, 'camp'))[0], 'done');
  },
  // ---- The Hill That Could Not Sleep
  async 'hill: carried by his breath'(g) {
    await calm(g); await g.place('sg_mouth', [10, 5], 'up'); await g.walk(10, 2); assert.equal((await g.at()).map, 'sg_breath'); await g.place('sg_breath', [8, 20], 'up'); await gale(g, 'UUUUULLLRRLLLRRULLLLRLRLRLRLRRRRRRRRRUULUR'); await leave(g, 'sg_gullet', 'U');
    await g.place('sg_gullet', [12, 18], 'up'); await gale(g, 'UUUU'); assert.equal((await g.at()).breath, 4); await g.shot('breath'); await gale(g, 'L'); assert.equal((await g.at()).y, 10, 'he breathed in, and nothing moved'); await g.place('sg_gullet', [12, 18], 'up'); await gale(g, 'UUUULULLLRLLLRRLLLRDULLL'); await leave(g, 'sg_room', 'L');
  },
  async 'hill: swallowed, and coughed up'(g) {
    await calm(g); await g.place('sg_gullet', [12, 18], 'up'); await steps(g, 'UUULR'); await g.p.waitForFunction(() => hollowlight.overworld.peek().y === 18); await g.talk(); await g.idle(); assert((await g.flags()).gulped_sg_gullet); const p = await g.at(); assert.deepEqual([p.x, p.y], [12, 18]); assert(!p.blown);
    await g.place('sg_breath', [11, 2], 'up'); await gale(g, 'LLRLRRDDDRDUDLLLULLDLLLLRRRRRDDDDD'); await leave(g, 'sg_mouth', 'D');
  },
  async 'hill: blue for small, cake for big'(g) {
    await calm(g); await g.place('sg_room', [11, 11], 'up'); await steps(g, 'U'); await g.talk(); await g.idle(); assert((await g.flags()).sg_in); await g.walk(11, 2); assert.equal((await g.at()).map, 'sg_blocks'); assert((await g.at()).big);
    await g.place('sg_blocks', [10, 21], 'up'); await gale(g, 'UUURRRRUUURUUUUURRUUULLLRRRDDDLLDDDDDLDDDLLULLLLLLUULUUUURRRURRRUUUUULLLDDDLLUUULLUUU'); await leave(g, 'sg_toybox', 'U'); assert((await g.flags()).sg_blocks_a);
  },
  async 'hill: under the furniture'(g) {
    await calm(g); await g.place('sg_floor', [16, 21], 'up'); await gale(g, 'UUUUUULUUULRDDDLDDDLLUUULLLUUULLLUULLLUUURRLLDDDRRRDDRRURRRRRRURRUUUULLLLULLUUU'); await leave(g, 'sg_hall', 'U'); const f = await g.flags(); assert(f.sg_floor_a && f.sg_floor_b); await g.place('sg_floor', [10, 2], 'up'); await gale(g, 'DDDLDDDDDRRRDRRDDRDDRDDDDDD'); await leave(g, 'sg_toybox', 'D');
  },
  async 'hill: small, and windy'(g) {
    await calm(g); await g.place('sg_hall', [4, 21], 'up'); await gale(g, 'UUUURRRRURRRRRRURRRUUURLDDDLLLDLLLLLLDLLULLULUUUUURUUURRRRUURRUUU'); await leave(g, 'sg_bed', 'U'); await g.place('sg_hall', [10, 2], 'up'); await gale(g, 'DDDRRDRRRDRRLDDDDDRDDDLLLDLLLLLLDLLLLDDDD'); await leave(g, 'sg_floor', 'D');
  },
  async 'hill: the box, the bed, and the boy'(g) {
    await calm(g, 'jackbox', 'underbed'); await ask(g, 'softly', 'soft_clem'); assert.equal((await errand(g, 'hush'))[0], 'shut', 'asked too early'); await g.ready({ chapter6_done: true }); assert.equal((await errand(g, 'hush'))[0], 'asking'); await ask(g, 'softly', 'soft_clem', 'How does one go in?', 'We will go in and see to it.'); assert.deepEqual(await errand(g, 'hush'), ['taken', 0, 0]);
    await g.ready({ sg_in: true }); await g.place('sg_toybox', [10, 6], 'up'); await g.p.keyboard.down('ArrowUp'); await g.p.waitForFunction(() => hollowlight.machine.current === 'DIALOGUE'); await g.p.keyboard.up('ArrowUp'); await boss(g); await g.idle(); assert((await g.flags()).jack_down);
    await g.place('sg_bed', [11, 11], 'up'); await g.p.keyboard.down('ArrowUp'); await g.p.waitForFunction(() => hollowlight.machine.current === 'DIALOGUE'); await g.p.keyboard.up('ArrowUp'); await boss(g); await g.idle(); assert((await g.flags()).under_down); const had = await g.flags();
    for (const [pick, end] of [['Light the moon by his bed.', 'light'], ['Sing to him.', 'song'], ['Look under the bed with him.', 'dark']]) { await g.p.evaluate(f => { hollowlight.party.game.flags = { ...f }; delete hollowlight.party.game.items.watch_lantern; }, had); await ask(g, 'sg_bed', 'sg_tump', pick); const f = await g.flags(); assert.equal(f.tump_end, end); assert(f.tump_night); await ask(g, 'sg_bed', 'sg_tump'); await ask(g, 'softly', 'soft_clem'); assert.equal(await owns(g, 'watch_lantern'), 1); }
    await ask(g, 'softly', 'soft_posy'); await ask(g, 'softly', 'soft_clem'); assert.equal((await errand(g, 'hush'))[0], 'done'); await g.shot('softly_after');
  },
  async 'a save from before the new world map'(g) {
    await g.start(); await g.idle(); await g.p.evaluate(() => { const h = hollowlight; h.party.saveGame(); const k = 'hollowlight.save', s = JSON.parse(localStorage[k]); s.version = 1; s.where = { map: 'world', at: [20, 28], facing: 'down' }; for (const f of ['ride', 'home', 'airship']) delete s[f]; localStorage[k] = JSON.stringify(s); });
    await g.start('#continue'); await g.idle(); const p = await g.at(); assert.deepEqual([p.map, p.x, p.y], ['world', ...await g.spot('wickhollow')]);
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
  const browser = await chromium.launch(), jobs = Object.entries(SCENARIOS).filter(j => new RegExp(process.env.ONLY || '.').test(j[0])); let failed = 0;
  const worker = async () => { for (let j; (j = jobs.shift());) { const [name, fn] = j, g = await player(browser, name), t = Date.now(); let err;
    try { await Promise.race([fn(g), new Promise((_, no) => setTimeout(() => no(new Error('timed out')), 50000))]); assert.equal(g.errors.length, 0, g.errors[0]); } catch (e) { err = e; failed++; }
    console.log(`${err ? 'FAIL' : 'ok  '} ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)${err ? '\n     ' + (g.errors[0] || err.stack) : ''}`); await g.context.close().catch(() => {}); } };
  await Promise.all(Array.from({ length: +process.env.WORKERS || 4 }, worker)); await browser.close(); process.exit(failed ? 1 : 0);
})();
