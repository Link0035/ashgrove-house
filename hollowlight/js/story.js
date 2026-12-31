// The main story as a list of chapters (data/story.json). A chapter is over once its "done" flag is set.
import { db } from './data.js';
import { game } from './party.js';

export const chapters = () => db.story.chapters;
/** The first unfinished chapter, or null when the story is over. */
export const chapter = () => chapters().find(c => !game.flags[c.done]) || null;
export const worldMap = () => Object.values(db.maps).find(m => m.overworld);
/** Places to mark on the world map: visited ones, plus wherever the current chapter leads. */
const COMPASS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
/** Replace "{way:wickhollow:fernreach}" with the real direction on the map, so people never point the wrong way. */
export const withDirections = s => s.replace(/\{way:(\w+):(\w+)\}/g, (_, from, to) => {
  const [a, b] = [from, to].map(id => worldMap().places.find(p => p.id === id).at);
  return COMPASS[Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / Math.PI * 4 + 8) % 8];
});
export function knownPlaces() {
  const goals = chapter()?.places || [];
  return worldMap().places.filter(p => game.flags[`seen_${p.id}`] || goals.includes(p.id)).map(p => ({ ...p, goal: goals.includes(p.id) }));
}
