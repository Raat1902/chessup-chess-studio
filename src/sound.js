let audioContext = null;

const SOUND_THEME = {
  move: [
    { type: 'triangle', frequency: 390, end: 300, start: 0, duration: 0.055, gain: 0.055 },
    { type: 'sine', frequency: 1180, end: 720, start: 0.008, duration: 0.04, gain: 0.018 }
  ],
  capture: [
    { type: 'triangle', frequency: 250, end: 130, start: 0, duration: 0.095, gain: 0.075 },
    { type: 'square', frequency: 90, end: 55, start: 0.018, duration: 0.065, gain: 0.028 },
    { noise: true, start: 0.002, duration: 0.055, gain: 0.035 }
  ],
  check: [
    { type: 'sine', frequency: 720, end: 720, start: 0, duration: 0.07, gain: 0.045 },
    { type: 'sine', frequency: 960, end: 960, start: 0.085, duration: 0.09, gain: 0.055 }
  ],
  end: [
    { type: 'triangle', frequency: 520, end: 390, start: 0, duration: 0.13, gain: 0.05 },
    { type: 'triangle', frequency: 330, end: 247, start: 0.12, duration: 0.18, gain: 0.055 },
    { type: 'sine', frequency: 196, end: 147, start: 0.25, duration: 0.24, gain: 0.048 }
  ],
  error: [
    { type: 'sawtooth', frequency: 170, end: 110, start: 0, duration: 0.12, gain: 0.055 }
  ],
  success: [
    { type: 'sine', frequency: 520, end: 660, start: 0, duration: 0.08, gain: 0.043 },
    { type: 'sine', frequency: 780, end: 980, start: 0.075, duration: 0.12, gain: 0.047 }
  ]
};

function context() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioContext = new AudioContextClass();
  }
  return audioContext;
}

function playTone(ctx, now, spec) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = now + spec.start;
  const duration = spec.duration;

  oscillator.type = spec.type;
  oscillator.frequency.setValueAtTime(spec.frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, spec.end), start + duration);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(spec.gain, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function playNoise(ctx, now, spec) {
  const sampleRate = ctx.sampleRate;
  const frameCount = Math.floor(sampleRate * spec.duration);
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < frameCount; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / frameCount);
  }

  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  const start = now + spec.start;
  gain.gain.setValueAtTime(spec.gain, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + spec.duration);
  source.buffer = buffer;
  source.connect(gain).connect(ctx.destination);
  source.start(start);
}

export function playSound(name, enabled = true) {
  if (!enabled) return;
  const ctx = context();
  if (ctx.state === 'suspended') ctx.resume();

  const now = ctx.currentTime;
  const notes = SOUND_THEME[name] || SOUND_THEME.move;
  notes.forEach((spec) => {
    if (spec.noise) playNoise(ctx, now, spec);
    else playTone(ctx, now, spec);
  });
}
