/**
 * Shoot'Em Up !: a wedding in a French garden. People pop up from behind the hedges, hold a pose and hide again.
 * Guests are to be photographed, waiters never. Pure; y grows downwards.
 */
export const W = 480;
export const H = 640;
export const FILM = 36;
export const RINGS = 3;
export const RELOAD = 1.1;
export const RISE = 0.28;
/** How long a photographed person stays on screen before hiding. */
const AFTER_SHOT = 0.3;

export type Row = "far" | "mid" | "near";
/** Each row of hedges: where its top is, how big people are drawn behind it, and what a guest there is worth. */
export const ROWS: Record<Row, { top: number; scale: number; points: number }> = {
  far: { top: 252, scale: 0.64, points: 150 },
  mid: { top: 372, scale: 0.98, points: 100 },
  near: { top: 508, scale: 1.24, points: 50 },
};

export const SPOTS: { row: Row; x: number }[] = [
  ...[66, 150, 330, 414].map((x) => ({ row: "far" as const, x })),
  ...[56, 140, 340, 424].map((x) => ({ row: "mid" as const, x })),
  ...[60, 140, 340, 420].map((x) => ({ row: "near" as const, x })),
];

export const GUESTS = ["mariee", "marie", "temoin", "tante", "oncle", "enfant"] as const;
export type Kind = (typeof GUESTS)[number] | "couple" | "serveur";
export type Grade = "perfect" | "good" | "blur";

export interface Actor {
  id: number;
  spot: number;
  kind: Kind;
  age: number;
  /** Seconds between fully up and starting to hide. */
  dwell: number;
  /** The pose, counted from fully up. */
  poseAt: number;
  poseFor: number;
  shot: boolean;
}

export interface Shot {
  kind: Kind;
  grade: Grade | "waiter";
  points: number;
}

export interface Wedding {
  t: number;
  actors: Actor[];
  nextIn: number;
  nextId: number;
  film: number;
  /** Seconds of reloading left; 0 when the camera is ready. */
  reloading: number;
  rings: number;
  score: number;
  photos: number;
  perfects: number;
  album: Shot[];
  over: boolean;
}

export type Event =
  | { type: "shot"; x: number; y: number; shot: Shot; ringBack: boolean }
  | { type: "nothing"; x: number; y: number }
  | { type: "empty" }
  | { type: "missed"; x: number; y: number };

export const newWedding = (): Wedding => ({ t: 0, actors: [], nextIn: 0.6, nextId: 1, film: FILM, reloading: 0, rings: RINGS, score: 0, photos: 0, perfects: 0, album: [], over: false });

export const MOMENTS_OF_DAY = ["Cérémonie", "Vin d’honneur", "Photo de groupe", "Heure dorée"] as const;
export const momentOf = (t: number) => (t < 30 ? 0 : t < 70 ? 1 : t < 110 ? 2 : 3);

export const dwellAt = (t: number) => Math.max(1.35, 3.1 - t * 0.011);
const poseForAt = (t: number) => Math.max(0.42, 0.85 - t * 0.0028);
const intervalAt = (t: number) => Math.max(0.55, 1.55 - t * 0.007);
const crowdAt = (t: number) => (t < 20 ? 2 : t < 60 ? 3 : t < 120 ? 4 : 5);

/** How far out of its hedge someone is: 0 hidden, 1 fully up. */
export function upOf(a: Actor): number {
  if (a.age < RISE) return a.age / RISE;
  const falling = a.age - RISE - a.dwell;
  return falling <= 0 ? 1 : Math.max(0, 1 - falling / RISE);
}

function spawn(w: Wedding, rand: () => number): Actor | null {
  const taken = new Set(w.actors.map((a) => a.spot));
  const free = SPOTS.map((_, i) => i).filter((i) => !taken.has(i));
  if (!free.length) return null;
  const spot = free[Math.floor(rand() * free.length)]!;
  const r = rand();
  const waiter = w.t < 30 ? 0.18 : 0.28;
  let kind: Kind;
  if (w.t > 20 && r < 0.05 && !w.actors.some((a) => a.kind === "couple")) kind = "couple";
  else if (r < 0.05 + waiter) kind = "serveur";
  else kind = GUESTS[Math.floor(rand() * GUESTS.length)]!;
  const dwell = dwellAt(w.t) * (kind === "couple" ? 0.85 : 1);
  const poseFor = poseForAt(w.t);
  return { id: w.nextId, spot, kind, age: 0, dwell, poseAt: (dwell - poseFor) * (0.45 + rand() * 0.4), poseFor, shot: false };
}

export function step(w: Wedding, dt: number, rand: () => number): { wedding: Wedding; events: Event[] } {
  if (w.over) return { wedding: w, events: [] };
  const events: Event[] = [];
  let { rings, nextIn, nextId, film, reloading } = w;
  if (reloading > 0) {
    reloading = Math.max(0, reloading - dt);
    if (reloading === 0) film = FILM;
  }
  const actors: Actor[] = [];
  for (const a of w.actors) {
    const age = a.age + dt;
    const leaves = RISE + a.dwell;
    // A guest who starts hiding without having been photographed is a moment missed.
    if (!a.shot && a.kind !== "serveur" && a.age < leaves && age >= leaves) {
      rings -= 1;
      const s = SPOTS[a.spot]!;
      events.push({ type: "missed", x: s.x, y: ROWS[s.row].top - 60 * ROWS[s.row].scale });
    }
    if (age < leaves + RISE) actors.push({ ...a, age });
  }
  const t = w.t + dt;
  nextIn -= dt;
  if (nextIn <= 0 && actors.length < crowdAt(t)) {
    const a = spawn({ ...w, t, actors, nextId }, rand);
    if (a) {
      actors.push(a);
      nextId += 1;
    }
    nextIn = intervalAt(t);
  }
  return { wedding: { ...w, t, actors, nextIn, nextId, film, reloading, rings: Math.max(0, rings), over: rings <= 0 }, events };
}

/** The person under the viewfinder, the nearest row first. */
function aimedAt(w: Wedding, x: number, y: number): Actor | null {
  const depth: Record<Row, number> = { near: 2, mid: 1, far: 0 };
  const hits = w.actors.filter((a) => {
    if (a.shot || upOf(a) < 0.45) return false;
    const s = SPOTS[a.spot]!;
    const { top, scale } = ROWS[s.row];
    const half = (a.kind === "couple" ? 52 : 32) * scale;
    // A finger is wide: the far row gets a little more than its drawing.
    const slack = s.row === "far" ? 10 : 5;
    return Math.abs(x - s.x) <= half + slack && y >= top - 92 * scale * upOf(a) - slack && y <= top + 12;
  });
  hits.sort((a, b) => depth[SPOTS[b.spot]!.row] - depth[SPOTS[a.spot]!.row]);
  return hits[0] ?? null;
}

export function gradeOf(a: Actor): Grade {
  const u = a.age - RISE;
  if (u < a.poseAt) return "good";
  return u <= a.poseAt + a.poseFor ? "perfect" : "blur";
}

export function shoot(w: Wedding, x: number, y: number): { wedding: Wedding; events: Event[] } {
  if (w.over || w.reloading > 0) return { wedding: w, events: [] };
  if (w.film <= 0) return { wedding: w, events: [{ type: "empty" }] };
  const film = w.film - 1;
  const a = aimedAt(w, x, y);
  if (!a) return { wedding: { ...w, film }, events: [{ type: "nothing", x, y }] };

  let { rings, score, perfects } = w;
  let shot: Shot;
  let ringBack = false;
  if (a.kind === "serveur") {
    rings -= 1;
    const lost = Math.min(score, 100);
    score -= lost;
    shot = { kind: a.kind, grade: "waiter", points: -lost };
  } else {
    const grade = gradeOf(a);
    const base = ROWS[SPOTS[a.spot]!.row].points * (a.kind === "couple" ? 3 : 1);
    const points = grade === "perfect" ? base * 3 : grade === "good" ? base : Math.round(base / 2);
    score += points;
    if (grade === "perfect") {
      perfects += 1;
      // The couple caught in their pose is the picture of the day: one ring comes back.
      if (a.kind === "couple" && rings < RINGS) {
        rings += 1;
        ringBack = true;
      }
    }
    shot = { kind: a.kind, grade, points };
  }
  // Photographed: they hide almost at once.
  const actors = w.actors.map((o) => (o.id === a.id ? { ...o, shot: true, dwell: Math.min(o.dwell, o.age - RISE + AFTER_SHOT) } : o));
  const wedding = { ...w, film, actors, rings: Math.max(0, rings), score, perfects, photos: w.photos + (shot.grade === "waiter" ? 0 : 1), album: [...w.album, shot], over: rings <= 0 };
  return { wedding, events: [{ type: "shot", x, y, shot, ringBack }] };
}

export function reload(w: Wedding): Wedding {
  if (w.over || w.reloading > 0 || w.film === FILM) return w;
  return { ...w, reloading: RELOAD };
}

/** The six pictures the album keeps: the best first, one per kind when possible, and one ruined shot for the laugh. */
export function albumOf(shots: Shot[]): Shot[] {
  const rank = (s: Shot) => (s.grade === "perfect" ? 3 : s.grade === "good" ? 2 : 1) * 1000 + s.points;
  const good = shots.filter((s) => s.grade !== "waiter").sort((a, b) => rank(b) - rank(a));
  const ruined = shots.find((s) => s.grade === "waiter");
  const room = ruined ? 5 : 6;
  const seen = new Set<Kind>();
  const picked: Shot[] = [];
  for (const s of good) {
    if (picked.length >= room || seen.has(s.kind)) continue;
    picked.push(s);
    seen.add(s.kind);
  }
  for (const s of good) if (picked.length < room && !picked.includes(s)) picked.push(s);
  return ruined ? [...picked, ruined] : picked;
}
