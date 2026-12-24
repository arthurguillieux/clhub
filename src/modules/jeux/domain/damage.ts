/** The damage counter: tens only, from 0 to 990, for one player or for two facing each other across a board. */
export const DAMAGE_STEP = 10;
export const DAMAGE_MAX = 990;

/** The six backgrounds a counter can have. */
export const DAMAGE_COLORS = ["rouge", "bleu", "vert", "violet", "rose", "noir"] as const;
export type DamageColor = (typeof DAMAGE_COLORS)[number];

/** `theirs` is null while there is a single counter. */
export interface DamageState {
  mine: number;
  theirs: number | null;
  mineColor: DamageColor;
  theirsColor: DamageColor;
}

export const EMPTY_DAMAGE: DamageState = { mine: 0, theirs: null, mineColor: "rouge", theirsColor: "bleu" };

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
  return { mine: clean(o.mine) ?? 0, theirs: clean(o.theirs), mineColor: color(o.mineColor, EMPTY_DAMAGE.mineColor), theirsColor: color(o.theirsColor, EMPTY_DAMAGE.theirsColor) };
}
