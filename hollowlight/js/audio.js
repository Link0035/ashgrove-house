// Web Audio chiptune: every sound is synthesised, there are no audio files.
let ac, master, musicBus, noiseBuf, song = null, timer = 0;
export const audio = { muted: false };

/** Must first be called from a click or key press (browser rule). */
export function unlockAudio() {
  if (ac) { ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = audio.muted ? 0 : .5; master.connect(ac.destination);
  // short feedback echo, the signature SNES colour
  const echo = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(), lp = ac.createBiquadFilter();
  echo.delayTime.value = .19; fb.gain.value = .32; wet.gain.value = .28; lp.type = 'lowpass'; lp.frequency.value = 2400;
  musicBus = ac.createGain(); musicBus.gain.value = .5; musicBus.connect(master); musicBus.connect(echo);
  echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(wet); wet.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  if (song) startSong(song);
}
export function setMuted(m) { audio.muted = m; if (master) master.gain.value = m ? 0 : .5; }
export function pauseAudio(p) { if (ac) p ? ac.suspend() : ac.resume(); }

function tone(t, f0, len, { type = 'square', vol = .2, f1 = f0, bus = master, attack = .004 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + len);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .02);
}
function noise(t, len, { vol = .2, f0 = 4000, f1 = f0, bus = master, type = 'lowpass' } = {}) {
  const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter();
  s.buffer = noiseBuf; q.type = type; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len);
  s.connect(q); q.connect(g); g.connect(bus); s.start(t, Math.random() * .5, len + .02);
}
/** Two slightly detuned saws through a filter that opens on the attack; held notes get some vibrato. */
function brass(t, f, len, vol, bus) {
  const g = ac.createGain(), q = ac.createBiquadFilter(), end = t + len; q.type = 'lowpass';
  q.frequency.setValueAtTime(900, t); q.frequency.linearRampToValueAtTime(4200, t + .035); q.frequency.exponentialRampToValueAtTime(1900, end);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.linearRampToValueAtTime(vol * .7, t + len * .75); g.gain.linearRampToValueAtTime(.0001, end);
  q.connect(g); g.connect(bus);
  const lfo = len > .3 && ac.createOscillator(), depth = lfo && ac.createGain();
  if (lfo) { lfo.frequency.value = 6; depth.gain.setValueAtTime(0, t + .15); depth.gain.linearRampToValueAtTime(9, t + .35); lfo.connect(depth); lfo.start(t); lfo.stop(end); }
  for (const cents of [-7, 7]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = cents; if (lfo) depth.connect(o.detune); o.connect(q); o.start(t); o.stop(end + .02); }
}
const arp = (t, notes, gap, o) => notes.forEach((n, i) => tone(t + i * gap, hz(n), gap * 2.2, o));
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** 'c4', 'f#3', 'bb2' -> frequency */
function hz(n) { const m = /^([a-g])([#b]?)(\d)$/.exec(n); return 440 * 2 ** ((NOTE[m[1]] + (m[2] === '#') - (m[2] === 'b') + (m[3] - 4) * 12 - 9) / 12); }

const SFX = {
  cursor: t => tone(t, 1100, .05, { vol: .1 }),
  confirm: t => { tone(t, 880, .06, { vol: .12 }); tone(t + .05, 1320, .1, { vol: .12 }); },
  cancel: t => tone(t, 520, .12, { f1: 260, vol: .13 }),
  deny: t => { tone(t, 150, .09, { vol: .16 }); tone(t + .1, 130, .12, { vol: .16 }); },
  blip: t => tone(t, 620, .025, { vol: .045 }),
  bump: t => tone(t, 110, .07, { type: 'triangle', f1: 70, vol: .3 }),
  door: t => { noise(t, .1, { f0: 900, f1: 200, vol: .3 }); tone(t + .08, 160, .16, { type: 'triangle', f1: 90, vol: .3 }); },
  stairs: t => [0, .1, .2, .3].forEach((d, i) => noise(t + d, .06, { f0: 900 - i * 150, vol: .22 - i * .04 })),
  chest: t => { noise(t, .08, { f0: 1500, vol: .16 }); arp(t + .1, ['g4', 'c5', 'e5', 'g5', 'c6'], .07, { vol: .12 }); },
  encounter: t => { for (let i = 0; i < 6; i++) tone(t + i * .06, 300 + i * 130, .09, { type: 'sawtooth', f1: 200 + i * 60, vol: .13 }); noise(t, .45, { f0: 500, f1: 6000, vol: .15 }); },
  slash: t => { noise(t, .13, { f0: 7000, f1: 900, vol: .3, type: 'bandpass' }); tone(t + .05, 200, .1, { f1: 70, vol: .16 }); },
  hurt: t => { noise(t, .12, { f0: 1800, f1: 200, vol: .3 }); tone(t, 180, .14, { f1: 60, vol: .18 }); },
  fire: t => { noise(t, .5, { f0: 300, f1: 3200, vol: .3 }); tone(t, 90, .45, { type: 'sawtooth', f1: 240, vol: .1 }); },
  ice: t => arp(t, ['e6', 'b6', 'g6', 'e7', 'd7'], .05, { type: 'triangle', vol: .2 }),
  light: t => { arp(t, ['c5', 'g5', 'c6', 'e6', 'g6', 'c7'], .05, { vol: .1 }); noise(t, .4, { f0: 3000, f1: 9000, vol: .06, type: 'highpass' }); },
  heal: t => arp(t, ['e5', 'g#5', 'b5', 'e6'], .08, { type: 'triangle', vol: .24 }),
  coin: t => { tone(t, 1320, .07, { vol: .11 }); tone(t + .06, 1976, .2, { vol: .11 }); noise(t, .04, { f0: 8000, vol: .06, type: 'highpass' }); },
  rest: t => [['e5', 0, .3], ['c5', .3, .3], ['g4', .6, .3], ['c5', .9, .3], ['a4', 1.2, .3], ['b4', 1.5, .3], ['c5', 1.8, .8]].forEach(([n, d, l]) => { tone(t + d, hz(n), l + .15, { type: 'triangle', vol: .24 }); tone(t + d, hz(n) / 2, l + .15, { vol: .04 }); }),
  guard: t => { tone(t, 330, .2, { type: 'triangle', vol: .25 }); tone(t + .03, 660, .25, { vol: .07 }); },
  fall: t => tone(t, 500, .4, { type: 'sawtooth', f1: 50, vol: .14 }),
  whistle: t => { tone(t, 1500, .12, { type: 'triangle', f1: 2300, vol: .22 }); tone(t + .16, 2300, .26, { type: 'triangle', f1: 1700, vol: .22 }); [.42, .52, .66].forEach(d => tone(t + d, 900, .07, { f1: 1300, vol: .07 })); },
  dismount: t => { tone(t, 1300, .08, { f1: 800, vol: .08 }); noise(t + .08, .1, { f0: 700, vol: .2 }); },
  takeoff: t => { noise(t, 1.1, { f0: 200, f1: 2400, vol: .22 }); tone(t, 60, 1.1, { type: 'sawtooth', f1: 180, vol: .1 }); arp(t + .2, ['d4', 'a4', 'd5', 'f#5', 'a5'], .1, { vol: .08 }); },
  land: t => { noise(t, .9, { f0: 1800, f1: 160, vol: .2 }); tone(t, 170, .9, { type: 'sawtooth', f1: 55, vol: .1 }); },
  save: t => arp(t, ['c5', 'e5', 'g5', 'b5', 'c6'], .09, { type: 'triangle', vol: .22 }),
  victory: t => [['g4', 0, .1], ['c5', .12, .1], ['e5', .24, .1], ['g5', .36, .28], ['e5', .66, .1], ['g5', .8, .7]].forEach(([n, d, l]) => { tone(t + d, hz(n), l + .06, { vol: .15 }); tone(t + d, hz(n) / 2, l + .06, { type: 'triangle', vol: .22 }); }),
};
export const sfxNames = () => Object.keys(SFX);
export function sfx(name) { if (ac && ac.state === 'running') SFX[name]?.(ac.currentTime + .005); }

// ---- music: one string per voice, "note:sixteenths", "-" is a rest ----
/** One bar per chord: four notes played up and back down. */
const roll = (...chords) => chords.map(s => { const [a, b, c, d] = s.split(' '); return [a, b, c, d, c, b, a, b].map(n => n + ':2').join(' '); }).join(' ');
/** One bar per root note, in driving eighths with the octave on top. */
const drive = (...roots) => roots.map(n => [0, 0, 1, 0, 0, 0, 1, 0].map(o => n.replace(/\d/, d => +d + o) + ':2').join(' ')).join(' ');
/** One bar per chord: its four notes racing up and down in sixteenths. */
const run = (...chords) => chords.map(s => { const n = s.split(' '); return [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 2, 3, 2, 1].map(i => n[i] + ':1').join(' '); }).join(' ');
/** One bar per note: brass hits on a 3-3-2 beat. */
const stab = (...notes) => notes.map(n => [3, 3, 2, 3, 3, 2].map(l => `${n}:${l}`).join(' ')).join(' ');
/** One bar per root: a galloping bass that jumps to the octave. */
const gallop = (...roots) => roots.map(n => { const up = n.replace(/\d/, d => +d + 1); return [n + ':2', n + ':1', n + ':1', up + ':2', n + ':2', n + ':2', n + ':1', n + ':1', up + ':2', n + ':2'].join(' '); }).join(' ');
const SONGS = {
  spire: { bpm: 84, voices: [
    ['square', .05, 'b4:12 a4:4 g4:12 f#4:4 e4:16 d#4:12 -:4 b4:8 e5:8 d5:8 c5:8 a4:16 b4:12 -:4'],
    ['triangle', .16, roll('e3 b3 e4 g4', 'c3 g3 c4 e4', 'a2 e3 a3 c4', 'b2 f#3 b3 d#4', 'e3 b3 e4 g4', 'c3 g3 c4 e4', 'a2 e3 a3 c4', 'b2 f#3 b3 d#4')],
    ['triangle', .3, 'e2:16 c2:16 a2:16 b2:16 e2:16 c2:16 a2:16 b2:16']] },
  final: { bpm: 164, drums: 'k.kks.h.k.kks.sh', voices: [
    ['sawtooth', .07, 'e5:6 f#5:2 g5:4 b5:4 a5:6 g5:2 f#5:8 g5:6 a5:2 b5:4 g5:4 f#5:8 d#5:8 e5:6 d5:2 c5:4 e5:4 d5:6 c5:2 b4:8 c5:4 b4:4 a4:4 c5:4 b4:16'],
    ['square', .045, roll('e4 g4 b4 e5', 'd4 f#4 a4 d5', 'e4 g4 b4 e5', 'd#4 f#4 b4 d#5', 'c4 e4 g4 c5', 'b3 d4 g4 b4', 'a3 c4 e4 a4', 'b3 d#4 f#4 b4')],
    ['triangle', .36, drive('e2', 'd2', 'g2', 'b2', 'c2', 'g2', 'a2', 'b2')]] },
  ending: { bpm: 92, voices: [
    ['triangle', .26, 'd5:4 g5:4 b5:4 a5:4 g5:6 f#5:2 e5:8 c5:4 e5:4 g5:4 f#5:4 e5:4 d5:12 b4:4 d5:4 g5:4 f#5:4 e5:6 d5:2 c5:8 a4:4 c5:4 e5:4 d5:4 g5:12 -:4'],
    ['square', .045, roll('g3 b3 d4 g4', 'e3 g3 b3 e4', 'c3 e3 g3 c4', 'g3 b3 d4 g4', 'e3 g3 b3 e4', 'a3 c4 e4 a4', 'd3 f#3 a3 d4', 'g3 b3 d4 g4')],
    ['triangle', .3, 'g2:16 e2:16 c2:16 g2:16 e2:16 a2:16 d2:16 g2:16']] },
  ride: { bpm: 138, drums: 'k.hhs.h.k.hhs.hh', voices: [
    ['square', .1, 'g4:2 c5:2 e5:2 c5:2 g5:4 e5:4 f5:2 e5:2 d5:2 b4:2 d5:8 e5:2 c5:2 a4:2 c5:2 e5:4 a5:4 g5:2 f5:2 e5:2 d5:2 c5:8 a5:4 g5:2 e5:2 f5:4 a5:4 g5:4 e5:2 c5:2 d5:4 g4:4 a4:2 b4:2 c5:2 d5:2 e5:4 c5:4 d5:4 b4:4 c5:8'],
    ['square', .035, roll('c4 e4 g4 c5', 'g3 b3 d4 g4', 'a3 c4 e4 a4', 'g3 b3 d4 g4', 'f3 a3 c4 f4', 'c4 e4 g4 c5', 'a3 c4 e4 a4', 'g3 b3 d4 g4')],
    ['triangle', .32, 'c3:4 g2:4 c3:4 g2:4 g2:4 d2:4 g2:4 d2:4 a2:4 e2:4 a2:4 e2:4 g2:4 g2:4 c3:8 f2:4 f2:4 f2:4 f2:4 c3:4 c3:4 g2:4 g2:4 a2:4 a2:4 a2:4 e2:4 g2:4 g2:4 c3:8']] },
  flight: { bpm: 116, drums: 'k...h.s.k.k.h.s.', voices: [
    ['square', .1, 'd5:8 a5:6 g5:2 f#5:8 d5:4 e5:4 f#5:6 g5:2 a5:4 b5:4 a5:16 b5:8 a5:4 g5:4 f#5:8 d5:8 e5:6 f#5:2 g5:4 f#5:4 e5:16'],
    ['triangle', .12, roll('d3 a3 d4 f#4', 'b2 f#3 b3 d4', 'g3 b3 d4 g4', 'd3 a3 d4 f#4', 'g3 b3 d4 g4', 'd3 a3 d4 f#4', 'e3 g3 b3 e4', 'a3 c#4 e4 a4')],
    ['triangle', .3, 'd2:8 d2:8 b2:8 b2:8 g2:8 g2:8 d2:8 a2:8 g2:8 g2:8 d2:8 d2:8 e2:8 e2:8 a2:8 a2:8']] },
  town: { bpm: 92, voices: [
    ['triangle', .26, 'e5:6 d5:2 b4:4 g4:4 a4:6 b4:2 c5:4 e5:4 d5:6 c5:2 b4:4 g4:4 a4:12 -:4 e5:6 f#5:2 g5:4 e5:4 d5:6 e5:2 b4:8 c5:6 b4:2 a4:4 f#4:4 g4:12 -:4'],
    ['square', .05, 'g3:2 b3:2 d4:2 b3:2 g3:2 b3:2 d4:2 b3:2 a3:2 c4:2 e4:2 c4:2 a3:2 c4:2 e4:2 c4:2 g3:2 b3:2 d4:2 b3:2 e3:2 g3:2 b3:2 g3:2 f#3:2 a3:2 d4:2 a3:2 f#3:2 a3:2 d4:2 a3:2 e3:2 g3:2 b3:2 g3:2 e3:2 g3:2 b3:2 g3:2 g3:2 b3:2 d4:2 b3:2 g3:2 b3:2 d4:2 b3:2 a3:2 c4:2 e4:2 c4:2 d3:2 f#3:2 a3:2 f#3:2 g3:2 b3:2 d4:2 b3:2 g3:8'],
    ['triangle', .3, 'g2:8 g2:8 a2:8 a2:8 g2:8 e2:8 d2:8 d2:8 e2:8 e2:8 g2:8 g2:8 a2:8 d2:8 g2:8 g2:8']] },
  world: { bpm: 126, drums: 'k.h.s.h.k.k.s.hh', voices: [
    ['square', .1, 'a4:6 e5:2 d5:4 c5:4 b4:6 g4:2 b4:8 c5:6 a4:2 c5:4 e5:4 d5:12 e5:4 f5:6 e5:2 d5:4 c5:4 e5:6 d5:2 c5:4 b4:4 a4:6 b4:2 g#4:8 a4:16'],
    ['sawtooth', .035, 'a3:4 c4:4 e4:4 c4:4 g3:4 b3:4 d4:4 b3:4 f3:4 a3:4 c4:4 a3:4 g3:4 b3:4 d4:4 b3:4 f3:4 a3:4 c4:4 a3:4 c4:4 e4:4 g4:4 e4:4 e3:4 g#3:4 b3:4 g#3:4 a3:4 c4:4 e4:8'],
    ['triangle', .32, 'a2:4 a2:2 a2:2 a2:4 e2:4 g2:4 g2:2 g2:2 g2:4 d2:4 f2:4 f2:2 f2:2 f2:4 c3:4 g2:4 g2:2 g2:2 g2:4 b2:4 f2:4 f2:2 f2:2 f2:4 f2:4 c3:4 c3:2 c3:2 c3:4 g2:4 e2:4 e2:2 e2:2 e2:4 e2:4 a2:4 a2:2 a2:2 a2:8']] },
  // a music box of a waltz, twelve sixteenths to the bar, that has been round a few times too often
  show: { bpm: 104, voices: [
    ['square', .075, 'd5:4 f5:2 e5:2 d5:4 a5:8 g#5:4 a5:4 bb5:2 a5:2 g5:4 f5:12 e5:4 g5:2 f5:2 e5:4 bb5:8 a5:4 g5:4 f5:2 e5:2 c#5:4 d5:8 -:4 f5:4 a5:2 g5:2 f5:4 c6:8 b5:4 c6:4 d6:2 c6:2 bb5:4 a5:12 bb5:4 a5:4 g5:4 f5:4 e5:4 d5:4 c#5:4 e5:4 g5:4 d5:12'],
    ['triangle', .12, '-:4 a4:4 a4:4 -:4 a4:4 a4:4 -:4 bb4:4 bb4:4 -:4 a4:4 a4:4 -:4 g4:4 g4:4 -:4 g4:4 g4:4 -:4 g4:4 g4:4 -:4 f4:4 f4:4 -:4 a4:4 a4:4 -:4 a4:4 a4:4 -:4 bb4:4 bb4:4 -:4 a4:4 a4:4 -:4 bb4:4 bb4:4 -:4 a4:4 a4:4 -:4 g4:4 g4:4 -:4 f4:4 f4:4'],
    ['triangle', .3, 'd3:12 f2:12 g2:12 d3:12 a2:12 c#3:12 a2:12 d3:12 f2:12 a2:12 bb2:12 f2:12 g2:12 d3:12 a2:12 d3:12']] },
  cave: { bpm: 72, voices: [
    ['triangle', .2, 'd4:8 -:4 f4:4 e4:8 -:8 c#4:8 -:4 e4:4 d4:12 -:4 bb3:8 -:4 d4:4 a3:8 -:8 g3:8 a3:8 d3:16'],
    ['triangle', .3, 'd2:16 c2:16 a2:16 d2:16 bb2:16 a2:16 g2:8 a2:8 d2:16'],
    ['square', .03, '-:6 a5:2 -:14 f5:2 -:20 d5:2 -:14 a4:4']] },
  // Battle songs open with two bars that are played once; after "|" the song repeats.
  battle: { bpm: 168, drums: ['k.ssk.s.k.ssk.ss', 'k.ssk.s.k.s.ssss', 'k.hhs.k.k.khs.hh', 'k.hhs.k.k.khs.hh', 'k.hhs.k.k.khs.hh', 'k.hhs.k.k.khs.ss'], drumLoop: 2, voices: [
    ['brass', .15, 'd5:3 d5:3 a4:2 d5:3 e5:3 f5:2 g5:3 g5:3 f5:2 e5:4 a5:4 | d5:6 a4:2 d5:4 e5:4 f5:6 e5:2 d5:4 a4:4 bb4:6 d5:2 f5:4 bb5:4 a5:3 g5:3 e5:2 g5:8 a5:6 f5:2 d5:4 f5:4 g5:6 f5:2 d5:4 bb4:4 d5:4 f5:4 e5:4 g5:4 a5:4 g5:2 e5:2 c#5:8 c6:8 a5:4 f5:4 g5:6 a5:2 g5:4 e5:4 bb5:8 a5:4 g5:4 a5:6 f5:2 d5:8 f5:3 f5:3 f5:2 g5:4 a5:4 g5:3 g5:3 g5:2 a5:4 bb5:4 a5:12 g5:4 e5:4 c#5:4 a4:4 c#5:4'],
    ['brass', .07, 'a4:3 a4:3 f4:2 a4:3 c5:3 d5:2 bb4:3 bb4:3 a4:2 c#5:4 e5:4 | ' + stab('f4', 'f4', 'd4', 'e4', 'f4', 'g4', 'f4', 'e4') + ' ' + stab('a4', 'g4', 'g4', 'f4', 'd4', 'e4', 'e4', 'e4')],
    ['square', .032, run('d4 f4 a4 d5', 'd4 f4 a4 d5') + ' | ' + run('d4 f4 a4 d5', 'd4 f4 a4 d5', 'bb3 d4 f4 bb4', 'c4 e4 g4 c5', 'd4 f4 a4 d5', 'g3 bb3 d4 g4', 'bb3 d4 f4 bb4', 'a3 c#4 e4 a4', 'f4 a4 c5 f5', 'c4 e4 g4 c5', 'g4 bb4 d5 g5', 'd4 f4 a4 d5', 'bb3 d4 f4 bb4', 'c4 e4 g4 c5', 'a3 c#4 e4 a4', 'a3 c#4 e4 a4')],
    ['triangle', .38, gallop('d2', 'a2') + ' | ' + gallop('d2', 'd2', 'bb2', 'c2', 'd2', 'g2', 'bb2', 'a2', 'f2', 'c2', 'g2', 'd2', 'bb2', 'c2', 'a2', 'a2')]] },
  boss: { bpm: 180, drums: ['k...k...k.k.ssss', 'k...k...ssssssss', 'k.ksk.ksk.kss.ks', 'k.ksk.ksk.kss.ks', 'k.ksk.ksk.kss.ks', 'k.ksk.ksk.ksssss'], drumLoop: 2, voices: [
    ['brass', .15, 'c5:2 c5:1 c5:1 c5:4 db5:4 c5:4 c5:2 c5:1 c5:1 eb5:4 d5:4 b4:4 | c5:2 c5:1 c5:1 g5:4 f#5:4 g5:4 eb5:6 d5:2 c5:8 ab5:6 g5:2 eb5:4 c5:4 b4:4 d5:4 g5:4 f5:4 eb5:2 eb5:1 eb5:1 c6:4 b5:4 c6:4 ab5:6 g5:2 f5:4 c5:4 db5:4 f5:4 ab5:4 f5:4 g5:12 g4:4 ab5:8 c6:4 eb6:4 d6:6 c6:2 bb5:4 f5:4 g5:6 ab5:2 g5:4 eb5:4 c5:4 d5:4 eb5:4 g5:4 c6:6 bb5:2 ab5:4 eb5:4 f5:4 g5:4 ab5:4 c6:4 db6:8 c6:4 ab5:4 b5:8 g5:8'],
    ['brass', .075, 'g4:2 g4:1 g4:1 g4:4 ab4:4 g4:4 g4:2 g4:1 g4:1 g4:4 g4:4 g4:4 | ' + stab('eb4', 'g4', 'eb4', 'd4', 'g4', 'f4', 'f4', 'd4') + ' ' + stab('c4', 'd4', 'eb4', 'eb4', 'eb4', 'f4', 'f4', 'd4')],
    ['square', .034, run('c4 eb4 g4 c5', 'c4 eb4 g4 b4') + ' | ' + run('c4 eb4 g4 c5', 'c4 eb4 g4 c5', 'ab3 c4 eb4 ab4', 'g3 b3 d4 g4', 'c4 eb4 g4 c5', 'f4 ab4 c5 f5', 'db4 f4 ab4 db5', 'g3 b3 d4 g4', 'ab3 c4 eb4 ab4', 'bb3 d4 f4 bb4', 'c4 eb4 g4 c5', 'c4 eb4 g4 c5', 'ab3 c4 eb4 ab4', 'f4 ab4 c5 f5', 'db4 f4 ab4 db5', 'g3 b3 d4 g4')],
    ['triangle', .4, gallop('c2', 'g2') + ' | ' + gallop('c2', 'c2', 'ab2', 'g2', 'c2', 'f2', 'db2', 'g2', 'ab2', 'bb2', 'c2', 'c2', 'ab2', 'f2', 'db2', 'g2')]] },
};
export const songNames = () => Object.keys(SONGS);
/** Notes that do not parse and voices that drift apart, for the data check. */
export const songProblems = () => Object.entries(SONGS).flatMap(([name, s]) => {
  const bad = [], parts = s.voices.map(v => v[2].split(' | ').map(p => p.split(' ').reduce((sum, n) => { if (!/^([a-g][#b]?\d|-):\d+$/.test(n)) bad.push(`song ${name}: bad note "${n}"`); return sum + +n.split(':')[1]; }, 0)).join('|'));
  const intro = +parts.find(p => p.includes('|'))?.split('|')[0] || 0;
  if (parts.some(p => intro && (p !== parts[0])) || intro !== (s.drumLoop || 0) * 16) bad.push(`song ${name}: voices of different length (${parts.join(', ')})`);
  if (s.drums && [s.drums].flat().some(d => d.length !== 16)) bad.push(`song ${name}: a drum bar is not 16 steps`);
  return bad;
});
const DRUM = {
  k: t => tone(t, 130, .13, { type: 'triangle', f1: 40, vol: .7, bus: musicBus }),
  s: t => noise(t, .12, { f0: 5000, f1: 1200, vol: .22, bus: musicBus }),
  h: t => noise(t, .035, { f0: 8000, vol: .07, type: 'highpass', bus: musicBus }),
};
/** Switch the looping track. Playing the current track again does nothing. */
export function music(name) { if (name === song) return; song = name; clearInterval(timer); if (ac && name) startSong(name); }
function startSong(name) {
  clearInterval(timer);
  const s = SONGS[name], six = 60 / s.bpm / 4, start = ac.currentTime + .08;
  const heads = s.voices.map(([type, vol, str]) => {
    const raw = str.split(' '), loop = Math.max(0, raw.indexOf('|'));                   // the intro before "|" is played once
    return { type, vol, i: 0, t: start, loop, notes: raw.filter(n => n !== '|').map(n => { const [p, l] = n.split(':'); return [p, +l * six]; }) };
  });
  const bars = [s.drums || []].flat(), first = s.drumLoop || 0, hit = n => { const bar = n >> 4; return bars[bar < bars.length ? bar : first + (bar - first) % (bars.length - first)][n & 15]; };
  let step = 0;
  const schedule = () => {
    const until = ac.currentTime + .25;
    for (const h of heads) while (h.t < until) {
      const [p, l] = h.notes[h.i++]; if (h.i === h.notes.length) h.i = h.loop;
      if (p !== '-' && h.t >= ac.currentTime) if (h.type === 'brass') brass(h.t, hz(p), l * .96, h.vol, musicBus); else tone(h.t, hz(p), l * .95, { type: h.type, vol: h.vol, bus: musicBus, attack: .012 });
      h.t += l;
    }
    if (s.drums) while (start + step * six < until) { const t = start + step * six; if (t >= ac.currentTime) DRUM[hit(step)]?.(t); step++; }
  };
  schedule(); timer = setInterval(schedule, 60);
}
