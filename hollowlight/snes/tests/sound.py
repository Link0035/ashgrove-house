#!/usr/bin/env python3
"""Listens to the ROM: records every tune and every effect and compares them with the notes of the web game. Usage: sound.py [snes9x|bsnes] [folder for wave files]"""
import json, sys, wave
import numpy as np
from emu import Emu, SNES
sys.path.insert(0, SNES)
from sound import number, LOW
core = next((a for a in sys.argv[1:] if a in ('snes9x', 'bsnes')), 'snes9x'); out = next((a for a in sys.argv[1:] if '/' in a), None); RATE = 32000; bad = 0
D = json.load(open(f'{SNES}/build/sound.json')); g = Emu(core); g.run(200); S, F = g.names['songs'], g.names['sounds']
def record(frames, song=0, fx=0):
    g.poke(0x984, 0); g.run(50); g.tape = bytearray(); g.poke(0x984, song); g.poke(0x986, fx); g.run(frames); a = np.frombuffer(bytes(g.tape), '<i2').reshape(-1, 2).astype(float); g.tape = None; return a
def keep(a, n):
    if out: w = wave.open(f'{out}/{n}_{core}.wav', 'wb'); w.setparams((2, 2, RATE, 0, 'NONE', '')); w.writeframes(a.astype('<i2').tobytes())
for name, n in S.items():
    s = D['songs'][name]; six = 60 / s['bpm'] / 4; secs = min(26 if core == 'snes9x' else 14, six * 300); a = record(int(secs * 60), song=n); keep(a, name); m = a.sum(1); start = np.argmax(abs(m) > 60) / RATE; hit = total = 0
    for v, (kind, vol, line) in enumerate(s['voices']):
        t = 0; good = all_ = 0
        for p, l in (x.split(':') for x in line.split(' ') if x != '|'):
            l = int(l) * six; at = start + t; t += l
            if p == '-' or l < .16 or at + l + .05 > secs: continue                                 # shorter ones cannot be told apart in the mix
            k = max(.11, min(l, .3)); x = m[int((at + .012) * RATE):int((at + .012 + k) * RATE)]; f = 440 * 2 ** ((number(p) - 1 + LOW - 69) / 12); i = np.arange(len(x)) / RATE; win = np.hanning(len(x)); power = lambda f: abs((x * win * np.exp(-2j * np.pi * f * i)).sum())
            all_ += 1; d = max(.06, 1.6 / k / f); good += power(f) > 1.15 * max(power(f * (1 + d)), power(f / (1 + d)))
        hit += good; total += all_
        if good < all_ * .8: print(f'    voice {v} ({kind}): only {good} of {all_} notes stand out')
    ok = hit / total > .8 and abs(a).max() < 32000; bad += not ok; print('ok  ' if ok else 'FAIL', f'{name}: {hit} of {total} notes where the web game has them, peak {abs(a).max() / 327.67:.0f}%, loudness {np.sqrt((a ** 2).mean()):.0f}', flush=True)
for name, n in F.items():
    e = D['effects'][name]; long = max(x['t'] + x['len'] for x in e); a = record(int(long * 60) + 25, fx=n); keep(a, 'fx_' + name); r = np.sqrt((a ** 2).mean(1)); loud = np.nonzero(np.convolve(r, np.ones(160) / 160, 'same') > 150)[0]; got = (loud[-1] - loud[0]) / RATE if len(loud) else 0
    ok = len(loud) and .3 * long < got < 1.35 * long + .08 and abs(a).max() < 32000; bad += not ok; print('ok  ' if ok else 'FAIL', f'{name}: {got:.2f} s of {long:.2f}, peak {abs(a).max() / 327.67:.0f}%', flush=True)
print('all good' if not bad else f'{bad} wrong'); sys.exit(bad > 0)
