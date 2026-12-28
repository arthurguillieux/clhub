import { GAMES } from "./playground";

/** Where a member's villager really stands: the scene, the cell and its fractions, where they look, how high they sit, and what they do there. */
export interface Spot {
  s: string;
  x: number;
  y: number;
  a: number;
  up: number;
  pose: string | null;
  /** More precisely, for what older pages don't know: they go by `pose`. */
  how?: string | null;
}
/** What one does for fun (engine/antics.js), or on their bicycle (engine/bike.js), and what it looks like on a page that doesn't know it. */
export const HOWS: Record<string, string> = { lie: "sit", bath: "sit", curl: "sit", jump: "look", bend: "look", hide: "look", shower: "look", dance: "look", velo: "look", peche: "sit", prise: "sit", ...Object.fromEntries(Object.keys(GAMES).map((g) => [g, "look"])) };
/** A house by its home (« :1 »: upstairs), a room of the museum by its name: every page must mean the same one. */
const SCENE = /^(village|agora|bois|sud|est|tour|train|salle:(?:the|bar|atelier|labo)|home:[0-9a-f-]{36}(?::1)?|musee:[\w:-]{1,60})$/i;
const POSES = ["sit", "hands", "warm", "read", "look"];
const within = (v: unknown, most: number): v is number => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= most;

/** What a page says of it, or null when it makes no sense. */
export function spotFrom(v: unknown): Spot | null {
  const { s, x, y, a, up, pose, how } = (v ?? {}) as Record<string, unknown>;
  if (typeof s !== "string" || !SCENE.test(s) || !within(x, 500) || !within(y, 500) || !within(a, 1000) || !within(up, 5)) return null;
  return { s, x, y, a, up, pose: POSES.includes(pose as string) ? (pose as string) : null, ...(typeof how === "string" && Object.hasOwn(HOWS, how) ? { how } : {}) };
}
