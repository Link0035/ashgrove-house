/* Things both C parts need. Included, not linked: each part lives in a bank of its own. */
static char num[12];
static u16 pressed, lastpad; static u8 held;
static u16 rnd(u16 n) { eng(E_RANDOM); return (arg[0] & 0x7fff) % n; }
static void fill(u8 x, u8 y, u16 w, u8 h, u8 c) { arg[0] = x; arg[1] = y; arg[2] = w; arg[3] = h; arg[4] = c; eng(E_FILL); }
/* A window: dark edge, white line, and the blue that the gradient colours. */
static void box(u8 x, u8 y, u16 w, u8 h) { fill(x, y, w, h, 2); fill(x + 1, y + 1, w - 2, h - 2, 3); fill(x + 2, y + 2, w - 4, h - 4, 1); }
static void paint(u8 col, u8 row, u8 w, u8 h, u16 bits) { arg[0] = col; arg[1] = row; arg[2] = w; arg[3] = h; arg[4] = bits; eng(E_ATTR); }
/* Letters; gives back where they end. */
static u16 text(u16 x, u8 y, const char *s) { arg[0] = x; arg[1] = y; arg[2] = (u16)s; arg[3] = 0; eng(E_TEXT); return arg[0]; }
static void dark(u8 x, u8 y, const char *s) { arg[0] = x; arg[1] = y; arg[2] = (u16)s; arg[3] = 1; eng(E_TEXT); }
/* Width of a text in pixels. */
static const u8 wide[] = {
#include "widths.h"
};
static u16 width(const char *s) { static u16 w; static u8 c; w = 0; while ((c = *s++) != 0) w += wide[c - 32]; return w; }
static char *number(u32 v) { static char *p; static u16 n; p = num + 11; *p = 0; while (v > 65535UL) { *--p = '0' + (u8)(v % 10); v /= 10; } n = (u16)v; do { *--p = '0' + n % 10; n /= 10; } while (n); return p; }
static char *small(u16 n) { static char *p; p = num + 11; *p = 0; do { *--p = '0' + n % 10; n /= 10; } while (n); return p; }
/* Numbers end at x. */
static void right(u16 x, u8 y, const char *s) { text(x - width(s), y, s); }
/* A text over several lines of at most w pixels; gives back how many. */
static u8 para(u8 x, u8 y, u8 w, u8 step, const char *s) {
  static char line[64]; static u8 n, i, cut, lines; static u16 len; lines = 0;
  while (*s) {
    n = 0; cut = 0; len = 0;
    while (s[n] && len < w) { if (s[n] == ' ') cut = n; len += wide[s[n] - 32]; ++n; }
    if (s[n] || len >= w) n = cut ? cut : n;
    for (i = 0; i < n; ++i) line[i] = s[i]; line[n] = 0; text(x, y, line); y += step; ++lines; s += n; while (*s == ' ') ++s;
  }
  return lines;
}
static void sprite(s16 x, s16 y, u16 look, u8 big) { arg[0] = x; arg[1] = y - 1; arg[2] = look; arg[3] = big ? 2 : 0; eng(E_SPRITE); }
#define UI(t) ((t) | 0x3900)                                   /* in front, fifth palette, second half of the sprite tiles */
static void hand(s16 x, s16 y) { sprite(x, y, UI(T_HAND), 0); sprite(x + 8, y, UI(T_HAND + 1), 0); }

/* ---- the party ---- */
static u16 stats[7];
/* What hero h is worth wearing g -> stats */
static void measure(u8 h, const u8 *g) {
  static u8 k, i, l; static s16 v; static const HeroDef *d; static const Thing *t; d = &heroes[h]; l = PARTY[h].level - 1;
  for (k = 0; k < 7; ++k) { v = (d->base[k] + d->growth[k] * l) / 10; for (i = 0; i < 3; ++i) if (g[i] != 255) { t = &things[g[i]]; v += t->stat[k]; } stats[k] = v < 1 ? 1 : v; }
}
static void settle(u8 h) { static Hero *p; p = &PARTY[h]; measure(h, p->gear); p->maxhp = stats[HP]; p->maxmp = stats[MP]; if (p->hp > p->maxhp) p->hp = p->maxhp; if (p->mp > p->maxmp) p->mp = p->maxmp; }
/* What Sable (1) and Bram (2) made of their own stories: 0 not decided, 1 or 2 the way they chose. Their commands follow it. */
static u8 path(u8 h) { static u8 v; v = FLAGS[wayFlag[h - 1]]; return !v ? 0 : v == wayValue[h - 1][0] ? 1 : 2; }
static u8 hasWay(u8 h) { return h == 1 || h == 2; }
static const char *cmdName(u8 h) { return hasWay(h) ? wayCmd[h - 1][path(h)] : heroes[h].cmd; }
static const char *cmdDesc_(u8 h) { return hasWay(h) ? wayDesc[h - 1][path(h)] : heroes[h].cmdDesc; }
/* Spells hero h knows -> known, knownN */
static u8 known[24], knownN;
static void learnt(u8 h) {
  static u8 i, k; static const u8 *s; s = heroes[h].spell; knownN = 0;
  for (; *s != 255; s += 2) if (s[1] <= PARTY[h].level) known[knownN++] = *s;
  for (i = 0, k = 0; i < SPELLS; ++i) if (spellPrice[i]) { if (PARTY[h].learned & (1 << k)) known[knownN++] = i; ++k; }
}
/* Healing, magic and revival, also outside fights. Gives back how much, or 0 if nothing happened. */
static u16 support(const Effect *e, Hero *t, u16 power) {
  static u16 n, room;
  if (e->type == REVIVE) { if (t->hp) return 0; t->hp = (u16)((u32)t->maxhp * e->a / 100) + 1; return t->hp; }
  if (!t->hp) return 0;
  if (e->type == MANA) { n = e->a + e->b * 256; room = t->maxmp - t->mp; if (n > room) n = room; t->mp += n; return n; }
  n = e->type == HEAL ? e->a + e->b * 256 : e->a + e->a * power / 16; room = t->maxhp - t->hp; if (n > room) n = room; t->hp += n; return n;
}
/* ---- buttons ---- */
/* Waits for the next frame; pressed = new presses, and a direction held down repeats. */
static void tick(void) {
  eng(E_WAIT); pressed = PRESSED;
  if (PAD & 0x0f00 && PAD == lastpad) { if (++held > 22) { held = 18; pressed |= PAD & 0x0f00; } } else held = 0;
  lastpad = PAD;
}
