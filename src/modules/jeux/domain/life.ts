import { DAMAGE_COLORS, type DamageColor } from "./damage";

/** The life counter: from 1 to 4 players, each with a total that goes down from a common start. Nothing is shared, one phone. */
export const LIFE_STARTS = [20, 40, 8000] as const;
export const LIFE_MAX = 99_999;
export const LIFE_PLAYERS = 4;
const HISTORY_MAX = 60;

export interface LifeState {
  start: number;
  /** How many players are shown, 1 to 4. */
  count: number;
  names: string[];
  colors: DamageColor[];
  life: number[];
  /** What was done, newest last: the player and the change really applied (so that undoing is exact). */
  history: { i: number; d: number }[];
}

const NAMES = ["Joueur 1", "Joueur 2", "Joueur 3", "Joueur 4"];
const COLORS: DamageColor[] = ["bleu", "rouge", "vert", "violet"];

export const newLife = (start = 20): LifeState => ({ start, count: 2, names: [...NAMES], colors: [...COLORS], life: Array<number>(LIFE_PLAYERS).fill(start), history: [] });

/** From 1000 up (Yu-Gi-Oh style), the big buttons are worth 100 and 1000; below, 5. */
export const bigSteps = (start: number): number[] => (start >= 1000 ? [100, 1000] : [5]);

export const isOut = (life: number) => life <= 0;

/** The tap on a button: the total moves, within 0..LIFE_MAX. Out of the game at 0, but it can be brought back up. */
export function changeLife(s: LifeState, i: number, d: number): LifeState {
  const before = s.life[i];
  if (before === undefined) return s;
  const after = Math.min(LIFE_MAX, Math.max(0, before + d));
  if (after === before) return s;
  return { ...s, life: s.life.map((v, k) => (k === i ? after : v)), history: [...s.history, { i, d: after - before }].slice(-HISTORY_MAX) };
}

export function undoLife(s: LifeState): LifeState {
  const last = s.history[s.history.length - 1];
  if (!last) return s;
  return { ...s, life: s.life.map((v, k) => (k === last.i ? v - last.d : v)), history: s.history.slice(0, -1) };
}

/** Everyone back to the start. */
export const restartLife = (s: LifeState): LifeState => ({ ...s, life: s.life.map(() => s.start), history: [] });

/** A new total to start from: everyone goes back to it. */
export const setStart = (s: LifeState, start: number): LifeState => {
  const v = Math.min(LIFE_MAX, Math.max(1, Math.round(start)));
  return { ...s, start: v, life: s.life.map(() => v), history: [] };
};

export const setCount = (s: LifeState, count: number): LifeState => ({ ...s, count: Math.min(LIFE_PLAYERS, Math.max(1, Math.round(count))) });

/** What the phone had kept, read back with distrust: anything odd starts again. */
export function readLife(raw: unknown): LifeState {
  if (typeof raw !== "object" || raw === null) return newLife();
  const o = raw as Record<string, unknown>;
  const start = typeof o.start === "number" && Number.isFinite(o.start) ? Math.min(LIFE_MAX, Math.max(1, Math.round(o.start))) : 20;
  const base = newLife(start);
  const list = <T,>(v: unknown, map: (x: unknown, k: number) => T): T[] => Array.from({ length: LIFE_PLAYERS }, (_, k) => map(Array.isArray(v) ? v[k] : undefined, k));
  return {
    start,
    count: typeof o.count === "number" ? Math.min(LIFE_PLAYERS, Math.max(1, Math.round(o.count))) : 2,
    names: list(o.names, (x, k) => (typeof x === "string" ? x.slice(0, 30) : base.names[k]!)),
    colors: list(o.colors, (x, k) => DAMAGE_COLORS.find((c) => c === x) ?? base.colors[k]!),
    life: list(o.life, (x) => (typeof x === "number" && Number.isFinite(x) ? Math.min(LIFE_MAX, Math.max(0, Math.round(x))) : start)),
    history: (Array.isArray(o.history) ? o.history : [])
      .filter((h): h is { i: number; d: number } => typeof h === "object" && h !== null && Number.isInteger((h as { i: unknown }).i) && (h as { i: number }).i >= 0 && (h as { i: number }).i < LIFE_PLAYERS && Number.isFinite((h as { d: unknown }).d))
      .slice(-HISTORY_MAX),
  };
}
