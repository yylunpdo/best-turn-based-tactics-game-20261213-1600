// audio.js — tiny WebAudio synth for Emberfall Banner: sword clashes, bow
// shots, fireball booms, healing chimes and turn banners. No audio files.
let ctx = null;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  const ac = ensure(); if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator(), gain = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.15, delay = 0) {
  const ac = ensure(); if (!ac) return;
  const t = ac.currentTime + delay;
  const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource(); src.buffer = buf;
  const gain = ac.createGain(); gain.gain.value = vol;
  const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  move: () => tone(330, 0.09, 'triangle', 0.05, 440),
  sword: () => { noise(0.12, 0.18); tone(1180, 0.14, 'square', 0.05, 520); },
  bow: () => tone(900, 0.16, 'sawtooth', 0.05, 240),
  fireball: () => { noise(0.45, 0.28); tone(160, 0.45, 'sine', 0.22, 45); },
  heal: () => { tone(523, 0.18, 'sine', 0.09); tone(784, 0.24, 'sine', 0.09, null, 0.1); },
  miss: () => tone(420, 0.14, 'sine', 0.06, 210),
  death: () => tone(220, 0.4, 'triangle', 0.14, 55),
  coin: () => { tone(988, 0.09, 'square', 0.05); tone(1319, 0.16, 'square', 0.05, null, 0.07); },
  banner: () => { tone(392, 0.16, 'triangle', 0.11); tone(523, 0.16, 'triangle', 0.11, null, 0.13); tone(659, 0.3, 'triangle', 0.12, null, 0.26); },
  enemyTurn: () => { tone(196, 0.22, 'sawtooth', 0.07); tone(147, 0.3, 'sawtooth', 0.07, null, 0.16); },
  victory: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.12, null, i * 0.14)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.11, null, i * 0.17)),
};
