/**
 * The bear on the floor of the library: whoever stands on it and asks (« Vertige ») sees the whole of it for a few seconds.
 * The eye goes up between the storeys, looks down on them from very high, dives through a well of the floor, and comes back.
 */

/**
 * Where it passes: when (in seconds), where, which way (`a`, `p` as for the usual eye: at 0 one looks at the organ, `p` above 0 down,
 * below 0 up), and how much wider it opens. It keeps clear of the footbridges (bookhall.js).
 */
const WAY = [
  { t: 1.5, x: 0, y: 9, z: 10.8, a: 0.22, p: -0.55, w: 4 },
  { t: 2.9, x: -1.6, y: 24, z: 4, a: 0.42, p: -0.95, w: 8 },
  { t: 4.1, x: -0.4, y: 34, z: 1.6, a: 0.16, p: 1.1, w: 14 },
  { t: 5.1, x: 1.2, y: 31.5, z: 2, a: -0.08, p: 1.42, w: 28 },
  { t: 6.4, x: 5.6, y: 3, z: 6.4, a: -0.2, p: 1.36, w: 16 },
  { t: 7.2, x: 5.6, y: -7, z: 7.4, a: -0.1, p: 0.95, w: 10 },
  { t: 8.2, x: 5.2, y: 1.6, z: 9, a: 0.1, p: 0.35, w: 4 },
];
export const LASTS = 9.4;
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const KEYS = ["x", "y", "z", "a", "p", "w"];

/** The eye at `t`, that left from `home` and comes back there (home may move meanwhile). Nothing jerks: each stop is passed at the pace of its neighbours. */
export function eyeAt(t, home) {
  if (t >= LASTS) return { ...home };
  const all = [{ ...home, t: 0 }, ...WAY, { ...home, t: LASTS }],
    i = clamp(all.findIndex((q) => q.t > t) - 1, 0, all.length - 2),
    [q, n] = [all[i], all[i + 1]],
    d = n.t - q.t,
    u = clamp((t - q.t) / d, 0, 1),
    pace = (j, k) => (j == 0 || j == all.length - 1 ? 0 : (all[j + 1][k] - all[j - 1][k]) / (all[j + 1].t - all[j - 1].t)),
    r = {};
  for (const k of KEYS) r[k] = q[k] * (1 + 2 * u) * (1 - u) ** 2 + pace(i, k) * d * u * (1 - u) ** 2 + n[k] * u * u * (3 - 2 * u) + pace(i + 1, k) * d * u * u * (u - 1);
  return r;
}
/** From one eye to another, `k` of the way. */
export const between = (a, b, k) => Object.fromEntries(KEYS.map((q) => [q, a[q] + (b[q] - a[q]) * k]));
