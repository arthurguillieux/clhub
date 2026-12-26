/**
 * Seen from very far, the village stands on a little round planet. The ground is flat; the picture alone is rolled around a
 * ball, more and more as the eye goes back. The graphics card does the same sum (engine/bricks.js › ROUND): keep them alike.
 */
export const CENTRE = { x: 21, y: 21 };
/** The ground stops there on each side of the centre: rolled up, it must still close the ball under the horizon. */
const GROUND = 132;
const SEEN = 2.5;

/** The radius of the planet: it grows with the village. */
export function radiusOf(b: { x0: number; y0: number; x1: number; y1: number }): number {
  const far = Math.max(CENTRE.x - b.x0, b.x1 - CENTRE.x, CENTRE.y - b.y0, b.y1 - CENTRE.y);
  return Math.min(GROUND / SEEN, Math.max(38, far * 0.85));
}

/** How far the eye must be for the whole planet, its houses and its trees included. `half`: half of what the lens sees up and down, in radians. */
export function wholePlanet(radius: number, half: number, aspect: number): number {
  const narrow = Math.atan(Math.tan(half) * Math.min(1, aspect));
  return (radius + 7) / Math.sin(narrow);
}

/** 0: the flat village; 1: the planet. */
export function roundness(d: number, from: number, to: number): number {
  const u = Math.min(1, Math.max(0, (d - from) / (to - from)));
  return u * u * (3 - 2 * u);
}

/** Where a point of the flat world goes on a ball of curvature `k` (1 / radius) that touches the ground at the centre. */
export function rolled(x: number, y: number, z: number, k: number): [number, number, number] {
  const dx = x - CENTRE.x,
    dy = y - CENTRE.y,
    r = Math.hypot(dx, dy);
  if (k <= 0 || r < 1e-6) return [x, y, z];
  const q = Math.min(r * k, Math.PI),
    out = (Math.sin(q) * (1 / k + z)) / r;
  return [CENTRE.x + dx * out, CENTRE.y + dy * out, z * Math.cos(q) - (2 / k) * Math.sin(q / 2) ** 2];
}
