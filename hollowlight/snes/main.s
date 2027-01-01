; Hollowlight for the Super Nintendo: engine.
; Everything it shows comes from build/gen.inc, which build.py makes out of the web game's own data.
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

SCR = 1                                   ; bank of scripts, maps and font

; ---- buttons ----
BTN_A = $0080
BTN_B = $8000
BTN_START = $1000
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

; ---- low RAM ----
OAM    = $0200
; saved to the cartridge battery: $0600-$07FF
STATE  = $0600
FLAGS  = $0600
ITEMS  = $0700
GOLD   = $0780
W_MAP  = $0782
W_X    = $0784
W_Y    = $0786
W_FACE = $0788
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
TEXTRAM= $0A00                            ; numbers turned into text

TB     = $7E2000                          ; text canvas: columns of six 2bpp tiles
CELLS  = $7F0000                          ; 32x32: $80 solid, $40 counter, low bits event
MAP1   = $7F2000                          ; copy of the upper layer, so that chests can open
M3     = $7E4000                          ; tilemap of the text layer
SRAM   = $700000

.segment "SCRIPT"
.include "gen.inc"

.segment "CODE"
.a16
.i16
reset:
  sei
  clc
  xce
  rep #$38
  ldx #$1fff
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
  ; screen layout
  lda #$09
  sta $2105                               ; mode 1, text layer in front of everything
  lda #$03
  sta $2101                               ; 8x8 and 16x16 sprites at $6000
  lda #(>V_BG1) | 3
  sta $2107
  lda #(>V_BG2) | 3
  sta $2108
  lda #>V_BG3
  sta $2109
  stz $210b
  lda #V_TEXT >> 12
  sta $210c
  lda #$17
  sta $212c
  lda #$80
  sta bright
  ; text layer: border tiles and colours
  A16
  LONG_A boxtiles
  lda #boxtiles_len
  sta dlen
  lda #V_TEXT
  sta ddst
  jsr dma_vram
  A8
  stz $2121
  ldx #0
@p: lda f:textpal,x
  sta $2122
  inx
  cpx #16
  bne @p
  ; gradient behind the text, one HDMA channel for each of the two box blues
  lda #$03
  sta $4360
  sta $4370
  lda #$21
  sta $4361
  sta $4371
  ldx #.loword(grad1)
  stx $4362
  ldx #.loword(grad5)
  stx $4372
  lda #SCR
  sta $4364
  sta $4374
  lda #$81
  sta $4200
  A16
  cli
  jsr load_party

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
  jsr enter_where
  jsr fade_in

; ---- walking about ----
main:
  jsr wait_frame
  jsr hero_update
  jsr draw_scene
  lda A_MOVE
  bne main
  lda padn
  bit #BTN_A
  beq :+
  jsr interact
  bra main
: bit #BTN_START
  beq main
  jsr status
  bra main

; ---- interrupts ----
nmi:
  rep #$30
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
  lda camx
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
  ldx #$1801
  stx $4300
  ldx txlen
  beq @no_text
  stx $4305
  ldx txdst
  stx $2116
  ldx txsrc
  stx $4302
  lda #^TB
  sta $4304
  lda #1
  sta $420b
  ldx #0
  stx txlen
@no_text:
  lda m3flag
  beq @no_m3
  ldx #V_BG3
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
  pld
  plb
  ply
  plx
  pla
  rti
irq: rti

.a16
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
  lda #$c0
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
  asl
  tax
  lda f:maptable,x
  sta mptr
  tax
  lda f:$010000,x                         ; width and height in tiles
  and #$ff
  asl
  asl
  asl
  asl
  sta mw
  lda f:$010000+1,x
  and #$ff
  asl
  asl
  asl
  asl
  sta mh
  lda f:$010000+2,x
  sta dlen
  inx
  inx
  inx
  inx
  jsr far_src
  stz ddst
  jsr dma_vram
  jsr far_src
  lda #$2000
  sta dlen
  lda #.loword(MAP1)
  sta ddst
  lda #1
  sta t0
  phx
  jsr dma_wram
  jsr apply_patches
  LONG_A MAP1
  lda #V_BG1
  sta ddst
  jsr dma_vram
  plx
  jsr far_src
  lda #V_BG2
  sta ddst
  jsr dma_vram
  jsr far_src
  lda #224
  sta dlen
  lda #16
  sta ddst
  jsr dma_cgram
  jsr far_src
  lda #1024
  sta dlen
  lda #.loword(CELLS)
  sta ddst
  lda #1
  sta t0
  jsr dma_wram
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
  lda f:$010000+2,x                     ; X is at the event table pointer
  tax
  lda f:$010000,x
  and #$ff
  sta i1
  inx
  ldy #4*2
@npc: lda i1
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
@skip: iny
  iny
  txa
  clc
  adc #8
  tax
  bra @npc
@done: rts

; Chests that are already open swap a few tiles of the upper layer. mptr = map
apply_patches:
  ldx mptr
  lda f:$010000+23,x                    ; list of patches
  tax
@next: lda f:$010000,x
  beq @end
  phx
  tax
  lda f:$010000,x
  and #$ff
  tay
  lda FLAGS,y
  and #$ff
  beq @no
  jsr patch
@no: plx
  inx
  inx
  bra @next
@end: rts
patch:                                    ; X = one patch
  lda f:$010000+1,x
  beq @end
  sta t1
@l: lda f:$010000+5,x
  pha
  lda f:$010000+3,x
  txy
  tax
  pla
  sta f:MAP1,x
  tyx
  inx
  inx
  inx
  inx
  dec t1
  bne @l
@end: rts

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
  rts

; what is at tile nx,ny? A = its byte; outside the map everything is solid
cell_at:
  lda nx
  cmp #32
  bcs @out
  lda ny
  cmp #32
  bcs @out
  asl
  asl
  asl
  asl
  asl
  ora nx
  tax
  lda f:CELLS,x
  and #$ff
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
  sta speed
  lda pad
  bpl @keep                               ; B is the top bit
  lda #4
  sta speed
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
  lda arrived
  beq @not
  lda A_CX
  sta W_X
  sta nx
  lda A_CY
  sta W_Y
  sta ny
  jsr cell_at
  and #63
  beq @not
  jsr step_event
  bcc @not
  rts
@not:
  lda A_MOVE
  beq :+
  rts
: ldx #0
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
@stand:
  stz A_DIST
  stz A_DIST+2
  stz A_DIST+4
  stz A_DIST+6
  rts
@go: stx A_FACE
  stx W_FACE
  jsr ahead
  jsr cell_at
  bit #$80
  bne @stand
  jsr npc_at
  bcs @stand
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
  rts

; ---- events ---- A = number from the cell -> evp = its record
find_event:
  dec
  sta t0
  asl
  clc
  adc t0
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
  clc
  rts
@talk:
  jsr stand_still
  ldx evp
  lda f:$010000+1,x
  jsr run_script
  sec
  rts
@door:
  jsr stand_still
  jsr fade_out
  ldx evp
  lda f:$010000+1,x
  and #$ff
  sta W_MAP
  lda f:$010000+2,x
  and #$ff
  sta W_X
  lda f:$010000+3,x
  and #$ff
  sta W_Y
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
  jmp draw_scene

interact:
  jsr ahead
  jsr cell_at
  bit #$40                                ; shopkeepers serve across the counter
  beq @near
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
  and #$ff
  tay
  lda FLAGS,y
  and #$ff
  bne @none
  lda f:$010000+1,x
  pha
  lda f:$010000+4,x
  tax
  jsr patch
  lda #2
  sta m1flag
  jsr wait_frame
  jsr wait_frame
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
  stz oamp
  stz i0
@draw: ldx i0
  cpx i1
  bcs @out
  lda ORDER,x
  tax
  jsr draw_actor
  inc i0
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
put_sprite:
  ldy oamp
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
  lda #2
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
  sta t0
  asl
  clc
  adc t0
  asl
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
  A8
  lda gs+1
  ora f:TB+3,x
  sta f:TB+3,x
  lda gs+1
  eor #$ff
  and f:TB+2,x
  sta f:TB+2,x
  lda gs
  ora f:TB+96+3,x
  sta f:TB+96+3,x
  lda gs
  eor #$ff
  and f:TB+96+2,x
  sta f:TB+96+2,x
  lda gm+1
  ora f:TB,x
  sta f:TB,x
  lda gm+1
  ora f:TB+1,x
  sta f:TB+1,x
  lda gm
  ora f:TB+96,x
  sta f:TB+96,x
  lda gm
  ora f:TB+96+1,x
  sta f:TB+96+1,x
  A16
  inc gp
  inc t1
  inc t1
  dec rows
  bne @row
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
  lda #SCR
  sta textb
  lda namep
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
  lda #SCR
  sta sp_+2
  sta textb
  stz result
next_op:
  jsr getb
  asl
  tax
  jmp (ops,x)
ops: .addr op_end, op_text, op_goto, op_branch, op_choice, op_set, op_gold, op_item, op_rest, op_save, op_result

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
  jsr getb
  tax
  jsr getb
  A8
  sta FLAGS,x
  A16
  bra next_op
op_gold:
  jsr getw
  clc
  adc GOLD
  sta GOLD
  bra next_op
op_item:
  jsr getb
  tax
  jsr getb
  A8
  clc
  adc ITEMS,x
  sta ITEMS,x
  A16
  bra next_op
op_rest:
  jsr close_box
  jsr fade_out
  ldy #50
: phy
  jsr wait_frame
  ply
  dey
  bne :-
  lda #0
  sta bright
  jsr fade_in
  jmp next_op
op_save:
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
  lda #SCR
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
  jsr @byte
  tax
  lda FLAGS,x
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
@e: rts
; sum over the saved half kilobyte -> t0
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
save_state:
  lda #$4c48                              ; "HL"
  sta MAGIC
  ldx #$01fe
@l: lda STATE,x
  sta f:SRAM,x
  dex
  dex
  bpl @l
  jsr checksum
  lda t0
  sta f:SRAM+$200
  rts
has_save:                                 ; carry set if the battery holds a good one
  lda f:SRAM+$1fe
  cmp #$4c48
  bne @no
  jsr checksum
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
  dex
  dex
  bpl @l
  rts

; ---- Start: what is in the purse ----
status:
  jsr stand_still
  A8
  ldx #0
@c: lda f:goldtext,x
  sta TEXTRAM,x
  beq @n
  inx
  bra @c
@n: A16
  ; decimal, without leading zeros
  lda GOLD
  sta t0
  stz t2
  ldy #0
@d: stz t1
@s: lda t0
  cmp tens,y
  bcc @digit
  sbc tens,y
  sta t0
  inc t1
  bra @s
@digit:
  lda t1
  ora t2
  bne @show
  cpy #8
  bne @skip
@show: inc t2
  lda t1
  clc
  adc #'0'
  A8
  sta TEXTRAM,x
  A16
  inx
@skip: iny
  iny
  cpy #10
  bne @d
  ldy #0
  A8
@t: lda savetext,y
  sta TEXTRAM,x
  beq @go
  inx
  iny
  bra @t
@go: A16
  stz namep
  lda #$7e
  sta textb
  lda #TEXTRAM
  jsr show_text
  jmp close_box

tens: .word 10000, 1000, 100, 10, 1
goldtext: .byte "Gold: ", 0
savetext: .byte 1, "To save, sign the book by the", 1, "small blue lamp in the square.", 0
dirx: .word 0, 0, .loword(-1), 1
diry: .word 1, .loword(-1), 0, 0
textpal: .word $0000, $58a9, $18c3, $7fff, $0000, $58a9, $18c3, $337e
zero: .word 0

.segment "HEADER"
  .byte "HOLLOWLIGHT          "           ; 21 characters
  .byte $20, $02, $09, $03, $01, $00, $00 ; LoROM, battery RAM, size, 8 KB, North America
  .word $ffff, $0000
.segment "VECTORS"
  .addr irq, irq, irq, nmi, 0, irq        ; native: COP BRK ABORT NMI - IRQ
  .addr 0, 0, irq, 0, irq, irq, reset, irq ; 6502 mode: reset
