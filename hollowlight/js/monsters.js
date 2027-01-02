// Enemy sprites, stamped from the letter grids in js/art/creatures.js.
import { CREATURES } from './art/creatures.js';
import { Pixels, gridProblems, rows } from './art/grid.js';

/** Which 16x16 patch of each enemy shows its face in the turn order: x, y, and pixels skipped (1 = none). */
const FACES = { bedsheet: [32, 14, 2], chinadoll: [34, 22, 2], oldted: [40, 16, 2], toothling: [40, 20, 2], jackbox: [46, 16, 2], underbed: [48, 40, 2], gloop: [32, 1, 2], bat: [31, 16, 1], thorn: [34, 8, 2], wisp: [27, 20, 1], husk: [32, 5, 1], crag: [47, 26, 1], moth: [43, 17, 1], queen: [41, 17, 1], angler: [57, 24, 2], golem: [48, 18, 1], shade: [36, 15, 1], examiner: [27, 11, 2], sentinel: [41, 12, 1], lastpage: [37, 21, 1], hollow: [42, 20, 1], dusk: [26, 22, 2],
  mossjaw: [70, 43, 1], thistle: [58, 14, 1], tollman: [56, 52, 1], saltwidow: [58, 19, 1], kilnheart: [34, 38, 2], moonjaw: [62, 22, 1], nobody: [58, 19, 1], marshal: [58, 19, 1], draft: [50, 22, 2], verdigris: [56, 12, 2], glassqueen: [56, 18, 1], firstshadow: [38, 34, 2],
  ashhound: [70, 10, 1], urnmaw: [24, 32, 2], palecap: [36, 4, 1], weaver: [56, 30, 1], ribcrawler: [64, 16, 1], gravekite: [70, 11, 1], slagmaw: [49, 17, 2], scorchtail: [62, 46, 1], merelamprey: [42, 12, 2], graspling: [36, 42, 1], nightmare: [68, 9, 1], knell: [32, 12, 2],
  glassblower: [56, 8, 2], reflection: [72, 8, 2], seamstress: [58, 9, 1], undertow: [77, 12, 1], foreman: [41, 11, 1], chorister: [49, 8, 2], oldkeeper: [46, 15, 1], founder: [47, 22, 1], invigilator: [45, 20, 1], muster: [51, 18, 1], unbound: [49, 36, 1], snuffer: [44, 14, 1], wright: [44, 16, 1],
  deckhand: [44, 10, 1], lodger: [42, 18, 2], watchbelow: [57, 20, 1], heldsea: [78, 30, 1],
  drowner: [37, 18, 1], coinmaw: [22, 4, 2], emptycoat: [36, 20, 1], tentling: [52, 38, 1], tallyman: [34, 12, 1], wishing: [46, 34, 2], ferrycoat: [54, 20, 1], thefifth: [52, 18, 1],
  hivedrone: [22, 16, 1], waxman: [32, 16, 1], smoker: [44, 20, 1], winterqueen: [52, 12, 1], puppet: [30, 12, 1], clapper: [40, 20, 1], pantohorse: [14, 8, 1], prompter: [46, 62, 2],
  nobwren: [38, 12, 1], nobsable: [38, 12, 1], nobbram: [38, 14, 1], nobmaeve: [38, 12, 1], longguest: [84, 14, 2], lasthour: [48, 14, 2],
  holemother: [56, 16, 1], holder: [48, 30, 2], deadletter: [56, 14, 1] };
export const monsterNames = () => Object.keys(FACES);
/** Palette names an art entry offers, e.g. ['base', 'salt']. */
export const monsterColors = art => Object.keys(CREATURES[art]?.colors || {});
/** Rule check for every grid and palette, for validate(). */
export const creatureProblems = () => Object.entries(CREATURES).flatMap(([n, { grid, colors }]) => Object.entries(colors).flatMap(([p, pal]) => {
  const bad = gridProblems(`${n} (${p})`, grid, pal, { height: 120 }), w = rows(grid)[0].length;
  if (FACES[n] && (w < 64 || w > 128)) bad.push(`${n}: enemies must be 64 to 128 pixels wide`);
  return bad;
}));

const cache = {};
/** Any grid of creatures.js as a 1x canvas. */
export function creature(name, colors = 'base', white = false) {
  return cache[name + '/' + colors + (white ? '!' : '')] ||= (() => {
    const { grid, colors: sets } = CREATURES[name], r = rows(grid), pal = white ? Object.fromEntries(Object.keys(sets.base).map(k => [k, '#f8f8f8'])) : sets[colors];
    return new Pixels(r[0].length, r.length).stamp(grid, pal).done();
  })();
}
/** def is an enemies.json entry; "colors" picks a palette. White gives the hit-flash silhouette. */
export const monsterCanvas = ({ art, colors }, white = false) => creature(art, colors, white);
export function monsterIcon(def) {
  return cache[def.art + '/' + def.colors + '~'] ||= (() => {
    const [x, y, skip] = FACES[def.art], cv = document.createElement('canvas'); cv.width = cv.height = 16;
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(monsterCanvas(def), x, y, 16 * skip, 16 * skip, 0, 0, 16, 16); return cv;
  })();
}
