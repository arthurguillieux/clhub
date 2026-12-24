/** The damage counter: tens only, from 0 to 990, for one player or for two facing each other across a board. */
export const DAMAGE_STEP = 10;
export const DAMAGE_MAX = 990;

/** The six backgrounds a counter can have. */
export const DAMAGE_COLORS = ["rouge", "bleu", "vert", "violet", "rose", "noir", "jaune"] as const;
export type DamageColor = (typeof DAMAGE_COLORS)[number];

/** `theirs` is null while there is a single counter. */
export interface DamageState {
  mine: number;
  theirs: number | null;
  mineColor: DamageColor;
  theirsColor: DamageColor;
  /** The damage carried by each creature waiting on the bench, one list per side. */
  benchMine: number[];
  benchTheirs: number[];
}

/** Five places on the bench, as in the card game. */
export const BENCH_MAX = 5;

export const EMPTY_DAMAGE: DamageState = { mine: 0, theirs: null, mineColor: "rouge", theirsColor: "bleu", benchMine: [], benchTheirs: [] };

/** One tap on + or −: ten more or ten fewer, never below 0 nor above 990. */
export function stepDamage(value: number, direction: 1 | -1): number {
  return Math.min(DAMAGE_MAX, Math.max(0, value + direction * DAMAGE_STEP));
}

const clean = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? Math.min(DAMAGE_MAX, Math.max(0, Math.round(v / DAMAGE_STEP) * DAMAGE_STEP)) : null);

/** What was kept on the phone, read back with distrust: anything odd starts again from zero. */
export function readDamage(raw: unknown): DamageState {
  if (typeof raw !== "object" || raw === null) return EMPTY_DAMAGE;
  const o = raw as Record<string, unknown>;
  const color = (v: unknown, fallback: DamageColor) => DAMAGE_COLORS.find((c) => c === v) ?? fallback;
  const bench = (v: unknown) => (Array.isArray(v) ? v.map(clean).filter((x): x is number => x !== null).slice(0, BENCH_MAX) : []);
  return {
    mine: clean(o.mine) ?? 0,
    theirs: clean(o.theirs),
    mineColor: color(o.mineColor, EMPTY_DAMAGE.mineColor),
    theirsColor: color(o.theirsColor, EMPTY_DAMAGE.theirsColor),
    benchMine: bench(o.benchMine),
    benchTheirs: bench(o.benchTheirs),
  };
}

/**
 * A creature retreats to the bench and keeps its damage. With no `take`, a fresh one steps up (0 damage) and the retreating one
 * goes to a new place on the bench; with `take`, that bench creature steps up with its own damage and the retreating one
 * takes its place. Returns null when the bench has no room, or `take` is not a place.
 */
export function retreat(active: number, bench: number[], take: number | null = null): { active: number; bench: number[] } | null {
  if (take === null) return bench.length >= BENCH_MAX ? null : { active: 0, bench: [...bench, active] };
  const up = bench[take];
  if (up === undefined) return null;
  return { active: up, bench: bench.map((d, i) => (i === take ? active : d)) };
}

/** Ten more or fewer on a bench creature (hit while waiting), within 0..990. */
export const stepBench = (bench: number[], i: number, direction: 1 | -1): number[] => bench.map((d, k) => (k === i ? stepDamage(d, direction) : d));

/** A bench creature leaves the bench (knocked out). */
export const dropBench = (bench: number[], i: number): number[] => bench.filter((_, k) => k !== i);
