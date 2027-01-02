# Part of build.py: battle art as tiles, and heroes, gear, magic, shops and enemies as C tables (build/gen.h).
CH, EQ, IT, AB, EN, SH = (data(n) for n in ('characters', 'equipment', 'items', 'abilities', 'enemies', 'shops')); 
for t in (IT, AB, EQ, CH):
    for v in t.values():
        if isinstance(v, dict) and v.get('desc'):
            for a, b in SHIP['keys']: v['desc'] = v['desc'].replace(a, b)
PARTY = list(CH)[1:] if '$schema' in CH else list(CH); H = [f'#define SND_{k} {v}' for k, v in sound_no.items()] + [f'#define SONG_{k} {v}' for k, v in song_no.items()]
K = ('id', 'level', 'item', 'chance'); STAT = ['hp', 'mp', 'str', 'mag', 'def', 'res', 'spd']; ELEMENT = ['none', 'fire', 'ice', 'light']; FX = ['slash', 'hurt', 'fire', 'ice', 'light', 'heal', 'guard', 'dust']
TARGET = ['enemy', 'enemies', 'ally', 'allies', 'self', 'fallen']; SCHOOL = ['', 'black', 'white', 'blade']; cs = lambda s: json.dumps(s) if s else '0'; far = lambda a: f'{{0x{int(a[1:], 16) & 65535:04x}, {int(a[1:], 16) >> 16}}}'
mask = lambda l: sum(1 << ELEMENT.index(e) for e in l or [] if e in ELEMENT)
def effect(e):
    t = e['type']
    if t == 'damage': return f'{{1, {e["power"]}, {int(e["stat"] == "mag")}, {ELEMENT.index(e.get("element") or "none")}}}'
    if t == 'status': return f'{{2, {["poison", "guard", "cover", "oath"].index(e["status"])}, {e.get("turns", 1)}, {min(255, round(e.get("chance", 1) * 256))}}}'
    if t in ('delay', 'hasten'): return f'{{{3 if t == "delay" else 4}, {round(e["amount"] * 20)}, 0, 0}}'
    if t == 'cure': return '{5, 0, 0, 0}'
    if t == 'heal': return f'{{6, {e["amount"] & 255}, {e["amount"] >> 8}, 0}}' if 'amount' in e else f'{{7, {e["power"]}, 0, 0}}'
    if t == 'restore_mp': return f'{{8, {e["amount"] & 255}, {e["amount"] >> 8}, 0}}'
    return f'{{9, {round(e["ratio"] * 100)}, 0, 0}}'
def act(a): fx = a['effects']; assert len(fx) <= 2, a; return f'{{{cs(a["name"])}, {cs(a.get("desc"))}, {cs(a.get("tell"))}, {TARGET.index(a["target"])}, {FX.index(a["fx"])}, {round(a.get("delay", 1) * 10)}, {a.get("mp", 0)}, {SCHOOL.index(a.get("school", ""))}, {len(fx)}, {{{", ".join(map(effect, fx))}}}}}'

# goods and magic
spells = list(dict.fromkeys(OLD['spells'] + [a['id'] for p in PARTY for a in CH[p]['abilities']] + [s for n in shops if SH[n]['kind'] == 'magic' for s in SH[n]['stock']])); assert len(spells) <= 48
for n in shops:
    if SH[n]['kind'] != 'magic': [item(g) for l in [SH[n]] + SH[n].get('later', []) for g in l['stock']]
for p in PARTY: [item(g) for g in CH[p]['equipment'].values() if g]
for n in foes: [item(d['item']) for d in EN[n].get('drops', [])]
who = lambda l: sum(1 << PARTY.index(p) for p in l or []); uses = [n for n in items if IT.get(n, {}).get('effects')]
H.append(f'#define SPELLS {len(spells)}\nconst Act spells[] = {{\n' + ',\n'.join(act(AB[s]) for s in spells) + '};\nconst unsigned char spellFor[] = {' + ', '.join(str(who(AB[s].get('for'))) for s in spells) + '};\nconst unsigned spellPrice[] = {' + ', '.join(str(AB[s].get('price', 0)) for s in spells) + '};')
H.append('const Act uses[] = {\n' + ',\n'.join(act(IT[n]) for n in uses) + '};')
def thing(n):
    g = IT.get(n) or EQ[n]; kind = 1 if n in uses else 0 if n in IT else 2 + ['weapon', 'armor', 'accessory'].index(g['slot']); st = g.get('stats', {})
    d = cs(g["desc"]); return f'{{{cs(g["name"])}, {d if kind == 1 else "ONLY_MENU(" + d + ")"}, {kind}, {who(g.get("for"))}, {g.get("price", 0)}, {uses.index(n) if n in uses else 0}, {{{", ".join(str(st.get(s, 0)) for s in STAT)}}}, {ELEMENT.index(g.get("element", "none"))}, {mask(g.get("resist"))}, {int("poison" in g.get("immune", []))}}}'
H.append('#ifdef BATTLE\n#define ONLY_MENU(s) 0\n#else\n#define ONLY_MENU(s) s\n#endif'); things_at = len(H); H.append('')

# heroes
H.append('const HeroDef heroes[] = {\n' + ',\n'.join(f'{{{cs(CH[p]["name"])}, ONLY_MENU({cs(CH[p]["class"])}), {{{", ".join(str(round(CH[p]["base"][s] * 10)) for s in STAT)}}}, {{{", ".join(str(round(CH[p]["growth"][s] * 10)) for s in STAT)}}}, {{{", ".join(str(item(g)) if g else "255" for g in CH[p]["equipment"].values())}}}, {{{", ".join(f"{spells.index(a[K[0]])}, {a[K[1]]}" for a in CH[p]["abilities"])}, 255}}, {cs(CH[p]["command"]["name"])}, {cs(CH[p]["command"]["desc"])}, ONLY_MENU({cs(CH[p]["story"])})}}' for p in PARTY).replace('""', '0') + '};')
PATHS = {'sable': ('chair', 'free'), 'bram': ('post', 'gate'), 'maeve': ('torn', 'shared')}; tales_ = data('tales'); told = lambda who, k: [CH[who]['command'][k] if k != 'story' else CH[who]['story']] + [tales_[who]['paths'][p]['command'][k] if k != 'story' else tales_[who]['paths'][p]['story'] for p in PATHS[who]]
pick_ = lambda k: '{' + ', '.join('{' + ', '.join(map(cs, told(w, k))) + '}' for w in PATHS) + '}'
H.append('const unsigned wayFlag[] = {' + ', '.join(str(flag(f'{w}_path')) for w in PATHS) + '};\nconst unsigned char wayValue[][2] = {' + ', '.join('{' + ', '.join(str(value(v)) for v in PATHS[w]) + '}' for w in PATHS) + f'}};\nconst char *const wayCmd[][3] = {pick_("name")};\nconst char *const wayDesc[][3] = {pick_("desc")};\n#ifdef MENU\nconst char *const wayStory[][3] = {pick_("story")};\n#endif\n#ifdef BATTLE\n#define HOLD_TURNS {HOLD["turns"]}\n#define HOLD_LABEL {cs(HOLD["label"] + " ")}\n#define HOLD_END {cs(HOLD["end"])}\n#define DOOM_LINES {DOOM["lines"]}\n#define DOOM_END {cs(DOOM["end"])}\n#endif')
H.append('const unsigned expFor[] = {0, ' + ', '.join(f'{round(18 * l ** 1.7)}u' for l in range(1, 100)) + '};')
H[things_at] = f'#define THINGS {len(items)}\nconst Thing things[] = {{\n' + ',\n'.join(thing(n) for n in items) + '};'

# the map page
local_ = lambda at: ((at[0] - X['world']['at'][0]) % 512, at[1] - X['world']['at'][1]); spot = lambda at: (lambda x, y: f'{x * 3 // 4 if x < 256 and y < 256 else 255}, {y * 3 // 4 if y < 256 else 255}, {x * 3 // 8}, {24 + y * 3 // 8}')(*local_(at)); been = SHIP['been']
H.append('#ifdef MENU\nconst Place places[] = {' + ', '.join([f'{{{cs(s["name"])}, {spot(s["at"])}, {flag("seen_" + s["id"])}, {flag(been[s["id"]]) if s["id"] in been else 0}, {sum(1 << k for k, c in enumerate(X["chapters"]) if s["id"] in c["places"])}, 0}}' for s in SPOTS] + [f'{{{cs(g["name"])}, {spot(g["at"])}, {flag("seen_" + g["id"])}, 0, 0, 1}}' for g in X['glooms'] if 'seen_' + g['id'] in flags]) + f'}};\n#define PLACES (sizeof places / sizeof *places)\n#define WORLD {ids["world"]}\nconst unsigned char here[] = {{255, ' + ', '.join(str(SPOTS.index(inside[n])) if n in inside else '255' for n in by_id) + '};')
def map_page(name, url, top):
    """A picture 192 wide for the map page, `top` rows of sea above and below."""
    global PALS
    im = image(url)[..., :3]; im = np.concatenate([np.tile(im[:1], (top, 1, 1)), im, np.tile(im[-1:], (top, 1, 1))]); pic = reduce([to15(im)], 15)[0]; u_, inv, n_ = np.unique(pic.reshape(24, 8, 24, 8).swapaxes(1, 2).reshape(-1, 64), axis=0, return_inverse=True, return_counts=True)
    pic = u_[thin(u_, n_, 380)[inv.reshape(-1)]].reshape(24, 24, 8, 8).swapaxes(1, 2).reshape(192, 192); PALS = 1; t_, cg, mp = backgrounds(name, [pic]); PALS = 7; assert len(t_) <= 384 * 32, 'the map page has too many pieces'
    return f'{{{far(put(t_))}, {far(put(screen(mp[0] + 0x400)[:1024].tobytes()))}, {far(put(cg[:32]))}, {len(t_)}u}}'
H.append(f'const MapPic mapPics[] = {{{map_page("map page", X["mapPicture"], 0)}, {map_page("map of the world", X["worldPicture"], 24)}}};\n#endif')

# shops and the story so far
H.append('#ifdef MENU')
for k, n in enumerate(shops): s = SH[n]; rows = [(g, 0) for g in s['stock']] + [(g, flag(next(iter(l['if'])))) for l in s.get('later', []) if possible(l['if']) for g in l['stock']]; H.append(f'const unsigned stock{k}[] = {{' + ', '.join(f'{spells.index(g) if s["kind"] == "magic" else items[g]}, {f}' for g, f in rows) + ', 255};')
H.append('const Shop shops[] = {' + ', '.join(f'{{{cs(SH[n]["name"])}, {int(SH[n]["kind"] == "magic")}, stock{k}}}' for k, n in enumerate(shops)) + '};')
H.append(f'#define F_DONE {flag("chapter1_done")}\n#define F_EMBER {flag("chest_ember")}\n#define F_STRIDER {flag("has_strider")}\n#define F_FOUND {flag("biscuit_found")}\n#define F_LIGHT {flag("chapter3_done")}\n#define F_UNDERTOW {flag("undertow_down")}\n#define F_MILL {flag("mill_done")}\n#define F_SHIP {flag("has_airship")}\n#define F_GOLEM {flag("golem_down")}\n#define F_COIL {flag("chest_coil")}\n#define F_CONCLAVE {flag("chapter5_done")}\n#define F_INVIG {flag("invigilator_down")}\n#define F_OATH {flag("chapter6_done")}\n#define F_BEACON {flag("beacon_laid")}\n#define F_LIBRARY {flag("chapter7_done")}\n#define F_UNBOUND {flag("unbound_down")}\n#define F_BOOKS {{{flag("bk_wren_shut")}, {flag("bk_sable_shut")}, {flag("bk_bram_shut")}}}\nconst char *const chapter[] = {{' + ', '.join(f'{cs(c["title"])}, {cs(c["goal"])}' for c in X['chapters']) + '};\n#endif')

# ---- art ----
def bytes_of(cols): return b''.join(int(v).to_bytes(2, 'little') for v in [0] + cols + [0] * (15 - len(cols)))
def art(pics, name, most=15):
    """Pictures sharing one palette -> index arrays and the palette."""
    ls = [np.where(p[..., 3] > 127, to15(p[..., :3]), -1) for p in pics]; cols = lambda ls: sorted(set(int(v) for l in ls for v in np.unique(l) if v >= 0))
    if len(cols(ls)) > most: print(f'  {name}: {len(cols(ls))} colours brought down to {most}'); ls = reduce(ls, most)
    c = cols(ls); return [np.where(l < 0, 0, np.searchsorted(c, np.maximum(l, 0)) + 1) for l in ls], c
def tiles_of(a): return b''.join(planar(a[y:y + 8, x:x + 8]) for y in range(0, a.shape[0], 8) for x in range(0, a.shape[1], 8))
def pad(p, w, h): q = np.zeros((h, w, 4), int); q[h - p.shape[0]:, (w - p.shape[1]) // 2:(w - p.shape[1]) // 2 + p.shape[1]] = p; return q
F = X['battle']; H.append('#ifdef BATTLE\nconst HeroArt heroArt[] = {')
for h, p in zip(F['heroes'], PARTY):
    (sheet, face), cols = art([image(h['cells']), image(h['face'])], p); masks = [sum(1 << r * 4 + c for r in range(3) for c in range(4) if sheet[r * 16:r * 16 + 16, k * 64 + c * 16:k * 64 + c * 16 + 16].any()) for k in range(6)]
    H.append(f'{{{{{", ".join(far(put(tiles_of(sheet[:, k * 64:k * 64 + 64]))) for k in range(6))}}}, {{{", ".join(map(str, masks))}}}, {far(put(tiles_of(face)))}, {far(put(bytes_of(cols)))}}},')
H.append('};'); scenes = []; PALS = 3
for n, u in F['scenes'].items():
    im = to15(image(u)[:152, :, :3]); im[:24] = -1; im = np.concatenate([im, np.full((72, 256), -1)]); t, cg, mp = backgrounds(n, [im]); mp = mp[0]; mp = np.where(mp, mp + 0x400, 0); scenes.append(f'{{{len(t)}, {far(put(t))}, {far(put(cg[:96]))}, {far(put(mp.astype("<u2").tobytes()))}}}'); assert len(t) <= 720 * 32
PALS = 7; H.append('const Scene scenes[] = {' + ', '.join(scenes) + '};')

# Every enemy is a parcel of its own in the data banks, copied to RAM when it turns up. Pointers inside are counted from the start of the parcel, plus 1.
import struct
nums = lambda s: [int(n) for n in re.findall(r'-?\d+', s)]
farb = lambda a: struct.pack('<HB', int(a[1:], 16) & 65535, int(a[1:], 16) >> 16); packs = []
for n in foes:
    e = EN[n]; a = F['foes'][n]; w, h = (a['w'] + 7) // 8 * 8, (a['h'] + 7) // 8 * 8; (pic, icon), cols = art([pad(image(a['art']), w, h), image(a['icon'])], n); st = e['stats']; ph = e.get('phases', [])
    al = e['actions'] + [x for p in ph for x in p['actions']]; weights = [x.get('weight', 1) for x in al]; words, at = b'', 36 + 20 * len(ph) + 20 * len(al) + len(al)
    def put_word(s):
        global words
        if not s: return 0
        o = at + len(words) + 1; words += s.encode('ascii') + b'\0'; return o
    strong = max(st['str'], st['mag']) > 255; five = lambda s: bytes(s[k] // 2 if strong and k in ('str', 'mag') else s[k] for k in STAT[2:]); assert not (strong and ph); dr = [v for d in e.get('drops', [])[:2] for v in (item(d['item']), min(255, round(d['chance'] * 256)))]; dr += [255, 0] * ((4 - len(dr)) // 2)
    o = struct.pack('<HH5sHH6B', put_word(e['name']), min(65535, st['hp']), five(st), e['exp'], e['gold'], mask(e['weak']), mask(e['resist']), int('poison' in (e.get('immune') or [])), int(bool(e.get('boss'))), w // 8, h // 8)
    o += farb(put(tiles_of(pic))) + farb(put(tiles_of(icon))) + farb(put(bytes_of(cols))) + bytes([int(strong) + 2 * bool(e.get('studies')), len(e['actions']), len(al), len(ph)]) + bytes(dr); first = len(e['actions']); assert len(o) == 36
    for p in ph:
        pa = p.get('pattern') or list(range(len(p['actions']))); assert len(pa) <= 8
        o += struct.pack('<BH5s4B', round(p['until'] * 100), put_word(p.get('message')), five({**st, **p.get('stats', {})}), mask(p.get('weak', e['weak'])), mask(p.get('resist', e['resist'])), first, len(pa)) + bytes(pa + [0] * (8 - len(pa))); first += len(p['actions'])
    for x in al:
        fx = x['effects']; assert len(fx) <= 2; f4 = sum([nums(effect(f)) for f in fx], []); o += struct.pack('<HHH6B', put_word(x['name']), 0, put_word(x.get('tell')), TARGET.index(x['target']), FX.index(x['fx']), round(x.get('delay', 1) * 10), int(bool(x.get('breakable'))), 0, len(fx)) + bytes(f4 + [0] * (8 - len(f4)))
    o += bytes(weights) + words; assert len(o) <= 700, (n, len(o)); packs.append(f'{{{far(put(o))}, {len(o)}}}')
H.append('const Pack packs[] = {' + ', '.join(packs) + '};\n#endif')

# small things drawn as sprites: 128 tiles, kept in video memory all the time
sheet = np.zeros((64, 128, 4), int); place = {}; used = [0] * 7
def sit(name, p):
    w = (p.shape[1] + 7) // 8
    y = next(r for r in range(7) if used[r] + w <= 16); x = used[y]; sheet[y * 8:y * 8 + 8, x * 8:x * 8 + p.shape[1]] = p[:8]; place[name] = y * 16 + x + 384; used[y] += w
ui = image(F['ui']); sit('hand', ui[0:8, 0:16])
for j, n in enumerate(('white', 'green', 'blue', 'purple')): sit('digits_' + n, np.concatenate([ui[16 + j * 16:24 + j * 16, i * 8:i * 8 + 8] for i in range(8)], 1)); sit('digits2_' + n, np.concatenate([ui[16 + j * 16:24 + j * 16, i * 8:i * 8 + 8] for i in (8, 9)], 1))
def dot(c): d = np.zeros((8, 8, 4), int); d[0:7, 0:7] = (24, 24, 40, 255); d[1:6, 1:6] = [int(c[j:j + 2], 16) for j in (1, 3, 5)] + [255]; return d
for n, c in (('known', '#f8f8f8'), ('next', '#f8d860'), ('you', '#58a0f8'), ('gloom', '#c890f0')): sit('dot_' + n, dot(c))
for n, u, w in F['words']: sit('w_' + n, image(u)[:8, :w * 8])
H += [f'#define T_W_{k.upper()}_LEN {next(w for n, u, w in F["words"] if n == k)}' for k in ('known', 'lines')]
(small,), cols = art([sheet], 'small things', 11); uipal = [0] + cols + [0] * (15 - len(cols))
SPARKS = ['...1.......1......121....11211111121.....121......1.......1.....', '................................111....121.....111..............', '...3.......32.....332....3322...32113..321113..21112....211.....', '........................3.......32.....312.....211......1.......',
    '......11.....111....111....113....113....113....111.....11......', '11......111......111......311......311......311......111......11', '..3333...32222.332...2332......32......32......332...2.332222...', '1.......2.......................................................']
for k, s in enumerate(SPARKS): s = (s + '.' * 64)[:64]; g = np.array([[0 if c == '.' else 12 + int(c) for c in s[y * 8:y * 8 + 8]] for y in range(8)]); place[f'spark{k}'] = 384 + 112 + k; small[(112 + k) // 16 * 8:(112 + k) // 16 * 8 + 8, (112 + k) % 16 * 8:(112 + k) % 16 * 8 + 8] = g
gen.append(f'uitiles = {put(tiles_of(small))}\nuipal = {put(b"".join(int(v).to_bytes(2, "little") for v in uipal))}')
PART = dict(slash=['#ffffff', '#f8a0a0', '#d05050'], hurt=['#ffffff', '#f8a0a0', '#d05050'], fire=['#f8f0a0', '#f8a030', '#e04818'], ice=['#f8f8f8', '#a0f0f8', '#48a0e0'], light=['#ffffff', '#f8f0a0', '#f8d060'], heal=['#f8f8f8', '#a0f8b0', '#48c868'], guard=['#f8f8f8', '#a0c0f8', '#6090e0'], dust=['#e0c8f8', '#a880c8', '#685088'])
hexcol = lambda c: int(to15(np.array([int(c[j:j + 2], 16) for j in (1, 3, 5)])))
H.append('const unsigned fxCols[] = {' + ', '.join(f'{hexcol(c)}u' for f in FX for c in PART[f]) + '};')
H += [f'#define T_{n.upper()} {t & 511}' for n, t in place.items()]
open(f'{B}/gen.h', 'w').write('\n'.join(H) + '\n')

# text colours and the blue gradients for the full-screen layouts, as HDMA tables for six palettes
gen.append('textpals: .word ' + ', '.join(f'0, {hexcol("#4850b0")}, {hexcol("#181830")}, {hexcol(c)}' for c in ('#f8f8f8', '#f8d860', '#a8a8c8', '#f87860', '#58d068', '#58a0f8', '#f8f8f8', '#f8f8f8')))
def gradient(n, idx, steps): gen.append(f'{n}: ' + ''.join(f'\n.byte {l}, {idx}, {idx}\n.word {c}' for l, c in steps) + '\n.byte 0')
blue = lambda k: int(to15(np.array([72 - k * 48, 80 - k * 56, 176 - k * 88]).astype(int)))
for p in range(6): gradient(f'gm{p}', p * 4 + 1, [(28, blue(i / 8)) for i in range(8)]); gradient(f'gb{p}', p * 4 + 1, [(24, blue(.9)), (1, blue(.35)), (127, blue(.35))] + [(9, blue(i / 8)) for i in range(8)])
