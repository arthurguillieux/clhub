/** The sound of the organ: pipes made of pure tones, one rank for each stop, in a very long echo; and how it sounds from farther and farther. */
let A = null, dry, wet, out, tone, noise, calmly;
export const STOPS = [["Bourdon", [[0.5, 0.5, 1], [1, 0.7, 1]]], ["Flûtes", [[1, 0.8, 1], [2, 0.42, 1]]], ["Principal", [[1, 0.62, 0], [2, 0.36, 0]]], ["Plein jeu", [[3, 0.2, 0], [4, 0.24, 0], [6, 0.13, 0], [8, 0.1, 0]]], ["Voix céleste", [[1.0045, 0.4, 2], [0.9965, 0.4, 2]]]];
/** Straight from the pipes, from the vault, and how high it still carries: right in front of it. */
let where = [0.62, 0.5, 9000], ear;
/** Nobody plays any more: it costs nothing until the next note. */
export const rest = () => void (A?.state == "running" && A.suspend());
/** The loudest it is right now, 0 to 1. */
export const level = () => {
  const d = new Float32Array(2048);
  ear?.getFloatTimeDomainData(d);
  return Math.max(...d.map(Math.abs));
};
export const running = () => A?.state == "running";
export const time = () => A?.currentTime ?? 0;
/** A browser keeps silent until the page has been touched. `calm`: only to listen, so that the device may prepare the sound well ahead. */
export function wake(calm) {
  if (A && calmly == calm) return void (A.state != "running" && A.resume());
  if (A) {
    held.clear();
    voices.clear();
    waves.clear();
    A.close();
  }
  calmly = calm;
  A = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: calm ? "playback" : "interactive" });
  // A stone vault, five seconds long; on a phone it costs too much: three, and the same in both ears.
  const phone = matchMedia("(pointer: coarse)").matches, ears = phone ? 1 : 2, long = phone ? 3 : 5, n = A.sampleRate * long, imp = A.createBuffer(ears, n, A.sampleRate);
  for (let c = 0; c < ears; c++) {
    const d = imp.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / A.sampleRate, k = Math.min(1, 0.12 + t * 0.35);
      low += ((Math.random() * 2 - 1) - low) * (1 - k * 0.8);
      d[i] = low * Math.exp(-t * 1.25) * (t < 0.018 ? 0 : Math.min(1, (long - t) * 2));
    }
  }
  const echo = A.createConvolver();
  echo.buffer = imp;
  dry = A.createGain();
  wet = A.createGain();
  tone = A.createBiquadFilter();
  tone.type = "lowpass";
  out = A.createDynamicsCompressor();
  out.threshold.value = -14;
  const bus = A.createGain();
  bus.gain.value = 0.2;
  dry.connect(tone);
  bus.connect(dry);
  bus.connect(echo);
  echo.connect(wet);
  wet.connect(tone);
  tone.connect(out);
  // A whole chord with every stop drawn went over what a device can play: it spat.
  const last = A.createGain();
  last.gain.value = 0.55;
  out.connect(last);
  last.connect(A.destination);
  ear = A.createAnalyser();
  ear.fftSize = 2048;
  last.connect(ear);
  A.bus = bus;
  noise = A.createBuffer(1, A.sampleRate * 0.1, A.sampleRate);
  const q = noise.getChannelData(0);
  for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length);
  listen(where, 0);
}
/** From where I am now: as `where`. */
export function listen(from, slow = 0.8) {
  if (A && slow && from.every((v, i) => v == where[i])) return;
  where = from;
  if (!A) return;
  const [d, w, f] = from, t = A.currentTime;
  for (const [k, v] of [[dry.gain, d], [wet.gain, w], [tone.frequency, f]]) {
    k.cancelScheduledValues(t);
    k.setTargetAtTime(v, t, slow / 3);
  }
}
/** The three kinds of pipes: how loud each harmonic is, then brought back to the same height. */
const PIPES = [[1, 0.62, 0.44, 0.27, 0.19, 0.12, 0.08, 0.05], [1, 0.06, 0.2, 0.02, 0.05], [1, 0.5, 0.42, 0.3, 0.24, 0.17, 0.12]].map((h) => {
  let top = 0;
  for (let i = 0; i < 512; i++) top = Math.max(top, Math.abs(h.reduce((s, v, k) => s + v * Math.sin(((k + 1) * i * Math.PI) / 256), 0)));
  return h.map((v) => v / top);
});
/**
 * Several ranks in one: they are all whole multiples of the lowest pipe (half the note), so that one oscillator plays them together.
 * One for each pipe, a chord with every stop drawn made more than a hundred of them, and a phone crackled.
 */
const waves = new Map();
function blend(ranks) {
  const name = ranks.join("/");
  if (!waves.has(name)) {
    const h = new Float32Array(ranks.reduce((m, [k, , w]) => Math.max(m, k * 2 * PIPES[w].length), 0) + 1);
    for (const [k, v, w] of ranks) PIPES[w].forEach((x, i) => (h[k * 2 * (i + 1)] += x * v));
    waves.set(name, A.createPeriodicWave(new Float32Array(h.length), h, { disableNormalization: true }));
  }
  return waves.get(name);
}
const held = new Map();
/** All that still sounds, or is about to. */
const voices = new Set();
/** `stops`: those that are drawn, in bits. `at`: when, on the clock of the sound: however busy the page is, the rhythm holds. */
export function press(n, stops, at = 0) {
  if (!A || held.has(n)) return;
  const t = Math.max(A.currentTime, at), f = 440 * 2 ** ((n - 69) / 12), g = A.createGain(), os = [];
  g.gain.setValueAtTime(0, t);
  g.gain.setTargetAtTime(1, t, 0.014);
  g.connect(A.bus);
  // What wouldn't carry to where I am isn't played at all: a whole chord is a lot for a phone.
  const ranks = STOPS.flatMap(([, r], i) => ((stops >> i) & 1 ? r : [])).filter(([k]) => f * k <= Math.min(7500, where[2] * 2.2)),
    // Two halves a hair apart, so that it lives; what is out of tune on purpose stays by itself.
    whole = ranks.filter(([k]) => Number.isInteger(k * 2)),
    parts = [whole.filter((_, i) => i % 2 == 0), whole.filter((_, i) => i % 2)].map((r, i) => [r, (i ? -2 : 2) * Math.cos(n * 7)]);
  for (const [k, v, w] of ranks) if (!Number.isInteger(k * 2)) parts.push([[[1, v, w]], 1200 * Math.log2(k)]);
  for (const [r, cents] of parts) {
    if (!r.length) continue;
    const o = A.createOscillator(), a = A.createGain();
    o.setPeriodicWave(blend(r));
    o.frequency.value = f / 2;
    o.detune.value = cents;
    a.gain.value = n < 48 ? 1.1 : n > 79 ? 0.6 : 0.85;
    o.connect(a);
    a.connect(g);
    o.start(t);
    os.push(o);
  }
  // The breath at the mouth of the pipe, for whoever is close enough.
  if (where[2] > 2000) {
    const b = A.createBufferSource(), bg = A.createGain(), bf = A.createBiquadFilter();
    b.buffer = noise;
    bf.type = "bandpass";
    bf.frequency.value = f * 3;
    bg.gain.value = 0.1;
    b.connect(bf);
    bf.connect(bg);
    bg.connect(g);
    b.start(t);
  }
  const voice = { g, os };
  held.set(n, voice);
  if (!os.length) return;
  voices.add(voice);
  os[0].onended = () => {
    voices.delete(voice);
    g.disconnect();
  };
}
const fade = ({ g, os }, t) => {
  g.gain.setTargetAtTime(0, t, 0.028);
  os.forEach((o) => o.stop(t + 0.2));
};
export function release(n, at = 0) {
  const h = held.get(n);
  if (!h) return;
  held.delete(n);
  fade(h, Math.max(A.currentTime, at));
}
/** At once, and nothing of what was to come. */
export function quiet() {
  held.clear();
  for (const v of voices) {
    v.g.gain.cancelScheduledValues(A.currentTime);
    fade(v, A.currentTime);
  }
}

const run = (list, t, d) => list.map((n, i) => [t + i * d, d * 0.96, n]);
/** [when, how long, which note], in seconds. */
/** Only music that belongs to everyone. */
export const PIECES = [
  ["Toccata en ré mineur", "Jean-Sébastien Bach", (() => {
  const o = [], both = (l) => l.forEach(([t, d, n]) => o.push([t, d, n], [t, d, n - 12]));
  both([[0, 0.09, 81], [0.1, 0.09, 79], [0.2, 1.25, 81]]);
  both(run([79, 77, 76, 74], 1.75, 0.12));
  both([[2.23, 0.2, 73], [2.45, 1.3, 74]]);
  both([[4.3, 0.09, 69], [4.4, 0.09, 67], [4.5, 1.1, 69]]);
  both([[5.95, 0.3, 64], [6.27, 0.3, 65], [6.59, 0.3, 61], [6.91, 1.2, 62]]);
  both([[8.7, 0.09, 57], [8.8, 0.09, 55], [8.9, 1.25, 57]]);
  both(run([55, 53, 52, 50], 10.4, 0.12));
  both([[10.88, 0.2, 49], [11.1, 1.4, 50]]);
  [38, 49, 52, 55, 58, 61, 64].forEach((n, i) => o.push([13 + i * 0.32, 4.4 - i * 0.32, n]));
  [38, 50, 54, 57, 62].forEach((n) => o.push([17.5, 3.4, n]));
  o.push([17.5, 0.5, 67], [18, 2.9, 66]);
  return o;
})()],
  ["Hymne à la joie", "Ludwig van Beethoven", (() => {
  const o = [], b = 0.46, m = [[64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1]];
  for (const [k, end] of [[0, [[64, 1.5], [62, 0.5], [62, 2]]], [16, [[62, 1.5], [60, 0.5], [60, 2]]]]) {
    let t = k * b;
    for (const [n, d] of [...m, ...end]) {
      o.push([t, d * b * 0.94, n + 12]);
      t += d * b;
    }
    [[36, 48, 55, 64], [43, 47, 55, 62], [36, 48, 55, 64], k ? [43, 47, 53, 62] : [43, 47, 55, 59]].forEach((c, i) => c.forEach((n) => o.push([(k + i * 4) * b, (k && i == 3 ? 1.9 : 3.9) * b, n])));
    if (k) [36, 48, 52, 55].forEach((n) => o.push([(k + 14) * b, 2.6 * b, n]));
  }
  return o;
})()],
];
