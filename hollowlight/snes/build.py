#!/usr/bin/env python3
"""Step 2 of the SNES build: pictures -> 4bpp tiles and palettes, dialogue -> script bytes, then assemble, link and add a checksum."""
import base64, hashlib, io, math, pickle, json, os, re, subprocess, sys
sys.dont_write_bytecode = True
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(HERE, 'build')
X = json.load(open(f'{B}/export.json')); SHIP = json.load(open(f'{HERE}/ship.json')); data = lambda n: json.load(open(f'{HERE}/../data/{n}.json'))
MAX_TILES, PALS = 768, 7                       # video memory left for backgrounds; palette row 0 belongs to the text box
FACE = dict(down=0, up=1, left=2, right=3)

# ---- data banks: nothing may cross a 32 KB bank ----
blob = bytearray(); FIRST_BANK = 8            # 0 engine, 1 scripts, 2 where the texts are, 3 battle, 4 menus, 5 and 6 the tables of those two, 7 talks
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
def squeeze(data):
    """For unpack in main.s: 1-127 that many bytes as they are; 128-254 four or more bytes again from a distance; 255 the same with a long length; 0 the end."""
    out, lit, seen, i, n = bytearray(), bytearray(), {}, 0, len(data)
    def flush():
        for k in range(0, len(lit), 127): out.append(len(lit[k:k + 127])); out.extend(lit[k:k + 127])
        lit.clear()
    while i < n:
        k = data[i:i + 4]; best = at = 0
        for p in seen.get(k, ())[-6:] if len(k) == 4 else ():
            l = 4; step = 64
            while step: 
                if i + l + step <= n and data[p + l:p + l + step] == data[i + l:i + l + step]: l += step
                else: step >>= 1
            if l > best: best, at = l, i - p
        if best:
            flush(); best = min(best, 32768); out.extend(bytes([124 + best]) if best <= 130 else b'\xff' + (best - 1).to_bytes(2, 'little')); out.extend(at.to_bytes(2, 'little'))
            for j in range(i, min(i + best, n - 3), 1 if best < 40 else 7): seen.setdefault(data[j:j + 4], []).append(j)
            i += best
        else: lit.append(data[i]); seen.setdefault(k, []).append(i); i += 1
    flush(); out.append(0); q, j = bytearray(), 0      # and straight back, to be sure
    while out[j]:
        t = out[j]; j += 1
        if t < 128: q += out[j:j + t]; j += t; continue
        l = t - 124 if t < 255 else out[j] + out[j + 1] * 256 + 1; j += 2 * (t == 255); d = out[j] + out[j + 1] * 256; j += 2
        for _ in range(l): q.append(q[-d])
    assert q == data; return bytes(out)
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

squeeze = kept(squeeze); SAVED = [0, 0]
def pack_(data): r = squeeze(bytes(data)); SAVED[0] += len(data); SAVED[1] += len(r); return put(r)
# ---- dialogue compiler ----
# saves.json: what a number in a save means. It only ever grows, so that old saves go on working.
OLD = json.load(open(f'{HERE}/saves.json')); flags, items = ({n: i for i, n in enumerate(OLD[k])} for k in ('flags', 'items')); shops, strings, scripts, conds, queue = {}, {}, {}, {}, []
def item(n): return items.setdefault(n, len(items))
VALUES = {{'False': False, 'True': True}.get(k, k): n for k, n in OLD['values'].items()}
def value(v): return VALUES.setdefault(v, len(VALUES))
def flag(n): k = flags.setdefault(n, len(flags)); return 0x600 + k if k < 256 else 0x1b00 + k        # its address
def set_(n, v): return f'.byte 5\n.word {flag(n)}\n.byte {v}'
def text(s):
    for c in s: assert ord(c) < 127, s
    return strings.setdefault(s, len(strings) + 1)
NOT_YET, SKIP = set(SHIP['later']), set(SHIP['skip'])      # things that cannot have happened in this build, and people whose errands lead out of it
def possible(c): return not any(v is not False and k in NOT_YET for k, v in (c or {}).items())
def cond(c):
    if not c: return '0'
    b = []
    for k, v in c.items():
        if k.startswith('item:'): b += [3, item(k[5:]), int(v)]
        elif k.startswith('gold:'): b += [4, int(k[5:]) & 255, int(k[5:]) >> 8, int(v)]
        elif k == '@save': b += [5, int(v)]
        else: b += [1, flag(k) & 255, flag(k) >> 8, value(v)]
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
        can, asked, todo, done = {'seen_' + p['id'] for p in X['world']['places']} | {m['push']['flag'] for m in X['maps'] if m.get('push')}, {}, [], set()
        def ask(c, by):
            for k, v in (c or {}).items():
                if v is not False and ':' not in k and k[0] != '@': asked.setdefault(k, by)
        for m in X['maps']:
            for t in m['triggers']:
                if t['kind'] == 'battle': can.add(t['flag']); todo += [t['before'], t['after']]
            can |= {c['flag'] for c in m['chests']}; todo += [t['dialogue'] for l in [m['base']] + m['variants'] if possible(l.get('if')) for t in l['talk']]
            for n in m['npcs']:
                if possible(n.get('if')) and n['id'] not in SKIP: ask(n.get('if'), m['id']); todo.append(n['dialogue']) if n['dialogue'] else None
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
    for a, b in (v.get('set') or {}).items(): out.append(set_(a, value(b)))
    if v.get('pay'): out.append(f'.byte 6\n.word {-v["pay"] & 65535}')
    if v.get('take'): out.append(f'.byte 7, {item(v["take"]["item"])}, {-v["take"]["count"] & 255}')
    g = v.get('give') or {}
    if g.get('item'): out.append(f'.byte 7, {item(g["item"])}, {g["count"]}'); notes.append([f'Received {X["itemNames"][g["item"]]} x{g["count"]}.'])
    if g.get('gold'): out.append(f'.byte 11\n.word {g["gold"]}'); notes.append([f'Received {g["gold"]} gold.'])
    if v.get('save'): out.append('.byte 9')
    if v.get('pay'): out.append(f'.byte 15, {sound_no["coin"]}')
    if v.get('sfx'): out.append(f'.byte 15, {sound_no[v["sfx"]]}')
    if v.get('dark'): out.append('.byte 16, 1')
    out += say([p for t in v['text'] for p in chunk(t)], v.get('speaker'))
    if v.get('dark') and v.get('goto') and not X['dialogues'][v['goto'].split('#')[0] if '#' in v['goto'] else f]['nodes'][v['goto'].split('#')[-1]].get('dark'): out.append('.byte 16, 0')
    for t in notes: out += [f'.byte 15, {sound_no["chest"]}'] + say([t])
    if v.get('heal'): out.append(f'.byte 12, {int(v["heal"] == "hp")}')
    if v.get('shop'): out.append(f'.byte 13, {shops.setdefault(v["shop"], len(shops))}')
    if v.get('rest'): out.append('.byte 8')
    if v.get('choices'):
        cs = [c for c in v['choices'] if possible(c.get('if'))]; assert len(cs) <= 4 and all(c['width'] < 210 for c in cs), k
        out.append(f'.byte 4, {len(cs)}'); out += [f'.word {cond(c.get("if"))}, {text(c["text"])}, {ref(c["goto"], f) if not c.get("set") else custom(f"{scripts[k]}_{j}", [set_(a, value(b)) for a, b in c["set"].items()] + [f".byte 2\n.word {ref(c['goto'], f)}"])}' for j, c in enumerate(cs)]
    elif v.get('travel'): t = v['travel']; assert t['map'] in ids, (k, 'leads to', t['map']); out.append(f'.byte 14, {ids[t["map"]]}, {t["at"][0]}, {t["at"][1]}, {FACE[t["facing"]]}')
    elif v.get('goto'): out.append(f'.byte 2\n.word {ref(v["goto"], f)}')
    return out + ['.byte 0']

# ---- sound ----
import sound
SONGS = list(dict.fromkeys([m['music'] for m in X['maps']] + [X['world']['music'], 'ride', 'flight', 'battle', 'boss'])); music, music_go, song_no, sound_no = sound.make(SONGS)
TITLE_SONG = 'town'
# ---- maps ----
gen = [f'SOUND_AT = {put(music)}\nSOUND_LEN = {len(music)}\nSOUND_GO = {music_go}\nSOUND_END = {(len(music) + 1) % 256 or 1}'] + [f'SND_{k} = {v}' for k, v in sound_no.items()]; ids = dict(OLD['maps']); [ids.setdefault(m['id'], len(ids) + 1) for m in X['maps']]; assert all(m in ids for m in OLD['maps']); people = list(dict.fromkeys(X['party'] + [n['sprite'] for m in X['maps'] for n in m['npcs']]))
extra = {}                                     # hand-made scripts
def custom(name, lines): extra[name] = lines; return name
def solidify(obj, ground):                      # blend soft shadows into the ground colour
    a = obj[..., 3:4]; return np.where(a >= 255, obj[..., :3], (obj[..., :3] * a + ground[..., :3] * (255 - a)) // 255), obj[..., 3] > 0
def shade_of(c): return .4 + .6 * np.array([int(c[j:j + 2], 16) for j in (1, 3, 5)]) / 255 if c else np.ones(3)
def group_of(ids, scene=0, boss=0): return groups.setdefault((*ids, *[0] * (4 - len(ids)), len(ids), scene, boss), f'group{len(groups)}')
groups, foes, SCENES, again = {}, {}, list(X['battle']['scenes']), {}
HOLD, DOOM = {}, {}                            # a fight that is won by lasting so many turns, and one that is lost by it
def trial(t, g):                               # a fight that may be tried again: where everybody stands after losing it, and what is said then
    if t['battle'].get('hold'): assert HOLD in ({}, t['battle']['hold']); HOLD.update(t['battle']['hold'])
    if t['battle'].get('doom'): assert DOOM in ({}, t['battle']['doom']); DOOM.update(t['battle']['doom'])
    if t['battle'].get('party') or t['battle'].get('doom'): r = t['retry']; assert len(t['battle'].get('party') or [1]) == 1; again[g] = f'\n.byte {r["at"][0]}, {r["at"][1]}, {FACE[r["facing"]]}\n.word {ref(r["dialogue"])}'
    return g
def after(t): k = f'after{len(afters)}'; afters.append(f'{k}: .word {ref(t["after"])}, {flag(t["flag"])}'); return k      # a story fight: what is said when it is won, and its flag
afters = []
def foe(n): return foes.setdefault(n, len(foes))
def zone(z):
    gl = 'power' in z; gs = [[foe(e) for e in g] for g in z['groups']]
    scr = custom(f'scr_gloom_{z["id"]}', [f'.byte 15, {sound_no["fall"]}'] + say([p for t in z['lines'] for p in chunk(t)]) + ['.byte 0']) if gl else 0
    return f'.byte {round(z["rate"] * 256)}, {SCENES.index("gloom" if gl else z["backdrop"])}, {round(z["power"] * 20) if gl else 20}, {round(z["bonus"] * 10) if gl else 10}, {z["level"] if gl else 0}\n.word {flag("seen_" + z["id"]) if gl else 0}, {scr}\n.byte {len(gs)}\n.word ' + ', '.join(group_of(g) for g in gs)
def door(to, kind='stairs'):
    snd = sound_no['door' if kind == 'door' else 'stairs']
    if to['map'] in ids:
        x, y = to['at'] if to['map'] != 'world' else ((to['at'][0] - X['world']['at'][0]) % 512, to['at'][1] - X['world']['at'][1]); return f'.byte 1, {ids[to["map"]]}, {x & 255}, {y & 255}, {FACE[to["facing"]]}, {snd}, {x >> 8}, {y >> 8}'
    return f'.byte 2\n.word {custom("scr_road", say([["Nobody answers. This place is still", "being drawn. It comes in a later", "version of this cartridge."]]) + [".byte 0"])}\n.byte 0, 0, 0, 0, 0'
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
    waiting, fixed = [], []                                 # (place, size, number) of everything that never changes
    for t in m['triggers']:
        if t['kind'] == 'battle':
            b = t['battle']; (waiting if t.get('if') else fixed).append((t['at'], t['size'], event(id(t), f'.byte 5, 0\n.word {ref(t["before"])}, {trial(t, group_of([foe(e) for e in b["enemies"]], SCENES.index(b["backdrop"]), (1 if b.get("music") == "boss" else 2) + 8 * bool(b.get("hold")) + 4 * bool(b.get("doom")) + 16 * (1 + X["party"].index(b["party"][0]) if b.get("party") else 0)))}, {after(t)}')))
        elif not t.get('if'): fixed.append((t['at'], t['size'], event(id(t), door(t['to'], t['kind']))))
    for k, c in enumerate(m['chests']):
        what = f'{c["gold"]} gold' if c.get('gold') else c['name'] + (f' x{c["count"]}' if c['count'] > 1 else '')
        get = f'.byte 6\n.word {c["gold"]}' if c.get('gold') else f'.byte 7, {item(c["item"])}, {c["count"]}'
        fixed.append((c['at'], [1, 1], event(id(c), f'.byte 4\n.word {custom(f"scr_chest_{i}_{k}", [set_(c["flag"], 1), get, f".byte 15, {sound_no['chest']}"] + say([[f"Found {what}."]]) + [".byte 0"])}\n.word {flag(c["flag"])}\n.byte 0, 0, 0')))
    def cells_of(l):
        cells = np.full(S * S, 0x80, np.uint8)
        for j, c in enumerate(l['cells']):
            if j % w < cut and j // w < h: cells[j // w * S + j % w] = (0x80 if c & 1 else 0) | (0x40 if c & 2 or c & 5 == 4 else 0)      # a counter, or, where one can walk, ice
        for at, size, n in fixed + [(t['at'], t['size'], event((t['dialogue'], *t['at']), f'.byte 3\n.word {ref(t["dialogue"])}\n.byte 0, 0, 0, 0, 0')) for t in l['talk']] + [([x, y], [1, 1], event(('belt', d), f'.byte 6, {FACE[d]}, 0, 0, 0, 0, 0, 0')) for x, y, d in l['belts']] + [(t['at'], t['size'], event(id(t), door(t['to'], t['kind'])) if t['kind'] != 'battle' else next(e for a, s, e in waiting if a == t['at'])) for t, on in zip(m['triggers'], l['open']) if on and t.get('if')]:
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
    meta = b''.join(squares); assert len(meta) <= 0x8000
    alt = cg
    if other: c = np.frombuffer(cg, '<u2').astype(int); k = shade_of(other['ambient']) / shade; alt = np.stack([np.clip((c >> 5 * j & 31) * k[j] + .5, 0, 31).astype(int) << 5 * j for j in range(3)]).sum(0).astype('<u2').tobytes()
    npcs = [n for n in m['npcs'] if possible(n.get('if')) and n['id'] not in SKIP]; assert max(sum(all(bool(v) == (k in on) for k, v in (n.get('if') or {}).items()) for n in npcs) for on in [set()] + [{k for k, v in (n.get('if') or {}).items() if v} for n in npcs]) <= 4, m['id']     # at the same time
    gen.append(f'map{i}: .byte {cut}, {h}\n.word {len(tiles)}\n.faraddr {pack_(tiles)}, {pack_(bg1.tobytes())}, {pack_(meta if wide_ else screen(maps[0]).tobytes())}, {put(cg)}, {pack_(cells.tobytes() + zones.tobytes())}\n.word ev{i}, np{i}, pt{i}, zn{i}\n.byte {m["save"] + 2 * m["rest"] + 8 * wide_}, {int(bool(other))}\n.faraddr {put(alt)}\n.word {512 if belts else 0}, {len(tiles) // 2 - 256}\n.faraddr {put(turn) if belts else 0}\n.word {f"tw{i}" if m.get("twin") else 0}, {flag(next(iter(other["if"]))) if other else 0}, {f"pu{i}" if m.get("push") else 0}')
    if m.get('twin'): t = m['twin']; gen.append(f'tw{i}: .byte ' + ', '.join(map(str, [*t['at'], int(t['axis'] == 'xy')])) + f'\n.word {flag(t["flag"])}\n.byte ' + ', '.join(map(str, [*t['seals'][0], *t['seals'][1]])))
    if m.get('push'): t = m['push']; assert not wide_ and len(t['at']) == len(t['plates']) == 2; gen.append(f'pu{i}: .word {flag(t["flag"])}\n.byte ' + ', '.join(str(v) for p in t['plates'] for v in p))
    gen.append(f'ev{i}:\n' + '\n'.join(events)); two = lambda l: b''.join(int(v).to_bytes(2, 'little') for v in l); gen.append(f'pt{i}: ' + ''.join(f'\n.word {f}\n.faraddr {put(two([len(ws)] + [v for p in ws for v in p] + [len(cs)] + [v for p in cs for v in p]))}' for _, f, ws, cs in patches) + '\n.word 0')
    gen.append(f'np{i}: .byte {len(npcs)}' + ''.join(f'\n.byte {n["at"][0]}, {n["at"][1]}, {FACE[n["facing"]]}, {people.index(n["sprite"])}\n.word {cond(n.get("if"))}, {ref(n["dialogue"]) if n["dialogue"] else 0}' for n in npcs))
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
@kept
def layers_of(ground, objects, shade=1.):
    """The two layers of a picture as 15-bit colours."""
    g, o = image(ground), image(objects); col, seen = solidify(o, g); return to15(g[..., :3]), np.where(seen, to15(col), -1)
def squares8(l, h, w): return np.ascontiguousarray(l.astype('<i2').reshape(h * 2, 8, w * 2, 8).swapaxes(1, 2)).reshape(-1, 64)
class Chunks:
    """The world in pieces of 16x16 squares. Each different piece is kept once, and there is a great deal of sea."""
    def __init__(self, first, per_bank): self.known, self.data, self.per = {}, [], per_bank; self.add(first)
    def add(self, arrays):
        k = tuple(a.tobytes() for a in arrays)
        if k not in self.known: self.known[k] = len(self.data); self.data.append(k)
        return self.known[k]
    def put(self, j): return wide(b''.join(d[j] for d in self.data))
def region(i, k, m, p):
    """One continent: its own tiles and colours. Returns the numbers of its different squares, as large as the world."""
    rx, ry, w, h = p['rect']; flat = []
    for l in layers_of(p['ground'], p['objects']):
        q = squares8(l, h, w); _, at, inv, n = np.unique(q.view('V128').reshape(-1), return_index=True, return_inverse=True, return_counts=True); flat.append((q[at].astype(int), inv.reshape(-1), n))
    print(f'  continent {k}:', *(len(u) for u, _, _ in flat), 'pieces')
    t = [thin(u, n, lim) for (u, _, n), lim in zip(flat, (530, 225))]; tiles, cg, maps = backgrounds(f'continent {k}', [u[t].reshape(-1, 8) for (u, _, _), t in zip(flat, t)])
    words = [mp.reshape(-1)[inv].reshape(h * 2, w * 2) for mp, (_, inv, _) in zip(maps, flat)]; top = words[1].reshape(-1); top[p['over']] |= 0x2000
    meta = np.concatenate([l.reshape(h, 2, w, 2).swapaxes(1, 2).reshape(-1, 4) for l in (words[1], words[0])], 1); near = np.array(list(p['near']), int) > 0; meta[~near] = 0
    u, inv = np.unique(np.concatenate([np.zeros((1, 8), int), meta]), axis=0, return_inverse=True); inv = inv.reshape(-1)[1:]; assert not u[0].any() and len(u) <= 2048; print(f'  continent {k}: {len(u)} different squares')
    gen.append(f'map{i}_{k}: .byte 0, 0\n.word {len(tiles)}\n.faraddr {pack_(tiles)}, 0, {pack_(u.astype("<u2").tobytes())}, {put(cg)}, 0\n.word ev{i}, np{i}, pt{i}, zn{i}\n.byte 5, 0\n.faraddr 0\n.word 0')
    out, seen = np.zeros((384, 512), int), np.zeros((384, 512), bool); out[ry:ry + h, rx:rx + w] = inv.reshape(h, w); seen[ry:ry + h, rx:rx + w] = near.reshape(h, w); return out, seen
def world(i, m):
    h, w = m['h'], m['w']; assert (w, h) == (512, 384); cells = np.array(m['cells'], np.uint8).reshape(h, w); zones = np.array(m['zones'], np.uint8).reshape(h, w); events, rows, full = np.zeros((h, w), np.uint8), [], cells.copy()
    for t in m['triggers']:
        e = door(t.get('to') or {'map': t['dialogue']})
        if e not in rows: rows.append(e)
        x, y = t['local']; events[y:y + t['size'][1], x:x + t['size'][0]] = rows.index(e) + 1
    assert len(rows) < 64; full |= events; what = np.where(events > 0, events | 0x80, np.where(cells == 0x80, 0, zones)).astype(np.uint8); assert zones.max() < 128
    open(f'{B}/world.bin', 'wb').write(full.tobytes() + np.where(events > 0, 0, zones).astype(np.uint8).tobytes())          # for the tests
    chunks = Chunks((np.full((16, 16), 0x8000, '<u2'), np.zeros((16, 16), np.uint8)), 64); table = np.zeros((3, 32, 32), '<u2')
    for k, p in enumerate(m['pieces']):
        ids_, seen = region(i, k, m, p); word = np.where(seen, ids_ | (cells.astype(int) & 0xc0) << 8, 0x8000).astype('<u2')
        for cy in range(24):
            for cx in range(32): s_ = np.s_[cy * 16:cy * 16 + 16, cx * 16:cx * 16 + 16]; table[k, cy, cx] = chunks.add((np.ascontiguousarray(word[s_]), np.ascontiguousarray(np.where(seen, what, 0).astype(np.uint8)[s_])))
    print(f'  world: {len(chunks.data)} different pieces of 16x16 squares'); assert len(chunks.data) < 1024; zs = [zone(z) for z in m['encounters']]
    gen.append(f'WORLD_TABLE = {put(table.tobytes())}\nWORLD_WORDS = {chunks.put(0)}\nWORLD_BYTES = {chunks.put(1)}\nWORLD = {i}\nMOOR_X = {m["mooring"][0]}\nMOOR_Y = {m["mooring"][1]}\nmap{i} = map{i}_0\nworldmaps: .word map{i}_0, map{i}_1, map{i}_2')
    gen.append(f'ev{i}:\n' + '\n'.join(rows) + f'\nnp{i}: .byte 0\npt{i}: .word 0'); gen.append(f'zn{i}: .word 0' + ''.join(f', zone_{i}_{k}' for k in range(len(zs)))); gen.extend(f'zone_{i}_{k}:\n{z}' for k, z in enumerate(zs)); flight(m)

# ---- flying ---- the same world once more for mode 7: eight pixels a square, 256 different tiles, 96 colours
SKY, HORIZON, SHIP_AT, NEAR = 60, 36, 151, .6       # the first line of the ground, where it would meet the sky, the line the ship flies over, how many pixels of ground one pixel shows there
@kept
def seen_from_above(pieces, sea):
    half = lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, 3).mean((1, 3)); pic = np.tile(half(image(sea)[..., :3].astype(float)), (384, 512, 1)).astype(np.float32); boost = np.ones((384, 512), np.int32)
    for p in pieces:
        rx, ry, w, h = p['rect']; g, o = image(p['ground']), image(p['objects']); col, seen = solidify(o, g); a = half(np.where(seen[..., None], col, g[..., :3]).astype(float)); near = np.array(list(p['near']), int).reshape(h, w) > 0
        big = near.repeat(8, 0).repeat(8, 1)[..., None]; s_ = np.s_[ry * 8:(ry + h) * 8, rx * 8:(rx + w) * 8]; pic[s_] = np.where(big, a, pic[s_])
        for x, y, mw, mh in p['marks']: boost[max(0, int(y) // 16):(int(y) + mh - 1) // 16 + 1, max(0, int(x) // 16):(int(x) + mw - 1) // 16 + 1] = 400      # towns and caves are rare, and matter
    flat = Image.fromarray(pic.clip(0, 255).astype(np.uint8)).quantize(96, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE); pal = np.array(flat.getpalette()[:288]).reshape(-1, 3); idx = np.array(flat)
    b = np.ascontiguousarray(idx.reshape(384, 8, 512, 8).swapaxes(1, 2)).reshape(-1, 64); _, at, inv = np.unique(b.view('V64').reshape(-1), return_index=True, return_inverse=True); inv = inv.reshape(-1); n = np.bincount(inv, weights=boost.reshape(-1)); u = b[at]
    print(f'  from above: {len(u)} different squares'); few = n.argsort()[::-1][:4500]; low = to15(pal.astype(int))[u]
    if len(u) > 4500:                          # the rarest ones go to their nearest neighbour first
        f = pal[u].reshape(len(u), -1).astype(np.float32); d = lambda a, b_: (a ** 2).sum(1)[:, None] + (b_ ** 2).sum(1)[None] - 2 * a @ b_.T; to = np.concatenate([few[d(f[k:k + 2000], f[few]).argmin(1)] for k in range(0, len(u), 2000)]); to[few] = few; inv = to[inv]; n = np.bincount(inv, weights=boost.reshape(-1), minlength=len(u))
    t = thin(low[few], n[few], 256); keep = np.unique(t); num = np.zeros(len(u), int); num[few] = np.searchsorted(keep, t); return (u[few][keep] + 32).astype(np.uint8).tobytes(), to15(pal.astype(int)).tolist(), num[inv].astype(np.uint8).reshape(384, 512)
def flight(m):
    global PALS
    tiles, pal, grid = seen_from_above(m['pieces'], m['sea']); tiles = tiles.ljust(16384, b'\0'); ch = Chunks((np.ascontiguousarray(grid[:16, :16]),), 128); table = np.zeros((32, 32), '<u2')
    for cy in range(24):
        for cx in range(32): table[cy, cx] = ch.add((np.ascontiguousarray(grid[cy * 16:cy * 16 + 16, cx * 16:cx * 16 + 16]),))
    print(f'  from above: {len(ch.data)} different pieces'); ship = X['ship']; word = lambda l: b''.join(int(v).to_bytes(2, 'little') for v in l)
    old, PALS = PALS, 1; st, scg, smp = backgrounds('sky', [to15(image(ship['sky'])[..., :3])]); PALS = old; assert len(st) <= 192 * 32, len(st)
    notes = [image(n) for n in ship['notes']]; ls = reduce([np.where(n[..., 3] > 127, to15(n[..., :3]), -1) for n in notes], 3); cols = sorted({int(v) for l in ls for v in np.unique(l) if v >= 0}); two, known, nmap = [bytes(16)], {}, np.zeros((32, 32), '<u2')
    for k, l in enumerate(ls):
        ix = np.where(l < 0, 0, np.searchsorted(cols, np.maximum(l, 0)) + 1)
        for y in range(3):
            for x in range(32):
                t = bytes(v for r in ix[y * 8:y * 8 + 8, x * 8:x * 8 + 8] for v in (int(sum((int(c) & 1) << 7 - j for j, c in enumerate(r))), int(sum((int(c) >> 1) << 7 - j for j, c in enumerate(r)))))
                if t not in known: known[t] = len(two) if any(t) else 0; two += [t] if any(t) else []
                nmap[(k + 1) * 8 + y, x] = known[t] | 0x2000
    # the sprites: 16x16 pieces, eight to a row of video memory
    def pal_of(pics):
        ls_ = [np.where(p[..., 3] > 127, to15(p[..., :3]), -1) for p in pics]
        if len({int(v) for l in ls_ for v in np.unique(l) if v >= 0}) > 15: ls_ = reduce(ls_, 15)
        c = sorted({int(v) for l in ls_ for v in np.unique(l) if v >= 0}); return [np.where(l < 0, 0, np.searchsorted(c, np.maximum(l, 0)) + 1) for l in ls_], [0] + c + [0] * (15 - len(c))
    (rear,), c0 = pal_of([image(ship['rear'])]); (corner,), c1 = pal_of([image(X['cornerPicture'])]); (side,), c5 = pal_of([image(ship['side'])]); small = np.zeros((16, 112), int); yy, xx = np.mgrid[0:16, 0:80]; small[:, :80] = np.where(((xx - 39.5) / 38) ** 2 + ((yy - 7.5) / 6) ** 2 < 1, np.where((xx + yy) & 1, 1, 0), 0)
    small[0:5, 80:85] = 1; small[1:4, 81:84] = 2; small[0:5, 96:101] = 1; small[1:4, 97:100] = 3; blocks = [rear[y:y + 16, f * 80 + x:f * 80 + x + 16] for f in range(3) for y in range(0, 64, 16) for x in range(0, 80, 16)] + [corner[y:y + 16, x:x + 16] for y in range(0, 48, 16) for x in range(0, 64, 16)] + [small[:, x:x + 16] for x in range(0, 112, 16)]
    sheet = np.zeros((16 * -(-len(blocks) // 8), 128), int)
    for k, b_ in enumerate(blocks): sheet[k // 8 * 16:k // 8 * 16 + 16, k % 8 * 16:k % 8 * 16 + 16] = b_
    tl = lambda a: b''.join(planar(a[y:y + 8, x:x + 8]) for y in range(0, a.shape[0], 8) for x in range(0, a.shape[1], 8)); wide_side = np.zeros((48, 128), int); wide_side[:, :48] = side
    cg = word([0] + cols + [0] * (12 + 0)) + scg[:32] + word(pal) + word([0] * (96 - len(pal))) + word(c0 + c1 + [0, int(to15(np.array([16, 24, 48]))), 0x7fff, int(to15(np.array([248, 64, 56])))] + [0] * 12)
    obj = tl(sheet); assert len(obj) <= 16384; raw = dict(fly_m7=tiles, fly_sky=st, fly_note=b''.join(two), fly_obj=obj, side_obj=tl(wide_side)); gen.append(''.join(f'{k} = {pack_(v)}\n{k}_len = {len(v)}\n' for k, v in raw.items()) + f'fly_smap = {pack_(smp[0].astype("<u2").tobytes() + bytes(2048 - smp[0].size * 2))}\nfly_nmap = {pack_(nmap.tobytes())}\nfly_cg = {put(cg)}\nfly_cg_len = {len(cg)}\nside_pal = {put(word(c5))}\nM7_TABLE = {put(table.tobytes())}\nM7_BYTES = {ch.put(0)}')
    lines = [NEAR * (SHIP_AT - HORIZON) / (l - HORIZON) for l in range(SKY, 224)]; assert len(lines) == 164
    def table_of(a): v = [int(round(math.cos(a * math.pi / 128) * s * 256)) & 65535 for s in lines]; return bytes([SKY, 0, 0, 255]) + word(v[:127]) + bytes([0x80 + 37]) + word(v[127:]) + b'\0'
    gen.append('costab: .faraddr ' + ', '.join(put(table_of(a)) for a in range(256))); gen.append('sintab: .byte ' + ', '.join(str(min(255, round(abs(math.sin(a * math.pi / 128)) * 255))) for a in range(256)))
    haze = [(3, round(17 * (1 - k / 15) ** 1.5), round(9 * (1 - k / 15) ** 1.5)) for k in range(15)]; gen.append(f'hazetab: .byte {SKY}, $e0, $e0\n' + '\n'.join(f'.byte {n}, {0x60 | a}, {0x80 | b_}' for n, a, b_ in haze) + f'\n.byte 1, $e0, $e0, 0\nmodetab: .byte {SKY}, $09, 1, $07, 0\nSHIP_LINE = {SHIP_AT}')

title = image(X['title'])[..., :3]
tiles, cg, maps = backgrounds('title', [to15(title)])
gen.append(f'map0: .byte 16, 14\n.word {len(tiles)}\n.faraddr {pack_(tiles)}, {pack_(screen(maps[0]).tobytes())}, {pack_(bytes(8192))}, {put(cg)}, {pack_(bytes([0x80] * 1024 + [0] * 1024))}\n.word 0, np0, pt0, 0\n.byte 0, 0\n.faraddr 0\n.word 0, 0\n.faraddr 0\n.word 0, 0, 0\nnp0: .byte 0\npt0: .word 0')
for m in X['maps']: header(ids[m['id']], m)
# ---- places on the map page ---- found by their doors in the world; the map numbers say where the party is while it is inside
SPOTS = [dict(id=p['id'], name=p['name'], at=p['at'], maps=[]) for p in X['world']['places'] if any(t['at'] == p['at'] and 'to' in t and t['to']['map'] in ids for t in X['world']['triggers']) or p['id'] in X['chapters'][-1]['places']]; inside = {}
for s in SPOTS:
    todo = [t['to']['map'] for t in X['world']['triggers'] if t['at'] == s['at'] and 'to' in t and t['to']['map'] in ids]
    while todo:
        n = todo.pop()
        if n == 'world' or n in inside: continue
        inside[n] = s; m = next(m for m in X['maps'] if m['id'] == n); todo += [t['to']['map'] for t in m['triggers'] if 'to' in t and t['to']['map'] in ids]
for _ in X['maps']:                            # and what is only reached through a talk, by its way back
    for m in X['maps']:
        if m['id'] not in inside: s = next((inside[t['to']['map']] for t in m['triggers'] if 'to' in t and t['to']['map'] in inside), None); inside.update({m['id']: s} if s else {})
by_id = sorted(ids, key=ids.get); gen.append('mapseen: .word 0, ' + ', '.join(str(flag('seen_' + inside[n]['id'])) if n in inside else '0' for n in by_id))
world(ids['world'], X['world'])
custom('scr_ride_no', [f'.byte 15, {sound_no["deny"]}'] + say([['The striders will not stop here.']]) + ['.byte 0'])
custom('scr_call_no', [f'.byte 15, {sound_no["deny"]}'] + say([['You whistle. Nothing comes. The', 'striders know better.']]) + ['.byte 0'])
gen.append(f'F_STRIDER = {flag("has_strider")}\nF_SHIP = {flag("has_airship")}\nSONG_ride = {song_no["ride"]}\nSONG_flight = {song_no["flight"]}')
custom('scr_title', [f'.byte 4, 2\n.word {cond({"@save": True})}, {text("Continue")}, scr_continue\n.word 0, {text("New game")}, scr_new', '.byte 0'])
custom('scr_new', ['.byte 10, 1', '.byte 0']); custom('scr_continue', ['.byte 10, 2', '.byte 0'])
custom('scr_woke', say([['You wake by the Great Lamp. Someone', 'carried you here, and kept half your', 'gold for the trouble.']]) + ['.byte 0'])
body = []
while queue: k = queue.pop(0); body.append((k, compile_node(k)))
gen.append(f'mapsong: .byte ' + ', '.join(str(song_no[k]) for k in [TITLE_SONG] + [{**{m['id']: m['music'] for m in X['maps']}, 'world': X['world']['music']}[n] for n in sorted(ids, key=ids.get)]))
gen.append('maptable: .word ' + ', '.join(f'map{i}' for i in range(len(ids) + 1)))
gen += afters
for g, l in groups.items(): gen.append(f'{l}: .byte ' + ', '.join(map(str, g)) + again.get(l, ''))

def person(id):
    im = image(X['sprites'][id]); c = to15(im[..., :3]); seen = im[..., 3] > 127; cols = sorted(set(int(v) for v in np.unique(c[seen]))); assert len(cols) <= 15, id
    idx = np.where(seen, np.searchsorted(cols, c) + 1, 0); data = b''.join(planar(idx[y:y + 8, f * 16 + x:f * 16 + x + 8]) for f in range(6) for y in range(0, 32, 8) for x in (0, 8))
    return f'.faraddr {put(data)}, {put(b"".join(int(v).to_bytes(2, "little") for v in [0] + cols + [0] * (15 - len(cols))))}'
bird = image(X['birds']); c = to15(bird[..., :3]); cols = sorted(set(int(v) for v in np.unique(c[bird[..., 3] > 127]))); assert len(cols) <= 15; idx = np.where(bird[..., 3] > 127, np.searchsorted(cols, c) + 1, 0)
gen.append(f'birds = {put(b"".join(planar(idx[y:y + 8, x:x + 8]) for y in range(0, 96, 8) for x in range(0, 128, 8)))}\nbirdpal = {put(b"".join(int(v).to_bytes(2, "little") for v in [0] + cols + [0] * (15 - len(cols))))}')
gen.append('people:\n' + '\n'.join(person(p) for p in people))
talks = []                                     # a bank of its own
for k, l in scripts.items(): talks.append(f'{l}:  ; {"#".join(k)}\n' + '\n'.join(dict(body)[k]))
for l, c in extra.items(): talks.append(f'{l}:\n' + '\n'.join(c))
for c, l in conds.items(): talks.append(f'{l}: .byte ' + ', '.join(map(str, c)))
open(f'{B}/widths.h', 'w').write(', '.join(str(g[0] + 1) for g in X['font']))
texts = '\n'.join(['texts: .faraddr 0'] + [f'.faraddr {put(s.encode() + bytes(1))}' for s in strings]) + '\n'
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
assert len(flags) < 766 and '' not in flags and len(items) <= 128 and len(strings) < 10900
open(f'{B}/strings.inc', 'w').write(texts)
print(f'  packed: {SAVED[0] // 1024} KB became {SAVED[1] // 1024}')
def words_right(l): return '\n'.join(('.word' + re.sub(r'(?<![$\w])([a-z]\w*)', r'.loword(\1)', x[5:]) if x.startswith('.word') else x) for g in l for h in g.split('\n') for x in re.sub(r'^(\w+:)\s*(\.word)', r'\1\n\2', h).split('\n')) + '\n'
open(f'{B}/gen.inc', 'w').write(words_right(gen)); open(f'{B}/talks.inc', 'w').write(words_right(talks))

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
json.dump(dict(songs=song_no, sounds=sound_no, flags=flags, maps=ids, values={str(k): v for k, v in VALUES.items()}, items=items, foes=foes, at={k: flag(k) for k in flags}, world=X['world']['at'], mooring=X['world']['mooring'], glooms=[k + 1 for k, z in enumerate(X['world']['encounters']) if 'power' in z]), open(f'{B}/names.json', 'w'))
print(f'hollowlight.sfc: {size // 1024} KB, pictures {len(blob) // 1024} KB, engine {used("CODE")}, maps {used("SCRIPT")}, talks {used("TALKS")} of 32768 bytes, {len(strings)} texts, {len(scripts)} dialogue nodes, {len(flags)} flags, {len(items)} things')
