// Drawing aid for large sprites. It lays out body parts as curves, lights them from the upper left,
// adds texture and selective outlines, and hands back a letter grid. It runs only on a developer's
// machine: the game itself loads nothing but the finished grids in js/art/.
const hash = (a, b) => { let n = Math.imul(a, 374761393) + Math.imul(b, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 2 ** 32; };
const curve = (p, closed, n = 8) => {
  const out = [], N = p.length, at = i => closed ? p[(i + N) % N] : p[Math.max(0, Math.min(N - 1, i))];
  for (let i = 0; i < (closed ? N : N - 1); i++) for (let s = 0; s < n; s++) {
    const t = s / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  if (!closed) out.push(p[N - 1]); return out;
};
/** Surface patterns: each returns how much lighter or darker a pixel gets. */
const TEXTURE = {
  scales: (x, y, s) => { const h = s * .7, r = Math.floor(y / h), v = y - r * h, u = ((x + (r & 1) * s / 2) % s + s) % s - s / 2, edge = h * (1 - (2 * u / s) ** 2 * .75); return Math.abs(v - edge + .5) < .75 ? -.24 : v < edge - h * .45 ? -.03 : v < edge ? .1 : 0; },
  fur: (x, y, s) => (hash(Math.floor(x + y * .35), Math.floor((y + hash(Math.floor(x + y * .35), 3) * 6) / s)) - .5) * .42,
  rock: (x, y, s) => { let a = 99, b = 99, id = 0; const X = Math.floor(x / s), Y = Math.floor(y / s); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const h = hash(X + i, Y + j), d = Math.hypot((X + i + .15 + h * .7) * s - x, (Y + j + .15 + hash(Y + j, X + i + 9) * .7) * s - y); if (d < a) { b = a; a = d; id = h; } else if (d < b) b = d; } return b - a < 1 ? -.34 : (id - .5) * .3; },
  bark: (x, y, s) => Math.sin((x + Math.sin(y / 5) * 1.5) * 6.28 / s) * .16 + (hash(x, y >> 2) - .5) * .12,
  folds: (x, y, s) => Math.sin((x * 1 - y * .45) * 6.28 / s) * .2,
  rings: (x, y, s) => ((y + x * .3) % s + s) % s < 1.2 ? -.26 : .03,
  gore: () => 0,
};
export class Easel {
  constructor(w, h) { Object.assign(this, { w, h, px: Array(w * h).fill('.'), part: new Int16Array(w * h), n: 0, info: [null] }); }
  /** Smooth closed outline. */
  form(points, ramp, o) { return this.fill(curve(points, true), ramp, o); }
  /** Straight-edged outline. */
  poly(points, ramp, o) { return this.fill(points, ramp, o); }
  /** Tapering limb along a curve. */
  limb(points, r0, r1, ramp, o) {
    const p = curve(points, false, 12), m = new Uint8Array(this.w * this.h);
    p.forEach(([x, y], i) => { const r = r0 + (r1 - r0) * i / (p.length - 1); for (let Y = Math.floor(y - r); Y <= y + r; Y++) for (let X = Math.floor(x - r); X <= x + r; X++) if (X >= 0 && Y >= 0 && X < this.w && Y < this.h && Math.hypot(X + .5 - x, Y + .5 - y) <= Math.max(.72, r)) m[Y * this.w + X] = 1; });
    return this.shade(m, ramp, o);
  }
  fill(p, ramp, o) {
    const { w, h } = this, m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let inside = 0; p.forEach(([x0, y0], i) => { const [x1, y1] = p[(i || p.length) - 1], Y = y + .5; if ((y0 > Y) !== (y1 > Y) && x + .5 < (x1 - x0) * (Y - y0) / (y1 - y0) + x0) inside ^= 1; }); m[y * w + x] = inside; }
    return this.shade(m, ramp, o);
  }
  /** ramp: letters dark to light. round: how far the form curves in from its edge. glow: lit from inside. */
  shade(m, ramp, { round = 6, tex, size = 6, lift = 0, glow = false, flat = false, clip = false, line = true, dither = .2, pick } = {}) {
    const { w, h } = this, d = new Float32Array(w * h), id = ++this.n; let x0 = w, x1 = 0, y0 = h, y1 = 0;
    if (clip) for (let i = 0; i < m.length; i++) if (this.px[i] === '.') m[i] = 0;
    const at = (a, x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : a[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { d[y * w + x] = Math.min(at(d, x - 1, y) + 1, at(d, x, y - 1) + 1, at(d, x - 1, y - 1) + 1.4, at(d, x + 1, y - 1) + 1.4); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (m[y * w + x]) d[y * w + x] = Math.min(d[y * w + x], at(d, x + 1, y) + 1, at(d, x, y + 1) + 1, at(d, x + 1, y + 1) + 1.4, at(d, x - 1, y + 1) + 1.4);
    let H = d.map(v => { const q = 1 - Math.min(1, v / round); return Math.sqrt(1 - q * q) * round; });
    for (let k = 0; k < 2; k++) H = H.map((v, i) => { if (!m[i]) return 0; const x = i % w, y = i / w | 0; return (v * 2 + at(H, x - 1, y) + at(H, x + 1, y) + at(H, x, y - 1) + at(H, x, y + 1)) / 6; });
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * w + x; if (!m[i]) continue;
      const gx = (at(H, x + 1, y) - at(H, x - 1, y)) / 2, gy = (at(H, x, y + 1) - at(H, x, y - 1)) / 2, len = Math.hypot(gx, gy, 1);
      let v = glow ? Math.min(1, d[i] / round) * .95 : flat ? .55 : .3 + .52 * (gx * .5 + gy * .75 + .55) / len + .1 * ((x1 - x) / (x1 - x0 + 1) + (y1 - y) / (y1 - y0 + 1) - .8);
      v += lift + (tex ? TEXTURE[tex](x, y, size) : 0);
      const R = pick ? pick(x, y, x0, x1, y0, y1) : ramp, q = v * R.length + ((x + y) & 1 ? dither : -dither);
      this.px[i] = R[Math.max(0, Math.min(R.length - 1, Math.floor(q)))]; this.part[i] = id;
    }
    this.info[id] = { ramp, line }; return this;
  }
  /** Hand-set pixels. */
  stamp(x, y, grid) { const id = ++this.n; this.info[id] = { ramp: 'k', line: false }; grid.trim().split('\n').forEach((r, j) => [...r].forEach((l, i) => { const X = x + i, Y = y + j; if (l !== '.' && X >= 0 && Y >= 0 && X < this.w && Y < this.h) { this.px[Y * this.w + X] = l; this.part[Y * this.w + X] = id; } })); return this; }
  dots(list, l) { list.forEach(([x, y]) => this.stamp(x, y, l)); return this; }
  /** Selective outline: near-black only around the silhouette, the part's own darkest tone inside. */
  finish(outer = 'k') {
    const { w, h, px, part, info } = this, out = [...px], P = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : part[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, me = part[i], near = [P(x, y - 1), P(x - 1, y), P(x + 1, y), P(x, y + 1)];
      if (!me) { const q = near.find(n => n); if (q) out[i] = (near[2] || near[3]) && !near[0] && !near[1] && (x + y) % 5 < 2 ? info[q].ramp[0] : outer; continue; }
      if (!info[me].line) continue;
      if (near.some(n => n && n < me && info[n].line !== undefined && n !== me)) out[i] = near[2] && near[2] < me || near[3] && near[3] < me ? info[me].ramp[0] : info[me].ramp[1] ?? info[me].ramp[0];
      const up = near[0], lf = near[1];                                 // contact shadow under a part in front
      if ((up > me && info[up].line) || (lf > me && info[lf].line)) out[i] = info[me].ramp[0];
    }
    return Array.from({ length: h }, (_, y) => out.slice(y * w, y * w + w).join(''));
  }
}
