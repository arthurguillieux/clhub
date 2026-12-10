/**
 * Beat Your Dindon: the turkey found the keys. Three lanes seen from above, the road coming down on him.
 * The battery empties as he drives; the caterer's van is behind every mistake. Pure; y grows downwards.
 */
export const W = 360;
export const H = 520;
export const LANES = [96, 180, 264] as const;
export const ROAD = { left: 54, right: 306 };
export const CAR = { y: 396, w: 40, h: 66 };
export const BOLT_CHARGE = 24;
export const DRAIN = 4.4;
export const CHASE_SECONDS = 7;
export const SPORT_SECONDS = 4;
const SLOW_SECONDS = 1.2;
/** Lanes per second the car can slide across. */
const STEER = 8;

export type Kind = "cone" | "log" | "fir" | "tractor" | "goose" | "ice" | "bolt" | "sport";
export const SIZES: Record<Kind, { w: number; h: number }> = {
  cone: { w: 30, h: 30 },
  log: { w: 66, h: 26 },
  fir: { w: 70, h: 36 },
  tractor: { w: 52, h: 76 },
  goose: { w: 40, h: 28 },
  ice: { w: 62, h: 46 },
  bolt: { w: 26, h: 34 },
  sport: { w: 30, h: 30 },
};

export interface Thing {
  kind: Kind;
  x: number;
  /** Centre. */
  y: number;
  /** Sideways speed: only the goose walks across. */
  vx: number;
  used?: boolean;
}

export interface Drive {
  /** The lane asked for, and where the car really is between the lanes (0 to 2). */
  lane: number;
  pos: number;
  dist: number;
  t: number;
  battery: number;
  things: Thing[];
  /** Distance left before the next row of the road. */
  until: number;
  sinceBolt: number;
  /** Seconds the caterer stays on his tail: another bump now and he is caught. */
  chase: number;
  slow: number;
  sport: number;
  /** null while driving. */
  end: null | "caught" | "empty";
}

export type Event = "bump" | "bolt" | "sport" | "ice" | "smash";

export const newDrive = (): Drive => ({ lane: 1, pos: 1, dist: 0, t: 0, battery: 100, things: [], until: 260, sinceBolt: 0, chase: 0, slow: 0, sport: 0, end: null });

export const metres = (d: Drive) => Math.floor(d.dist / 18);
export const cruiseAt = (dist: number) => Math.min(620, 250 + dist * 0.0085);
export const speedOf = (d: Drive) => cruiseAt(d.dist) * (d.sport > 0 ? 1.5 : d.slow > 0 ? 0.6 : 1);
export const carX = (pos: number) => LANES[0] + pos * (LANES[1] - LANES[0]);
/** Town, countryside, snowy mountain, and round again — by night every other time. */
export const sceneryAt = (m: number) => ({ place: Math.floor(m / 350) % 3, night: Math.floor(m / 1050) % 2 === 1 });

export function steer(d: Drive, by: -1 | 1): Drive {
  if (d.end) return d;
  return { ...d, lane: Math.max(0, Math.min(2, d.lane + by)) };
}

const pick = <T>(list: readonly T[], rand: () => number) => list[Math.floor(rand() * list.length)]!;

/** One row of the road. At least one lane always stays clear. */
function row(d: Drive, rand: () => number): { things: Thing[]; sinceBolt: number } {
  const y = -50;
  const things: Thing[] = [];
  const free: number[] = [0, 1, 2];
  const take = () => free.splice(Math.floor(rand() * free.length), 1)[0]!;
  const place = (kind: Kind, lane: number) => things.push({ kind, x: LANES[lane]!, y, vx: 0 });

  if (d.dist > 6000 && rand() < 0.12) {
    const fromLeft = rand() < 0.5;
    things.push({ kind: "goose", x: fromLeft ? ROAD.left - 20 : ROAD.right + 20, y, vx: (fromLeft ? 1 : -1) * (60 + rand() * 40) });
  } else {
    const blocked = rand() < Math.min(0.55, 0.15 + d.dist / 60000) ? 2 : 1;
    const solid: Kind[] = d.dist > 3000 ? ["cone", "log", "fir", "tractor"] : ["cone", "log"];
    for (let i = 0; i < blocked; i++) place(pick(solid, rand), take());
    if (d.dist > 4500 && free.length > 1 && rand() < 0.18) place("ice", take());
  }
  let sinceBolt = d.sinceBolt + 1;
  if (free.length && (sinceBolt >= 3 || rand() < 0.2)) {
    place("bolt", pick(free, rand));
    sinceBolt = 0;
  } else if (free.length && rand() < 0.05) place("sport", pick(free, rand));
  return { things, sinceBolt };
}

const touches = (t: Thing, x: number) => {
  const s = SIZES[t.kind];
  // A little forgiveness on the sides: grazing is not hitting.
  return Math.abs(t.x - x) < (s.w + CAR.w) / 2 - 7 && Math.abs(t.y - (CAR.y + CAR.h / 2)) < (s.h + CAR.h) / 2 - 5;
};

export function step(d: Drive, dt: number, rand: () => number): { drive: Drive; events: Event[] } {
  if (d.end) return { drive: d, events: [] };
  const events: Event[] = [];
  const v = speedOf(d);
  const dx = v * dt;
  const delta = d.lane - d.pos;
  const pos = Math.abs(delta) <= STEER * dt ? d.lane : d.pos + Math.sign(delta) * STEER * dt;
  let { lane, sinceBolt } = d;
  let battery = d.battery - DRAIN * dt;
  let chase = Math.max(0, d.chase - dt);
  let slow = Math.max(0, d.slow - dt);
  let sport = Math.max(0, d.sport - dt);
  let end: Drive["end"] = null;
  // Everything comes at the same pace, tractors too: anything slower would drift into the next row and shut the road.
  let things = d.things.map((t) => ({ ...t, y: t.y + dx, x: t.x + t.vx * dt })).filter((t) => t.y < H + 60);
  let until = d.until - dx;
  if (until <= 0) {
    const r = row(d, rand);
    things = [...things, ...r.things];
    sinceBolt = r.sinceBolt;
    // Never so close that there is no time to cross two lanes between a row and the next.
    until = Math.max(235, v * (0.62 + rand() * 0.3));
  }
  const x = carX(pos);
  things = things.filter((t) => {
    if (t.used || !touches(t, x)) return true;
    if (t.kind === "bolt") {
      battery = Math.min(100, battery + BOLT_CHARGE);
      events.push("bolt");
      return false;
    }
    if (t.kind === "sport") {
      sport = SPORT_SECONDS;
      slow = 0;
      events.push("sport");
      return false;
    }
    if (sport > 0) {
      events.push("smash");
      return false;
    }
    if (t.kind === "ice") {
      // He slides into a neighbouring lane.
      lane = lane === 1 ? (rand() < 0.5 ? 0 : 2) : 1;
      events.push("ice");
      t.used = true;
      return true;
    }
    events.push("bump");
    if (chase > 0) end = "caught";
    chase = CHASE_SECONDS;
    slow = SLOW_SECONDS;
    return false;
  });
  if (!end && battery <= 0) end = "empty";
  return { drive: { ...d, lane, pos, dist: d.dist + dx, t: d.t + dt, battery: Math.max(0, battery), things, until, sinceBolt, chase, slow, sport, end }, events };
}
