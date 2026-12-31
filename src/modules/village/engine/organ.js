/** The sound of the organ: pipes made of pure tones, one rank for each stop, in a very long echo; and how it sounds from farther and farther. */
let A = null, dry, wet, out, tone, noise;
export const STOPS = [["Bourdon", [[0.5, 0.5, 1], [1, 0.7, 1]]], ["Flûtes", [[1, 0.8, 1], [2, 0.42, 1]]], ["Principal", [[1, 0.62, 0], [2, 0.36, 0]]], ["Plein jeu", [[3, 0.2, 0], [4, 0.24, 0], [6, 0.13, 0], [8, 0.1, 0]]], ["Voix céleste", [[1.0045, 0.4, 2], [0.9965, 0.4, 2]]]];
/** Straight from the pipes, from the vault, and how high it still carries: right in front of it. */
let where = [0.62, 0.5, 9000], waves, ear;
/** Nobody plays any more: it costs nothing until the next note. */
export const rest = () => void (A?.state == "running" && A.suspend());
/** The loudest it is right now, 0 to 1. */
export const level = () => {
  const d = new Float32Array(2048);
  ear?.getFloatTimeDomainData(d);
  return Math.max(...d.map(Math.abs));
};
/** A browser keeps silent until the page has been touched. */
export function wake() {
  if (A) return void A.resume();
  A = new (window.AudioContext || window.webkitAudioContext)();
  // A stone vault, five seconds long.
  const n = A.sampleRate * 5, imp = A.createBuffer(2, n, A.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = imp.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / A.sampleRate, k = Math.min(1, 0.12 + t * 0.35);
      low += ((Math.random() * 2 - 1) - low) * (1 - k * 0.8);
      d[i] = low * Math.exp(-t * 1.25) * (t < 0.018 ? 0 : 1);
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
  out.connect(A.destination);
  ear = A.createAnalyser();
  ear.fftSize = 2048;
  out.connect(ear);
  A.bus = bus;
  const wave = (h) => A.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h]));
  waves = [wave([1, 0.62, 0.44, 0.27, 0.19, 0.12, 0.08, 0.05]), wave([1, 0.06, 0.2, 0.02, 0.05]), wave([1, 0.5, 0.42, 0.3, 0.24, 0.17, 0.12])];
  noise = A.createBuffer(1, A.sampleRate * 0.1, A.sampleRate);
  const q = noise.getChannelData(0);
  for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length);
  listen(where, 0);
}
/** From where I am now: as `where`. */
export function listen(from, slow = 0.8) {
  where = from;
  if (!A) return;
  const [d, w, f] = from, t = A.currentTime;
  for (const [k, v] of [[dry.gain, d], [wet.gain, w], [tone.frequency, f]]) {
    k.cancelScheduledValues(t);
    k.setTargetAtTime(v, t, slow / 3);
  }
}
const held = new Map();
/** `stops`: those that are drawn, in bits. */
export function press(n, stops) {
  if (!A || held.has(n)) return;
  const t = A.currentTime, f = 440 * 2 ** ((n - 69) / 12), g = A.createGain(), os = [];
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1, t + 0.045);
  g.connect(A.bus);
  for (const [k, v, w] of STOPS.flatMap(([, ranks], i) => ((stops >> i) & 1 ? ranks : []))) {
    // What wouldn't carry to where I am isn't played at all: a whole chord is a lot for a phone.
    if (f * k > Math.min(7500, where[2] * 2.2)) continue;
    const o = A.createOscillator(), a = A.createGain();
    o.setPeriodicWave(waves[w]);
    o.frequency.value = f * k;
    o.detune.value = Math.sin(n * 7 + k * 3) * 2.5;
    a.gain.value = v * (n < 48 ? 1.1 : n > 79 ? 0.6 : 0.85);
    o.connect(a);
    a.connect(g);
    o.start(t);
    os.push(o);
  }
  // The breath at the mouth of the pipe.
  const b = A.createBufferSource(), bg = A.createGain(), bf = A.createBiquadFilter();
  b.buffer = noise;
  bf.type = "bandpass";
  bf.frequency.value = f * 3;
  bg.gain.value = 0.1;
  b.connect(bf);
  bf.connect(bg);
  bg.connect(g);
  b.start(t);
  held.set(n, { g, os });
}
export function release(n) {
  const h = held.get(n);
  if (!h) return;
  held.delete(n);
  const t = A.currentTime;
  h.g.gain.cancelScheduledValues(t);
  h.g.gain.setValueAtTime(h.g.gain.value, t);
  h.g.gain.linearRampToValueAtTime(0, t + 0.09);
  h.os.forEach((o) => o.stop(t + 0.12));
}
export const quiet = () => [...held.keys()].forEach(release);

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
