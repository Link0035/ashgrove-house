// Entry point: load data, register the states, start the loop.
import { State, machine, startLoop, stats, fade } from './engine.js';
import { initInput, pollInput, input } from './input.js';
import { unlockAudio, pauseAudio, songNames } from './audio.js';
import { db, loadData, validate } from './data.js';
import * as party from './party.js';
import { buildSprites, spriteProblems, drawActor } from './sprites.js';
import { tileNames, PROPS, BACKDROPS } from './tiles.js';
import { monsterNames, monsterColors, creatureProblems } from './monsters.js';
import { sceneryProblems } from './art/scenery.js';
import { birdProblems } from './vehicles.js';
import { PASSIVES, COMMANDS } from './mechanics.js';
import { overworld } from './overworld.js';
import { dialogue } from './dialogue.js';
import { battle } from './battle.js';
import { menu } from './menu.js';
import { tale } from './story.js';
import { gloomProblems } from './gloom.js';
import { shopState } from './shop.js';
import { flight } from './flight.js';
import { ending } from './ending.js';

const $ = id => document.getElementById(id);
const read = async path => { const r = await fetch(`data/${path}`); if (!r.ok) throw new Error(`data/${path}: HTTP ${r.status}`); try { return await r.json(); } catch (e) { throw new Error(`data/${path}: ${e.message}`); } };

machine.register(State.OVERWORLD, overworld);
machine.register(State.DIALOGUE, dialogue);
machine.register(State.BATTLE, battle);
machine.register(State.MENU, menu);
machine.register(State.SHOP, shopState);
machine.register(State.ENDING, ending);

function begin(useSave) {
  unlockAudio();
  if (!useSave || !party.loadGame()) party.newGame();
  $('title').hidden = true; document.activeElement?.blur(); input.clear();
  machine.change(State.OVERWORLD, party.game.where);
  startLoop(pollInput, () => {});
}
function paintTitle() {
  const c = $('heroes').getContext('2d');
  db.game.party.forEach((id, i) => drawActor(c, db.characters[id].sprite, 'down', 0, i * 24 + 4, 0));
}

try {
  await loadData(read);
  const problems = validate({ tiles: tileNames(), spriteProblems, passives: Object.keys(PASSIVES), commands: Object.keys(COMMANDS), monsters: monsterNames(), monsterColors, creatureProblems, birdProblems, sceneryProblems, props: PROPS, songs: songNames(), backdrops: BACKDROPS, glooms: gloomProblems() });
  if (problems.length) throw new Error(problems.join('\n'));
  buildSprites(db.sprites); paintTitle(); initInput($('pad'));
  $('new').onclick = () => begin(false); $('continue').onclick = () => begin(true);
  $('continue').hidden = !party.hasSave(); $('new').disabled = false; $('new').textContent = 'New game';
  ($('continue').hidden ? $('new') : $('continue')).focus();
  document.addEventListener('visibilitychange', () => { pauseAudio(document.hidden); input.clear(); });
} catch (e) {
  $('error').hidden = false; $('error').textContent = location.protocol === 'file:' ? 'Open this folder through a web server, for example: npx serve' : e.message; console.error(e);
}
// Console access for debugging, and what the tests drive.
window.hollowlight = { State, machine, stats, fade, party, db, overworld, dialogue, battle, flight, menu, shop: shopState, tale, ending };
