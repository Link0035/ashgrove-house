// Bitmap font, windows, gauges and the choice list shared by every state.
import { input } from './input.js';
import { sfx } from './audio.js';

// 5x8 glyphs, one byte per column, characters 0x20..0x7E
const GLYPHS = `0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00
2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539
3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C
7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F
7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403
6159494D43 007F414141 0204081020 004141417F 0402010204 4040404040 0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418
00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC
7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44 0008364100 0000770000 0041360800 0201020402`
  .split(/\s+/).map(h => {
    const cols = h.match(/../g).map(b => parseInt(b, 16));
    if (!cols.some(Boolean)) return [0, 0, 0];
    while (!cols[0]) cols.shift();
    while (!cols[cols.length - 1]) cols.pop();
    return cols;
  });
const glyph = ch => GLYPHS[ch.charCodeAt(0) - 32] || GLYPHS[31];
export const textWidth = s => [...s].reduce((w, c) => w + glyph(c).length + 1, 0);

export const COL = { text: '#f8f8f8', dim: '#a8a8c8', gold: '#f8d860', hp: '#58d068', mp: '#58a0f8', bad: '#f87860' };
const cache = new Map();                                       // coloured glyph atlas per colour
function atlas(color) {
  if (cache.has(color)) return cache.get(color);
  const cv = document.createElement('canvas'); cv.width = 95 * 8; cv.height = 10;
  const c = cv.getContext('2d');
  for (const [col, off] of [['#181830', 1], [color, 0]]) {
    c.fillStyle = col;
    GLYPHS.forEach((g, i) => g.forEach((b, x) => { for (let y = 0; y < 8; y++) if (b >> y & 1) c.fillRect(i * 8 + x + off, y + off, 1, 1); }));
  }
  cache.set(color, cv); return cv;
}
export function text(c, s, x, y, color = COL.text, align = 'left') {
  s = String(s);
  if (align === 'right') x -= textWidth(s); else if (align === 'center') x -= textWidth(s) >> 1;
  const a = atlas(color); x = Math.round(x); y = Math.round(y);
  for (const ch of s) {
    const g = glyph(ch), i = GLYPHS.indexOf(g);
    c.drawImage(a, i * 8, 0, g.length + 1, 10, x, y, g.length + 1, 10); x += g.length + 1;
  }
}
/** Break text into lines no wider than `width` pixels. */
export function wrap(s, width) {
  const out = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (line && textWidth(next) > width) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}
/** Classic blue gradient window. */
export function win(c, x, y, w, h) {
  for (let i = 0; i < h - 4; i++) {
    const k = Math.floor(i / (h - 4) * 8) / 8;
    c.fillStyle = `rgb(${72 - k * 48},${80 - k * 56},${176 - k * 88})`; c.fillRect(x + 2, y + 2 + i, w - 4, 1);
  }
  c.fillStyle = '#181828'; c.fillRect(x + 1, y, w - 2, 1); c.fillRect(x + 1, y + h - 1, w - 2, 1); c.fillRect(x, y + 1, 1, h - 2); c.fillRect(x + w - 1, y + 1, 1, h - 2);
  c.fillStyle = '#f8f8f8'; c.fillRect(x + 2, y + 1, w - 4, 1); c.fillRect(x + 1, y + 2, 1, h - 4);
  c.fillStyle = '#a0a0c0'; c.fillRect(x + 2, y + h - 2, w - 4, 1); c.fillRect(x + w - 2, y + 2, 1, h - 4);
}
export function gauge(c, x, y, w, k, color) {
  c.fillStyle = '#181828'; c.fillRect(x, y, w, 4); c.fillStyle = '#383858'; c.fillRect(x + 1, y + 1, w - 2, 2);
  c.fillStyle = color; c.fillRect(x + 1, y + 1, Math.ceil((w - 2) * Math.max(0, Math.min(1, k))), 2);
}
const HAND = ['..oo......', '.owwoooo..', 'oowwwwwwo.', 'owwwwoooo.', 'owwwwwo...', 'owwwwoo...', '.owwwo....', '..ooo.....'];
export function hand(c, x, y) {
  HAND.forEach((r, j) => [...r].forEach((p, i) => { if (p !== '.') { c.fillStyle = p === 'o' ? '#181828' : '#f8f8f8'; c.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1); } }));
}

/** Cursor list. items: [{label, disabled?, right?}]. update() returns the picked index, -1 on cancel, or null. */
export class List {
  constructor(items, { cols = 1, rows = 99 } = {}) { Object.assign(this, { items, cols, rows, i: 0, top: 0 }); }
  update() {
    const n = this.items.length, old = this.i;
    if (n) {
      if (input.repeat('down')) this.i = this.i + this.cols < n ? this.i + this.cols : this.i % this.cols;
      if (input.repeat('up')) { if (this.i >= this.cols) this.i -= this.cols; else { const c = this.i % this.cols; this.i = c + this.cols * Math.floor((n - 1 - c) / this.cols); } }
      if (this.cols > 1 && (input.repeat('left') || input.repeat('right'))) { const j = this.i ^ 1; if (j < n) this.i = j; }
    }
    const row = Math.floor(this.i / this.cols);
    this.top = Math.max(row - this.rows + 1, Math.min(this.top, row));
    if (this.i !== old) sfx('cursor');
    if (input.pressed('b')) { sfx('cancel'); return -1; }
    if (input.pressed('a') && n) { if (this.items[this.i].disabled) { sfx('deny'); return null; } sfx('confirm'); return this.i; }
    return null;
  }
  draw(c, x, y, colW, lineH = 12, active = true) {
    this.items.forEach((it, i) => {
      const r = Math.floor(i / this.cols) - this.top;
      if (r < 0 || r >= this.rows) return;
      const px = x + (i % this.cols) * colW, py = y + r * lineH;
      text(c, it.label, px + 12, py, it.disabled || it.dim ? COL.dim : COL.text);
      if (it.right != null) text(c, it.right, px + colW - 6, py, it.disabled ? COL.dim : COL.text, 'right');
      if (active && i === this.i) hand(c, px, py);
    });
  }
}
