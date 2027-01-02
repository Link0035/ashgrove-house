// Extra palettes for the seven regular enemies: tools/draw-monsters.mjs adds them to js/art/creatures.js.
// A recipe names a ramp for the body (a-e), the second material (f-i) and the accent (l-o), then a glow colour (q, p).
// Every letter keeps the brightness it has in the base palette, so the shading of the drawing survives.
// Ramps run from a cool dark to a warm light, like the hand-made palettes.
const RAMPS = Object.fromEntries(Object.entries({
  ember: '481040 981838 e04028 f89038 f8f0a0', rose: '401050 982060 d85080 f0a0a8 f8e8d0', plum: '281048 582078 9048a8 c890c8 f0e0e8', violet: '201450 4830a0 7868d8 b0a8f0 f0e8f8',
  navy: '101848 203880 3868b8 78a8d8 d8e8e8', sea: '102050 185878 289898 70c8a8 e0f0c8', ice: '203060 4078a8 78b8d8 b8e0e8 f8f8f0', snow: '404070 7888b0 a8b8d0 d8e0e8 f8f8f8',
  moss: '182848 305848 589040 a8c050 f0f0a8', leaf: '103048 187050 38a848 98d858 f0f8b0', olive: '282840 585840 909040 c8c060 f0f0b8', gold: '482038 985028 d89828 f0d050 f8f8c0',
  straw: '403048 887050 c0a058 e0d080 f8f8d0', rust: '381840 804038 b86838 e0a060 f8e0b0', brown: '301838 684038 a07048 d0a878 f0e0b8', bone: '403048 807078 b8a898 e0d8b8 f8f8e0',
  stone: '282848 585870 888898 b8b8b8 e8e8d8', slate: '182040 384868 607890 98b0b8 e0e8e0', ash: '302840 605868 908890 c0b8b0 f0e8d8', ink: '181038 302858 504880 8880b0 d0c8e0',
  night: '181038 282060 484898 8898d0 e0f0f0', blood: '300838 701038 b02038 e07058 f8d0a0', copper: '302048 785050 c07850 e8b078 f8e8c0', verdigris: '182848 306068 58a088 a0d0a8 f0f0d0',
}).map(([n, s]) => [n, s.split(' ').map(rgb)]));
function rgb(h) { return [0, 2, 4].map(i => parseInt(h.replace('#', '').slice(i, i + 2), 16)); }
const light = c => c[0] * .3 + c[1] * .59 + c[2] * .11, hex = c => '#' + c.map(v => (Math.min(248, Math.max(8, Math.round(v / 8) * 8))).toString(16).padStart(2, '0')).join('');
function at(ramp, l) {
  const r = RAMPS[ramp]; if (!r) throw Error(`no ramp "${ramp}"`);
  if (l <= light(r[0])) return r[0]; const i = r.findIndex(c => light(c) >= l); if (i < 0) return r.at(-1);
  const t = (l - light(r[i - 1])) / (light(r[i]) - light(r[i - 1])); return r[i].map((v, k) => r[i - 1][k] + (v - r[i - 1][k]) * t);
}
const RECIPES = {
  angler: { wrong: 'ink blood gold f84838' }, golem: { unpaid: 'moss verdigris rust f8e070' }, hivedrone: { field: 'leaf bone rust f8f0a0', nurse: 'rose ice violet f8f8f0', winter: 'snow ice navy 90f0f8' }, waxman: { tallow: 'bone moss ember f8d860', black: 'night ink blood f84848' },
  puppet: { road: 'brown leaf rust f8e070', court: 'bone blood gold f8f8c0', dead: 'slate night verdigris 80f8d0' }, clapper: { gallery: 'moss violet straw f8f8d0', ghost: 'ice night snow 90f8f8' },
  lastpage: { tomorrow: 'slate copper verdigris 70f0e0' }, oldkeeper: { buried: 'moss bone gold f8a838' }, ribcrawler: { nameless: 'ink blood bone f84848' },
  gloop: { honey: 'straw rust gold f8f8d0', paint: 'rose snow blood f8f0a0', brine: 'sea bone rust f8e070', weir: 'olive straw brown f8f8d0', kiln: 'copper ice gold f8f8d0', soot: 'slate ember rust f89038', moss: 'moss brown olive f8f8a0', ink: 'violet sea navy 70f8e0', ash: 'brown ash blood f8d040', molten: 'ember slate gold f8f8a0', glass: 'verdigris snow plum f870a0', sleet: 'navy snow ice f8f8f0', vow: 'gold stone blood f84848', blot: 'bone ink navy f86040', dusk: 'rose night plum f8d868', last: 'blood night ink f8f8f0' },
  bat: { ticket: 'blood straw gold f8f8d0', brine: 'sea bone rust f8e070', weir: 'straw snow brown f86048', kiln: 'verdigris copper sea f8a040', ember: 'ember brown blood f8f070', fern: 'leaf brown olive f8d040', beacon: 'straw navy rust f86048', smoke: 'stone ash ember f8b038', forge: 'gold rust ember f8f080', quill: 'bone plum violet 70e8f0', snow: 'ice snow ice f85878', belfry: 'verdigris olive brown f8e070', page: 'rose bone ink 98f0c0', even: 'violet ink plum f8c048', midnight: 'night blood ink f84040' },
  thorn: { clover: 'rose leaf olive f8f0a0', garland: 'gold blood leaf f8f8d0', brine: 'sea rust bone f8d870', weir: 'verdigris straw brown f8d870', kiln: 'ice copper verdigris f8a040', cave: 'brown olive ember f8a040', holly: 'blood leaf rose f8f090', kelp: 'sea olive plum f89860', coal: 'stone ember ember f8a030', wire: 'ember slate blood 70e8f8', ink: 'plum ink violet f8d850', ice: 'ice navy violet f8f8f0', iron: 'slate blood blood f86040', spine: 'gold plum brown 80f0c8', night: 'violet night rose f8d870', end: 'blood ink night f8f8f0' },
  drowner: { brine: 'sea navy verdigris f8f8f0', bride: 'snow ink bone f8a0a0', ashen: 'ash blood slate f86050' },
  coinmaw: { silver: 'slate violet ice f8f8f8', gilt: 'gold blood rust f8f8c0', penny: 'copper rust verdigris' },
  emptycoat: { navy: 'navy slate blood f8d870', grey: 'ash ink stone f8a050', black: 'ink blood violet f87070' },
  tentling: { moss: 'moss plum brown b0f8d0', bonecloth: 'bone blood slate f87858', night: 'night violet ink 98e0f8' },
  bedsheet: { washday: 'straw leaf brown f8f8d0', midnight: 'night blood ink 98e0f8' },
  chinadoll: { meadow: 'bone leaf brown f8f0a0', faceless: 'snow ink slate f86050' },
  oldted: { straw: 'straw rust olive f8f8c0', unpicked: 'slate blood bone 90f0e8' },
  toothling: { milk: 'snow rose violet f8f0a0', wisdom: 'gold plum verdigris f8f8f0' },
  tallyman: { chalk: 'snow navy slate 98e0f8', ember: 'rust gold blood f8e080' },
  wisp: { lime: 'leaf gold verdigris', brine: 'sea ice ink', weir: 'moss sea verdigris', kiln: 'copper sea ice f8f8f0', wick: 'straw brown rust', glade: 'leaf brown moss', sea: 'sea slate navy', spark: 'gold ash rust', weld: 'ice rust ice', seal: 'rose plum violet', frost: 'snow ice navy', grave: 'moss ink ash', reading: 'verdigris copper brown', dead: 'blood night ink' },
  husk: { stage: 'ink slate rust f8d868', weir: 'bone straw ash f86048', kiln: 'copper verdigris ice f8b040', straw: 'straw brown rust f8f0a0', bark: 'brown moss leaf f8d850', drowned: 'verdigris slate sea f8b060', keeper: 'navy gold rust f8f0a0', iron: 'stone copper ember f8d040', proctor: 'plum bone blood 80f0e0', drift: 'snow ice navy f87060', oathless: 'slate blood violet f84848', hush: 'bone violet plum f8d060', lampless: 'ink ash blood e0f8f8' },
  crag: { comb: 'gold brown rust f8f0a0', brine: 'sea bone rust f8e8c0', weir: 'bone stone brown', kiln: 'verdigris rust gold f8e080', pebble: 'ash straw rose', moss: 'olive leaf gold', reef: 'rose sea gold', shell: 'verdigris rose gold', ridge: 'copper olive ember', marble: 'snow rose gold', glacier: 'ice navy snow', tomb: 'stone moss violet', shelf: 'rust blood straw', stair: 'violet navy rose', hollow: 'blood night ink' },
  moth: { tallow: 'bone rust moss f89040', curtain: 'rose blood gold f8f0a0', weir: 'blood straw navy f8f0a0', kiln: 'ice copper verdigris f8b040', candle: 'straw ember gold f86040', leaf: 'moss brown leaf f8f0a0', spray: 'ice brown sea f8f8c0', lamp: 'gold slate ember f8f8d0', dust: 'brown stone rust f8c040', bellow: 'ember stone gold f8f080', silk: 'rose bone plum 80f0e0', hoar: 'ice snow navy f8f8f0', shroud: 'ink verdigris blood 98f0c0', book: 'bone blood violet f8c848', eclipse: 'ink blood gold f84040' },
};
/** All recoloured palettes of one enemy, by name. */
export function recolours(art, base) {
  return Object.fromEntries(Object.entries(RECIPES[art] || {}).map(([name, recipe]) => {
    const [body, second, accent, glow] = recipe.split(' ');
    return [name, Object.fromEntries(Object.entries(base).map(([l, c]) => [l, l === 'k' ? c : 'abcde'.includes(l) ? hex(at(body, light(rgb(c)))) : 'fghi'.includes(l) ? hex(at(second, light(rgb(c)))) : 'lmn'.includes(l) ? hex(at(accent, light(rgb(c)))) : l === 'q' && glow ? '#' + glow : c]))];
  }));
}
