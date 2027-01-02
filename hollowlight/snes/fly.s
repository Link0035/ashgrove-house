; The airship: boarding, flying over the whole world in mode 7, landing. Included by main.s.
; The ground is 128x128 squares of 8 pixels that follow the ship; what comes into view is fetched a row and a column at a time.
; Every line of the ground has its own size, and every direction its own table of sizes and turns in the cartridge, which the HDMA reads by itself.

FLY    = $0BFC                            ; 1 while mode 7 is on the screen
AIR_X  = $07F0                            ; saved: where the ship is moored, 0 = at Emberholt, and the way she faces
AIR_Y  = $07F2
AIR_D  = $07F4
; only needed in the air, where C keeps its variables otherwise
PXF    = $0E00                            ; the ship, in pixels of the ground: fraction and whole
PX     = $0E02
PYF    = $0E04
PY     = $0E06
SPD    = $0E08                            ; 64ths of a pixel each frame, below zero backwards
HIGH_  = $0E0A                            ; height: 256 = cruising
GOAL   = $0E0C
DOWN   = $0E0E                            ; landing: 1, and where
DNX    = $0E10
DNY    = $0E12
BANK_  = $0E14
NOTE   = $0E16                            ; which one (64 pixels each), and how long
NOTET  = $0E18
WCX    = $0E1A                            ; the middle of the squares that are in video memory
WCY    = $0E1C
COLON  = $0E1E                            ; a column, a row is waiting, and where it goes
COLAT  = $0E20
ROWON  = $0E22
ROWAT  = $0E24
M7X    = $0E26                            ; for the next picture
M7Y    = $0E28
SKYX   = $0E2A
NOTEY  = $0E2C
TABS   = $0E30                            ; four tables: address, bank
BUFN   = $0E40
STEPX  = $0E42
STEPY  = $0E44
DIRN   = $0E46
COLB   = $0E80                            ; 128 bytes each
ROWB   = $0F00
TABBUF = $7E8000                          ; tables made by hand while the ship rises or sinks: two sets of three
TABLEN = 334
LOW_   = 77                               ; the height at which she starts and lands

; ---- moored ----
; nx,ny: is the ship there? carry set if so
ship_at:
  lda FLAGS+F_SHIP
  and #$ff
  beq @no
  jsr moored
  lda t0
  cmp nx
  bne @no
  lda t1
  cmp ny
  bne @no
  sec
  rts
@no: clc
  rts
moored:                                   ; -> t0, t1
  lda AIR_X
  ora AIR_Y
  beq @home
  lda AIR_X
  sta t0
  lda AIR_Y
  sta t1
  rts
@home:
  lda #MOOR_X
  sta t0
  lda #MOOR_Y
  sta t1
  rts
; the ship beside the party, as nine sprites
draw_moored:
  lda FLAGS+F_SHIP
  and #$ff
  bne :+
  rts
: jsr moored
  lda t0
  asl
  asl
  asl
  asl
  sec
  sbc camx
  sec
  sbc #16
  sta sx
  lda t1
  asl
  asl
  asl
  asl
  sec
  sbc camy
  sec
  sbc #32+1
  sta sy
  lda #400 + $2000 + (5 << 9)
  sta attr
  lda #2
  sta sprsz
  lda #3
  sta rows
@r: lda sx
  pha
  ldx #3
@c: phx
  jsr put_sprite
  plx
  lda sx
  clc
  adc #16
  sta sx
  inc attr
  inc attr
  dex
  bne @c
  pla
  sta sx
  lda sy
  clc
  adc #16
  sta sy
  lda attr
  clc
  adc #32-6
  sta attr
  dec rows
  bne @r
  rts
; her picture takes the place of the small things that only menus and fights need
load_moored:
  LONG_A side_obj
  jsr unpack_
  lda #side_obj_len
  sta dlen
  lda #V_OBJ + 400*16
  sta ddst
  jsr dma_vram
  LONG_A side_pal
  lda #32
  sta dlen
  lda #128+80
  sta ddst
  jmp dma_cgram

; ---- going up ---- from the ground, beside the ship
board:
  SOUND SND_confirm
  jsr stand_still
  jsr fade_out
  jsr moored
  lda t0
  sta W_X
  lda t1
  sta W_Y
  stz AIR_D
  lda #2
  sta RIDE
  jsr fly
  jmp fade_in
; the screen is dark, RIDE is 2, and the ship is over W_X,W_Y. Comes back dark with the party on the ground
fly:
  stz SPD
  stz DOWN
  stz BANK_
  stz NOTE
  stz NOTET
  lda #LOW_
  sta HIGH_
  lda #64
  sta NOTE
  lda #240
  sta NOTET
  bra fly_on
fly_again:                                ; after the menu: already high up
  stz SPD
  stz DOWN
  stz BANK_
  stz NOTE
  stz NOTET
  lda #256
  sta HIGH_
fly_on:
  lda #256
  sta GOAL
  stz PXF
  stz PYF
  lda W_X
  asl
  asl
  asl
  ora #4
  sta PX
  lda W_Y
  asl
  asl
  asl
  ora #4
  sta PY
  lda AIR_D
  and #$ff
  sta DIRN
  stz COLON
  stz ROWON
  stz BUFN
  stz AN_LEN
  lda #SONG_flight
  sta SONG
  jsr air_video
  jsr air_tables
  jsr air_numbers
  lda HIGH_
  cmp #256
  beq :+
  SOUND SND_takeoff
: lda #1
  sta FLY
  lda #$7e
  sta hdon
  jsr air_draw
  jsr fade_up
air_loop:
  jsr wait_frame
  lda DOWN
  bne @sink
  lda padn
  bit #BTN_START|BTN_X|BTN_SELECT
  beq :+
  jmp air_menu
: bit #BTN_A
  beq :+
  jsr air_land
: jsr air_steer
  bra @go
@sink:
  lda HIGH_
  cmp #LOW_+1
  bcc air_down
@go: lda HIGH_                              ; rising or sinking, four steps a frame
  cmp GOAL
  beq @level
  bcs :+
  adc #3
  cmp GOAL
  bcc @h
  lda GOAL
  bra @h
: sbc #3
  cmp GOAL
  bcs @h
  lda GOAL
@h: sta HIGH_
@level:
  jsr air_move
  jsr air_stream
  jsr air_tables
  jsr air_numbers
  jsr air_draw
  bra air_loop

; on the ground again
air_down:
  jsr air_close
  lda DNX
  sta AIR_X
  lda DNY
  sta AIR_Y
  stz AIR_D
  stz RIDE
  lda STEPX
  sta W_X
  lda STEPY
  sta W_Y
  lda #1                                  ; facing the ship
  ldx STEPY
  cpx AIR_Y
  beq :+
  bcs @f
  dec
  bra @f
: lda #2
  ldx STEPX
  cpx AIR_X
  bcs @f
  inc
@f: sta W_FACE
  lda #0
  jsr set_video
  jsr load_party
  jmp enter_where
air_close:                                ; dark, and the picture back to what the rest of the game expects
  jsr fade_out
  stz FLY
  A8
  stz $2131
  A16
  LONG_A uitiles
  lda #4096
  sta dlen
  lda #V_OBJ + 384*16
  sta ddst
  jmp dma_vram
; the menu, from up here
air_menu:
  pha
  SOUND SND_confirm
  lda PX
  lsr
  lsr
  lsr
  sta W_X
  lda PY
  lsr
  lsr
  lsr
  sta W_Y
  lda DIRN
  sta AIR_D
  jsr air_close
  pla
  bit #BTN_SELECT
  beq :+
  lda #3
  bra :++
: lda #1
: sta arg
  jsr load_party
  lda #$ffff                              ; one may save up here
  sta BT+13
  lda #1
  jsr set_video
  lda #4
  jsr call_c
  jmp fly_again

; A: down, if there is open ground with more of it beside
air_land:
  lda PX
  lsr
  lsr
  lsr
  sta nx
  lda PY
  lsr
  lsr
  lsr
  sta ny
  lda nx
  ldx ny
  jsr region_of
  jsr cell_at
  cmp #0
  bne @no
  lda nx
  sta DNX
  lda ny
  sta DNY
  ldx #0                                  ; below, above, left, right
@d: phx
  lda DNX
  clc
  adc f:dirx,x
  sta nx
  lda DNY
  clc
  adc f:diry,x
  sta ny
  jsr cell_at
  plx
  cmp #0
  beq @yes
  inx
  inx
  cpx #8
  bne @d
@no: lda #128
  sta NOTE
  lda #80
  sta NOTET
  SOUND SND_deny
  rts
@yes: lda nx
  sta STEPX
  lda ny
  sta STEPY
  lda #1
  sta DOWN
  lda #LOW_
  sta GOAL
  stz SPD
  stz BANK_
  stz NOTET
  SOUND SND_land
  rts

; the pad: left and right turn, up flies, B flies faster, down goes back
air_steer:
  stz BANK_
  lda pad
  bit #BTN_LEFT
  beq :+
  dec DIRN
  dec BANK_
: lda pad
  bit #BTN_RIGHT
  beq :+
  inc DIRN
  inc BANK_
: lda DIRN
  and #$ff
  sta DIRN
  lda #0
  ldx pad
  pha
  txa
  bit #BTN_UP
  beq @noup
  pla
  lda #128
  ldx pad
  bpl @want                               ; B is the top bit
  lda #252
  bra @want
@noup: bit #BTN_DOWN
  beq @none
  pla
  lda #.loword(-64)
  bra @want
@none: pla
@want: sta t0                             ; 4 at a time toward it
  sec
  sbc SPD
  beq @r
  bmi :+
  lda SPD
  clc
  adc #4
  sta SPD
  rts
: lda SPD
  sec
  sbc #4
  sta SPD
@r: rts

; |speed| times |sine of X| -> t0 whole pixels, t1 fraction
air_part:
  A8
  lda f:sintab,x
  sta $4202
  A16
  lda SPD
  bpl :+
  eor #$ffff
  inc
: A8
  sta $4203
  nop
  nop
  nop
  nop
  A16
  stz t0
  lda $4216                               ; 14 bits of fraction
  asl
  rol t0
  asl
  rol t0
  sta t1
  rts
air_move:
  lda SPD
  bne :+
  rts
: ldx DIRN                                ; sideways: sine
  jsr air_part
  lda DIRN
  xba
  eor SPD                                 ; on the left half, or backwards, but not both
  bmi @left
  lda PXF
  clc
  adc t1
  sta PXF
  lda PX
  adc t0
  bra @x
@left: lda PXF
  sec
  sbc t1
  sta PXF
  lda PX
  sbc t0
@x: and #$0fff                            ; round the world
  sta PX
  lda DIRN                                ; up and down: cosine, and north is up
  clc
  adc #64
  and #$ff
  tax
  pha
  jsr air_part
  pla
  xba
  eor SPD
  bmi @south
  lda PYF
  sec
  sbc t1
  sta PYF
  lda PY
  sbc t0
  bpl @y
  clc
  adc #3072
  bra @y
@south: lda PYF
  clc
  adc t1
  sta PYF
  lda PY
  adc t0
  cmp #3072
  bcc @y
  sbc #3072
@y: sta PY
  rts

; ---- the ground ---- one column and one row at most
air_stream:
  lda PX
  lsr
  lsr
  lsr
  sec
  sbc WCX
  and #511
  beq @row
  cmp #256
  lda WCX
  bcs @west
  inc
  and #511
  sta WCX
  clc
  adc #63
  bra @col
@west: dec
  and #511
  sta WCX
  sec
  sbc #64
@col: and #511
  jsr fetch_col
  inc COLON
@row: lda PY
  lsr
  lsr
  lsr
  sec
  sbc WCY
  beq @r
  bpl :+
  clc
  adc #384
: cmp #192
  lda WCY
  bcs @north
  inc
  cmp #384
  bcc :+
  lda #0
: sta WCY
  clc
  adc #63
  bra @line
@north: dec
  bpl :+
  lda #383
: sta WCY
  sec
  sbc #64
@line: jsr round_y
  jsr fetch_row
  inc ROWON
@r: rts
round_y:                                  ; A = a row that may be just outside
  bpl :+
  clc
  adc #384
  rts
: cmp #384
  bcc :+
  sbc #384
: rts
; lx,ly -> cp_ = the piece of 16x16 squares it is in
air_chunk:
  lda ly
  and #$1f0
  asl
  asl
  sta cp_
  lda lx
  lsr
  lsr
  lsr
  and #$3e
  ora cp_
  tax
  lda f:M7_TABLE,x
  pha
  and #$7f
  xba
  ora #$8000
  sta cp_
  pla
  asl
  xba
  and #$ff
  clc
  adc #^M7_BYTES
  sta cp_+2
  rts
fetch_col:                                ; A = column of the world
  sta lx
  and #127
  sta COLAT
  lda WCY
  sec
  sbc #64
  jsr round_y
  sta ly
  lda #128
  sta rows
@piece: jsr air_chunk
@l: lda ly
  and #15
  asl
  asl
  asl
  asl
  sta t2
  lda lx
  and #15
  ora t2
  tay
  lda ly
  and #127
  tax
  A8
  lda [cp_],y
  sta COLB,x
  A16
  dec rows
  beq @r
  inc ly
  lda ly
  and #15
  bne @l
  lda ly
  cmp #384
  bcc @piece
  stz ly
  bra @piece
@r: rts
fetch_row:                                ; A = row of the world
  sta ly
  and #127
  xba
  lsr
  sta ROWAT
  lda WCX
  sec
  sbc #64
  and #511
  sta lx
  lda #128
  sta rows
@piece: jsr air_chunk
@l: lda ly
  and #15
  asl
  asl
  asl
  asl
  sta t2
  lda lx
  and #15
  ora t2
  tay
  lda lx
  and #127
  tax
  A8
  lda [cp_],y
  sta ROWB,x
  A16
  dec rows
  beq @r
  inc lx
  lda lx
  and #15
  bne @l
  lda lx
  and #511
  sta lx
  bra @piece
@r: rts
send_col:
  A8
  lda #$02                                ; down the map: 128 words further each time, only the low bytes
  sta $2115
  A16
  lda COLAT
  sta $2116
  lda #COLB
  bra send_line
send_row:
  A8
  stz $2115
  A16
  lda ROWAT
  sta $2116
  lda #ROWB
send_line:
  sta $4302
  lda #$1800
  sta $4300
  lda #128
  sta $4305
  A8
  stz $4304
  lda #1
  sta $420b
  A16
  rts

; ---- the tables of this direction ----
; A and D are the cosine, B the sine the other way round, C the sine
air_tables:
  lda HIGH_
  cmp #256
  bne @make
  lda DIRN
  ldx #0
  jsr @rom
  lda DIRN
  clc
  adc #64
  ldx #4
  jsr @rom
  lda DIRN
  sec
  sbc #64
  ldx #8
@rom: and #$ff
  sta t0
  asl
  adc t0
  phx
  tax
  lda f:costab,x
  sta t0
  lda f:costab+2,x
  and #$ff
  plx
  sta TABS+2,x
  lda t0
  sta TABS,x
  rts
@make:                                    ; rising: everything times the height
  lda BUFN
  eor #1
  sta BUFN
  beq :+
  lda #TABLEN*3
: clc
  adc #.loword(TABBUF)
  sta t2
  lda DIRN
  ldx #0
  jsr @low
  lda DIRN
  clc
  adc #64
  ldx #4
  jsr @low
  lda t2                                  ; C is B the other way round
  sta TABS+8
  lda #^TABBUF
  sta TABS+10
  lda TABS+4
  sta dsrc
  lda #^TABBUF
  sta dsrc+2
  lda t2
  sta ddst
  ldy #0                                  ; the three counts and the end, then the numbers
  lda [dsrc],y
  sta [ddst],y
  ldy #2
  lda [dsrc],y
  sta [ddst],y
  ldy #4+254
  lda [dsrc],y
  sta [ddst],y
  ldy #TABLEN-2
  lda [dsrc],y
  sta [ddst],y
  ldy #4
  ldx #127
  jsr @turn
  iny
  ldx #37
@turn: lda #0
  sec
  sbc [dsrc],y
  sta [ddst],y
  iny
  iny
  dex
  bne @turn
  rts
@low: and #$ff
  sta t0
  asl
  adc t0
  phx
  tax
  lda f:costab,x
  sta dsrc
  lda f:costab+2,x
  and #$ff
  sta dsrc+2
  plx
  lda t2
  sta TABS,x
  sta ddst
  lda #^TABBUF
  sta TABS+2,x
  sta ddst+2
  A8
  lda HIGH_
  sta $4202
  A16
  ldy #0
  A8
  lda [dsrc],y                            ; the first line and its two bytes of nothing
  sta [ddst],y
  iny
  A16
  lda #0
  sta [ddst],y
  iny
  iny
  lda #127
  jsr @part
  lda #37
  jsr @part
  A8
  lda #0
  sta [ddst],y
  A16
  lda t2
  clc
  adc #TABLEN
  sta t2
  rts
@part: sta rows
  A8
  lda [dsrc],y
  sta [ddst],y
  A16
  iny
@w: lda [dsrc],y
  sta t3
  bpl :+
  eor #$ffff
  inc
: A8
  sta $4203
  xba
  sta t0                                  ; (eight steps until the product is there)
  nop
  nop
  lda $4217
  xba
  lda t0
  beq @small
  sta $4203
  xba
  A16
  and #$ff
  nop
  clc
  adc $4216
  bra @sign
  .a8
@small: xba
  A16
  and #$ff
@sign:
  bit t3
  bpl :+
  eor #$ffff
  inc
: sta [ddst],y
  iny
  iny
  dec rows
  bne @w
  rts

; what the blank will write
air_numbers:
  lda PX
  and #1023
  sta M7X
  lda PY
  and #1023
  sta M7Y
  lda DIRN
  asl
  asl
  sta SKYX
  lda NOTET
  beq @n
  dec NOTET
  lda NOTE
@n: sta NOTEY
  rts
; in the blank, instead of everything the rest of the game does there
air_nmi:
  A8
  lda M7X
  sta $211f
  lda M7X+1
  sta $211f
  lda M7Y
  sta $2120
  lda M7Y+1
  sta $2120
  A16
  lda M7X
  sec
  sbc #128
  A8
  sta $210d
  xba
  sta $210d
  A16
  lda M7Y
  sec
  sbc #SHIP_LINE
  A8
  sta $210e
  xba
  sta $210e
  lda SKYX
  sta $210f
  lda SKYX+1
  sta $210f
  lda #$ff
  sta $2110
  sta $2110
  stz $2111
  stz $2111
  lda NOTEY
  sta $2112
  lda NOTEY+1
  sta $2112
  A16
  lda TABS                                ; A and D share one table
  sta $4312
  sta $4342
  lda TABS+4
  sta $4322
  lda TABS+8
  sta $4332
  A8
  lda TABS+2
  sta $4314
  sta $4344
  lda TABS+6
  sta $4324
  lda TABS+10
  sta $4334
  A16
  lda COLON
  beq :+
  jsr send_col
  stz COLON
: lda ROWON
  beq :+
  jsr send_row
  stz ROWON
: A8
  lda #$80
  sta $2115
  A16
  rts

; ---- the picture ---- the screen is dark
.macro UNPACK_TO src, len, to
  LONG_A src
  jsr unpack_
  lda #len
  sta dlen
  lda #to
  sta ddst
  jsr dma_vram
.endmacro
air_video:
  jsr hide_sprites
  UNPACK_TO fly_sky, fly_sky_len, $4000
  UNPACK_TO fly_note, fly_note_len, $5000
  UNPACK_TO fly_smap, 2048, $5800
  UNPACK_TO fly_nmap, 2048, $5c00
  UNPACK_TO fly_obj, fly_obj_len, V_OBJ
  A16
  lda #$4c00                              ; an empty map for the layer that has nothing to show in the sky
  sta $2116
  ldx #$400
: stz $2118
  dex
  bne :-
  LONG_A fly_m7
  jsr unpack_
  LONG_A $7E8000                          ; the pieces of ground live in the high bytes
  lda #fly_m7_len
  sta dlen
  stz ddst
  lda ddst
  sta $2116
  lda #$1900
  jsr dma_go
  LONG_A fly_cg
  lda #fly_cg_len
  sta dlen
  stz ddst
  jsr dma_cgram
  ; all 128 columns
  lda PY
  lsr
  lsr
  lsr
  sta WCY
  lda PX
  lsr
  lsr
  lsr
  sta WCX
  sec
  sbc #64
  sta t3
  lda #128
  sta lk
@l: lda t3
  and #511
  jsr fetch_col
  jsr send_col
  inc t3
  dec lk
  bne @l
  ; registers
  A8
  lda #$80
  sta $2115
  lda #$4c
  sta $2107
  lda #$58
  sta $2108
  lda #$5c
  sta $2109
  lda #$44
  sta $210b
  lda #$05
  sta $210c
  lda #$17
  sta $212c
  stz $211a
  stz $2130
  lda #$01                                ; the haze is added to the ground
  sta $2131
  lda #$e0
  sta $2132
  ; channels 1-4 the matrix, 5 the mode, 6 the haze
  lda #$02
  sta $4310
  sta $4320
  sta $4330
  sta $4340
  sta $4360
  stz $4350
  lda #$1b
  sta $4311
  lda #$1c
  sta $4321
  lda #$1d
  sta $4331
  lda #$1e
  sta $4341
  lda #$05
  sta $4351
  lda #$32
  sta $4361
  lda #^modetab
  sta $4354
  lda #^hazetab
  sta $4364
  A16
  lda #.loword(modetab)
  sta $4352
  lda #.loword(hazetab)
  sta $4362
  rts

; ---- sprites ----
; A = piece (16x16), sx, sy, attr = palette and priority
air_piece:
  pha
  and #7
  asl
  sta t0
  pla
  and #$f8
  asl
  asl
  ora t0                                  ; (piece / 8) * 32 + (piece % 8) * 2
  pha
  lda attr
  tax
  ora 1,s
  sta attr
  phx
  jsr put_sprite
  plx
  stx attr
  pla
  rts
air_draw:
  jsr hide_sprites
  lda #2
  sta sprsz
  ; where we are, on the small map
  lda #$3000 + (2 << 9)
  sta attr
  lda PX
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  clc
  adc #180-2
  sta sx
  lda PY
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  clc
  adc #168-3
  sta sy
  lda frame
  and #16
  beq :+
  lda #1
: clc
  adc #77
  jsr air_piece
  lda #3
  sta rows
  ; the map
  lda #$2000 + (1 << 9)
  sta attr
  lda #167
  sta sy
  lda #60
  sta i0
@mr: lda #180
  sta sx
@mc: lda i0
  jsr air_piece
  inc i0
  lda sx
  clc
  adc #16
  sta sx
  cmp #244
  bne @mc
  lda sy
  clc
  adc #16
  sta sy
  cmp #215
  bne @mr
  ; the ship
  lda #$3000
  sta attr
  lda HIGH_                               ; 26 pixels above her line when she flies
  sta t0
  asl
  adc t0
  asl
  asl
  asl
  adc t0
  adc t0                                  ; times 26
  xba
  and #$ff
  sta t1
  lda frame
  lsr
  lsr
  lsr
  lsr
  and #3
  cmp #3
  bne :+
  lda #1
: clc
  adc #SHIP_LINE-56
  sec
  sbc t1
  sta sy
  lda BANK_
  inc
  asl
  asl
  sta t0
  asl
  asl
  adc t0                                  ; 20 pieces each
  sta i0
@sr: lda #88
  sta sx
@sc: lda i0
  jsr air_piece
  inc i0
  lda sx
  clc
  adc #16
  sta sx
  cmp #168
  bne @sc
  lda sy
  clc
  adc #16
  sta sy
  lda i0
  sec
  sbc #20
  beq @shadow
  cmp #20
  beq @shadow
  cmp #40
  beq @shadow
  bra @sr
@shadow:
  lda #$2000 + (2 << 9)
  sta attr
  lda #SHIP_LINE
  sta sy
  lda #88
  sta sx
  lda #72
  sta i0
@sh: lda i0
  jsr air_piece
  inc i0
  lda sx
  clc
  adc #16
  sta sx
  cmp #168
  bne @sh
  rts
