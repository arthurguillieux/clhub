/** A rectangle on the ground, turned as one likes: its centre, its size, its quarter turns (0.5: an eighth). Pure. */
export interface Shape {
  x: number;
  y: number;
  w: number;
  d: number;
  r: number;
}

const axes = (s: Shape): [number, number][] => {
  const a = (s.r * Math.PI) / 2;
  return [
    [Math.cos(a), Math.sin(a)],
    [-Math.sin(a), Math.cos(a)],
  ];
};
/** How far it reaches from its centre along a direction. */
const reach = (s: Shape, [x, y]: [number, number]) => {
  const [u, v] = axes(s) as [[number, number], [number, number]];
  return (s.w / 2) * Math.abs(u[0] * x + u[1] * y) + (s.d / 2) * Math.abs(v[0] * x + v[1] * y);
};

export const overlaps = (p: Shape, q: Shape): boolean =>
  [...axes(p), ...axes(q)].every((n) => Math.abs((p.x - q.x) * n[0] + (p.y - q.y) * n[1]) < reach(p, n) + reach(q, n) - 0.001);

/** Entirely on a square of this side, from 0,0. */
export const within = (s: Shape, side: number): boolean => {
  const w = reach(s, [1, 0]) - 0.001;
  const d = reach(s, [0, 1]) - 0.001;
  return s.x >= w && s.y >= d && s.x <= side - w && s.y <= side - d;
};

export const holds = (s: Shape, x: number, y: number): boolean => {
  const [u, v] = axes(s) as [[number, number], [number, number]];
  const dx = x - s.x;
  const dy = y - s.y;
  return Math.abs(dx * u[0] + dy * u[1]) <= s.w / 2 + 0.001 && Math.abs(dx * v[0] + dy * v[1]) <= s.d / 2 + 0.001;
};

/** The same, a little smaller all around: what is drawn never fills its cells to the edge. */
export const slimmer = (s: Shape, by: number): Shape => ({ ...s, w: s.w - 2 * by, d: s.d - 2 * by });
