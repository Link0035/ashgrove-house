#!/usr/bin/env python3
"""Step 2 of the SNES build: pictures -> 4bpp tiles and palettes, dialogue -> script bytes, then assemble, link and add a checksum."""
import base64, hashlib, io, pickle, json, os, re, subprocess, sys
sys.dont_write_bytecode = True
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(HERE, 'build')
X = json.load(open(f'{B}/export.json')); SHIP = json.load(open(f'{HERE}/ship.json')); data = lambda n: json.load(open(f'{HERE}/../data/{n}.json'))
MAX_TILES, PALS = 768, 7                       # video memory left for backgrounds; palette row 0 belongs to the text box
FACE = dict(down=0, up=1, left=2, right=3)

# ---- data banks: nothing may cross a 32 KB bank ----
blob = bytearray(); FIRST_BANK = 8            # 0 engine, 1 scripts, 2 strings, 3 battle, 4 menus, 5 and 6 the tables of those two, 7 more strings
def put(data):
    if len(blob) % 0x8000 + len(data) > 0x8000: blob.extend(b'\0' * (-len(blob) % 0x8000))
    at = len(blob); blob.extend(data); return f'${(FIRST_BANK + at // 0x8000) << 16 | 0x8000 + at % 0x8000:06x}'

# ---- pictures ----
def kept(f):
    """Sorting colours takes a while: keep the answers in build/kept, by what was asked."""
    def g(*a):
        k = hashlib.sha1(pickle.dumps((f.__name__, a, globals().get('PALS'), open(__file__).read().split('# ---- dialogue compiler')[0]))).hexdigest(); p = f'{B}/kept/{k}'
        if os.path.exists(p): return pickle.load(open(p, 'rb'))
        r = f(*a); os.makedirs(f'{B}/kept', exist_ok=True); pickle.dump(r, open(p, 'wb')); return r
    return g
def image(url): return np.array(Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')).astype(np.int32)
def to15(rgb): c = np.clip((rgb + 4) >> 3, 0, 31); return c[..., 0] | c[..., 1] << 5 | c[..., 2] << 10
def rgb_of(v): return np.array([(v & 31) * 8, (v >> 5 & 31) * 8, (v >> 10 & 31) * 8])
def planar(px):
    out = bytearray(32)
    for y in range(8):
        for x in range(8):
            v = int(px[y][x])
            for p in range(4):
                if v >> p & 1: out[(p >> 1) * 16 + y * 2 + (p & 1)] |= 128 >> x
    return bytes(out)
def pack(sets):
    """Colour sets of all tiles -> at most PALS palettes of 15, or None."""
    bins = []
    for s in sorted(set(sets), key=lambda s: (-len(s), sorted(s))):
        if len(s) > 15: return None
        fit = [b for b in bins if len(b | s) <= 15]
        if fit: b = min(fit, key=lambda b: (len(s - b), len(b))); b |= s
        elif len(bins) < PALS: bins.append(set(s))
        else: return None
    return bins
def reduce(layers, n):
    """Merge the least important colours into their nearest neighbours until n are left."""
    vals, count = np.unique(np.concatenate([l[l >= 0] for l in layers]), return_counts=True)
    cols = {int(v): int(c) for v, c in zip(vals, count)}; to = {}
    rgb = {v: rgb_of(v) for v in cols}
    while len(cols) > n:
        k = list(cols); m = np.array([rgb[v] for v in k]); w = np.array([cols[v] for v in k])
        d = (((m[:, None] - m[None]) ** 2).sum(2) + np.eye(len(k)) * 1e9) * np.minimum(w[:, None], w[None]) ** .5
        i, j = np.unravel_index(d.argmin(), d.shape); a, b = (k[i], k[j]) if w[i] < w[j] else (k[j], k[i])
        cols[b] += cols.pop(a); to[a] = b
    def last(v):
        while v in to: v = to[v]
        return v
    table = np.arange(32768); 
    for v in to: table[v] = last(v)
    return [np.where(l >= 0, table[np.maximum(l, 0)], -1) for l in layers]
def cluster(layers, tiles, bins):
    """Better than merging colours everywhere: sort tiles into palette groups, and give every group its own best 15."""
    full = [[(y, x, l[y:y + 8, x:x + 8]) for y, x, _ in ts] for l, ts in zip(layers, tiles)]; lab = lambda vs: np.array([rgb_of(v) for v in vs], float) * [1.1, 1.5, .8]
    stats = {}
    for ts, fs in zip(tiles, full):
        for (_, _, q), (_, _, t) in zip(ts, fs):
            k = t.tobytes()
            if k in stats or not (t >= 0).any(): continue
            v, c = np.unique(t[t >= 0], return_counts=True); cs = set(int(i) for i in np.unique(q) if i >= 0)
            stats[k] = [v, lab(v), c, next(i for i, b in enumerate(bins) if cs <= b)]
    def best15(group):
        w = {}
        for v, _, c, _ in group:
            for i, k in zip(v, c): w[int(i)] = w.get(int(i), 0) + int(k)
        while len(w) > 15:
            k = list(w); m = lab(k); n = np.array([w[i] for i in k], float); d = ((m[:, None] - m[None]) ** 2).sum(2) * (n[:, None] * n[None] / (n[:, None] + n[None])) + np.eye(len(k)) * 1e15
            i, j = np.unravel_index(d.argmin(), d.shape); keep, lose = (k[i], k[j]) if n[i] >= n[j] else (k[j], k[i]); w[keep] += w.pop(lose)
        return sorted(w)
    for _ in range(12):
        pals = [best15([t for t in stats.values() if t[3] == p]) for p in range(PALS)]; moved = 0
        for t in stats.values():
            cost = [((((t[1][:, None] - lab(p)[None]) ** 2).sum(2)).min(1) * t[2]).sum() if p else 1e18 for p in pals]; k = int(np.argmin(cost)); moved += k != t[3]; t[3] = k
        if not moved: break
    out = []
    for l, fs in zip(layers, full):
        o = l.copy()
        for y, x, t in fs:
            s = stats.get(t.tobytes())
            if not s: continue
            p = pals[s[3]]; near = {int(v): p[int(((c - lab(p)) ** 2).sum(1).argmin())] for v, c in zip(s[0], s[1])}
            o[y:y + 8, x:x + 8] = [[near[int(v)] if v >= 0 else -1 for v in r] for r in t]
        out.append(o)
    return out, [set(p) for p in pals]
@kept
def backgrounds(name, layers):
    """layers: 15-bit colour arrays with -1 for see-through. Returns tile data, palettes and one word array per layer."""
    n = 105 if PALS > 1 else 15
    while True:
        small = reduce(layers, n)
        cut = lambda l: [(y, x, l[y:y + 8, x:x + 8]) for y in range(0, l.shape[0], 8) for x in range(0, l.shape[1], 8)]
        tiles = [cut(l) for l in small]; bins = pack([frozenset(int(v) for v in np.unique(t) if v >= 0) for ts in tiles for _, _, t in ts])
        if bins is not None: break
        n -= 4
        if n < 8: sys.exit(f'{name}: too many colours')
    if n < 90 and PALS > 1: small, bins = cluster(layers, tiles, bins); tiles = [cut(l) for l in small]
    pals = [sorted(b) for b in bins] + [[]] * (PALS - len(bins)); data, known, maps = [bytes(32)], {bytes(64): 0}, []
    for ts, l in zip(tiles, small):
        words = np.zeros((l.shape[0] // 8, l.shape[1] // 8), int)
        for y, x, t in ts:
            cs = set(int(v) for v in np.unique(t) if v >= 0)
            if not cs: continue
            p = next(i for i, b in enumerate(pals) if cs <= set(b)); idx = np.array([[0 if v < 0 else pals[p].index(int(v)) + 1 for v in r] for r in t], np.uint8)
            for flip, q in ((0, idx), (0x4000, idx[:, ::-1]), (0x8000, idx[::-1]), (0xc000, idx[::-1, ::-1])):
                if q.tobytes() in known: words[y // 8, x // 8] = known[q.tobytes()] | flip | (p + 1) << 10; break
            else: known[idx.tobytes()] = len(data); words[y // 8, x // 8] = len(data) | (p + 1) << 10; data.append(planar(idx))
        maps.append(words)
    print(f'  {name}: {len(data)} tiles, {sum(map(len, pals))} colours' + (' (regrouped)' if n < 90 and PALS > 1 else ''))
    if len(data) > MAX_TILES: sys.exit(f'{name}: {len(data)} tiles, only {MAX_TILES} fit')
    cg = b''.join(int(v).to_bytes(2, 'little') for p in pals for v in [0] + p + [0] * (15 - len(p))); return b''.join(data), cg, maps
def slot(x, y): return ((y >> 5) * 2 + (x >> 5)) * 1024 + (y & 31) * 32 + (x & 31)
def screen(words):
    out = np.zeros(4096, '<u2')
    for y, r in enumerate(words):
        for x, v in enumerate(r): out[slot(x, y)] = v
    return out

# ---- dialogue compiler ----
# saves.json: what a number in a save means. It only ever grows, so that old saves go on working.
OLD = json.load(open(f'{HERE}/saves.json')); flags, items = ({n: i for i, n in enumerate(OLD[k])} for k in ('flags', 'items')); shops, strings, scripts, conds, queue = {}, {}, {}, {}, []
def item(n): return items.setdefault(n, len(items))
VALUES = {{'False': False, 'True': True}.get(k, k): n for k, n in OLD['values'].items()}
def value(v): return VALUES.setdefault(v, len(VALUES))
def flag(n): return flags.setdefault(n, len(flags))
def text(s):
    for c in s: assert ord(c) < 127, s
    return strings.setdefault(s, f'str{len(strings)}')
NOT_YET, SKIP = set(SHIP['later']), set(SHIP['skip'])      # things that cannot have happened in this build, and people whose errands lead out of it
def possible(c): return not any(v is not False and k in NOT_YET for k, v in (c or {}).items())
def cond(c):
    if not c: return '0'
    b = []
    for k, v in c.items():
        if k.startswith('item:'): b += [3, item(k[5:]), int(v)]
        elif k.startswith('gold:'): b += [4, int(k[5:]) & 255, int(k[5:]) >> 8, int(v)]
        elif k == '@save': b += [5, int(v)]
        else: b += [1, flag(k), value(v)]
    return conds.setdefault(tuple(b + [0]), f'cond{len(conds)}')
def ref(r, home=None):
    f, _, n = r.partition('#') if '#' in r or home is None else (home, '', r)
    k = (f, n)
    if k not in scripts: scripts[k] = f'scr{len(scripts)}'; queue.append(k)
    return scripts[k]
def say(pages, name=None): return [f'.byte 1\n.word {text(name) if name else 0}, {text(chr(2).join(chr(1).join(p) for p in pages))}']
def chunk(lines): return [lines[i:i + 3] for i in range(0, len(lines), 3)]
def never_set():
    """Flags that nothing in this build can set (their errands are left out): whatever asks for them is left out too."""
    dead = []
    while True:
        can, asked, todo, done = {'seen_' + p['id'] for p in X['world']['places']}, {}, [], set()
        def ask(c, by):
            for k, v in (c or {}).items():
                if v is not False and ':' not in k and k[0] != '@': asked.setdefault(k, by)
        for m in X['maps']:
            for t in m['triggers']:
                if t['kind'] == 'battle': can.add(t['flag']); todo += [t['before'], t['after']]
            can |= {c['flag'] for c in m['chests']}; todo += [t['dialogue'] for l in [m['base']] + m['variants'] if possible(l.get('if')) for t in l['talk']]
            for n in m['npcs']:
                if possible(n.get('if')) and n['id'] not in SKIP: ask(n.get('if'), m['id']); todo.append(n['dialogue'])
        while todo:
            f, _, n = todo.pop().partition('#')
            if (f, n) in done: continue
            done.add((f, n)); d = X['dialogues'][f]; v = d['nodes'][n] if n else dict(branch=d['start']); go = lambda r: todo.append(r if '#' in r else f'{f}#{r}')
            for a, b in (v.get('set') or {}).items():
                if b is not False: can.add(a)
            for b in (v.get('branch') or []) + (v.get('choices') or []):
                if possible(b.get('if')) and b['goto'] not in SKIP: ask(b.get('if'), f'{f}#{n}'); can.update(a for a, x in (b.get('set') or {}).items() if x is not False); go(b['goto'])
            if v.get('goto') and not v.get('branch'): go(v['goto'])
        new = {k: by for k, by in asked.items() if k not in can}
        if not new: return dead
        NOT_YET.update(new); dead += new
print('  left out:', ', '.join(never_set()))
seen_nodes = []
def compile_node(k):
    f, n = k; seen_nodes.append(k); d = X['dialogues'][f]; out = []
    routes = d['start'] if n == '' else d['nodes'][n].get('branch')
    if routes:
        for b in routes:
            if possible(b.get('if')) and b['goto'] not in SKIP: out.append(f'.byte 3\n.word {cond(b.get("if"))}, {ref(b["goto"], f)}')
        return out + ['.byte 0']
    v = d['nodes'][n]; notes = []
    for a, b in (v.get('set') or {}).items(): out.append(f'.byte 5, {flag(a)}, {value(b)}')
    if v.get('pay'): out.append(f'.byte 6\n.word {-v["pay"] & 65535}')
    if v.get('take'): out.append(f'.byte 7, {item(v["take"]["item"])}, {-v["take"]["count"] & 255}')
    g = v.get('give') or {}
    if g.get('item'): out.append(f'.byte 7, {item(g["item"])}, {g["count"]}'); notes.append([f'Received {X["itemNames"][g["item"]]} x{g["count"]}.'])
    if g.get('gold'): out.append(f'.byte 11\n.word {g["gold"]}'); notes.append([f'Received {g["gold"]} gold.'])
    if v.get('save'): out.append('.byte 9')
    if v.get('pay'): out.append(f'.byte 15, {sound_no["coin"]}')
    if v.get('sfx'): out.append(f'.byte 15, {sound_no[v["sfx"]]}')
    out += say([p for t in v['text'] for p in chunk(t)], v.get('speaker'))
    for t in notes: out += [f'.byte 15, {sound_no["chest"]}'] + say([t])
    if v.get('heal'): out.append(f'.byte 12, {int(v["heal"] == "hp")}')
    if v.get('shop'): out.append(f'.byte 13, {shops.setdefault(v["shop"], len(shops))}')
    if v.get('rest'): out.append('.byte 8')
    if v.get('choices'):
        cs = [c for c in v['choices'] if possible(c.get('if'))]; assert len(cs) <= 4 and all(c['width'] < 210 for c in cs), k
        out.append(f'.byte 4, {len(cs)}'); out += [f'.word {cond(c.get("if"))}, {text(c["text"])}, {ref(c["goto"], f) if not c.get("set") else custom(f"{scripts[k]}_{j}", [f".byte 5, {flag(a)}, {value(b)}" for a, b in c["set"].items()] + [f".byte 2\n.word {ref(c['goto'], f)}"])}' for j, c in enumerate(cs)]
    elif v.get('travel'): t = v['travel']; assert t['map'] in ids, (k, 'leads to', t['map']); out.append(f'.byte 14, {ids[t["map"]]}, {t["at"][0]}, {t["at"][1]}, {FACE[t["facing"]]}')
    elif v.get('goto'): out.append(f'.byte 2\n.word {ref(v["goto"], f)}')
    return out + ['.byte 0']

# ---- sound ----
import sound
SONGS = list(dict.fromkeys([m['music'] for m in X['maps']] + [X['world']['music'], 'ride', 'battle', 'boss'])); music, music_go, song_no, sound_no = sound.make(SONGS)
TITLE_SONG = 'town'
# ---- maps ----
gen = [f'SOUND_AT = {put(music)}\nSOUND_LEN = {len(music)}\nSOUND_GO = {music_go}\nSOUND_END = {(len(music) + 1) % 256 or 1}'] + [f'SND_{k} = {v}' for k, v in sound_no.items()]; ids = dict(OLD['maps']); [ids.setdefault(m['id'], len(ids) + 1) for m in X['maps']]; assert all(m in ids for m in OLD['maps']); people = list(dict.fromkeys(X['party'] + [n['sprite'] for m in X['maps'] for n in m['npcs']]))
extra = {}                                     # hand-made scripts
def custom(name, lines): extra[name] = lines; return name
def solidify(obj, ground):                      # blend soft shadows into the ground colour
    a = obj[..., 3:4]; return np.where(a >= 255, obj[..., :3], (obj[..., :3] * a + ground[..., :3] * (255 - a)) // 255), obj[..., 3] > 0
def shade_of(c): return .4 + .6 * np.array([int(c[j:j + 2], 16) for j in (1, 3, 5)]) / 255 if c else np.ones(3)
def group_of(ids, scene=0, boss=0): return groups.setdefault((*ids, *[0] * (4 - len(ids)), len(ids), scene, boss), f'group{len(groups)}')
groups, foes, SCENES = {}, {}, list(X['battle']['scenes'])
def foe(n): return foes.setdefault(n, len(foes))
def zone(z):
    gl = 'power' in z; gs = [[foe(e) for e in g] for g in z['groups']]
    scr = custom(f'scr_gloom_{z["id"]}', [f'.byte 15, {sound_no["fall"]}'] + say([p for t in z['lines'] for p in chunk(t)]) + ['.byte 0']) if gl else 0
    return f'.byte {round(z["rate"] * 256)}, {SCENES.index("gloom" if gl else z["backdrop"])}, {round(z["power"] * 20) if gl else 20}, {round(z["bonus"] * 10) if gl else 10}, {z["level"] if gl else 0}, {flag("seen_" + z["id"]) if gl else 0}\n.word {scr}\n.byte {len(gs)}\n.word ' + ', '.join(group_of(g) for g in gs)
def door(to, kind='stairs'):
    snd = sound_no['door' if kind == 'door' else 'stairs']
    if to['map'] in ids:
        x, y = to['at'] if to['map'] != 'world' else (to['at'][0] - X['world']['at'][0], to['at'][1] - X['world']['at'][1]); return f'.byte 1, {ids[to["map"]]}, {x}, {y}, {FACE[to["facing"]]}, {snd}, 0, 0'
    return f'.byte 2\n.word {custom("scr_road", say([["Nobody answers. This place is still", "being drawn. It comes in a later", "version of this cartridge."]]) + [".byte 0"])}\n.byte 0, 0, 0, 0, 0'
META_LEN = []
def header(i, m):
    lights = m.get('light') or [{}]; base = next(l for l in lights if not l.get('if')); other = next((l for l in lights if l.get('if') and possible(l['if'])), None)
    shade = shade_of(base.get('ambient')); layers = []; looks = [m['base']] + m['variants']; w = m['w']; free = [j for l in looks for j, c in enumerate(l['cells']) if not c & 1]; wide_ = max(j % w for j in free) > 31 or max(j // w for j in free) > 31; S = 64 if wide_ else 32; h, cut = min(m['h'], S), min(w, S)      # a wall column further right than 32 is left off; what is bigger is streamed like the world
    for p in looks + m['pairs']:
        g, o = image(p['ground']), image(p['objects']); col, seen = solidify(o, g); g, col, seen = (v[:, :cut * 16] for v in (g, col, seen))
        layers += [to15((g[..., :3] * shade).astype(int)), np.where(seen, to15((col * shade).astype(int)), -1)]
    belts = any(l['belts'] for l in looks)
    if belts: b_ = image(X['belts']); layers.append(np.where(b_[..., 3] > 127, to15((b_[..., :3] * shade).astype(int)), -1))
    assert all(c & 1 for l in looks for j, c in enumerate(l['cells']) if j % w >= cut), m['id']
    tiles, cg, maps = backgrounds(m['id'], layers); w2 = w * 2
    turn = b''                                 # the belts get 16 tiles of their own (four directions of four), which are sent again and again to make them run
    if belts:
        first = len(tiles) // 32; w4 = maps[-1]; pix = lambda w_: np.array([[sum((tiles[(w_ & 1023) * 32 + (p >> 1) * 16 + y * 2 + (p & 1)] >> 7 - x & 1) << p for p in range(4)) for x in range(8)] for y in range(8)])[::-1 if w_ & 0x8000 else 1, ::-1 if w_ & 0x4000 else 1]
        spin = [[[int(w4[d * 2 + q // 2, f * 2 + q % 2]) for q in range(4)] for d in range(4)] for f in range(4)]; assert all(spin[f][d][q] >> 10 & 7 == spin[0][d][q] >> 10 & 7 for f in range(4) for d in range(4) for q in range(4)), 'belts change colours'
        turn = b''.join(planar(pix(spin[f][d][q])) for f in range(4) for d in range(4) for q in range(4)); tiles += turn[:512]; assert len(tiles) <= MAX_TILES * 32, m['id']
        for k, l in enumerate(looks + m['pairs']):
            for x, y, d in l['belts']:
                for q in range(4): maps[k * 2 + 1][y * 2 + q // 2, x * 2 + q % 2] = first + FACE[d] * 4 + q | spin[0][FACE[d]][q] & 0x1c00
    def words_of(k): v = maps[k * 2 + 1].copy(); [v.__setitem__((o // w2, o % w2), v[o // w2, o % w2] | 0x2000) for o in (looks + m['pairs'])[k]['over'] if o % w2 < cut * 2]; return v
    squares = {bytes(16): 0}                   # wide maps: 16 bytes for every different square, and a grid of their numbers
    def top(k):
        v = words_of(k)
        if not wide_: return screen(v)
        g = np.zeros(4096, '<u2')
        for y in range(h):
            for x in range(cut): b = np.concatenate([v[y * 2:y * 2 + 2, x * 2:x * 2 + 2].reshape(-1), maps[0][y * 2:y * 2 + 2, x * 2:x * 2 + 2].reshape(-1)]).astype('<u2').tobytes(); g[y * 64 + x] = squares.setdefault(b, len(squares))
        return g
    bg1 = top(0); events, known = [], {}
    def event(key, row):
        if key not in known: events.append(row); known[key] = len(events); assert len(events) < 64, m['id']
        return known[key]
    fixed = []                                 # (place, size, number) of everything that never changes
    for t in m['triggers']:
        if t['kind'] == 'battle':
            b = t['battle']; fixed.append((t['at'], t['size'], event(id(t), f'.byte 5, {flag(t["flag"])}\n.word {ref(t["before"])}, {group_of([foe(e) for e in b["enemies"]], SCENES.index(b["backdrop"]), 1 if b.get("music") == "boss" else 2)}, {ref(t["after"])}')))
        elif not t.get('if'): fixed.append((t['at'], t['size'], event(id(t), door(t['to'], t['kind']))))
    for k, c in enumerate(m['chests']):
        what = f'{c["gold"]} gold' if c.get('gold') else c['name'] + (f' x{c["count"]}' if c['count'] > 1 else '')
        get = f'.byte 6\n.word {c["gold"]}' if c.get('gold') else f'.byte 7, {item(c["item"])}, {c["count"]}'
        fixed.append((c['at'], [1, 1], event(id(c), f'.byte 4\n.word {custom(f"scr_chest_{i}_{k}", [f".byte 5, {flag(c["flag"])}, 1", get, f".byte 15, {sound_no['chest']}"] + say([[f"Found {what}."]]) + [".byte 0"])}\n.byte {flag(c["flag"])}, 0, 0, 0, 0')))
    def cells_of(l):
        cells = np.full(S * S, 0x80, np.uint8)
        for j, c in enumerate(l['cells']):
            if j % w < cut and j // w < h: cells[j // w * S + j % w] = (0x80 if c & 1 else 0) | (0x40 if c & 2 else 0)
        for at, size, n in fixed + [(t['at'], t['size'], event((t['dialogue'], *t['at']), f'.byte 3\n.word {ref(t["dialogue"])}\n.byte 0, 0, 0, 0, 0')) for t in l['talk']] + [([x, y], [1, 1], event(('belt', d), f'.byte 6, {FACE[d]}, 0, 0, 0, 0, 0, 0')) for x, y, d in l['belts']] + [(t['at'], t['size'], event(id(t), door(t['to'], t['kind']))) for t, on in zip(m['triggers'], l['open']) if on and t['kind'] != 'battle' and t.get('if')]:
            for y in range(at[1], min(h, at[1] + size[1])):
                for x in range(at[0], min(cut, at[0] + size[0])):
                    if not cells[y * S + x] & 63: cells[y * S + x] |= n
        return cells
    cells = cells_of(m['base']); zones = np.zeros(S * S, np.uint8); patches = []
    for j, n in enumerate(m['names']):
        if j % w < cut and j // w < h and not cells[j // w * S + j % w] & 0x80: zones[j // w * S + j % w] = next((k + 1 for k, z in enumerate(m['encounters']) if n in z['tiles']), 0)
    for k, v in enumerate(m['variants']):
        if not possible(v['if']): continue
        new = top(k + 1); diff = np.nonzero(new != bg1)[0]; c2 = cells_of(v); cd = np.nonzero(c2 != cells)[0]
        patches.append((f'patch_{i}_{k}', cond(v['if']), [(int(d) * 2, int(new[d])) for d in diff], [(int(d), int(c2[d])) for d in cd]))
    singles = [(v['if'], p) for v, p in zip([v for v in m['variants'] if possible(v['if'])], patches)]
    for k, v in enumerate(m['pairs']):         # what those changes do not get right together
        if not possible(v['if']): continue
        a, b = bg1.copy(), cells.copy()
        for c, (_, _, ws, cs) in singles:
            if all(v['if'].get(f, False) == x for f, x in c.items()):
                for d, x in ws: a[d // 2] = x
                for d, x in cs: b[d] = x
        new, c2 = top(len(looks) + k), cells_of(v); diff, cd = np.nonzero(new != a)[0], np.nonzero(c2 != b)[0]
        if len(diff) + len(cd): patches.append((f'patch_{i}_p{k}', cond(v['if']), [(int(d) * 2, int(new[d])) for d in diff], [(int(d), int(c2[d])) for d in cd]))
    meta = b''.join(squares); META_LEN.append(len(meta)); assert len(meta) <= 0x8000
    alt = cg
    if other: c = np.frombuffer(cg, '<u2').astype(int); k = shade_of(other['ambient']) / shade; alt = np.stack([np.clip((c >> 5 * j & 31) * k[j] + .5, 0, 31).astype(int) << 5 * j for j in range(3)]).sum(0).astype('<u2').tobytes()
    npcs = [n for n in m['npcs'] if possible(n.get('if')) and n['id'] not in SKIP]; assert len(npcs) <= 4, m['id']
    gen.append(f'map{i}: .byte {cut}, {h}\n.word {len(tiles)}\n.faraddr {put(tiles)}, {put(bg1.tobytes())}, {put(meta if wide_ else screen(maps[0]).tobytes())}, {put(cg)}, {put(cells.tobytes() + zones.tobytes())}\n.word ev{i}, np{i}, pt{i}, zn{i}\n.byte {m["save"] + 2 * m["rest"] + 8 * wide_}, {flag(next(iter(other["if"]))) if other else 255}\n.faraddr {put(alt)}\n.word {512 if belts else 0}, {len(tiles) // 2 - 256}\n.faraddr {put(turn) if belts else 0}')
    gen.append(f'ev{i}:\n' + '\n'.join(events)); gen.append(f'pt{i}: ' + ''.join(f'\n.word {p[0]}' for p in patches) + '\n.word 0')
    for l, f, ws, cs in patches: gen.append(f'{l}: .word {f}\n.word {len(ws)}\n' + '\n'.join(f'.word ${a:04x}, ${v:04x}' for a, v in ws) + f'\n.word {len(cs)}\n' + '\n'.join(f'.word ${a:04x}, ${v:04x}' for a, v in cs))
    gen.append(f'np{i}: .byte {len(npcs)}' + ''.join(f'\n.byte {n["at"][0]}, {n["at"][1]}, {FACE[n["facing"]]}, {people.index(n["sprite"])}\n.word {cond(n.get("if"))}, {ref(n["dialogue"])}' for n in npcs))
    zs = [zone(z) for z in m['encounters']]; gen.append(f'zn{i}: .word 0' + ''.join(f', zone_{i}_{k}' for k in range(len(zs)))); gen.extend(f'zone_{i}_{k}:\n{z}' for k, z in enumerate(zs))

@kept
def thin(tiles, count, n):
    """Too many different tiles: let the rarest ones borrow the tile that looks most like them."""
    rgb = np.stack([tiles & 31, tiles >> 5 & 31, tiles >> 10 & 31], 2).astype(np.float32); rgb[tiles < 0] = -12; flat = rgb.reshape(len(tiles), -1); sq = (flat ** 2).sum(1); d = sq[:, None] + sq[None] - 2 * flat @ flat.T
    np.fill_diagonal(d, 1e12); count = count.astype(float); to = np.arange(len(tiles)); alive = np.ones(len(tiles), bool)
    while alive.sum() > n:
        near = d.min(1); cost = np.where(alive, near * count, 1e18); i = int(cost.argmin()); j = int(d[i].argmin()); to[to == i] = j; count[j] += count[i]; alive[i] = False; d[i, :] = 1e12; d[:, i] = 1e12
    return to
def wide(data): return [put(data[k:k + 0x8000]) for k in range(0, len(data), 0x8000)][0]     # whole banks, one after the other
def keep_world(c): global world_cells; world_cells = wide(c.tobytes()); return world_cells
@kept
def world_tiles(ground, objects, w, h):
    """Every different 8x8 piece of the world's two layers, where it goes, and how often."""
    g, o = image(ground), image(objects); col, seen = solidify(o, g); flat = []
    blocks = lambda l: np.ascontiguousarray(l.astype('<i2').reshape(h * 2, 8, w * 2, 8).swapaxes(1, 2)).reshape(-1, 64)
    for l in (to15(g[..., :3]), np.where(seen, to15(col), -1)):
        b = blocks(l); _, at, inv, n = np.unique(b.view('V128').reshape(-1), return_index=True, return_inverse=True, return_counts=True); flat.append((b[at].astype(int), inv.reshape(-1), n))
    return flat
def world(i, m):
    h, w = m['h'], m['w']; flat = world_tiles(m['ground'], m['objects'], w, h); print('  world:', *(len(u) for u, _, _ in flat), 'pieces')
    k = [thin(u, n, lim) for (u, _, n), lim in zip(flat, (545, 215))]; tiles, cg, maps = backgrounds('world', [u[t].reshape(-1, 8) for (u, _, _), t in zip(flat, k)])
    words = [mp.reshape(-1)[inv].reshape(h * 2, w * 2) for mp, (_, inv, _) in zip(maps, flat)]; top = words[1].reshape(-1); top[m['over']] |= 0x2000
    meta = np.concatenate([l.reshape(h, 2, w, 2).swapaxes(1, 2).reshape(-1, 4) for l in (words[1], words[0])], 1); u, inv = np.unique(meta, axis=0, return_inverse=True); print(f'  world: {len(u)} different squares'); assert len(u) <= 2048
    events = []; cells = np.array(m['cells'], np.uint8)
    for t in m['triggers']:
        events.append(door(t['to'])); x, y = t['at'][0] - m['at'][0], t['at'][1] - m['at'][1]
        for b in range(t['size'][1]):
            for a in range(t['size'][0]): cells[(y + b) * w + x + a] |= len(events)
    assert len(events) < 64 and w == h == 256       # the engine counts on it: rows of 256, map words 64 rows to a bank, the rest 128
    zs = [zone(z) for z in m['encounters']]
    META_LEN.append(len(u) * 16); gen.append(f'META_LEN = {max(META_LEN)}\nWORLD_MAP = {wide(inv.reshape(-1).astype("<u2").tobytes())}\nWORLD_CELLS = {keep_world(cells)}\nWORLD_ZONES = {wide(bytes(m["zones"]))}\nWORLD = {i}')
    gen.append(f'map{i}: .byte 0, 0\n.word {len(tiles)}\n.faraddr {put(tiles)}, 0, {put(u.astype("<u2").tobytes())}, {put(cg)}, 0\n.word ev{i}, np{i}, pt{i}, zn{i}\n.byte 5, 255\n.faraddr 0\n.word 0\nev{i}:\n' + '\n'.join(events) + f'\nnp{i}: .byte 0\npt{i}: .word 0')
    gen.append(f'zn{i}: .word 0' + ''.join(f', zone_{i}_{k}' for k in range(len(zs)))); gen.extend(f'zone_{i}_{k}:\n{z}' for k, z in enumerate(zs))

title = image(X['title'])[..., :3]
tiles, cg, maps = backgrounds('title', [to15(title)])
gen.append(f'map0: .byte 16, 14\n.word {len(tiles)}\n.faraddr {put(tiles)}, {put(screen(maps[0]).tobytes())}, {put(bytes(8192))}, {put(cg)}, {put(bytes([0x80] * 1024 + [0] * 1024))}\n.word 0, np0, pt0, 0\n.byte 0, 255\n.faraddr 0\n.word 0\nnp0: .byte 0\npt0: .word 0')
for m in X['maps']: header(ids[m['id']], m)
# ---- places on the map page ---- found by their doors in the world; the map numbers say where the party is while it is inside
SPOTS = [dict(id=p['id'], name=p['name'], at=p['at'], maps=[]) for p in X['world']['places'] if any(t['at'] == p['at'] and t['to']['map'] in ids for t in X['world']['triggers']) or p['id'] in X['chapters'][-1]['places']]; inside = {}
for s in SPOTS:
    todo = [t['to']['map'] for t in X['world']['triggers'] if t['at'] == s['at'] and t['to']['map'] in ids]
    while todo:
        n = todo.pop()
        if n == 'world' or n in inside: continue
        inside[n] = s; m = next(m for m in X['maps'] if m['id'] == n); todo += [t['to']['map'] for t in m['triggers'] if 'to' in t and t['to']['map'] in ids]
by_id = sorted(ids, key=ids.get); gen.append('mapseen: .byte 255, ' + ', '.join(str(flag('seen_' + inside[n]['id'])) if n in inside else '255' for n in by_id))
world(ids['world'], X['world'])
custom('scr_ride_no', [f'.byte 15, {sound_no["deny"]}'] + say([['The striders will not stop here.']]) + ['.byte 0'])
custom('scr_call_no', [f'.byte 15, {sound_no["deny"]}'] + say([['You whistle. Nothing comes. The', 'striders know better.']]) + ['.byte 0'])
gen.append(f'F_STRIDER = {flag("has_strider")}\nSONG_ride = {song_no["ride"]}')
custom('scr_title', [f'.byte 4, 2\n.word {cond({"@save": True})}, {text("Continue")}, scr_continue\n.word 0, {text("New game")}, scr_new', '.byte 0'])
custom('scr_new', ['.byte 10, 1', '.byte 0']); custom('scr_continue', ['.byte 10, 2', '.byte 0'])
custom('scr_woke', say([['You wake by the Great Lamp. Someone', 'carried you here, and kept half your', 'gold for the trouble.']]) + ['.byte 0'])
body = []
while queue: k = queue.pop(0); body.append((k, compile_node(k)))
gen.append(f'mapsong: .byte ' + ', '.join(str(song_no[k]) for k in [TITLE_SONG] + [{**{m['id']: m['music'] for m in X['maps']}, 'world': X['world']['music']}[n] for n in sorted(ids, key=ids.get)]))
gen.append('maptable: .word ' + ', '.join(f'map{i}' for i in range(len(ids) + 1)))
for g, l in groups.items(): gen.append(f'{l}: .byte ' + ', '.join(map(str, g)))

def person(id):
    im = image(X['sprites'][id]); c = to15(im[..., :3]); seen = im[..., 3] > 127; cols = sorted(set(int(v) for v in np.unique(c[seen]))); assert len(cols) <= 15, id
    idx = np.where(seen, np.searchsorted(cols, c) + 1, 0); data = b''.join(planar(idx[y:y + 8, f * 16 + x:f * 16 + x + 8]) for f in range(6) for y in range(0, 32, 8) for x in (0, 8))
    return f'.faraddr {put(data)}, {put(b"".join(int(v).to_bytes(2, "little") for v in [0] + cols + [0] * (15 - len(cols))))}'
bird = image(X['birds']); c = to15(bird[..., :3]); cols = sorted(set(int(v) for v in np.unique(c[bird[..., 3] > 127]))); assert len(cols) <= 15; idx = np.where(bird[..., 3] > 127, np.searchsorted(cols, c) + 1, 0)
gen.append(f'birds = {put(b"".join(planar(idx[y:y + 8, x:x + 8]) for y in range(0, 96, 8) for x in range(0, 128, 8)))}\nbirdpal = {put(b"".join(int(v).to_bytes(2, "little") for v in [0] + cols + [0] * (15 - len(cols))))}')
gen.append('people:\n' + '\n'.join(person(p) for p in people))
for k, l in scripts.items(): gen.append(f'{l}:  ; {"#".join(k)}\n' + '\n'.join(dict(body)[k]))
for l, c in extra.items(): gen.append(f'{l}:\n' + '\n'.join(c))
for c, l in conds.items(): gen.append(f'{l}: .byte ' + ', '.join(map(str, c)))
open(f'{B}/widths.h', 'w').write(', '.join(str(g[0] + 1) for g in X['font']))
gen2 = [f'{l}: .byte ' + ', '.join(str(ord(c)) for c in s + chr(0)) for s, l in strings.items()]
gen.append('font: ' + '\n'.join('.byte ' + ', '.join(map(str, g)) for g in X['font']))


# the text box: eight border tiles (2bpp) and the blue gradient as an HDMA table
def box(rows): return bytes(b for r in rows for b in (sum((int(c) & 1) << 7 - i for i, c in enumerate(r)), sum((int(c) >> 1) << 7 - i for i, c in enumerate(r))))
t = ['22222222', '33333333', '11111111'] + ['11111111'] * 5
tl = ['02222222', '23333333', '23111111'] + ['23111111'] * 5; flipx = lambda g: [r[::-1] for r in g]; l = ['23111111'] * 8
border = [['0' * 8] * 8, tl, t, flipx(tl), l, flipx(l), tl[::-1], t[::-1], flipx(tl)[::-1]]
gen.append('boxtiles: .byte ' + ', '.join(str(b) for g in border for b in box(g)) + f'\nboxtiles_len = {len(border) * 16}')
for n, idx in (('grad1', 1), ('grad5', 5)):
    col = lambda k: int(to15(np.array([72 - k * 48, 80 - k * 56, 176 - k * 88]).astype(int)))
    gen.append(f'{n}: .byte 127, {idx}, {idx}\n.word {col(0)}\n.byte 25, {idx}, {idx}\n.word {col(0)}\n' + '\n'.join(f'.byte 8, {idx}, {idx}\n.word {col(i / 8)}' for i in range(8)) + '\n.byte 0')
s = X['start']; gen.append(f'START_MAP = {ids[s["map"]]}\nSTART_X = {s["at"][0]}\nSTART_Y = {s["at"][1]}\nSTART_FACE = {FACE[s["facing"]]}\nSTART_GOLD = {X["gold"]}')
gen.append('startitems: .byte ' + ', '.join(f'{item(i)}, {n}' for i, n in X['items'].items()) + ', 255')
exec(open(f'{HERE}/tables.py').read())          # battle art, and rules and goods as C tables
assert len(flags) < 255 and len(items) <= 128
first, room = 0, 0x6000                         # two banks of strings; an address below $8000 means the second
for s_ in strings: room -= len(s_) + 1; first += room >= 0
open(f'{B}/strings.inc', 'w').write('\n'.join(gen2[:first]) + '\n'); open(f'{B}/strings2.inc', 'w').write('\n'.join(l.replace('str', 'far_str', 1) + f'\n{l.split(":")[0]} = .loword(far_{l.split(":")[0]}) & $7fff' for l in gen2[first:]) + '\n')
gen = [re.sub(r'^(\w+:)\s*(\.word)', r'\1\n\2', l) for g in gen for l in g.split('\n')]
open(f'{B}/gen.inc', 'w').write('\n'.join(('.word' + re.sub(r'(?<![$\w])([a-z]\w*)', r'.loword(\1)', l[5:]) if l.startswith('.word') else l) for g in gen for l in g.split('\n')) + '\n')

run = lambda *a: subprocess.run(a, check=True, cwd=HERE)
banks, tables = bytearray(), bytearray()
for m, bank in (('battle', 3), ('menu', 4)):     # the C parts: each has a bank to itself
    run('cc65', '-t', 'none', '--cpu', '6502', '-Or', '-Cl', '-I', 'build', f'{m}.c', '-o', f'build/{m}.s'); asm = open(f'{B}/{m}.s').read(); open(f'{B}/{m}.s', 'a').write(''.join(f'.export {n}\n' for n in re.findall(r'^(_\w+):\s*\.res', asm, re.M)))      # so that the tests can look
    run('ca65', f'build/{m}.s', '-o', f'build/{m}.o'); run('ca65', 'crt.s', '-o', 'build/crt.o')
    run('ld65', '-C', 'bank.cfg', '-o', f'build/{m}.bin', '-m', f'build/{m}.map', '-Ln', f'build/{m}.lbl', 'build/crt.o', f'build/{m}.o', 'none.lib'); b = open(f'{B}/{m}.bin', 'rb').read(); assert len(b) == 0x8000, (m, len(b)); banks += b; b = open(f'{B}/{m}.bin.tab', 'rb').read(); assert len(b) == 0x8000; tables += b
    mp = open(f'{B}/{m}.map').read().split('Segment list')[1]; use = {k: int(re.search(rf'^{k}\s+\w+\s+\w+\s+(\w+)', mp, re.M)[1], 16) if re.search(rf'^{k}\s', mp, re.M) else 0 for k in ('CODE', 'RODATA', 'DATA', 'BSS')}; assert not use['DATA'], 'C variables may not have a starting value'; print(f'  {m}.c: {use["CODE"]} code, {use["RODATA"]} tables, {use["BSS"]} RAM')
run('ca65', 'main.s', '-o', 'build/main.o', '-I', 'build', '-l', 'build/main.lst'); run('ld65', '-C', 'rom.cfg', '-o', 'build/code.bin', '-Ln', 'build/labels.txt', '-m', 'build/map.txt', 'build/main.o')
rom = bytearray(open(f'{B}/code.bin', 'rb').read()); assert len(rom) == 0x20000, len(rom)
rom = rom[:0x18000] + banks + tables + rom[0x18000:] + blob; size = 1 << max(18, (len(rom) - 1).bit_length()); rom += b'\xff' * (size - len(rom))
rom[0x7fd7] = size.bit_length() - 11; rom[0x7fdc:0x7fe0] = b'\xff\xff\0\0'; total = sum(rom) & 0xffff
rom[0x7fdc:0x7fe0] = (total ^ 0xffff).to_bytes(2, 'little') + total.to_bytes(2, 'little')
open(f'{HERE}/hollowlight.sfc', 'wb').write(rom); used = lambda k: int(re.search(rf'{k}\s+\w+\s+\w+\s+(\w+)', open(f'{B}/map.txt').read().split('Segment list')[1])[1], 16)
open(f'{HERE}/saves.json', 'w').write('{\n' + ',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in dict(maps=ids, flags=list(flags), items=list(items), values={str(k): v for k, v in VALUES.items()}, spells=spells).items()) + '\n}\n')
json.dump(dict(songs=song_no, sounds=sound_no, flags=flags, maps=ids, values={str(k): v for k, v in VALUES.items()}, items=items, foes=foes, world=X['world']['at'], cells=int(world_cells[1:], 16), glooms=[k + 1 for k, z in enumerate(X['world']['encounters']) if 'power' in z]), open(f'{B}/names.json', 'w'))
print(f'hollowlight.sfc: {size // 1024} KB, pictures {len(blob) // 1024} KB, engine {used("CODE")}, scripts {used("SCRIPT")} and strings {used("STRINGS")} + {used("STRINGS2")} of 32768 bytes, {len(scripts)} dialogue nodes, {len(flags)} flags, {len(items)} things')
