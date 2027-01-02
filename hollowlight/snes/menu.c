/* The menu, the shops, and a new party. Same pages as js/menu.js and js/shop.js. */
#define MENU
#include "common.h"
#include "common.c"

static const char *const statName[] = {"Max HP", "Max MP", "Strength", "Magic", "Defence", "Spirit", "Speed"};
static const char *const slotName[] = {"Weapon", "Armor", "Charm"};
static const u8 times[] = {1, 2, 4, 8, 10, 20};
static char buf[60]; static u8 bufn;
static void begin(void) { bufn = 0; buf[0] = 0; }
static void add(const char *s) { while (*s) buf[bufn++] = *s++; buf[bufn] = 0; }

/* ---- what stands on the screen as sprites ---- */
static u8 faces, faceX, faceY, faceStep, hx, hy, clock_;         /* faces: one bit for each hero */
static void showClock(void);
static void frame(void) {
  static u8 i; eng(E_HIDE); if (hy) hand(hx + (FRAME >> 4 & 1), hy);
  for (i = 0; i < 4; ++i) if (faces & 1 << i) { arg[0] = i; arg[1] = faceX; arg[2] = faceY + i * faceStep - 9; eng(E_ACTOR); }
  tick(); if (clock_ && !FRAME) showClock();
}
static void wipe(void) { eng(E_CLEAR); paint(0, 0, 32, 28, 0); faces = hy = clock_ = 0; }
/* A short message in the middle; the page has to be drawn again afterwards. */
static void note(const char *s) { static u8 i; box(20, 96, 216, 28); paint(2, 12, 28, 4, 0); text(128 - (width(s) >> 1), 106, s); eng(E_FLUSH); hy = 0; for (i = 0; i < 10; ++i) frame(); for (i = 0; i < 90 && !(pressed & (BTN_A | BTN_B)); ++i) frame(); }

/* ---- lists ---- */
#define MOST 80                                        /* more than there are kinds of things */
static const char *lab[MOST], *desc[MOST]; static u8 off[MOST]; static u16 val[MOST];     /* val: 0 shows nothing */
static u8 descX, descY, descW, descH, hook, sides; static const char *before; static void hooked(u8 cur);
enum { NOTHING = 255, SIDE = 254, START = 253 };
static u8 pick(u8 n, u8 x, u8 y0, u8 w, u8 rows, u8 step, u8 cur) {
  static u8 top, i, v, old, y; static u16 e; if (cur >= n) cur = n ? n - 1 : 0; top = cur >= rows ? cur - rows + 1 : 0; old = 255;
  for (;;) {
    if (old == 255) {
      fill(x, y0 - 2, w, rows * step, 1);
      for (i = 0; i < rows && top + i < n; ++i) { y = y0 + i * step; v = top + i; if (off[v]) dark(x + 14, y, lab[v]); else text(x + 14, y, lab[v]); if (val[v]) { e = x + w - 4; right(e, y, small(val[v])); if (before) right(e - width(small(val[v])), y, before); } }
      if (top) right(x + w - 2, y0 - 2, "^"); if (top + rows < n) right(x + w - 2, y0 + rows * step - 10, "v"); old = 254; eng(E_FLUSH);
    }
    hx = x; hy = n ? y0 + (cur - top) * step : 0; frame();
    if (!pressed && old != cur) { if (descH) { fill(descX, descY, descW, descH, 1); if (n && desc[cur]) para(descX, descY, descW, 12, desc[cur]); } if (hook) hooked(cur); old = cur; eng(E_FLUSH); continue; }
    if (pressed & BTN_B) { SFX(SND_cancel); hy = 0; return NOTHING; } if (sides && pressed & (BTN_LEFT | BTN_RIGHT)) { SFX(SND_cursor); hy = 0; return SIDE; }
    if (!n) continue; if (pressed & BTN_A) { if (off[cur]) SFX(SND_deny); else { SFX(SND_confirm); hy = 0; return cur; } }
    if (pressed & BTN_DOWN) cur = cur + 1 < n ? cur + 1 : 0; else if (pressed & BTN_UP) cur = cur ? cur - 1 : n - 1; else continue; SFX(SND_cursor);
    if (cur < top || cur >= top + rows) { top = cur < top ? cur : cur - rows + 1; old = 255; }
  }
}
/* One of the heroes in the big window; which: bits of those who can be chosen. */
static u8 who(u8 cur, u8 x, u8 y0, u8 step, u8 which) {
  if (!which) return NOTHING; while (!(which & 1 << cur)) cur = (cur + 1) & 3;
  for (;;) {
    hx = x; hy = y0 + cur * step; frame(); if (pressed & BTN_B) { SFX(SND_cancel); hy = 0; return NOTHING; } if (pressed & BTN_A) { SFX(SND_confirm); hy = 0; return cur; } if (pressed & 0x0f00) SFX(SND_cursor);
    if (pressed & (BTN_DOWN | BTN_RIGHT)) do cur = (cur + 1) & 3; while (!(which & 1 << cur)); else if (pressed & (BTN_UP | BTN_LEFT)) do cur = (cur + 3) & 3; while (!(which & 1 << cur));
  }
}
static void clearList(u8 n) { static u8 i; for (i = 0; i < n; ++i) { off[i] = 0; val[i] = 0; desc[i] = 0; } descH = hook = sides = 0; before = 0; }

/* ---- the first page ---- */
static void gauge(u8 x, u8 y, u8 w, u16 v, u16 most) { fill(x, y, w, 5, 2); if (v) fill(x + 1, y + 1, 1 + (u16)((u32)(w - 3) * v / most), 3, 3); }
static void drawHero(u8 i) {
  static u8 y, r; static Hero *p; p = &PARTY[i]; y = 8 + i * 56; r = 1 + i * 7; fill(118, y, 132, 44, 1);
  text(120, y, heroes[i].name); begin(); add("Level "); add(small(p->level)); right(248, y, buf); paint(15, r, 6, 1, GOLDEN << 10); paint(21, r, 10, 1, WHITE << 10);
  text(120, y + 16, "HP"); begin(); add(small(p->hp)); add("/"); add(small(p->maxhp)); right(190, y + 16, buf); gauge(200, y + 18, 48, p->hp, p->maxhp); paint(25, r + 2, 6, 1, GREEN << 10);
  text(120, y + 32, "MP"); begin(); add(small(p->mp)); add("/"); add(small(p->maxmp)); right(190, y + 32, buf); gauge(200, y + 34, 48, p->mp, p->maxmp); paint(25, r + 4, 6, 1, BLUE << 10); paint(15, r + 2, 2, 1, (p->hp ? DIM : RED) << 10); paint(15, r + 4, 2, 1, DIM << 10);
}
static void drawParty(void) { static u8 i; box(76, 0, 180, 224); paint(10, 0, 22, 28, 0); for (i = 0; i < 4; ++i) drawHero(i); faces = 15; faceX = 94; faceY = 24; faceStep = 56; }
static void showClock(void) { static u32 s; static u16 m; s = TIME / 3600; m = (u16)s; fill(34, 204, 38, 10, 1); begin(); add(small(m / 60)); add(m % 60 < 10 ? ":0" : ":"); add(small(m % 60)); right(70, 204, buf); eng(E_FLUSH); }
static void drawPurse(void) { box(0, 178, 76, 46); text(8, 184, "Gold"); paint(1, 23, 4, 1, DIM << 10); text(8, 204, "Time"); right(70, 192, number(GOLD)); clock_ = 1; showClock(); }
static const char *const rootRows[] = {"Party", "Equip", "Items", "Magic", "Story", "Map", "Save", "Cheats"};
static void drawRoot(void) { static u8 i; wipe(); drawParty(); box(0, 0, 76, 119); for (i = 0; i < 8; ++i) if (i == 6 && !(MAP_FLAGS & 1)) dark(18, 88, rootRows[i]); else text(18, 10 + i * 13, rootRows[i]); drawPurse(); }

/* ---- items ---- */
static u8 held_[MOST]; static u8 heldN;
static u8 helps(const Act *a) { static u8 i; for (i = 0; i < a->n; ++i) if (a->fxs[i].type >= HEAL) return 1; return 0; }
static const Effect *mainEffect(const Act *a) { return a->fxs[0].type == CURE ? &a->fxs[1] : &a->fxs[0]; }
static void listBag(u8 selling) {
  static u8 i; static const Thing *t; heldN = 0; for (i = 0; i < THINGS && heldN < MOST; ++i) if (ITEMS[i]) { t = &things[i]; if (selling && !t->price) continue; held_[heldN] = i; lab[heldN] = t->name; ++heldN; }
  clearList(heldN); for (i = 0; i < heldN; ++i) { t = &things[held_[i]]; desc[i] = t->desc; if (selling) val[i] = t->price / 2; else { val[i] = ITEMS[held_[i]]; off[i] = t->kind != USE || !helps(&uses[t->use]); } }
}
static void recovered(u8 h, u16 n, u8 mana) { SFX(SND_heal); begin(); add(heroes[h].name); add(" recovered "); add(small(n)); add(mana ? " MP." : " HP."); note(buf); }
static void itemsPage(void) {
  static u8 r, h, cur, id; static u16 n; static const Effect *e; cur = 0;
  for (;;) {
    if (!0) { listBag(0); } if (!heldN) { note("The bag is empty."); return; }
    faces = 0; box(76, 0, 180, 178); box(76, 178, 180, 46); paint(10, 0, 22, 28, 0); before = "x"; descX = 86; descY = 188; descW = 160; descH = 30;
    /* entries that cannot be used here may still be read: B leaves */
    r = pick(heldN, 82, 10, 168, 12, 14, cur); if (r == NOTHING) return; cur = r; id = held_[r]; e = mainEffect(&uses[things[id].use]); drawParty(); eng(E_FLUSH); h = 0;
    while (ITEMS[id]) { h = who(h, 78, 24, 56, 15); if (h == NOTHING) break; n = support(e, &PARTY[h], 0); if (n) { --ITEMS[id]; recovered(h, n, e->type == MANA); } else SFX(SND_deny), note("It would have no effect."); drawParty(); eng(E_FLUSH); }
  }
}
static void listSpells(u8 h) { static u8 i; static const Act *a; learnt(h); clearList(knownN); for (i = 0; i < knownN; ++i) { a = &spells[known[i]]; lab[i] = a->name; desc[i] = a->desc; val[i] = a->mp; off[i] = !helps(a) || a->mp > PARTY[h].mp || !PARTY[h].hp; } }
static void magicPage(void) {
  static u8 h, r, t, i, cur; static u16 n, m; static const Act *a; h = 0;
  for (;;) {
    drawParty(); eng(E_FLUSH); h = who(h, 78, 24, 56, 15); if (h == NOTHING) return; cur = 0;
    for (;;) {
      listSpells(h); faces = 0; box(76, 0, 180, 178); box(76, 178, 180, 46); paint(10, 0, 22, 28, 0); text(88, 8, heroes[h].name); paint(10, 1, 12, 1, GOLDEN << 10); begin(); add(small(PARTY[h].mp)); add(" MP"); right(246, 8, buf);
      before = 0; descX = 86; descY = 188; descW = 160; descH = 30; r = pick(knownN, 82, 28, 168, 10, 15, cur); if (r == NOTHING) break; cur = r; a = &spells[known[r]]; drawParty(); eng(E_FLUSH); measure(h, PARTY[h].gear); m = stats[MAG]; t = h;
      while (PARTY[h].mp >= a->mp) {
        t = who(t, 78, 24, 56, 15); if (t == NOTHING) break; n = 0; if (a->target == ALLIES) { for (i = 0; i < 4; ++i) n += support(mainEffect(a), &PARTY[i], m); } else n = support(mainEffect(a), &PARTY[t], m);
        if (n) { PARTY[h].mp -= a->mp; if (a->target == ALLIES) SFX(SND_heal), note("The party feels better."); else recovered(t, n, 0); } else SFX(SND_deny), note("It would have no effect."); drawParty(); eng(E_FLUSH);
      }
    }
  }
}

/* ---- one hero ---- */
static void heroPage(void) {
  static u8 h, i, y; static Hero *p; static u16 old; h = 0;
  for (;;) {
    drawParty(); eng(E_FLUSH); h = who(h, 78, 24, 56, 15); if (h == NOTHING) return; clock_ = 0;
    for (;;) {
      p = &PARTY[h]; measure(h, p->gear); learnt(h); box(0, 0, 256, 224); paint(0, 0, 32, 28, 0); faces = 1 << h; faceX = 14; faceStep = 0; faceY = 18; hy = 0;
      text(40, 8, heroes[h].name); paint(5, 1, 10, 1, GOLDEN << 10); text(40, 20, heroes[h].job); begin(); add("Level "); add(small(p->level)); if (p->level < 99) { add("   "); add(number(expFor[p->level] - p->exp)); add(" EXP to next"); } right(245, 8, buf);
      for (i = 2; i < 7; ++i) { y = 24 + i * 12; text(14, y, statName[i]); right(96, y, small(stats[i])); }
      for (i = 0; i < knownN && i < 6; ++i) { y = 36 + i * 12; text(120, y, spells[known[i]].name); begin(); add(small(spells[known[i]].mp)); add(" MP"); right(244, y, buf); } if (knownN > 6) text(120, 108, "and more, under Magic");
      text(14, 120, cmdName(h)); paint(0, 15, 32, 1, GOLDEN << 10); para(14, 131, 228, 11, cmdDesc_(h)); para(14, 176, 228, 12, hasWay(h) ? wayStory[h - 1][path(h)] : heroes[h].story); paint(0, 22, 32, 4, DIM << 10); eng(E_FLUSH);
      do frame(); while (!(pressed & (BTN_A | BTN_B | BTN_LEFT | BTN_RIGHT))); if (pressed & (BTN_A | BTN_B)) break; h = (pressed & BTN_RIGHT ? h + 1 : h + 3) & 3;
    }
    old = 0; drawRoot(); 
  }
}

/* ---- equipment ---- */
static u8 eqHero, eqSlot, worn[3], choice[MOST], choiceN;
static u8 fits(u8 h, u8 id) { return things[id].kind >= WEAPON && things[id].who & 1 << h; }
static void listGear(u8 h, u8 slot) {
  static u8 i; choiceN = 0; if (slot == 2 && PARTY[h].gear[2] != 255) { choice[0] = 255; lab[0] = "Take it off"; choiceN = 1; }
  for (i = 0; i < THINGS && choiceN < MOST; ++i) if (ITEMS[i] && things[i].kind == WEAPON + slot && fits(h, i)) { choice[choiceN] = i; lab[choiceN++] = things[i].name; }
  clearList(choiceN); for (i = 0; i < choiceN; ++i) if (choice[i] != 255) { val[i] = ITEMS[choice[i]]; desc[i] = things[choice[i]].desc; }
}
/* Stats as they are, or as they would be wearing worn. */
static void showStats(u8 compare) {
  static u8 i, y; static u16 now[7]; measure(eqHero, PARTY[eqHero].gear); for (i = 0; i < 7; ++i) now[i] = stats[i]; if (compare) measure(eqHero, worn); fill(150, 76, 102, 98, 1);
  for (i = 0; i < 7; ++i) { y = 80 + i * 13; text(154, y, statName[i]); right(222, y, small(stats[i])); if (stats[i] > now[i]) { begin(); add("+"); add(small(stats[i] - now[i])); right(248, y, buf); } if (stats[i] < now[i]) { begin(); add("-"); add(small(now[i] - stats[i])); right(248, y, buf); } }
}
static void drawSlots(void) { static u8 i; fill(66, 8, 184, 54, 1); for (i = 0; i < 3; ++i) { text(70, 12 + i * 16, slotName[i]); text(126, 12 + i * 16, PARTY[eqHero].gear[i] == 255 ? (const char *)"Empty" : things[PARTY[eqHero].gear[i]].name); } }
static void wear(u8 h, u8 slot, u8 id) { static u8 old; SFX(SND_guard); old = PARTY[h].gear[slot]; if (old != 255) ++ITEMS[old]; if (id != 255) --ITEMS[id]; PARTY[h].gear[slot] = id; settle(h); }
static void equipPage(void) {
  static u8 r, i, k; eqHero = 0;
  for (;;) {
    drawParty(); eng(E_FLUSH); eqHero = who(eqHero, 78, 24, 56, 15); if (eqHero == NOTHING) return; clock_ = 0; wipe(); eqSlot = 0;
    box(0, 0, 256, 70); box(0, 70, 146, 108); box(146, 70, 110, 108); box(0, 178, 256, 46); faces = 1 << eqHero; faceX = 22; faceY = 24; faceStep = 0; text(14, 50, heroes[eqHero].name);
    for (;;) {
      drawSlots(); showStats(0); fill(4, 76, 138, 98, 1); fill(8, 184, 240, 34, 1); r = PARTY[eqHero].gear[eqSlot]; if (r != 255) para(12, 188, 230, 12, things[r].desc);
      listGear(eqHero, eqSlot); for (i = 0; i < choiceN && i < 6; ++i) text(20, 80 + i * 15, lab[i]); eng(E_FLUSH);
      for (;;) { hx = 54; hy = 12 + eqSlot * 16; frame(); if (pressed & (BTN_A | BTN_B)) break; if (pressed & BTN_DOWN) { eqSlot = eqSlot == 2 ? 0 : eqSlot + 1; break; } if (pressed & BTN_UP) { eqSlot = eqSlot ? eqSlot - 1 : 2; break; } }
      if (pressed & BTN_B) { SFX(SND_cancel); break; } if (!(pressed & BTN_A)) { SFX(SND_cursor); continue; } SFX(SND_confirm);
      if (!choiceN) { SFX(SND_deny); note("Nothing else fits there."); box(0, 70, 146, 108); box(146, 70, 110, 108); continue; }
      hook = 1; before = "x"; descX = 12; descY = 188; descW = 230; descH = 30; k = pick(choiceN, 6, 80, 136, 6, 15, 0); hook = 0; if (k != NOTHING) wear(eqHero, eqSlot, choice[k]);
    }
    drawRoot();
  }
}

/* ---- the story so far, saving, cheats ---- */
static const char *const chapterName[] = {"Chapter 1", "Chapter 2", "Chapter 3", "Chapter 4", "Chapter 5", "Chapter 6", "Chapter 7", "Chapter 8", "Chapter 9"};
static u8 chapterNow(void) { return FLAG(F_LIBRARY) ? 8 : FLAG(F_OATH) ? 7 : FLAG(F_CONCLAVE) ? 6 : FLAG(F_SHIP) ? 5 : FLAG(F_MILL) ? 4 : FLAG(F_LIGHT) ? 3 : FLAG(F_STRIDER) ? 2 : FLAG(F_DONE) != 0; }
static void goalPage(void) {
  static const u16 books[] = F_BOOKS; static u8 n;
  faces = 0; box(76, 0, 180, 224); paint(10, 0, 22, 28, 0);
  n = chapterNow();
  text(88, 8, chapterName[n]); text(88, 24, n == 8 ? (const char *)"To Be Continued" : chapter[n + n]); paint(10, 3, 21, 1, GOLDEN << 10);
  para(88, 44, 156, 12, n == 8 ? (const char *)"The seventh lamp is burning, and Chapter 8 is done. Chapter 9 comes in a later version of this cartridge. Until then the whole world is open to fly over, hunt and grow strong in. Somebody left prizes in the Closed Stacks." :
    n == 7 && FLAG(F_UNBOUND) ? (const char *)"The Unbound is asleep. Up the stairs behind it, somebody is writing the last page." :
    n == 7 && FLAG(books[0]) && FLAG(books[1]) && FLAG(books[2]) ? (const char *)"The three books are shut, and the door behind the stacks is open. Somewhere below, a pen is scratching." :
    n == 6 && FLAG(F_BEACON) ? (const char *)"The fire is laid, and Sable needs time. Somebody has to stand in the gate of Oathkeep. Bram will do it alone." :
    n == 5 && FLAG(F_INVIG) ? (const char *)"The Invigilator has let you pass. The court is at the top of the stairs behind it. Sable will have to go in alone." :
    n == 4 && FLAG(F_COIL) ? (const char *)"You have the heart coil. Bring it to Ottoline in Emberholt." : n == 4 && FLAG(F_GOLEM) ? (const char *)"The furnace is cold. The heart coil is in the chest behind it." :
    n == 3 && FLAG(F_UNDERTOW) ? (const char *)"The wheel turns again. Tamsin is waiting in the yard of the mill." :
    n == 1 && FLAG(F_FOUND) ? (const char *)"Biscuit is on his way home. Go back to Juna in Fernreach." : !n && FLAG(F_EMBER) ? (const char *)"You have the ember. Bring it home to Osric in Wickhollow." : chapter[n + n + 1]);
  eng(E_FLUSH); hy = 0; do frame(); while (!(pressed & (BTN_A | BTN_B)));
}
/* The world map: every place the party knows, where the story goes next, and where the party is. */
static void load(const Far *f, u16 len, u16 to, u8 what) { arg[0] = f->at; arg[1] = f->bank; arg[2] = len; arg[3] = to; eng(what); }
static u8 whole;                                                   /* 1 while the map page shows the whole world */
static u8 px(const Place *p) { return whole ? p->wx : p->x; }
static u8 py(const Place *p) { return whole ? p->wy : p->y; }
static u8 shown(u8 i, u16 goal) { static const Place *p; p = &places[i]; if (px(p) == 255 || py(p) == 255) return 0; return FLAG(p->seen) || (p->been && FLAG(p->been)) || p->goal & goal; }
static u8 apart(u8 a, u8 b) { return a > b ? a - b : b - a; }
/* The nearest place in the direction of the pad. */
static u8 toward(u8 from, u16 pad, u16 goal) {
  static u8 i, best, dx, dy; static u16 d, least; static const Place *a, *b; best = from; least = 65535u; a = &places[from];
  for (i = 0; i < PLACES; ++i) {
    b = &places[i]; if (i == from || !shown(i, goal)) continue; dx = apart(px(a), px(b)); dy = apart(py(a), py(b));
    if (pad & (BTN_LEFT | BTN_RIGHT)) { if (dy / 3 >= dx || (pad & BTN_LEFT ? px(b) > px(a) : px(b) < px(a))) continue; d = dx + dy + dy; } else { if (dx / 3 >= dy || (pad & BTN_UP ? py(b) > py(a) : py(b) < py(a))) continue; d = dy + dx + dx; }
    if (d < least) { least = d; best = i; }
  }
  return best;
}
static void mapPage(void) {
  static u8 i, at, old, x, y, here_; static u16 goal; static const Place *p; static const MapPic *m; goal = 1 << chapterNow(); i = here[W_MAP]; whole = W_MAP == WORLD ? W_X > 255 || W_Y > 255 : i != NOTHING && places[i].x == 255;
  if (FLAG(F_SHIP)) for (i = 0; i < PLACES; ++i) if (places[i].goal & goal && places[i].x == 255) whole = 1;      /* the story goes on far away */
again:
  at = NOTHING; m = &mapPics[whole]; here_ = 1;
  wipe(); eng(E_HIDE); load(&m->tiles, m->len, 0x2000, E_VRAM); load(&m->map, 2048, 0x3c00, E_VRAM); load(&m->pal, 32, 32, E_CGRAM);
  box(0, 0, 200, 200); fill(4, 4, 192, 192, 0); box(200, 0, 56, 200); box(0, 200, 256, 24);
  text(218, 12, "You"); text(218, 28, "Next"); text(218, 44, "Known"); text(218, 60, "Gloom"); CAMX = -4; CAMY = -3; if (FLAG(F_SHIP)) { text(206, 164, "Press A"); text(206, 180, whole ? "West" : "World"); }
  if (W_MAP == WORLD) { if (whole) { x = W_X * 3 / 8; y = 24 + W_Y * 3 / 8; } else if (W_X < 256 && W_Y < 256) { x = W_X * 3 / 4; y = W_Y * 3 / 4; } else { here_ = 0; x = y = 96; } } else { i = here[W_MAP]; if (i != NOTHING) { x = px(&places[i]); y = py(&places[i]); } if (i == NOTHING || x == 255) { here_ = 0; x = y = 96; } else at = i; }
  if (at == NOTHING) { static u16 d, least; least = 65535u; for (i = 0; i < PLACES; ++i) if (shown(i, goal)) { p = &places[i]; d = apart(px(p), x); d += apart(py(p), y); if (d < least) { least = d; at = i; } } }
  arg[0] = 1; eng(E_LAYER); old = NOTHING;
  for (;;) {
    if (old != at) { fill(8, 204, 240, 16, 1); if (at != NOTHING) { p = &places[at]; text(12, 207, p->name); right(244, 207, p->goal & goal ? "The story goes on here" : p->gloom ? "Strong enemies" : ""); } eng(E_FLUSH); if (old == NOTHING) eng(E_IN); old = at; }
    eng(E_HIDE); if (at != NOTHING) { p = &places[at]; hand(px(p) - 15 + (FRAME >> 4 & 1), py(p)); }
    if (here_ && FRAME & 16) sprite(x + 1, y + 1, UI(T_DOT_YOU), 0);
    for (i = 0; i < PLACES; ++i) if (shown(i, goal)) { p = &places[i]; sprite(px(p) + 1, py(p) + 1, p->goal & goal ? UI(T_DOT_NEXT) : p->gloom ? UI(T_DOT_GLOOM) : UI(T_DOT_KNOWN), 0); }
    sprite(207, 12, UI(T_DOT_YOU), 0); sprite(207, 28, UI(T_DOT_NEXT), 0); sprite(207, 44, UI(T_DOT_KNOWN), 0); sprite(207, 60, UI(T_DOT_GLOOM), 0); tick();
    if (pressed & BTN_A && FLAG(F_SHIP)) { SFX(SND_cursor); eng(E_OUT); whole ^= 1; goto again; }
    if (pressed & (BTN_A | BTN_B | BTN_START | BTN_SELECT)) break; if (pressed & 0x0f00 && at != NOTHING) { at = toward(at, pressed, goal); if (at != old) SFX(SND_cursor); }
  }
  SFX(SND_cancel); eng(E_OUT); eng(E_HIDE); arg[0] = 0; eng(E_LAYER); CAMX = CAMY = 0;
}
static void cheatsPage(void) {
  static u8 c, i, d; c = 0; faces = 0; box(76, 0, 180, 68); box(76, 68, 180, 156); paint(10, 0, 22, 28, 0); text(88, 8, "Cheats"); paint(10, 1, 20, 1, GOLDEN << 10);
  para(88, 80, 156, 12, "Multiplies the EXP and gold you win in fights, and gold given as thanks. Selling things and treasure chests stay the same."); para(88, 156, 156, 12, "Left and right change it. It is kept in your save. Set both to x 1 to play as intended.");
  for (;;) {
    fill(96, 26, 150, 36, 1); for (i = 0; i < 2; ++i) { text(100, 28 + i * 16, i ? "Gold" : "EXP"); begin(); add("x "); add(small(times[CHEATS[i]])); right(240, 28 + i * 16, buf); } eng(E_FLUSH);
    for (;;) {
      hx = 82; hy = 28 + c * 16; frame(); d = 0; if (pressed & BTN_B) { SFX(SND_cancel); hy = 0; return; } if (pressed & (BTN_UP | BTN_DOWN)) { SFX(SND_cursor); c ^= 1; }
      if (pressed & (BTN_A | BTN_RIGHT)) d = 1; if (pressed & BTN_LEFT) d = 5; if (d) { SFX(SND_cursor); CHEATS[c] = (CHEATS[c] + d) % 6; break; }
    }
  }
}
static void menu(void) {
  static u8 r, i; r = 0; drawRoot(); eng(E_FLUSH); eng(E_IN);
  for (;;) {
    for (i = 0; i < 8; ++i) lab[i] = rootRows[i]; clearList(8); off[6] = !(MAP_FLAGS & 1); i = pick(8, 4, 10, 68, 8, 13, r);
    if (i == NOTHING) return; r = i;
    switch (r) {
      case 0: heroPage(); break; case 1: equipPage(); break; case 2: itemsPage(); break; case 3: magicPage(); break; case 4: goalPage(); break;
      case 5: eng(E_OUT); mapPage(); drawRoot(); eng(E_FLUSH); eng(E_IN); continue;
      case 6: eng(E_SAVE); note("Game saved."); break; case 7: cheatsPage(); break;
    }
    drawRoot();
  }
}

/* ---- shops ---- */
static const Shop *shop; static u8 selling, ware[MOST], wareN;
static u8 bitOf(u8 s) { static u8 i, k; for (i = 0, k = 0; i < s; ++i) if (spellPrice[i]) ++k; return k; }
static u8 canLearn(u8 h, u8 s) { static u8 i; if (!(spellFor[s] & 1 << h)) return 0; learnt(h); for (i = 0; i < knownN; ++i) if (known[i] == s) return 0; return 1; }
static u8 learners(u8 s) { static u8 h, m; m = 0; for (h = 0; h < 4; ++h) if (canLearn(h, s)) m |= 1 << h; return m; }
static void hooked(u8 cur) {
  static u8 h, y, id, k; static const Thing *t; static s16 a; static u16 now[7];
  if (hook == 1) { for (h = 0; h < 3; ++h) worn[h] = PARTY[eqHero].gear[h]; worn[eqSlot] = choice[cur]; showStats(1); return; }
  id = ware[cur];                                               /* shops: what it would do for each of the four */
  for (h = 0; h < 4; ++h) {
    y = 36 + h * 36; fill(188, y - 2, 60, 24, 1); if (!wareN) continue;
    if (shop->magic) { text(188, y, canLearn(h, id) ? "Can learn" : spellFor[id] & 1 << h ? "Knows it" : "-"); continue; }
    t = &things[id]; if (t->kind < WEAPON) { if (!h) { text(188, y, "In the bag:"); text(188, y + 11, small(ITEMS[id])); } continue; }
    if (!fits(h, id)) { text(188, y, "-"); continue; } if (PARTY[h].gear[t->kind - WEAPON] == id) { text(188, y, "Worn"); continue; }
    measure(h, PARTY[h].gear); for (k = 0; k < 7; ++k) now[k] = stats[k]; for (k = 0; k < 3; ++k) worn[k] = PARTY[h].gear[k]; worn[t->kind - WEAPON] = id; measure(h, worn); a = 0;
    { static u8 shown; static const char *const brief[] = {"HP", "MP", "Str", "Mag", "Def", "Spi", "Spd"}; shown = 0; for (k = 0; k < 7 && shown < 2; ++k) if (stats[k] != now[k]) { begin(); add(brief[k]); add(stats[k] > now[k] ? " +" : " -"); add(small(stats[k] > now[k] ? stats[k] - now[k] : now[k] - stats[k])); text(188, y + shown * 11, buf); ++shown; } if (!shown) text(188, y, "Same"); }
  }
}
static void drawPurse2(void) { fill(150, 6, 98, 12, 1); begin(); add(number(GOLD)); add(" gold"); right(246, 8, buf); }
static void drawShop(void) { wipe(); box(0, 0, 256, 24); box(0, 24, 160, 150); box(160, 24, 96, 150); box(0, 174, 256, 50); text(10, 8, shop->name); paint(0, 1, 18, 1, GOLDEN << 10); drawPurse2(); faces = 15; faceX = 166; faceY = 40; faceStep = 36; }
static void listShop(void) {
  static const u16 *s; static u8 i; static u16 price;
  if (selling) { listBag(1); wareN = heldN; for (i = 0; i < heldN; ++i) ware[i] = held_[i]; }
  else {
    wareN = 0; for (s = shop->stock; *s != 255; s += 2) if (!s[1] || FLAG(s[1])) { ware[wareN] = *s; lab[wareN++] = shop->magic ? spells[*s].name : things[*s].name; }
    clearList(wareN); for (i = 0; i < wareN; ++i) { price = shop->magic ? spellPrice[ware[i]] : things[ware[i]].price; val[i] = price; desc[i] = shop->magic ? spells[ware[i]].desc : things[ware[i]].desc; off[i] = price > GOLD || (shop->magic ? !learners(ware[i]) : ITEMS[ware[i]] > 98); }
  }
  hook = 2; sides = !shop->magic; descX = 12; descY = 184; descW = 232; descH = 30;
}
static void pay(u16 n, u8 get) { static u32 v; v = get ? n : 0UL - n; arg[0] = (u16)v; arg[1] = (u16)(v >> 16); eng(E_GOLD); drawPurse2(); }
static void shopping(void) {
  static u8 r, cur, id, n, most, h, m; static u16 price; selling = 0; cur = 0; drawShop(); eng(E_FLUSH); eng(E_IN);
  for (;;) {
    listShop(); fill(4, 28, 150, 18, 1); if (sides) { text(12, 32, selling ? "  Buy   < SELL >" : "< BUY >   Sell"); } else text(12, 32, "Learn");
    r = pick(wareN, 6, 50, 148, 8, 15, cur); if (r == NOTHING) return; if (r == SIDE) { selling ^= 1; cur = 0; continue; }
    cur = r; id = ware[r]; price = val[r]; fill(8, 180, 240, 40, 1);
    if (shop->magic) { text(12, 184, "Who learns it?"); eng(E_FLUSH); h = who(0, 158, 38, 36, learners(id)); if (h == NOTHING) continue; pay(price, 0); PARTY[h].learned |= 1 << bitOf(id); SFX(SND_light); begin(); add(heroes[h].name); add(" learned "); add(spells[id].name); add("."); note(buf); drawShop(); continue; }
    n = 1; most = selling ? ITEMS[id] : 99 - ITEMS[id]; if (!selling && price && GOLD / price < most) most = (u8)(GOLD / price);
    for (;;) {
      fill(8, 180, 240, 40, 1); begin(); add(selling ? "Sell " : "Buy "); add(small(n)); add(" for "); add(number((u32)price * n)); add(" gold?"); text(12, 184, buf); text(12, 200, "Left and right: how many"); eng(E_FLUSH);
      do frame(); while (!pressed); if (pressed & (BTN_A | BTN_B)) break; if (pressed & (BTN_RIGHT | BTN_UP)) n = n < most ? n + 1 : 1; if (pressed & (BTN_LEFT | BTN_DOWN)) n = n > 1 ? n - 1 : most; SFX(SND_cursor);
    }
    if (pressed & BTN_B) { SFX(SND_cancel); continue; } SFX(SND_coin); while (n--) { pay(price, selling); if (selling) --ITEMS[id]; else ++ITEMS[id]; }
    if (selling || things[id].kind < WEAPON) continue;
    m = 0; for (h = 0; h < 4; ++h) if (fits(h, id) && PARTY[h].gear[things[id].kind - WEAPON] != id) m |= 1 << h; if (!m) continue;
    fill(8, 180, 240, 40, 1); text(12, 184, "Who puts it on? B: into the bag."); eng(E_FLUSH); h = who(0, 158, 38, 36, m); if (h != NOTHING) wear(h, things[id].kind - WEAPON, id);
  }
}

static void newParty(void) {
  static u8 h, k; static Hero *p; CHEATS[0] = CHEATS[1] = 0; TIME = 0;
  for (h = 0; h < 4; ++h) { p = &PARTY[h]; p->level = 1; p->exp = 0; p->learned = 0; for (k = 0; k < 3; ++k) p->gear[k] = heroes[h].gear[k]; settle(h); p->hp = p->maxhp; p->mp = p->maxmp; }
}
void main(void) {
  static u8 what, k; what = (u8)arg[0]; k = (u8)arg[1]; lastpad = PAD;
  if (!what) { newParty(); return; } if (what == 1) menu(); else if (what == 3) mapPage(); else { shop = &shops[k]; shopping(); } eng(E_OUT);
}
