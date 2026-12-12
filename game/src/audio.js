// audio.js — WebAudio synth sounds, no audio files. One clear job: sound effects.
// Every sound is a tiny oscillator envelope; nothing is fetched or decoded.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function sfx(name) {
  if (muted) return;
  switch (name) {
    case 'hit': tone(220, 0.12, 'square', 0.10, 90); break;
    case 'kill': tone(180, 0.25, 'sawtooth', 0.10, 40); tone(90, 0.3, 'triangle', 0.10, 30, 0.05); break;
    case 'hurt': tone(140, 0.18, 'sawtooth', 0.12, 60); break;
    case 'block': tone(520, 0.08, 'triangle', 0.10, 700); break;
    case 'power': tone(440, 0.15, 'sine', 0.10, 880); tone(660, 0.2, 'sine', 0.08, 990, 0.08); break;
    case 'draw': tone(700, 0.06, 'sine', 0.06, 900); break;
    case 'fight': tone(110, 0.3, 'sawtooth', 0.10, 220); tone(165, 0.3, 'sawtooth', 0.08, 330, 0.1); break;
    case 'reward': tone(523, 0.12, 'sine', 0.10); tone(659, 0.12, 'sine', 0.10, null, 0.1); tone(784, 0.22, 'sine', 0.10, null, 0.2); break;
    case 'victory': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'sine', 0.10, null, i * 0.14)); break;
    case 'defeat': [330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.10, null, i * 0.16)); break;
    case 'click': tone(600, 0.05, 'sine', 0.07, 800); break;
    case 'error': tone(160, 0.15, 'square', 0.08, 120); break;
    case 'endturn': tone(330, 0.1, 'triangle', 0.09, 220); break;
    case 'coin': tone(988, 0.08, 'sine', 0.09, 1319); break;
    default: tone(440, 0.08, 'sine', 0.07); break;
  }
}
