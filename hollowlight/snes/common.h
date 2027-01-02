/* What the C parts share with each other and with the engine in main.s. Numbers here must match the equates there. */
typedef unsigned char u8; typedef signed char s8; typedef unsigned u16; typedef int s16; typedef unsigned long u32;
typedef struct { u16 at; u8 bank; } Far;                       /* something in another bank */
typedef struct { u8 type, a, b, c; } Effect;                   /* see effect() in tables.py */
typedef struct { const char *name, *desc, *tell; u8 target, fx, delay, mp, school, n; Effect fxs[2]; } Act;
typedef struct { const char *name, *desc; u8 kind, who; u16 price; u8 use; s8 stat[7]; u8 element, resist, pure; } Thing;
typedef struct { const char *name, *job; u16 base[7], growth[7]; u8 gear[3], spell[12]; const char *cmd, *cmdDesc, *story; } HeroDef;
typedef struct { const char *name; u8 x, y, wx, wy; u16 seen, been, goal; u8 gloom; } Place;     /* on the map page of the west (255 = not there) and on that of the whole world; goal: one bit for each chapter */
typedef struct { Far tiles, map, pal; u16 len; } MapPic;
typedef struct { const char *name; u8 magic; const u16 *stock; } Shop;
typedef struct { Far pose[6]; u16 mask[6]; Far face, pal; } HeroArt;
typedef struct { u16 len; Far tiles, pal, map; } Scene;
typedef struct { u8 until; const char *say; u8 stat[5], weak, resist, first, n, pattern[8]; } Phase;
typedef struct { const char *name; u16 hp; u8 stat[5]; u16 exp, gold; u8 weak, resist, pure, boss, w, h; Far tiles, icon, pal; u8 strong, n, all, phases, drop[4]; } Foe;
typedef struct { Far at; u16 len; } Pack;                      /* an enemy as tables.py packs it: Foe, phases, actions, weights, words */
enum { HP, MP, STR, MAG, DEF, RES, SPD };
enum { KEY, USE, WEAPON, ARMOR, CHARM };
enum { ENEMY, ENEMIES, ALLY, ALLIES, SELF, FALLEN };
enum { DAMAGE = 1, STATUS, DELAY, HASTEN, CURE, HEAL, HEALP, MANA, REVIVE };
enum { SLASH, HURT, FIRE, ICE, LIGHT, HEALING, GUARD, DUST };
#include "gen.h"

/* ---- saved on the cartridge ---- */
typedef struct { u8 level, gear[3]; u16 hp, mp, maxhp, maxmp; u32 exp; u16 learned; u16 spare; } Hero;
#define FLAG(at) (*(u8 *)(at))                                 /* flags are known by their addresses, 0 = none */
#define ITEMS ((u8 *)0x700)
#define PARTY ((Hero *)0x790)
#define GOLD (*(u32 *)0x7e0)
#define TIME (*(u32 *)0x7e4)
#define CHEATS ((u8 *)0x7e8)
/* ---- asked by the engine ---- */
#define BT ((u8 *)0x960)
#define CGBUF ((u16 *)0x990)
void __fastcall__ sound(u8 n);
#define SFX(n) sound(n)                            /* a sound at the next frame; the last one asked for wins */
#define SONG (*(u16 *)0x984)                                   /* the tune, 0 = silence */
#define PAD (*(u16 *)0x02)
#define PRESSED (*(u16 *)0x06)
#define FRAME (*(u8 *)0x00)
#define CAMX (*(s16 *)0x0e)
#define CAMY (*(s16 *)0x10)
#define W_MAP (*(u8 *)0x782)
#define W_X (*(u16 *)0x784)
#define W_Y (*(u16 *)0x786)
#define MAP_FLAGS (BT[13])
#define BTN_A 0x0080
#define BTN_B 0x8000
#define BTN_X 0x0040
#define BTN_START 0x1000
#define BTN_SELECT 0x2000
#define BTN_UP 0x0800
#define BTN_DOWN 0x0400
#define BTN_LEFT 0x0200
#define BTN_RIGHT 0x0100
/* ---- the engine's services ---- */
#define arg ((u16 *)0xc0)
void __fastcall__ eng(u8 n);
enum { E_WAIT, E_FILL, E_TEXT, E_ATTR, E_FLUSH, E_SPRITE, E_HIDE, E_CELL, E_VRAM, E_CGRAM, E_PLACE, E_IN, E_OUT, E_RANDOM, E_SAVE, E_PICTURE, E_COLOURS, E_CLEAR, E_ACTOR, E_GOLD, E_COPY, E_LAYER };
enum { WHITE, GOLDEN, DIM, RED, GREEN, BLUE };                  /* colours of letters */
#define FRONT 0x2000
