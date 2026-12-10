/**
 * À l'antenne !: carry the tapes across the lot before the programme starts. Trolleys and cameras to dodge,
 * then the live set, crossed from one rolling platform to the next, up to the five slots of the evening.
 * Pure; cells, row 0 at the top.
 */
export const COLS = 9;
export const ROWS = 13;
export const LIVES = 3;
export const PROGRAMMES = ["Météo", "Jeu", "Série", "JT", "Direct"] as const;
export const SLOTS = [0, 2, 4, 6, 8] as const;
export const START = { x: 4, row: 12 };
/** What is left out on each side of the runner's square and of what rolls, and the margin past a platform's edge. */
const RUNNER = 0.32;
const THING = 0.16;
const EDGE = 0.32;

export interface Lane {
  row: number;
  kind: "road" | "set";
  /** Cells per second at the first evening; the sign gives the way. */
  speed: number;
  len: number;
  count: number;
  period: number;
  look: "chariot" | "camera" | "malle" | "voiturette" | "perchman" | "praticable";
}

export const LANES: Lane[] = [
  { row: 1, kind: "set", speed: 0.9, len: 3, count: 3, period: 13.5, look: "praticable" },
  { row: 2, kind: "set", speed: -1.2, len: 2, count: 4, period: 14, look: "praticable" },
  { row: 3, kind: "set", speed: 1.5, len: 4, count: 2, period: 13, look: "praticable" },
  { row: 4, kind: "set", speed: -0.8, len: 2, count: 3, period: 12, look: "praticable" },
  { row: 5, kind: "set", speed: 1.05, len: 3, count: 3, period: 14, look: "praticable" },
  { row: 7, kind: "road", speed: -1.7, len: 2, count: 2, period: 12, look: "voiturette" },
  { row: 8, kind: "road", speed: 1.1, len: 1, count: 3, period: 12, look: "camera" },
  { row: 9, kind: "road", speed: -0.9, len: 1, count: 3, period: 11, look: "perchman" },
  { row: 10, kind: "road", speed: 1.4, len: 1, count: 2, period: 11, look: "chariot" },
  { row: 11, kind: "road", speed: -0.8, len: 1, count: 3, period: 12, look: "malle" },
];

export type Dir = "up" | "down" | "left" | "right";

export interface Show {
  x: number;
  row: number;
  /** The furthest row of this crossing: each new one scores. */
  best: number;
  /** How far the lanes have rolled, in seconds at the first evening's pace. */
  phase: number;
  left: number;
  filled: boolean[];
  evening: number;
  lives: number;
  score: number;
  tapes: number;
  over: boolean;
}

export type Event = { type: "hit" | "fell" | "late" | "off" } | { type: "slot"; slot: number; points: number } | { type: "evening"; evening: number };

// Capped where every slot can still be reached from any moment.
export const paceOf = (evening: number) => Math.min(2.1, 1 + (evening - 1) * 0.15);
export const clockOf = (evening: number) => Math.max(13, 30 - (evening - 1) * 2.5);

export const newShow = (): Show => ({ x: START.x, row: START.row, best: START.row, phase: 0, left: clockOf(1), filled: PROGRAMMES.map(() => false), evening: 1, lives: LIVES, score: 0, tapes: 0, over: false });

/** The left edge of each thing on a lane. */
export function onLane(lane: Lane, phase: number): number[] {
  return Array.from({ length: lane.count }, (_, k) => {
    const at = (k * lane.period) / lane.count + lane.speed * phase + lane.row * 1.7;
    return (((at % lane.period) + lane.period) % lane.period) - lane.len;
  });
}

const laneOf = (row: number) => LANES.find((l) => l.row === row);

function back(s: Show): Show {
  return { ...s, x: START.x, row: START.row, best: START.row, left: clockOf(s.evening) };
}

function miss(s: Show): Show {
  const lives = s.lives - 1;
  return lives <= 0 ? { ...s, lives: 0, over: true } : back({ ...s, lives });
}

/** What happens to whoever stands where they stand. */
function standing(s: Show): "ok" | "hit" | "fell" {
  const lane = laneOf(s.row);
  if (!lane) return "ok";
  const things = onLane(lane, s.phase);
  // Forgiving on purpose: grazing is not being run over, and a foot on the edge of a platform holds.
  if (lane.kind === "road") return things.some((x) => s.x + 1 - RUNNER > x + THING && s.x + RUNNER < x + lane.len - THING) ? "hit" : "ok";
  return things.some((x) => s.x + 0.5 >= x - EDGE && s.x + 0.5 <= x + lane.len + EDGE) ? "ok" : "fell";
}

export function hop(s: Show, dir: Dir): { show: Show; events: Event[] } {
  if (s.over) return { show: s, events: [] };
  const row = s.row + (dir === "up" ? -1 : dir === "down" ? 1 : 0);
  let x = s.x + (dir === "left" ? -1 : dir === "right" ? 1 : 0);
  if (row < 0 || row >= ROWS || x < -0.45 || x > COLS - 0.55) return { show: s, events: [] };
  x = Math.max(0, Math.min(COLS - 1, x));
  // Off the live set, back onto whole squares.
  if (!laneOf(row) || laneOf(row)!.kind === "road") x = Math.round(x);
  let score = s.score;
  let best = s.best;
  if (row < best) {
    best = row;
    score += 10;
  }
  if (row === 0) {
    const slot = SLOTS.findIndex((c, i) => !s.filled[i] && Math.abs(c - x) <= 0.8);
    if (slot < 0) return { show: miss(s), events: [{ type: "off" }] };
    const points = 100 + Math.floor(s.left) * 10;
    const filled = s.filled.map((f, i) => f || i === slot);
    const events: Event[] = [{ type: "slot", slot, points }];
    let next: Show = { ...s, filled, score: score + points, tapes: s.tapes + 1 };
    if (filled.every(Boolean)) {
      const evening = s.evening + 1;
      next = { ...next, evening, filled: PROGRAMMES.map(() => false), score: next.score + 1000 };
      events.push({ type: "evening", evening });
    }
    return { show: back(next), events };
  }
  const moved: Show = { ...s, x, row, best, score };
  const there = standing(moved);
  return there === "ok" ? { show: moved, events: [] } : { show: miss(moved), events: [{ type: there }] };
}

export function step(s: Show, dt: number): { show: Show; events: Event[] } {
  if (s.over) return { show: s, events: [] };
  const pace = paceOf(s.evening);
  const lane = laneOf(s.row);
  const x = lane?.kind === "set" ? s.x + lane.speed * pace * dt : s.x;
  const next: Show = { ...s, x, phase: s.phase + pace * dt, left: s.left - dt };
  if (next.left <= 0) return { show: miss(next), events: [{ type: "late" }] };
  // Carried out of the picture.
  if (x < -0.5 || x > COLS - 0.5) return { show: miss(next), events: [{ type: "fell" }] };
  const there = standing(next);
  return there === "ok" ? { show: next, events: [] } : { show: miss(next), events: [{ type: there }] };
}
