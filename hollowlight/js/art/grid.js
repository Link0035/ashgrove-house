// The one way sprites reach the screen: letter grids and an indexed palette, copied pixel by pixel
// into a 1x canvas. No shapes, gradients or smoothing. Everything is enlarged later, unsmoothed.
export const LIMIT = 15;                                       // colours per sprite, plus transparent: one SNES palette row

const rowsOf = new Map();
/** "text grid" -> array of rows (cached). */
export function rows(grid) { let r = rowsOf.get(grid); if (!r) rowsOf.set(grid, r = Array.isArray(grid) ? grid : grid.trim().split('\n')); return r; }
export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** An indexed pixel buffer. Later stamps cover earlier ones. */
export class Pixels {
  constructor(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; Object.assign(this, { cv, w, h, c: cv.getContext('2d') }); this.im = this.c.createImageData(w, h); }
  stamp(grid, palette, x0 = 0, y0 = 0) {
    rows(grid).forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') this.set(x0 + x, y0 + y, palette[row[x]]); });
    return this;
  }
  set(x, y, hex) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4, [r, g, b] = rgb(hex), d = this.im.data; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; }
  done() { this.c.putImageData(this.im, 0, 0); return this.cv; }
}

/** Rule check used by validate(): a list of what is wrong with a sprite. */
export function gridProblems(name, grid, palette, { width, height } = {}) {
  const r = rows(grid), used = new Set(r.join('').replace(/\./g, '')), bad = [];
  if (r.some(l => l.length !== r[0].length)) bad.push(`${name}: rows differ in width`);
  if (width && r[0].length !== width) bad.push(`${name}: ${r[0].length} wide, expected ${width}`);
  if (height && r.length > height) bad.push(`${name}: ${r.length} rows, at most ${height}`);
  for (const l of used) if (!palette[l]) bad.push(`${name}: letter "${l}" has no colour`);
  if (new Set([...used].map(l => palette[l])).size > LIMIT) bad.push(`${name}: more than ${LIMIT} colours`);
  if (Object.values(palette).some(v => /^#0{6}$/.test(v))) bad.push(`${name}: pure black is not allowed`);
  return bad;
}
