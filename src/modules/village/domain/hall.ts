/** The Agora from inside: an octagon as wide as it is long, its middle, and how far each of its corners is cut. */
export const HALL = 26;
export const MID = HALL / 2;
export const CUT = HALL * (1 - Math.SQRT1_2);
/** Inside the walls, `k` cells away from them. */
export const within = (x: number, y: number, k = 0.75): boolean => {
  const [u, v] = [Math.abs(x - MID), Math.abs(y - MID)];
  return u < MID - k && v < MID - k && u + v < MID * Math.SQRT2 - k * 1.2;
};
/** One comes in from the south, and the museum is right opposite. */
export const HALL_ENTRY: [number, number] = [13, 23];
export const MUSEUM_DOOR: [number, number] = [MID, 1];

/**
 * `n` places all over a room for a crowd, instead of a knot in its middle: as the seeds of a sunflower are laid out, each
 * on the free cell nearest to it. `free`: the cells one can stand on; the first place is the closest to the middle.
 */
export function spread(free: readonly [number, number][], n: number, taken: readonly [number, number][] = []): [number, number][] {
  const left = free.filter(([x, y]) => within(x + 0.5, y + 0.5, 1.6) && !taken.some(([u, v]) => Math.hypot(u - x, v - y) < 1.5)),
    out: [number, number][] = [];
  const R = MID - 2.2;
  for (let i = 0; i < n && left.length; i++) {
    const r = R * Math.sqrt((i + 0.5) / n),
      a = i * 2.39996;
    const [x, y] = [MID + Math.sin(a) * r - 0.5, MID + Math.cos(a) * r - 0.5];
    let best = 0,
      least = Infinity;
    left.forEach(([u, v], j) => {
      // Elbow room first, then the place meant.
      const near = out.some(([p, q]) => Math.hypot(p - u, q - v) < 1.4) ? 100 : 0,
        d = Math.hypot(u - x, v - y) + near;
      if (d < least) [best, least] = [j, d];
    });
    out.push(left.splice(best, 1)[0]!);
  }
  return out;
}
