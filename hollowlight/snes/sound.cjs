// Step 1b of the build: takes the songs and effects out of the web game's js/audio.js. An effect is a function that plays tones: here the tones are written down instead.
const fs = require('fs'), path = require('path');
let src = fs.readFileSync(path.join(__dirname, '../js/audio.js'), 'utf8').replace(/^export /gm, '').replace('function tone(', 'function tone_(').replace('function noise(', 'function noise_(');
src += `;let rec = []; function tone(t, f0, len, { type = 'square', vol = .2, f1 = f0 } = {}) { rec.push({ kind: 'tone', t, f0, f1, len, type, vol }); }
function noise(t, len, { vol = .2, f0 = 4000, f1 = f0 } = {}) { rec.push({ kind: 'noise', t, f0, f1, len, vol }); }
return { songs: SONGS, effects: Object.fromEntries(Object.entries(SFX).map(([k, f]) => { rec = []; f(0); return [k, rec]; })) };`;
fs.mkdirSync(path.join(__dirname, 'build'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'build/sound.json'), JSON.stringify(new Function('window', src)({})));
