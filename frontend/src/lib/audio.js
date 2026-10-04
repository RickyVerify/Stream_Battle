// Relaxing Web Audio synth: each bounce plays the next note of a pentatonic melody
const MELODY = [0, 2, 4, 7, 9, 7, 4, 2, 0, 4, 7, 12, 9, 7, 4, 2, 4, 7, 9, 12, 14, 12, 9, 7];
let ctx = null;
let master = null;
let delayNode = null;
let streamDest = null;
let idx = 0;
let last = 0;
let enabled = true;

export const initAudio = () => {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.35;
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.18;
    const fb = ctx.createGain();
    fb.gain.value = 0.25;
    master.connect(ctx.destination);
    master.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(ctx.destination);
    delayNode = delay;
  }
  if (ctx.state === "suspended") ctx.resume();
};

export const getAudioStream = () => {
  initAudio();
  if (!streamDest) {
    streamDest = ctx.createMediaStreamDestination();
    master.connect(streamDest);
    delayNode.connect(streamDest);
  }
  return streamDest.stream;
};

export const setSound = (v) => {
  enabled = v;
};

const tone = (freq, dur = 0.5, vol = 0.3, type = "sine") => {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
};

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

export const playBounce = (speed) => {
  if (!ctx) return;
  const now = performance.now();
  if (now - last < 45) return;
  last = now;
  const note = 60 + MELODY[idx % MELODY.length];
  idx++;
  const vol = Math.min(0.35, 0.08 + speed / 4000);
  tone(midi(note), 0.6, vol, "sine");
  tone(midi(note + 12), 0.25, vol * 0.3, "triangle");
};

export const playDeath = () => {
  tone(midi(43), 0.7, 0.3, "triangle");
  tone(midi(38), 0.9, 0.2, "sine");
};

export const playWin = () => {
  [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => setTimeout(() => tone(midi(n), 0.8, 0.25, "triangle"), i * 110));
};

export const playPop = () => tone(midi(84), 0.2, 0.15, "square");

let lastHit = 0;
const throttled = (fn) => () => {
  const now = performance.now();
  if (now - lastHit < 60) return;
  lastHit = now;
  fn();
};
export const playHit = throttled(() => { tone(midi(52), 0.15, 0.25, "square"); tone(midi(76), 0.1, 0.1, "triangle"); });
export const playParry = throttled(() => { tone(midi(96), 0.35, 0.18, "triangle"); tone(midi(91), 0.3, 0.12, "sine"); });
export const playShoot = throttled(() => tone(midi(88), 0.08, 0.08, "sawtooth"));
