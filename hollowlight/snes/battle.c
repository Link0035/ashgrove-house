/* A fight, from the first ambush to the last coin. The rules are those of js/battle.js, in whole numbers. */
#define BATTLE
#include "common.h"
#include "common.c"

/* Units 0-3 are the heroes, 4-7 the enemies. Time is kept as a countdown: the lowest acts next. */
#define TURN 16000u
static u16 ct[8], unit[8][7], maxhp[4], ehp[4];
static u8 poison[8], guard[8], ux[8], uy[8], gone[8], weak[8], resist[8], pure[8], on[8];
static u8 oath, momentum, primed, hurry[4], beat[4], phase[4], aim[4], foeOf[4], look[4], flee, bosses, foes_, active, ending, spare;
static u8 parcel[3][700]; static Foe *kind[4]; static Act *acts[4]; static Phase *phases[4]; static u8 *weights[4];
static const char *studied[4], *learns[4], *doing; static u8 solo, hold, held_, lines, swept; static u16 away[4];      /* what a boss has seen last; who fights alone, and the others' health meanwhile */
static const Act *plan[4]; static char ename[4][22]; static u16 tileOf[4]; static u8 shownAs[4];
static u8 tl[4], tn;                                            /* whom an action is aimed at */
static u8 pose[4], posed[4], ord[9], ordN; static s8 dx[4], dy[4];
static char buf[90]; static u8 bufn;
static void begin(void) { bufn = 0; buf[0] = 0; }
static void add(const char *s) { while (*s) buf[bufn++] = *s++; buf[bufn] = 0; }

static const Act attackAct = {"Attack", 0, 0, ENEMY, SLASH, 10, 0, 0, 1, {{DAMAGE, 12, 0, 0}, {0, 0, 0, 0}}};
static Act made;                                                /* an action put together on the spot */
static const Act stunned = {"Hesitates", 0, 0, SELF, GUARD, 10, 0, 0, 0, {{0, 0, 0, 0}, {0, 0, 0, 0}}};
static const s8 wave[20] = {0, 12, 23, 30, 32, 30, 23, 12, 0, -12, -23, -30, -32, -30, -23, -12, 0, 12, 23, 30};
static const u8 spots[3][6] = {{84, 152}, {50, 128, 122, 152}, {34, 112, 98, 152, 158, 112}};

static const char *nameOf(u8 u) { return u < 4 ? heroes[u].name : (const char *)ename[u - 4]; }
static u8 up(u8 u) { return u < 4 ? PARTY[u].hp != 0 : on[u] && ehp[u - 4]; }
static u16 turnOf(u8 u) { return TURN / unit[u][SPD]; }

/* ---- drawing ---- */
static u8 popT[8], popX[8], popY[8], popTile[8], popN[8]; static u16 popV[8]; static u8 popK; /* numbers and words that jump off */
static void pop(u8 u, u16 v, u8 tile, u8 n, u8 late) {
  popK = (popK + 1) & 7; popT[popK] = 40 + late; popX[popK] = ux[u]; popY[popK] = u < 4 ? uy[u] - 34 : uy[u] - 44; popV[popK] = v; popTile[popK] = tile; popN[popK] = n;
}
static u8 fxKind, fxT, fxOn, hx, hy, hands;
static u8 facesOn;
static void order(u8 delay);
static void frame(void) {
  static u8 i, k, t, j, n; static s16 x, y; static u16 v; static u8 dig[6];
  eng(E_HIDE);
  if (hands) for (i = 0; i < tn; ++i) hand(ux[tl[i]] - (tl[i] < 4 ? 30 : look[tl[i] - 4] * 4 + 14) + (FRAME >> 4 & 1), uy[tl[i]] - (tl[i] < 4 ? 18 : 34));
  if (hy) hand(hx + (FRAME >> 4 & 1), hy);
  for (i = 0; i < 8; ++i) if (popT[i]) {
    --popT[i]; if (popT[i] >= 40) continue;
    t = 40 - popT[i]; y = popY[i] - (t < 8 ? t << 1 : t < 16 ? 32 - (t << 1) : 0); x = popX[i];
    if (popN[i]) { x -= popN[i] * 4; for (k = 0; k < popN[i]; ++k) sprite(x + k * 8, y, UI(popTile[i] + k + 256), 0); }
    else { v = popV[i]; n = 0; do { dig[n++] = v % 10; v /= 10; } while (v); x -= n * 3; while (n) { j = dig[--n]; sprite(x, y, UI(popTile[i] + 256 + j), 0); x += 6; } }
  }
  if (fxOn) {
    n = 20 / tn; if (n > 10) n = 10;
    for (j = 0; j < tn; ++j) { i = tl[j];
      t = i < 4 ? 12 : bosses ? 40 : 26; x = ux[i]; y = uy[i] - (i < 4 ? 14 : bosses ? 48 : 32);
      for (k = 0; k < n; ++k) {
        if (fxKind <= HURT) { s16 d = (s16)(k * 6 + fxT * 3) - 48; if (d > t || d < -t) continue; sprite(x + d, i < 4 ? y + d : y - d, UI(fxKind ? T_SPARK5 : T_SPARK4), 0); continue; }
        v = (k * 5 + (fxKind == LIGHT ? fxT >> 2 : 0)) & 15; held = (fxT * 2 + k * 11) & 31;      /* held: how old this spark is */
        if (fxKind == FIRE || fxKind == HEALING) sprite(x + wave[v] * (s16)t / 40, y + t - held * 2 * t / 32, UI(fxKind == FIRE ? held < 16 ? T_SPARK2 : T_SPARK3 : held < 16 ? T_SPARK0 : T_SPARK1), 0);
        else { s16 r = fxKind == ICE ? 40 - held : fxKind == GUARD ? 32 : held + 8; sprite(x + wave[v + 4] * r / 40 * t / 32, y + wave[v] * r / 40 * t / 32, UI(fxKind == GUARD ? T_SPARK6 : held & 8 ? T_SPARK1 : T_SPARK0), 0); }
      }
    }
    held = 0;
  }
  if (lines) { sprite(130 + T_W_LINES_LEN * 8, 140, UI((lines < 4 ? T_DIGITS_PURPLE : T_DIGITS_WHITE) + lines), 0); for (k = 0; k < T_W_LINES_LEN; ++k) sprite(136 + k * 8, 140, UI(T_W_LINES + k), 0); }      /* what the page still has to write */
  if (facesOn) for (i = 0; i < ordN; ++i) { k = ord[i]; k = k < 4 ? k : 4 + shownAs[k - 4]; sprite(34 + i * 23 + (i ? 4 : 0), 4, 0x3000 | 192 + k * 2 | (k < 4 ? k : k + 1) << 9, 1); }
  for (i = 0; i < 4; ++i) {
    if (!gone[i]) { static const Far *f; static u8 want; want = !PARTY[i].hp ? 3 : pose[i] ? pose[i] : ending ? 4 + (FRAME >> 4 & 1) : guard[i] || PARTY[i].hp < PARTY[i].maxhp / 4 ? 2 : 0;
      if (want != posed[i]) { posed[i] = want; f = &heroArt[i].pose[want]; arg[0] = f->at; arg[1] = f->bank; arg[2] = 0x6000 + ((i >> 1) * 96 + (i & 1) * 8) * 16; eng(E_PICTURE); }
      arg[0] = ux[i] - 32 + dx[i]; arg[1] = uy[i] - 43 + dy[i]; arg[2] = 0x2000 | (i >> 1) * 96 + (i & 1) * 8 | i << 9; arg[3] = heroArt[i].mask[want]; eng(E_CELL); }
  }
  tick();
}
static void wait(u8 n) { while (n) { frame(); --n; } }

static void place(u8 e, u8 seen) {
  arg[0] = seen ? tileOf[e] | 5 + shownAs[e] << 10 : 0; arg[1] = (ux[e + 4] >> 3) - (look[e] >> 1); arg[2] = (uy[e + 4] >> 3) - kind[e]->h; arg[3] = look[e]; arg[4] = kind[e]->h; arg[5] = seen; eng(E_PLACE);
}
static void dissolve(u8 e) {
  static u8 s, r, c, h; SFX(SND_fall); h = kind[e]->h;
  for (s = 0; s < 8; ++s) { for (r = 0; r < h; ++r) for (c = (s + r * 3) & 7; c < look[e]; c += 8) { arg[0] = 0; arg[1] = (ux[e + 4] >> 3) - (look[e] >> 1) + c; arg[2] = (uy[e + 4] >> 3) - h + r; arg[3] = 1; arg[4] = 1; arg[5] = 0; eng(E_PLACE); } frame(); frame(); }
}
/* The line under the turn order. 0 takes it away. */
static void banner(const char *s) {
  static u16 w; fill(0, 24, 256, 24, 0);
  if (s) { w = width(s); if (w < 226) { box((u8)(128 - 8 - (w >> 1)), 27, w + 16, 20); text(128 - (w >> 1), 33, s); } else { box(8, 24, 240, 24); para(15, 27, 228, 10, s); } }
  eng(E_FLUSH);
}
static void tell(const char *s, u8 n) { banner(s); wait(n); banner(0); }
static void confirm(const char *s) { banner(s); wait(12); while (!(pressed & (BTN_A | BTN_B))) frame(); }

static void drawHero(u8 i) {
  static u8 y, r; static Hero *p; if (solo != 255 && solo != i) return; p = &PARTY[i]; y = 56 + i * 16; r = 7 + i * 2;
  fill(96, y, 156, i == 3 ? 15 : 16, 1); text(101, y, heroes[i].name); right(164, y, small(p->hp)); right(220, y, small(p->mp));
  fill(168, y + 2, 34, 5, 2); fill(224, y + 2, 25, 5, 2); if (p->hp) fill(169, y + 3, 1 + (u16)((u32)p->hp * 31 / p->maxhp), 3, 3); if (p->mp) fill(225, y + 3, 1 + p->mp * 22 / p->maxmp, 3, 3);
  paint(12, r, 5, 1, (p->hp ? i == active ? GOLDEN : WHITE : RED) << 10); paint(17, r, 4, 1, (p->hp < p->maxhp / 4 ? RED : WHITE) << 10); paint(21, r, 5, 1, GREEN << 10); paint(25, r, 3, 1, WHITE << 10); paint(28, r, 3, 1, BLUE << 10);
  begin(); if (poison[i]) add("Poison "); if (i == 2 && oath) add("Oath"); else if (guard[i]) add("Guard "); if (i == 0) for (r = 0; r < momentum; ++r) add("* "); if (i == 1 && primed) add(primed == 1 ? "Black free" : "White free");
  if (bufn) { text(101, y + 8, buf); } paint(12, 8 + i * 2, 20, 1, DIM << 10);
}
static void panel(void) { static u8 i; box(92, 48, 164, 72); for (i = 0; i < 4; ++i) drawHero(i); paint(0, 6, 32, 1, 0);
  if (hold) { begin(); add(HOLD_LABEL); add(small(held_)); add(" of "); add(small(HOLD_TURNS)); text(101, 64, buf); paint(12, 8, 19, 1, GOLDEN << 10); }      /* only in a fight of one, where these lines are free */
}
static void names(void) {
  static u8 i, y; box(0, 48, 92, 72); paint(0, 7, 12, 8, 0); y = 56;
  for (i = 0; i < foes_; ++i) if (up(4 + i)) { text(8, y, ename[i]); paint(0, y >> 3, 12, 1, (active == i + 4 ? GOLDEN : WHITE) << 10); y += 16; }
}
static void all(void) { panel(); names(); eng(E_FLUSH); }

/* ---- whose turn ---- */
static void order(u8 delay) {
  static u16 sim[8], full[8], t; static u8 i, b; for (i = 0; i < 8; ++i) { sim[i] = up(i) ? ct[i] : 65535u; full[i] = turnOf(i); } sim[active] = 0;
  for (ordN = 0; ordN < 9; ++ordN) {
    b = 255; for (i = 0; i < 8; ++i) if (sim[i] != 65535u && (b == 255 || sim[i] < sim[b])) b = i;
    if (b == 255) break; t = sim[b]; for (i = 0; i < 8; ++i) if (sim[i] != 65535u) sim[i] -= t; ord[ordN] = b; sim[b] = ordN ? full[b] : full[b] / 10 * delay;
  }
  facesOn = 1;
}
static void push(u8 u, u8 twentieths) { static u16 t; t = turnOf(u) / 20 * twentieths; if (u > 3 && kind[u - 4]->boss) t >>= 1; ct[u] = ct[u] > 40000u ? ct[u] : ct[u] + t; }
static void aimAt(u8 e) { static u8 n; if (aim[e] < 4 && PARTY[aim[e]].hp) return; for (n = 0; n < 40; ++n) { aim[e] = rnd(4); if (PARTY[aim[e]].hp) return; } for (n = 0; n < 4; ++n) if (PARTY[n].hp) aim[e] = n; }
static void think(u8 e) {
  static const Foe *f; static const Phase *p; static u8 i; static s16 r; f = kind[e];
  if (f->phases) { p = &phases[e][phase[e]]; plan[e] = &acts[e][p->first + p->pattern[beat[e]]]; if (++beat[e] >= p->n) beat[e] = 0; }
  else { r = 0; for (i = 0; i < f->n; ++i) r += weights[e][i]; r = rnd(r); for (i = 0; i < f->n; ++i) { r -= weights[e][i]; if (r < 0) break; } plan[e] = &acts[e][i]; }
  aimAt(e);
}
static void enterPhase(u8 e) {
  static const Phase *p; static u8 i; p = &phases[e][phase[e]]; for (i = 0; i < 5; ++i) unit[e + 4][STR + i] = p->stat[i]; weak[e + 4] = p->weak; resist[e + 4] = p->resist; beat[e] = 0;
}

/* ---- blows ---- */
static void hurt(u8 u, const Effect *e, u8 t, u8 raw) {
  static long n; static u8 m, tag; tag = 0;
  n = (long)unit[u][e->b ? MAG : STR] * e->a * (236 + rnd(41)) / 2560; if (!u && !raw) n = n * (5 + momentum) / 5;
  n -= unit[t][e->b ? RES : DEF] / 2; m = 1 << e->c; if (e->c && weak[t] & m) { n = n * 8 / 5; tag = 1; } if (e->c && resist[t] & m) { n /= 2; tag = 2; }
  if (guard[t]) n /= 2; if (t > 3 && kind[t - 4]->strong & 2) { if (studied[t - 4] == doing) { n /= 5; tag = 3; } learns[t - 4] = doing; } if (n < 1) n = 1; if (n > 9999) n = 9999;
  pop(t, (u16)n, (u8)T_DIGITS_WHITE, 0, 0); if (tag) pop(t, 0, tag == 1 ? (u8)T_W_WEAK : tag == 2 ? (u8)T_W_RESIST : (u8)T_W_KNOWN, tag == 3 ? T_W_KNOWN_LEN : 4, 16);
  if (t < 4) { PARTY[t].hp = PARTY[t].hp > (u16)n ? PARTY[t].hp - (u16)n : 0; } else if (!hold) ehp[t - 4] = ehp[t - 4] > (u16)n ? ehp[t - 4] - (u16)n : 0;
  if (!up(t)) { poison[t] = guard[t] = 0; if (t == 2) oath = 0; }
}
static void effect(u8 u, const Act *a, const Effect *e, u8 t, u8 raw) {
  static u16 n;
  if (e->type == DAMAGE) { if (up(t)) hurt(u, e, t, raw); return; }
  if (!up(t) && e->type != REVIVE) return;
  switch (e->type) {
    case STATUS: if (e->c != 255 && rnd(256) >= e->c) return; if (!e->a) { if (pure[t]) return; poison[t] = e->b; pop(t, 0, (u8)T_W_POISON, 4, 16); } else if (e->a == 1) { guard[t] = e->b; pop(t, 0, (u8)T_W_GUARD, 5, 0); } return;
    case DELAY: push(t, e->a); if (t > 3 && plan[t - 4]->mp) plan[t - 4] = &stunned;      /* some things fall apart when they are interrupted */
       pop(t, 0, (u8)T_W_PUSHED, 5, 20); return;
    case HASTEN: if (t == u) hurry[u] = e->a; else { n = turnOf(t) / 20 * e->a; ct[t] = ct[t] > n ? ct[t] - n : 0; } pop(t, 0, (u8)T_W_HASTE, 5, 0); return;
    case CURE: if (poison[t]) { poison[t] = 0; pop(t, 0, (u8)T_W_CURED, 4, 0); } else if (a->n == 1) pop(t, 0, (u8)T_W_MISS, 6, 0); return;
  }
  if (t > 3) { n = e->a + e->b * 256; if (n > maxhp[t - 4] - ehp[t - 4]) n = maxhp[t - 4] - ehp[t - 4]; ehp[t - 4] += n; }
  else { n = support(e, &PARTY[t], unit[u][MAG]); if (n && e->type == REVIVE) { poison[t] = guard[t] = 0; ct[t] = turnOf(t); } }
  if (n) pop(t, n, e->type == MANA ? (u8)T_DIGITS_BLUE : (u8)T_DIGITS_GREEN, 0, 0); else if (a->n == 1) pop(t, 0, (u8)T_W_MISS, 6, 0);
}
static const u8 fxSound[] = {SND_slash, SND_hurt, SND_fire, SND_ice, SND_light, SND_heal, SND_guard, SND_fall};
static void sparks(u8 kind) {
  static u8 i; fxKind = kind; SFX(fxSound[kind]); for (i = 0; i < 3; ++i) CGBUF[i] = fxCols[kind * 3 + i]; arg[0] = 6; arg[1] = 128 + 64 + 13; eng(E_COLOURS);
  fxOn = 1; for (fxT = 0; fxT < 26; ++fxT) { if (kind == LIGHT && fxT < 12 && fxT & 2) CGBUF[3] = 0; frame(); } fxOn = 0;
}
static void perform(u8 u, const Act *a, u8 raw) {
  static u8 i, j, cover, was; cover = 255; if (!tn) return;
  doing = a->name; banner(doing); if (!a->n) { wait(40); banner(0); return; }
  if (u < 4) { for (i = 0; i < 8; ++i) { dx[u] -= 2; frame(); } pose[u] = 1; } else { for (i = 0; i < 2; ++i) { place(u - 4, 0); wait(3); place(u - 4, 1); wait(4); } }
  if (a->target == ENEMY && u > 3) {                            /* Bram may step in front */
    j = tl[0]; if (j != 2 && PARTY[2].hp && (oath || PARTY[j].hp < PARTY[j].maxhp / 3)) {
      cover = 2; begin(); add("Bram covers "); add(heroes[j].name); add("!"); banner(buf); dx[2] = ux[j] - ux[2] - 12; dy[2] = uy[j] - uy[2] + 1; spare = ux[2]; ux[2] = ux[j] - 12; uy[2] = uy[j]; dx[2] = dy[2] = 0; tl[0] = 2; wait(20); }
  }
  sparks(a->fx);
  for (i = 0; i < a->n; ++i) for (j = 0; j < tn; ++j) effect(u, a, &a->fxs[i], tl[j], raw);
  for (j = 0; j < tn; ++j) if (tl[j] > 3 && learns[tl[j] - 4]) { studied[tl[j] - 4] = learns[tl[j] - 4]; learns[tl[j] - 4] = 0; }
  if (a->fxs[0].type == DAMAGE && tl[0] < 4) SFX(SND_hurt);
  panel(); eng(E_FLUSH);
  if (a->fxs[0].type == DAMAGE) for (i = 0; i < 6; ++i) { for (j = 0; j < tn; ++j) if (tl[j] > 3) place(tl[j] - 4, i & 1); else { gone[tl[j]] = !(i & 1); if (!j) CAMX = i & 1 ? 0 : 2; } wait(3); }
  CAMX = 0; wait(20);
  for (j = 0; j < tn; ++j) if (tl[j] > 3 && !up(tl[j]) && on[tl[j]]) { dissolve(tl[j] - 4); on[tl[j]] = 0; }
  if (u < 4) pose[u] = 0; if (cover == 2) { ux[2] = spare; uy[2] = 78 + 2 * 22; } banner(0);
  if (u < 4) while (dx[u]) { dx[u] += 2; frame(); }
  if (a->tell) tell(a->tell, 70);
  if (cover == 2 && oath && up(2) && up(u)) {                   /* and strikes back with light */
    made = attackAct; made.name = "Counter"; made.fx = LIGHT; made.fxs[0].a = path(2) == 1 ? 20 : 11; made.fxs[0].c = 3; tl[0] = u; tn = 1; was = u; cover = 255;
    banner(made.name); for (i = 0; i < 8; ++i) { dx[2] -= 2; frame(); } pose[2] = 1; sparks(LIGHT); hurt(2, &made.fxs[0], was, 0); wait(24); pose[2] = 0; if (!up(was)) { dissolve(was - 4); on[was] = 0; } while (dx[2]) { dx[2] += 2; frame(); } banner(0);
  }
}

/* ---- the player's choices ---- */
static const char *lab[24], *desc[24]; static u8 off[24], val[24], dl[24];      /* val: 255 nothing, 254 free */
/* A list in a window; gives back the entry, or 255 after B. y counts from the top of the lower panel. */
static u8 pick(u8 n, u8 x, u8 w, u8 rows, u8 step, u8 cur) {
  static u8 top, i, y, old; static u16 v; top = cur >= rows ? cur - rows + 1 : 0; old = 255;
  for (;;) {
    if (old == 255) {
      fill(x, 52, w, 64, 1);
      for (i = 0; i < rows && top + i < n; ++i) { y = 54 + i * step; v = top + i; if (off[v]) dark(x + 14, y, lab[v]); else text(x + 14, y, lab[v]); if (val[v] != 255) { if (val[v] == 254) right(x + w - 2, y, "Free"); else right(x + w - 2, y, small(val[v])); } }
      old = 254; eng(E_FLUSH);
    }
    hx = x; hy = 54 + 104 + (cur - top) * step; frame();
    if (!pressed && old != cur) { banner(desc[cur]); order(dl[cur]); old = cur; continue; }      /* the hand first, then the words */
    if (pressed & BTN_A) { if (off[cur]) SFX(SND_deny); else { SFX(SND_confirm); hy = 0; banner(0); return cur; } }
    if (pressed & BTN_B) { SFX(SND_cancel); hy = 0; banner(0); return 255; }
    if (pressed & BTN_DOWN) cur = cur + 1 < n ? cur + 1 : 0; else if (pressed & BTN_UP) cur = cur ? cur - 1 : n - 1; else continue; SFX(SND_cursor);
    if (cur < top || cur >= top + rows) { top = cur < top ? cur : cur - rows + 1; old = 255; } else old = 254;
  }
}
static u8 target(u8 kind, u8 u) {
  static u8 side[4], n, i, k, all_; n = 0; all_ = kind == ENEMIES || kind == ALLIES; i = 0;
  if (kind == SELF) { tl[0] = u; tn = 1; return 1; }
  for (k = 0; k < 4; ++k) { if (kind <= ENEMIES) { if (up(4 + k)) side[n++] = 4 + k; } else if (kind == FALLEN ? !PARTY[k].hp : PARTY[k].hp) { if (kind == ALLY && k == u) i = n; side[n++] = k; } }
  if (!n) return 0;
  hands = 1;
  for (;;) {
    if (all_) { for (k = 0; k < n; ++k) tl[k] = side[k]; tn = n; banner(kind == ENEMIES ? "All enemies" : "Whole party"); }
    else { tl[0] = side[i]; tn = 1; begin(); add(nameOf(tl[0])); if (tl[0] > 3 && PARTY[3].hp) { k = tl[0] - 4; add(" is planning: "); add(plan[k]->name); if (plan[k]->target == ENEMY) { add(" > "); add(heroes[aim[k]].name); } else if (plan[k]->target == ENEMIES) add(" > all"); } banner(buf); }      /* Maeve's foresight */
    for (;;) {
      frame(); if (pressed & BTN_A) { SFX(SND_confirm); hands = 0; banner(0); return 1; } if (pressed & BTN_B) { SFX(SND_cancel); hands = 0; banner(0); return 0; }
      if (all_) continue; if (pressed & 0x0f00) SFX(SND_cursor); if (pressed & (BTN_DOWN | BTN_RIGHT)) { i = i + 1 < n ? i + 1 : 0; break; } if (pressed & (BTN_UP | BTN_LEFT)) { i = i ? i - 1 : n - 1; break; }
    }
  }
}
static u8 cost(u8 u, const Act *a) { return u == 1 && primed && primed == a->school ? 0 : a->mp; }
static u8 anyFallen(void) { if (solo != 255) return 0; return !PARTY[0].hp || !PARTY[1].hp || !PARTY[2].hp || !PARTY[3].hp; }
static void sub(void) { box(74, 48, 124, 72); paint(9, 6, 16, 9, 0); }
/* Choose a spell; school 0 = any, 4 = black or white, otherwise only that one, and free. */
static u8 spell(u8 u, u8 school) {
  static u8 i, n, list[24]; static const Act *a; learnt(u); n = 0;
  for (i = 0; i < knownN; ++i) { a = &spells[known[i]]; if (school == 4 ? a->school == 3 : school && a->school != school) continue; list[n] = known[i]; lab[n] = a->name; desc[n] = a->desc; dl[n] = a->delay; val[n] = school && school < 4 ? 0 : cost(u, a); off[n] = val[n] > PARTY[u].mp || a->target == FALLEN && !anyFallen(); if (!val[n]) val[n] = 254; ++n; }
  sub(); i = pick(n, 80, 112, 4, 14, 0); panel(); return i == 255 ? 255 : list[i];
}
static u8 wearing(u8 u) { static u8 i; for (i = 0; i < 3; ++i) if (PARTY[u].gear[i] != 255 && things[PARTY[u].gear[i]].element) return things[PARTY[u].gear[i]].element; return 0; }

static const u8 rewrites[3] = {6, 4, 8};                        /* what Maeve pays for it */
/* One hero's turn. 1 = the party got away. */
static u8 heroTurn(u8 u) {
  static u8 r, cur, i, n, delay, offensive, sp1, sp2, t1, n1, list[24], keep[4]; static const Act *a; static s16 chance; static Hero *p;
  p = &PARTY[u]; cur = 0; order(10); panel(); names(); eng(E_FLUSH); frame();        /* forgets what was pressed while the last blow fell */
  for (;;) {
    for (i = 0; i < 6; ++i) { off[i] = 0; val[i] = 255; dl[i] = 10; desc[i] = 0; }
    lab[0] = "Attack"; lab[1] = cmdName(u); lab[2] = "Ability"; lab[3] = "Item"; lab[4] = "Defend"; lab[5] = "Flee"; desc[1] = cmdDesc_(u); desc[4] = "Halve damage. The next turn comes sooner.";
    dl[1] = u == 0 ? 11 : u == 1 ? (path(1) == 1 ? 10 : 15) : u == 2 ? 12 : 10; dl[3] = 8; dl[4] = 6; off[5] = bosses;
    if (!u) off[1] = !momentum; if (u == 2) off[1] = p->mp < 3; if (u == 3) off[1] = p->mp < rewrites[path(3)];
    if (u == 1) { learnt(1); n = 0; for (i = 0; i < knownN; ++i) { a = &spells[known[i]]; if (a->mp <= p->mp && a->school < 3) n |= a->school; } off[1] = n != 3; }
    n = 0; for (i = 0; i < THINGS; ++i) if (ITEMS[i] && things[i].kind == USE && n < 24) list[n++] = i; off[3] = !n;
    box(0, 48, 92, 72); paint(0, 7, 12, 8, 0); delay = 10; offensive = 0;
    r = pick(6, 5, 80, 6, 10, cur); if (r == 255) continue; cur = r;
    if (r == 0) { if (!target(ENEMY, u)) continue; made = attackAct; made.fxs[0].c = wearing(u); names(); perform(u, &made, 0); offensive = 1; break; }
    if (r == 1 && u == 0) { if (!target(ENEMY, u)) continue; made = attackAct; made.name = heroes[0].cmd; made.fxs[0].a = momentum == 1 ? 15 : momentum == 2 ? 23 : 33; made.fxs[0].c = wearing(0); if (momentum == 3) { made.n = 2; made.fxs[1].type = DELAY; made.fxs[1].a = 10; } names(); perform(0, &made, 1); delay = 11; break; }
    if (r == 1 && u == 1) {
      sp1 = spell(1, 4); if (sp1 == 255) continue; if (!target(spells[sp1].target, 1)) continue; n1 = tn; for (i = 0; i < 4; ++i) keep[i] = tl[i];
      sp2 = spell(1, 3 - spells[sp1].school); if (sp2 == 255) continue; if (!target(spells[sp2].target, 1)) continue;
      n = cost(1, &spells[sp1]); p->mp -= path(1) == 2 ? (n + 1) >> 1 : n; names(); t1 = tn; for (i = 0; i < 4; ++i) { n = tl[i]; tl[i] = keep[i]; keep[i] = n; } tn = n1; perform(1, &spells[sp1], 0);
      n = 0; for (i = 0; i < t1; ++i) if (up(keep[i]) || spells[sp2].target == FALLEN) tl[n++] = keep[i];
      if (!n) for (i = spells[sp2].target <= ENEMIES ? 4 : 0, t1 = i + 4; i < t1; ++i) if (up(i)) { tl[0] = i; n = 1; break; }
      tn = n; perform(1, &spells[sp2], 0); primed = 0; delay = path(1) == 1 ? 10 : 15; break;
    }
    if (r == 1 && u == 2) { p->mp -= 3; oath = 1; guard[2] = 1; if (path(2) == 2) for (i = 0; i < 4; ++i) if (up(i) && !guard[i]) guard[i] = 1; names(); tl[0] = 2; tn = 1; banner("Bram swears to stand first."); sparks(GUARD); wait(16); banner(0); delay = 12; break; }
    if (r == 1) {                                               /* Rewrite; Strike Out pushes further, Four Hands reaches them all. Against an ending, two lines come off it */
      if (!target(path(3) == 2 ? ENEMIES : ENEMY, u)) continue; p->mp -= rewrites[path(3)]; names(); i = tl[0]; for (n = 0; n < tn; ++n) { push(tl[n], path(3) == 1 ? 20 : 12); if (!bosses) plan[tl[n] - 4] = &stunned; }
      swept = lines ? DOOM_LINES - lines : 0; if (swept > 2) swept = 2; lines += swept;
      begin(); if (swept) { add("Maeve strikes out "); add(swept == 1 ? "1 line!" : "2 lines!"); } else if (bosses) { add(nameOf(i)); add(" shrugs off the words, but slows."); } else if (tn > 1) add("They all forget what they were doing."); else { add(nameOf(i)); add(" forgets what it was doing."); }
      banner(buf); sparks(LIGHT); wait(24); banner(0); break;
    }
    if (r == 2) {
      sp1 = spell(u, 0); if (sp1 == 255) continue; a = &spells[sp1]; if (!target(a->target, u)) continue;
      n = cost(u, a); p->mp -= n; names(); perform(u, a, 0); offensive = a->fxs[0].type == DAMAGE; delay = a->delay;
      if (u == 1 && a->school < 3) primed = n ? 3 - a->school : 0; break;
    }
    if (r == 3) {
      for (i = 0; i < n; ++i) { lab[i] = things[list[i]].name; desc[i] = things[list[i]].desc; val[i] = ITEMS[list[i]]; dl[i] = 8; off[i] = uses[things[list[i]].use].target == FALLEN && !anyFallen(); }
      sub(); i = pick(n, 80, 112, 4, 14, 0); panel(); if (i == 255) continue; a = &uses[things[list[i]].use]; if (!target(a->target, u)) continue;
      --ITEMS[list[i]]; names(); perform(u, a, 0); delay = 8; break;
    }
    if (r == 4) { if (!guard[u]) guard[u] = 1; names(); tl[0] = u; tn = 1; begin(); add(heroes[u].name); add(" braces."); banner(buf); sparks(GUARD); wait(12); banner(0); delay = 6; break; }
    { static s16 a1, b1; static u8 na, nb; names(); a1 = b1 = 0; na = nb = 0; for (i = 0; i < 4; ++i) { if (up(i)) { a1 += unit[i][SPD]; ++na; } if (up(4 + i)) { b1 += unit[4 + i][SPD]; ++nb; } }
      chance = 55 + (a1 / na - b1 / nb) * 3 + flee++ * 15 - (BT[10] ? 25 : 0); i = (s16)rnd(100) < chance; SFX(i ? SND_stairs : SND_deny); tell(i ? "Got away!" : "Couldn't get away!", 44); if (i) return 1; break; }
  }
  if (!u) momentum = offensive ? momentum < 3 ? momentum + 1 : 3 : 0;
  i = delay * 2; i = i > hurry[u] + 4 ? i - hurry[u] : 4; hurry[u] = 0; ct[u] = turnOf(u) / 20 * i; return 0;
}
static void foeTurn(u8 e) {
  static u8 i, k; static const Act *a; a = plan[e]; aimAt(e); tn = 0; k = e;
  if (a->target == ENEMIES) { for (i = 0; i < 4; ++i) if (PARTY[i].hp) tl[tn++] = i; } else { tl[0] = a->target == SELF ? e + 4 : aim[e]; tn = 1; }
  ++held_; perform(e + 4, a, 0); aim[k] = 255; if (!up(k + 4)) return;
  if (lines && !--lines) {                                      /* it has come to the end */
    SFX(SND_encounter); for (i = 0; i < 14; ++i) { CAMX = i & 1 ? 3 : 0; wait(2); } CAMX = 0; tell(DOOM_END, 110); for (i = 0; i < 4; ++i) PARTY[i].hp = 0; return;
  } think(k); ct[k + 4] = turnOf(k + 4) / 10 * a->delay;
}

/* 0 won, 1 got away, 2 lost */
static u8 fight(void) {
  static u8 i, b, alive; static u16 t, h; static const Foe *f;
  for (i = 0; i < 8; ++i) ct[i] = turnOf(i) / 100 * (45 + rnd(45));
  for (i = 0; i < foes_; ++i) think(i);
  begin(); add(kind[0]->name); for (i = 1; i < foes_; ++i) if (foeOf[i] != foeOf[i - 1] && (i < 2 || foeOf[i] != foeOf[0])) { add(" and "); add(kind[i]->name); } add(foes_ > 1 ? " appear!" : " appears!"); tell(buf, 60);
  for (;;) {
    b = 255; for (i = 0; i < 8; ++i) if (up(i) && (b == 255 || ct[i] < ct[b])) b = i;
    t = ct[b]; for (i = 0; i < 8; ++i) ct[i] = ct[i] > t ? ct[i] - t : 0; active = b; order(10);
    if (poison[b]) { h = (b < 4 ? PARTY[b].maxhp : maxhp[b - 4]) / 16 + 1; pop(b, h, (u8)T_DIGITS_PURPLE, 0, 0); if (b < 4) PARTY[b].hp = PARTY[b].hp > h ? PARTY[b].hp - h : 1; else ehp[b - 4] = ehp[b - 4] > h ? ehp[b - 4] - h : 0; --poison[b]; wait(24); if (!up(b)) { dissolve(b - 4); on[b] = 0; } }
    if (guard[b]) --guard[b]; if (b == 2) oath = 0;
    if (up(b)) { if (b < 4) { i = b; if (heroTurn(b)) return 1; } else { all(); foeTurn(b - 4); } }
    facesOn = 0; active = 255; all();
    alive = 0; for (i = 4; i < 8; ++i) alive |= up(i); if (!alive) return 0;
    alive = 0; for (i = 0; i < 4; ++i) alive |= up(i); if (!alive) return 2;
    if (hold && held_ >= HOLD_TURNS) { SFX(SND_light); tell(HOLD_END, 110); return 0; }
    for (i = 0; i < foes_; ++i) if (up(4 + i)) {                /* a boss may change its ways */
      aimAt(i); f = kind[i]; if (!f->phases || phase[i] + 1 >= f->phases || ehp[i] > (u32)maxhp[i] * phases[i][phase[i]].until / 100) continue;
      ++phase[i]; SFX(SND_encounter); enterPhase(i); for (b = 0; b < 10; ++b) { CAMX = b & 1 ? 3 : 0; wait(2); } CAMX = 0; if (phases[i][phase[i]].say) tell(phases[i][phase[i]].say, 110); think(i);
    }
  }
}
static const u8 times[] = {1, 2, 4, 8, 10, 20};
static void rewards(void) {
  static u32 xp, gold; static u8 i, k, lv; static s16 lesson; static Hero *p; static u8 before[24], beforeN; static u16 oldhp, oldmp; xp = gold = 0;
  for (i = 0; i < foes_; ++i) { xp += kind[i]->exp; gold += kind[i]->gold; }
  if (BT[10]) { lesson = 0; for (i = 0; i < 4; ++i) lesson += PARTY[i].level; lesson = lesson / 4 - BT[9]; if (lesson < 0) lesson = 0; lesson = BT[8] * 10 - lesson * 35; if (lesson < 20) lesson = 20; xp = xp * lesson / 100; }
  xp *= times[CHEATS[0]]; gold *= times[CHEATS[1]]; arg[0] = (u16)gold; arg[1] = (u16)(gold >> 16); eng(E_GOLD);
  SONG = 0; SFX(SND_victory); begin(); add(hold ? "You held. " : "Victory! "); add(number(xp)); add(" EXP, "); add(number(gold)); add(" gold."); confirm(buf);
  for (i = 0; i < foes_; ++i) for (k = 0; k < 4; k += 2) { lv = kind[i]->drop[k]; if (lv != 255 && (kind[i]->drop[k + 1] == 255 || rnd(256) < kind[i]->drop[k + 1]) && ITEMS[lv] < 99) { ++ITEMS[lv]; SFX(SND_chest); begin(); add("Found "); add(things[lv].name); add("."); confirm(buf); } }
  for (i = 0; i < 4; ++i) {
    p = &PARTY[i]; if (!p->hp) { if (solo == 255) p->hp = 1; continue; }          /* the fallen limp home, without EXP */
    lv = p->level; learnt(i); beforeN = knownN; for (k = 0; k < knownN; ++k) before[k] = known[k];
    p->exp += xp; while (p->level < 99 && p->exp >= expFor[p->level]) { p->exp -= expFor[p->level]; ++p->level; }
    if (p->level == lv) continue;
    oldhp = p->maxhp; oldmp = p->maxmp; settle(i); p->hp += p->maxhp - oldhp; p->mp += p->maxmp - oldmp; drawHero(i);
    SFX(SND_save); begin(); add(heroes[i].name); add(" reached level "); add(small(p->level)); add("!"); confirm(buf);
    learnt(i); for (k = 0; k < knownN; ++k) { for (lv = 0; lv < beforeN; ++lv) if (before[lv] == known[k]) break; if (lv == beforeN) { SFX(SND_light); begin(); add(heroes[i].name); add(" learned "); add(spells[known[k]].name); add("!"); confirm(buf); } }
  }
}

static void send(const Far *f, u16 len, u16 to, u8 what) { arg[0] = f->at; arg[1] = f->bank; arg[2] = len; arg[3] = to; eng(what); }
/* Fetch enemy n into parcel k and turn its offsets into pointers. */
#define FIX(p) if (p) p = (const char *)(at + (u16)p - 1)
static void unpack(u8 e, u8 n, u8 k) {
  static u8 *at, i; static Act *a; static Phase *p; static Foe *f; at = parcel[k]; arg[0] = packs[n].at.at; arg[1] = packs[n].at.bank; arg[2] = packs[n].len; arg[3] = (u16)at; eng(E_COPY);
  f = (Foe *)at; kind[e] = f; FIX(f->name); phases[e] = p = (Phase *)(at + 36); acts[e] = a = (Act *)(p + f->phases); weights[e] = (u8 *)(a + f->all);
  for (i = f->phases; i; --i, ++p) FIX(p->say); for (i = f->all; i; --i, ++a) { FIX(a->name); FIX(a->tell); }
}
static void setUp(void) {
  static u8 i, k, many, kinds; static u16 tile; static const Foe *f; static const Scene *s; static const u8 *at;
  solo = BT[6] >> 4; --solo; hold = BT[6] & 8; lines = BT[6] & 4 ? DOOM_LINES : 0; held_ = 0; BT[6] &= 3;                 /* (read before any loop: cc65 loses the pointer in one) */
  s = &scenes[BT[5]]; send(&s->tiles, s->len, 0, E_VRAM); send(&s->pal, 96, 32, E_CGRAM); send(&s->map, 2048, 0x5800, E_VRAM); tile = s->len / 32; kinds = 0; foes_ = BT[4]; at = spots[foes_ - 1];
  if (solo != 255) for (i = 0; i < 4; ++i) { PARTY[i].hp = PARTY[i].maxhp; PARTY[i].mp = PARTY[i].maxmp; }      /* one's own trial begins rested */
  for (i = 0; i < 4; ++i) { studied[i] = learns[i] = 0; if (solo != 255 && solo != i) { away[i] = PARTY[i].hp; PARTY[i].hp = 0; gone[i] = 1; } }
  for (i = 0; i < 4; ++i) {
    measure(i, PARTY[i].gear); for (k = 0; k < 7; ++k) unit[i][k] = stats[k]; for (k = 0; k < 3; ++k) if (PARTY[i].gear[k] != 255) { resist[i] |= things[PARTY[i].gear[k]].resist; pure[i] |= things[PARTY[i].gear[k]].pure; }
    ux[i] = i & 1 ? 230 : 198 + i; uy[i] = 78 + i * 22; posed[i] = 255; send(&heroArt[i].pal, 32, 128 + i * 16, E_CGRAM); arg[0] = heroArt[i].face.at; arg[1] = heroArt[i].face.bank; arg[2] = 64; arg[3] = 0x6000 + (192 + i * 2) * 16; eng(E_VRAM); arg[0] += 64; arg[3] += 256; eng(E_VRAM);
  }
  for (i = 0; i < 4; ++i) unit[4 + i][SPD] = 1;
  for (i = 0; i < foes_; ++i) {
    foeOf[i] = BT[i]; for (k = 0, many = 0; k < i; ++k) if (foeOf[k] == foeOf[i]) { ++many; tileOf[i] = tileOf[k]; shownAs[i] = shownAs[k]; kind[i] = kind[k]; acts[i] = acts[k]; phases[i] = phases[k]; weights[i] = weights[k]; }
    if (!many) unpack(i, BT[i], kinds); f = kind[i]; on[4 + i] = 1; look[i] = f->w; aim[i] = 255; maxhp[i] = ehp[i] = (u32)f->hp * BT[7] / 20; for (k = 0; k < 5; ++k) unit[4 + i][STR + k] = k < 2 ? ((u16)f->stat[k] << (f->strong & 1)) * BT[7] / 20 : f->stat[k];
    weak[4 + i] = f->weak; resist[4 + i] = f->resist; pure[4 + i] = f->pure; bosses |= f->boss; ux[4 + i] = at[i * 2]; uy[4 + i] = at[i * 2 + 1];
    begin(); add(f->name); if (!many) for (k = i + 1; k < foes_; ++k) if (BT[k] == foeOf[i]) { add(" A"); break; } if (many) add(many == 1 ? " B" : " C"); for (k = 0; k <= bufn; ++k) ename[i][k] = buf[k];
    if (!many) {
      tileOf[i] = tile; shownAs[i] = kinds; send(&f->tiles, f->w * f->h * 32, tile * 16, E_VRAM); tile += f->w * f->h; send(&f->pal, 32, (5 + kinds) * 16, E_CGRAM);
      send(&f->pal, 32, 128 + (5 + kinds) * 16, E_CGRAM); arg[0] = f->icon.at; arg[1] = f->icon.bank; arg[2] = 64; arg[3] = 0x6000 + (200 + kinds * 2) * 16; eng(E_VRAM); arg[0] += 64; arg[3] += 256; eng(E_VRAM); ++kinds;
    }
    if (f->phases) enterPhase(i); place(i, 1);
  }
}
void main(void) {
  static u8 i; lastpad = PAD; setUp(); active = 255; text(4, 8, "Next"); paint(0, 0, 32, 3, DIM << 10); paint(0, 3, 32, 3, FRONT); all();
  for (i = 0; i < 5; ++i) { eng(E_HIDE); frame(); }
  SONG = BT[6] == 1 ? SONG_boss : SONG_battle; eng(E_IN); i = fight(); ending = i == 0; facesOn = 0; for (active = 0; active < 8; ++active) poison[active] = guard[active] = 0; oath = 0; active = 255; momentum = 0; all();
  if (i == 0) rewards(); if (solo != 255) { for (active = 0; active < 4; ++active) if (active != solo) PARTY[active].hp = away[active]; active = 255; }
  if (!i); else if (i == 2) SONG = 0, confirm("The dark closes in..."); else for (active = 0; active < 4; ++active) if (!PARTY[active].hp) PARTY[active].hp = 1;
  BT[11] = i; eng(E_OUT);
}
