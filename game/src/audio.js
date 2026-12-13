// Procedural WebAudio: soft clicks, wing buzzes, stings, heals and the
// win/lose stingers. No audio files, created lazily on first input.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensureCtx()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.08); },
  select() { tone(880, 0.09, 'triangle', 0.09, 1180); },
  move() { tone(190, 0.22, 'sawtooth', 0.035, 260); tone(380, 0.22, 'triangle', 0.04, 520); },
  sting() { tone(1400, 0.14, 'square', 0.07, 300); },
  miss() { tone(500, 0.16, 'sine', 0.07, 240); },
  heal() { tone(620, 0.18, 'sine', 0.09, 940); tone(930, 0.22, 'sine', 0.07, 1240, 0.1); },
  hurt() { tone(220, 0.16, 'sawtooth', 0.08, 140); },
  link() { tone(1040, 0.12, 'triangle', 0.07); tone(1560, 0.16, 'triangle', 0.06, null, 0.07); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, null, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.11, null, i * 0.17)); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
};
