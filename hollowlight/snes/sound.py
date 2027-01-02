"""Turns the web game's songs and effects (build/sound.json, from js/audio.js) into the memory of the sound processor. make(songs wanted) -> bytes, start, song and effect numbers."""
import json, math, os, re
import numpy as np
from spc import assemble
HERE = os.path.dirname(os.path.abspath(__file__)); RATE, TICK, ORIGIN, ECHO = 32000, .004, 0x200, 0xa0
LOUD = 110                                     # a gain of 1 in the web game's music
DECAY = [1e9, 38, 28, 24, 19, 14, 12, 9.4, 7.1, 5.9, 4.7, 3.5, 2.9, 2.4, 1.8, 1.5, 1.2, .88, .74, .59, .44, .37, .29, .22, .18, .15, .11, .092, .074, .055, .037, .018]      # seconds to silence
CLOCK = [0, 16, 21, 25, 31, 42, 50, 63, 83, 100, 125, 167, 200, 250, 333, 400, 500, 667, 800, 1000, 1300, 1600, 2000, 2700, 3200, 4000, 5300, 6400, 8000, 10700, 16000, 32000]

# ---- samples ----
def brr(x, loop):
    """16-bit samples to the chip's own compression; loop = first sample of the part that repeats, or None."""
    x = np.round(np.asarray(x) * 32767 / 2).astype(int); assert len(x) % 16 == 0 and (loop is None or loop % 16 == 0); out = bytearray(); p1 = p2 = 0
    for b in range(0, len(x), 16):
        best = None
        for f in ((0,) if b == 0 or b == loop else range(4)):
            for sh in range(13):
                a, c, data, err = p1, p2, [], 0
                for s in x[b:b + 16]:
                    s = int(s); guess = (0, a * 15 / 16, a * 61 / 32 - c * 15 / 16, a * 115 / 64 - c * 13 / 16)[f]; n = max(-8, min(7, round((s - guess) * 2 / (1 << sh)))); v = int((n << sh) // 2 + math.floor(guess)); v = max(-16384, min(16383, v)); err += (v - s) ** 2; data.append(n & 15); a, c = v, a
                    if best and err >= best[0]: break
                else:
                    best = (err, f, sh, data, a, c)
        _, f, sh, data, p1, p2 = best; last = b + 16 == len(x); out.append(sh << 4 | f << 2 | (3 if loop is not None else 1) * last); out += bytes(data[i] << 4 | data[i + 1] for i in range(0, 16, 2))
    return bytes(out)
def wave(amps, n=64):
    t = np.arange(n) / n * 2 * np.pi; v = sum(a * np.sin(k * t) for k, a in amps.items()); return v / abs(v).max() * .85
def square(h): return {k: 1 / k for k in range(1, h, 2)}
def triangle(h): return {k: (-1) ** (k // 2) / k ** 2 for k in range(1, h, 2)}
def saw(h): return {k: 1 / k for k in range(1, h)}
def brass():
    """A saw through a filter that opens on the attack and closes a little, then holds."""
    n = 64 * 90; t = np.arange(n + 64) / RATE; cut = np.where(t < .035, 900 + t / .035 * 3300, 2500 + 1700 * np.exp(-(t - .035) / .05)); v = sum(np.sin(2 * np.pi * k * 500 * t) / k / np.sqrt(1 + (k * 500 / cut) ** 4) for k in range(1, 30)); v = v / abs(v).max() * .85
    v[n:] = v[n - 64:n]; return v, n
def noise(n, seed): return np.random.default_rng(seed).uniform(-1, 1, n)
def lowpass(x, f0, f1):
    y = np.zeros(len(x)); a = b = 0
    for i, s in enumerate(x): k = 1 - math.exp(-2 * math.pi * f0 * (f1 / f0) ** (i / len(x)) / RATE); a += k * (s - a); b += k * (a - b); y[i] = b
    return y
def drums():
    n = 4160; t = np.arange(n) / RATE; f = 130 * (40 / 130) ** (t / .13); ph = np.cumsum(f) / RATE; kick = 2 / np.pi * np.arcsin(np.sin(2 * np.pi * ph)) * np.exp(-t * 26); kick[:64] += lowpass(noise(64, 3), 3000, 800) * .5
    n = 3840; t = np.arange(n) / RATE; sn = lowpass(noise(n, 1), 5000, 1200); sn = sn / abs(sn).max() * np.exp(-t * 30) + .35 * np.sin(2 * np.pi * (190 * t - 300 * t * t)) * np.exp(-t * 45)
    n = 1120; t = np.arange(n) / RATE; hat = np.diff(noise(n + 2, 2), n=2) * np.exp(-t * 90)
    return [v / abs(v).max() * .9 for v in (kick, sn, hat)]
SAMPLES = ['square', 'triangle', 'sawtooth', 'brass', 'square_', 'triangle_', 'sawtooth_', 'kick', 'snare', 'hat']      # those with _ have half as many samples to a turn, for the high notes of effects
def samples():
    b, at = brass(); loops = [(wave(f(20)), 0) for f in (square, triangle, saw)] + [(b, at)] + [(wave(f(11), 32), 0) for f in (square, triangle, saw)] + [(d, None) for d in drums()]
    return [(brr(x, l), l) for x, l in loops]

# ---- songs and effects ----
NOTE = dict(c=0, d=2, e=4, f=5, g=7, a=9, b=11); LOW = 24                                                    # note 1 = c1
def number(n): m = re.fullmatch(r'([a-g])([#b]?)(\d)', n); return NOTE[m[1]] + (m[2] == '#') - (m[2] == 'b') + int(m[3]) * 12 + 12 - LOW + 1
def pitch(f, turn=64): v = round(f * turn / RATE * 4096); assert 0 < v < 16384, f; return v
def decay(sec): return 0xe0 | min(range(1, 32), key=lambda i: abs(math.log(DECAY[i] / sec)))
def level(v): return max(1, min(127, round(v)))
def word(v): return [v & 255, v >> 8 & 255]
def song(s, place):
    """One song as bytes that will stand at place."""
    six = 60 / s['bpm'] / 4; voices = []
    sides = iter([(1, 1), (1.15, .8), (.8, 1.15), (1, 1)])
    for kind, vol, line in s['voices']:
        raw = line.split(' '); loop = max(0, raw.index('|')) if '|' in raw else 0; notes = [n.split(':') for n in raw if n != '|']; data = [(0 if p == '-' else number(p), int(l)) for p, l in notes]; l, r = next(sides)
        table = [0xe0 | 9] * 33 if kind == 'brass' else [0xe0] + [decay(max(.02, k * six * .85)) for k in range(1, 33)]
        v = dict(src=SAMPLES.index(kind), adsr=0x80 | 7 << 4 | 13, data=data, loop=loop, table=table)
        if kind == 'brass' and vol > .1: voices += [{**v, 'l': vol * 1.2, 'r': vol * .7, 'flags': 5}, {**v, 'l': vol * .7, 'r': vol * 1.2, 'flags': 6}]        # the tune: two players, a little apart
        else: voices.append({**v, 'l': vol * l, 'r': vol * r, 'flags': 4 if kind == 'brass' else 0})
    if s.get('drums'):
        bars = s['drums'] if isinstance(s['drums'], list) else [s['drums']]; steps = ''.join(bars); first = (s.get('drumLoop') or 0) * 16; data, loop = [], 0
        for part in (steps[:first], steps[first:]):
            if part is steps[first:] or len(data): loop = len(data)
            i = 0
            while i < len(part):
                n = 1
                while i + n < len(part) and part[i + n] == '.': n += 1
                data.append(('.ksh'.index(part[i]), n)); i += n
        if not first: loop = 0
        voices.append(dict(src=0, adsr=0, data=data, loop=loop, table=[0] * 33, l=0, r=0, flags=0x80))
    assert len(voices) <= 6; tempo = round(TICK / six * 65536); head = word(tempo) + [256 - math.ceil(3.3 * tempo / 256), math.ceil(.3 / six), len(voices)]; at = place + len(head) + 11 * len(voices); body = b''; rows = []; seen = {}
    def put(b):
        nonlocal body
        if b not in seen: seen[b] = at + len(body); body += b
        return seen[b]
    for v in voices:
        t = put(bytes(v['table'])); d = put(bytes(x for n in v['data'] for x in n) + b'\xff'); rows += [v['src'], v['adsr'], level(v['l'] * LOUD), level(v['r'] * LOUD), v['flags'], *word(t), *word(d), *word(d + v['loop'] * 2)]
    return bytes(head + rows) + body
def clock(f): f = max(16, min(32000, f * 2.5)); i = next(k for k in range(1, 31) if CLOCK[k + 1] >= f); return i + math.log(f / CLOCK[i]) / math.log(CLOCK[i + 1] / CLOCK[i])
def effect(events):
    """Two lines of events, for voices 6 and 7. Noise goes to the second; where too much sounds at once, the oldest gives way."""
    lines, busy = ([], []), [0, 0]; hiss = [(e['t'], e['t'] + e['len']) for e in events if e['kind'] == 'noise']
    for e in sorted(events, key=lambda e: (e['t'], e['kind'] != 'noise', -e['vol'])):
        t = e['t']; ticks = max(1, min(255, round(e['len'] / TICK)))
        if e['kind'] == 'noise': k = 1; a, b = clock(e['f0']) * 256, clock(e['f1']) * 256; src = 0x80; vol = e['vol'] * max(.55, min(1, math.sqrt(math.sqrt(e['f0'] * e['f1']) / 9000)))
        else: src = SAMPLES.index(e['type'] + '_'); a, b = pitch(e['f0'], 32), pitch(e['f1'], 32); k = 0 if busy[0] <= t or any(x <= t < y for x, y in hiss) or (busy[1] > t and busy[0] <= busy[1]) else 1; vol = e['vol'] * (1.5 if e['type'] == 'triangle' else 1)
        busy[k] = t + e['len'] * .6; lines[k].append((t, [src, *word(round(a)), *word(round((b - a) / ticks) & 65535), decay(e['len'] * .85), level(vol * LOUD * 2), ticks]))
    out = []
    for l in lines:
        b, now = [], 0
        for t, row in l: w = max(1, round(t / TICK) - now); assert w < 255; now += w; b += [w] + row
        out.append(bytes(b + [255]) if b else b'')
    return out

def make(wanted):
    D = json.load(open(f'{HERE}/build/sound.json')); fx = ['blip'] + [k for k in D['effects'] if k != 'blip']; smp = samples()
    names = dict(NSONGS=len(wanted), NFX=len(fx), ECHO=ECHO); setup = [0x5c, 255, 0x0c, 127, 0x1c, 127, 0x2c, 34, 0x3c, 34, 0x0d, 40, 0x2d, 0, 0x3d, 0, 0x4d, 0x3f, 0x6d, ECHO, 0x7d, (256 - ECHO) // 8]
    for i, c in enumerate((-1, 8, 23, 36, 36, 23, 8, -1)): setup += [i << 4 | 15, c & 255]                    # the echo loses its high notes
    sine = [round(math.sin(math.pi * i / 32) * 255) for i in range(32)]; pitches = [v for n in range(1, 72) for v in word(pitch(440 * 2 ** ((n - 1 + LOW - 69) / 12)))]
    kit = [v for src, vol, f in ((7, .7, 1), (8, .26, 1), (9, .09, 1)) for v in (level(vol * LOUD), level(vol * LOUD), *word(4096 * f), src, 0, 0, 127)]       # no envelope: the sample fades by itself
    src = open(f'{HERE}/sound.spc').read(); dummy = dict(songtab=0x1000, fxtab=0x1000, drumtab=0x1000, sine=0x1000, pitches=0x1000, setup=0x1000); code, _ = assemble(src, ORIGIN, {**names, **dummy}); out = bytearray(); base = ORIGIN + len(code); where = {}
    def put(b): out.extend(b); return base + len(out) - len(b)
    where['setup'] = put(bytes(setup + [255])); where['sine'] = put(bytes(sine)); where['pitches'] = put(bytes(pitches)); where['drumtab'] = put(bytes(kit))
    tab = []
    for s in wanted: b = song(D['songs'][s], base + len(out)); tab += word(put(b))
    songs_end = base + len(out); where['songtab'] = put(bytes(tab)); tab = []
    for k in fx:
        for l in effect(D['effects'][k]): tab += word(put(l)) if l else [0, 0]
    where['fxtab'] = put(bytes(tab)); d = []; 
    for b, loop in smp: at = put(b); d += word(at) + word(at + (loop or 0) // 16 * 9)
    out.extend(bytes(-(base + len(out)) % 256)); where['setup_dir'] = put(bytes(d)); i = out.index(bytes(setup)); out[i + len(setup)] = 255; assert base + len(out) <= ECHO * 256, hex(base + len(out))
    # the directory's page goes into the setup table, in place of the pair that switches modulation off (it is off anyway)
    k = i + setup.index(0x2d); assert setup[setup.index(0x2d) + 1] == 0; out[k:k + 2] = bytes([0x5d, where['setup_dir'] >> 8])
    code, lab = assemble(src, ORIGIN, {**names, **{k: v for k, v in where.items() if k != 'setup_dir'}})
    print(f'  sound: driver {len(code)}, {len(wanted)} songs, {len(fx)} effects, samples {sum(len(b) for b, _ in smp)}, {len(code) + len(out)} bytes in all'); return code + bytes(out), lab['start'], {s: i + 1 for i, s in enumerate(wanted)}, {s: i + 1 for i, s in enumerate(fx)}
if __name__ == '__main__': print(make(['town', 'world', 'cave', 'battle', 'boss'])[2:])
