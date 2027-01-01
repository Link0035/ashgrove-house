#!/usr/bin/env python3
"""Step 2 of the SNES build: pictures -> 4bpp tiles and palettes, dialogue -> script bytes, then assemble, link and add a checksum."""
import base64, io, json, os, re, subprocess, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(HERE, 'build')
X = json.load(open(f'{B}/export.json'))
MAX_TILES, PALS = 768, 7                       # video memory left for backgrounds; palette row 0 belongs to the text box
FACE = dict(down=0, up=1, left=2, right=3)

# ---- data banks: nothing may cross a 32 KB bank ----
blob = bytearray(); FIRST_BANK = 2
def put(data):
    if len(blob) % 0x8000 + len(data) > 0x8000: blob.extend(b'\0' * (-len(blob) % 0x8000))
    at = len(blob); blob.extend(data); return f'${(FIRST_BANK + at // 0x8000) << 16 | 0x8000 + at % 0x8000:06x}'

# ---- pictures ----
def image(url): return np.array(Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')).astype(int)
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
def backgrounds(name, layers):
    """layers: 15-bit colour arrays with -1 for see-through. Returns tile data, palettes and one word array per layer."""
    n = 105
    while True:
        small = reduce(layers, n)
        cut = lambda l: [(y, x, l[y:y + 8, x:x + 8]) for y in range(0, l.shape[0], 8) for x in range(0, l.shape[1], 8)]
        tiles = [cut(l) for l in small]; bins = pack([frozenset(int(v) for v in np.unique(t) if v >= 0) for ts in tiles for _, _, t in ts])
        if bins is not None: break
        n -= 4
        if n < 16: sys.exit(f'{name}: too many colours')
    if n < 90: small, bins = cluster(layers, tiles, bins); tiles = [cut(l) for l in small]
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
    print(f'  {name}: {len(data)} tiles, {sum(map(len, pals))} colours' + (' (regrouped)' if n < 90 else ''))
    if len(data) > MAX_TILES: sys.exit(f'{name}: {len(data)} tiles, only {MAX_TILES} fit')
    cg = b''.join(int(v).to_bytes(2, 'little') for p in pals for v in [0] + p + [0] * (15 - len(p))); return b''.join(data), cg, maps
def slot(x, y): return ((y >> 5) * 2 + (x >> 5)) * 1024 + (y & 31) * 32 + (x & 31)
def screen(words):
    out = np.zeros(4096, '<u2')
    for y, r in enumerate(words):
        for x, v in enumerate(r): out[slot(x, y)] = v
    return out

# ---- dialogue compiler ----
flags, items, strings, scripts, conds, queue = {}, {n: i for i, n in enumerate(X['itemIds'])}, {}, {}, {}, []
VALUES = {False: 0, True: 1}
def value(v): return VALUES.setdefault(v, len(VALUES))
def flag(n): return flags.setdefault(n, len(flags))
def text(s):
    for c in s: assert ord(c) < 127, s
    return strings.setdefault(s, f'str{len(strings)}')
NOT_YET = {'chapter1_done', 'lamp_lit', 'chapter8_done', 'item:ember_shard'}      # things that cannot have happened in this build
def possible(c): return not any(v is True and k in NOT_YET for k, v in (c or {}).items())
def cond(c):
    if not c: return '0'
    b = []
    for k, v in c.items():
        if k.startswith('item:'): b += [3, items[k[5:]], int(v)]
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
def compile_node(k):
    f, n = k; d = X['dialogues'][f]; out = []
    routes = d['start'] if n == '' else d['nodes'][n].get('branch')
    if routes:
        for b in routes:
            if possible(b.get('if')): out.append(f'.byte 3\n.word {cond(b.get("if"))}, {ref(b["goto"], f)}')
        return out + ['.byte 0']
    v = d['nodes'][n]; notes = []
    for a, b in (v.get('set') or {}).items(): out.append(f'.byte 5, {flag(a)}, {value(b)}')
    if v.get('pay'): out.append(f'.byte 6\n.word {-v["pay"] & 65535}')
    if v.get('take'): out.append(f'.byte 7, {items[v["take"]["item"]]}, {-v["take"]["count"] & 255}')
    g = v.get('give') or {}
    if g.get('item'): out.append(f'.byte 7, {items[g["item"]]}, {g["count"]}'); notes.append([f'Received {X["itemNames"][g["item"]]} x{g["count"]}.'])
    if g.get('gold'): out.append(f'.byte 6\n.word {g["gold"]}'); notes.append([f'Received {g["gold"]} gold.'])
    if v.get('save'): out.append('.byte 9')
    out += say([p for t in v['text'] for p in chunk(t)], v.get('speaker'))
    for t in notes: out += say([t])
    if v.get('shop'): out += say([['(The shelves are still being unpacked.', 'Shops open in a later version', 'of this cartridge.)']])
    if v.get('rest'): out.append('.byte 8')
    if v.get('choices'):
        cs = [c for c in v['choices'] if possible(c.get('if'))]; assert len(cs) <= 4 and all(c['width'] < 210 for c in cs), k
        out.append(f'.byte 4, {len(cs)}'); out += [f'.word {cond(c.get("if"))}, {text(c["text"])}, {ref(c["goto"], f)}' for c in cs]
    elif v.get('goto'): out.append(f'.byte 2\n.word {ref(v["goto"], f)}')
    return out + ['.byte 0']

# ---- maps ----
gen = []; ids = {m['id']: i + 1 for i, m in enumerate(X['maps'])}; people = list(dict.fromkeys(X['party'] + [n['sprite'] for m in X['maps'] for n in m['npcs']]))
extra = {}                                     # hand-made scripts
def custom(name, lines): extra[name] = lines; return name
def solidify(obj, ground):                      # blend soft shadows into the ground colour
    a = obj[..., 3:4]; return np.where(a >= 255, obj[..., :3], (obj[..., :3] * a + ground[..., :3] * (255 - a)) // 255), obj[..., 3] > 0
def header(i, m):
    amb = np.array([int(m['ambient'][j:j + 2], 16) for j in (1, 3, 5)]) if m.get('ambient') else np.array([255] * 3)
    shade = .4 + .6 * amb / 255; layers = []
    for p in m['pics']:
        g, o = image(p['ground']), image(p['objects']); col, seen = solidify(o, g)
        layers += [to15((g[..., :3] * shade).astype(int)), np.where(seen, to15((col * shade).astype(int)), -1)]
    tiles, cg, maps = backgrounds(m['id'], layers); w2 = m['w'] * 2
    def top(k): w = maps[k * 2 + 1].copy(); [w.__setitem__((o // w2, o % w2), w[o // w2, o % w2] | 0x2000) for o in m['pics'][k]['over']]; return screen(w)
    bg1 = top(0); cells = np.full(1024, 0x80, np.uint8); events = []
    for j, c in enumerate(m['cells']): cells[j // m['w'] * 32 + j % m['w']] = (0x80 if c & 1 else 0) | (0x40 if c & 2 else 0)
    def event(at, size, row):
        events.append(row); assert len(events) < 64
        for y in range(at[1], at[1] + size[1]):
            for x in range(at[0], at[0] + size[0]):
                if x < 32 and y < 32 and not cells[y * 32 + x] & 63: cells[y * 32 + x] |= len(events)
    for t in m['triggers']:
        to = t['to']
        if to['map'] in ids: event(t['at'], t['size'], f'.byte 1, {ids[to["map"]]}, {to["at"][0]}, {to["at"][1]}, {FACE[to["facing"]]}, 0')
        else: event(t['at'], t['size'], f'.byte 2\n.word {custom("scr_road", say([["The road goes on, but the world beyond", "the trees is still being drawn.", "It comes in the next version."]]) + [".byte 0"])}\n.byte 0, 0, 0')
    patches = []
    for k, c in enumerate(m['chests']):
        new = top(k + 1); diff = np.nonzero(new != bg1)[0]; label = f'patch_{i}_{k}'; patches.append((label, flag(c['flag']), [(int(d) * 2, int(new[d])) for d in diff]))
        what = c['name'] + (f' x{c["count"]}' if c['count'] > 1 else '')
        event(c['at'], [1, 1], f'.byte 4\n.word {custom(f"scr_chest_{i}_{k}", [f".byte 5, {flag(c["flag"])}, 1", f".byte 7, {items[c["item"]]}, {c["count"]}"] + say([[f"Found {what}."]]) + [".byte 0"])}\n.byte {flag(c["flag"])}\n.word {label}')
    for t in m['talk']: event(t['at'], t['size'], f'.byte 3\n.word {ref(t["dialogue"])}\n.byte 0, 0, 0')
    npcs = [n for n in m['npcs'] if possible(n.get('if'))]; assert len(npcs) <= 4, m['id']
    gen.append(f'map{i}: .byte {m["w"]}, {m["h"]}\n.word {len(tiles)}\n.faraddr {put(tiles)}, {put(bg1.tobytes())}, {put(screen(maps[0]).tobytes())}, {put(cg)}, {put(cells.tobytes())}\n.word ev{i}, np{i}, pt{i}')
    gen.append(f'ev{i}:\n' + '\n'.join(events)); gen.append(f'pt{i}: ' + ''.join(f'\n.word {l}' for l, _, _ in patches) + '\n.word 0')
    for l, f, ws in patches: gen.append(f'{l}: .byte {f}\n.word {len(ws)}\n' + '\n'.join(f'.word ${a:04x}, ${w:04x}' for a, w in ws))
    gen.append(f'np{i}: .byte {len(npcs)}' + ''.join(f'\n.byte {n["at"][0]}, {n["at"][1]}, {FACE[n["facing"]]}, {people.index(n["sprite"])}\n.word {cond(n.get("if"))}, {ref(n["dialogue"])}' for n in npcs))

title = image(X['title'])[..., :3]; blank = {'id': 'title', 'w': 16, 'h': 14}
tiles, cg, maps = backgrounds('title', [to15(title)]); cells = put(bytes([0x80] * 1024))
gen.append(f'map0: .byte 16, 14\n.word {len(tiles)}\n.faraddr {put(tiles)}, {put(screen(maps[0]).tobytes())}, {put(bytes(8192))}, {put(cg)}, {cells}\n.word 0, np0, pt0\nnp0: .byte 0\npt0: .word 0')
for i, m in enumerate(X['maps'], 1): header(i, m)
custom('scr_title', [f'.byte 4, 2\n.word {cond({"@save": True})}, {text("Continue")}, scr_continue\n.word 0, {text("New game")}, scr_new', '.byte 0'])
custom('scr_new', ['.byte 10, 1', '.byte 0']); custom('scr_continue', ['.byte 10, 2', '.byte 0'])
body = []
while queue: k = queue.pop(0); body.append((k, compile_node(k)))
gen.append('maptable: .word ' + ', '.join(f'map{i}' for i in range(len(ids) + 1)))

def person(id):
    im = image(X['sprites'][id]); c = to15(im[..., :3]); seen = im[..., 3] > 127; cols = sorted(set(int(v) for v in np.unique(c[seen]))); assert len(cols) <= 15, id
    idx = np.where(seen, np.searchsorted(cols, c) + 1, 0); data = b''.join(planar(idx[y:y + 8, f * 16 + x:f * 16 + x + 8]) for f in range(6) for y in range(0, 32, 8) for x in (0, 8))
    return f'.faraddr {put(data)}, {put(b"".join(int(v).to_bytes(2, "little") for v in [0] + cols + [0] * (15 - len(cols))))}'
gen.append('people:\n' + '\n'.join(person(p) for p in people))
for k, l in scripts.items(): gen.append(f'{l}:  ; {"#".join(k)}\n' + '\n'.join(dict(body)[k]))
for l, c in extra.items(): gen.append(f'{l}:\n' + '\n'.join(c))
for c, l in conds.items(): gen.append(f'{l}: .byte ' + ', '.join(map(str, c)))
for s, l in strings.items(): gen.append(f'{l}: .byte ' + ', '.join(str(ord(c)) for c in s + '\0'))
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
gen.append('startitems: .byte ' + ', '.join(f'{items[i]}, {n}' for i, n in X['items'].items()) + ', 255'); assert len(flags) < 256 and len(items) <= 128
gen = [re.sub(r'^(\w+:)\s*(\.word)', r'\1\n\2', l) for g in gen for l in g.split('\n')]
open(f'{B}/gen.inc', 'w').write('\n'.join(('.word' + re.sub(r'(?<![$\w])([a-z]\w*)', r'.loword(\1)', l[5:]) if l.startswith('.word') else l) for g in gen for l in g.split('\n')) + '\n')

run = lambda *a: subprocess.run(a, check=True, cwd=HERE)
run('ca65', 'main.s', '-o', 'build/main.o', '-I', 'build', '-l', 'build/main.lst'); run('ld65', '-C', 'rom.cfg', '-o', 'build/code.bin', '-Ln', 'build/labels.txt', '-m', 'build/map.txt', 'build/main.o')
rom = bytearray(open(f'{B}/code.bin', 'rb').read()); assert len(rom) == 0x10000, len(rom)
rom += blob; size = 1 << max(18, (len(rom) - 1).bit_length()); rom += b'\xff' * (size - len(rom))
rom[0x7fd7] = size.bit_length() - 11; rom[0x7fdc:0x7fe0] = b'\xff\xff\0\0'; total = sum(rom) & 0xffff
rom[0x7fdc:0x7fe0] = (total ^ 0xffff).to_bytes(2, 'little') + total.to_bytes(2, 'little')
open(f'{HERE}/hollowlight.sfc', 'wb').write(rom); used = re.search(r'SCRIPT\s+\w+\s+\w+\s+(\w+)', open(f'{B}/map.txt').read().split('Segment list')[1])
json.dump(dict(flags=flags, maps=ids, values={str(k): v for k, v in VALUES.items()}, items=items), open(f'{B}/names.json', 'w'))
print(f'hollowlight.sfc: {size // 1024} KB, pictures {len(blob) // 1024} KB, script bank {int(used[1], 16)} of 32768 bytes, {len(scripts)} dialogue nodes, {len(flags)} flags')
