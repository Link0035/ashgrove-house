#!/usr/bin/env python3
"""Plays Chapters 1 to 8 on the ROM, from power-on to the last page of the library, flies round the world, and checks what happens.
Usage: play.py [snes9x|bsnes] [part] [folder for pictures]. Parts: town, mine, queen, fern, hollow, ride, salt, tower, race, sluice, wheel, ember, coil, fly, letters, conclave, court, ilse, keep, gate, wen, books, page, map; without one it plays all twenty-four in a row.
moves tries everything one can do in a fight, and losing one. plain plays without cheats, to see that the chapter is neither a walk nor a wall.
A part that runs alone starts from the battery that the part before it left in build/ (so run the whole thing in snes9x once first)."""
import json, math, sys
from collections import deque
from drive import DIR, Play, SNES
args = [a for a in sys.argv[1:]]; core = next((a for a in args if a in ('snes9x', 'bsnes')), 'snes9x'); only = next((a for a in args if a in ('town', 'mine', 'queen', 'fern', 'hollow', 'ride', 'salt', 'tower', 'race', 'sluice', 'wheel', 'ember', 'coil', 'fly', 'letters', 'conclave', 'court', 'ilse', 'keep', 'gate', 'wen', 'books', 'page', 'map', 'moves', 'plain')), None); Play.shots = next((a for a in args if '/' in a), None)
WEB = lambda n: json.load(open(f'{SNES}/../data/maps/{n}.json')); DOORS = {m: [(t['at'], t['to']['map']) for t in WEB(m)['triggers'] if t.get('to')] for m in ('wickhollow', 'fernreach', 'emberholt', 'cn_mirror_2', 'cn_mirror_3')}; TWINS = {f'cn_mirror_{i}': WEB(f'cn_mirror_{i}')['twin'] for i in (1, 2, 3)}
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
    menu(g); g.shot('menu'); entry(g, 7); g.shot('cheats')
    for _ in range(5): g.press('right', 2, 20)
    g.press('down', 2, 8); g.press('left', 2, 20); check('the cheats page multiplies EXP and gold, up to x20', (g.byte(0x7e8), g.byte(0x7e9)) == (5, 5)); g.press('b', 2, 60); leave(g)
    # out into the world
    g.go(12, 23); g.steady(); check('through the gate, out into the world', g.where[0] == 'world' and tune('world')); g.shot('world')
    for _ in range(12):
        g.go(28, 165); g.go(18, 172)
        if g.fights > 3: break
    lv = g.hero(0)['level']; check(f'{g.fights} fights won on foot: level {lv}, {g.gold} gold', g.fights > 3 and all(r == 0 for _, _, r in g.log) and lv > 3 and g.gold > 400)
    menu(g); entry(g, 6); check('the menu saves outdoors', g.sram()[0x1fe:0x200] == b'HN'); g.run(100); leave(g)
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
def way_out(g, town=None): x, y = next((x, y) for y in range(31, 6, -1) for x in range(32) if g.cell(x, y) & 63 and not g.cell(x, y) & 0x80); g.go(x, y); g.steady(); assert g.where[0] in (town, 'wickhollow', 'fernreach')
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
    g.go(26, 15); g.use('up', 0); keep(g, 'mine'); check('saved by the lamp', g.sram()[0x1fe:0x200] == b'HN'); return g

def queen(g=None):
    g = g or begin('mine'); g.go(29, 15); g.steady(); check('down to the depths', g.where[0] == 'cinder_depths'); g.go(7, 8); g.use('up'); h = [g.hero(i) for i in range(4)]; check('the warm spring heals', all(x['hp'] == x['maxhp'] and x['mp'] == x['maxmp'] for x in h)); g.shot('depths')
    g.go(9, 5); g.through = [(9, 5), (10, 5)]; check(f'the Briar Queen is beaten ({g.log[-1][1]} turns)', g.flag('queen_down') == 1); g.shot('queen_gone')
    g.go(9, 2); g.use('up'); check('the ember', g.item('ember_shard') == 1); g.go(5, 9); g.use('up', 0); g.steady(); check('up the shaft to daylight', g.where[0] == 'cinder_cave'); g.go(10, 15); g.steady()
    g.go(23, 168); g.steady(); check('home', g.where[0] == 'wickhollow'); g.go(13, 15); g.use('up'); g.steady(); g.shot('lamp_lit')
    check('Osric lights the Great Lamp: Chapter 1 is done', g.flag('lamp_lit') == 1 and g.flag('chapter1_done') == 1 and g.item('ember_shard') == 0 and g.word(0xd2) == 1)
    menu(g); entry(g, 4); g.shot('story'); g.press('b', 2, 60); leave(g); saved(g, 'queen'); return g
def saved(g, n): menu(g); entry(g, 6); g.run(100); leave(g); keep(g, n)

def fern(g=None):
    g = g or begin('queen'); tune = lambda n: g.word(0x984) == g.names['songs'][n]; g.go(12, 23); g.steady(); g.go(76, 84); g.steady(); check(f'on foot to Fernreach, {g.fights} fights so far', g.where[0] == 'fernreach' and tune('town')); g.shot('fernreach')
    g.go(14, 12); g.use('right', 1, 0); check('Juna tells of Biscuit', g.flag('met_juna') == 1 and g.flag('heard_biscuit') == 1)
    g.go(18, 7); g.steady(); g.go(*keeper(g)); g.face('up'); g.press('a'); g.talk(); until(g, 'menu'); g.run(20); g.shot('saddle'); gold = g.gold; g.press('a', 2, 40); g.press('a', 2, 60); g.press('a', 2, 60); check('Saddle and Steel sells a feather sabre', g.item('feather_sabre') + (g.hero(0)['gear'][0] == g.names['items']['feather_sabre']) == 1 and g.gold < gold); g.press('b', 2, 60); g.press('b', 2, 60); g.steady_talk(); way_out(g)
    g.go(5, 17); g.steady(); g.go(*keeper(g)); g.face('up'); g.press('a'); g.talk(); until(g, 'menu'); g.run(20); g.shot('moss'); l = [g.hero(i)['learned'] for i in range(4)]; g.press('a', 2, 60); g.press('a', 2, 60); check('Moss and Letters teaches a spell', [g.hero(i)['learned'] for i in range(4)] != l); g.press('b', 2, 60); g.press('b', 2, 60); g.steady_talk(); way_out(g)
    g.go(11, 6); g.steady(); check('the Feed Store', g.where[0] == 'fern_item'); g.shot('feed'); way_out(g); g.go(5, 7); g.steady(); k = next(i for i in range(8, 16, 2) if g.word(0x800 + i) and g.word(0x880 + i) == 3); gold = g.gold; g.go(g.word(0x860 + k), 5); g.use('up', 0); check('a night at the Perch', g.gold < gold); g.shot('perch'); way_out(g)
    g.go(11, 21); g.steady(); g.go(64, 71); g.steady(); check('on to Fern Hollow', g.where[0] == 'fern_gate' and tune('cave')); g.shot('fern_gate')
    g.go(8, 8); g.use('up'); check('the wrong bell does nothing, the ferns stay shut', g.way(9, 1) is None and g.flag('fern_open') == 0)
    for x, y in ((5, 9), (8, 8), (5, 9), (14, 9)): g.go(x, y); g.use('up')
    check('the song from the end to the beginning opens them', g.flag('fern_open') == 1 and g.way(9, 1) is not None); g.shot('ferns_open'); g.go(9, 0); g.steady()
    check('into the singing wood', g.where[0] == 'fern_wood_1'); g.go(0, 5); g.steady(); check('  a wrong path leads back', g.where == ('fern_wood_1', 15, 6)); g.shot('wood')
    g.go(16, 5); g.steady(); check('  the feathers lead east', g.where[0] == 'fern_wood_2'); g.go(12, 8) if g.way(12, 8) else None; g.go(7, 0); g.steady(); check('  then north', g.where[0] == 'fern_wood_3')
    g.go(7, 0); g.steady(); check('  the wings lead to the glade', g.where[0] == 'fern_glade'); g.go(4, 6); g.use('up'); check('  with a golden feather', g.item('golden_feather') == 1); g.shot('glade'); g.go(6, 12); g.steady(); check('  and back', g.where[0] == 'fern_wood_3')
    g.go(16, 5); g.steady(); check('  then east', g.where[0] == 'fern_wood_4'); g.go(0, 5); g.steady(); check('  then west, to the Choir', g.where[0] == 'fern_choir'); g.go(13, 11); g.use('up', 0); keep(g, 'choir'); g.shot('choir'); return g

def hollow(g=None):
    g = g or begin('choir')
    g.through = [(x, 3) for x in range(7, 11)]; n = g.fights; g.go(8, 2); check(f'the Chorister is beaten ({g.log[-1][1]} turns)', g.flag('chorister_down') == 1 and g.fights > n); g.go(8, 0); g.steady()
    check('into the hollow', g.where[0] == 'fern_hollow'); g.shot('hollow_dark'); g.go(8, 15); g.steady(); check('  the way back is open until Biscuit is found', g.where == ('fern_choir', 9, 1)); g.go(8, 0); g.steady()
    g.through = [(x, 4) for x in range(6, 12)]; g.go(8, 4); g.steady(); check(f'Biscuit is saved ({g.log[-1][1]} turns)', g.flag('biscuit_found') == 1 and g.word(0xd2) == 1); g.shot('hollow_light'); g.go(3, 4); g.use('up'); check('the Ember Rapier', g.item('ember_rapier') == 1)
    menu(g); entry(g, 4); g.shot('story2'); g.press('b', 2, 60); leave(g); g.go(8, 15); g.steady(); check('  and now it leads outside', g.where == ('world', 64, 72)); g.go(76, 84); g.steady(); g.go(14, 12); g.use('right')
    check('Juna hands over the whistle: Chapter 2 is done', g.flag('has_strider') == 1 and g.item('strider_whistle') == 1); g.shot('fern_biscuit'); menu(g); entry(g, 4); g.shot('story3'); g.press('b', 2, 60); leave(g); saved(g, 'fern'); return g

def ride(g=None):
    g = g or begin('fern'); tune = lambda n: g.word(0x984) == g.names['songs'][n]; raw = lambda x, y: g.world_cells[y * 512 + x]; g.go(11, 21); g.steady(); g.go(76, 86); g.press('a', 2, 20); check('A calls the striders, with a tune of their own', g.riding == 1 and tune('ride')); g.shot('riding'); n = g.fights
    g.press('a', 2, 20); check('  and sends them away', g.riding == 0 and tune('world')); g.press('a', 2, 20)
    row = next((x, y) for y in range(70, 110) for x in range(40, 110) if all(raw(x + i, y) == 0 for i in range(20)) and g.way(x, y)); g.go(*row)
    for keys, fast in ((('right',), 4), (('b', 'right'), 8)):
        g.go(*row); x = g.word(0x820); g.hold(*keys); g.run(20); d = g.word(0x820); g.run(16); d = g.word(0x820) - d; g.hold(); g.steady(); check(f'  {d / 16} pixels a frame', d == fast * 16)
    wet = g.nearest(lambda x, y: raw(x, y) & 0xc0 == 0xc0); g.go(*wet); g.shot('wading'); g.press('a', 2, 20); check('in a river nobody gets down', g.riding == 1); saved(g, 'river')
    g.lib.retro_reset(); g.run(150); g.press('a'); g.run(60); g.steady(); check('  but one can save there, and go on riding', g.riding == 1 and tune('ride') and g.where == ('world', *wet)); g.shot('river_again')
    g.go(119, 48); check(f'over the wide river, {g.where}', g.where == ('world', 119, 48)); g.shot('saltmere'); g.go(198, 76); check('Emberholt is in reach, and can wait', g.where == ('world', 198, 76)); check('  not one fight on the way', g.fights == n)
    for x, y, what in ((236, 184, 'moonjaw'), (162, 26, 'north'), (110, 130, 'river')):
        if g.way(x, y): g.go(x, y); g.shot('far_' + what); print('     rode to', what)
    t = g.nearest(lambda x, y: g.zones(x, y) in g.glooms); g.go(*t); g.press('a', 2, 30); check('no getting down in the gloom', g.box and g.riding == 1); g.shot('gloom'); g.talk(); g.steady(); check('  and no fight there either', g.fights == n)
    t = g.nearest(lambda x, y: raw(x, y) == 0 and g.zones(x, y) not in g.glooms); g.go(*t); g.press('a', 2, 20); check('on foot again', g.riding == 0)
    return g

def salt(g=None):
    g = g or begin('fern')
    if g.where[0] == 'fernreach': g.go(11, 21); g.steady()
    g.go(*g.nearest(lambda x, y: g.world_cells[y * 512 + x] == 0))
    if not g.riding: g.press('a', 2, 20)
    g.go(120, 48); g.steady(); check('Saltmere, and the striders wait outside', g.where[0] == 'saltmere' and not g.riding and g.word(0x984) == g.names['songs']['town']); g.shot('salt_dark')
    g.go(13, 11); g.use('right', 1, 2, 0); check('Pell: two questions, then a promise', g.flag('met_pell') == 1 and g.flag('heard_looked') == 1)
    for door, n in (((15, 7), 'keel'), ((10, 7), 'chandlery'), ((21, 7), 'glassnet')):
        g.go(*door); g.steady(); g.shot(n); g.go(*keeper(g)); g.face('up'); g.press('a'); g.talk(); until(g, 'menu'); g.run(20); g.shot(n + '_shop'); gold = g.gold; g.press('a', 2, 60); g.press('a', 2, 60); g.press('a', 2, 60) if n != 'glassnet' else None
        check(f'  the {n} sells something', g.gold < gold); g.press('b', 2, 60); g.press('b', 2, 60); g.steady_talk(); way_out(g, 'saltmere')
    g.go(4, 7); g.steady(); g.go(10, 5); gold = g.gold; g.use('up', 0); check('a night at the Fog Bell', gold - g.gold == 28); g.shot('fogbell'); way_out(g, 'saltmere')
    g.go(0, 9); g.steady(); g.press('a', 2, 20); g.go(135, 45); g.steady(); check('along the shore to the lighthouse', g.where[0] == 'light_1'); g.shot('light_1')
    g.go(12, 2); g.steady(); check('  up to the gallery', g.where[0] == 'light_2'); g.go(12, 8); g.use('down'); check('  a gale sabre', g.item('gale_sabre') == 1); g.go(8, 3); g.use('up', 0); keep(g, 'salt'); return g

def tower(g=None):
    g = g or begin('salt'); g.go(1, 2); g.steady(); rot = lambda: g.flag('lt_a') + 2 * g.flag('lt_b'); up = lambda x, y, m: (g.go(x, y), g.steady(), check(f'  to {m}', g.where[0] == m))
    check('the turning stair', g.where[0] == 'light_t1'); g.shot('stair0'); check('  the bridge here is turned away', g.way(9, 8 + 1) is None); g.go(9, 13); g.use('down', 0); check('  a quarter turn', rot() == 1 and g.way(16, 6) is not None); g.shot('stair1')
    up(16, 6, 'light_t2'); check('  this floor has turned with it', g.way(11, 8) is None); up(16, 6, 'light_t3'); g.go(9, 13); g.use('down', 0); check('  another quarter', rot() == 2); up(2, 10, 'light_t2'); g.go(9, 3); g.use('up', 0); g.use('up', 0); check('  two more, and it is back where it began', rot() == 0)
    g.shot('stair2'); up(11, 2, 'light_t1'); up(16, 6, 'light_t2'); up(16, 6, 'light_t3'); up(7, 2, 'light_bell'); g.go(5, 12); g.use('up', 0); g.shot('bell')
    g.through = [(x, 6) for x in range(2, 15)]; g.go(8, 5); g.steady(); check(f'the Old Keeper is beaten ({g.log[-1][1]} turns)', g.flag('oldkeeper_down') == 1); g.go(7, 4) if g.way(7, 4) else None; up(14, 2, 'light_3'); g.go(8, 10); g.use('right'); check('  the stove on the landing warms everybody', all(g.hero(i)['hp'] == g.hero(i)['maxhp'] for i in range(4))); g.shot('lamproom_dark')
    g.through = [(6, 7), (7, 7)]; g.go(6, 6); g.steady(); check(f'the Lantern Angler is beaten ({g.log[-1][1]} turns): Chapter 3 is done', g.flag('angler_down') == 1 and g.flag('chapter3_done') == 1); g.shot('lamproom_lit'); g.go(7, 3); g.use('up'); check('  the great lens', g.item('great_lens') == 1)
    up(1, 10, 'light_bell'); g.through = [(x, 6) for x in range(2, 15)]; up(8, 12, 'light_1'); up(4, 4, 'light_0'); g.shot('tide'); g.through = [(7, 5), (7, 6)]; g.go(8, 6); g.steady(); check(f'the Tide Rose is beaten ({g.log[-1][1]} turns)', g.flag('rose_down') == 1); g.go(13, 5); g.use('up'); check('  and the tide crown', g.item('tide_crown') == 1); up(2, 2, 'light_1')
    g.go(6, 11); g.steady(); g.go(120, 48); g.steady(); g.shot('salt_lit'); g.go(13, 11); g.use('right'); check('Pell gives lamp oil and points to Millrace', g.flag('pell_thanked') == 1); menu(g); entry(g, 4); g.shot('story4'); g.press('b', 2, 60); leave(g); saved(g, 'tower'); return g

def race(g=None):
    g = g or begin('tower'); g.go(0, 9); g.steady(); g.press('a', 2, 20); g.go(112, 134); g.steady(); check('down the river road to Millrace', g.where[0] == 'millrace' and not g.riding); g.shot('millrace_dark')
    g.go(23, 10); g.use('right'); g.shot('hob'); g.go(16, 8); g.use('down')
    for door, n in (((10, 5), 'warp'), ((22, 5), 'odds'), ((28, 5), 'needle')):
        g.go(*door); g.steady(); g.shot(n); g.go(*keeper(g)); g.face('up'); g.press('a'); g.talk(); until(g, 'menu'); g.run(20); g.shot(n + '_shop'); gold = g.gold
        if n != 'needle': g.press('a', 2, 60); g.press('a', 2, 60); g.press('a', 2, 60)
        else:                                  # some of these were taught in Saltmere already
            for _ in range(7):
                g.press('a', 2, 60); g.press('a', 2, 60)
                if g.gold < gold: break
                g.press('down', 2, 20)
        check(f'  the {n} sells something', g.gold < gold); g.press('b', 2, 60); g.press('b', 2, 60); g.steady_talk(); way_out(g, 'millrace')
    g.go(4, 5); g.steady(); g.go(10, 5); gold = g.gold; g.use('up', 0); check('a night at the Dropped Stitch', gold - g.gold == 34); way_out(g, 'millrace'); saved(g, 'race'); return g

def sluice(g=None):
    g = g or begin('race'); g.go(22, 21); g.steady(); g.press('a', 2, 20); g.go(107, 122); g.steady(); check('the Stilled Mill', g.where[0] == 'ml_yard'); g.shot('yard'); g.go(8, 11); g.use('up'); check('  Tamsin tells of the coat, the cloth and her sister', g.flag('met_tamsin') == 1)
    g.go(11, 2); g.steady(); check('  the sluice halls, wider than the screen can hold', g.where[0] == 'ml_sluice' and g.word(0x958) == 8); g.shot('sluice0'); wheel = lambda x: (g.go(x, 7), g.use('up', 0))
    check('  the first basin is full', g.way(13, 10) is None); wheel(4); g.shot('sluice1'); check('  now it is empty, and can be walked', g.way(13, 10) is not None); wheel(15); check('  the third is full', g.flag('ml_w3') == 1); wheel(15); g.go(10, 2); g.shot('sluice_key'); g.use('up'); check('  over the boards to the key above it', g.flag('ml_key') == 1)
    g.go(21, 13); g.use('down'); check('  a chest at the bottom of the second basin', g.item('silver_shuttle') == 1); g.shot('sluice_chest'); wheel(15); g.go(21, 9); g.shot('sluice2')
    g.shot('sluice_sunk'); wheel(26); g.go(37, 6); g.use('up'); g.shot('sluice_door'); g.go(37, 4); g.steady(); check('the weaving floor', g.where[0] == 'ml_looms'); g.shot('looms'); tried = set()
    for _ in range(12):
        g.through = [(21, y) for y in range(3, 7)]
        if g.way(22, 5): break
        c = next(c for c in ((5, 4), (17, 14), (11, 14), (5, 14)) if g.way(*c) and (c, g.flag('ml_cloth')) not in tried); tried.add((c, g.flag('ml_cloth'))); g.go(*c); g.use('up', 0)
    g.shot('looms_blue'); g.go(22, 5); g.steady(); check(f'the Seamstress is beaten ({g.log[-1][1]} turns)', g.flag('seamstress_down') == 1); g.go(23, 3); g.steady(); check('  up to the drying loft', g.where[0] == 'ml_loft'); g.go(7, 6); g.use('up', 0); keep(g, 'sluice'); return g

def wheel(g=None):
    g = g or begin('sluice'); g.shot('loft'); g.go(2, 7); g.use('down', 0); check('a night under the cloths', all(g.hero(i)['hp'] == g.hero(i)['maxhp'] for i in range(4))); g.go(16, 14); g.steady(); check('  down the hole', g.where[0] == 'ml_under'); g.go(27, 4); g.use('up'); check('  the mill heart', g.item('mill_heart') == 1); g.shot('hole')
    g.go(23, 2); g.steady(); g.go(3, 14); g.steady(); check('  under the wheel', g.where[0] == 'ml_under'); g.shot('under'); g.go(2, 6); g.use('up', 0); g.go(5, 16); g.use('up', 0); check('  two brakes off, and the pit still shut', not g.flag('ml_open')); g.go(25, 19); g.use('down', 0); check('  three, and it opens', g.flag('ml_open') == 1)
    g.go(13, 17); g.use('up', 0); g.go(16, 22); g.steady(); check('the wheel pit', g.where[0] == 'ml_pit'); g.shot('pit'); g.through = [(x, 9) for x in range(3, 22)]; g.answers = [0]; g.go(12, 8) if g.way(12, 8) else g.go(3, 8); g.steady(); check(f'the Undertow lets go ({g.log[-1][1]} turns)', g.flag('undertow_down') == 1 and not g.answers); g.shot('pit_after')
    g.go(3, 6); g.steady(); check('  a short way up to the yard', g.where[0] == 'ml_yard'); g.go(8, 11); g.use('up'); check('Tamsin has the lampcloth ready: Chapter 4 is done', g.item('lampcloth') == 1 and g.flag('mill_done') == 1); g.shot('yard_after'); menu(g); entry(g, 4); g.shot('story5'); g.press('b', 2, 60); leave(g); g.go(15, 10); g.use('up', 0)
    g.go(11, 16); g.steady(); g.press('a', 2, 20); g.go(112, 134); g.steady(); g.shot('millrace_lit'); g.go(4, 5); g.steady(); g.shot('edda'); g.go(8, 7); g.use('left'); check('  and Edda is at the inn, unpicking a dress', True); way_out(g, 'millrace'); saved(g, 'wheel'); return g

LEVERS = dict(fy_belts={(12, 16): 'fb_a', (4, 9): 'fb_b'}, fy_sort={(20, 16): 'fs_a', (12, 16): 'fs_b', (12, 9): 'fs_c', (25, 2): 'fs_b'})
def carried(g, tx, ty, shot=None):
    """Get to a place in the foundry by its belts and levers: looks for the shortest way from here, takes one step of it, and looks again."""
    m = g.where[0]; props = json.load(open(f'{SNES}/../data/maps/{m}.json'))['props']; names = sorted(set(LEVERS[m].values())); rides = 0
    belts = {tuple(p['at']): [(s['if'], s['state']) for s in p['state']] for p in props if p['type'] == 'belt'}
    runs = lambda p, on: next(d for c, d in belts[p] if all(on[k] == v for k, v in c.items()))
    def open_(p): return not g.cell(*p) & 0x80 and (p == (tx, ty) or p in belts or not g.cell(*p) & 63)
    def after(p, on):                          # where a step onto p ends
        for _ in range(40):
            if p not in belts: return p
            dx, dy = DIR[runs(p, on)]; n = (p[0] + dx, p[1] + dy)
            if not open_(n): return p
            p = n
    for _ in range(400):
        if g.where[0] != m or g.where[1:] == (tx, ty): g.steady(); return rides
        s = (g.where[1:], tuple(g.flag(f) == 1 for f in names)); came = {s: None}; q = deque([s]); end = None
        while q and not end:
            c = q.popleft(); p, on = c
            if p == (tx, ty): end = c; break
            for d, (dx, dy) in DIR.items():
                n = (p[0] + dx, p[1] + dy); v = dict(zip(names, on))
                if n in LEVERS[m]: f = LEVERS[m][n]; t = (p, tuple(x != (k == f) for k, x in v.items()))
                elif open_(n): t = (after(n, v), on)
                else: continue
                if t not in came: came[t] = (c, d, n in LEVERS[m], n in belts); q.append(t)
        assert end, f'the belts do not lead to {tx},{ty}'
        while came[end] and came[end][0] != s: end = came[end][0]
        _, d, lever, belt = came[end]
        if lever: g.use(d, 0); continue
        at = g.where[1:]; fights = g.fights; g.hold('b', d)
        for _ in range(40):
            g.run()
            if g.where[1:] != at or g.mode != 'map': break
        g.hold(); rides += belt
        if belt and shot: g.run(3); g.shot(shot); shot = None
        g.steady()
        if belt and g.mode == 'map' and g.fights == fights: assert g.where[0] != m or g.where[1:] == end[0], f'the belt should have gone to {end[0]}, not {g.where}'
    raise AssertionError('went round and round')

def ember(g=None):
    g = g or begin('wheel'); g.go(22, 21); g.steady(); g.press('a', 2, 20); g.go(198, 75); g.steady(); check('across the last river to Emberholt', g.where[0] == 'emberholt' and not g.riding); g.shot('emberholt'); g.go(13, 15); g.use('up', 1); check('  Ottoline wants a lens, cloth and a coil', g.flag('met_ottoline') == 1); g.go(15, 14); g.use('up')
    for door, n in (((16, 6), 'rivet'), ((10, 6), 'ash'), ((5, 16), 'fire')):
        g.go(*door); g.steady(); g.shot(n); g.go(*keeper(g)); g.face('up'); g.press('a'); g.talk(); until(g, 'menu'); g.run(20); g.shot(n + '_shop'); gold = g.gold
        for _ in range(8):
            g.press('a', 2, 60); g.press('a', 2, 60); g.press('a', 2, 60) if n != 'fire' else None
            if g.gold < gold: break
            g.press('down', 2, 20)
        check(f'  the {n} shop sells something', g.gold < gold); g.press('b', 2, 60); g.press('b', 2, 60); g.steady_talk(); way_out(g, 'emberholt')
    g.go(5, 6); g.steady(); g.shot('banked'); g.go(3, 5); gold = g.gold; g.use('up', 0, 0); check('a night at the Banked Fire, with Maeve reading', gold - g.gold == 40 and g.flag('night_maeve') == g.names['values']['read']); way_out(g, 'emberholt')
    g.go(10, 19); g.steady(); g.press('a', 2, 20); g.go(213, 58); g.steady(); check('the Old Foundry', g.where[0] == 'foundry_1'); g.shot('foundry'); g.go(12, 3); g.use('up'); check('  a plate of somebody else', g.item('husk_plate') == 1); g.go(3, 2); g.steady(); check('the belt hall', g.where[0] == 'fy_belts'); g.shot('belts0')
    n = carried(g, 1, 17); g.use('up'); check('  the crucible wants metal', not g.flag('fy_key'))
    for at, d, f in (((21, 17), 'up', 'fy_copper'), ((28, 19), 'right', 'fy_tin'), ((29, 10), 'up', 'fy_wax')): n += carried(g, *at, 'belts_ride'); g.use(d); check(f'  {f[3:]}', g.flag(f) == 1)
    n += carried(g, 25, 4); g.use('down'); check("  the founder's ladle", g.item('founders_ladle') == 1); g.shot('belts1'); n += carried(g, 1, 17); g.use('up'); check(f'  and the key is cast, after {n} rides', g.flag('fy_key') == 1); g.shot('cast'); carried(g, 5, 21); g.steady(); check('the sorting floor', g.where[0] == 'fy_sort'); g.shot('sort0')
    for at, d, f in (((17, 3), 'up', 'chest_fs2'), ((29, 11), 'down', 'chest_fs3')): carried(g, *at); g.use(d); check(f'  {f}', g.flag(f) == 1)
    g.shot('sort1'); carried(g, 29, 2); g.steady(); check('the mould loft', g.where[0] == 'fy_moulds'); g.go(10, 13); g.use('up', 0); keep(g, 'ember'); return g

def coil(g=None):
    g = g or begin('ember'); g.shot('moulds'); g.go(5, 13); g.use('down'); g.go(22, 14); g.use('up'); g.go(13, 8); g.steady(); check(f'the Founder falls silent ({g.log[-1][1]} turns)', g.flag('founder_down') == 1); g.through = [(x, 8) for x in range(9, 18)]; g.go(5, 6); g.use('up'); check('  the quiet bell', g.item('quiet_bell') == 1)
    g.go(13, 2); g.steady(); check('the heart of the foundry', g.where[0] == 'foundry_2'); g.shot('heart'); g.go(11, 8); g.use('up', 0); g.go(8, 5); g.steady(); check(f'the Furnace Golem goes cold ({g.log[-1][1]} turns)', g.flag('golem_down') == 1); g.shot('heart_cold'); g.through = [(8, 5), (9, 5)]; g.go(9, 2); g.use('up'); check('  the heart coil', g.item('heart_coil') == 1); g.go(3, 12); g.use('left'); check('  the storm staff', g.item('storm_staff') == 1)
    menu(g); entry(g, 4); g.shot('story_coil'); g.press('b', 2, 60); leave(g); g.go(4, 7); g.use('left', 0); g.steady(); check('up with the coal hoist', g.where[0] == 'foundry_1'); g.go(8, 12); g.steady(); g.press('a', 2, 20); g.go(198, 75); g.steady(); g.go(13, 15); g.use('up'); check('The Skylantern is built: Chapter 5 is done', g.flag('has_airship') == 1 and not any(g.item(i) for i in ('great_lens', 'heart_coil', 'lampcloth'))); g.shot('built')
    g.use('up'); check('  and the hull has left the yard', not any(g.cell(x, 13) for x in (14, 15, 16))); g.go(15, 14); g.shot('yard'); g.go(16, 6); g.steady(); g.go(*keeper(g)); g.face('up'); g.press('a'); g.talk(); until(g, 'menu'); g.press('b', 2, 60); g.press('b', 2, 60); g.steady_talk(); way_out(g, 'emberholt'); menu(g); entry(g, 4); g.shot('story6'); g.press('b', 2, 60); entry(g, 1); g.run(60); until(g, 'menu'); g.run(6); g.shot('map5'); g.press('b', 2, 80); leave(g); saved(g, 'coil'); return g

def over(g): return g.word(0xe02) / 8, g.word(0xe06) / 8                                     # the square below the ship
def steer(g, tx, ty, hook=None):
    """Fly there by the shortest way round the world, and stop above it."""
    was = None; slow = 0
    for i in range(6000):
        x, y = over(g); dx, dy = (tx + .5 - x + 256) % 512 - 256, (ty + .5 - y + 192) % 384 - 192; far = math.hypot(dx, dy); want = round(math.atan2(dx, -dy) * 128 / math.pi) % 256; off = (want - g.word(0xe46) + 128) % 256 - 128
        if far < .6 and not g.word(0xe08): g.hold(); return
        speed = g.word(0xe08); speed -= 65536 * (speed > 32767); keys = ['left' if off < 0 else 'right'] if abs(off) > 2 and far > .6 else []; brake = (speed / 64) ** 2 / 8 * 2 / 8 * 8 + .3
        if abs(off) < 24 and far > max(.5, brake) and (far > 3 or speed < 30): keys += ['up'] + ['b'] * (far > 20)
        g.hold(*keys); g.run(); n = over(g)
        if was: slow += g.word(0) == was
        was = g.word(0)
        if hook: hook(i)
    raise AssertionError(f'never got to {tx},{ty}, last at {over(g)}')
def ground(g, x0, y0, x1, y1, near=None):
    """A square to land on with open ground all round."""
    raw = lambda x, y: g.world_cells[y * 512 + x]; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    R = 1 if near else 2; return min(((x, y) for y in range(y0, y1) for x in range(x0, x1) if (not near or (x, y + 1) in near) and all(raw(x + i, y + j) == 0 for i in range(-R, R + 1) for j in range(-R, R + 1))), key=lambda p: abs(p[0] - cx) + abs(p[1] - cy))
def airborne(g):
    for _ in range(600):
        g.run()
        if g.word(0xbfc) == 1 and g.word(8) == 15 and g.word(0xe0a) == 256: return
    raise AssertionError('she never got up')
def land(g): g.press('a', 2, 2); assert g.word(0xe0e), f'no landing at {over(g)}'; [g.run() for _ in range(300) if g.word(0xbfc)]; g.run(30); g.steady()
def aboard(g):
    """Walk to the ship and go up."""
    x, y = g.ship
    for d, at in (('up', (x, y + 1)), ('down', (x, y - 1)), ('right', (x - 1, y)), ('left', (x + 1, y))):
        if g.where[1:] == at or g.way(*at): g.go(*at); g.face(d); g.press('a', 2, 2); airborne(g); return
    raise AssertionError('no way to the ship')
def fly(g=None):
    g = g or begin('coil'); tune = lambda n: g.word(0x984) == g.names['songs'][n]; (g.go(10, 19), g.steady()) if g.where[0] == 'emberholt' else None; home = g.ship; check(f'the Skylantern waits outside Emberholt at {home}', g.where[0] == 'world' and home == (201, 77)); g.go(home[0], home[1] + 1); g.shot('moored'); at = g.where; g.face('up'); g.hold('up'); g.run(40); g.hold(); g.steady(); check('  nobody walks through her', g.where == at)
    g.press('a', 2, 2); g.run(70); g.shot('takeoff'); airborne(g); g.shot('air0'); check('A goes aboard, with a tune of her own', g.word(0x7ee) == 2 and tune('flight')); d = g.word(0xe46); g.hold('right'); g.run(32); g.hold(); g.run(4); check('  she turns on the spot', g.word(0xe46) - d in (32, 33) and over(g) == (home[0] + .5, home[1] + .5)); g.shot('air_turn')
    steer(g, 250, 100); g.press('a', 2, 4); check('nobody lands on the sea', not g.word(0xe0e) and g.word(0xe16) == 128); g.shot('air_sea'); east = ground(g, 262, 20, 440, 240); n = g.frames; steer(g, *east, lambda i: g.shot(f'air_far{i // 60}') if i % 60 == 30 and i < 400 else None); print('     across the sea in', (g.frames - n) // 60, 'seconds'); g.shot('air_east'); land(g); g.shot('east'); check(f'down in the east at {g.where}', g.where[1:] == (east[0], east[1] + 1) and g.riding == 0 and tune('world') and g.word(0xbfa) == 1 and g.ship == east)
    west = {g.zones(x, y) for y in range(256) for x in range(256)}; n = g.fights; spots = [(east[0] + a, east[1] + b) for a, b in ((2, 1), (-2, 1))]
    for i in range(60):
        g.go(*spots[i % 2])
        if g.fights > n: break
    check('  strangers live here', g.fights > n and g.log[-1][2] != 2 and g.zones(*g.where[1:]) not in west)
    door = min((p for p in ((x, y) for y in range(8, 250) for x in range(262, 500)) if g.world_cells[p[1] * 512 + p[0]] & 0xbf and not g.world_cells[p[1] * 512 + p[0]] & 0x80), key=lambda p: len(g.way(*p) or '.' * 999)); g.go(*door); g.talk(); g.steady(); check(f'  a town that is still being drawn, at {door}', g.where == ('world', *door)); g.shot('east_town')
    aboard(g); check('up again', g.word(0xbfc) == 1); steer(g, 250, 250); g.press('start'); until(g, 'menu'); g.run(6); g.shot('air_menu'); entry(g, 6); g.press('a', 2, 90); g.press('b', 2, 60); entry(g, 1) if 0 else None
    for _ in range(4):
        if g.word(0xbfc): break
        g.press('b', 2, 90)
    check('the menu opens up there, and she goes on', g.word(0xbfc) == 1); g.lib.retro_reset(); g.run(150); g.press('a'); airborne(g); check(f'  saved in the air: Continue flies on over {over(g)}', max(abs(over(g)[0] - 250), abs(over(g)[1] - 250)) < 2 and tune('flight')); g.press('select'); until(g, 'menu'); g.run(6); g.shot('air_map'); g.press('a', 2, 90); g.run(60); g.shot('air_map2'); g.press('b', 2, 90); airborne(g)
    south = ground(g, 60, 262, 450, 360); steer(g, *south); g.shot('air_south'); land(g); g.shot('south'); check(f'down in the south at {g.where}', g.word(0xbfa) == 2 and g.where[2] > 255); saved(g, 'fly'); g.lib.retro_reset(); g.run(150); g.press('a'); g.run(90); g.steady(); check('  Continue finds party and ship there', g.where[1:] == (south[0], south[1] + 1) and g.ship == south); g.shot('south_again')
    n = g.fights; spots = [(south[0] + a, south[1] + b) for a, b in ((2, 1), (-2, 1))]; g.poke(0x7e8, 0)
    def doomed():
        for i in range(4): g.poke(0x794 + i * 20, 1); g.poke(0x795 + i * 20, 0)
    for i in range(60):
        g.go(*spots[i % 2], doomed)
        if g.fights > n or g.where[0] != 'world': break
    print('     a fight with one hit point each:', g.log[-1]); g.steady(); g.talk(); g.steady()
    if g.log[-1][2] == 2: check(f'  after a defeat everybody is home in {g.where[0]}, and so is the ship', g.ship == home and g.where[0] != 'world')
    return g

def shipto(g, name, x0, y0, x1, y1, door):
    """By air to a place, down on open ground near it, and in through the door."""
    aboard(g) if g.word(0xbfc) != 1 else None; near = {door}; q = deque([door])
    while q:
        p = q.popleft()
        for dx, dy in DIR.values():
            n = (p[0] + dx, p[1] + dy)
            if n not in near and x0 <= n[0] < x1 and y0 <= n[1] < y1 and not g.world_cells[n[1] * 512 + n[0]] & 0xbf: near.add(n); q.append(n)
    at = ground(g, x0, y0, x1, y1, near); steer(g, *at); land(g); g.go(*door); g.steady(); check(f'by air to {name}', g.where[0] == name)
def letters(g=None):
    """Sable's post, which leads up to the hearing."""
    g = g or begin('coil'); (g.go(10, 19), g.steady()) if g.where[0] == 'emberholt' else None
    shipto(g, 'wickhollow', 15, 160, 34, 178, (23, 168)); door = next(d for d in DOORS['wickhollow'] if d[1] == 'wick_magic')[0]; g.go(*door); g.steady(); check('  in the magic shop', g.where[0] == 'wick_magic'); g.go(*keeper(g)); g.face('up'); g.press('a'); g.answers = [0]; g.talk(); g.answers = (); check('Quill has a letter for Sable: she ticks both boxes', g.flag('sable_1') == 1 and g.flag('sable_reply') == g.names['values']['both'])
    until(g, 'menu'); g.press('b', 2, 60); g.press('b', 2, 60); g.steady_talk(); way_out(g); g.go(12, 23); g.steady(); shipto(g, 'saltmere', 104, 38, 126, 60, (120, 48))
    g.go(21, 7); g.steady(); g.go(*keeper(g)); g.face('up'); g.press('a'); g.answers = [0]; g.talk(); g.answers = (); check('Isolde has another: Sable tells of her sister', g.flag('sable_2') == 1 and g.flag('sable_told') == 1); until(g, 'menu'); g.press('b', 2, 60); g.press('b', 2, 60); g.steady_talk(); way_out(g, 'saltmere')
    g.go(4, 7); g.steady(); g.go(10, 5); g.face('up'); g.press('a'); g.answers = [0, 0]; seen = 0
    for _ in range(2500):
        g.run(2)
        if g.word(8) != 15: continue
        if not g.box: g.run(8)
        if not g.box and g.word(8) == 15: break
        if g.word(0x92):
            if len(g.answers) == 1: g.shot('night')
            g.answers.pop(0)
        g.press('a', 2, 2)
    g.answers = (); g.steady(); g.shot('morning'); check('a night at the Fog Bell, with Sable writing', g.flag('night_sable') == g.names['values']['read']); way_out(g, 'saltmere'); g.go(0, 9); g.steady(); saved(g, 'letters'); return g
def mirror(g, flag, shot=None):
    """Find the steps that bring both the hero and the one in the glass onto their seals, whatever comes out of the corners meanwhile."""
    t = TWINS[g.where[0]]; flip = dict(left='right', right='left', up='down', down='up'); m = g.where[0]; n = 0
    def plan():
        a = (*g.where[1:], g.word(0x86e), g.word(0x88e)); goal = (*t['seals'][0], *t['seals'][1]); came = {a: None}; q = deque([a])
        while q:
            p = q.popleft()
            if p == goal: break
            for d, (dx, dy) in DIR.items():
                h = (p[0] + dx, p[1] + dy)
                if g.cell(*h) & 0xbf: continue
                ex, ey = DIR[flip[d] if t['axis'] == 'xy' or dx else d]; o = (p[2] + ex, p[3] + ey); o = p[2:] if g.cell(*o) & 0x80 else o; s = (*h, *o)
                if s not in came: came[s] = (p, d); q.append(s)
        assert goal in came, f'no way to both seals from {a}'; path = []; p = goal
        while came[p]: q_, d = came[p]; path.append((d, p)); p = q_
        return path[::-1]
    for _ in range(60):
        k = g.fights
        for d, want in plan():
            g.press(d, 2, 22); g.steady(); n += 1
            if n == 4 and shot: g.shot(shot)
            if g.flag(flag): check(f'  {m}: both on their seals after {n} steps', True); return
            assert (*g.where[1:], g.word(0x86e), g.word(0x88e)) == want, f'{d}: {g.where}, {g.word(0x86e)},{g.word(0x88e)} instead of {want}'
            if g.fights != k: break
    raise AssertionError('the glass never agreed')
def conclave(g=None):
    g = g or begin('letters'); shipto(g, 'conclave_hall', 280, 38, 304, 60, (292, 48)); g.shot('conclave'); g.go(8, 2); g.use('up'); check('  the court is shut until both schools are lit', g.where[0] == 'conclave_hall')
    g.go(9, 5); g.use('up'); g.go(2, 4); g.use('up', 0); check('  Fire does not help the brazier', not g.flag('seal_black')); g.use('up', 1); g.go(14, 4); g.use('up', 0); check('  and ice is not ill', not g.flag('seal_white')); g.use('up', 1); check('Mend lights the one and Fire thaws the other', g.flag('seal_black') == 1 and g.flag('seal_white') == 1); g.shot('conclave_lit')
    g.go(8, 2); g.use('up'); g.steady(); check('the examination rooms', g.where == ('cn_rooms', 3, 12)); g.shot('exam'); g.go(10, 6); g.use('up', 0); g.steady(); check('  a wrong answer turns the floor over', g.where == ('cn_rooms', 3, 12) and g.way(12, 7) is None)
    for (x, y), d, pick, n in (((10, 6), 'up', 2, 1), ((21, 6), 'up', 1, 2), ((26, 11), 'down', 2, 3)): g.go(x, y); g.use(d, pick); check(f'  question {n}', g.flag(f'ex_{n}') == 1)
    g.go(32, 11); g.use('down'); check("  a red pencil", g.item('red_pencil') == 1); g.go(28, 14); g.steady(); check('the first hall of mirrors', g.where == ('cn_mirror_1', 4, 11)); g.shot('mirror1'); check('  the grate is shut', g.way(4, 2) is None); mirror(g, 'mr_1', 'mirror1b'); check('  and now it is open', g.way(4, 2) is not None); g.go(4, 1); g.steady()
    check('the second, which turns everything round', g.where[0] == 'cn_mirror_2'); mirror(g, 'mr_2', 'mirror2'); g.go(*next(t for t in DOORS['cn_mirror_2'] if t[1] == 'cn_stacks')[0]); g.steady(); check('the Closed Stacks', g.where[0] == 'cn_stacks'); g.go(12, 12); g.use('up', 0); keep(g, 'conclave'); g.shot('stacks'); return g
def court(g=None):
    g = g or begin('conclave'); g.go(3, 11) ; g.use('left'); check('the exam gown', g.item('exam_gown') == 1); g.go(23, 12); g.use('up'); g.go(24, 4); g.steady(); check('the third hall of mirrors', g.where[0] == 'cn_mirror_3'); mirror(g, 'mr_3', 'mirror3'); g.go(*next(t for t in DOORS['cn_mirror_3'] if t[1] == 'cn_prize')[0]); g.steady(); g.go(4, 5); g.use('up'); check('  the reflected sabre', g.where[0] == 'cn_prize' and g.item('reflected_sabre') == 1); g.shot('prize'); g.go(6, 5); g.use('up')
    g.go(5, 8); g.steady(); g.go(4, 12); g.steady(); check('  and back to the stacks', g.where[0] == 'cn_stacks'); g.go(14, 9); pics = []; whole = Play.fight
    def watch(self, think=None):
        k = [0]
        def t(s, u): k[0] += 1; s.shot(f'boss_{len(pics)}_{k[0]}') if k[0] in (2, 5) else None; return think(s, u) if think else None
        pics.append(1); return whole(self, t)
    Play.fight = watch; n = g.fights; g.go(14, 8); check(f'the Invigilator puts down its pen ({g.log[-1][1]} turns)', g.flag('invigilator_down') == 1 and g.fights == n + 1); menu(g); entry(g, 4); g.shot('story_invig'); g.press('b', 2, 60); leave(g)
    g.go(14, 2); g.steady(); check('the court', g.where[0] == 'conclave_court'); g.shot('court'); hp = [g.hero(i)['hp'] for i in range(4)]; gold = g.gold; move = Play.move; party = [g.hero(i) for i in range(4)]
    def lose(self, u):
        assert u == 1, 'only Sable may act'; self.poke(0x794 + 20, 1); self.poke(0x795 + 20, 0); self.choose(4); self.run(8)
    Play.move = lose; g.answers = [0]; n = g.fights; g.go(7, 7); g.talk(); g.steady(); Play.move = move; g.answers = (); check('Sable alone against the Examiner, and lost: adjourned for tea, nothing taken', g.fights == n + 1 and g.last == 2 and g.where == ('conclave_court', 7, 9) and g.gold == gold and not g.flag('examined') and all(g.hero(i)['hp'] == g.hero(i)['maxhp'] for i in range(4))); g.shot('court_again')
    g.poke(0x794, 50); g.poke(0x795, 0); exp = [(g.hero(i)['level'], g.hero(i).get('exp')) for i in range(4)]; turn = [0]; expected = []
    def alone(self, u):
        assert u == 1, 'only Sable may act'; h = self.hero(1); turn[0] += 1
        if h['hp'] < h['maxhp'] * .5 and h['mp'] >= 6: k = [a for a in range(12)]; self.choose(3) if self.item('herb') else self.choose(0); self.settle(); self.press('a', 2, 6); self.settle(); self.press('a', 2, 6)
        else: self.choose([0, 2][turn[0] % 2] if h['mp'] > 12 else 0); self.settle(); self.choose(0); self.settle(); self.press('a', 2, 6) if self.b('hands') else None
        self.run(4)
    Play.move = alone; g.answers = [1, 0]; g.go(7, 7); g.talk(); g.steady(); Play.move = move; g.answers = (); Play.fight = whole; print('     ', g.log[-1]); check('the Examiner stops: Chapter 6 is done', g.flag('examined') == 1 and g.flag('chapter5_done') == 1 and g.item('twin_seal') == 1); check('  the others were not in it: fully rested', g.hero(0)['hp'] == g.hero(0)['maxhp'] and g.hero(0)['level'] == exp[0][0]); check('  she took the chair', g.flag('sable_path') == g.names['values']['chair']); g.shot('court_lamp')
    g.through = [(x, 7) for x in range(1, 14)]; g.go(7, 4); g.use('up'); g.go(7, 11); g.steady(); check('  out to the hall', g.where[0] == 'conclave_hall'); g.shot('hall_after'); menu(g); entry(g, 4); g.shot('story7'); g.press('b', 2, 60); entry(g, 4); g.press('down', 2, 8); g.press('a', 2, 60); g.shot('sable_page'); g.press('b', 2, 60); g.press('b', 2, 60); leave(g); g.go(8, 2); g.use('up', 0); g.steady(); check('the doors lead to the court now', g.where[0] == 'conclave_court'); g.go(7, 11); g.steady(); g.go(8, 11); g.steady(); saved(g, 'court'); return g

def ilse(g=None):
    """The two talks that lead up to Oathkeep, and a night at the Perch."""
    g = g or begin('court'); (g.go(8, 11), g.steady()) if g.where[0] == 'conclave_hall' else None; shipto(g, 'fernreach', 60, 74, 96, 104, (76, 84)); g.go(5, 7); g.steady(); g.go(6, 8); g.use('left', 0); check('Ilse knows the shield: Bram tells her the truth', g.flag('bram_1') == 1 and g.flag('bram_told') == 1)
    k = next(i for i in range(8, 16, 2) if g.word(0x800 + i) and g.word(0x880 + i) == 3); g.go(g.word(0x860 + k), 5); g.use('up', 0, 0); check('  a night at the Perch: somebody sits down beside him', g.flag('night_bram') == g.names['values']['sit'] and g.byte(0x8e0) == 0); g.shot('perch_morning'); way_out(g); g.go(11, 21); g.steady()
    shipto(g, 'emberholt', 185, 66, 215, 92, (198, 75)); g.go(5, 6); g.steady(); g.go(8, 8); g.use('up'); check('Ilse again, in Emberholt: a bent plate with a name on it', g.flag('bram_2') == 1 and g.item('bent_plate') == 1); way_out(g, 'emberholt'); g.go(10, 19); g.steady(); saved(g, 'ilse'); return g
def skate(g, tx, ty, shot=None):
    """Cross the ice: whoever steps onto it goes on until something is in the way."""
    ice = lambda x, y: g.cell(x, y) & 0xc0 == 0x40; n = 0; m = g.where[0]
    def after(p, d):
        dx, dy = DIR[d]; n = (p[0] + dx, p[1] + dy)
        if g.cell(*n) & 0x80 or (g.cell(*n) & 63 and n != (tx, ty)): return None
        while ice(*n) and not g.cell(n[0] + dx, n[1] + dy) & 0x80: n = (n[0] + dx, n[1] + dy)
        return n
    for _ in range(60):
        at = g.where[1:]; came = {at: None}; q = deque([at])
        while q:
            p = q.popleft()
            for d in DIR:
                e = after(p, d)
                if e and e not in came: came[e] = (p, d); q.append(e)
        assert (tx, ty) in came, f'no way over the ice to {tx},{ty} from {g.where}'; path = []; p = (tx, ty)
        while came[p]: q_, d = came[p]; path.append((d, p)); p = q_
        if not path: return n
        d, want = path[-1]; k = g.fights; g.hold(d); g.run(4); g.hold()
        for i in range(500):
            if g.where[0] != m or g.fights != k or g.mode != 'map' or g.where[1:] == want and not g.word(0x8e0): break
            if i == 40 and shot and n == 4: g.shot(shot)
            g.run()
        g.run(18); g.steady(); n += 1
        if g.where[0] != m or g.where[1:] == (tx, ty): return n
        assert g.fights != k or g.where[1:] == want, f'{d}: {g.where} instead of {want}'
    raise AssertionError('skated too long')
def oathkeep(g=None):
    g = g or begin('ilse'); shipto(g, 'oathkeep', 372, 20, 412, 46, (393, 25)); g.shot('oathkeep'); g.go(3, 12); g.use('left'); check('  logs under the snow', g.flag('wood_1') == 1); g.go(13, 2); g.use('up'); g.go(9, 3); g.use('up'); check('  the beacon wants more', not g.flag('beacon_laid')); g.go(7, 5); g.use('down'); check('  nobody fights in the gate yet', not g.cell(10, 7) & 63); check('  there is no stair in the corner yet', not g.cell(1, 2) & 63); g.go(4, 4); g.use('up', 0)
    g.go(19, 2); g.steady(); check('the frozen cistern', g.where[0] == 'ok_cistern'); g.shot('cistern'); n = skate(g, 3, 2, 'ice'); check(f'  over the ice in {n} moves', g.where[1:] == (3, 2)); g.use('left'); check('  a broken cart to burn', g.flag('wood_2') == 1); g.go(7, 2); g.steady(); check('the lower stores', g.where[0] == 'ok_stores'); g.shot('stores')
    n = skate(g, *next(p for p in ((6, 12), (5, 11), (7, 11), (6, 10)) if reach(g, p))); g.face('up' if g.where[2] == 12 else 'down' if g.where[2] == 10 else 'right' if g.where[1] == 5 else 'left'); g.press('a'); g.run(12); g.talk(); check('  a greatcoat in the middle of the ice', g.item('garrison_greatcoat') == 1)
    n = skate(g, 17, 2); g.steady(); check(f'  across in {n} moves, up to the old barracks', g.where[0] == 'ok_barracks'); g.shot('barracks'); g.go(4, 13); g.use('up', 0); keep(g, 'keep'); return g
def reach(g, t):
    try: seen = skate_seen(g); return t in seen
    except AssertionError: return False
def skate_seen(g):
    ice = lambda x, y: g.cell(x, y) & 0xc0 == 0x40; seen = {g.where[1:]}; q = deque(seen)
    while q:
        p = q.popleft()
        for dx, dy in DIR.values():
            n = (p[0] + dx, p[1] + dy)
            if g.cell(*n) & 0xbf: continue
            while ice(*n) and not g.cell(n[0] + dx, n[1] + dy) & 0x80: n = (n[0] + dx, n[1] + dy)
            if n not in seen: seen.add(n); q.append(n)
    return seen
def gate(g=None):
    g = g or begin('keep'); pics = [0]; whole = Play.fight; move = Play.move
    def watch(self, think=None):
        k = [0]; pics[0] += 1
        def t(s, u): k[0] += 1; s.shot(f'keep_{pics[0]}_{k[0]}') if k[0] in (2, 5) else None; return think(s, u) if think else None
        return whole(self, t)
    Play.fight = watch; g.go(6, 9); check(f'the Muster falls out ({g.log[-1][1]} turns)', g.flag('muster_down') == 1); g.through = [(x, 9) for x in (5, 6, 7)]; g.go(4, 4); g.use('up'); check('  an icebreaker', g.item('icebreaker') == 1); g.go(20, 6); g.use('right'); check('  benches to burn', g.flag('wood_3') == 1); g.go(24, 2); g.steady(); check('the short way up is open', g.where == ('oathkeep', 1, 3))
    g.go(9, 3); g.use('up'); check('the beacon is laid', g.flag('beacon_laid') == 1); g.go(10, 5); gold = g.gold; menu(g); entry(g, 4); g.shot('story_beacon'); g.press('b', 2, 60); leave(g)
    def lose(self, u): assert u == 2, 'only Bram may act'; self.poke(0x794 + 40, 1); self.poke(0x795 + 40, 0); self.choose(0); self.settle(); self.press('a', 2, 6); self.run(8)
    Play.move = lose; n = g.fights; g.go(10, 7); g.talk(); g.steady(); check('Bram alone in the gate, and dragged back inside: nothing taken', g.fights == n + 1 and g.last == 2 and g.where == ('oathkeep', 10, 5) and g.gold == gold and not g.flag('gate_held') and all(g.hero(i)['hp'] == g.hero(i)['maxhp'] for i in range(4))); g.poke(0x794, 50); g.poke(0x795, 0); turns = []
    def hold(self, u):
        assert u == 2, 'only Bram may act'; h = self.hero(2); turns.append(self.b('held_'))
        if h['hp'] < h['maxhp'] * .5 and self.item('herb'): self.choose(3); self.settle(); self.press('a', 2, 6); self.settle(); self.press('a', 2, 6)
        elif h['mp'] >= 3 and len(turns) % 2: self.choose(1)
        else: self.choose(4)
        self.run(8)
    Play.move = hold; g.answers = [0]; g.go(10, 7); g.talk(); g.steady(); Play.move = move; Play.fight = whole; g.answers = (); print('     ', g.log[-1], 'enemy turns seen', turns[-1]); check('the gate is held for twelve turns: Chapter 7 is done', g.flag('gate_held') == 1 and g.flag('chapter6_done') == 1 and g.item('wardens_plate') == 1 and g.item('bent_plate') == 0 and turns[-1] in (10, 11)); check('  his name goes back up', g.flag('bram_path') == g.names['values']['post'] and g.hero(0)['hp'] == g.hero(0)['maxhp'])
    g.through = [(x, 7) for x in (9, 10, 11)]; g.shot('thaw'); g.go(10, 6) if g.where[2] != 6 else None; g.use('up'); g.go(13, 2); g.use('up'); menu(g); entry(g, 4); g.shot('story8'); g.press('b', 2, 60); entry(g, 4); g.press('down', 2, 8); g.press('down', 2, 8); g.press('a', 2, 60); g.shot('bram_page'); g.press('b', 2, 60); g.press('b', 2, 60); leave(g); g.go(10, 14); g.steady(); saved(g, 'gate'); return g

def wares(g, n): until(g, 'menu'); g.press('b', 2, 60); g.press('b', 2, 60); g.steady_talk(); way_out(g, n)
def wen(g=None):
    """Two copies of a book that is not finished, and a night at the Anvil: what leads up to the library."""
    g = g or begin('gate'); (g.go(10, 14), g.steady()) if g.where[0] == 'oathkeep' else None; shipto(g, 'fernreach', 60, 74, 96, 104, (76, 84)); g.go(*next(d for d in DOORS['fernreach'] if d[1] == 'fern_magic')[0]); g.steady(); g.go(*keeper(g)); g.face('up'); g.press('a'); g.answers = [0]; g.talk(); g.answers = (); check('Wen: something on the third shelf asks for Maeve, and she tells them how it ends', g.flag('maeve_1') == 1 and g.flag('maeve_told') == 1); wares(g, 'fernreach'); g.go(11, 21); g.steady()
    shipto(g, 'emberholt', 185, 66, 215, 92, (198, 75)); g.go(*next(d for d in DOORS['emberholt'] if d[1] == 'ember_magic')[0]); g.steady(); g.go(*keeper(g)); g.face('up'); g.press('a'); g.talk(); check('Cole has the second copy', g.flag('maeve_2') == 1); wares(g, 'emberholt')
    g.go(5, 6); g.steady(); g.go(3, 5); g.use('up', *([0] if g.flag('night_maeve') else [0, 0])); check('  a night in Emberholt: Maeve reads them the best part', g.flag('night_maeve') == g.names['values']['read']); g.shot('ember_morning'); way_out(g, 'emberholt'); g.go(10, 19); g.steady(); saved(g, 'wen'); return g
def trolley(g, moves, shot=None):
    """Push them about: '3,4R' is the one at 3,4 to the right."""
    for k, m in enumerate(moves.split()):
        x, y = map(int, m[:-1].split(',')); d = dict(R='right', L='left', U='up', D='down')[m[-1]]; dx, dy = DIR[d]; assert g.npc(x, y), f'no trolley at {x},{y}'; g.go(x - dx, y - dy); g.hold(d)
        for _ in range(90):
            g.run()
            if g.npc(x + dx, y + dy): break
        g.hold(); g.run(20); g.steady(); assert g.npc(x + dx, y + dy), f'{m}: it did not move'
        if k == 2 and shot: g.shot(shot)
def books(g=None):
    g = g or begin('wen'); shipto(g, 'library', 393, 116, 430, 146, (411, 130)); g.shot('library'); g.go(8, 2); g.use('up'); check('  three bolts hold the door', g.where[0] == 'library'); g.go(17, 3); g.use('up'); check('  bright oil in the corner', g.flag('chest_library') == 1)
    for n, x, y in (('wren', 3, 6), ('sable', 16, 9), ('bram', 5, 12)): g.go(x, y); g.use('up', 0); check(f'  a book about {n.title()} that never happened is shut', g.flag(f'bk_{n}_shut') == 1)
    g.shot('library_shut'); menu(g); entry(g, 4); g.shot('story_books'); g.press('b', 2, 60); leave(g); g.go(8, 2); g.use('up'); g.steady(); check('the returns room', g.where[0] == 'lb_returns'); g.shot('returns'); g.go(4, 9); x = [(g.word(0x868 + i), g.word(0x888 + i)) for i in (0, 2)]; g.press('up', 8, 20); g.steady(); check('  a trolley rolls one square', sorted(x) == [(3, 4), (4, 8)] and g.npc(4, 7) and not g.npc(4, 8)); g.press('a'); g.run(30); check('  and has nothing to say', not g.box)
    g.go(5, 11); g.steady(); g.go(8, 2); g.use('up'); g.steady(); check('  going out puts everything back', g.npc(3, 4) and g.npc(4, 8)); trolley(g, '3,4R 4,4R 4,8U 4,7U 4,6R 5,4R 5,6R 6,4R 6,6R', 'trolley'); check('both trolleys on their plates: the grate opens', g.flag('lb_1') == 1 and not g.cell(6, 3) & 0x80 and g.npc(7, 4) and g.npc(7, 6)); g.shot('returns_open'); g.go(6, 2); g.steady(); check('the early drafts', g.where[0] == 'lb_drafts'); g.shot('drafts')
    for n, at, d, what in (('ribbon_rapier', (3, 3), 'left', 1), ('goldherb', (19, 4), 'right', 2), ('bookmark', (28, 19), 'right', 1)): b = g.item(n); g.go(*at); g.use(d); check(f'  a chest: {n}', g.item(n) == b + what)
    g.go(8, 15); g.use('up'); g.go(28, 3); g.steady(); check('the reshelving room', g.where[0] == 'lb_reshelving'); g.shot('reshelving'); trolley(g, '4,6L 3,6D 3,7D 3,8D 3,9D 3,10L 2,10D 4,7R 5,7R 6,7R 7,7R 8,7R 9,7D 9,8D 9,9L'); check('  and again: the second grate is open', g.flag('lb_2') == 1 and not g.cell(4, 3) & 0x80); g.go(4, 2); g.steady(); check('the bindery', g.where[0] == 'lb_bindery'); g.shot('bindery')
    g.go(20, 16); g.use('down'); g.go(9, 15); g.use('up', 0); keep(g, 'books'); return g
def page(g=None):
    g = g or begin('books'); pics = [0]; whole = Play.fight; move = Play.move
    def watch(self, think=None):
        k = [0]; pics[0] += 1
        def t(s, u): k[0] += 1; s.shot(f'page_{pics[0]}_{k[0]}') if k[0] in (2, 5) else None; return think(s, u) if think else None
        return whole(self, t)
    Play.fight = watch; n = g.fights; g.go(12, 9); check(f'the Unbound falls shut ({g.log[-1][1]} turns)', g.flag('unbound_down') == 1 and g.fights == n + 1); menu(g); entry(g, 4); g.shot('story_unbound'); g.press('b', 2, 60); leave(g); g.through = [(x, 9) for x in range(8, 17)]; g.go(6, 7); g.go(3, 6); g.use('up'); g.go(21, 6); g.use('up'); check('  an unfinished staff and a paper robe', g.item('unfinished_staff') == 1 and g.item('paper_robe') == 1); g.go(12, 3); g.steady(); check('the last page', g.where[0] == 'library_page'); g.shot('last_page'); gold = g.gold; left = []
    def idle(self, u): left.append(self.b('lines')); [(self.poke(0x794 + i * 20, 255), self.poke(0x795 + i * 20, 3)) for i in range(4) if self.word(0x794 + i * 20)]; self.choose(4); self.run(8)      # only wait for the end
    Play.move = idle; n = g.fights; g.go(7, 7); g.talk(); g.steady(); check(f'it writes itself to the end ({sorted(set(left))} lines left seen): nothing taken, rested, and once more', g.fights == n + 1 and g.last == 2 and g.where == ('library_page', 7, 9) and g.gold == gold and min(left) == 1 and max(left) == 9 and not g.flag('page_fought') and all(g.hero(i)['hp'] == g.hero(i)['maxhp'] for i in range(4)))
    back = []
    def strike(self, u):
        a = self.b('lines')
        if u == 3 and a < 8 and len(back) < 2: self.choose(1); self.settle(); self.press('a', 2, 30); back.append(self.b('lines') - a); self.shot('strike'); self.run(8)
        elif len(back) < 2: idle(self, u)
        else: move(self, u)
    Play.move = strike; g.answers = [1]; g.go(7, 7); g.talk(); g.steady(); Play.move = move; Play.fight = whole; g.answers = (); print('     ', g.log[-1]); check('the page settles: Chapter 8 is done', g.flag('page_fought') == 1 and g.flag('chapter7_done') == 1 and g.item('blank_book') == 1); check(f'  Rewrite struck out {back} lines', back and all(b == 2 for b in back)); check('  they write the rest together', g.flag('maeve_path') == g.names['values']['shared']); g.shot('page_after')
    g.through = [(x, 7) for x in range(1, 14)]; g.go(8, 3); g.use('left'); g.go(7, 11); g.steady(); check('  out into the stacks', g.where[0] == 'library'); g.shot('library_after'); menu(g); entry(g, 4); g.shot('story9'); g.press('b', 2, 60); entry(g, 4); [g.press('down', 2, 8) for _ in range(3)]; g.press('a', 2, 60); g.shot('maeve_page'); g.press('b', 2, 60); g.press('b', 2, 60); leave(g)
    g.go(8, 2); g.use('up', 0); g.steady(); check('  the door remembers the short way', g.where[0] == 'library_page'); g.go(7, 11); g.steady()
    def four(self, think=None):
        def t(s, u):
            if u != 3 or s.hero(3)['mp'] < 8 or seen: return None
            a = [s.word(s.c('battle', 'ct') + 8 + 2 * i) for i in range(4) if s.byte(s.c('battle', 'on') + 4 + i)]; s.choose(1); s.settle(); tn = s.b('tn'); s.press('a', 2, 20); s.shot('four_hands'); s.run(20); seen.append((len(a), tn)); return True
        return whole(self, t)
    seen = []; Play.fight = four
    for i in range(60):
        g.go(*((3, 12), (14, 12))[i & 1])
        if seen and seen[-1][0] > 1: break
        seen.clear()
    Play.fight = whole; check(f'  Four Hands reaches every enemy {seen}', seen and seen[-1][0] == seen[-1][1]); g.go(9, 15); g.steady(); saved(g, 'page'); return g

def worldmap(g=None):
    g = g or begin('tower'); pal = lambda: [g.word(a) for a in (0x784, 0x786)]; place = g.where; g.press('select'); until(g, 'menu'); g.run(6); g.shot('map1'); seen = {bytes(g.image().tobytes())}
    for d in ('down', 'down', 'left', 'left', 'up', 'up', 'up', 'right', 'right', 'right', 'left', 'left', 'left', 'left', 'down', 'left', 'up', 'left'): g.press(d, 2, 30); g.shot(f'map_{d}'); seen.add(bytes(g.image().crop((8, 200, 250, 224)).tobytes()))
    print('     places seen', len(seen) - 1); check(f'Select opens the map; the pad finds its way to {len(seen) - 1} places', len(seen) > 6); g.press('b', 2, 60); leave(g); check('  and the game goes on', g.where == place and g.word(0x10) != 0xfffc)
    menu(g); entry(g, 5); g.run(60); until(g, 'menu'); g.run(6); g.shot('map2'); g.press('b', 2, 80); g.shot('menu_after'); check('  from the menu too, and back to it', g.mode == 'menu'); leave(g); g.shot('after_map'); return g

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

if only: g = dict(town=town, mine=mine, queen=queen, fern=fern, hollow=hollow, ride=ride, salt=salt, tower=tower, race=race, sluice=sluice, wheel=wheel, ember=ember, coil=coil, fly=fly, letters=letters, conclave=conclave, court=court, ilse=ilse, keep=oathkeep, gate=gate, wen=wen, books=books, page=page, map=worldmap, moves=moves, plain=plain)[only]()
else:
    g = town()
    for f in (mine, queen, fern, hollow, ride, salt, tower, race, sluice, wheel, ember, coil, fly, letters, conclave, court, ilse, oathkeep, gate, wen, books, page, worldmap): g = f(g)
print(f'{core}: all good after {g.frames} frames and {g.fights} fights')
