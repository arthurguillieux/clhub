/**
 * The seasonal décors of the club. To add one: its card here, its colours in decor.css (and, if it should reach the
 * Salon, its pastels in jeux/salon/palette.ts). It then shows by itself in Admin › Décor, and in its season.
 */
export type DecorId = "noel" | "halloween";

export interface DecorCard {
  id: DecorId;
  name: string;
  emoji: string;
  /** Its season when the club follows the calendar, « MM-DD », both days included; it may run over the new year. */
  from: string;
  to: string;
  hint: string;
  /** The four bulbs of the garland, in order; the third is a little pumpkin at Halloween. */
  bulbs: [string, string, string, string];
  wire: string;
  pumpkins?: boolean;
  /** What drifts down behind the pages. */
  falling: "snow" | "leaves";
  fallColors: string[];
  /** The line under the Salon's title. */
  salon: string;
}

export const DECORS: DecorCard[] = [
  { id: "noel", name: "Noël", emoji: "🎄", from: "12-01", to: "01-01", hint: "Guirlande, neige, vert sapin et rouge.", bulbs: ["#e8404d", "#e8b33a", "#4fae76", "#7fb5da"], wire: "#3f6b54", falling: "snow", fallColors: ["#bcd6e8"], salon: "Le salon a mis son habit de Noël 🎄" },
  { id: "halloween", name: "Halloween", emoji: "🎃", from: "10-01", to: "11-02", hint: "Citrouilles, feuilles mortes, orange et violet.", bulbs: ["#f08a24", "#9a5bd6", "#f08a24", "#7fae4a"], wire: "#5b4a6b", pumpkins: true, falling: "leaves", fallColors: ["#d9772b", "#b4552d", "#c99a2e"], salon: "Le salon joue à se faire peur, mais doucement 🎃" },
];

export const decorById = (id: DecorId | null): DecorCard | null => DECORS.find((d) => d.id === id) ?? null;

/** What the admins chose: follow the calendar, no décor at all, or one of them whatever the date. */
export type DecorMode = "auto" | "none" | DecorId;
export const parseMode = (v: unknown): DecorMode => (v === "none" || DECORS.some((d) => d.id === v) ? (v as DecorMode) : "auto");

const inSeason = (d: DecorCard, day: string) => (d.from <= d.to ? day >= d.from && day <= d.to : day >= d.from || day <= d.to);

/** The décor the club wears on a day (« YYYY-MM-DD »), if any. */
export function decorOn(mode: DecorMode, date: string): DecorId | null {
  if (mode === "none") return null;
  if (mode !== "auto") return mode;
  return DECORS.find((d) => inSeason(d, date.slice(5)))?.id ?? null;
}

/** A device that took the décors off (a cookie, so the server paints the right colours at once). */
export const DECOR_COOKIE = "clhub_decor";
