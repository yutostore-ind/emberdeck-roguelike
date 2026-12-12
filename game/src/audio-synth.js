// Synthesized sound: every effect is WebAudio oscillators and noise,
// no audio files. A low ember drone hums under the climb.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain = 0.1, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const amp = ac.createGain();
  amp.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  playCard: () => { tone(520, 0.12, 'triangle', 0.08, 760); noiseBurst(0.06, 0.04); },
  hit: () => { noiseBurst(0.14, 0.16); tone(140, 0.16, 'square', 0.07, 70); },
  hurt: () => tone(220, 0.25, 'sawtooth', 0.09, 110),
  block: () => tone(330, 0.14, 'triangle', 0.1, 440),
  poison: () => tone(880, 0.2, 'sine', 0.06, 440),
  die: () => { tone(300, 0.5, 'sawtooth', 0.08, 50); noiseBurst(0.4, 0.08); },
  gold: () => { tone(1320, 0.09, 'sine', 0.07); tone(1760, 0.14, 'sine', 0.07, null, 0.07); },
  heal: () => { tone(523, 0.2, 'sine', 0.07); tone(784, 0.3, 'sine', 0.07, null, 0.12); },
  click: () => tone(700, 0.05, 'triangle', 0.05),
  endTurn: () => tone(392, 0.16, 'triangle', 0.08, 262),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.16)),
};
