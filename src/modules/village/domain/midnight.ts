/**
 * New Year's Eve in the Agora: when it begins, when it ends, and what the clock says. Pure: the page, the home page's
 * button and the notification all read the same hours here.
 */

const MINUTE = 60_000;
/** The doors open at 23:30 and close at 0:30. */
export const DOORS_MS = 30 * MINUTE;
export const AFTER_MS = 30 * MINUTE;
/** Everyone gathers in the middle for the last minute. */
export const GATHER_MS = MINUTE;

/** The closest 1 January, midnight in Paris: in winter it is always an hour ahead of UTC. */
export function newYearNear(now: number): { at: number; year: number } {
  const year = new Date(now + 180 * 24 * 60 * MINUTE).getUTCFullYear();
  return { at: Date.UTC(year, 0, 1) - 60 * MINUTE, year };
}

export const isParty = (left: number): boolean => left <= DOORS_MS && left > -AFTER_MS;

/** The notification goes out at 23:30; a server that was restarting then may still send it for a quarter of an hour. */
export const isTimeToTell = (left: number): boolean => left <= DOORS_MS && left > DOORS_MS - 15 * MINUTE;

/** « before »: the clock in a corner; « minute »: seconds; « ten »: one huge figure; « new »: it's midnight. */
export function momentOf(left: number): { phase: "before" | "minute" | "ten" | "new"; text: string } {
  if (left <= 0) return { phase: "new", text: "" };
  // The figure shown is the one being counted: 10 lasts from 10 to 9.
  const s = Math.ceil(left / 1000);
  if (s <= 10) return { phase: "ten", text: String(s) };
  if (s <= 60) return { phase: "minute", text: String(s) };
  const two = (n: number) => String(n).padStart(2, "0");
  const [h, m] = [Math.floor(s / 3600), Math.floor(s / 60) % 60];
  return { phase: "before", text: h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}` };
}
