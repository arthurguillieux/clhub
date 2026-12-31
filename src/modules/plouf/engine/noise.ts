/** The sounds of « Plouf ! », made on the spot. Nothing is heard before « wake », which a touch must call. */
let A: AudioContext | null = null;
let out: GainNode;
let on = true;
let grain: AudioBuffer | null = null;

export function mute(v: boolean) {
  on = !v;
  if (A) out.gain.value = on ? 0.5 : 0;
}
export function wake() {
  if (A) return void A.resume().catch(() => undefined);
  if (typeof AudioContext === "undefined") return;
  A = new AudioContext();
  out = A.createGain();
  out.gain.value = on ? 0.5 : 0;
  const soft = A.createDynamicsCompressor();
  out.connect(soft).connect(A.destination);
}
export function sleep() {
  void A?.close().catch(() => undefined);
  A = grain = null;
}
function fade(g: GainNode, t: number, d: number, v: number) {
  g.gain.setValueAtTime(0.0008, t);
  g.gain.linearRampToValueAtTime(v, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t + d);
}
function tone(f: number, t: number, d: number, v: number, type: OscillatorType = "sine", to = f) {
  const o = A!.createOscillator();
  const g = A!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + d);
  fade(g, t, d, v);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + d + 0.02);
}
function hiss(t: number, d: number, v: number, f: number, q = 1, to = f) {
  if (!grain) {
    grain = A!.createBuffer(1, A!.sampleRate, A!.sampleRate);
    const a = grain.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  }
  const s = A!.createBufferSource();
  const w = A!.createBiquadFilter();
  const g = A!.createGain();
  s.buffer = grain;
  s.loop = true;
  w.type = "bandpass";
  w.frequency.setValueAtTime(f, t);
  w.frequency.exponentialRampToValueAtTime(to, t + d);
  w.Q.value = q;
  fade(g, t, d, v);
  s.connect(w).connect(g).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + d);
}
const now =
  <P extends unknown[]>(f: (t: number, ...a: P) => void) =>
  (...a: P) => {
    if (A && on && A.state === "running") f(A.currentTime, ...a);
  };
export const drop = now((t) => tone(300, t, 0.12, 0.35, "sine", 520));
export const splash = now((t, snow: boolean) => {
  hiss(t, snow ? 0.22 : 0.42, 0.9, snow ? 700 : 2400, snow ? 0.5 : 0.6, snow ? 300 : 500);
  tone(snow ? 150 : 520, t, 0.16, snow ? 0.5 : 0.4, "sine", snow ? 70 : 130);
});
export const crack = now((t) => {
  hiss(t, 0.07, 0.5, 900, 1.5);
  tone(210, t, 0.07, 0.2, "triangle", 120);
});
export const bonus = now((t) => [660, 880, 1320].forEach((f, i) => tone(f, t + i * 0.06, 0.16, 0.18, "triangle")));
export const soaked = now((t) => {
  tone(620, t, 0.5, 0.35, "triangle", 150);
  hiss(t, 0.5, 0.8, 1600, 0.5, 400);
});
export const flood = now((t) => [0, 1, 2].forEach((i) => tone(520, t + i * 0.28, 0.2, 0.25, "square", 500)));
export const win = now((t) => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * 0.13, 0.3, 0.24, "triangle")));
export const tick = now((t, last: boolean) => tone(last ? 880 : 440, t, last ? 0.35 : 0.14, 0.25, "triangle"));
