#!/usr/bin/env python3
"""Plays all of Chapter 1 on the ROM, from power-on to the relit lamp, and checks what happens.
Usage: play.py [snes9x|bsnes] [part] [folder for pictures]. Parts: town, mine, queen; without one it plays all three in a row.
moves tries everything one can do in a fight, and losing one. plain plays without cheats, to see that the chapter is neither a walk nor a wall.
A part that runs alone starts from the battery that the part before it left in build/ (so run the whole thing in snes9x once first)."""
import sys
from drive import Play, SNES
args = [a for a in sys.argv[1:]]; core = next((a for a in args if a in ('snes9x', 'bsnes')), 'snes9x'); only = next((a for a in args if a in ('town', 'mine', 'queen', 'moves', 'plain')), None); Play.shots = next((a for a in args if '/' in a), None)
def check(what, ok): print(('ok   ' if ok else 'FAIL ') + what, flush=True); assert ok, what
def menu(g): g.press('start'); g.run(130); assert g.mode == 'menu' and g.word(8) == 15, 'the menu did not open'
def entry(g, n):
    for _ in range(n): g.press('down', 2, 8)
    g.press('a', 2, 60)
def leave(g, b='b'):
    for _ in range(12):
        if g.mode == 'map': break
        g.press(b, 2, 60)
    g.steady()
def until(g, mode, n=300):
    for _ in range(n):
        if g.mode == mode and g.word(8) == 15: return
        g.run()
    raise AssertionError(f'no {mode}')
def keep(g, n): open(f'{SNES}/build/{core}_{n}.srm', 'wb').write(g.sram())
def begin(n):
    g = Play(core, sram=open(f'{SNES}/build/snes9x_{n}.srm', 'rb').read()); g.run(150); g.press('a'); g.run(60); g.steady(); return g

def town():
    g = Play(core); g.run(150); g.shot('title'); check('title, without "Continue" on an empty battery', g.word(0x92) == 1 and g.word(0x4e) == 2)
    g.press('a'); g.run(60); g.steady(); check('a new game starts in Wickhollow', g.where[0] == 'wickhollow' and g.gold == 60 and g.item('herb') > 0 and [g.hero(i)['hp'] for i in range(4)] == [62, 48, 74, 42])
    g.go(13, 15); g.press('up'); g.press('a'); g.run(70); g.shot('osric')
    tune = lambda n: g.word(0x984) == g.names['songs'].get(n, 0); check('the town tune plays', tune('town'))
    herbs = g.item('herb'); g.talk(1, 0); check('Osric: a question, then the promise', g.flag('heard_why') == 1 and g.flag('osric_deal') > 1 and g.item('herb') == herbs + 3)
    g.go(20, 7); g.steady(); oil = g.item('lamp_oil'); g.go(9, 6); g.use('down'); g.shot('chest_open'); check("the chest in Osric's house", g.item('lamp_oil') == oil + 2)
    g.press('a'); g.run(20); check('  only opens once', not g.box and g.item('lamp_oil') == oil + 2); g.go(5, 8); g.steady()
    # cheats, from the menu
    menu(g); g.shot('menu'); entry(g, 6); g.shot('cheats')
    for _ in range(5): g.press('right', 2, 20)
    g.press('down', 2, 8); g.press('left', 2, 20); check('the cheats page multiplies EXP and gold, up to x20', (g.byte(0x7e8), g.byte(0x7e9)) == (5, 5)); g.press('b', 2, 60); leave(g)
    # out into the world
    g.go(12, 23); g.steady(); check('through the gate, out into the world', g.where[0] == 'world' and tune('world')); g.shot('world')
    for _ in range(12):
        g.go(28, 165); g.go(18, 172)
        if g.fights > 3: break
    lv = g.hero(0)['level']; check(f'{g.fights} fights won on foot: level {lv}, {g.gold} gold', g.fights > 3 and all(r == 0 for _, _, r in g.log) and lv > 3 and g.gold > 400)
    menu(g); entry(g, 5); check('the menu saves outdoors', g.sram()[0x1fe:0x200] == b'HM'); g.run(100); leave(g)
    g.go(23, 168); g.steady(); check('and back into town', g.where[0] == 'wickhollow')
    # a night at the inn
    g.go(20, 17); g.steady(); gold = g.gold; g.go(3, 5); g.use('up', 0); h = [g.hero(i) for i in range(4)]; check('a night at the inn costs 10 gold and heals everybody', g.gold == gold - 10 and all(x['hp'] == x['maxhp'] and x['mp'] == x['maxmp'] for x in h)); way_out(g)
    # shops
    g.go(5, 7); g.steady(); g.go(*keeper(g)); g.face('up'); g.press('a'); g.talk(); until(g, 'menu'); g.run(20); g.shot('shop'); gold = g.gold; s = g.hero(1)
    g.press('a', 2, 40); g.press('a', 2, 60); g.shot('shop_wear'); g.press('a', 2, 60); n = g.hero(1); check('the smith: a rapier for Sable, put on at once', g.gold == gold - 85 and n['gear'][0] == g.names['items']['duel_rapier'] and g.item('rapier') == 1)
    g.press('right', 2, 60); g.shot('sell'); mine_ = g.names['items']['rapier']
    for _ in range(sum(g.byte(0x700 + i) > 0 for i in range(mine_))): g.press('down', 2, 8)
    g.press('a', 2, 40); g.press('a', 2, 60); check('  and the old one sold', g.gold > gold - 85 and g.item('rapier') == 0); g.press('b', 2, 60); g.steady_talk(); way_out(g)
    g.go(5, 16); g.steady(); g.go(*keeper(g)); g.face('up'); g.press('a'); g.talk(); until(g, 'menu'); g.run(20); gold = g.gold; g.press('a', 2, 60); g.shot('magic'); g.press('a', 2, 60); check('the back room: Wren learns Hamstring', g.hero(0)['learned'] == 1 and g.gold == gold - 70); g.press('b', 2, 60); g.press('b', 2, 60); g.steady_talk(); way_out(g)
    # the blue lamp, and switching off
    g.go(16, 13); g.face('up'); g.press('a'); g.run(100); g.press('a', 2, 30); g.talk(0); where = g.where; gold = g.gold; h = [g.hero(i) for i in range(4)]; keep(g, 'town')
    g.lib.retro_reset(); g.run(150); check('"Continue" after switching off and on', g.word(0x92) == 1 and g.word(0x4e) == 4); g.press('a'); g.run(60); g.steady()
    check('  the game goes on where it was saved, party and all', g.where == where and g.gold == gold and [g.hero(i) for i in range(4)] == h); return g
def way_out(g): x, y = next((x, y) for y in range(31, 6, -1) for x in range(32) if g.cell(x, y) & 63 and not g.cell(x, y) & 0x80); g.go(x, y); g.steady(); assert g.where[0] == 'wickhollow'
def keeper(g): k = next((g.word(0x860 + i), g.word(0x880 + i)) for i in range(8, 16, 2) if g.word(0x800 + i)); return k[0], k[1] + 2
def steady_talk(g):
    for _ in range(200):
        g.run()
        if g.mode == 'map' and g.word(8) == 15: break
    g.run(12); g.talk(); g.steady()
Play.steady_talk = steady_talk

def mine(g=None):
    g = g or begin('town'); g.go(12, 23); g.steady(); g.go(48, 127); g.steady(); check('over the bridge to Cinder Cave', g.where[0] == 'cinder_cave' and g.word(0x984) == g.names['songs']['cave']); g.shot('cave')
    g.go(14, 3); g.use('up'); check('an iron sabre in a chest', g.item('iron_sabre') == 1)
    menu(g); entry(g, 1); g.press('a', 2, 60); g.press('a', 2, 60); g.shot('equip'); g.press('a', 2, 60); check('the menu puts it on Wren', g.hero(0)['gear'][0] == g.names['items']['iron_sabre']); g.press('b', 2, 60); g.press('b', 2, 60); leave(g)
    g.go(15, 2); g.steady(); check('down to the galleries', g.where[0] == 'cinder_galleries'); g.shot('galleries')
    check('  roots close the way', g.way(26, 4) is None and g.way(17, 4) is None); g.go(3, 16); g.use('up', 0); g.go(17, 4); g.use('up', 0); check('  two coals in two braziers open the east room', g.flag('cg_b0') == 1 and g.flag('cg_b1') == 1 and g.way(24, 10) is not None); g.shot('brazier')
    g.go(24, 10); g.use('up'); check('  there is no third coal', g.flag('cg_b2') == 0); g.go(3, 16); g.use('up', 0); g.go(24, 10); g.use('up', 0); check('  one fetched back, and the stairs are free', g.flag('cg_b0') == 0 and g.flag('cg_b2') == 1); g.go(26, 3); g.steady()
    check('down to the works', g.where[0] == 'cinder_works'); g.go(6, 15); g.use('up', 0); g.go(8, 16); g.use('right', 0); g.steady(); check('the first lever sends the cart to the office', g.where == ('cinder_works', 14, 8)); g.shot('works')
    n = g.fights; g.through = [(17, y) for y in range(3, 11)]; g.go(19, 5); check(f'the Foreman is beaten ({g.log[-1][1]} turns)', g.flag('foreman_down') == 1 and g.fights > n); g.use('up', 0); check('  and his lever pulled', g.flag('cw_s2') == 1)
    g.go(14, 7); g.through = (); g.use('left', 0); g.steady(); g.go(8, 16); g.use('right', 0); g.steady(); check('the cart goes down', g.where == ('cinder_works', 24, 17))
    g.go(26, 15); g.use('up', 0); keep(g, 'mine'); check('saved by the lamp', g.sram()[0x1fe:0x200] == b'HM'); return g

def queen(g=None):
    g = g or begin('mine'); g.go(29, 15); g.steady(); check('down to the depths', g.where[0] == 'cinder_depths'); g.go(7, 8); g.use('up'); h = [g.hero(i) for i in range(4)]; check('the warm spring heals', all(x['hp'] == x['maxhp'] and x['mp'] == x['maxmp'] for x in h)); g.shot('depths')
    g.go(9, 5); g.through = [(9, 5), (10, 5)]; check(f'the Briar Queen is beaten ({g.log[-1][1]} turns)', g.flag('queen_down') == 1); g.shot('queen_gone')
    g.go(9, 2); g.use('up'); check('the ember', g.item('ember_shard') == 1); g.go(5, 9); g.use('up', 0); g.steady(); check('up the shaft to daylight', g.where[0] == 'cinder_cave'); g.go(10, 15); g.steady()
    g.go(23, 168); g.steady(); check('home', g.where[0] == 'wickhollow'); g.go(13, 15); g.use('up'); g.steady(); g.shot('lamp_lit')
    check('Osric lights the Great Lamp: Chapter 1 is done', g.flag('lamp_lit') == 1 and g.flag('chapter1_done') == 1 and g.item('ember_shard') == 0 and g.word(0xd2) == 1)
    menu(g); entry(g, 4); g.shot('story'); g.press('b', 2, 60); leave(g); return g

def moves(g=None):
    g = begin('town'); g.go(12, 23); g.steady(); seen, tunes = set(), set()
    def ready():                                                # give back what was spent, so that the fight goes on
        for i in range(4):
            a = 0x790 + i * 20; g.poke(a + 4, g.byte(a + 8)); g.poke(a + 5, g.byte(a + 9)); g.poke(a + 6, g.byte(a + 10)); g.poke(a + 7, g.byte(a + 11))
        e = g.c('battle', 'ehp')
        for k in range(4):
            if g.word(e + 2 * k): g.poke(e + 2 * k, 232); g.poke(e + 2 * k + 1, 3)
    def think(g, u):
        tunes.add(g.word(0x984))
        todo = [t for t in plan if t[0] == u and t not in seen]
        if len(seen) == len(plan): return False
        if not todo: g.choose(4); g.settle(); return True
        ready(); _, r, what = todo[0]; seen.add(todo[0]); mp = g.hero(u)['mp']
        if what == 'twice': g.choose(1); g.settle(); g.press('a', 2, 8); g.settle(); g.press('a', 2, 8); g.settle(); g.shot('dual'); g.press('a', 2, 8); g.settle(); g.press('a', 2, 8)
        else:
            g.choose(r); g.settle(12)
            if what is not None: g.choose(what); g.settle(12)
            if g.b('hands'): g.shot(f'aim{u}{r}{what}'); g.press('a', 2, 8)
        g.run(30); g.shot(f'move{u}{r}{what}'); g.settle(); return True
    plan = [(0, 0, None), (0, 1, None), (0, 2, 0), (1, 0, None), (1, 2, 0), (1, 2, 1), (1, 1, 'twice'), (2, 0, None), (2, 1, None), (2, 2, 0), (2, 4, None), (3, 1, None), (3, 2, 0), (3, 3, 0)]
    for h in range(4): g.poke(0x790 + h * 20, 30)
    Play.fight, whole = (lambda self: whole(self, think)), Play.fight
    for _ in range(6):
        g.go(28, 165); g.go(18, 172)
        if len(seen) == len(plan): break
    Play.fight = whole; print('     not seen:', [p for p in plan if p not in seen], g.log[-9:]); check(f'every kind of move, in {g.fights} fights', len(seen) == len(plan) and all(r == 0 for *_, r in g.log))
    check('with the battle tune, and then the old one', tunes == {g.names['songs']['battle']} and g.word(0x984) == g.names['songs']['world']); fled = []
    def run(self, u): fled.append(u); ready(); self.press('up', 2, 8); self.press('a', 2, 8); self.settle(); return True
    Play.fight = lambda self: whole(self, run); n = g.fights
    while g.fights < n + 3: g.go(28, 165); g.go(18, 172)
    check(f'got away from three fights, after {len(fled)} tries', all(r == 1 for *_, r in g.log[-3:]))
    Play.fight = whole; home = tuple(g.word(0x7ea + 2 * i) for i in range(3)); gold = g.gold
    for i in range(4): g.poke(0x794 + i * 20, 1); g.poke(0x795 + i * 20, 0); g.poke(0x790 + i * 20, 1)
    Play.move = lambda self, u: (self.choose(4), self.run(8))       # only ever defend
    for _ in range(8):
        g.go(28, 165)
        if g.where[0] != 'world' or g.log[-1][2] == 2: break
        g.go(18, 172)
    g.steady(); g.shot('after_defeat'); print('     ', g.log[-4:], g.where, [g.hero(i)['hp'] for i in range(4)]); check('a lost fight: back to the last safe place, on their feet', g.log[-1][2] == 2 and all(g.hero(i)['hp'] for i in range(4))); print('    ', g.where, 'gold', gold, '->', g.gold); return g

def plain(g=None):
    g = Play(core); g.run(150); g.press('a'); g.run(60); g.steady(); g.go(13, 15); g.use('up', 1, 0); g.go(12, 23); g.steady()
    while g.hero(0)['level'] < 4: g.go(28, 165); g.go(18, 172)
    print('     level 4 after', len(g.log), 'fights,', g.gold, 'gold,', g.frames // 3600, 'minutes; lost', sum(r == 2 for *_, r in g.log)); check('without cheats the first levels take a while, and can be won', 4 <= len(g.log) < 40 and sum(r == 2 for *_, r in g.log) < 2); return g

if only: g = dict(town=town, mine=mine, queen=queen, moves=moves, plain=plain)[only]()
else: g = queen(mine(town()))
print(f'{core}: all good after {g.frames} frames and {g.fights} fights')
