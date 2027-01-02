"""A tiny libretro front end: runs the ROM in a real emulator core, presses buttons, reads memory, takes pictures."""
import ctypes as C, json, os, re
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SNES = os.path.dirname(HERE)
CORES = dict(snes9x='/usr/lib/x86_64-linux-gnu/libretro/snes9x_libretro.so', bsnes='/usr/lib/x86_64-linux-gnu/libretro/bsnes_mercury_accuracy_libretro.so')
BUTTONS = dict(b=0, y=1, select=2, start=3, up=4, down=5, left=6, right=7, a=8, x=9, l=10, r=11)
class Info(C.Structure): _fields_ = [('path', C.c_char_p), ('data', C.c_void_p), ('size', C.c_size_t), ('meta', C.c_char_p)]
ENV, VID, AUD, AUDB, POLL, INP = (C.CFUNCTYPE(C.c_bool, C.c_uint, C.c_void_p), C.CFUNCTYPE(None, C.c_void_p, C.c_uint, C.c_uint, C.c_size_t), C.CFUNCTYPE(None, C.c_int16, C.c_int16),
    C.CFUNCTYPE(C.c_size_t, C.c_void_p, C.c_size_t), C.CFUNCTYPE(None), C.CFUNCTYPE(C.c_int16, C.c_uint, C.c_uint, C.c_uint, C.c_uint))

class Emu:
    def __init__(self, core='snes9x', rom=f'{SNES}/hollowlight.sfc', sram=None):
        self.lib = L = C.CDLL(CORES[core]); self.syms, self.held, self.fmt, self.pic, self.frames = {}, set(), 0, None, 0
        L.retro_get_memory_data.restype = C.c_void_p; L.retro_get_memory_size.restype = C.c_size_t
        self.cb = [ENV(self.env), VID(self.video), AUD(self.one), AUDB(self.heard), POLL(lambda: None), INP(lambda p, d, i, b: int(p == 0 and b in self.held))]
        for f, c in zip(('environment', 'video_refresh', 'audio_sample', 'audio_sample_batch', 'input_poll', 'input_state'), self.cb): getattr(L, f'retro_set_{f}')(c)
        L.retro_init(); data = open(rom, 'rb').read(); self.buf = C.create_string_buffer(data, len(data)); info = Info(rom.encode(), C.cast(self.buf, C.c_void_p), len(data), None)
        assert L.retro_load_game(C.byref(info)), 'the core refused the ROM'
        self.names = json.load(open(f'{SNES}/build/names.json'))
        if sram: C.memmove(L.retro_get_memory_data(0), sram, len(sram))
    def env(self, cmd, data):
        cmd &= 0xffff
        if cmd == 10: self.fmt = C.cast(data, C.POINTER(C.c_int))[0]; return True
        if cmd in (9, 31): C.cast(data, C.POINTER(C.c_char_p))[0] = b'/tmp'; return True
        if cmd == 3: C.cast(data, C.POINTER(C.c_bool))[0] = True; return True
        return False
    def video(self, data, w, h, pitch):
        if data: self.raw = (C.string_at(data, pitch * h), w, h, pitch, self.fmt)
    def one(self, l, r):
        if self.tape is not None: self.tape += (l & 65535 | (r & 65535) << 16).to_bytes(4, 'little')
    def heard(self, d, n):
        if self.tape is not None: self.tape += C.string_at(d, n * 4)
        return n
    tape = None                                    # a bytearray here records the sound: 16 bit, stereo
    def run(self, n=1):
        for _ in range(n): self.lib.retro_run(); self.frames += 1
    def press(self, b, frames=3, rest=3): self.held = {BUTTONS[b]}; self.run(frames); self.held = set(); self.run(rest)
    def hold(self, *b): self.held = {BUTTONS[i] for i in b}
    def sram(self): return C.string_at(self.lib.retro_get_memory_data(0), self.lib.retro_get_memory_size(0))
    def word(self, at): p = C.cast(self.lib.retro_get_memory_data(2), C.POINTER(C.c_ubyte)); return p[at] | p[at + 1] << 8
    def byte(self, at): return self.word(at) & 255
    def flag(self, n): return self.byte(0x600 + self.names['flags'][n])
    def item(self, n): return self.byte(0x700 + self.names['items'][n])
    @property
    def where(self): n = self.word(0x782); return next((k for k, v in self.names['maps'].items() if v == n), 'title'), self.word(0x860), self.word(0x880)
    @property
    def gold(self): return self.word(0x7e0) | self.word(0x7e2) << 16
    def poke(self, at, v): C.cast(self.lib.retro_get_memory_data(2), C.POINTER(C.c_ubyte))[at] = v
    @property
    def mode(self): return {6: 'map', 28: 'menu', 15: 'fight'}.get(self.word(0xe4), 'off')
    def hero(self, i): a = 0x790 + i * 20; return dict(level=self.byte(a), gear=[self.byte(a + k) for k in (1, 2, 3)], hp=self.word(a + 4), mp=self.word(a + 6), maxhp=self.word(a + 8), maxmp=self.word(a + 10), learned=self.word(a + 16))
    def c(self, part, name):
        """Where the C part keeps a variable."""
        if part not in self.syms: self.syms[part] = {l.split()[2][1:]: int(l.split()[1], 16) for l in open(f'{SNES}/build/{part}.lbl')}
        return self.syms[part]['_' + name]
    @property
    def box(self): return self.word(0x48) != 0
    def image(self):
        raw, w, h, pitch, fmt = self.raw
        if fmt == 1 or fmt == 0 and pitch >= w * 4: a = np.frombuffer(raw, np.uint8).reshape(h, pitch)[:, :w * 4].reshape(h, w, 4)[:, :, [2, 1, 0]]
        else:
            v = np.frombuffer(raw, '<u2').reshape(h, pitch // 2)[:, :w].astype(int); g = (v >> 5 & 63) << 2 if fmt == 2 else (v >> 5 & 31) << 3; a = np.dstack([(v >> (11 if fmt == 2 else 10) & 31) << 3, g, (v & 31) << 3]).astype(np.uint8)
        return Image.fromarray(a[:, ::w // 256])
