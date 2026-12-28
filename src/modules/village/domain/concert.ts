/**
 * The concert of the park: every Saturday from six to midnight, by the clock of the club, the band of the forest plays in the
 * bandstand. Three tunes a week, written here from the number of the week: the same for everybody, at the same moment, and
 * never those of the week before. Nothing is recorded, nothing is borrowed.
 */
export type Player = "owl" | "hedgehog" | "fox" | "duck";
/** `at` and `last` in beats; `n`: a midi pitch, or for the drums which of them; `v`: how loud, from 0 to 1. */
export interface Note {
  who: Player;
  at: number;
  last: number;
  n: number;
  v: number;
}
export type Style = "valse" | "swing" | "marche" | "bossa" | "ballade";
export interface Tune {
  title: string;
  style: Style;
  bpm: number;
  /** How long it lasts, in beats. */
  beats: number;
  /** In the order they are played. */
  notes: Note[];
}
export const KICK = 0,
  SNARE = 1,
  HAT = 2,
  CYMBAL = 3;

// ───────── When ─────────

const HOUR = 3_600_000;
const FROM = 18;
const paris = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
/** When the concert of that moment began, or null: nobody plays. The clocks never change on a Saturday evening. */
export function concertAt(ms: number): number | null {
  const p = Object.fromEntries(paris.formatToParts(ms).map((x) => [x.type, x.value]));
  if (p.weekday !== "Sat" || Number(p.hour) < FROM) return null;
  return Math.floor(ms / 1000) * 1000 - ((Number(p.hour) - FROM) * 3600 + Number(p.minute) * 60 + Number(p.second)) * 1000;
}
/** The number of the week a moment belongs to, from Sunday to Saturday: the programme turns once the last tune is over. */
export const weekOf = (ms: number): number => Math.floor((Date.parse(new Date(ms).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" })) / (24 * HOUR) + 4) / 7);

// ───────── How it is written ─────────

/** The same dice each time for the same number. */
function dice(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, pick: <T>(of: readonly T[]): T => of[Math.floor(next() * of.length)]! };
}
const MAJOR = [0, 2, 4, 5, 7, 9, 11],
  MINOR = [0, 2, 3, 5, 7, 8, 10];
/** One chord a bar, by its degree: the tune (twice, then once more at the end) and what comes between. */
const CHORDS = {
  major: { a: [[0, 5, 1, 4, 0, 5, 4, 0], [0, 3, 4, 0, 5, 1, 4, 0], [0, 4, 5, 3, 0, 3, 4, 0]], b: [[3, 3, 0, 0, 1, 1, 4, 4], [5, 5, 1, 1, 3, 3, 4, 4]] },
  minor: { a: [[0, 3, 0, 4, 5, 3, 4, 0], [0, 6, 5, 4, 0, 3, 4, 0], [0, 0, 3, 3, 5, 3, 4, 0]], b: [[2, 6, 5, 2, 3, 0, 4, 4], [5, 5, 2, 2, 3, 3, 4, 4]] },
};
interface Manner {
  bar: number;
  bpm: [number, number];
  minor: number;
  turns: number;
  /** How a bar of the tune may be cut. */
  cuts: number[][];
  /** The offbeats come late. */
  swings?: boolean;
  bass: (root: number, third: number, fifth: number, next: number) => [at: number, last: number, n: number][];
  chords: [at: number, last: number][];
  drums: [at: number, which: number, v: number][];
  titles: string[];
}
const MANNERS: Record<Style, Manner> = {
  valse: {
    bar: 3, bpm: [132, 150], minor: 0.5, turns: 2,
    cuts: [[2, 1], [1, 1, 1], [1.5, 0.5, 1], [1, 2], [0.5, 0.5, 1, 1]],
    bass: (r, _, f, n) => [[0, 2.6, n === r ? f : r]],
    chords: [[1, 0.6], [2, 0.6]],
    drums: [[0, KICK, 0.6], [1, HAT, 0.5], [2, HAT, 0.5]],
    titles: ["La valse du hérisson", "La valse des feuilles", "La valse à trois pattes", "La valse du dernier nénuphar", "La valse des lucioles"],
  },
  swing: {
    bar: 4, bpm: [120, 140], minor: 0.3, turns: 2, swings: true,
    cuts: [[1, 0.5, 0.5, 1, 1], [1.5, 0.5, 2], [0.5, 0.5, 1, 0.5, 0.5, 1], [1, 1, 0.5, 1.5], [0.5, 1.5, 1, 1]],
    bass: (r, t, f, n) => [[0, 0.9, r], [1, 0.9, t], [2, 0.9, f], [3, 0.9, n > f ? n - 1 : n + 1]],
    chords: [[0, 0.5], [1.5, 0.4]],
    drums: [[0, KICK, 0.45], [0, HAT, 0.5], [1, HAT, 0.7], [1.5, HAT, 0.4], [1, SNARE, 0.3], [2, HAT, 0.5], [3, HAT, 0.7], [3.5, HAT, 0.4], [3, SNARE, 0.35]],
    titles: ["Le swing de la mare", "Le swing du terrier", "Queue touffue", "Minuit sous la souche", "Le swing des trois canards"],
  },
  marche: {
    bar: 4, bpm: [104, 116], minor: 0, turns: 2,
    cuts: [[1, 0.5, 0.5, 1, 1], [1, 1, 2], [1.5, 0.5, 1, 1], [0.5, 0.5, 0.5, 0.5, 2], [1, 1, 1, 1]],
    bass: (r, _, f) => [[0, 0.8, r], [2, 0.8, f]],
    chords: [[1, 0.45], [3, 0.45]],
    drums: [[0, KICK, 0.7], [1, SNARE, 0.4], [2, KICK, 0.6], [3, SNARE, 0.4], [3.5, SNARE, 0.25], [3.75, SNARE, 0.25]],
    titles: ["La marche des canards", "La parade des champignons", "En route pour la clairière", "La marche du petit train", "Tous derrière le renard"],
  },
  bossa: {
    bar: 4, bpm: [112, 126], minor: 0.6, turns: 2,
    cuts: [[1.5, 1.5, 1], [0.5, 1, 1, 1.5], [2, 1.5, 0.5], [1.5, 0.5, 2], [1, 0.5, 1, 1.5]],
    bass: (r, _, f) => [[0, 1.4, r], [1.5, 0.45, r], [2, 1.4, f], [3.5, 0.45, f]],
    chords: [[0, 0.5], [1.5, 0.5], [3, 0.5]],
    drums: [[0, KICK, 0.45], [0, HAT, 0.35], [0.5, HAT, 0.25], [1, HAT, 0.35], [1.5, SNARE, 0.25], [2, KICK, 0.4], [2, HAT, 0.35], [2.5, HAT, 0.25], [3, SNARE, 0.25], [3.5, HAT, 0.25]],
    titles: ["La bossa du ponton", "Un renard à la plage", "La sieste au soleil", "La bossa des roseaux", "Les pieds dans l'eau"],
  },
  ballade: {
    bar: 4, bpm: [74, 84], minor: 0.5, turns: 1,
    cuts: [[3, 1], [2, 1, 1], [1.5, 0.5, 2], [2, 2], [1, 1, 2]],
    bass: (r, _, f) => [[0, 1.9, r], [2, 1.9, f]],
    chords: [[0, 3.8]],
    drums: [[0, KICK, 0.3], [2, HAT, 0.3], [3, HAT, 0.2]],
    titles: ["La chouette ne dort pas", "La lune sur la mare", "Doucement, les petits dorment", "La chanson de la vieille souche", "Le banc du fond"],
  },
};

/** A tune, whole, out of a number. */
export function compose(style: Style, seed: number, title = MANNERS[style].titles[0]!): Tune {
  const m = MANNERS[style],
    { next, pick } = dice(seed),
    minor = next() < m.minor,
    scale = minor ? MINOR : MAJOR,
    chords = CHORDS[minor ? "minor" : "major"],
    key = 57 + Math.floor(next() * 8),
    bpm = Math.round(m.bpm[0] + next() * (m.bpm[1] - m.bpm[0]));
  /** A degree of the scale, as a pitch; the leading note leads, in minor too. */
  const pitch = (degree: number, chord: number) => key + 12 * Math.floor(degree / 7) + scale[((degree % 7) + 7) % 7]! + (minor && chord === 4 && ((degree % 7) + 7) % 7 === 6 ? 1 : 0);
  const inChord = (degree: number, chord: number) => [0, 2, 4].includes((((degree - chord) % 7) + 7) % 7);
  const nearest = (degree: number, chord: number) => [0, 1, -1, 2, -2].map((d) => degree + d).find((d) => inChord(d, chord))!;

  /** Eight bars of tune: a first idea, answered three times, and brought home. */
  type Bar = [at: number, last: number, degree: number][];
  const phrase = (over: number[], home: boolean, from: number): Bar[] => {
    const ideas = [0, 1, 2].map(() => {
      const cut = pick(m.cuts);
      return { cut, steps: cut.map(() => pick([1, 1, -1, -1, 2, -2, 0])) };
    });
    let d = from;
    return over.map((chord, i) => {
      if (home && i === 7) return [[0, m.bar, 7]];
      const { cut, steps } = ideas[[0, 1, 0, 2, 0, 1, 0, 2][i]!]!;
      let at = 0;
      return cut.map((last, j) => {
        d += j ? steps[j]! : 0;
        // Neither too high nor too low: it turns back.
        if (d > 11) d = 20 - d;
        if (d < 2) d = 5 - d;
        // What is heard long, or first, belongs to the chord.
        if (!j || last >= 1.5) d = nearest(d, chord);
        const note: Bar[number] = [at, last, d];
        at += last;
        return note;
      });
    });
  };
  const [ca, cb] = [pick(chords.a), pick(chords.b)],
    a = phrase(ca, true, 4 + Math.floor(next() * 4)),
    b = phrase(cb, false, 8);
  const parts = Array.from({ length: m.turns }, () => [[ca, a], [ca, a], [cb, b], [ca, a]] as const).flat();

  const notes: Note[] = [];
  const late = (at: number) => (m.swings && at % 1 === 0.5 ? at + 0.16 : at);
  const play = (who: Player, at: number, last: number, n: number, v: number) => notes.push({ who, at: late(at), last, n, v });
  const bars = parts.flatMap(([over, tune], p) => over.map((chord, i) => ({ chord, tune: tune[i]!, p, i })));
  bars.forEach(({ chord, tune, p, i }, at) => {
    const t = at * m.bar,
      end = at === bars.length - 1,
      // The hedgehog leads in the middle, and when the first part comes round again.
      hedgehog = p % 4 === 2 || p === 5;
    for (const [u, last, degree] of tune) play(hedgehog ? "hedgehog" : "owl", t + u, last * 0.92, pitch(degree, chord) + (hedgehog ? 0 : 12), hedgehog ? 0.75 : 0.8);
    // Whoever doesn't lead holds a long note, or marks the chords.
    if (hedgehog && i % 2 === 0) play("owl", t, m.bar * 1.9, pitch(chord + 2, chord) + (chord > 3 ? 0 : 12), 0.35);
    const triad = [0, 2, 4].map((d) => pitch(chord + d, chord)).map((n) => 55 + ((((n - 55) % 12) + 12) % 12));
    if (!hedgehog) for (const [u, last] of end ? [[0, m.bar] as const] : m.chords) for (const n of triad) play("hedgehog", t + u, last, n, 0.3);
    const low = (n: number) => 33 + ((((n - 33) % 12) + 12) % 12),
      [r, th, f] = [0, 2, 4].map((d) => low(pitch(chord + d, chord))) as [number, number, number],
      then = bars[at + 1]?.chord ?? 0;
    for (const [u, last, n] of end ? [[0, m.bar, r] as const] : m.bass(r, th, f, m.bar === 3 && i % 2 ? r : low(pitch(then, then)))) play("fox", t + u, last, n, 0.8);
    if (end) play("duck", t, m.bar, CYMBAL, 0.6);
    else for (const [u, which, v] of m.drums) play("duck", t + u, 0.2, which, v);
    // Before each part, the drum announces it.
    if (i === 7 && !end) for (const u of [m.bar - 1, m.bar - 0.5]) play("duck", t + u, 0.2, SNARE, 0.4);
  });
  notes.sort((x, y) => x.at - y.at);
  return { title, style, bpm, beats: bars.length * m.bar, notes };
}

// ───────── The evening ─────────

/** Between two tunes: they are clapped, and somebody turns a page. */
export const REST_MS = 14_000;
export const lengthOf = (t: Tune) => (t.beats * 60_000) / t.bpm;
const STYLES: Style[] = ["valse", "swing", "marche", "bossa", "ballade"];
/** What is played that week: three manners out of five, never the two titles of a neighbouring week. */
export function programme(week: number): Tune[] {
  const { next } = dice(week * 7919);
  const styles = [...STYLES].map((s) => [next(), s] as const).sort((a, b) => a[0] - b[0]).slice(0, 3);
  return styles.map(([, s], i) => compose(s, week * 101 + i, MANNERS[s].titles[(week + STYLES.indexOf(s)) % MANNERS[s].titles.length]));
}
/** Where the evening has got to, `since` its beginning: which tune and how far into it, in ms; past its end, it is being clapped. */
export function playingAt(tunes: Tune[], since: number): { i: number; into: number } {
  const round = tunes.reduce((s, t) => s + lengthOf(t) + REST_MS, 0);
  let into = since % round;
  for (let i = 0; ; i++) {
    const all = lengthOf(tunes[i]!) + REST_MS;
    if (into < all || i === tunes.length - 1) return { i, into };
    into -= all;
  }
}
