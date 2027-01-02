; Hollowlight for the Super Nintendo: engine.
; Everything it shows comes from build/gen.inc, which build.py makes out of the web game's own data.
; The fights, menus and shops are written in C (battle.c, menu.c) and call back through eng_call.
; Convention: A, X and Y are 16 bits wide unless a short 8-bit stretch says A8 ... A16. Data bank is always 0.
.p816
.smart -

.macro A8
  sep #$20
  .a8
.endmacro
.macro A16
  rep #$20
  .a16
.endmacro
.macro LONG_A addr                        ; 24-bit address into dsrc
  lda #.loword(addr)
  sta dsrc
  lda #^addr
  sta dsrc+2
.endmacro

.macro SOUND n
  lda #n
  sta SFX
.endmacro

SCR = 1                                   ; bank of scripts, maps and font
STR = 2                                   ; bank of the table that says where every text is
TALK = 7                                  ; bank of everything that happens in talks, and of the conditions

; ---- buttons ----
BTN_A = $0080
BTN_B = $8000
BTN_X = $0040
BTN_START = $1000
BTN_SELECT = $2000
BTN_UP = $0800
BTN_DOWN = $0400
BTN_LEFT = $0200
BTN_RIGHT = $0100

; ---- video memory, in words ----
V_BG   = $0000                            ; 768 tiles shared by both map layers
V_TEXT = $3000                            ; box border, then the text canvas
V_BG3  = $3800
V_BG1  = $4000                            ; things that stand up
V_BG2  = $5000                            ; the ground
V_OBJ  = $6000
TEXTCOL = 16                              ; first canvas tile

; ---- direct page ----
frame  = $00
pad    = $02
padl   = $04                              ; presses collected by the NMI
padn   = $06                              ; presses since the last frame
bright = $08
vready = $0A
hdma   = $0C
camx   = $0E
camy   = $10
txlen  = $12                              ; queued upload of the text canvas: length, source, target
txsrc  = $14
txdst  = $16
m3flag = $18
m1flag = $1A
dsrc   = $1C                              ; 24-bit source
dlen   = $20
ddst   = $22
sp_    = $24                              ; script pointer, 24 bit
tp_    = $28                              ; text pointer, 24 bit
cp_    = $2C                              ; condition pointer, 24 bit
tx     = $30
ty     = $32
t0     = $34
t1     = $36
t2     = $38
t3     = $3A
gw     = $3C
gp     = $3E
gm     = $40
gs     = $42
gsh    = $44
rows   = $46
boxon  = $48
namep  = $4A
row0   = $4C                              ; palette bits for the first canvas row
chn    = $4E
chi    = $50
result = $52                              ; 1 new game, 2 continue, 3 rested
map    = $54
mw     = $56                              ; map size in pixels
mh     = $58
mptr   = $5A
speed  = $5C
arrived= $5E
i0     = $60
i1     = $62
sx     = $64
sy     = $66
attr   = $68
oamp   = $6A
fastx  = $6C
textb  = $6E                              ; bank of the text being shown
evp    = $70
nx     = $72
ny     = $74
nf     = $76
nm     = $78
trx    = $7A
try    = $7C
chosen = $7E
chgo   = $80                              ; four targets
scry   = $90
asking = $92                              ; choices are on screen
chst   = $88                              ; four strings
txn    = $94                              ; how many pieces, and the steps from one to the next
txss   = $96
txds   = $98
hdon   = $9A                              ; gradient channels of this layout
sprsz  = $9C
safe   = $9E                              ; steps without ambush
; $A0-$BF belongs to C
arg    = $C0                              ; eight words for calls from C
dirty  = $D0                              ; a flag was set
light  = $D2
m3dst  = $D4
bmflag = $D6
sflag  = $D8                              ; a strip of the world is waiting
svm    = $DA
lx     = $DC
ly     = $DE
ldir   = $E0
lk     = $E2
cvrows = $E4                              ; canvas: tile rows in a column, bytes in a column
stride = $E6
tcol   = $E8                              ; 0 normal letters, 1 dark ones
dx0    = $EA                              ; part of the canvas that has changed, in tiles
dx1    = $EC
dy0    = $EE
dy1    = $F0
cvdst  = $F2
cqon   = $F4                              ; a 64x48 picture for the sprites
cqsrc  = $F6
cqbank = $F8
cqdst  = $FA
cgn    = $FC                              ; colours waiting in CGBUF
cgdst  = $FE

; ---- low RAM ----
OAM    = $0200
; saved to the cartridge battery: $0600-$07FF, and MORE. A flag is known everywhere by its address, 0 = no flag
STATE  = $0600
MORE   = $1C00                            ; the flags from number 256 on; the stack begins above them
ITEMS  = $0700
PARTY  = $0790                            ; four heroes of 20 bytes, see common.h
GOLD   = $07E0                            ; 32 bits, like the clock
TIME   = $07E4
CHEATS = $07E8                            ; EXP and gold, as places in the list x1 x2 x4 x8 x10 x20
HOME   = $07EA                            ; map, x, y and direction of the last town
W_MAP  = $0782
W_X    = $0784
W_Y    = $0786
W_FACE = $0788
RIDE   = $07EE                            ; 1 on a strider, 2 in the airship: both only happen out in the world
MAGIC  = $07FE
; actors: 0 hero, 1-3 followers, 4-7 townspeople; one word each
NACT   = 8
A_ON   = $0800
A_X    = $0820                            ; pixels
A_Y    = $0840
A_CX   = $0860                            ; tiles
A_CY   = $0880
A_FACE = $08A0
A_DIST = $08C0
A_MOVE = $08E0
A_TALK = $0900
ORDER  = $0920
KEY    = $0940
BT     = $0960                            ; the next fight: four enemies, how many, scene, boss, power, lesson, level, gloom, result
RNG    = $0970
SAVESP = $0972
LADR   = $0974                            ; where the eight pieces of a world strip go
CGBUF  = $0990
SONG   = $0984                            ; the tune that should be playing, 0 = none
SFX    = $0986                            ; an effect for the next frame
SFXT   = $0988
bumpw  = $098A
RIDEX  = $0950                            ; while a rider is drawn
RIDEY  = $0952
RIDEF  = $0954
RIDEW  = $0956
MKIND  = $0958                            ; 0 a map that fits into video memory, 4 the world, 8 a wide map: both of these are streamed
MLIM   = $095A                            ; squares in a row of it: 32, 512, 64
LITRUN = $0BE0                            ; unpack writes two small routines here: copy from the cartridge, copy again what is there
AGAIN  = $0BE4
TWIN   = $0BF6                            ; a mirror room: where its record is, 0 = no mirror here
ALONE  = $0BF4                            ; not 0: one hero's own fight, which may be tried again
LASTG  = $0BF8                            ; the group that is being fought
WONF   = $0BFE                            ; the flag to set when this fight is won, 0 = none
PUSHR  = $0BF2                            ; a room with trolleys: where its record is, 0 = none here
REGN   = $0BFA                            ; which continent is loaded: 0 west, 1 east, 2 south
AN_LEN = $095C                          ; tiles that are sent again and again: how much, where to, where from
AN_DST = $095E
AN_SRC = $098C
AN_BNK = $098E
LINE   = $0C00                            ; a strip of the world, 512 bytes (C keeps its variables here while it runs)

TB     = $7E2000                          ; text canvas: columns of 2bpp tiles
CELLS  = $7F0000                          ; 32x32: $80 solid, $40 counter, low bits event
MAP1   = $7F2000                          ; copy of the upper layer, so that chests can open; of a wide map its squares, 64 to a row
WAS    = $7FC000                          ; a wide map as it was before the latest change
META   = $7F4000                          ; streamed maps: the 16 bytes of every different square
BM1    = $7E7000                          ; upper layer in a fight
M3     = $7E6000                          ; tilemap of the text layer
SRAM   = $700000

.segment "SCRIPT"
.include "gen.inc"
.segment "STRINGS"
.include "strings.inc"
.segment "TALKS"
.include "talks.inc"
.segment "GATE"
  jmp eng_call                            ; C comes in at $808000

.segment "CODE"
.a16
.i16
reset:
  sei
  clc
  xce
  .byte $5c                               ; go on in the fast mirror of this bank
  .addr fast
  .byte $80
fast:
  rep #$38
  ldx #$1fff                              ; down to MORE: half a kilobyte of stack
  txs
  lda #0
  tcd
  A8
  pha
  plb
  lda #$80
  sta $2100
  stz $4200
  stz $420b
  stz $420c
  ldx #$2101                              ; every picture register to zero, twice for the two-byte ones
@r: stz a:$0000,x
  stz a:$0000,x
  inx
  cpx #$2134
  bne @r
  lda #$80
  sta $2115
  lda #$01
  sta $420d
  A16
  ldx #$1ffe                              ; clear low RAM below the stack
@c: stz a:$0000,x
  dex
  dex
  bpl @c
  ldx #0
  txa
@c2: sta f:M3,x
  inx
  inx
  cpx #$0800
  bne @c2
  ; clear video memory
  A8
  ldx #0
  stx $2116
  lda #$09
  sta $4300
  lda #$18
  sta $4301
  ldx #.loword(zero)
  stx $4302
  lda #^zero
  sta $4304
  ldx #0
  stx $4305
  lda #1
  sta $420b
  lda #$03
  sta $2101                               ; 8x8 and 16x16 sprites at $6000
  lda #$80
  sta bright
  jsr gradients
  jsr send_sound
  lda #$81
  sta $4200
  A16
  lda #$2b67
  sta RNG
  LONG_A uitiles
  lda #4096
  sta dlen
  lda #V_OBJ + 384*16
  sta ddst
  jsr dma_vram
  lda #2
  sta sprsz
  cli
  lda #0
  jsr set_video
  jsr load_party

  jmp title

; the whole sound program goes over at the start, byte by byte, the way the sound processor's own ROM wants it
send_sound:
  .a8
: ldx $2140
  cpx #$bbaa
  bne :-
  ldx #$0200
  stx $2142
  lda #1
  sta $2141
  lda #$cc
  sta $2140
: cmp $2140
  bne :-
  ldx #0
@b: lda f:SOUND_AT,x
  sta $2141
  txa
  sta $2140
: cmp $2140
  bne :-
  inx
  cpx #SOUND_LEN
  bne @b
  ldx #SOUND_GO
  stx $2142
  stz $2141
  lda #SOUND_END
  sta $2140
: cmp $2140
  bne :-
  stz $2140
  stz $2141
  rts

title:
  A16
  stz W_MAP
  lda #0
  jsr load_map
  jsr fade_in
  lda #.loword(scr_title)
  jsr run_script
  lda result
  cmp #2
  beq @old
  jsr new_game
  bra @go
@old: jsr load_state
@go: jsr fade_out
  lda RIDE                                ; saved in the air?
  cmp #2
  bne :+
  jsr fly_again
  bra @in
: jsr enter_where
@in: jsr fade_in

; ---- walking about ----
main:
  jsr wait_frame
  jsr hero_update
  lda padn
  eor RNG
  sta RNG                                 ; buttons make the dice unpredictable
  jsr draw_scene
  lda A_MOVE
  bne main
  lda padn
  bit #BTN_A
  beq :+
  jsr interact
  jsr settle
  bra main
: bit #BTN_START|BTN_X|BTN_SELECT
  beq main
  pha
  SOUND SND_confirm
  jsr stand_still
  jsr fade_out
  pla
  bit #BTN_SELECT                         ; straight to the map
  beq :+
  lda #3
  bra :++
: lda #1
:   jsr run_menu
  jsr fade_in
  bra main

; A = which screen of the menu bank: 0 a new party, 1 the menu, 2 the shop in arg+2. Comes back dark
run_menu:
  sta arg
  ldx mptr
  lda f:$010000+27,x                    ; may one save here?
  sta BT+13
  lda #1
  jsr set_video
  lda #4
  jsr call_c
back_to_map:
  lda #0
  jsr set_video
  jsr load_party
  lda W_MAP
  beq @title
  jsr load_map
  jmp world_window
@title: rts

; ---- C ---- A = bank
call_c:
  sta t0
  tsc
  sta SAVESP
  lda #$01ff                              ; C looks for its stack in page 1
  tcs
  lda t0
  ora #$80
  sep #$30
  .a8
  .i8
  sta t0
  inc
  inc
  sta arg+15                              ; its tables and texts are two banks further on
  pha
  plb
  lda #$80                                ; jsl bank:8000
  pha
  pea @back-1
  lda t0
  pha
  pea $8000-1
  rtl
@back:
  lda #0
  pha
  plb
  rep #$30
  .a16
  .i16
  lda SAVESP
  tcs
  rts
eng_call:
  .a8
  .i8
  phb
  rep #$30
  .a16
  .i16
  and #$ff
  asl
  tax
  A8
  lda #0
  pha
  plb
  A16
  jsr (engtab,x)
  sep #$30
  plb
  rtl
  .a16
  .i16
engtab: .addr wait_frame, e_fill, e_text, e_attr, flush, e_sprite, hide_sprites, e_cell, e_vram, e_cgram, e_place, fade_up, fade_out, random, save_state, e_picture, e_colours, e_clear, e_actor, e_gold, e_copy, e_layer

gradients:
  .a8
  lda #$03
  ldx #$00
@h: sta $4320,x                             ; six gradient channels write a colour number and a colour
  lda #$21
  sta $4321,x
  lda #SCR
  sta $4324,x
  lda #$03
  pha
  A16
  txa
  clc
  adc #$10
  tax
  A8
  pla
  cpx #$60
  bne @h
  rts
  .a16
; ---- three ways to use the screen ---- A = 0 walking, 1 menu, 2 fight. The screen must be dark
set_video:
  stz AN_LEN
  asl
  tax
  lda f:vtab,x
  tax
  lda f:$000000,x
  sta m3dst
  lda f:$000002,x
  sta cvdst
  lda f:$000004,x
  sta cvrows
  asl
  asl
  asl
  asl
  sta stride
  lda f:$000006,x
  sta hdon
  phx
  ldy #0
@g: lda f:$00000e,x
  sta $4322,y                             ; gradient tables
  inx
  inx
  tya
  clc
  adc #$10
  tay
  cpy #$60
  bne @g
  plx
  A8
  phx
  jsr gradients
  plx
  stz $2131
  lda #$09
  sta $2105                               ; mode 1, text layer in front of everything
  lda f:$000008,x
  sta $2107
  lda f:$000009,x
  sta $2108
  lda f:$00000a,x
  sta $2109
  stz $210b
  lda f:$00000b,x
  sta $210c
  lda f:$00000c,x
  sta $212c
  A16
  LONG_A textpals
  lda f:$00000d,x
  and #$ff
  sta dlen
  stz ddst
  jsr dma_cgram
  lda #2
  sta sprsz
  stz tcol
  stz bmflag
  stz m1flag
  stz camx
  stz camy
  lda #$ffff
  sta dx0
  stz dx1
  sta dy0
  stz dy1
  jsr hide_sprites
  LONG_A boxtiles
  lda cvrows
  cmp #6
  bne @full
  lda #boxtiles_len                       ; the talking box needs its border
  sta dlen
  lda #V_TEXT
  sta ddst
  jsr dma_vram
  ldx #0
  txa
@c: sta f:M3,x
  inx
  inx
  cpx #$0800
  bne @c
  lda #1
  sta m3flag
  jmp wait_frame
@full:
  LONG_A uitiles                          ; out in the world the airship lies there
  lda #4096
  sta dlen
  lda #V_OBJ + 384*16
  sta ddst
  jsr dma_vram
  LONG_A uipal                            ; colours of the small things
  lda #32
  sta dlen
  lda #128+64
  sta ddst
  jsr dma_cgram
  ldx #0
  txa
@b: sta f:BM1,x
  inx
  inx
  cpx #$0800
  bne @b
  inc bmflag
  ; every place of the text layer shows its own piece of the canvas
  stz t0                                  ; column
@col: stz t1                              ; row of the canvas
  lda t0
  jsr col_tiles
  sta t2
@row: lda t1
  jsr screen_row
  ora t0
  asl
  tax
  lda t2
  sta f:M3,x
  inc t2
  inc t1
  lda t1
  cmp cvrows
  bne @row
  inc t0
  lda t0
  cmp #32
  bne @col
  jsr e_clear
  jmp flush
; A = row of the canvas -> the same row of the screen, times 32
screen_row:
  cmp #6
  bcc @s
  ldx cvrows
  cpx #15
  bne @s
  clc
  adc #13
@s: asl
  asl
  asl
  asl
  asl
  rts
; A = column -> its first tile
col_tiles:
  A8
  sta $4202
  lda cvrows
  sta $4203
  nop
  nop
  nop
  nop
  A16
  lda $4216
  rts
vtab: .addr vmap, vmenu, vfight
; text map, canvas, rows, channels; BG1, BG2, BG3 maps, text tiles; layers, bytes of text colours; gradients
vmap:   .word V_BG3, V_TEXT + TEXTCOL*8, 6, $0c
  .byte (>V_BG1) | 3, (>V_BG2) | 3, >V_BG3, V_TEXT >> 12, $17, 16
  .addr .loword(grad1), .loword(grad5), .loword(grad1), .loword(grad1), .loword(grad1), .loword(grad1)
vmenu:  .word V_BG3, $0000, 28, $fc
  .byte $40, $50, >V_BG3, 0, $14, 64
  .addr .loword(gm0), .loword(gm1), .loword(gm2), .loword(gm3), .loword(gm4), .loword(gm5)
vfight: .word $5000, $4000, 15, $fc
  .byte $54, $58, $50, 4, $17, 64
  .addr .loword(gb0), .loword(gb1), .loword(gb2), .loword(gb3), .loword(gb4), .loword(gb5)

; ---- what C can ask for ---- arguments in arg, arg+2, ...
e_vram:                                   ; source, bank, length, target; screen dark
  lda arg
  sta dsrc
  lda arg+2
  sta dsrc+2
  lda arg+4
  sta dlen
  lda arg+6
  sta ddst
  jmp dma_vram
e_copy:                                   ; source, bank, length, target in low RAM
  lda arg
  sta dsrc
  lda arg+2
  sta dsrc+2
  lda arg+4
  sta dlen
  lda arg+6
  sta ddst
  stz t0
  jmp dma_wram
e_layer:                                  ; 1: a picture under the text of the menu, its words at $3c00 and its tiles at $2000. 0: none
  A8
  lda #$3c
  sta $2107
  lda #$02
  sta $210b
  lda arg
  ora #$14
  sta $212c
  A16
  rts
e_cgram:                                  ; source, bank, length, first colour; screen dark
  lda arg
  sta dsrc
  lda arg+2
  sta dsrc+2
  lda arg+4
  sta dlen
  lda arg+6
  sta ddst
  jmp dma_cgram
e_picture:                                ; source, bank, target: 64x48 pixels of sprite, at the next frame
  lda cqon
  beq :+
  jsr wait_quiet
  bra e_picture
: lda arg
  sta cqsrc
  lda arg+2
  sta cqbank
  lda arg+4
  sta cqdst
  inc cqon
  rts
e_colours:                                ; bytes, first colour: from CGBUF, at the next frame
  lda arg+2
  sta cgdst
  lda arg
  sta cgn
  rts
e_clear:                                  ; the whole canvas see-through
  ldx #0
  txa
@l: sta f:TB,x
  inx
  inx
  cpx #$3800
  bne @l
  stz dx0
  stz dy0
  lda #31
  sta dx1
  lda cvrows
  dec
  sta dy1
  rts
; rows arg+2 .. arg+2+t3-1 pixels and columns arg .. t2 (pixels) have changed
touched:
  lda arg
  lsr
  lsr
  lsr
  cmp dx0
  bcs :+
  sta dx0
: lda t2
  lsr
  lsr
  lsr
  cmp #32
  bcc :+
  lda #31
: cmp dx1
  bcc :+
  sta dx1
: lda arg+2
  lsr
  lsr
  lsr
  cmp dy0
  bcs :+
  sta dy0
: lda arg+2
  clc
  adc t3
  lsr
  lsr
  lsr
  cmp cvrows
  bcc :+
  lda cvrows
  dec
: cmp dy1
  bcc :+
  sta dy1
: rts
e_fill:                                   ; x, y, width, height, colour 0-3
  lda arg+4
  bne :+
  rts
: clc
  adc arg
  dec
  sta t2                                  ; last pixel
  lda arg+6
  dec
  sta t3
  jsr touched
  lda arg
  lsr
  lsr
  lsr
  sta i0
  lda t2
  lsr
  lsr
  lsr
  sta i1
@col:
  lda #$ff
  sta gm
  lda i0
  asl
  asl
  asl
  cmp arg
  bcs @nl                                 ; the first column may start in the middle
  lda arg
  and #7
  tay
  beq @nl
@l: lsr gm
  dey
  bne @l
@nl: lda i0
  cmp i1
  bne @nr
  lda t2
  and #7
  eor #7
  tay
  beq @nr
  lda #$ff
@r: asl
  dey
  bne @r
  and gm
  and #$ff
  sta gm
@nr: lda #0
  pha
  lda arg+8
  lsr
  bcc :+
  pla
  ora gm
  pha
: lda arg+8
  and #2
  beq :+
  lda gm
  xba
  ora 1,s
  sta 1,s
: pla
  sta gs
  lda gm
  xba
  ora gm
  eor #$ffff
  sta gw
  lda i0
  jsr col_tiles
  asl
  asl
  asl
  asl
  clc
  adc arg+2
  adc arg+2
  tax
  ldy arg+6
@y: lda f:TB,x
  and gw
  ora gs
  sta f:TB,x
  inx
  inx
  dey
  bne @y
  inc i0
  lda i1
  cmp i0
  bcc *+5
  jmp @col
  rts
e_text:                                   ; x, y, address in the bank of C, dark: afterwards arg = where the text ends
  lda arg
  sta tx
  lda arg+2
  sta ty
  lda arg+6
  sta tcol
  lda arg+14
  xba
  and #$ff
  sta textb
  lda arg+4
  jsr draw_string
  stz tcol
  lda tx
  sta t2
  lda #8
  sta t3
  jsr touched
  lda tx
  sta arg
  rts
e_attr:                                   ; first column, row of the canvas, columns, rows, bits (palette << 10, $2000 in front)
  lda arg+2
  sta t1
  lda arg+6
  sta t2
@row: lda t1
  jsr screen_row
  ora arg
  asl
  tax
  ldy arg+4
@c: lda f:M3,x
  and #$c3ff
  ora arg+8
  sta f:M3,x
  inx
  inx
  dey
  bne @c
  inc t1
  dec t2
  bne @row
  inc dirty
  rts
; send what has changed of the canvas, and the text map
flush:
  lda dirty
  beq :+
  stz dirty
  inc m3flag
  jsr wait_quiet
: lda dx0
  bpl :+
  rts
: lda dy1
  sec
  sbc dy0
  inc
  asl
  asl
  asl
  asl
  sta t2                                  ; bytes of a column
  lda stride
  sta txss
  lsr
  sta txds
@more:
  lda dx0
  jsr col_tiles
  clc
  adc dy0
  asl
  asl
  asl
  pha
  clc
  adc cvdst
  sta txdst
  pla
  asl
  clc
  adc #.loword(TB)
  sta txsrc
  ; as many columns as one frame can take
  ldy #0
  lda #3300
@n: iny
  sec
  sbc t2
  sbc #100
  bpl @n
  lda dx1
  sec
  sbc dx0
  inc
  sta t3                                  ; columns left
  cpy t3
  bcc :+
  ldy t3
: sty txn
  tya
  clc
  adc dx0
  sta dx0
  lda t2
  sta txlen
  jsr wait_quiet
  lda dx1
  cmp dx0
  bcs @more
  lda #$ffff
  sta dx0
  sta dy0
  stz dx1
  stz dy1
  rts
e_sprite:                                 ; x, y, picture and attributes, 0 small or 2 large
  lda arg
  sta sx
  lda arg+2
  sta sy
  lda arg+4
  sta attr
  lda arg+6
  sta sprsz
  jmp put_sprite
e_cell:                                   ; x, y, picture and attributes, which of the twelve pieces
  lda #2
  sta sprsz
  lda arg+6
  sta gm
  lda arg+2
  sta sy
  lda arg+4
  sta attr
  lda #3
  sta i0
@r: lda arg
  sta sx
  lda #4
  sta i1
@c: lsr gm
  bcc :+
  jsr put_sprite
: lda sx
  clc
  adc #16
  sta sx
  inc attr
  inc attr
  dec i1
  bne @c
  lda attr
  clc
  adc #32-8
  sta attr
  lda sy
  clc
  adc #16
  sta sy
  dec i0
  bne @r
  rts
e_place:                                  ; first word, column, row, columns, rows, step
  lda arg+8
  sta t2
  lda arg
  sta t0
@r: lda arg+4
  asl
  asl
  asl
  asl
  asl
  ora arg+2
  asl
  tax
  ldy arg+6
@c: lda t0
  sta f:BM1,x
  clc
  adc arg+10
  sta t0
  inx
  inx
  dey
  bne @c
  inc arg+4
  dec t2
  bne @r
  lda #1
  sta bmflag
  rts
e_actor:                                  ; hero, x, y: standing and facing us, in the menu
  lda arg
  sta t2
  asl
  clc
  adc t2
  asl
  jsr frame_tile
  ora #$2000
  sta attr
  lda arg
  xba
  asl
  ora attr
  sta attr
  lda #2
  sta sprsz
  lda arg+2
  sta sx
  lda arg+4
  sta sy
  jsr put_sprite
  lda sy
  clc
  adc #16
  sta sy
  lda attr
  clc
  adc #$20
  sta attr
  jmp put_sprite
e_gold:                                   ; arg = 32 bits to add; never below 0 or above 9999999
  lda GOLD
  clc
  adc arg
  sta GOLD
  lda GOLD+2
  adc arg+2
  sta GOLD+2
  bpl :+
  stz GOLD
  stz GOLD+2
: lda GOLD
  cmp #.loword(9999999)
  lda GOLD+2
  sbc #^9999999
  bcc :+
  lda #.loword(9999999)
  sta GOLD
  lda #^9999999
  sta GOLD+2
: rts
random:                                   ; arg and A = 16 random bits
  lda RNG
  bne :+
  inc
: asl
  asl
  asl
  asl
  asl
  asl
  asl
  eor RNG
  sta RNG
  xba
  and #$ff
  lsr
  eor RNG
  sta RNG
  xba
  and #$ff00
  eor RNG
  sta RNG
  sta arg
  rts

; ---- the world ---- is far too big for video memory: a window of 32x32 squares follows the hero
world_window:
  lda MKIND
  bne :+
  rts
: lda A_CX
  sec
  sbc #15
  sta lx
  lda #32
  sta lk
@l: lda A_CY
  sec
  sbc #15
  sta ly
  lda #1
  sta ldir
  lda lx
  pha
  jsr build_strip
  jsr send_strip
  stz sflag
  pla
  inc
  sta lx
  dec lk
  bne @l
  rts
; the hero is stepping to nx,ny in direction A_FACE: fetch the strip that will come into view
stream:
  lda MKIND
  bne :+
  rts
: lda A_FACE
  cmp #2
  bcs @side
  tax
  lda nx
  sec
  sbc #15
  sta lx
  stz ldir
  lda ny
  cpx #0
  bne @up
  clc
  adc #16
  bra @row
@up: sec
  sbc #15
@row: sta ly
  jmp build_strip
@side: tax
  lda ny
  sec
  sbc #15
  sta ly
  lda #1
  sta ldir
  lda nx
  cpx #3
  bne @left
  clc
  adc #16
  bra @col
@left: sec
  sbc #15
@col: sta lx
; 32 squares from lx,ly to the right (ldir 0) or down (1) -> LINE, LADR, svm
build_strip:
  ; where the pieces go: 4 blocks (layer, half square) of two halves (screens)
  lda lx
  and #31
  asl
  sta t0                                  ; tile column
  lda ly
  and #31
  asl
  sta t1                                  ; tile row
  lda ldir
  bne @down
  lda #$80
  sta svm
  lda t1
  and #31
  asl
  asl
  asl
  asl
  asl
  sta t2
  lda t1
  and #32
  beq :+
  lda #$800
: ora t2
  sta t2
  ldx #$400                               ; other half
  ldy #32                                 ; second tile row
  bra @addr
@down:
  lda #$81
  sta svm
  lda t0
  and #31
  sta t2
  lda t0
  and #32
  beq :+
  lda #$400
: ora t2
  sta t2
  ldx #$800
  ldy #1
@addr:
  stx t3
  sty gs
  lda t2
  ora #V_BG1
  sta LADR
  clc
  adc t3
  sta LADR+2
  lda LADR
  clc
  adc gs
  sta LADR+4
  adc t3
  sta LADR+6
  ldx #6
: lda LADR,x
  clc
  adc #V_BG2-V_BG1
  sta LADR+8,x
  dex
  dex
  bpl :-
  lda #32
  sta rows
@square:
  lda ldir                                ; place in the strip
  beq :+
  lda ly
  bra :++
: lda lx
: and #31
  asl
  asl
  tay
  lda MKIND
  and #8
  beq @far
  lda lx
  ora ly
  cmp MLIM
  bcc *+5
  jmp @void
  lda ly
  asl
  asl
  asl
  asl
  asl
  asl
  ora lx
  asl
  tax
  lda f:MAP1,x
  bra @known
@far:
  lda lx
  cmp #512
  bcc *+5
  jmp @void
  lda ly
  cmp #384
  bcc *+5
  jmp @void
  jsr world_word
  and #$07ff
@known:
  asl
  asl
  asl
  asl
  tax
  lda f:META,x
  sta LINE,y
  lda f:META+6,x
  sta LINE+130,y
  lda f:META+8,x
  sta LINE+256,y
  lda f:META+14,x
  sta LINE+386,y
  lda ldir
  bne @swap
  lda f:META+2,x
  sta LINE+2,y
  lda f:META+4,x
  sta LINE+128,y
  lda f:META+10,x
  sta LINE+258,y
  lda f:META+12,x
  sta LINE+384,y
  bra @next
@swap:
  lda f:META+4,x
  sta LINE+2,y
  lda f:META+2,x
  sta LINE+128,y
  lda f:META+12,x
  sta LINE+258,y
  lda f:META+10,x
  sta LINE+384,y
  bra @next
@void:
  lda #0
  sta LINE,y
  sta LINE+2,y
  sta LINE+128,y
  sta LINE+130,y
  sta LINE+256,y
  sta LINE+258,y
  sta LINE+384,y
  sta LINE+386,y
@next:
  lda ldir
  bne :+
  inc lx
  bra :++
: inc ly
: dec rows
  beq *+5
  jmp @square
  inc sflag
  rts
send_strip:                               ; in the blank, or with the screen dark
  A8
  lda svm
  sta $2115
  A16
  lda #$1801
  sta $4300
  lda #LINE
  sta $4302
  ldx #0
@l: lda LADR,x
  sta $2116
  A8
  stz $4304
  A16
  lda #64
  sta $4305                               ; the source address goes on by itself
  lda #1
  sta $420b
  inx
  inx
  cpx #16
  bne @l
  A8
  lda #$80
  sta $2115
  A16
  rts

; ---- ambush ---- carry set if something happened
ambush:
  lda W_MAP
  cmp #WORLD
  bne @small
  jsr world_zone
  bra @z
@small:
  jsr small_index
  lda MKIND
  bne @wide
  lda f:CELLS+$400,x
  bra @z
@wide: lda f:CELLS+$1000,x
@z: and #$ff
  bne :+
  clc
  rts
: asl
  ldx mptr
  clc
  adc f:$010000+25,x
  tax
  lda f:$010000,x
  tax
  stx evp
  lda f:$010000+7,x                       ; the gloom has something to say, once
  beq @quiet
  lda f:$010000+5,x
  tay
  lda a:0,y
  and #$ff
  bne @quiet
  A8
  lda #1
  sta a:0,y
  A16
  lda #3
  sta safe
  jsr stand_still
  ldx evp
  lda f:$010000+7,x
  jsr run_script
  sec
  rts
@quiet:
  lda RIDE                                ; nothing can catch a strider
  bne @no
  lda safe
  beq :+
  dec safe
  clc
  rts
: jsr random
  and #$ff
  sta t0
  lda f:$010000,x
  and #$ff
  cmp t0
  beq @no
  bcs @fight
@no: clc
  rts
@fight:
  lda f:$010000+9,x
  and #$ff
  sta t1
  jsr random
  xba
  and #$ff
@m: cmp t1
  bcc :+
  sbc t1
  bra @m
: asl
  sta t0
  txa
  clc
  adc t0
  tax
  lda f:$010000+10,x
  jsr set_fight
  ldx evp
  A8
  lda f:$010000+1,x
  sta BT+5
  lda f:$010000+2,x
  sta BT+7
  lda f:$010000+3,x
  sta BT+8
  lda f:$010000+4,x
  sta BT+9
  sta BT+10
  A16
  jsr run_battle
  bcs :+
  jsr fade_in
: sec
  rts
; A = group -> BT
set_fight:
  phx
  tax
  stx LASTG
  lda f:$010000,x
  sta BT
  lda f:$010000+2,x
  sta BT+2
  lda f:$010000+4,x
  sta BT+4
  lda f:$010000+6,x
  and #$ff
  ora #20*256
  sta BT+6
  and #$f4                                ; or one against an ending: that, too, is tried again
  sta ALONE
  lda #10
  sta BT+8
  stz BT+10
  plx
  rts
; comes back dark and on the map; carry set after a defeat, when it is all over and the party has woken up
run_battle:
  SOUND SND_encounter
  stz SONG
  jsr stand_still
  lda #6
  sta safe
  ldy #3                                  ; three flashes
@f: phy
  lda #4
  sta bright
  jsr wait_frame
  jsr wait_frame
  jsr wait_frame
  lda #15
  sta bright
  jsr wait_frame
  jsr wait_frame
  jsr wait_frame
  ply
  dey
  bne @f
  jsr fade_out
  lda #2
  jsr set_video
  lda #3
  jsr call_c
  lda BT+11
  and #$ff
  cmp #2
  beq @lost
  lda BT+11                               ; a story fight won: its flag first, so that the map shows it
  and #$ff
  bne :+
  ldx WONF
  beq :+
  A8
  lda #1
  sta a:0,x
  A16
: jsr back_to_map
  clc
  rts
@lost:
  lda ALONE
  beq @all
  stz ALONE                               ; nobody is carried anywhere: back to the door, rested
  jsr heal_all
  ldx LASTG
  lda f:$010000+7,x
  and #$ff
  sta W_X
  lda f:$010000+8,x
  and #$ff
  sta W_Y
  lda f:$010000+9,x
  and #$ff
  sta W_FACE
  lda f:$010000+10,x
  pha
  lda #0
  jsr set_video
  jsr load_party
  jsr enter_where
  jsr fade_in
  pla
  jsr run_script
  sec
  rts
@all:
  stz AIR_X                               ; somebody brings the ship home as well
  stz AIR_Y
  lsr GOLD+2
  ror GOLD
  jsr heal_all
  lda #0
  jsr set_video
  jsr load_party
  lda HOME
  and #$ff
  sta W_MAP
  lda HOME+1
  and #$ff
  sta W_X
  lda HOME+2
  and #$ff
  sta W_Y
  lda HOME+3
  and #$ff
  sta W_FACE
  jsr enter_where
  jsr fade_in
  lda #.loword(scr_woke)
  jsr run_script
  sec
  rts
heal_all:
  jsr heal_hp
  ldx #0
: lda PARTY+10,x
  sta PARTY+6,x
  txa
  clc
  adc #20
  tax
  cpx #80
  bne :-
  rts
heal_hp:
  ldx #0
: lda PARTY+8,x
  sta PARTY+4,x
  txa
  clc
  adc #20
  tax
  cpx #80
  bne :-
  rts

; after a talk: if it changed something, show it
settle:
  lda dirty
  beq @no
  stz dirty
  lda W_MAP
  cmp #WORLD
  beq @no
  jsr light_now
  cmp light
  beq @same
  jsr fade_out                            ; the light is different: draw everything again
  lda W_MAP
  jsr load_map
  jsr world_window
  jmp fade_in
@same:
  ldx mptr
  inx
  inx
  inx
  inx
  inx
  inx
  inx
  lda MKIND
  beq :+
  phx
  phb
  ldx #.loword(MAP1)
  ldy #.loword(WAS)
  lda #$1fff
  .byte $54, ^WAS, ^MAP1                  ; mvn
  plb
  plx
: jsr map_copy
  lda MKIND
  bne @strips
  lda #2
  sta m1flag
  jsr wait_frame
  jmp wait_frame
@no: rts
@strips:                                  ; a wide map: fetch the columns that have changed, one each frame
  lda A_CX
  sec
  sbc #15
  sta lx
  lda #32
  sta lk
@l: lda lx
  pha
  cmp #64
  bcs @same_
  asl
  tax
  ldy #64
@row: lda f:MAP1,x
  cmp f:WAS,x
  bne @new
  txa
  clc
  adc #128
  tax
  dey
  bne @row
  bra @same_
@new: lda A_CY
  sec
  sbc #15
  sta ly
  lda #1
  sta ldir
  jsr build_strip
  jsr wait_frame
@same_: pla
  inc
  sta lx
  dec lk
  bne @l
  rts
; 1 if the other light of this map shines
light_now:
  ldx mptr
  lda f:$010000+28,x
  and #$ff
  beq @n
  lda f:$010000+41,x
  tay
  lda a:0,y
  and #$ff
  beq @n
  lda #1
  rts
@n: lda #0
  rts
; X = place of the upper layer in the map's header: fresh copies of it and of the cells, then every change that has happened
map_copy:
  jsr far_src
  lda #.loword(MAP1)
  sta ddst
  lda #1
  sta t0
  jsr unpack
  inx
  inx
  inx
  inx
  inx
  inx
  jsr far_src
  lda #.loword(CELLS)
  sta ddst
  lda #1
  sta t0
  jsr unpack
  jmp apply_patches

; dsrc -> ddst in bank t0 (0 = $7E, 1 = $7F), packed by squeeze in build.py. Leaves X and Y alone
unpack:
  phx
  phy
  phb
  lda t0
  and #1
  ora #$7e
  A8
  sta LITRUN+1
  sta AGAIN+1
  sta AGAIN+2
  lda dsrc+2
  sta LITRUN+2
  lda #$54                                ; mvn to, from
  sta LITRUN
  sta AGAIN
  lda #$60                                ; rts
  sta LITRUN+3
  sta AGAIN+3
  A16
  ldx dsrc
  ldy ddst
@l: A8
  lda dsrc+2                              ; every copy leaves the data bank at its target
  pha
  plb
  lda a:$0000,x
  inx
  A16
  and #$ff
  beq @end
  bit #$80
  bne @far
  dec
  jsr LITRUN
  bra @l
@far: cmp #$ff
  beq @long
  sbc #124                                ; (the carry is clear, which makes it one less)
  bra @go
@long: lda a:$0000,x
  inx
  inx
@go: sta t1
  lda a:$0000,x
  inx
  inx
  phx
  sta t2
  tya
  sec
  sbc t2
  tax
  lda t1
  jsr AGAIN
  plx
  bra @l
@end: plb
  ply
  plx
  rts

; ---- interrupts ----
nmi:
  .byte $5c
  .addr :+
  .byte $80
: rep #$30
  .a16
  .i16
  pha
  phx
  phy
  phb
  phd
  lda #0
  tcd
  A8
  pha
  plb
  lda $4210
  lda vready
  bne :+
  jmp @late
: ldx #0
  stx $2102
  ldx #$0400
  stx $4300
  ldx #OAM
  stx $4302
  stz $4304
  ldx #$0220
  stx $4305
  lda #1
  sta $420b
  lda FLY
  beq :+
  A16
  jsr air_nmi
  A8
  jmp @no_m1
: lda camx
  sta $210d
  lda camx+1
  sta $210d
  lda camx
  sta $210f
  lda camx+1
  sta $210f
  ldx camy
  dex                                     ; the picture starts one line late
  stx scry
  lda scry
  sta $210e
  lda scry+1
  sta $210e
  lda scry
  sta $2110
  lda scry+1
  sta $2110
  lda #$80
  sta $2115
  A16
  lda #$1801
  sta $4300
  lda txlen
  beq @no_text
@piece: ldx #^TB
  stx $4304                               ; (two bytes, so the length has to come after it)
  lda txlen
  sta $4305
  lda txdst
  sta $2116
  clc
  adc txds
  sta txdst
  lda txsrc
  sta $4302
  clc
  adc txss
  sta txsrc
  lda #1                                  ; (this stops the gradients until the end of the blank)
  sta $420b
  dec txn
  bne @piece
  stz txlen
@no_text:
  lda sflag
  beq :+
  jsr send_strip
  stz sflag
: lda cqon
  beq @no_cell
  lda #$1801
  sta $4300
  lda cqsrc
  sta $4302
  ldx cqbank
  ldy #6
@cell: lda cqdst
  sta $2116
  clc
  adc #$100
  sta cqdst
  stx $4304
  lda #256
  sta $4305
  lda #1
  sta $420b
  dey
  bne @cell
  stz cqon
@no_cell:
  lda cgn
  beq @no_cg
  ldx #0
  stx $4304
  sta $4305
  lda #$2200
  sta $4300
  lda #CGBUF
  sta $4302
  A8
  lda cgdst
  sta $2121
  A16
  lda #1
  sta $420b
  stz cgn
@no_cg:
  lda #$1801
  sta $4300
  lda bmflag
  beq @no_bm
  lda #$5400
  sta $2116
  lda #.loword(BM1)
  sta $4302
  ldx #^BM1
  stx $4304
  lda #$0800
  sta $4305
  lda #1
  sta $420b
  stz bmflag
@no_bm:
  lda AN_LEN                              ; running belts: a new picture every eight frames, when there is time
  beq @no_an
  lda frame
  bit #7
  bne @no_an
  lda m3flag
  ora m1flag
  bne @no_an
  lda frame
  and #$18
  asl
  asl
  asl
  asl
  asl
  asl                                     ; 512 bytes each
  clc
  adc AN_SRC
  sta $4302
  ldx AN_BNK
  stx $4304
  lda AN_LEN
  sta $4305
  lda AN_DST
  sta $2116
  lda #1
  sta $420b
@no_an:
  A8
  lda m3flag
  beq @no_m3
  ldx m3dst
  stx $2116
  ldx #.loword(M3)
  stx $4302
  lda #^M3
  sta $4304
  ldx #$0800
  stx $4305
  lda #1
  sta $420b
  stz m3flag
@no_m3:
  lda m1flag                              ; the upper layer goes over in two halves
  beq @no_m1
  dec a
  sta m1flag
  beq @second
  ldx #V_BG1
  stx $2116
  ldx #.loword(MAP1)
  bra @m1
@second:
  ldx #V_BG1+$800
  stx $2116
  ldx #.loword(MAP1)+$1000
@m1: stx $4302
  lda #^MAP1
  sta $4304
  ldx #$1000
  stx $4305
  lda #1
  sta $420b
@no_m1:
  stz vready
@late:
  lda bright
  sta $2100
  lda hdma
  sta $420c
  lda SONG
  sta $2141
  lda SFX
  beq @joy
  stz SFX
  ora SFXT
  sta $2140
  lda SFXT
  eor #$80
  sta SFXT
@joy: lda $4212
  and #1
  bne @joy
  A16
  lda $4218
  tax
  eor pad
  and $4218
  ora padl
  sta padl
  stx pad
  inc frame
  inc TIME
  bne :+
  inc TIME+2
:
  pld
  plb
  ply
  plx
  pla
  rti
irq: rti

.a16
wait_quiet:                               ; a frame for drawing: presses made meanwhile stay for the next wait_frame
  lda #1
  sta vready
@w: wai
  lda vready
  and #$ff
  bne @w
  rts
wait_frame:
  lda #1
  sta vready
@w: wai
  lda vready
  and #$ff
  bne @w
  lda padl
  sta padn
  stz padl
  rts

fade_in:
  jsr draw_scene
fade_up:
  lda hdon
  sta hdma
  stz bright
@l: jsr wait_frame
  inc bright
  lda bright
  cmp #15
  bne @l
  stz padl
  rts
fade_out:
  lda bright
  beq @d
  dec bright
  jsr wait_frame
  bra fade_out
@d: lda #$80
  sta bright
  stz hdma
  jmp wait_frame

; ---- moving data ---- dsrc, dlen and ddst say what and where
dma_vram:                                 ; all of these leave X and Y alone
  lda ddst
  sta $2116
  lda #$1801
  bra dma_go
dma_cgram:
  A8
  lda ddst
  sta $2121
  A16
  lda #$2200
  bra dma_go
dma_wram:                                 ; ddst in bank t0 (0 = $7E, 1 = $7F)
  lda ddst
  sta $2181
  A8
  lda t0
  sta $2183
  A16
  lda #$8000
dma_go:
  sta $4300
  lda dsrc
  sta $4302
  lda dlen
  sta $4305
  A8
  lda dsrc+2
  sta $4304
  lda #1
  sta $420b
  A16
  rts

; X -> a 24-bit address in the script bank; copies it to dsrc and steps X past it
far_src:
  lda f:$010000,x
  sta dsrc
  inx
  inx
  lda f:$010000,x
  and #$ff
  sta dsrc+2
  inx
  rts

; ---- maps ---- A = number of the map. The screen must be dark.
load_map:
  stz AN_LEN
  tax
  lda f:mapsong,x
  and #$ff
  cpx #WORLD
  bne :+
  ldy RIDE
  beq :+
  lda #SONG_ride
: sta SONG
  txa
  asl
  tax
  lda f:maptable,x
  sta mptr
  cpx #WORLD*2                            ; one header for every continent
  bne :+
  lda W_X
  ldx W_Y
  jsr region_of
  asl
  tax
  lda f:worldmaps,x
  sta mptr
: ldx mptr
  ldy #32
  lda f:$010000+27,x
  and #12
  sta MKIND
  beq :+
  ldy #512
  cmp #4
  beq :+
  ldy #64
: sty MLIM
  lda f:$010000,x                         ; width and height in tiles, 0 = 256
  and #$ff
  bne :+
  lda #256
: asl
  asl
  asl
  asl
  sta mw
  lda f:$010000+1,x
  and #$ff
  bne :+
  lda #256
: asl
  asl
  asl
  asl
  sta mh
  lda MKIND
  cmp #4
  bne :+
  lda #512*16
  sta mw
  lda #384*16
  sta mh
: lda f:$010000+2,x
  sta i0
  inx
  inx
  inx
  inx
  jsr far_src
  jsr unpack_
  lda i0
  sta dlen
  stz ddst
  jsr dma_vram
  lda MKIND
  beq @fits
  phx
  cmp #8
  bne :+
  jsr map_copy
: lda 1,s
  clc
  adc #3
  tax
  jsr far_src
  lda #.loword(META)
  sta ddst
  lda #1
  sta t0
  jsr unpack
  plx
  bra @palette
@fits:
  phx
  jsr map_copy
  LONG_A MAP1
  lda #$2000
  sta dlen
  lda #V_BG1
  sta ddst
  jsr dma_vram
  plx
  inx
  inx
  inx
  jsr far_src
  jsr unpack_
  lda #$2000
  sta dlen
  lda #V_BG2
  sta ddst
  jsr dma_vram
@palette:
  ldx mptr
  jsr light_now
  sta light
  tay
  ldx mptr
  lda f:$010000+13,x
  sta dsrc
  lda f:$010000+15,x
  cpy #0
  beq :+
  lda f:$010000+29,x
  sta dsrc
  lda f:$010000+31,x
: and #$ff
  sta dsrc+2
  lda #224
  sta dlen
  lda #16
  sta ddst
  jsr dma_cgram
  stz dirty
  ldx mptr
  lda f:$010000+34,x
  sta AN_DST
  lda f:$010000+36,x
  sta AN_SRC
  lda f:$010000+38,x
  and #$ff
  sta AN_BNK
  lda f:$010000+32,x
  sta AN_LEN
  ; townspeople
  ldy #4*2
@off: lda #0
  sta A_ON,y
  sta A_MOVE,y
  sta A_DIST,y
  iny
  iny
  cpy #NACT*2
  bne @off
  lda f:$010000+21,x
  tax
  lda f:$010000,x
  and #$ff
  sta i1
  inx
  ldy #4*2
@npc: lda i1                            ; more may be listed than there is room for: never more than four at a time are there
  beq @done
  dec i1
  lda f:$010000+4,x                     ; present at all?
  phx
  phy
  jsr check_cond
  ply
  plx
  bcc @skip
  lda #1
  sta A_ON,y
  lda f:$010000,x
  and #$ff
  sta A_CX,y
  asl
  asl
  asl
  asl
  sta A_X,y
  lda f:$010000+1,x
  and #$ff
  sta A_CY,y
  asl
  asl
  asl
  asl
  sta A_Y,y
  lda f:$010000+2,x
  and #$ff
  sta A_FACE,y
  lda f:$010000+6,x
  sta A_TALK,y
  lda f:$010000+3,x
  and #$ff
  phx
  phy
  jsr load_person
  ply
  plx
  iny
  iny
@skip: txa
  clc
  adc #8
  tax
  bra @npc
@done:
  jsr load_twin
  lda W_MAP
  cmp #WORLD
  bne @towns
  LONG_A birds
  lda #192*32
  sta dlen
  lda #V_OBJ + 192*16
  sta ddst
  jsr dma_vram
  LONG_A birdpal
  lda #32
  sta dlen
  lda #128+64
  sta ddst
  jsr dma_cgram
  jmp load_moored
@towns: rts
; dsrc -> free RAM, and dsrc says where
unpack_:
  lda #$8000
  sta ddst
  stz t0
  jsr unpack
  LONG_A $7E8000
  rts

; the reflection in a mirror room is the last of the actors, half see-through
load_twin:
  stz TWIN
  stz PUSHR
  lda MKIND
  bne @plain
  ldx mptr
  lda f:$010000+43,x
  sta PUSHR
  lda f:$010000+39,x
  beq @plain
  sta TWIN
  lda #1
  sta A_ON+14
  lda #0
  ldy #14
  jsr load_person
  A8
  lda #$02                                ; sprites of the last four palettes are mixed with both map layers
  sta $2130
  lda #$03
  sta $212d
  lda #$50
  sta $2131
  A16
  rts
@plain:
  A8
  stz $2130
  stz $212d
  stz $2131
  A16
  rts
twin_start:                               ; into her place, looking the way the glass wants it
  ldx TWIN
  bne :+
  rts
: lda f:$010000,x
  and #$ff
  sta A_CX+14
  asl
  asl
  asl
  asl
  sta A_X+14
  lda f:$010000+1,x
  and #$ff
  sta A_CY+14
  asl
  asl
  asl
  asl
  sta A_Y+14
  stz A_MOVE+14
  stz A_DIST+14
  lda W_FACE
  jsr mirrored
  sta A_FACE+14
  rts
mirrored:                                 ; A = a direction -> the same in the glass
  pha
  cmp #2
  bcs @turn
  ldx TWIN
  lda f:$010000+2,x
  and #$ff
  bne @turn
  pla
  rts
@turn: pla
  eor #1
  rts
; the hero has begun a step: so does she, if nothing is in the way
reflect:
  lda A_FACE
  jsr mirrored
  sta A_FACE+14
  asl
  tax
  lda A_CX+14
  clc
  adc f:dirx,x
  sta nx
  lda A_CY+14
  clc
  adc f:diry,x
  sta ny
  jsr cell_at
  bit #$80
  bne @no
  lda nx
  sta A_CX+14
  lda ny
  sta A_CY+14
  lda #1
  sta A_MOVE+14
  rts
@no: stz A_DIST+14
  rts
; carry set if both have just come to stand on their seals
on_seals:
  ldx TWIN
  beq @no
  lda f:$010000+3,x
  tay
  lda a:0,y
  and #$ff
  bne @no
  lda f:$010000+5,x
  and #$ff
  cmp A_CX
  bne @no
  lda f:$010000+6,x
  and #$ff
  cmp A_CY
  bne @no
  lda f:$010000+7,x
  and #$ff
  cmp A_CX+14
  bne @no
  lda f:$010000+8,x
  and #$ff
  cmp A_CY+14
  bne @no
  A8
  lda #1
  sta a:0,y
  A16
  inc dirty
  SOUND SND_chest
  sec
  rts
@no: clc
  rts

; Things that look different once a flag is set. mptr = map
apply_patches:
  ldx mptr
  lda f:$010000+23,x                    ; list of patches: a condition each, and where the changes are kept
  tax
@next: lda f:$010000,x                     ; the condition
  beq @end
  phx
  jsr check_cond
  plx
  inx
  inx
  bcs @yes
  inx
  inx
  inx
  bra @next
@yes: jsr far_src
  phx
  ldy #0
  jsr @word                               ; of the picture: how many, then places and words
  sta t1
  beq @cells
@l: jsr @word
  tax
  lda [dsrc],y
  iny
  iny
  sta f:MAP1,x
  dec t1
  bne @l
@cells: jsr @word                         ; the same for what is solid
  sta t1
  beq @done
@cell: jsr @word
  tax
  lda [dsrc],y
  iny
  iny
  A8
  sta f:CELLS,x
  A16
  dec t1
  bne @cell
@done: plx
  bra @next
@end: rts
@word: lda [dsrc],y
  iny
  iny
  cmp #0
  rts
; ---- people ---- A = person, Y = actor*2
load_party:
  ldy #0
@l: phy
  tya
  lsr
  jsr load_person
  ply
  iny
  iny
  cpy #8
  bne @l
  rts
load_person:
  sta t0
  asl
  asl
  clc
  adc t0
  adc t0                                  ; six bytes each
  tax
  sty t1
  lda f:people,x
  sta dsrc
  lda f:people+2,x
  and #$ff
  sta dsrc+2
  phx
  ; six frames, four rows of two tiles each
  tya
  asl
  sta t2
  asl
  ; t2 = actor*4 -> frame number = actor*6
  tya
  lsr
  sta t3
  asl
  clc
  adc t3
  asl
  sta t2
  lda #6
  sta rows
@frame:
  lda t2
  jsr frame_tile
  asl
  asl
  asl
  asl
  clc
  adc #V_OBJ
  sta ddst
  ldy #4
@row: lda #64
  sta dlen
  phy
  jsr dma_vram
  ply
  lda dsrc
  clc
  adc #64
  sta dsrc
  lda ddst
  clc
  adc #$100
  sta ddst
  dey
  bne @row
  inc t2
  dec rows
  bne @frame
  plx
  inx
  inx
  inx
  lda f:people,x
  sta dsrc
  lda f:people+2,x
  and #$ff
  sta dsrc+2
  lda #32
  sta dlen
  lda t1                                  ; actor*2 -> colour 128 + actor*16
  asl
  asl
  asl
  ora #128
  sta ddst
  jmp dma_cgram
; A = frame number -> A = its first tile: eight frames of two tiles side by side, four tiles high
frame_tile:
  pha
  and #7
  asl
  sta t3
  pla
  lsr
  lsr
  lsr
  asl
  asl
  asl
  asl
  asl
  asl
  ora t3
  rts

; ---- going somewhere ---- W_MAP, W_X, W_Y and W_FACE say where
enter_where:
  lda W_MAP
  cmp #WORLD                              ; striders wait outside
  beq :+
  stz RIDE
: asl                                     ; remembered for the map page
  tax
  lda f:mapseen,x
  beq :+
  tax
  A8
  lda #1
  sta a:0,x
  A16
: lda W_MAP
    jsr load_map
  ldy #0
@l: lda #1
  sta A_ON,y
  lda #0
  sta A_MOVE,y
  sta A_DIST,y
  lda W_X
  sta A_CX,y
  asl
  asl
  asl
  asl
  sta A_X,y
  lda W_Y
  sta A_CY,y
  asl
  asl
  asl
  asl
  sta A_Y,y
  lda W_FACE
  sta A_FACE,y
  iny
  iny
  cpy #8
  bne @l
  jsr twin_start
  lda #4
  sta safe
  ldx mptr
  lda f:$010000+27,x
  bit #2                                  ; a place to wake up in
  beq :+
  A8
  lda W_MAP
  sta HOME
  lda W_X
  sta HOME+1
  lda W_Y
  sta HOME+2
  lda W_FACE
  sta HOME+3
  A16
: jmp world_window

small_index:
  lda ny
  asl
  asl
  asl
  asl
  asl
  ldx MKIND
  beq :+
  asl
: ora nx
  tax
  rts
; the world is kept in pieces of 16x16 squares, and a table for each continent says which one is where
world_piece:                              ; lx,ly -> A = number of the piece, and Y = the square in it
  lda REGN
  xba
  asl
  asl
  asl                                     ; 2 KB each
  sta cp_
  lda ly
  and #$1f0
  asl
  asl
  ora cp_
  sta cp_
  lda lx
  lsr
  lsr
  lsr
  and #$3e
  ora cp_
  tax
  lda ly
  and #15
  asl
  asl
  asl
  asl
  sta cp_
  lda lx
  and #15
  ora cp_
  tay
  lda f:WORLD_TABLE,x
  rts
world_word:                               ; lx,ly -> what it looks like, and in the top two bits solid and not open. Keeps Y
  phy
  jsr world_piece
  pha
  and #63
  xba
  asl                                     ; 64 pieces of 512 bytes to a bank
  ora #$8000
  sta cp_
  pla
  asl
  asl
  xba
  and #$ff
  clc
  adc #^WORLD_WORDS
  sta cp_+2
  tya
  asl
  tay
  lda [cp_],y
  ply
  rts
world_byte:                               ; lx,ly -> below $80 who lives there, above an event
  phy
  jsr world_piece
  pha
  and #127
  xba
  ora #$8000
  sta cp_
  pla
  asl
  xba
  and #$ff
  clc
  adc #^WORLD_BYTES
  sta cp_+2
  lda [cp_],y
  ply
  and #$ff
  rts
world_zone:                               ; at nx,ny, 0 = nobody
  lda nx
  sta lx
  lda ny
  sta ly
  jsr world_byte
  cmp #$80
  bcc :+
  lda #0
: cmp #0
  rts
region_of:                                ; A, X = a square -> the continent it belongs to
  cpx #256
  bcs @south
  cmp #256
  lda #0
  rol
  bra :+
@south: lda #2
: sta REGN
  rts
; what is at tile nx,ny? A = its byte; outside the map everything is solid
cell_at:
  lda W_MAP
  cmp #WORLD
  beq @world
  lda nx
  cmp MLIM
  bcs @out
  lda ny
  cmp MLIM
  bcs @out
  jsr small_index
  lda f:CELLS,x
  and #$ff
  rts
@world:
  lda nx
  cmp #512                                ; also catches anything below zero
  bcs @out
  sta lx
  lda ny
  cmp #384
  bcs @out
  sta ly
  jsr world_word
  xba
  and #$c0
  pha
  jsr world_byte
  bit #$80
  beq :+
  and #63
  ora 1,s
  plx
  rts
: pla
  rts
@out: lda #$80
  rts
; townsperson at nx,ny? carry set and Y = actor*2
npc_at:
  ldy #4*2
@l: lda A_ON,y
  beq @n
  lda A_CX,y
  cmp nx
  bne @n
  lda A_CY,y
  cmp ny
  beq @yes
@n: iny
  iny
  cpy #NACT*2
  bne @l
  clc
  rts
@yes: sec
  rts
; the tile in front of the hero -> nx,ny
ahead:
  ldy A_FACE
  tya
  asl
  tax
  lda A_CX
  clc
  adc f:dirx,x
  sta nx
  lda A_CY
  clc
  adc f:diry,x
  sta ny
  rts

; slide actor X toward its tile; carry set on the frame it arrives
slide:
  lda A_MOVE,x
  bne :+
  clc
  rts
: lda A_DIST,x
  clc
  adc speed
  sta A_DIST,x
  lda A_CX,x
  asl
  asl
  asl
  asl
  sta t0
  lda A_CY,x
  asl
  asl
  asl
  asl
  sta t1
  lda A_X,x
  cmp t0
  beq @y
  bcc @r
  sbc speed
  bra @sx
@r: adc speed
@sx: sta A_X,x
@y: lda A_Y,x
  cmp t1
  beq @check
  bcc @d
  sbc speed
  bra @sy
@d: adc speed
@sy: sta A_Y,x
@check:
  lda A_X,x
  cmp t0
  bne @no
  lda A_Y,x
  cmp t1
  bne @no
  stz A_MOVE,x
  sec
  rts
@no: clc
  rts

hero_update:
  lda A_MOVE                              ; speed only changes between tiles
  bne @keep
  lda #2
  ldx RIDE
  beq :+
  asl
: sta speed
  lda pad
  bpl @keep                               ; B is the top bit
  lda #4
  sta speed
  lda RIDE
  beq @keep
  asl speed
@keep:
  stz arrived
  ldx #0
  jsr slide
  bcc :+
  inc arrived
: ldx #2
@t: phx
  jsr slide
  plx
  inx
  inx
  cpx #8
  bne @t
  lda TWIN
  beq :+
  ldx #14
  jsr slide
: lda PUSHR
  beq :+
  jsr roll
: lda MKIND                               ; on ice nobody moves their feet
  bne :+
  lda A_CX
  sta nx
  lda A_CY
  sta ny
  jsr cell_at
  and #$c0
  cmp #$40
  bne :+
  stz A_DIST
  stz A_DIST+2
  stz A_DIST+4
  stz A_DIST+6
:
  lda arrived
  beq @not
  lda A_CX
  sta W_X
  sta nx
  lda A_CY
  sta W_Y
  sta ny
  jsr on_seals
  bcc :+
  jmp settle
: jsr cell_at
  and #63
  beq @wild
  jsr step_event
  bcc @not
  jmp settle
@wild:
  jsr ambush
  bcc @not
  rts
@not:
  lda A_MOVE
  beq :+
  rts
: lda MKIND                               ; a belt carries whoever stands on it, until something is in the way
  cmp #4
  beq @choose
  lda A_CX
  sta nx
  lda A_CY
  sta ny
  jsr cell_at
  sta t0
  and #$c0                                ; and on ice one goes on the way one came
  cmp #$40
  bne @belt
  jsr ahead
  jsr cell_at
  bit #$80
  bne @choose
  jsr npc_at
  bcs @choose
  ldx A_FACE
  brl @go
@belt: lda t0
  and #63
  beq @choose
  jsr find_event
  cmp #6
  bne @choose
  lda f:$010000+1,x
  and #3
  pha
  asl
  tax
  lda nx
  clc
  adc f:dirx,x
  sta nx
  lda ny
  clc
  adc f:diry,x
  sta ny
  jsr cell_at
  plx
  bit #$80
  beq @go
@choose:
  ldx #0
  lda pad
  bit #BTN_DOWN
  bne @go
  inx
  bit #BTN_UP
  bne @go
  inx
  bit #BTN_LEFT
  bne @go
  inx
  bit #BTN_RIGHT
  bne @go
@still: stz bumpw
@stand:
  stz A_DIST
  stz A_DIST+2
  stz A_DIST+4
  stz A_DIST+6
  stz A_DIST+14
  rts
@go: stx A_FACE
  stx W_FACE
  jsr ahead
  jsr cell_at
  bit #$80
  beq @open
  ldx RIDE                                ; a strider wades through rivers
  beq @wall
  and #$c0
  cmp #$c0
  bne @wall
@open:
  lda W_MAP
  cmp #WORLD
  bne :+
  jsr ship_at
  bcs @wall
: jsr npc_at
  bcc @free
  lda PUSHR
  beq @wall
  jsr shove
  bcc @wall
  jmp settle
@wall: lda bumpw
  bne @w2
  SOUND SND_bump
  lda #24
  sta bumpw
@w2: dec bumpw
  bra @stand
@free: stz bumpw
  ; followers step into the tile the one ahead is leaving
  lda A_CX
  sta trx
  lda A_CY
  sta try
  ldx #2
@f: lda A_CX,x
  pha
  lda A_CY,x
  pha
  ldy #0                                  ; which direction leads there?
@d: phx
  tyx
  lda f:dirx,x
  sta t0
  lda f:diry,x
  plx
  clc
  adc A_CY,x
  cmp try
  bne @nd
  lda t0
  clc
  adc A_CX,x
  cmp trx
  bne @nd
  lda trx
  sta A_CX,x
  lda try
  sta A_CY,x
  tya
  lsr
  sta A_FACE,x
  lda #1
  sta A_MOVE,x
  bra @fd
@nd: iny
  iny
  cpy #8
  bne @d
@fd: pla
  sta try
  pla
  sta trx
  inx
  inx
  cpx #8
  bne @f
  lda nx
  sta A_CX
  lda ny
  sta A_CY
  lda #1
  sta A_MOVE
  lda TWIN
  beq :+
  jmp reflect
: jmp stream

; the hero walks into a trolley, actor Y: it rolls on by one square if nothing is there. Carry set if that was the last one in its place
shove:
  lda A_MOVE,y
  beq :+
  jmp @busy
:
  lda A_FACE
  asl
  tax
  lda nx
  clc
  adc f:dirx,x
  sta nx
  lda ny
  clc
  adc f:diry,x
  sta ny
  ldx PUSHR                               ; once they are all in place they are locked
  lda f:$010000,x
  tax
  lda a:0,x
  and #$ff
  bne @no
  phy
  jsr cell_at
  and #$bf                                ; neither into things nor into doors
  bne @full
  jsr npc_at
  bcs @full
  ply
  lda nx
  sta A_CX,y
  lda ny
  sta A_CY,y
  lda #1
  sta A_MOVE,y
  SOUND SND_bump
  lda #24
  sta bumpw
  ; is there one on every plate?
  ldx PUSHR
  lda #2
  sta t0
@plate:
  lda f:$010000+2,x
  and #$ff
  sta nx
  lda f:$010000+3,x
  and #$ff
  sta ny
  jsr npc_at
  bcc @no
  inx
  inx
  dec t0
  bne @plate
  ldx PUSHR
  lda f:$010000,x
  tax
  A8
  lda #1
  sta a:0,x
  A16
  inc dirty
  SOUND SND_chest
  jsr @roll                               ; let it arrive before the picture changes
  sec
  rts
@full: ply
@no: clc
  rts
@busy: lda #2                             ; no noise while it is rolling
  sta bumpw
  clc
  rts
@roll: lda A_MOVE+8
  ora A_MOVE+10
  beq @done
  jsr roll
  jsr draw_scene
  jsr wait_frame
  bra @roll
@done: rts
roll:                                     ; the trolleys go where they have been pushed
  ldx #8
: lda A_ON,x
  beq :+
  jsr slide
  stz A_DIST,x
: inx
  inx
  cpx #12
  bne :--
  rts

; ---- events ---- A = number from the cell -> evp = its record
find_event:
  dec
  asl
  asl
  asl
  ldx mptr
  clc
  adc f:$010000+19,x
  sta evp
  tax
  lda f:$010000,x
  and #$ff
  rts
step_event:                               ; carry set if something happened
  jsr find_event
  cmp #1
  beq @door
  cmp #2
  beq @talk
  cmp #5
  beq @boss
  clc
  rts
@talk:
  jsr stand_still
  ldx evp
  lda f:$010000+1,x
  jsr run_script
  sec
  rts
@boss:
  lda f:$010000+6,x
  tax
  lda f:$010000+2,x                       ; already won?
  tay
  lda a:0,y
  and #$ff
  beq :+
  clc
  rts
: jsr stand_still
  lda evp
  pha
  ldx evp
  lda f:$010000+2,x
  jsr run_script
  plx
  phx
  lda f:$010000+4,x
  jsr set_fight
  lda f:$010000+6,x
  tax
  lda f:$010000+2,x
  sta WONF
  jsr run_battle
  plx
  stz WONF
  bcs @over
  phx
  jsr fade_in
  plx
  lda BT+11
  and #$ff
  bne @over
  lda f:$010000+6,x
  tax
  lda f:$010000,x
  jsr run_script
@over: sec
  rts
@door:
  lda f:$010000+5,x
  and #$ff
  sta SFX
  jsr stand_still
  jsr fade_out
  ldx evp
  lda f:$010000+1,x
  and #$ff
  sta W_MAP
  lda f:$010000+2,x
  and #$ff
  sta W_X
  lda f:$010000+6,x                       ; the world is wider than a byte
  and #$ff
  xba
  tsb W_X
  lda f:$010000+3,x
  and #$ff
  sta W_Y
  lda f:$010000+7,x
  and #$ff
  xba
  tsb W_Y
  lda f:$010000+4,x
  and #$ff
  sta W_FACE
  jsr enter_where
  jsr fade_in
  sec
  rts
stand_still:
  stz A_DIST
  stz A_DIST+2
  stz A_DIST+4
  stz A_DIST+6
  stz A_DIST+14
  jmp draw_scene

; call the striders, or get down: both need open ground
whistle:
  lda A_CX
  sta nx
  lda A_CY
  sta ny
  jsr world_zone                          ; not in the gloom
  beq @light
  asl
  ldx mptr
  clc
  adc f:$010000+25,x
  tax
  lda f:$010000,x
  tax
  lda f:$010000+7,x
  beq @light
  lda #.loword(scr_call_no)
  ldx RIDE
  beq :+
  lda #.loword(scr_ride_no)
: jmp run_script
@light:
  jsr cell_at
  bit #$40
  beq @ground
  SOUND SND_deny
  rts
@ground:
  lda RIDE
  eor #1
  sta RIDE
  beq @down
  SOUND SND_whistle
  lda #SONG_ride
  bra @go
@down:
  SOUND SND_dismount
  ldx #WORLD
  lda f:mapsong,x
  and #$ff
@go: sta SONG
  ldx #2                                  ; everybody gathers, so that nobody is left standing in a river
: lda A_CX
  sta A_CX,x
  lda A_CY
  sta A_CY,x
  lda A_X
  sta A_X,x
  lda A_Y
  sta A_Y,x
  lda A_FACE
  sta A_FACE,x
  inx
  inx
  cpx #8
  bne :-
  rts
interact:
  lda W_MAP
  cmp #WORLD
  bne @here
  lda RIDE
  bne :+
  jsr ahead
  jsr ship_at
  bcc :+
  jmp board
: lda a:F_STRIDER
  and #$ff
  beq :+
  jmp whistle
: rts
@here:
  jsr ahead
  jsr cell_at
  and #$c0                                ; shopkeepers serve across the counter
  cmp #$c0
  bne @near
  lda A_FACE
  asl
  tax
  lda nx
  clc
  adc f:dirx,x
  sta nx
  lda ny
  clc
  adc f:diry,x
  sta ny
@near:
  jsr npc_at
  bcc @thing
  lda A_TALK,y                            ; a trolley has nothing to say
  beq @none
  lda A_FACE
  eor #1                                  ; face each other
  sta A_FACE,y
  lda A_TALK,y
  pha
  jsr draw_scene
  pla
  jmp run_script
@thing:
  jsr cell_at
  and #63
  beq @none
  jsr find_event
  cmp #3
  beq @talk
  cmp #4
  beq @chest
@none: rts
@talk:
  lda f:$010000+1,x
  jmp run_script
@chest:
  lda f:$010000+3,x
  tay
  lda a:0,y
  and #$ff
  bne @none
  lda f:$010000+1,x
  pha
  A8
  lda #1
  sta a:0,y
  A16
  inc dirty
  jsr settle
  pla
  jmp run_script

; ---- drawing ----
draw_scene:
  ; camera: on the hero, inside the map; small maps sit in the middle
  lda W_MAP
  bne :+
  stz camx
  stz camy
  jmp hide_sprites
: lda A_X
  sec
  sbc #120
  sta camx
  lda mw
  sec
  sbc #256
  jsr clamp_x
  lda A_Y
  sec
  sbc #104
  sta camy
  lda mh
  sec
  sbc #224
  jsr clamp_y
  jsr hide_sprites
  ; front to back: the lowest on the screen first, and the hero before the followers
  ldy #0
  ldx #0
@k: lda A_ON,x
  beq @kn
  lda A_Y,x
  asl
  asl
  asl
  asl
  sta t0
  txa
  lsr
  eor #$0f
  clc
  adc t0
  sta KEY,x
  txa
  sta ORDER,y
  iny
  iny
@kn: inx
  inx
  cpx #NACT*2
  bne @k
  sty i1                                  ; count*2
  ; insertion sort, largest key first
  ldy #2
@s: cpy i1
  bcs @sorted
  lda ORDER,y
  sta t1
  tax
  lda KEY,x
  sta t2
  tyx
@s1: lda ORDER-2,x
  phx
  tax
  lda KEY,x
  plx
  cmp t2
  bcs @s2
  lda ORDER-2,x
  sta ORDER,x
  dex
  dex
  bne @s1
@s2: lda t1
  sta ORDER,x
  iny
  iny
  bra @s
@sorted:
  lda W_MAP
  cmp #WORLD
  bne :+
  jsr draw_moored
: stz i0
@draw: ldx i0
  cpx i1
  bcs @out
  lda ORDER,x
  tax
  lda #2
  sta sprsz
  lda RIDE
  bne @rider
  jsr draw_actor
  bra @drawn
@rider: jsr draw_rider
@drawn: inc i0
  inc i0
  bra @draw
@out: rts

clamp_x:                                  ; A = largest camera position
  bmi @mid
  cmp camx
  bcs @lo
  bit camx
  bmi @lo
  sta camx
@lo: lda camx
  bpl @ok
  stz camx
@ok: rts
@mid: cmp #$8000                          ; half of a negative number
  ror
  sta camx
  rts
clamp_y:
  bmi @mid
  cmp camy
  bcs @lo
  bit camy
  bmi @lo
  sta camy
@lo: lda camy
  bpl @ok
  stz camy
@ok: rts
@mid: cmp #$8000
  ror
  sta camy
  rts

hide_sprites:
  stz oamp
  ldx #0
  lda #$e000
@l: sta OAM,x
  inx
  inx
  inx
  inx
  cpx #$200
  bne @l
@h: stz OAM,x
  inx
  inx
  cpx #$220
  bne @h
  rts

; X = actor*2: two 16x16 sprites, one above the other
draw_actor:
  lda A_X,x
  sec
  sbc camx
  sta sx
  clc
  adc #16
  cmp #256+16
  bcs @gone
  lda A_Y,x
  sec
  sbc camy
  sec
  sbc #16+1                               ; eight empty rows on top, and sprites show one line late
  sta sy
  clc
  adc #32
  cmp #224+32
  bcs @gone
  ; frame: down 0, up 2, side 4, plus the stride
  lda A_DIST,x
  lsr
  lsr
  lsr
  and #3
  sta t0
  stz attr
  lda A_FACE,x
  cmp #2
  bcs @side
  ldy t0
  cpy #3
  bne :+
  ldy #$4000
  sty attr
: asl
  bra @f
@gone: rts
@side: cmp #3
  bne :+
  ldy #$4000                              ; drawn facing left
  sty attr
: lda #4
@f: sta t1
  lda t0
  and #1
  clc
  adc t1
  sta t1
  ; + actor*6
  txa
  asl
  sta t2
  txa
  clc
  adc t2                                  ; X is already actor*2, so this is actor*6
  adc t1
  jsr frame_tile
  ora attr
  ora #$2000                              ; between the two map layers' front and back tiles
  sta attr
  txa                                     ; palette
  xba
  ora attr
  sta attr
  jsr put_sprite
  lda sy
  clc
  adc #16
  sta sy
  lda attr
  clc
  adc #$20
  sta attr
  jmp put_sprite

; X = actor*2, a hero on a strider. The bird is 32x32 (four sprites), of the hero only the upper body shows
draw_rider:
  lda A_X,x
  sec
  sbc camx
  sta RIDEX
  lda A_Y,x
  sec
  sbc camy
  dec                                     ; sprites show one line late
  sta RIDEY
  lda nx
  pha
  lda ny
  pha
  lda A_X,x
  clc
  adc #8
  lsr
  lsr
  lsr
  lsr
  sta nx
  lda A_Y,x
  clc
  adc #8
  lsr
  lsr
  lsr
  lsr
  sta ny
  phx
  jsr cell_at
  plx
  ldy #0
  and #$c0
  cmp #$c0
  bne :+
  ldy #6
: sty RIDEW                               ; 6 = wading, that many pixels deeper
  pla
  sta ny
  pla
  sta nx
  lda A_FACE,x
  cmp #2
  bcc :+
  lda #2
: asl
  sta RIDEF                               ; 0 down, 2 up, 4 side
  bne :+
  jsr @bird
  jmp @hero
: jsr @hero
@bird:
  lda A_DIST,x
  lsr
  lsr
  lsr
  lsr
  and #1
  clc
  adc RIDEF
  adc RIDEW
  pha                                     ; picture -> its first tile
  and #3
  asl
  asl
  sta attr
  pla
  and #12
  asl
  asl
  asl
  asl
  adc attr
  adc #192 + $2000 + (4 << 9)
  ldy A_FACE,x
  cpy #3
  bne :+
  ora #$4000                              ; drawn facing left
: sta attr
  lda RIDEY
  sec
  sbc #16
  sta sy
  jsr @pair
  lda sy
  clc
  adc #16
  sta sy
  lda attr
  clc
  adc #32
  sta attr
@pair:                                    ; two sprites side by side, the other way round when mirrored
  lda RIDEX
  sec
  sbc #8
  bit attr
  bvc :+
  clc
  adc #16
: sta sx
  jsr put_sprite
  lda #16
  bit attr
  bvc :+
  lda #.loword(-16)
: clc
  adc sx
  sta sx
  inc attr
  inc attr
  jsr put_sprite
  dec attr
  dec attr
  rts
@hero:
  txa                                     ; standing frame of this direction: actor*6 + 0, 2, 4
  asl
  sta t2
  txa
  clc
  adc t2
  adc RIDEF
  jsr frame_tile
  ora #$2000
  sta attr
  txa
  xba
  ora attr
  ldy A_FACE,x
  cpy #3
  bne :+
  ora #$4000
: sta attr
  lda RIDEX
  cpy #2
  bne :+
  clc
  adc #3
: cpy #3
  bne :+
  sec
  sbc #3
: sta sx
  lda RIDEY
  sec
  sbc #28
  clc
  adc RIDEW
  sta sy
  jsr put_sprite
  lda sy                                  ; half a row more, as two small sprites
  clc
  adc #16
  sta sy
  lda attr
  clc
  adc #32
  sta attr
  stz sprsz
  ldy A_FACE,x
  cpy #3
  bne :+
  inc attr
: jsr put_sprite
  lda sx
  clc
  adc #8
  sta sx
  lda attr
  eor #1                                  ; the other half: a tile pair always starts even
  sta attr
  jsr put_sprite
  lda #2
  sta sprsz
  rts

put_sprite:
  ldy oamp
  cpy #$200
  bcs @skip
  lda sx
  clc
  adc #16
  cmp #256+16
  bcs @skip
  lda sy
  cmp #$fff0                              ; wholly above the screen?
  bcs @ok
  cmp #224
  bcs @skip
@ok: A8
  lda sx
  sta OAM,y
  lda sy
  sta OAM+1,y
  A16
  lda attr
  sta OAM+2,y
  ; high table: size bit, and the ninth bit of x
  tya
  lsr
  lsr
  pha
  and #3
  asl
  tay
  lda sprsz
  bit sx
  bpl :+
  ora #1
: cpy #0
  beq @sh
@s: asl
  dey
  bne @s
@sh: sta t3
  pla
  lsr
  lsr
  tay
  A8
  lda OAM+$200,y
  ora t3
  sta OAM+$200,y
  A16
  lda oamp
  clc
  adc #4
  sta oamp
@skip: rts

; ---- text ---- a proportional font drawn into TB, a canvas of 2bpp tiles in columns
clear_canvas:
  ldx #0
  lda #$00ff                              ; colour 1, the box blue
@l: sta f:TB,x
  inx
  inx
  cpx #34*96
  bne @l
  rts
send_canvas:
  lda #.loword(TB)
  sta txsrc
  lda #V_TEXT + TEXTCOL*8
  sta txdst
  lda #28*96
  sta txlen
  lda #1
  sta txn
  jmp wait_frame
; send the columns that the next few letters can touch; A = pixel where they start
send_part:
  lsr
  lsr
  lsr
  sta t0
  asl
  clc
  adc t0
  asl
  asl
  asl
  asl
  pha
  clc
  adc #V_TEXT + TEXTCOL*8
  sta txdst
  pla
  asl
  clc
  adc #.loword(TB)
  sta txsrc
  lda #5*96
  sta txlen
  lda #1
  sta txn
  rts

; A = character, drawn at tx,ty; tx moves on
draw_char:
  sec
  sbc #32
  sta t0
  asl
  asl
  asl
  clc
  adc t0
  tax
  lda f:font,x
  and #$ff
  sta gw
  inx
  stx gp
  lda tx
  and #7
  sta gsh
  lda tx
  lsr
  lsr
  lsr
  jsr col_tiles
  asl
  asl
  asl
  asl
  clc
  adc ty
  adc ty
  sta t1                                  ; byte offset of the top row
  lda #8
  sta rows
@row:
  ldx gp
  lda f:font,x
  and #$ff
  beq @blank
  xba
  ldy gsh
  beq @ns
@s: lsr
  dey
  bne @s
@ns: sta gm
  lsr
  sta gs                                  ; the shadow falls one right and one down
  ldx t1
  lda tcol
  bne @dark
  lda gs
  jsr @shade
  lda gm
  jsr @light
  bra @blank
@dark:
  lda gm
  dex                                     ; dark letters are only shadow
  dex
  jsr @shade
@blank:
  inc gp
  inc t1
  inc t1
  dec rows
  bne @row
  bra @end
@shade:                                   ; colour 2 one line under X, for the 16 bits in A
  sta gs
  A8
  lda gs+1
  ora f:TB+3,x
  sta f:TB+3,x
  lda gs+1
  eor #$ff
  and f:TB+2,x
  sta f:TB+2,x
  lda gs
  beq :+
  phx
  A16
  txa
  clc
  adc stride
  tax
  A8
  lda gs
  ora f:TB+3,x
  sta f:TB+3,x
  lda gs
  eor #$ff
  and f:TB+2,x
  sta f:TB+2,x
  plx
: A16
  rts
@light:                                   ; colour 3
  A8
  lda gm+1
  ora f:TB,x
  sta f:TB,x
  lda gm+1
  ora f:TB+1,x
  sta f:TB+1,x
  lda gm
  beq :+
  phx
  A16
  txa
  clc
  adc stride
  tax
  A8
  lda gm
  ora f:TB,x
  sta f:TB,x
  lda gm
  ora f:TB+1,x
  sta f:TB+1,x
  plx
: A16
  rts
@end:
  lda tx
  clc
  adc gw
  inc
  sta tx
  rts

; draw a whole string at tx,ty at once; A = address, textb = bank
draw_string:
  sta tp_
  lda textb
  sta tp_+2
@l: lda [tp_]
  and #$ff
  beq @e
  jsr draw_char
  inc tp_
  bra @l
@e: rts

; A = number of a text -> A = address, textb = bank
find_text:
  phx
  pha
  asl
  adc 1,s
  tax
  pla
  lda f:texts+2,x
  and #$ff
  sta textb
  lda f:texts,x
  plx
  rts

; the box: tiles 1-8 are the border, the canvas starts at TEXTCOL
open_box:
  ldx #0
@clear: lda #0
  sta f:M3,x
  inx
  inx
  cpx #$0800
  bne @clear
  ldx #(19*32+1)*2
  lda #$2001
  jsr @edge
  ldx #(26*32+1)*2
  lda #$2006
  jsr @edge
  stz t0                                  ; row
@row: lda t0
  clc
  adc #20
  asl
  asl
  asl
  asl
  asl
  inc
  asl
  tax
  lda #$2004
  sta f:M3,x
  lda #$2005
  sta f:M3+58,x
  lda t0
  clc
  adc #$2000+TEXTCOL
  ldy t0
  bne :+
  ora row0
: ldy #28
@col: inx
  inx
  sta f:M3,x
  clc
  adc #6
  dey
  bne @col
  inc t0
  lda t0
  cmp #6
  bne @row
  lda #1
  sta m3flag
  sta boxon
  jmp wait_frame
@edge: sta f:M3,x                         ; corner, 28 middles, corner
  inc
  ldy #28
@e: inx
  inx
  sta f:M3,x
  dey
  bne @e
  inc
  sta f:M3+2,x
  rts
close_box:
  lda boxon
  beq @d
  stz boxon
  ldx #0
  txa
@l: sta f:M3,x
  inx
  inx
  cpx #$0800
  bne @l
  lda #1
  sta m3flag
  jmp wait_frame
@d: rts

; A = text (pages end in 2, lines in 1, everything in 0), namep = speaker or 0
show_text:
  jsr find_text
  sta chosen
@page:
  jsr clear_canvas
  stz tx
  stz row0
  lda #6
  sta ty
  lda namep
  beq @noname
  stz ty
  lda textb
  pha
  lda namep
  jsr find_text
  jsr draw_string
  pla
  sta textb
  lda #$0400
  sta row0
  stz tx
  lda #12
  sta ty
@noname:
  jsr send_canvas
  jsr open_box
  lda chosen
  sta tp_
  lda textb
  sta tp_+2
  stz fastx
@type:
  lda tx
  pha
  ldy #1                                  ; letters this frame
  lda padn
  bit #BTN_A|BTN_B
  beq :+
  inc fastx
: lda fastx
  beq :+
  ldy #4
: phy
  lda frame                               ; letters tick
  and #3
  bne @letter
  lda SFX
  bne @letter
  SOUND SND_blip
@letter:
  lda [tp_]
  and #$ff
  cmp #3
  bcc @stop
  jsr draw_char
  inc tp_
  ply
  dey
  phy
  bne @letter
@stop:
  ply
  pla
  jsr send_part
  jsr wait_frame
  lda [tp_]
  and #$ff
  cmp #1
  bne :+
  inc tp_
  stz tx
  lda ty
  clc
  adc #12
  sta ty
  bra @type
: bcs @type_or_page
  jsr wait_button
  rts
@type_or_page:
  cmp #2
  bne @type
  inc tp_
  lda tp_
  sta chosen
  jsr wait_button
  jmp @page

wait_button:
  jsr wait_frame
  lda padn
  bit #BTN_A|BTN_B
  beq wait_button
  rts

; ---- scripts ---- A = address in the script bank
getb:
  lda [sp_]
  and #$ff
  inc sp_
  rts
getw:
  lda [sp_]
  inc sp_
  inc sp_
  rts
run_script:
  sta sp_
  lda #TALK
  sta sp_+2
  stz result
next_op:
  jsr getb
  asl
  tax
  jmp (ops,x)
ops: .addr op_end, op_text, op_goto, op_branch, op_choice, op_set, op_gold, op_item, op_rest, op_save, op_result, op_gift, op_heal, op_shop, op_travel, op_sound, op_night

op_end: jmp close_box
op_text:
  jsr getw
  sta namep
  jsr getw
  jsr show_text
  bra next_op
op_goto:
  jsr getw
  sta sp_
  bra next_op
op_branch:
  jsr getw
  jsr check_cond
  bcs op_goto
  jsr getw
  bra next_op
op_set:
  jsr getw
  tax
  jsr getb
  A8
  sta a:0,x
  A16
  inc dirty
  bra next_op
op_gold:
  jsr getw
pay:
  sta arg
  stz arg+2
  cmp #0
  bpl :+
  dec arg+2
: jsr e_gold
  bra next_op
op_night:                                 ; 1 = a scene at night: the room goes dark, the party keeps its light. 0 = morning
  jsr getb
  A8
  cmp #0
  beq :+
  lda #$20|14                             ; red, green, blue: what is taken away
  sta $2132
  lda #$40|9
  sta $2132
  lda #$80|2
  sta $2132
  lda #$93
: sta $2131
  A16
  jmp next_op
op_gift:                                  ; given as thanks: the cheats page multiplies it
  lda CHEATS+1
  and #$ff
  tax
  lda f:times,x
  and #$ff
  tay
  jsr getw
  sta t0
  lda #0
: clc
  adc t0
  dey
  bne :-
  bra pay
op_heal:
  jsr getb
  cmp #1
  beq :+
  jsr heal_all
: jsr heal_hp
  jmp next_op
op_shop:
  jsr close_box
  jsr fade_out
  jsr getb
  sta arg+2
  lda sp_
  pha
  lda #2
  jsr run_menu
  jsr fade_in
  pla
  sta sp_
  lda #TALK
  sta sp_+2
  jmp next_op
op_sound:
  jsr getb
  sta SFX
  jmp next_op
op_travel:
  jsr close_box
  jsr fade_out
  jsr getb
  sta W_MAP
  jsr getb
  sta W_X
  jsr getb
  sta W_Y
  jsr getb
  sta W_FACE
  lda sp_
  pha
  jsr enter_where
  jsr fade_in
  pla
  sta sp_
  lda #TALK
  sta sp_+2
  jmp next_op
times: .byte 1, 2, 4, 8, 10, 20
op_item:
  jsr getb
  tax
  jsr getb
  A8
  clc
  adc ITEMS,x
  sta ITEMS,x
  A16
  jmp next_op
op_rest:
  lda SONG
  pha
  stz SONG
  SOUND SND_rest
  jsr heal_all
  jsr close_box
  jsr fade_out
  ldy #130
: phy
  jsr wait_frame
  ply
  dey
  bne :-
  pla
  sta SONG
  lda #0
  sta bright
  jsr fade_in
  jmp next_op
op_save:
  SOUND SND_save
  jsr save_state
  jmp next_op
op_result:
  jsr getb
  sta result
  jmp next_op
op_choice:
  jsr getb
  sta i0                                  ; listed
  stz chn                                 ; shown
@read:
  jsr getw
  jsr check_cond
  php
  jsr getw
  sta t0
  jsr getw
  sta t1
  plp
  bcc @not
  ldx chn
  lda t0
  sta chst,x
  lda t1
  sta chgo,x
  inx
  inx
  stx chn
@not: dec i0
  bne @read
  jsr clear_canvas
  stz chi
  stz row0
@draw:
  lda chi
  jsr choice_y
  lda #12
  sta tx
  ldx chi
  lda chst,x
  jsr find_text
  jsr draw_string
  inc chi
  inc chi
  lda chi
  cmp chn
  bne @draw
  stz chi
  jsr draw_cursor
  jsr send_canvas
  jsr open_box
  lda #1
  sta asking
  SOUND SND_cursor
@wait:
  jsr wait_frame
  lda padn
  bit #BTN_A
  bne @pick
  bit #BTN_DOWN
  bne @down
  bit #BTN_UP
  beq @wait
  lda chi
  bne :+
  lda chn
: dec
  dec
  bra @moved
@down: lda chi
  inc
  inc
  cmp chn
  bcc @moved
  lda #0
@moved: sta chi
  SOUND SND_cursor
  ; wipe the cursor's column and draw it again
  ldx #0
  lda #$00ff
@w: sta f:TB,x
  inx
  inx
  cpx #96
  bne @w
  jsr draw_cursor
  lda #0
  jsr send_part
  bra @wait
@pick:
  SOUND SND_confirm
  stz asking
  ldx chi
  lda chgo,x
  sta sp_
  jmp next_op
choice_y:                                 ; A = entry*2 -> ty
  asl
  sta t0
  asl
  clc
  adc t0
  sta ty
  rts
draw_cursor:
  lda chi
  jsr choice_y
  lda #1
  sta tx
  lda #'>'
  jmp draw_char

; A = condition (0 = always); carry set if it holds
check_cond:
  cmp #0
  beq @yes
  sta cp_
  lda #TALK
  sta cp_+2
@l: jsr @byte
  beq @yes
  cmp #1
  beq @flag
  cmp #3
  beq @item
  cmp #4
  beq @gold
  jsr has_save                            ; 5: is there a saved game?
  bra @bool
@flag:
  lda [cp_]
  inc cp_
  inc cp_
  tax
  lda a:0,x
  and #$ff
  sta t0
  jsr @byte
  cmp t0
  beq @l
@no: clc
  rts
@item:
  jsr @byte
  tax
  lda ITEMS,x
  and #$ff
  cmp #1                                  ; carry = has it
  bra @bool
@gold:
  lda [cp_]
  inc cp_
  inc cp_
  sta t0
  lda GOLD+2
  cmp #1
  bcs @bool
  lda GOLD
  cmp t0
@bool:                                    ; carry against the wanted answer
  lda #0
  rol
  sta t0
  jsr @byte
  cmp t0
  beq @l
  bra @no
@yes: sec
  rts
@byte: lda [cp_]
  inc cp_
  and #$ff
  rts

; ---- the cartridge battery ----
new_game:
  ldx #$01fe
@c: stz STATE,x
  stz MORE,x
  dex
  dex
  bpl @c
  lda #START_MAP
  sta W_MAP
  lda #START_X
  sta W_X
  lda #START_Y
  sta W_Y
  lda #START_FACE
  sta W_FACE
  lda #START_GOLD
  sta GOLD
  A8
  lda #START_MAP
  sta HOME
  lda #START_X
  sta HOME+1
  lda #START_Y
  sta HOME+2
  A16
  ldx #0
@i: lda f:startitems,x
  and #$ff
  cmp #$ff
  beq @e
  tay
  A8
  lda f:startitems+1,x
  sta ITEMS,y
  A16
  inx
  inx
  bra @i
@e: stz arg
  lda #4
  jmp call_c                              ; the four heroes
; sum over a saved half kilobyte -> t0
checksum:
  stz t0
  ldx #$01fe
@l: lda f:SRAM,x
  clc
  adc t0
  inc
  sta t0
  dex
  dex
  bpl @l
  rts
checksum2:
  stz t0
  ldx #$01fe
@l: lda f:SRAM+$400,x
  clc
  adc t0
  inc
  sta t0
  dex
  dex
  bpl @l
  rts
save_state:
  lda #$4e48                              ; "HN"; "HM" is a save from before there were more than 256 flags
  sta MAGIC
  ldx #$01fe
@l: lda STATE,x
  sta f:SRAM,x
  lda MORE,x
  sta f:SRAM+$400,x
  dex
  dex
  bpl @l
  jsr checksum
  lda t0
  sta f:SRAM+$200
  jsr checksum2
  lda t0
  sta f:SRAM+$202
  rts
has_save:                                 ; carry set if the battery holds a good one
  lda f:SRAM+$1fe
  cmp #$4d48
  beq @old
  cmp #$4e48
  bne @no
  jsr checksum2
  lda t0
  cmp f:SRAM+$202
  bne @no
@old: jsr checksum
  lda t0
  cmp f:SRAM+$200
  bne @no
  sec
  rts
@no: clc
  rts
load_state:
  ldx #$01fe
@l: lda f:SRAM,x
  sta STATE,x
  lda f:SRAM+$400,x
  sta MORE,x
  dex
  dex
  bpl @l
  lda MAGIC
  cmp #$4d48
  bne @new
  ldx #$01fe                              ; none of these had happened yet
@z: stz MORE,x
  dex
  dex
  bpl @z
@new: rts

.include "fly.s"

dirx: .word 0, 0, .loword(-1), 1
diry: .word 1, .loword(-1), 0, 0
zero: .word 0

.segment "HEADER"
  .byte "HOLLOWLIGHT          "           ; 21 characters
  .byte $30, $02, $09, $03, $01, $00, $00 ; LoROM, battery RAM, size, 8 KB, North America
  .word $ffff, $0000
.segment "VECTORS"
  .addr irq, irq, irq, nmi, 0, irq        ; native: COP BRK ABORT NMI - IRQ
  .addr 0, 0, irq, 0, irq, irq, reset, irq ; 6502 mode: reset
