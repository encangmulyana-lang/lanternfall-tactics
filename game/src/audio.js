// Tiny original WebAudio synth — no audio files, works offline.
let actx = null;
let enabled = true;

function setSound(on) { enabled = on; }
function soundOn() { return enabled; }

function tone(freq, dur = 0.12, type = 'sine', gain = 0.06, when = 0) {
  if (!enabled) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime + when;
    const osc = actx.createOscillator();
    const amp = actx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(actx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* audio is decoration; never break a turn */ }
}

const sfx = {
  select: () => tone(660, 0.07, 'triangle'),
  move: () => { tone(330, 0.08, 'triangle'); tone(440, 0.08, 'triangle', 0.05, 0.07); },
  hit: () => { tone(160, 0.16, 'sawtooth', 0.07); tone(90, 0.2, 'square', 0.05, 0.03); },
  shoot: () => tone(980, 0.14, 'triangle', 0.05),
  heal: () => { tone(523, 0.14, 'sine'); tone(784, 0.18, 'sine', 0.06, 0.1); },
  death: () => { tone(392, 0.2, 'triangle'); tone(262, 0.3, 'triangle', 0.06, 0.14); },
  turn: () => tone(494, 0.1, 'triangle', 0.045),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.07, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.26, 'triangle', 0.06, i * 0.15)),
};
