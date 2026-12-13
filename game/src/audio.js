// Tiny synthesized sound: WebAudio only, no files. Starts on first input
// (browser autoplay rules), M mutes.

let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  move: () => tone(330, 0.09, 'triangle', 0.05, 120),
  hit: () => { tone(180, 0.14, 'square', 0.07, -90); tone(720, 0.06, 'triangle', 0.04); },
  miss: () => tone(520, 0.12, 'sine', 0.05, -260),
  heal: () => { tone(523, 0.14, 'sine', 0.06); setTimeout(() => tone(784, 0.18, 'sine', 0.06), 90); },
  ability: () => { tone(392, 0.16, 'triangle', 0.08); setTimeout(() => tone(587, 0.2, 'triangle', 0.08), 110); },
  die: () => tone(240, 0.35, 'sawtooth', 0.06, -170),
  turn: () => tone(440, 0.08, 'triangle', 0.045),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.08), i * 140)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.08), i * 180)),
};
