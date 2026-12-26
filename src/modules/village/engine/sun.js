import { SEASONS } from "./seasons";
import { world } from "./state";

/**
 * The hour of the village is the one outside: the height of the sun is worked out from the date, so it rises and sets
 * there when it does here, winter and summer.
 */

/** Somewhere in the north-west of France. */
const LAT = 48,
  LON = 0;
const RAD = Math.PI / 180;

/** Degrees above the horizon (below: negative) at this moment. */
export function sunHeight(ms) {
  const d = ms / 86_400_000 - 10_957.5; // days since 1 January 2000, noon
  const g = (357.529 + 0.98560028 * d) * RAD,
    l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD,
    e = 23.439 * RAD;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)),
    right = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)),
    turn = (280.46062 + 360.98564737 * d + LON) * RAD - right;
  return Math.asin(Math.sin(LAT * RAD) * Math.sin(dec) + Math.cos(LAT * RAD) * Math.cos(dec) * Math.cos(turn)) / RAD;
}

const BLUE = { top: "#5db8ea", hor: "#e2f5f1", hs: "#e2f0ff", hi: 0.74, sc: "#fff0d2", si: 1.8, sp: [-22, 34, 20], ex: 0.98, glow: 0 };
const GOLD = { top: "#4a5cc0", hor: "#ffc3a8", hs: "#b4c2ff", hi: 0.62, sc: "#ffb27c", si: 1.3, sp: [-26, 19, 20], ex: 1.08, glow: 0.95 };
const DARK = { top: "#0f1845", hor: "#46559f", hs: "#7186e6", hi: 0.6, sc: "#b8c8ff", si: 0.75, sp: [-18, 30, 14], ex: 1.15, glow: 1.2 };
const only = ({ top, hor, hs, hi, sc, si, sp, ex, glow }) => ({ top, hor, hs, hi, sc, si, sp, ex, glow });
/** By season, what differs from the three lights above. Snow and pumpkins have their own evening; snow dazzles at noon. */
const DAYS = {
  noel: { top: "#74b7ea", hor: "#e6f1fb", si: 1.35, ex: 0.92 },
  nye: { top: "#74b7ea", hor: "#e6f1fb", si: 1.35, ex: 0.92 },
  hall: { top: "#7fa9d8", hor: "#ffe6cc", sc: "#ffe2b8" },
  ete: only(SEASONS.ete),
};
const EVENINGS = { noel: only(SEASONS.noel), nye: only(SEASONS.noel), hall: only(SEASONS.hall) };
const NIGHTS = { hall: { top: "#1c1036", hor: "#7a4a78", hs: "#9076c8", sc: "#d8b0ff" } };

/** Below this, the lamps and the windows are lit; below that, it's night. */
const LAMPS = 1,
  NIGHT = -6;
export const stepOf = (sun) => (sun >= LAMPS ? "day" : sun >= NIGHT ? "evening" : "night");

const hex = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const mix = (a, b, k) => {
  if (typeof a == "string") return hex(a, b, k);
  return Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : a + (b - a) * k;
};
const between = (A, B, k) => Object.fromEntries(Object.keys(A).map((n) => [n, mix(A[n], B[n], Math.max(0, Math.min(1, k)))]));

/** The season in this light: what it is made of, and the sky, the sun and the lamps of the hour. */
export function airOf(season, sun) {
  const day = { ...BLUE, ...DAYS[season] },
    evening = { ...GOLD, ...EVENINGS[season] },
    night = { ...DARK, ...NIGHTS[season] };
  const step = stepOf(sun);
  return { ...SEASONS[season], ...(sun > -1 ? between(evening, day, (sun + 1) / 9) : between(evening, night, (-1 - sun) / 8)), lit: step == "day" ? 0 : 1, night: step == "night" ? 1 : 0 };
}

/** The reveal keeps the light of the evening, whatever the time: it was made for it. */
const height = () => (world.evening ? -1 : world.sun);
export const air = () => airOf(world.season, height());
/** What the scenery is made for: another one must be built when this changes. */
export const airKey = () => `${world.season}/${stepOf(height())}`;

export const glassOf = (m) => (m.lit ? "#8fd0ea" : "#a9def2");
export const windowSky = () => air().hor;
/** The dark around a lit home. */
export const nightOf = (m) => (world.season == "hall" ? "#2b1c26" : m.night ? "#1d2550" : "#2e3560");
