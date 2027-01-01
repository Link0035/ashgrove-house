#!/usr/bin/env python3
"""Plays the ROM from power-on and checks what happens. Usage: play.py [snes9x|bsnes] [folder for pictures]"""
import sys
from collections import deque
from emu import Emu
core = sys.argv[1] if len(sys.argv) > 1 else 'snes9x'; shots = sys.argv[2] if len(sys.argv) > 2 else None
DIR = dict(down=(0, 1), up=(0, -1), left=(-1, 0), right=(1, 0))
class Play(Emu):
    def shot(self, n):
        if shots: self.image().save(f'{shots}/snes_{n}.png')
    def steady(self, limit=400):
        for _ in range(limit):
            self.run()
            if self.word(8) == 15 and not self.word(0x8e0): return
        raise AssertionError('the screen never came back')
    def cell(self, x, y): return self.byte(0x10000 + y * 32 + x) if 0 <= x < 32 and 0 <= y < 32 else 0x80
    def npc(self, x, y): return any(self.word(0x800 + i) and (self.word(0x860 + i), self.word(0x880 + i)) == (x, y) for i in range(8, 16, 2))
    def go(self, tx, ty):
        """Walk there by the shortest way, around doors and people."""
        m, x, y = self.where; came = {(x, y): None}; q = deque([(x, y)])
        while q:
            p = q.popleft()
            if p == (tx, ty): break
            for d, (dx, dy) in DIR.items():
                n = (p[0] + dx, p[1] + dy)
                if n not in came and not self.cell(*n) & 0x80 and not self.npc(*n) and (n == (tx, ty) or not self.cell(*n) & 63): came[n] = (p, d); q.append(n)
        assert (tx, ty) in came, f'no way to {tx},{ty} in {m}'
        path = []; p = (tx, ty)
        while came[p]: p, d = came[p]; path.append(d)
        for d in reversed(path):
            at = self.where[1:]; self.hold(d)
            for _ in range(30):
                self.run()
                if self.where[1:] != at or self.where[0] != m: break
            self.hold(); self.steady()
    def face(self, d): self.press(d, 2, 2); self.steady()
    def talk(self, *picks):
        """Read to the end, taking the given choices in turn (numbers, counted from the top)."""
        picks = list(picks)
        for _ in range(900):
            self.run(2)
            if self.word(8) != 15: continue
            if not self.box: self.run(6)
            if not self.box and self.word(8) == 15: assert not picks, 'a choice never came'; return
            if self.word(0x92):
                assert picks, 'an unexpected choice'
                for _ in range(picks.pop(0)): self.press('down')
            self.press('a', 2, 2)
        raise AssertionError('the talk never ended')
    def use(self, d, *picks):
        self.face(d); self.press('a'); self.run(8); assert self.box, f'nothing to talk to at {self.where}'; self.talk(*picks)

def check(what, ok): print(('ok   ' if ok else 'FAIL ') + what); assert ok, what
g = Play(core); g.run(130); g.shot('title'); check('title, without "Continue" on an empty battery', g.word(0x92) == 1 and g.word(0x4e) == 2)
g.press('a'); g.run(60); g.steady(); check('a new game starts in Wickhollow', g.where[0] == 'wickhollow' and g.gold == 60 and g.item('herb') > 0)
g.go(13, 15); g.press('up'); g.press('a'); g.run(70); g.shot('osric')
herbs = g.item('herb'); g.talk(1, 0); check('Osric: a question, then the promise', g.flag('heard_why') == 1 and g.flag('osric_deal') > 1 and g.item('herb') == herbs + 3)
g.use('up'); x, y = g.where[1:]; g.hold('up'); g.run(40); g.hold(); check('nobody walks through Osric', g.where[1:] == (x, y))
for door, house, out in (((5, 7), 'wick_gear', (5, 8)), ((12, 6), 'wick_item', (12, 7)), ((5, 16), 'wick_magic', (5, 17))):
    g.go(*door); g.steady(); check(f'door to {house}', g.where[0] == house); k = next((g.word(0x860 + i), g.word(0x880 + i)) for i in range(8, 16, 2) if g.word(0x800 + i))
    g.go(k[0], k[1] + 2); g.face('up'); g.press('a'); g.run(60); g.shot(house); g.talk(); check('  the keeper talks across the counter', g.flag('met_' + house) == 1)
    way = next((x, y) for y in range(31, -1, -1) for x in range(32) if g.cell(x, y) & 63 and not g.cell(x, y) & 0x80 and y > k[1] + 2); g.go(*way); g.steady(); check('  and back out', g.where == ('wickhollow', *out))
g.go(20, 7); g.steady(); oil = g.item('lamp_oil'); g.go(9, 6); g.shot('chest_shut'); g.use('down'); g.shot('chest_open'); check("the chest in Osric's house", g.item('lamp_oil') == oil + 2)
g.press('a'); g.run(20); check('  only opens once', not g.box and g.item('lamp_oil') == oil + 2); g.go(5, 8); g.steady()
g.go(20, 17); g.steady(); g.go(3, 5); g.use('up', 0); check('a night at the inn costs 10 gold', g.gold == 50); g.shot('inn'); g.go(4, 9) if g.cell(4, 9) & 63 else None; g.steady(); check('leaving the inn', g.where[0] == 'wickhollow')
g.go(16, 13); g.face('up'); g.press('a'); g.run(100); g.press('a', 2, 30); g.shot('save'); g.talk(0); where = g.where; battery = g.sram(); check('the save lamp writes to the battery', battery[0x1fe:0x200] == b'HL')
g.go(12, 23); g.run(20); check('the road out says it is not finished', g.box); g.shot('road'); g.talk()
g.press('start'); g.run(60); check('Start shows the purse', g.box); g.talk()
# switch off and on again
g.lib.retro_reset(); g.run(130); check('"Continue" after switching off and on', g.word(0x92) == 1 and g.word(0x4e) == 4); g.shot('continue')
g.press('a'); g.run(60); g.steady(); check('  the game goes on where it was saved', g.where == where and g.gold == 50 and g.item('herb') == herbs + 3)
g.go(20, 7); g.steady(); g.run(5); g.shot('chest_later'); g.go(9, 6); g.face('down'); g.press('a'); g.run(20); check('  and the chest is still open', not g.box)
g.go(5, 8); g.steady(); g.go(7, 10); g.hold('b', 'right'); x = g.word(0x820); n = 0
while g.word(0x820) < x + 128 and n < 200: g.run(); n += 1
g.hold(); check(f'running eight tiles with the whole party takes {n} frames (32 and a start)', n <= 35)
print(f'{core}: all good after {g.frames} frames')
