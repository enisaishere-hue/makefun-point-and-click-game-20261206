// audio.js — every sound is synthesized with WebAudio: UI clicks, a match
// strike, water in the barrel, and the great bell toll that ends the game.
// Nothing starts until the first click, so autoplay rules are respected.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startHarbourAmbience();
  return ctx;
}

function tone(freq, durMs, type, gain, slideTo) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + durMs / 1000);
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + durMs / 1000);
  osc.connect(env).connect(master);
  osc.start(t);
  osc.stop(t + durMs / 1000 + 0.05);
}

function noiseBurst(durMs, gain, filterFreq) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * durMs / 1000);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = filterFreq;
  const env = ctx.createGain();
  env.gain.value = gain;
  src.connect(filter).connect(env).connect(master);
  src.start(t);
}

// Low filtered noise, slowly breathing — the sea under the pier.
function startHarbourAmbience() {
  const len = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 3;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const env = ctx.createGain();
  env.gain.value = 0.10;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.045;
  lfo.connect(lfoGain).connect(env.gain);
  src.connect(filter).connect(env).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  click() { tone(660, 70, "triangle", 0.12); },
  step() { noiseBurst(60, 0.05, 300); },
  match() { noiseBurst(240, 0.22, 2400); tone(1180, 160, "sine", 0.05, 1560); },
  page() { noiseBurst(180, 0.10, 1400); },
  splash() { noiseBurst(420, 0.20, 700); tone(300, 300, "sine", 0.08, 140); },
  clank() { tone(1244, 320, "square", 0.05); tone(1866, 220, "sine", 0.09); },
  locked() { tone(180, 140, "square", 0.07); tone(150, 180, "square", 0.07); },
  cat() { tone(720, 260, "sine", 0.08, 980); },
  // The ferry bell: stacked inharmonic partials with a long decay.
  bell() {
    if (!ctx) return;
    const partials = [[196, 0.30], [392, 0.22], [587, 0.14], [784, 0.10], [1175, 0.05]];
    for (const [freq, gain] of partials) tone(freq, 3400, "sine", gain);
    noiseBurst(90, 0.10, 3200);
  },
  ferryHorn() { tone(110, 1800, "sawtooth", 0.10); tone(165, 1800, "sawtooth", 0.06); },
};
