import type { Point } from "./wild";

/**
 * East of the village: a wood where the path winds, and at its end a tower that is older than everything else. Whoever
 * climbs it does so floor after floor (domain/tower.ts). Its plan, in cells; north at the top.
 */
export const WIDE = 36,
  LONG = 70;
/** From the village: open to all, barred by the aura, or barred too, but one may go all the same. */
export type EastWay = "open" | "dare" | "shut";
/** What the aura does to whoever comes near. */
export const AURA = {
  n: "Une aura maléfique",
  text: "Elle barre la route, violette, et elle ronronne presque. Tes pieds ont déjà fait demi-tour, et ils ont plutôt raison : ce qui dort dans la tour, là-bas, n'a pas encore envie de visite.",
} as const;
/** The middle of the tower, and how far its steps reach. */
export const FOOT: Point = [18, 11];
export const STEPS = 6.2;
/** The bends of the path, from the village to the gate: one comes in from the south, straight ahead, and it is straight ahead too that one comes up to the tower. */
export const BENDS: Point[] = [[18, 78], [18, 68], [18, 58], [15.8, 52.4], [11.4, 48], [11, 43], [15.2, 39.2], [21.4, 37], [24.8, 32.6], [22.6, 28], [18.4, 25], [18, 20.6], [18, 14.6]];
export const FROM_VILLAGE: Point = [17, 66];
export const AT_GATE: Point = [17.5, 16.6];
/** The four who climbed before, in stone: where they stand. */
export const STATUES: Point[] = [[13.4, 17.2], [22.8, 15.6], [11.3, 13.6], [24.8, 12.4]];

/** How far a point is from the path. */
export function offWay(x: number, y: number): number {
  let d = Infinity;
  for (let i = 1; i < BENDS.length; i++) {
    const [ax, ay] = BENDS[i - 1]!,
      [u, v] = [BENDS[i]![0] - ax, BENDS[i]![1] - ay],
      k = Math.max(0, Math.min(1, ((x - ax) * u + (y - ay) * v) / (u * u + v * v)));
    d = Math.min(d, Math.hypot(ax + u * k - x, ay + v * k - y));
  }
  return d;
}
/** May one stand on that cell? The path and its sides, and all around the tower. */
export function walkable(cx: number, cy: number): boolean {
  const [x, y] = [cx + 0.5, cy + 0.5],
    far = Math.hypot(x - FOOT[0], y - FOOT[1]);
  if (y > LONG || STATUES.some(([a, b]) => Math.hypot(a - x, b - y) < 1.05)) return false;
  // Straight in front of the gate, one comes up its steps.
  if (Math.abs(x - FOOT[0]) < 1.2 && y > FOOT[1] + 4.6 && y < FOOT[1] + 8) return true;
  return far > STEPS && (far < 9.6 || offWay(x, y) < 1.7);
}
