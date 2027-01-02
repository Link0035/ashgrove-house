"""Somebody to hold the controller: walks by the shortest way, fights, reads, shops. Used by play.py."""
from collections import deque
from emu import Emu, SNES
DIR = dict(down=(0, 1), up=(0, -1), left=(-1, 0), right=(1, 0))
class Play(Emu):
    shots = None
    def __init__(self, core, **k):
        super().__init__(core, **k); raw = open(f'{SNES}/build/world.bin', 'rb').read(); self.world_cells = raw[:512 * 384]; self.world_zones = raw[512 * 384:]; self.glooms = self.names['glooms']; self.fights = 0; self.log = []
    def shot(self, n):
        if self.shots: self.image().save(f'{self.shots}/snes_{n}.png')
    def steady(self, limit=700):
        for _ in range(limit):
            self.run()
            if self.mode == 'fight': self.fight()
            if self.mode == 'map' and self.word(8) == 15 and not self.word(0x8e0) and self.word(0x54) + 1: return
        raise AssertionError('the screen never came back')
    def cell(self, x, y):
        if self.where[0] == 'world': c = self.world_cells[y * 512 + x] if 0 <= x < 512 and 0 <= y < 384 and (x, y) != self.ship else 0x80; return c & 0x3f if c & 0xc0 == 0xc0 and self.riding else c
        n = 64 if self.word(0x958) else 32; return self.byte(0x10000 + y * n + x) if 0 <= x < n and 0 <= y < n else 0x80
    def npc(self, x, y): return any(self.word(0x800 + i) and (self.word(0x860 + i), self.word(0x880 + i)) == (x, y) for i in range(8, 16, 2))
    def nearest(self, good):
        """The closest place one can get to for which good(x, y) holds."""
        at = self.where[1:]; seen = {at}; q = deque([at])
        while q:
            p = q.popleft()
            if good(*p): return p
            for dx, dy in DIR.values():
                n = (p[0] + dx, p[1] + dy)
                if n not in seen and not self.cell(*n) & 0xbf: seen.add(n); q.append(n)
    def way(self, tx, ty):
        m, x, y = self.where; came = {(x, y): None}; q = deque([(x, y)])
        while q:
            p = q.popleft()
            if p == (tx, ty): break
            for d, (dx, dy) in DIR.items():
                n = (p[0] + dx, p[1] + dy)
                if n not in came and not self.cell(*n) & 0x80 and not self.npc(*n) and (n == (tx, ty) or not self.cell(*n) & 63 or self.passable(n)): came[n] = (p, d); q.append(n)
        if (tx, ty) not in came: return None
        path = []; p = (tx, ty)
        while came[p]: p, d = came[p]; path.append(d)
        return path[::-1]
    def zones(self, x, y): return self.world_zones[y * 512 + x]
    @property
    def ship(self):
        """Where the airship is moored, if it is."""
        if not self.byte(0x600 + self.names['flags']['has_airship']): return None
        at = (self.word(0x7f0), self.word(0x7f2)); return at if any(at) else tuple(self.names['mooring'])
    @property
    def riding(self): return self.word(0x7ee)
    through = ()
    def passable(self, n): return n in self.through        # events one may step on along the way
    def go(self, tx, ty, hook=None):
        """Walk there by the shortest way, around doors and people, fighting whatever turns up. Stops early if the map changes."""
        m = self.where[0]
        for _ in range(900):
            if self.where[0] != m: return
            if self.where[1:] == (tx, ty): self.run(20); self.talk() if self.mode == 'map' and self.box else None; self.steady(); self.talk(); self.steady(); return     # a fight may start on the last step
            path = self.way(tx, ty); assert path is not None, f'no way to {tx},{ty} from {self.where}'
            if hook: hook()
            n = self.fights
            for d in path:
                at = self.where[1:]; self.hold('b', d)
                for _ in range(40):
                    self.run()
                    if self.where[1:] != at or self.where[0] != m or self.mode != 'map' or self.box: break
                self.hold()
                if self.box: self.talk()
                self.steady()
                if abs(self.where[1] - at[0]) + abs(self.where[2] - at[1]) > 1: return          # a door back into the same map
                if self.where[0] != m or self.fights != n: break
        raise AssertionError('walked too long')
    def face(self, d): self.press(d, 2, 2); self.steady()
    answers = ()                                         # a list of picks for questions that come up on the way
    def talk(self, *picks):
        """Read to the end, taking the given choices in turn (numbers, counted from the top)."""
        picks = list(picks)
        for _ in range(900):
            self.run(2)
            if self.mode != 'map': return
            if self.word(8) != 15: continue
            if not self.box: self.run(8)
            if self.mode != 'map': return
            if not self.box and self.word(8) == 15: assert not picks, 'a choice never came'; return
            if self.word(0x92):
                assert picks or self.answers, 'an unexpected choice'
                for _ in range((picks or self.answers).pop(0)): self.press('down')
            self.press('a', 2, 2)
        raise AssertionError('the talk never ended')
    def use(self, d, *picks):
        self.face(d); self.press('a'); self.run(12); assert self.box or self.word(8) != 15, f'nothing to talk to at {self.where}'; self.talk(*picks)
    # ---- fights ----
    def b(self, n, i=0): return self.byte(self.c('battle', n) + i)
    def fight(self, think=None):
        """Attack, heal whoever is low, until the map is back. think(self, unit) may choose something else first."""
        self.fights += 1; turns = quiet = 0             # a long fight is fine, one in which nobody gets a turn any more is not
        while quiet < 1500 and turns < 400:
            if self.mode != 'fight': break
            quiet += 1
            if self.word(8) == 15 and self.b('hy') and not self.b('hands'):
                u = self.b('active'); turns += 1; quiet = 0
                if not (think and think(self, u)): self.move(u)
            elif self.b('hands'): self.press('a', 2, 6)
            else: self.press('a', 2, 2) if self.b('ending') or self.b('foes_') and not self.b('facesOn') else self.run(2)
        else: self.image().save(f'{SNES}/build/stuck.png'); raise AssertionError(f'the fight never ended, {turns} turns, {quiet} steps since the last: ' + str({n: self.b(n) for n in ('hy', 'hands', 'active', 'ending', 'foes_', 'facesOn', 'fxOn')}))
        for _ in range(300):
            if self.word(8) == 15 and self.mode == 'map': break
            self.run()
        self.last = self.byte(0x96b); self.log.append((self.byte(0x960), turns, self.last)); return self.last
    def choose(self, n):
        """Move the pointer down n entries and confirm."""
        for _ in range(n): self.press('down', 2, 6)
        self.press('a', 2, 8)
    def settle(self, n=400):
        for _ in range(n):
            if self.mode != 'fight' or self.b('hy') or self.b('hands'): break
            self.run()
    def move(self, u):
        h = [self.hero(i) for i in range(4)]; low = min((i for i in range(4) if h[i]['hp']), key=lambda i: h[i]['hp'] / h[i]['maxhp'])
        if h[low]['hp'] < h[low]['maxhp'] * .45 and u == 3 and h[3]['mp'] >= 9: self.choose(2); self.settle(); self.choose(2); self.settle(); self.press('a', 2, 6)        # Mend All
        elif h[low]['hp'] < h[low]['maxhp'] * .45 and self.item('herb'):
            self.choose(3); self.settle(); self.press('a', 2, 6); self.settle(); alive = [i for i in range(4) if h[i]['hp']]
            for _ in range((alive.index(low) - alive.index(u)) % len(alive)): self.press('down', 2, 6)
            self.press('a', 2, 6)
        elif u == 0 and self.b('momentum') == 3: self.choose(1); self.settle(); self.press('a', 2, 6)
        elif u in (1, 3) and h[u]['mp'] >= 20: self.choose(2); self.settle(); self.choose(0 if u == 1 else 0); self.settle(); self.press('a', 2, 6)
        else: self.choose(0); self.settle(); self.press('a', 2, 6)
        self.run(4)
