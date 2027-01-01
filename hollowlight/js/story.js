// The main story as a list of chapters (data/story.json). A chapter is over once its "done" flag is set.
import { db } from './data.js';
import { game, check } from './party.js';

export const chapters = () => db.story.chapters;
/** The first unfinished chapter, or null when the story is over. A chapter added later names the flag ("passed") of older saves that are already beyond it. */
export const chapter = () => chapters().find(c => !game.flags[c.done] && !game.flags[c.passed]) || null;
/** Where one hero's own tale stands: { title, n: steps done, of, step: the next one or null, open: can it be done yet }. */
export function tale(id) {
  const t = db.tales[id], over = s => s.done.every(f => game.flags[f]), i = t.steps.findIndex(s => !over(s)), step = i < 0 ? null : t.steps[i];
  return { title: t.title, n: i < 0 ? t.steps.length : i, of: t.steps.length, step, open: !!step && check(step.if) };
}
/**
 * Where a side story (data/errands.json) stands. state: 'shut' (nobody asks yet), 'asking', 'taken' or 'done'.
 * For a step with several flags, or something to hunt, `count` is how far along it is, out of `need`.
 */
export function errand(id) {
  const e = db.errands[id], over = s => s.done.every(f => game.flags[f]), i = e.steps.findIndex(s => !over(s)), step = e.steps[i] || null, taken = !!game.flags[e.took];
  const marks = !step ? [] : step.places.length === 1 ? step.places : step.places.filter((p, k) => !game.flags[step.done[k]]);
  return { id, title: e.title, state: taken ? step ? 'taken' : 'done' : check(e.if) ? 'asking' : 'shut', step, marks, n: step ? i : e.steps.length, of: e.steps.length,
    count: step?.slay ? game.flags[`${id}_slain`] || 0 : step ? step.done.filter(f => game.flags[f]).length : 0, need: step?.slay?.count || step?.done.length || 0 };
}
export const errands = () => Object.keys(db.errands).map(errand);
/** After a won battle: count what somebody asked to have fewer of. Returns lines to show. */
export function tally(arts) {
  return errands().filter(e => e.state === 'taken' && e.step.slay).flatMap(({ id, step, title }) => {
    const n = arts.filter(a => a === step.slay.art).length, key = `${id}_slain`; if (!n) return [];
    const have = game.flags[key] = Math.min(step.slay.count, (game.flags[key] || 0) + n);
    if (have < step.slay.count) return [`${title}: ${have} of ${step.slay.count}.`]; step.done.forEach(f => { game.flags[f] = true; }); game.flags[key] = 0; return [`${title}: that is all of them.`];
  });
}
export const worldMap = () => Object.values(db.maps).find(m => m.overworld);
const COMPASS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
/** Replace "{way:wickhollow:fernreach}" with the real direction on the map, so people never point the wrong way. */
export const withDirections = s => s.replace(/\{way:(\w+):(\w+)\}/g, (_, from, to) => {
  const [a, b] = [from, to].map(id => worldMap().places.find(p => p.id === id).at);
  return COMPASS[Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / Math.PI * 4 + 8) % 8];
});
/** Where the party is on the world map; indoors, the place it went in at. */
export const whereabouts = () => game.where.map === worldMap().id ? game.where.at : game.spot || worldMap().places.find(p => p.id === game.where.map)?.at || null;
/** Places to mark on the world map: visited ones, plus wherever the current chapter leads. */
export function knownPlaces() {
  const goals = [...chapter()?.places || [], ...game.party.map(h => tale(h.id)).filter(t => t.step && t.open).map(t => t.step.place)];
  const chores = errands().filter(e => e.state === 'taken').flatMap(e => e.marks);
  const dark = (worldMap().glooms || []).filter(g => game.flags[`seen_${g.id}`]).map(g => ({ id: g.id, name: g.name, at: g.at, goal: false, gloom: true }));
  return worldMap().places.filter(p => game.flags[`seen_${p.id}`] || goals.includes(p.id) || chores.includes(p.id)).map(p => ({ ...p, goal: goals.includes(p.id), chore: chores.includes(p.id) })).concat(dark);
}
