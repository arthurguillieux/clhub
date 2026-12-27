/** Where a member's villager really stands: the scene, the cell and its fractions, where they look, how high they sit, and what they do there. */
export interface Spot {
  s: string;
  x: number;
  y: number;
  a: number;
  up: number;
  pose: string | null;
}
/** A house by its home, a room of the museum by its name: every page must mean the same one. */
const SCENE = /^(village|agora|bois|sud|est|tour|home:[0-9a-f-]{36}|musee:[\w:-]{1,60})$/i;
const POSES = ["sit", "hands", "warm", "read", "look"];
const within = (v: unknown, most: number): v is number => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= most;

/** What a page says of it, or null when it makes no sense. */
export function spotFrom(v: unknown): Spot | null {
  const { s, x, y, a, up, pose } = (v ?? {}) as Record<string, unknown>;
  if (typeof s !== "string" || !SCENE.test(s) || !within(x, 500) || !within(y, 500) || !within(a, 1000) || !within(up, 5)) return null;
  return { s, x, y, a, up, pose: POSES.includes(pose as string) ? (pose as string) : null };
}
