// Monster art: soft-shaded blobs, limbs and plates quantised to colour ramps.
// Add a function to ART and use its name as "art" in data/enemies.json.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

class Clay {
  constructor(w, h) { Object.assign(this, { w, h, z: new Float32Array(w * h).fill(-1e9), l: new Float32Array(w * h), m: new Int8Array(w * h).fill(-1) }); }
  set(x, y, z, l, m) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (z >= this.z[i]) { this.z[i] = z; this.l[i] = l; this.m[i] = m; } }
  /** Shaded ellipse. m = ramp index, z = depth, rot in degrees. */
  ball(cx, cy, rx, ry, m, z = 0, { rot = 0, tex = 0, flat = false, bias = 0 } = {}) {
    const a = rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), R = Math.max(rx, ry) + 1;
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x + .5 - cx, dy = y + .5 - cy, u = (dx * ca + dy * sa) / rx, v = (-dx * sa + dy * ca) / ry, r = u * u + v * v;
      if (r >= 1) continue;
      const nz = Math.sqrt(1 - r), nx = u * ca - v * sa, ny = u * sa + v * ca;
      let l = flat ? .55 : (-.45 * nx - .62 * ny + .64 * nz) * .5 + .42;
      l += bias + (tex ? tex * Math.sin(x * 1.7 + y * .6) * Math.cos(y * 1.3 - x * .4) : 0);
      this.set(x, y, z + nz * 2, l, m);
    }
  }
  limb(pts, r0, r1, m, z = 0, o) {
    for (let p = 0; p < pts.length - 1; p++) {
      const [a, b] = [pts[p], pts[p + 1]], L = Math.max(2, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2));
      for (let i = 0; i <= L; i++) { const r = r0 + (r1 - r0) * (p + i / L) / (pts.length - 1); this.ball(a[0] + (b[0] - a[0]) * i / L, a[1] + (b[1] - a[1]) * i / L, r, r, m, z + i * .001, o); }
    }
  }
  poly(pts, m, z = 0, l0 = .75, l1 = .3) {
    const ys = pts.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
    for (let y = Math.max(0, Math.floor(lo)); y < Math.min(this.h, hi); y++) for (let x = 0; x < this.w; x++) {
      let inside = false; const X = x + .5, Y = y + .5;
      pts.forEach(([x0, y0], i) => { const [x1, y1] = pts[(i || pts.length) - 1]; if ((y0 > Y) !== (y1 > Y) && X < (x1 - x0) * (Y - y0) / (y1 - y0) + x0) inside = !inside; });
      if (inside) this.set(x, y, z + 1, l0 + (l1 - l0) * (Y - lo) / (hi - lo), m);
    }
  }
  eye(x, y, m, w = 3, h = 3) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, 99, .95, m);
    for (let j = 0; j < Math.max(1, h >> 1); j++) for (let i = 0; i < Math.max(1, w / 3 | 0); i++) this.set(x + (w / 3 | 0) + i, y + (h / 3 | 0) + j, 99, .05, m);
  }
  render(ramps, outline = '#181020') {
    const { w, h, z, l, m } = this, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d'), im = c.createImageData(w, h), pal = ramps.map(r => r.split(' ').map(rgb)), ol = rgb(outline);
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] >= 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; let col = null;
      if (m[i] >= 0) {
        const r = pal[m[i]]; col = r[Math.max(0, Math.min(r.length - 1, Math.floor((l[i] + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - .47) * .13) * r.length)))];
        if (z[i] < 50 && (solid(x, y - 1) && z[i - w] - z[i] > 2.2 || solid(x - 1, y) && z[i - 1] - z[i] > 2.2)) col = ol;   // creases between parts
      } else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) col = ol;
      if (col) im.data.set([...col, 255], i * 4);
    }
    c.putImageData(im, 0, 0); return cv;
  }
}

const ART = {
  gloop() {
    const c = new Clay(64, 64); c.ball(32, 46, 25, 16, 0); c.ball(32, 37, 18, 17, 0, 1); c.ball(24, 56, 18, 7, 0, .5); c.ball(44, 56, 16, 7, 0, .6);
    c.ball(25, 28, 5, 3, 1, 8, { rot: -30, flat: true, bias: .3 }); c.ball(12, 24, 4, 4, 0); c.ball(52, 31, 3, 3, 0);
    c.eye(23, 37, 1, 5, 7); c.eye(36, 37, 1, 5, 7); c.limb([[26, 49], [32, 52], [39, 49]], 1.3, 1.3, 2, 20);
    return c.render(['#184838 #207850 #38b068 #80e088 #d0f8b0', '#101028 #f8f8f8', '#103028']);
  },
  bat() {
    const c = new Clay(64, 64);
    for (const s of [-1, 1]) {
      const p = (...a) => a.map(([x, y]) => [32 + s * x, y]);
      c.poly(p([5, 30], [14, 12], [30, 8], [31, 30], [25, 26], [21, 38], [16, 31], [10, 42]), 0, 0, .8, .15);
      c.limb(p([5, 30], [14, 12], [30, 8]), 1.8, 1, 1, 3); c.limb(p([14, 12], [21, 37]), 1.2, .7, 1, 3); c.poly(p([3, 20], [11, 6], [11, 22]), 1, 5, .8, .4); c.limb(p([4, 46], [6, 54]), 1.6, 1, 2, 4);
    }
    c.ball(32, 36, 10, 13, 1, 6, { tex: .12 }); c.ball(32, 27, 10, 9, 1, 8, { tex: .08 }); c.eye(25, 24, 2, 5, 4); c.eye(35, 24, 2, 5, 4);
    c.poly([[28, 33], [31, 33], [29.5, 38]], 3, 20, .9, .9); c.poly([[33, 33], [36, 33], [34.5, 38]], 3, 20, .9, .9);
    return c.render(['#301840 #582868 #904090 #c868a8', '#201830 #403050 #685078 #9880a0', '#a02020 #f8d840', '#f8f8f8']);
  },
  thorn() {
    const c = new Clay(64, 64), pet = (a, r1, r2, rx, ry, z, bias) => { const t = a * Math.PI / 180; c.ball(32 + r1 * Math.cos(t), 24 + r2 * Math.sin(t), rx, ry, 0, z, { rot: a, bias }); };
    for (let a = 0; a < 360; a += 45) pet(a, 20, 17, 11, 6.5, 1, -.02);
    for (let a = 22; a < 360; a += 45) pet(a, 14, 12, 9, 5.5, 3, .1);
    c.ball(32, 24, 11, 10, 1, 8, { tex: .1 }); c.eye(26, 20, 3, 4, 4); c.eye(35, 20, 3, 4, 4); c.ball(32, 29, 6, 3, 3, 20, { flat: true, bias: -.5 });
    for (const x of [28, 31, 34]) c.poly([[x, 27], [x + 3, 27], [x + 1.5, 30]], 3, 30, .95, .95);
    c.limb([[32, 34], [30, 46], [33, 60]], 3.4, 4.5, 2, -1); c.limb([[31, 48], [18, 44], [10, 52]], 3, 1.3, 2, -1); c.limb([[33, 50], [47, 45], [55, 54]], 3, 1.3, 2, -1); c.limb([[33, 59], [20, 62]], 3, 1, 2, -1); c.limb([[33, 59], [48, 62]], 3, 1, 2, -1);
    return c.render(['#701840 #b83060 #e86888 #f8b0b8', '#905818 #d89828 #f8d860', '#183818 #307030 #60a840 #a8d868', '#181018 #f8f8e8']);
  },
  wisp() {
    const c = new Clay(64, 64);
    c.limb([[32, 40], [26, 24], [34, 12], [30, 3]], 15, 1, 0, 0); c.limb([[24, 42], [13, 30], [16, 18]], 9, 1, 0, .5); c.limb([[41, 42], [51, 32], [47, 20]], 9, 1, 0, .5); c.limb([[32, 46], [32, 56], [27, 62]], 13, 1.5, 0, 0);
    c.ball(32, 40, 12, 13, 1, 8, { bias: .12 }); c.eye(25, 35, 2, 5, 8); c.eye(35, 35, 2, 5, 8); c.ball(32, 48, 4, 2.5, 2, 20, { flat: true, bias: -.4 }); c.ball(9, 48, 3, 3, 0); c.ball(55, 50, 2.5, 2.5, 0); c.ball(52, 10, 2, 2, 0);
    return c.render(['#701018 #b82818 #e86020 #f8a030', '#f88820 #f8c848 #f8f0a0', '#300818 #f8f8f8'], '#480818');
  },
};
export const monsterNames = () => Object.keys(ART);
const cache = {};
/** variant 'white' gives the hit-flash silhouette. */
export function monsterCanvas(art, white = false) {
  const base = cache[art] ||= ART[art]();
  if (!white) return base;
  return cache[art + '!'] ||= (() => { const cv = document.createElement('canvas'); cv.width = base.width; cv.height = base.height; const c = cv.getContext('2d'); c.drawImage(base, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); return cv; })();
}
