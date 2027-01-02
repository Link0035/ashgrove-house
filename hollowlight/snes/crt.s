; Start of a C bank. The engine comes here with 8-bit registers; C code never leaves its own bank except through _eng.
.import _main, __BSS_RUN__, __BSS_SIZE__
.importzp sp, ptr1
.export __STARTUP__: absolute = 1, _eng, _sound
.segment "STARTUP"
  jsr start
  .byte $6b                               ; rtl
start:
  lda #<$1c00
  sta sp
  lda #>$1c00
  sta sp+1
  lda #<__BSS_RUN__
  sta ptr1
  lda #>__BSS_RUN__
  sta ptr1+1
  ldx #>__BSS_SIZE__
  inx
  ldy #0
  tya
@l: sta (ptr1),y
  iny
  bne @l
  inc ptr1+1
  dex
  bne @l
  jmp _main
; unsigned char in A: number of the engine routine
_eng:
  .byte $22, $00, $80, $80                ; jsl $808000
  rts
_sound:
  sta $0986
  rts
