// Keyboard, touch and gamepad mapped to one virtual pad.
const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'a', Enter: 'a', Space: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b', ShiftLeft: 'b', ShiftRight: 'b', KeyC: 'menu', KeyM: 'map', Tab: 'map',
};
const PAD = { 0: 'a', 1: 'b', 2: 'b', 3: 'menu', 8: 'map', 9: 'menu', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const down = { key: new Set(), touch: new Set(), pad: new Set() };
const sources = Object.values(down);
let held = {}, fresh = {}, queued = new Set();

const press = (src, b) => { if (!down[src].has(b)) { down[src].add(b); queued.add(b); } };

export const input = {
  /** Is the button down right now? */
  held: b => !!held[b],
  /** Did it go down this frame? */
  pressed: b => !!fresh[b],
  /** Most recent direction still held, or null. */
  dir: () => order.find(d => held[d]) || null,
  /** Pressed, or auto-repeating while held: for menus. */
  repeat: b => !!fresh[b] || (held[b] > 18 && held[b] % 6 === 0),
  clear() { sources.forEach(s => s.clear()); queued.clear(); held = {}; fresh = {}; },
};
let order = ['up', 'down', 'left', 'right'];

export function pollInput() {
  down.pad.clear();
  for (const p of navigator.getGamepads?.() || []) {
    if (!p) continue;
    p.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) down.pad.add(PAD[i]); });
    const [x = 0, y = 0] = p.axes;
    if (x < -.5) down.pad.add('left'); if (x > .5) down.pad.add('right');
    if (y < -.5) down.pad.add('up'); if (y > .5) down.pad.add('down');
  }
  const now = {}; fresh = {};
  // `queued` keeps taps that began and ended between two frames
  for (const b of new Set([...queued, ...sources.flatMap(s => [...s])])) {
    now[b] = queued.has(b) ? 1 : (held[b] || 0) + 1;           // let go and pressed again between two frames is a new press
    if (now[b] === 1) { fresh[b] = true; if (order.includes(b)) order = [b, ...order.filter(o => o !== b)]; }
  }
  held = now; queued.clear();
}

export function initInput(touchRoot) {
  addEventListener('keydown', e => {
    const b = KEYS[e.code];
    if (!b || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('button') && b === 'a') return;     // let focused page buttons work
    e.preventDefault(); if (!e.repeat) press('key', b);
  });
  addEventListener('keyup', e => { if (KEYS[e.code]) down.key.delete(KEYS[e.code]); });
  addEventListener('blur', () => input.clear());
  const pads = [...touchRoot.querySelectorAll('[data-btn]')], live = new Map();
  const refresh = () => {
    const on = new Set(live.values());
    for (const b of [...down.touch]) if (!on.has(b)) down.touch.delete(b);
    on.forEach(b => press('touch', b));
    pads.forEach(p => p.classList.toggle('on', on.has(p.dataset.btn)));
  };
  const at = e => {                                            // sliding a thumb across the pad changes direction
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-btn]');
    if (hit) live.set(e.pointerId, hit.dataset.btn); else live.delete(e.pointerId);
    refresh();
  };
  touchRoot.addEventListener('pointerdown', e => { e.target.releasePointerCapture?.(e.pointerId); e.preventDefault(); at(e); });
  touchRoot.addEventListener('pointermove', e => { if (live.has(e.pointerId) || e.buttons) at(e); });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { live.delete(e.pointerId); refresh(); });
  touchRoot.addEventListener('contextmenu', e => e.preventDefault());
}
