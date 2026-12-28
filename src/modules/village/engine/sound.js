/** The few sounds of the village, made here note by note; each only comes from a gesture. Where there is no sound, nothing breaks. */

let audio = null;
let out = null;
function open() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
    if (!out) {
      out = audio.createDynamicsCompressor();
      out.threshold.value = -16;
      out.ratio.value = 8;
      out.connect(audio.destination);
    }
    return true;
  } catch {
    return false;
  }
}
/** A note: its shape, its pitch (and the one it slides to), when, how long, how loud. */
function note(to, { type = "sine", f, f2 = f, at, last, gain = 0.2, attack = 0.004, detune = 0 }) {
  const o = audio.createOscillator(),
    g = audio.createGain();
  o.type = type;
  o.detune.value = detune;
  o.frequency.setValueAtTime(f, at);
  if (f2 != f) o.frequency.exponentialRampToValueAtTime(f2, at + last * 0.8);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + last);
  o.connect(g).connect(to);
  o.start(at);
  o.stop(at + last + 0.02);
}
let hiss = null;
/** A puff of noise: hats, claps, the breath of the wind that rises. */
const breath = () => {
  if (hiss) return;
  hiss = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const d = hiss.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
};
function noise(to, { at, last, gain = 0.2, f = 6000, f2 = f, q = 1, type = "bandpass", attack = 0.002 }) {
  breath();
  const s = audio.createBufferSource(),
    k = audio.createBiquadFilter(),
    g = audio.createGain();
  s.buffer = hiss;
  s.loop = true;
  k.type = type;
  k.Q.value = q;
  k.frequency.setValueAtTime(f, at);
  if (f2 != f) k.frequency.exponentialRampToValueAtTime(f2, at + last);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + last);
  s.connect(k).connect(g).connect(to);
  s.start(at);
  s.stop(at + last + 0.02);
}

/** The bell of the Agora: three strokes. */
export function ring() {
  if (!open()) return;
  for (const [n, d] of [0, 0.62, 1.24].entries())
    for (const [k, gain, last] of [[1, 0.2, 2.6], [2.01, 0.12, 1.9], [2.76, 0.09, 1.3], [5.4, 0.05, 0.6]]) note(out, { f: 523 * k, at: audio.currentTime + 0.05 + d, last, gain: gain * (1 - n * 0.12) });
}

/** Blades on the ice: a push, a jump and its landing, a spin that whistles, a fall. */
export function playIce(k) {
  if (!open()) return;
  const at = audio.currentTime + 0.01;
  if (k == "pas") noise(out, { at, last: 0.26, gain: 0.03, f: 5200, f2: 2600, q: 0.8, attack: 0.05 });
  if (k == "saut") noise(out, { at: at + 0.12, last: 0.6, gain: 0.05, f: 900, f2: 3800, q: 1.4, attack: 0.2 });
  if (k == "toupie") noise(out, { at, last: 2, gain: 0.045, f: 3000, f2: 6500, q: 2.5, attack: 0.7 });
  if (k == "arabesque") noise(out, { at, last: 2.2, gain: 0.022, f: 4200, f2: 3000, q: 1.2, attack: 0.5 });
  if (k == "pose" || k == "chute") {
    note(out, { f: k == "chute" ? 105 : 150, f2: 50, at, last: 0.2, gain: 0.22 });
    noise(out, { at, last: k == "chute" ? 0.9 : 0.35, gain: 0.07, f: 4500, f2: 1500, q: 0.7 });
  }
}

/** The beats of the dance: a minute holds 138; four bars before the drop, eight after. */
export const BEAT = 60 / 138;
export const DROP = 16 * BEAT;
export const DANCE = DROP + 32 * BEAT;
let playing = null;
/** A rhythm of our own, in the spirit of that dance: someone alone first, then everybody. Its start, in seconds from now. */
export function playShake() {
  if (!open()) return;
  stopShake();
  const bus = (playing = audio.createGain()),
    t0 = audio.currentTime + 0.06,
    at = (beat) => t0 + beat * BEAT,
    hz = (n) => 146.8 * 2 ** (n / 12);
  bus.gain.value = 0.75;
  bus.connect(out);
  // Alone: a bouncing little tune, claps, and a drum that hurries.
  const tune = [0, null, 0, 3, null, 0, -2, null, 0, null, 0, 5, null, 3, 0, null];
  for (let bar = 0; bar < 4; bar++)
    tune.forEach((n, i) => {
      if (n != null && !(bar == 3 && i > 11)) for (const d of [-7, 7]) note(bus, { type: "square", f: hz(n + 12), at: at(bar * 4 + i / 4), last: 0.13, gain: 0.045, detune: d });
    });
  for (let b = 0; b < 15; b++) {
    if (b % 2) noise(bus, { at: at(b), last: 0.13, gain: 0.22, f: 1700, q: 0.8 });
    if (b < 12) note(bus, { f: 120, f2: 48, at: at(b), last: 0.16, gain: 0.32 });
  }
  for (let i = 0; i < 12; i++) noise(bus, { at: at(12 + (i < 4 ? i / 2 : 2 + (i - 4) / 8)), last: 0.07, gain: 0.1 + i * 0.012, f: 2400, q: 0.6 });
  note(bus, { type: "sawtooth", f: 180, f2: 1500, at: at(8), last: 7 * BEAT, gain: 0.05, attack: 5 * BEAT });
  noise(bus, { at: at(8), last: 7 * BEAT, gain: 0.09, f: 500, f2: 7000, q: 0.9, attack: 5 * BEAT });
  // All together: a bass that slides, one clap a bar, hats that roll, and the tune turned grumpy.
  const bass = [[0, 0, 1.4], [1.5, 0, 0.45], [2.75, 3, 0.7], [3.5, -2, 0.5]],
    growl = [[0, 12, 0.3], [0.75, 12, 0.3], [1.5, 15, 0.45], [2.5, 10, 0.3], [3.25, 12, 0.3]];
  note(bus, { f: 160, f2: 32, at: at(16), last: 1.4, gain: 0.7 });
  noise(bus, { at: at(16), last: 1.5, gain: 0.2, f: 7000, f2: 700, q: 0.5 });
  for (let bar = 0; bar < 8; bar++) {
    const b = 16 + bar * 4;
    for (const [d, n, l] of bass) {
      note(bus, { f: hz(n - 12) * 1.9, f2: hz(n - 24), at: at(b + d), last: l * BEAT * 1.5, gain: 0.5 });
      note(bus, { type: "triangle", f: hz(n - 12), f2: hz(n - 12.2), at: at(b + d), last: l * BEAT, gain: 0.13 });
    }
    for (const d of [0, 0.012, 0.026]) noise(bus, { at: at(b + 2) + d, last: 0.17, gain: 0.25, f: 1500, q: 0.7 });
    for (let i = 0; i < 16; i++) {
      const roll = bar % 2 && i > 11;
      for (let k = 0; k < (roll ? 2 : 1); k++) noise(bus, { at: at(b + i / 4 + k / 8), last: 0.035, gain: i % 4 ? 0.05 : 0.085, f: 9000, type: "highpass" });
    }
    for (const [d, n, l] of growl) for (const e of [-14, 0, 14]) note(bus, { type: "sawtooth", f: hz(n) * (bar % 4 == 3 ? 1.122 : 1), f2: hz(n - 1), at: at(b + d), last: l * BEAT * 1.6, gain: 0.05, detune: e });
  }
  note(bus, { f: 120, f2: 26, at: at(48), last: 1.6, gain: 0.6 });
}
export function stopShake() {
  if (!playing) return;
  const p = playing;
  playing = null;
  p.gain.setTargetAtTime(0, audio.currentTime, 0.05);
  setTimeout(() => p.disconnect(), 400);
}

/** Water from a can, for so many seconds, and three soft notes when it is done. */
export function pour(last) {
  if (!open()) return;
  const t = audio.currentTime + 0.5;
  noise(out, { at: t, last: last - 0.7, gain: 0.028, f: 2600, f2: 1900, q: 0.7, attack: 0.35 });
  for (let s = 0; s < last - 1; s += 0.09 + Math.random() * 0.12) {
    const f = 700 + Math.random() * 900;
    note(out, { f, f2: f * 1.5, at: t + s, last: 0.06, gain: 0.018 });
  }
  for (const [i, f] of [523, 659, 784].entries()) note(out, { f, at: t + last - 0.55 + i * 0.16, last: 1.3, gain: 0.05, attack: 0.03 });
}

/** The beat of the New Year. */
export const PARTY_BEAT = 60 / 124;
let fete = null;
const feteBus = () => {
  if (!fete) {
    fete = audio.createGain();
    fete.gain.value = 0.8;
    fete.connect(out);
    fete.timers = [];
  }
  return fete;
};
/** The last seconds: a drum for each, the clock's tick, and what rises under them. */
export function playCount(left) {
  if (!open()) return;
  const bus = feteBus(),
    zero = audio.currentTime + left;
  for (let s = Math.floor(left); s >= 1; s--) {
    const at = zero - s;
    note(bus, { f: 150, f2: 45, at, last: 0.28, gain: 0.5 });
    note(bus, { type: "triangle", f: s > 3 ? 880 : 1175, at, last: 0.12, gain: 0.12 });
    noise(bus, { at: at + 0.5, last: 0.04, gain: 0.06, f: 7000 });
  }
  const up = Math.min(6, left - 0.1);
  noise(bus, { at: zero - up, last: up, gain: 0.11, f: 400, f2: 7500, q: 0.8, attack: up * 0.9 });
  note(bus, { type: "sawtooth", f: 110, f2: 880, at: zero - up, last: up, gain: 0.05, attack: up * 0.9 });
}
/** The old song one sings at midnight (a Scottish tune of the 18th century), with drums under it. Each: semitones above C, beats. */
const AULD = [
  [5, 1.5], [5, 0.5], [5, 1], [9, 1], [7, 1.5], [5, 0.5], [7, 1], [9, 1], [5, 1.5], [5, 0.5], [9, 1], [12, 1], [14, 3], [14, 1],
  [12, 1.5], [9, 0.5], [9, 1], [5, 1], [7, 1.5], [5, 0.5], [7, 1], [9, 1], [5, 1.5], [2, 0.5], [2, 1], [0, 1], [5, 3], [14, 1],
  [12, 1.5], [9, 0.5], [9, 1], [5, 1], [7, 1.5], [5, 0.5], [7, 1], [14, 1], [12, 1.5], [9, 0.5], [9, 1], [12, 1], [14, 3], [14, 1],
  [12, 1.5], [9, 0.5], [9, 1], [5, 1], [7, 1.5], [5, 0.5], [7, 1], [9, 1], [5, 1.5], [2, 0.5], [2, 1], [0, 1], [5, 3], [0, 1],
];
const CHORDS = [[5, 9, 12], [0, 4, 10], [5, 9, 12], [10, 14, 17], [5, 9, 12], [0, 4, 10], [10, 14, 17], [5, 9, 12]];
/** `since`: seconds since midnight, for whoever turns the sound on late. */
export function playNewYear(since = 0) {
  if (!open()) return;
  const bus = feteBus(),
    zero = audio.currentTime + 0.05 - since,
    hz = (n) => 261.63 * 2 ** (n / 12),
    at = (b) => zero + b * PARTY_BEAT;
  const play = (b, f) => at(b) >= audio.currentTime && f(at(b));
  // Midnight strikes.
  if (since < 1) {
    note(bus, { f: 130, f2: 28, at: audio.currentTime + 0.03, last: 1.8, gain: 0.7 });
    noise(bus, { at: audio.currentTime + 0.03, last: 2.2, gain: 0.2, f: 8000, f2: 600, q: 0.4 });
    for (const [k, gain] of [[1, 0.16], [2.01, 0.09], [2.76, 0.06]]) note(bus, { f: 523 * k, at: audio.currentTime + 0.03, last: 3, gain });
  }
  // Four bars at a time, a little ahead: a device has better to do than to hold the whole song at once.
  const bars = (from) => {
    let b = 0;
    for (const twice of [0, 1])
      for (const [n, l] of AULD) {
        const start = b;
        b += l;
        if (start < from * 4 || start >= from * 4 + 16) continue;
        play(start, (when) => {
          for (const d of [-6, 6]) note(bus, { type: "square", f: hz(n + 12), at: when, last: l * PARTY_BEAT * 1.05, gain: 0.045, detune: d, attack: 0.01 });
          note(bus, { type: "triangle", f: hz(n + (twice ? 24 : 12)), at: when, last: l * PARTY_BEAT * 1.3, gain: 0.08 });
        });
      }
    for (let bar = from; bar < from + 4; bar++) {
      const chord = CHORDS[bar % 8];
      for (let i = 0; i < 4; i++) {
        const q = bar * 4 + i;
        play(q, (w) => note(bus, { f: 130, f2: 46, at: w, last: 0.2, gain: 0.45 }));
        if (i % 2) play(q, (w) => noise(bus, { at: w, last: 0.15, gain: 0.17, f: 1700, q: 0.7 }));
        play(q + 0.5, (w) => {
          noise(bus, { at: w, last: 0.05, gain: 0.07, f: 9000, type: "highpass" });
          for (const c of chord) note(bus, { type: "sawtooth", f: hz(c), at: w, last: 0.18, gain: 0.022 });
        });
        for (const h of [0, 0.5]) play(q + h, (w) => note(bus, { type: "triangle", f: hz(chord[0] - (h ? 12 : 24)), at: w, last: 0.2, gain: 0.2 }));
      }
    }
  };
  for (let from = 0; from < 32; from += 4) {
    const wait = (at(from * 4) - audio.currentTime - 1) * 1000;
    if (wait > -9000) bus.timers.push(setTimeout(() => fete == bus && bars(from), Math.max(0, wait)));
  }
  play(128, (w) => {
    for (const c of [5, 9, 12, 17]) note(bus, { type: "triangle", f: hz(c), at: w, last: 3, gain: 0.09 });
  });
}
export function hushParty() {
  if (!fete) return;
  const p = fete;
  fete = null;
  p.timers.forEach(clearTimeout);
  p.gain.setTargetAtTime(0, audio.currentTime, 0.05);
  setTimeout(() => p.disconnect(), 400);
}

/** In the Lost Woods: Mousse's flute, a coin, a knock, a stroke of the sword; and the sword itself, raised at last. */
export function playWoods(k) {
  if (!open()) return;
  const at = audio.currentTime + 0.02,
    hz = (n) => 440 * 2 ** (n / 12);
  if (k == "coup") return noise(out, { at, last: 0.2, gain: 0.09, f: 1200, f2: 5200, q: 1.1, attack: 0.04 });
  // Full of light; and all the way round.
  if (k == "pret") for (const [n, d] of [[19, 0], [26, 0.07]]) note(out, { type: "triangle", f: hz(n), at: at + d, last: 0.3, gain: 0.09 });
  if (k == "tour") {
    noise(out, { at, last: 0.5, gain: 0.12, f: 700, f2: 5600, q: 1, attack: 0.06 });
    noise(out, { at: at + 0.22, last: 0.3, gain: 0.06, f: 5200, f2: 1500, q: 1.2, attack: 0.04 });
    return note(out, { type: "triangle", f: hz(2), f2: hz(14), at, last: 0.42, gain: 0.07 });
  }
  if (k == "toc") for (const d of [0, 0.16, 0.42]) note(out, { f: 330, f2: 190, at: at + d, last: 0.09, gain: 0.2, type: "triangle" });
  // A key in an old lock, and the door that shuts.
  if (k == "cle") for (const [d, f] of [[0, 2600], [0.14, 1900], [0.4, 900]]) noise(out, { at: at + d, last: 0.05, gain: 0.09, f, q: 5, attack: 0.004 });
  if (k == "clac") note(out, { f: 210, f2: 90, at, last: 0.14, gain: 0.24, type: "triangle" });
  if (k == "jeton") for (const [n, d] of [[14, 0], [21, 0.08], [9, 0.5], [12, 0.6], [16, 0.7], [21, 0.8]]) note(out, { type: "square", f: hz(n), at: at + d, last: 0.16, gain: 0.05 });
  if (k == "flute") {
    // A little round of its own, that comes back to where it started, like the paths.
    [[-2, 0, 0.3], [3, 0.3, 0.3], [5, 0.6, 0.55], [2, 1.2, 0.25], [3, 1.45, 0.25], [-2, 1.7, 0.7], [0, 2.5, 0.25], [3, 2.75, 0.25], [7, 3, 0.4], [5, 3.45, 0.9]].forEach(([n, d, l]) => {
      note(out, { f: hz(n + 12), at: at + d, last: l + 0.12, gain: 0.09, attack: 0.03 });
      noise(out, { at: at + d, last: l, gain: 0.008, f: hz(n + 24), q: 4, attack: 0.02 });
    });
  }
  if (k == "epee") {
    noise(out, { at, last: 0.6, gain: 0.06, f: 2200, f2: 8200, q: 6, attack: 0.25 });
    [[-5, 0.55, 0.16], [0, 0.72, 0.16], [4, 0.89, 0.16], [7, 1.06, 0.3], [5, 1.4, 0.16], [9, 1.57, 1.7]].forEach(([n, d, l]) => {
      for (const [m, g] of [[0, 0.1], [-12, 0.06]]) note(out, { type: "sawtooth", f: hz(n + m), at: at + d, last: l + 0.1, gain: g, attack: 0.02 });
      note(out, { type: "triangle", f: hz(n + 12), at: at + d, last: l + 0.3, gain: 0.07 });
    });
    for (const n of [-3, 0, 5]) note(out, { type: "sawtooth", f: hz(n), at: at + 1.57, last: 1.8, gain: 0.045, attack: 0.05 });
  }
}

/** On the floors of the tower. */
/** Opening the sound takes a moment: while the door opens, rather than at the first blow. */
export const readySound = () => void (open() && breath());
export function playTower(k) {
  if (!k || !open()) return;
  const at = audio.currentTime + 0.01,
    hz = (n) => 440 * 2 ** (n / 12);
  if (k == "coup" || k == "fort") {
    noise(out, { at, last: 0.13, gain: 0.16, f: 1800, f2: 500, q: 0.8 });
    note(out, { type: "square", f: k == "fort" ? 260 : 190, f2: 70, at, last: 0.14, gain: 0.09 });
    if (k == "fort") for (const [n, d] of [[7, 0.03], [14, 0.09]]) note(out, { type: "triangle", f: hz(n), at: at + d, last: 0.22, gain: 0.08 });
  }
  if (k == "aie") {
    noise(out, { at, last: 0.16, gain: 0.14, f: 700, f2: 200, q: 0.7 });
    note(out, { type: "sawtooth", f: 170, f2: 60, at, last: 0.2, gain: 0.09 });
  }
  if (k == "garde") for (const [f, g] of [[1250, 0.06], [1870, 0.04]]) note(out, { type: "triangle", f, at, last: 0.3, gain: g });
  if (k == "soin") for (const [n, d] of [[3, 0], [7, 0.07], [10, 0.14], [15, 0.21]]) note(out, { type: "sine", f: hz(n), at: at + d, last: 0.32, gain: 0.08 });
  if (k == "charge") note(out, { type: "sawtooth", f: 70, f2: 190, at, last: 0.55, gain: 0.06, attack: 0.3 });
  if (k == "chute") note(out, { type: "square", f: 420, f2: 60, at: at + 0.08, last: 0.32, gain: 0.05 });
  if (k == "porte") {
    noise(out, { at, last: 0.5, gain: 0.08, f: 240, f2: 420, q: 4, attack: 0.1 });
    note(out, { f: 95, f2: 60, at: at + 0.45, last: 0.24, gain: 0.2, type: "triangle" });
  }
  if (k == "coffre") for (const [n, d] of [[0, 0], [4, 0.08], [7, 0.16], [12, 0.26], [16, 0.38]]) note(out, { type: "triangle", f: hz(n), at: at + d, last: 0.3, gain: 0.08 });
  if (k == "fin") for (const [n, d] of [[-2, 0], [-5, 0.22], [-9, 0.46], [-14, 0.76]]) note(out, { type: "triangle", f: hz(n), at: at + d, last: 0.5, gain: 0.12 });
}

/** At the end of the eastern road: the aura breathes in, and throws one back. */
export function playAura() {
  if (!open()) return;
  const at = audio.currentTime + 0.01;
  note(out, { type: "sawtooth", f: 58, f2: 132, at, last: 0.4, gain: 0.1, attack: 0.12 });
  noise(out, { at: at + 0.04, last: 0.75, gain: 0.12, f: 260, f2: 1300, q: 1.2, attack: 0.12 });
  note(out, { type: "sine", f: 150, f2: 38, at: at + 0.16, last: 0.8, gain: 0.26 });
  for (const f of [207, 220, 311]) note(out, { type: "triangle", f, f2: f * 0.94, at: at + 0.2, last: 1.5, gain: 0.035, attack: 0.2 });
}

/** In the wing of Sekhmet: something growls, the bolt, whoever falls, clothes that catch. */
export function playWrath(k) {
  if (!open()) return;
  const at = audio.currentTime + 0.01;
  if (k == "gronde") {
    for (const [f, d] of [[58, 0], [43, 0.12]]) note(out, { type: "sawtooth", f, f2: f * 0.7, at, last: 0.95, gain: 0.07, attack: 0.3, detune: d * 100 });
    noise(out, { at, last: 0.95, gain: 0.12, f: 90, f2: 160, q: 0.8, attack: 0.5 });
  }
  if (k == "foudre") {
    noise(out, { at, last: 0.16, gain: 0.34, f: 5200, f2: 1400, q: 0.5 });
    noise(out, { at: at + 0.05, last: 1.7, gain: 0.3, f: 420, f2: 60, q: 0.5, type: "lowpass" });
    // And away one goes.
    note(out, { type: "triangle", f: 340, f2: 1250, at: at + 0.12, last: 0.8, gain: 0.09, attack: 0.05 });
  }
  if (k == "chute") {
    note(out, { f: 120, f2: 42, at, last: 0.26, gain: 0.3 });
    noise(out, { at, last: 0.3, gain: 0.1, f: 700, f2: 200, q: 0.6 });
    for (const [n, d] of [[1320, 0.35], [1560, 0.47], [1180, 0.59]]) note(out, { f: n, at: at + d, last: 0.16, gain: 0.03 });
  }
  if (k == "flamme") noise(out, { at, last: 0.7, gain: 0.09, f: 500, f2: 1900, q: 0.7, attack: 0.12 });
}

/** The armours of the museum: a lid that creaks, a great clang, and each step one takes inside. */
export function playArmour(k) {
  if (!open()) return;
  const at = audio.currentTime + 0.02,
    ring = (f, d, last, gain) => note(out, { type: "triangle", f, f2: f * 0.985, at: at + d, last, gain });
  if (k == "lid") {
    note(out, { type: "sawtooth", f: 310, f2: 520, at, last: 0.22, gain: 0.02, attack: 0.05 });
    noise(out, { at, last: 0.24, gain: 0.03, f: 1800, f2: 2900, q: 7, attack: 0.05 });
  }
  if (k == "clang") {
    noise(out, { at, last: 0.07, gain: 0.16, f: 2400, q: 1.2, attack: 0.002 });
    for (const [f, last, gain] of [[392, 0.9, 0.12], [1043, 0.7, 0.07], [1688, 0.5, 0.05], [2710, 0.3, 0.03]]) ring(f, 0, last, gain);
    for (const [f, d] of [[1240, 0.17], [980, 0.27]]) ring(f, d, 0.2, 0.03);
  }
  if (k == "step") {
    ring(880 + Math.random() * 260, 0, 0.09, 0.022);
    noise(out, { at, last: 0.04, gain: 0.03, f: 3000, q: 2, attack: 0.002 });
  }
}

/** The old tree of the Lost Woods: a voice from deep in the wood for `last` seconds, or its laugh. */
export function playTree(k, last = 1) {
  if (!open()) return;
  const at = audio.currentTime + 0.02;
  if (k == "parle")
    for (let d = 0; d < last; d += 0.15 + Math.random() * 0.11) {
      const f = 74 + Math.random() * 44;
      note(out, { type: "triangle", f, f2: f * (0.8 + Math.random() * 0.35), at: at + d, last: 0.15, gain: 0.17, attack: 0.02 });
      note(out, { type: "sawtooth", f: f * 2, f2: f * 1.8, at: at + d, last: 0.1, gain: 0.018, attack: 0.02 });
    }
  if (k == "rit") {
    [0, 0.42, 0.84, 1.2].forEach((d, i) => {
      const f = 138 - i * 12;
      note(out, { type: "triangle", f, f2: f * 0.68, at: at + d, last: 0.32, gain: 0.26, attack: 0.03 });
      note(out, { type: "sawtooth", f: f * 2, f2: f * 1.4, at: at + d, last: 0.24, gain: 0.03, attack: 0.03 });
    });
    noise(out, { at, last: 1.9, gain: 0.022, f: 3600, f2: 5200, q: 0.8, attack: 0.3 });
  }
}

/** At home: a few notes at the piano, never the same; the bath, the coffee, the springs of a bed. */
export function playHome(k) {
  if (!open()) return;
  const at = audio.currentTime + 0.02;
  if (k == "piano") {
    const scale = [262, 294, 330, 392, 440, 523, 587, 659];
    let n = 2 + Math.floor(Math.random() * 4),
      d = 0;
    for (let i = 0; i < 9; i++) {
      n = Math.max(0, Math.min(7, n + Math.floor(Math.random() * 5) - 2));
      const f = i == 8 ? 262 : scale[n];
      note(out, { type: "triangle", f, at: at + d, last: 0.9, gain: 0.07, attack: 0.006 });
      if (i % 3 == 0) note(out, { type: "sine", f: f / 2, at: at + d, last: 1.2, gain: 0.05, attack: 0.01 });
      d += [0.2, 0.2, 0.4][Math.floor(Math.random() * 3)];
    }
  }
  if (k == "eau") noise(out, { at, last: 1.6, gain: 0.05, f: 1500, f2: 700, q: 0.8, attack: 0.1 });
  if (k == "cafe") {
    noise(out, { at, last: 1.3, gain: 0.03, f: 3200, f2: 5200, q: 2, attack: 0.2 });
    note(out, { type: "sine", f: 180, f2: 240, at, last: 1.1, gain: 0.02, attack: 0.1 });
  }
  if (k == "outil") for (const [f, d] of [[1250, 0], [1680, 0.11], [1250, 0.24]]) note(out, { type: "triangle", f, at: at + d, last: 0.12, gain: 0.035, attack: 0.003 });
  if (k == "boing") for (const d of [0, 0.22]) note(out, { type: "sine", f: 170, f2: 420, at: at + d, last: 0.24, gain: 0.05, attack: 0.01 });
}

/** The little train: its whistle, a puff of steam, the wind of a descent, the wood of a bridge. */
export function playTrain(k, loud = 1) {
  if (!open()) return;
  const at = audio.currentTime + 0.01;
  if (k == "siffle")
    for (const [from, last] of [[0, 0.28], [0.4, 0.95]])
      for (const f of [622, 740, 932]) note(out, { type: "triangle", f: f * 0.97, f2: f, at: at + from, last, gain: 0.055, attack: 0.05 });
  if (k == "tchou") noise(out, { at, last: 0.2, gain: 0.05 * loud, f: 900, f2: 380, q: 0.7, attack: 0.012 });
  if (k == "vent") noise(out, { at, last: 6.5, gain: 0.07, f: 420, f2: 1500, q: 0.6, attack: 1.6 });
  if (k == "craque") {
    for (const d of [0, 0.09, 0.16, 0.34]) noise(out, { at: at + d, last: 0.07, gain: 0.1, f: 1500, f2: 500, q: 2 });
    note(out, { type: "sawtooth", f: 92, f2: 58, at: at + 0.4, last: 0.9, gain: 0.03, attack: 0.1 });
  }
  if (k == "surprise") for (const [n, f] of [311, 370, 440, 523].entries()) note(out, { type: "triangle", f, f2: f * 1.5, at: at + n * 0.03, last: 0.55, gain: 0.06, attack: 0.02 });
}

/** By the pond: the line that goes out, the float that goes down, what comes up, and what goes back; and the ice one breaks, stroke after stroke. */
export function playPond(k) {
  if (!open()) return;
  const at = audio.currentTime + 0.01;
  if (k == "coup" || k == "brise") {
    note(out, { f: 190, f2: 70, at, last: 0.16, gain: 0.2 });
    noise(out, { at, last: 0.12, gain: 0.12, f: 3600, f2: 1800, q: 1.1 });
    // It runs away under the ice.
    for (const d of k == "brise" ? [0.05, 0.11, 0.16, 0.24] : [0.09, 0.17]) noise(out, { at: at + d, last: 0.07, gain: 0.05, f: 5200 - d * 6000, f2: 2400, q: 3 });
  }
  if (k == "brise") noise(out, { at: at + 0.12, last: 0.55, gain: 0.08, f: 900, f2: 380, q: 0.8, attack: 0.03 });
  if (k == "lance") noise(out, { at, last: 0.45, gain: 0.05, f: 2600, f2: 900, q: 1.2, attack: 0.05 });
  if (k == "touche") for (const d of [0, 0.16]) note(out, { f: 420, f2: 190, at: at + d, last: 0.14, gain: 0.13 });
  if (k == "prise" || k == "plouf") {
    noise(out, { at, last: 0.5, gain: 0.09, f: k == "prise" ? 700 : 1300, f2: k == "prise" ? 1900 : 420, q: 0.8, attack: 0.015 });
    note(out, { f: k == "prise" ? 220 : 330, f2: k == "prise" ? 440 : 120, at, last: 0.24, gain: 0.1 });
  }
}

// ───────── The band of the forest ─────────

let bandBus = null;
function band() {
  if (bandBus) return bandBus;
  const g = audio.createGain(),
    through = (f) => {
      const k = audio.createBiquadFilter();
      k.type = "lowpass";
      k.frequency.value = f;
      k.Q.value = 0.4;
      k.connect(g);
      return k;
    };
  g.gain.value = 0;
  g.connect(out);
  return (bandBus = { g, reed: through(1700), wood: through(1500) });
}
/** A breath that lasts: it comes, stays, and stops. */
function hold(to, { type, f, at, last, gain, attack = 0.03, detune = 0, trembles = 0 }) {
  const o = audio.createOscillator(),
    g = audio.createGain(),
    end = at + Math.max(last, attack + 0.05);
  o.type = type;
  o.frequency.value = f;
  o.detune.value = detune;
  if (trembles) {
    const l = audio.createOscillator(),
      m = audio.createGain();
    l.frequency.value = 5.2;
    m.gain.setValueAtTime(0, at);
    m.gain.linearRampToValueAtTime(trembles, at + 0.5);
    l.connect(m).connect(o.detune);
    l.start(at);
    l.stop(end + 0.12);
  }
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(gain, at + attack);
  g.gain.setValueAtTime(gain * 0.85, end);
  g.gain.linearRampToValueAtTime(0, end + 0.08);
  o.connect(g).connect(to);
  o.start(at);
  o.stop(end + 0.12);
}
/** From nothing to full, as one comes nearer. */
export function bandLevel(v) {
  if (!bandBus && !v) return;
  if (!open()) return;
  band().g.gain.setTargetAtTime(v * 0.8, audio.currentTime, 0.12);
}
export function hushBand() {
  if (bandBus) bandBus.g.gain.setTargetAtTime(0, audio.currentTime, 0.05);
}
/** One note of the concert (domain/concert.ts), `wait` seconds from now, `last` seconds long. */
export function playBand({ who, n, v }, wait, last) {
  if (!open()) return;
  const b = band(),
    at = audio.currentTime + 0.05 + wait,
    f = 440 * 2 ** ((n - 69) / 12);
  if (who == "owl") {
    hold(b.wood, { type: "square", f, at, last, gain: 0.05 * v, attack: 0.04, trembles: last > 0.7 ? 9 : 0 });
    hold(b.g, { type: "triangle", f, at, last, gain: 0.1 * v, attack: 0.04, trembles: last > 0.7 ? 9 : 0 });
  } else if (who == "hedgehog") for (const d of [-7, 6]) hold(b.reed, { type: "sawtooth", f, at, last, gain: 0.08 * v, attack: 0.05, detune: d });
  else if (who == "fox") {
    note(b.g, { type: "triangle", f, at, last: Math.min(1.4, last + 0.35), gain: 0.42 * v, attack: 0.008 });
    note(b.g, { f: f * 2, at, last: 0.25, gain: 0.1 * v });
  } else if (n == 0) note(b.g, { f: 105, f2: 46, at, last: 0.22, gain: 0.5 * v });
  else if (n == 1) noise(b.g, { at, last: 0.13, gain: 0.3 * v, f: 1900, q: 0.6 });
  else noise(b.g, { at, last: n == 3 ? 2 : 0.06, gain: (n == 3 ? 0.14 : 0.12) * v, f: 8200, type: "highpass" });
}
/** Hands and wings, a few or many. */
export function playClaps(many) {
  if (!open()) return;
  const b = band();
  for (let i = 0; i < 26 + many * 8; i++) noise(b.g, { at: audio.currentTime + 0.1 + Math.random() * 3.2, last: 0.05, gain: 0.05 + Math.random() * 0.05, f: 1300 + Math.random() * 900, q: 1.3 });
}
