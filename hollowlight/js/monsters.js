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
  husk() {
    const c = new Clay(64, 64);
    c.limb([[25, 44], [23, 60]], 4.5, 4, 0, 1); c.limb([[39, 44], [41, 60]], 4.5, 4, 0, 1); c.ball(22, 61, 6, 3, 0, 2); c.ball(42, 61, 6, 3, 0, 2);
    c.poly([[18, 20], [46, 20], [54, 58], [44, 50], [32, 57], [20, 50], [10, 58]], 2, -3, .7, .1);
    c.ball(32, 34, 13, 14, 0, 3); c.ball(32, 41, 10, 6, 1, 5); c.ball(18, 25, 7, 6, 0, 6); c.ball(46, 25, 7, 6, 0, 6);
    c.limb([[17, 28], [12, 40]], 4, 3.5, 0, 5); c.limb([[47, 28], [52, 38]], 4, 3.5, 0, 5);
    c.ball(32, 15, 9.5, 10, 0, 8); c.ball(32, 17, 6.5, 5, 4, 20, { flat: true, bias: -.5 }); c.poly([[30, 4], [34, 4], [38, 1], [41, 9], [33, 9]], 2, 7, .9, .4);
    for (const x of [27, 35]) for (let i = 0; i < 6; i++) c.set(x + i % 3, 16 + (i / 3 | 0), 99, .9, 3);
    c.limb([[11, 48], [11, 8]], 1.8, 1.4, 1, 15); c.poly([[6, 12], [11, 1], [16, 12]], 1, 16, .95, .5); c.limb([[6, 40], [16, 40]], 1.5, 1.5, 1, 16);
    c.ball(52, 41, 9, 11, 1, 9); c.ball(52, 41, 6, 8, 2, 10);
    return c.render(['#282838 #505068 #8888a0 #c8d0d8', '#604818 #b08830 #f0d870', '#401028 #802038 #b84048', '#40e0f8 #c0f8f8', '#080810']);
  },
  crag() {
    const c = new Clay(64, 64), t = { tex: .1 };
    c.ball(20, 56, 9, 8, 0, 2, t); c.ball(44, 56, 9, 8, 0, 2, t); c.ball(32, 34, 20, 18, 0, 4, t); c.ball(10, 34, 8, 9, 0, 6, t); c.ball(54, 34, 8, 9, 0, 6, t); c.ball(9, 48, 8, 9, 0, 8, t); c.ball(55, 48, 8, 9, 0, 8, t); c.ball(32, 16, 12, 10, 0, 10, t);
    c.ball(27, 9, 8, 3.5, 1, 14, { rot: -12 }); c.ball(47, 26, 8, 4, 1, 9, { rot: -20 }); c.ball(14, 28, 6, 3, 1, 12); c.eye(24, 15, 2, 5, 4); c.eye(35, 15, 2, 5, 4);
    c.limb([[24, 36], [30, 42], [27, 48]], 1.1, .7, 2, 20, { flat: true, bias: .2 }); c.limb([[30, 42], [38, 40]], 1.1, .7, 2, 20, { flat: true, bias: .2 });
    return c.render(['#302830 #584850 #887068 #b8a088 #e0d0b0', '#284820 #508030 #90b848', '#a03008 #f8c040']);
  },
  moth() {
    const c = new Clay(64, 64);
    for (const s of [-1, 1]) {
      const p = (...a) => a.map(([x, y]) => [32 + s * x, y]);
      c.poly(p([3, 26], [14, 10], [30, 6], [31, 22], [22, 34], [6, 36]), 0, 0, .95, .35); c.poly(p([4, 34], [20, 36], [25, 48], [17, 58], [7, 48]), 0, -1, .8, .15);
      c.ball(32 + s * 20, 19, 6, 6, 3, 5); c.ball(32 + s * 20, 19, 3.2, 3.2, 2, 8, { flat: true, bias: .3 }); c.ball(32 + s * 15, 45, 3.5, 3.5, 3, 5);
      c.limb(p([3, 16], [8, 7], [14, 4]), 1.1, .7, 1, 12); for (let i = 0; i < 4; i++) c.limb(p([6 + i * 2.4, 10 - i * 1.7], [8 + i * 2.4, 13 - i * 1.7]), .7, .5, 1, 12);
    }
    c.ball(32, 42, 5.5, 14, 1, 6, { tex: .15 }); c.ball(32, 29, 8, 7, 1, 8, { tex: .12 }); c.ball(32, 20, 6.5, 6, 1, 10); c.eye(26, 18, 2, 4, 5); c.eye(34, 18, 2, 4, 5);
    return c.render(['#403858 #685c88 #9890b8 #d0c8e0', '#483828 #786048 #b09878 #e8d8b8', '#701028 #f85858', '#201830 #382848']);
  },
  queen() {
    const c = new Clay(128, 96);
    for (const s of [-1, 1]) {
      const p = (...a) => a.map(([x, y]) => [64 + s * x, y]), X = x => 64 + s * x;
      c.limb(p([10, 78], [30, 84], [44, 70], [56, 76]), 6, 1.5, 1, -2); c.limb(p([8, 70], [28, 62], [46, 44], [58, 52]), 5, 1.3, 1, -3); c.limb(p([12, 86], [26, 92], [50, 92]), 5, 1.5, 1, -1); c.limb(p([12, 48], [27, 52], [34, 40], [42, 36]), 4, 2, 1, 6);
      for (const [x, y] of [[30, 84], [44, 71], [28, 62], [45, 45]]) c.poly(p([x - 3, y - 3], [x + 1, y - 11], [x + 3, y - 2]), 3, 8, .9, .4);
      for (const a of [20, 55, 90]) { const t = a * Math.PI / 180; c.ball(X(20 * Math.cos(t)), 24 - 14 * Math.sin(t), 12, 7, 0, 2, { rot: -a * s }); }
      c.ball(X(18), 34, 11, 6, 0, 2, { rot: 35 * s }); c.poly(p([38, 38], [52, 28], [44, 42]), 3, 9, .9, .5);
    }
    c.ball(64, 80, 24, 16, 1, 0, { tex: .12 }); c.ball(64, 60, 13, 18, 1, 4, { tex: .05 }); c.ball(64, 48, 9, 9, 2, 6);
    for (let i = 0; i < 5; i++) c.ball(48 + i * 8, 72 - Math.abs(i - 2) * 2, 8, 7, 0, 7, { rot: (i - 2) * 20 });
    c.ball(64, 28, 11, 13, 2, 9); c.poly([[52, 22], [56, 10], [60, 18], [64, 6], [68, 18], [72, 10], [76, 22]], 3, 12, .95, .5); c.eye(57, 27, 4, 5, 4); c.eye(66, 27, 4, 5, 4); c.ball(64, 36, 4, 1.6, 4, 30, { flat: true, bias: -.5 });
    return c.render(['#581038 #a02058 #e05080 #f8a8b0', '#103020 #205838 #489048 #98c860', '#587848 #a0c078 #e0f0b0', '#805018 #f0d060', '#200818 #f83040']);
  },
};
// Bigger art for later bosses.
Object.assign(ART, {
  angler() {
    const c = new Clay(128, 96);
    c.ball(70, 52, 46, 34, 0, 0, { tex: .1 }); c.ball(84, 40, 30, 20, 0, 1, { tex: .08 }); c.poly([[108, 50], [127, 26], [122, 52], [127, 80]], 1, -2, .8, .2);
    c.poly([[60, 22], [72, 4], [84, 16], [94, 8], [98, 26]], 1, -2, .8, .3); c.poly([[72, 74], [88, 94], [96, 72]], 1, 6, .7, .2);
    c.ball(42, 62, 32, 20, 2, 9, { flat: true, bias: -.45 }); c.limb([[12, 66], [26, 83], [48, 87], [70, 76]], 5, 6, 0, 14, { tex: .1 }); c.limb([[14, 52], [30, 42], [52, 40], [72, 48]], 4, 5, 0, 14);
    for (let i = 0; i < 6; i++) { const x = 17 + i * 9; c.poly([[x, 45 - Math.min(i, 4 - i / 2)], [x + 6, 45], [x + 3, 60 + i % 2 * 5]], 3, 20, .98, .6); c.poly([[x + 2, 80 - Math.abs(3 - i)], [x + 8, 81], [x + 5, 64 + i % 2 * 5]], 3, 20, .6, .98); }
    c.ball(54, 30, 8, 8, 4, 16); c.eye(48, 26, 5, 8, 8); c.limb([[62, 22], [52, 6], [34, 3], [20, 12]], 1.8, 1, 0, 18); c.ball(18, 18, 8, 8, 6, 22, { bias: .25 });
    for (const [x, y] of [[92, 56], [104, 48], [98, 66], [86, 70]]) c.ball(x, y, 2.4, 2.4, 6, 10, { flat: true, bias: .1 });
    return c.render(['#0c1830 #183050 #285878 #4888a0 #88c0c8', '#201840 #403070 #7058a8 #a890d8', '#180818 #481028 #801838', '#a8a088 #e8e0c8 #ffffff', '#103040 #284858', '#080810 #f8f0a0', '#b87818 #f8c840 #f8f0a0 #ffffff']);
  },
  golem() {
    const c = new Clay(128, 96), t = { tex: .06 };
    for (const s of [-1, 1]) {
      const X = x => 64 + s * x;
      c.limb([[X(15), 70], [X(18), 88]], 9, 9, 0, 1, t); c.ball(X(20), 92, 14, 6, 0, 3); c.ball(X(36), 30, 14, 12, 0, 8, t); c.limb([[X(40), 36], [X(48), 54]], 8, 8, 1, 6); c.ball(X(50), 66, 13, 13, 0, 10, t);
      for (const y of [60, 67, 74]) c.limb([[X(41), y], [X(58), y]], 1, 1, 3, 24, { flat: true, bias: -.4 });
      c.limb([[X(16), 14], [X(20), 1]], 4.5, 4, 1, -2); c.ball(X(20), 2, 5, 2, 3, 2, { flat: true, bias: -.4 }); for (const y of [26, 34]) c.ball(X(36), y, 2, 2, 2, 24);
    }
    c.ball(64, 46, 30, 32, 0, 5, t); c.limb([[37, 32], [91, 32]], 2, 2, 2, 20); c.limb([[37, 74], [91, 74]], 2, 2, 2, 20); for (let i = 0; i < 7; i++) { c.ball(40 + i * 8, 32, 1.4, 1.4, 1, 26); c.ball(40 + i * 8, 74, 1.4, 1.4, 1, 26); }
    c.ball(64, 55, 18, 15, 3, 14, { flat: true, bias: -.5 }); c.ball(64, 58, 14, 11, 4, 18, { bias: .12, tex: .2 }); for (let i = 0; i < 5; i++) c.limb([[52 + i * 6, 42], [52 + i * 6, 69]], 1.1, 1.1, 1, 24);
    c.ball(64, 16, 14, 11, 0, 14, t); c.limb([[52, 9], [76, 9]], 2, 2, 2, 20); c.eye(54, 15, 5, 7, 4); c.eye(67, 15, 5, 7, 4);
    return c.render(['#201820 #403840 #685c60 #988880 #c8b8a0', '#181418 #383038 #605058 #908080', '#604010 #b07828 #f0c860', '#100810 #282028', '#a01810 #e85018 #f8a030 #f8f0a0', '#a03008 #f8e070'], '#100c14');
  },
});
export const monsterNames = () => Object.keys(ART);
const cache = {};
/** def is an enemies.json entry: "tint" reorders the colour channels. White gives the hit-flash silhouette. */
export function monsterCanvas({ art, tint = 'rgb' }, white = false) {
  const base = cache[art + tint] ||= tinted(ART[art](), tint);
  if (!white) return base;
  return cache[art + '!'] ||= (() => { const cv = document.createElement('canvas'); cv.width = base.width; cv.height = base.height; const c = cv.getContext('2d'); c.drawImage(base, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); return cv; })();
}
function tinted(cv, tint) {
  if (tint === 'rgb') return cv;
  const c = cv.getContext('2d'), im = c.getImageData(0, 0, cv.width, cv.height), p = im.data, [r, g, b] = [...tint].map(k => 'rgb'.indexOf(k));
  for (let i = 0; i < p.length; i += 4) { const px = [p[i], p[i + 1], p[i + 2]]; p[i] = px[r]; p[i + 1] = px[g]; p[i + 2] = px[b]; }
  c.putImageData(im, 0, 0); return cv;
}
/** 16x16 thumbnail of the head and shoulders for the turn-order strip. */
export function monsterIcon(def) {
  return cache[def.art + (def.tint || '') + '~'] ||= (() => {
    const src = monsterCanvas(def), cv = document.createElement('canvas'); cv.width = cv.height = 16;
    const c = cv.getContext('2d'), side = Math.min(48, src.height * .75); c.imageSmoothingQuality = 'high';
    c.drawImage(src, (src.width - side) / 2, 0, side, side, 0, 0, 16, 16); return cv;
  })();
}
