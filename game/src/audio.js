// Tiny WebAudio sea: plucks for bites, a soft bell for a landed fish, water noise under it all.
let ctx = null;
export function wakeAudio() {
  if (ctx) { ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  cast: () => tone(620, 0.25, 'sine', 0.05, -380),
  splash: () => tone(240, 0.18, 'triangle', 0.07, -120),
  bite: () => { tone(880, 0.09, 'square', 0.04); setTimeout(() => tone(1174, 0.12, 'square', 0.04), 90); },
  reel: () => tone(180, 0.06, 'sawtooth', 0.015, 60),
  snap: () => tone(1400, 0.2, 'sawtooth', 0.06, -1100),
  coin: () => { tone(1318, 0.12, 'sine', 0.07); setTimeout(() => tone(1760, 0.22, 'sine', 0.07), 110); },
  dawn: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.06), i * 160)),
};
