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
