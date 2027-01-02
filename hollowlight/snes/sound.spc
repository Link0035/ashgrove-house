; Hollowlight's sound driver: runs on the SNES sound processor, 250 times a second.
; Voices 0-5 play the song, 6 and 7 the effects. The console writes the song number to port 1 (0 = silence)
; and an effect number to port 0, with the top bit flipped each time. sound.py makes the tables.
acc = $00               ; time towards the next sixteenth
tempo = $02
near = $04              ; from here on (high byte) the next sixteenth is close: notes that end are let go
pre = $05
nv = $06
vibmin = $07
song = $08
lastfx = $09
ticks = $0a
kon = $0b
kof = $0c
non = $0d
flg = $0e
warm = $0f
hp = $10
vd = $12
z = $13
w = $14
len = $15
sgn = $16
left = $20
flags = $26
srl = $2c
srh = $32
ptl = $38
pth = $3e
lpl = $44
lph = $4a
pl = $50
ph = $56
age = $5c
phase = $62
vb = $68
fxon = $70
fpl = $72
fph = $74
fwait = $76
fdur = $78
fvl = $7a
fvh = $7c
fdl = $7e
fdh = $80
fns = $82

start:
  clrp
  di
  mov x, #$ff
  mov sp, x
  mov $f1, #$30
  mov a, #0
  mov x, #$ef
@c: mov $00+x, a
  dec x
  bne @c
  mov acc, a
  mov $f2, #$6c         ; quiet, and no echo until its memory is clean
  mov $f3, #$60
  mov y, #0
@d: mov a, !setup+y
  cmp a, #$ff
  beq @e
  mov $f2, a
  mov a, !setup+1+y
  mov $f3, a
  inc y
  inc y
  bra @d
@e: mov hp, #0
  mov hp+1, #ECHO
  mov y, #0
  mov a, #0
@f: mov [hp]+y, a
  inc y
  bne @f
  inc hp+1
  bne @f
  mov flg, #$20
  mov warm, #80
  mov kof, #$ff
  mov $fa, #32          ; 8000 / 32 = 250 ticks a second
  mov $f1, #$01
main:
  mov a, $fd
  beq main
  mov ticks, a
@l: call !tick
  dbnz ticks, @l
  bra main

tick:
  mov kon, #0
  mov a, $f5
  cmp a, $f5
  bne @s
  cmp a, song
  beq @s
  cmp a, #NSONGS+1
  bcs @s
  mov song, a
  call !startsong
@s: mov a, $f4
  cmp a, $f4
  bne @x
  cmp a, lastfx
  beq @x
  mov lastfx, a
  and a, #$7f
  beq @x
  cmp a, #NFX+1
  bcs @x
  call !startfx
@x: mov a, song
  beq @q
  call !music
@q: call !effects
  mov a, warm
  beq @w
  dec warm
  bne @w
  and flg, #$1f
@w: mov $f2, #$6c
  mov $f3, flg
  mov $f2, #$3d
  mov $f3, non
  mov $f2, #$5c
  mov $f3, kof
  mov a, kon
  beq @r
  mov $f2, #$4c
  mov $f3, a
@r: ret

startsong:
  or kof, #$3f
  mov nv, #0
  mov a, song
  bne @go
  ret
@go: dec a
  asl a
  mov y, a
  mov a, !songtab+y
  mov hp, a
  mov a, !songtab+1+y
  mov hp+1, a
  mov y, #0
  mov a, [hp]+y
  mov tempo, a
  inc y
  mov a, [hp]+y
  mov tempo+1, a
  inc y
  mov a, [hp]+y
  mov near, a
  inc y
  mov a, [hp]+y
  mov vibmin, a
  inc y
  mov a, [hp]+y
  mov nv, a
  inc y
  mov acc+1, #$c0
  mov pre, #0
  mov x, #0
@v: mov a, x
  xcn a
  mov vd, a
  or a, #4              ; sample
  mov $f2, a
  mov a, [hp]+y
  inc y
  mov $f3, a
  inc $f2               ; envelope, first half
  mov a, [hp]+y
  inc y
  mov $f3, a
  mov $f2, vd           ; left and right
  mov a, [hp]+y
  inc y
  mov $f3, a
  inc $f2
  mov a, [hp]+y
  inc y
  mov $f3, a
  mov a, [hp]+y
  inc y
  mov flags+x, a
  mov a, [hp]+y
  inc y
  mov srl+x, a
  mov a, [hp]+y
  inc y
  mov srh+x, a
  mov a, [hp]+y
  inc y
  mov ptl+x, a
  mov a, [hp]+y
  inc y
  mov pth+x, a
  mov a, [hp]+y
  inc y
  mov lpl+x, a
  mov a, [hp]+y
  inc y
  mov lph+x, a
  mov a, #1
  mov left+x, a
  mov a, #0
  mov vb+x, a
  inc x
  cmp x, nv
  bne @v
  ret

music:
  clrc
  mov a, acc
  adc a, tempo
  mov acc, a
  mov a, acc+1
  adc a, tempo+1
  mov acc+1, a
  bcs @step
  mov a, pre
  bne @vib
  mov a, acc+1
  cmp a, near
  bcc @vib
  inc pre
  mov x, #0
@k: mov a, left+x
  cmp a, #1
  bne @k2
  mov a, !bits+x
  or a, kof
  mov kof, a
@k2: inc x
  cmp x, nv
  bne @k
  bra @vib
@step:
  mov pre, #0
  mov x, #0
@n: dec left+x
  bne @n2
  call !note
@n2: inc x
  cmp x, nv
  bne @n
@vib:
  mov x, #0
@v: mov a, vb+x
  beq @v2
  mov a, age+x
  cmp a, #38
  bcs @go
  inc age+x
  bra @v2
@go: clrc
  mov a, phase+x
  adc a, #6             ; six times a second
  mov phase+x, a
  mov sgn, a
  lsr a
  lsr a
  and a, #31
  mov y, a
  mov a, !sine+y
  mov y, ph+x
  mul ya
  mov z, y
  mov a, sgn
  bmi @minus
  clrc
  mov a, pl+x
  adc a, z
  mov w, a
  mov a, ph+x
  adc a, #0
  bra @put
@minus: setc
  mov a, pl+x
  sbc a, z
  mov w, a
  mov a, ph+x
  sbc a, #0
@put: mov z, a
  mov a, x
  xcn a
  or a, #2
  mov $f2, a
  mov $f3, w
  inc $f2
  mov $f3, z
@v2: inc x
  cmp x, nv
  bne @v
  ret

; the next note of voice x: two bytes, pitch (0 = rest, $ff = back to the loop) and length in sixteenths
note:
  mov a, ptl+x
  mov hp, a
  mov a, pth+x
  mov hp+1, a
  mov y, #0
  mov a, [hp]+y
  cmp a, #$ff
  bne @ok
  mov a, lpl+x
  mov hp, a
  mov a, lph+x
  mov hp+1, a
  mov a, [hp]+y
@ok: mov z, a
  inc y
  mov a, [hp]+y
  mov left+x, a
  mov len, a
  clrc
  mov a, hp
  adc a, #2
  mov ptl+x, a
  mov a, hp+1
  adc a, #0
  mov pth+x, a
  mov a, #0
  mov age+x, a
  mov phase+x, a
  mov vb+x, a
  mov a, z
  bne @play
  ret
@play:
  mov a, !bits+x
  or a, kon
  mov kon, a
  mov a, !bits+x
  eor a, #$ff
  and a, kof
  mov kof, a
  mov a, x
  xcn a
  mov vd, a
  mov a, flags+x
  bpl @tone
  mov a, z              ; drums: eight bytes each, straight to the voice's registers
  dec a
  asl a
  asl a
  asl a
  mov y, a
  mov $f2, vd
@d: mov a, !drumtab+y
  mov $f3, a
  inc y
  inc $f2
  mov a, $f2
  and a, #7
  bne @d
  ret
@tone:
  and a, #4
  beq @nv
  mov a, len
  cmp a, vibmin
  bcc @nv
  mov vb+x, a
@nv: mov a, z
  dec a
  asl a
  mov y, a
  mov a, !pitches+y
  mov pl+x, a
  mov a, !pitches+1+y
  mov ph+x, a
  mov a, flags+x        ; two voices on one tune are a little apart
  and a, #1
  beq @n1
  clrc
  mov a, pl+x
  adc a, ph+x
  mov pl+x, a
  bcc @n1
  inc ph+x
@n1: mov a, flags+x
  and a, #2
  beq @n2
  setc
  mov a, pl+x
  sbc a, ph+x
  mov pl+x, a
  bcs @n2
  dec ph+x
@n2: mov a, vd
  or a, #2
  mov $f2, a
  mov a, pl+x
  mov $f3, a
  inc $f2
  mov a, ph+x
  mov $f3, a
  mov a, srl+x
  mov hp, a
  mov a, srh+x
  mov hp+1, a
  mov y, len
  mov a, vd
  or a, #6
  mov $f2, a
  mov a, [hp]+y
  mov $f3, a
  ret

; ---- effects ---- a = number
startfx:
  cmp a, #1             ; the ticking of letters never cuts anything off
  bne @go
  mov a, fxon
  or a, fxon+1
  or a, fdur
  or a, fdur+1
  beq @one
  ret
@one: mov a, #1
@go: dec a
  asl a
  asl a
  mov y, a
  mov x, #0
@v: mov a, !fxtab+y
  mov fpl+x, a
  inc y
  mov a, !fxtab+y
  mov fph+x, a
  mov fxon+x, a
  inc y
  mov a, fph+x
  beq @no
  push y
  call !nextwait
  pop y
@no: inc x
  cmp x, #2
  bne @v
  ret
nextwait:
  mov a, fpl+x
  mov hp, a
  mov a, fph+x
  mov hp+1, a
  mov y, #0
  mov a, [hp]+y
  cmp a, #$ff
  bne @w
  mov a, #0
  mov fxon+x, a
  ret
@w: mov fwait+x, a
  ret

effects:
  mov x, #0
@v: mov a, fxon+x
  beq @sweep
  dec fwait+x
  bne @sweep
  call !play
  bra @next
@sweep:
  mov a, fdur+x
  beq @next
  dec fdur+x
  clrc
  mov a, fvl+x
  adc a, fdl+x
  mov fvl+x, a
  mov a, fvh+x
  adc a, fdh+x
  mov fvh+x, a
  call !show
@next: inc x
  cmp x, #2
  bne @v
  ret
; pitch of voice 6+x, or the colour of the noise
show:
  mov a, fns+x
  beq @tone
  mov a, fvh+x
  and a, #$1f
  mov z, a
  mov a, flg
  and a, #$e0
  or a, z
  mov flg, a
  ret
@tone: mov a, x
  clrc
  adc a, #6
  xcn a
  or a, #2
  mov $f2, a
  mov a, fvl+x
  mov $f3, a
  inc $f2
  mov a, fvh+x
  and a, #$3f
  mov $f3, a
  ret
; one event: wait, sample ($80 = noise), pitch, step per tick, envelope, volume, ticks
play:
  mov a, fpl+x
  mov hp, a
  mov a, fph+x
  mov hp+1, a
  mov a, x
  clrc
  adc a, #6
  xcn a
  mov vd, a
  mov y, #1
  mov a, [hp]+y
  mov z, a
  bpl @tone
  mov a, #1
  mov fns+x, a
  mov a, !bits+6+x
  or a, non
  mov non, a
  mov a, vd             ; the chip still reads a sample underneath, and goes silent when that ends: give it one that never does
  or a, #4
  mov $f2, a
  mov $f3, #0
  bra @set
@tone:
  mov a, #0
  mov fns+x, a
  mov a, !bits+6+x
  eor a, #$ff
  and a, non
  mov non, a
  mov a, vd
  or a, #4
  mov $f2, a
  mov $f3, z
@set: inc y
  mov a, [hp]+y
  mov fvl+x, a
  inc y
  mov a, [hp]+y
  mov fvh+x, a
  inc y
  mov a, [hp]+y
  mov fdl+x, a
  inc y
  mov a, [hp]+y
  mov fdh+x, a
  inc y
  mov a, vd
  or a, #5
  mov $f2, a
  mov $f3, #$ff
  inc $f2
  mov a, [hp]+y
  mov $f3, a
  inc y
  mov $f2, vd
  mov a, [hp]+y
  mov $f3, a
  inc $f2
  mov $f3, a
  inc y
  mov a, [hp]+y
  mov fdur+x, a
  mov a, !bits+6+x
  or a, kon
  mov kon, a
  mov a, !bits+6+x
  eor a, #$ff
  and a, kof
  mov kof, a
  call !show
  clrc
  mov a, fpl+x
  adc a, #9
  mov fpl+x, a
  mov a, fph+x
  adc a, #0
  mov fph+x, a
  jmp !nextwait
bits: .byte 1, 2, 4, 8, 16, 32, 64, 128
