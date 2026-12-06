/** Saute-nuages: a little cloud-hopper that bounces up from cloud to cloud. Pure; y grows upwards. The score is the height. */
export const W = 360;
export const H = 480;
export const HALF = 14; // half the hopper's width
export const GRAVITY = 1500;
export const JUMP = 740; // a bounce rises 182 px
export const SPRING = 1150; // a spring rises 440 px
export const ACCEL_MAX = 380;

export type CloudKind = "solid" | "moving" | "fragile" | "spring";

export interface Cloud {
  x: number;
  y: number;
  w: number;
  kind: CloudKind;
  /** Moving clouds swing around `ox`. */
  ox: number;
  amp: number;
  phase: number;
  speed: number;
  /** A fragile cloud that was touched. */
  gone: boolean;
}

export interface Run {
  x: number;
  y: number;
  vy: number;
  /** World y of the bottom edge of the screen. */
  cam: number;
  clouds: Cloud[];
  /** Highest y generated so far. */
  top: number;
  alive: boolean;
  /** Highest point reached. */
  peak: number;
  t: number;
}

/** What the player asks: a direction (-1, 0, 1) from the keys, or an x to head for (finger or mouse). */
export interface Input {
  dir: number;
  target: number | null;
}

/** Metres shown: one per 10 px climbed. */
export const metres = (r: Run) => Math.max(0, Math.floor(r.peak / 10));

const width = (peak: number) => Math.max(46, 76 - peak / 400);
/** Gap between two clouds: never beyond what a bounce can climb (182 px). */
const gapMax = (peak: number) => Math.min(150, 70 + peak / 90);
const gapMin = (peak: number) => Math.min(100, 45 + peak / 160);

function makeCloud(y: number, prev: Cloud | null, peak: number, rand: () => number): Cloud {
  const w = width(peak);
  const x = w / 2 + rand() * (W - w);
  const hard = Math.min(0.5, peak / 12000);
  let kind: CloudKind = "solid";
  const r = rand();
  if (r < 0.05) kind = "spring";
  else if (peak > 600 && r < 0.05 + 0.1 + hard * 0.5) kind = "moving";
  else if (peak > 1200 && r < 0.05 + 0.1 + hard * 0.5 + 0.08 + hard * 0.3 && prev?.kind !== "fragile") kind = "fragile";
  const amp = kind === "moving" ? 50 + rand() * 50 : 0;
  const ox = Math.min(W - w / 2 - amp, Math.max(w / 2 + amp, x));
  return { x: kind === "moving" ? ox : x, y, w, kind, ox, amp, phase: rand() * 6.28, speed: 1 + rand() * 1.2 + hard * 2, gone: false };
}

function fill(r: Run, rand: () => number) {
  while (r.top < r.cam + H + 160) {
    const prev = r.clouds[r.clouds.length - 1] ?? null;
    const gap = gapMin(r.peak) + rand() * (gapMax(r.peak) - gapMin(r.peak));
    r.top += gap;
    r.clouds.push(makeCloud(r.top, prev, r.peak, rand));
  }
}

export function newRun(rand: () => number): Run {
  const r: Run = { x: W / 2, y: 80, vy: JUMP, cam: 0, clouds: [], top: 0, alive: true, peak: 80, t: 0 };
  // A wide solid cloud under the start, then the climb.
  r.clouds.push({ x: W / 2, y: 40, w: 120, kind: "solid", ox: W / 2, amp: 0, phase: 0, speed: 0, gone: false });
  r.top = 40;
  fill(r, rand);
  return r;
}

/** Advances the run by `dt` seconds, in place. Returns the same run. */
export function step(r: Run, dt: number, input: Input, rand: () => number): Run {
  if (!r.alive) return r;
  r.t += dt;
  // Sideways: keys push, a finger pulls; the screen wraps.
  const vx = input.target !== null ? Math.max(-ACCEL_MAX, Math.min(ACCEL_MAX, (input.target - r.x) * 9)) : input.dir * ACCEL_MAX;
  r.x += vx * dt;
  if (r.x < -HALF) r.x += W + HALF * 2;
  if (r.x > W + HALF) r.x -= W + HALF * 2;

  for (const c of r.clouds) if (c.kind === "moving") c.x = Math.min(W - c.w / 2, Math.max(c.w / 2, c.ox + Math.sin(r.t * c.speed + c.phase) * c.amp));

  const prevY = r.y;
  r.vy -= GRAVITY * dt;
  r.y += r.vy * dt;
  if (r.vy < 0) {
    for (const c of r.clouds) {
      if (c.gone) continue;
      if (prevY >= c.y && r.y <= c.y && Math.abs(r.x - c.x) <= c.w / 2 + HALF * 0.6) {
        if (c.kind === "fragile") {
          c.gone = true; // it evaporates, no bounce
          continue;
        }
        r.y = c.y;
        r.vy = c.kind === "spring" ? SPRING : JUMP;
        break;
      }
    }
  }
  if (r.y > r.peak) r.peak = r.y;
  r.cam = Math.max(r.cam, r.y - H * 0.55);
  fill(r, rand);
  r.clouds = r.clouds.filter((c) => c.y > r.cam - 60 && !c.gone);
  if (r.y < r.cam - 30) r.alive = false;
  return r;
}
