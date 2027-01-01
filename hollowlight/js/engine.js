// Core engine: canvas, fixed-step 60fps loop and the game state machine.

export const W = 256, H = 224, TILE = 16;   // SNES resolution
export const canvas = document.getElementById('screen');
canvas.width = W; canvas.height = H;
export const ctx = canvas.getContext('2d', { alpha: false });
ctx.imageSmoothingEnabled = false;

/** The game states. Each one is registered by its own module. */
export const State = Object.freeze({ OVERWORLD: 'OVERWORLD', BATTLE: 'BATTLE', DIALOGUE: 'DIALOGUE', MENU: 'MENU', SHOP: 'SHOP', ENDING: 'ENDING' });

/**
 * State machine with a stack, so DIALOGUE and MENU can sit on top of OVERWORLD.
 * A state is { enter(params), exit(result), resume(result), update(), draw(ctx), overlay }.
 * Only the top state updates. When it has overlay:true the state below is drawn first.
 */
export const machine = {
  states: {}, stack: [],
  register(name, state) { this.states[name] = state; },
  get current() { return this.stack[this.stack.length - 1]; },
  /** Drop everything and start this state. */
  change(name, params) {
    while (this.stack.length) this.states[this.stack.pop()].exit?.();
    this.push(name, params);
  },
  push(name, params) { this.stack.push(name); this.states[name].enter?.(params); },
  /** Close the top state and hand its result to the one below. */
  pop(result) {
    this.states[this.stack.pop()].exit?.(result);
    if (this.current) this.states[this.current].resume?.(result);
  },
  update() { if (this.current) this.states[this.current].update(); },
  draw(c) {
    let i = this.stack.length - 1;
    while (i > 0 && this.states[this.stack[i]].overlay) i--;
    for (; i < this.stack.length; i++) this.states[this.stack[i]].draw(c);
  },
};

/** Screen transition: covers the screen, runs `mid`, then uncovers it. Input waits meanwhile. */
export const fade = {
  t: 0, len: 0, kind: 'black', mid: null, done: true,
  start(mid, kind = 'black', len = 16) { if (!this.done) return; Object.assign(this, { t: 0, len, kind, mid, done: false }); },
  update() {
    if (this.done) return;
    if (++this.t === this.len) this.mid?.();
    if (this.t >= this.len * 2) this.done = true;
  },
  draw(c) {
    if (this.done) return;
    const k = 1 - Math.abs(this.t - this.len) / this.len;      // 0 clear .. 1 covered
    if (this.kind === 'battle' && this.t < this.len) {         // closing bars
      c.fillStyle = '#000';
      for (let y = 0; y < H; y += 8) { const w = Math.ceil(W * k); c.fillRect((y / 8) % 2 ? W - w : 0, y, w, 8); }
    } else {                                                   // stepped like SNES brightness
      c.fillStyle = `rgba(0,0,0,${Math.round(k * 15) / 15})`; c.fillRect(0, 0, W, H);
    }
  },
};

const STEP = 1000 / 60;
export const stats = { fps: 60, frame: 0 };

/** Fixed 60 updates per second, whatever the monitor's refresh rate. */
export function startLoop(beforeUpdate, afterUpdate) {
  let last = performance.now(), acc = 0, count = 0, mark = last;
  const tick = now => {
    requestAnimationFrame(tick);
    acc = Math.min(acc + now - last, STEP * 5); last = now;    // cap: never spiral after a pause
    let ran = false;
    while (acc >= STEP - 0.5) {                                 // tolerate timer jitter; the debt carries over
      acc -= STEP; ran = true; stats.frame++;
      beforeUpdate(); fade.update();
      if (fade.done) machine.update();
      afterUpdate();
    }
    if (ran) { machine.draw(ctx); fade.draw(ctx); count++; }
    if (now - mark >= 1000) { stats.fps = Math.round(count * 1000 / (now - mark)); count = 0; mark = now; }
  };
  requestAnimationFrame(tick);
}
