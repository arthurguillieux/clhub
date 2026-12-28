/** The hills around the village, west and north: their centre and how wide they are (engine/scenes.js draws them). */
export const HILLS = [
  [-46, -30, 34],
  [-62, 16, 36],
] as const;
/** How high the ground rises there. */
export const swell = (x: number, y: number) => Math.max(0, ...HILLS.map(([a, b, r]) => (Math.hypot(x - a, y - b) < r ? 0.42 * Math.sqrt(r * r - (x - a) ** 2 - (y - b) ** 2) - 6 : 0)));
