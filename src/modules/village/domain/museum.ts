/**
 * The museum of the club: drawings and photographs hung by the members, in frames. One room per year; a year with many of
 * them has several. Now and then an exhibition has a room of its own. Nothing here is drawn (engine/museum.js does).
 */
export interface Work {
  id: string;
  title: string;
  /** Who made it, when it isn't who hung it: « Zoé, 5 ans ». */
  by: string | null;
  hungBy: string;
  /** I hung it. */
  mine: boolean;
  /** I may take it down: I hung it, or I am an admin. */
  removable: boolean;
  /** YYYY-MM-DD: when it was made or taken. */
  day: string;
  /** A year, or the id of an exhibition. */
  place: string;
  /** Width over height. */
  ratio: number;
  /** How many words were left under it. */
  words: number;
}
export interface Room {
  /** The place, then its number when the place has several rooms: « 2026 », « 2026:2 ». */
  id: string;
  place: string;
  name: string;
  works: Work[];
}
export interface Exhibition {
  id: string;
  name: string;
  /** From this day on it is open; its room stays afterwards. */
  from: string;
  /** Until that day it is the first room one enters. */
  until: string;
  invite: string;
}
export const EXHIBITIONS: Exhibition[] = [
  { id: "nouvel-an-2027", name: "Notre Nouvel An", from: "2026-12-31", until: "2027-01-31", invite: "Une photo de la soirée ?" },
];
/** A room holds that many; one more frame, empty, waits for the next one. */
export const HOLDS = 7;
export const TITLE_MAX = 60;
export const BY_MAX = 40;
export const WORD_MAX = 240;

export const isDay = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
export const openShows = (today: string) => EXHIBITIONS.filter((e) => today >= e.from);
/** Where a work may hang: the year it is from, or an exhibition already open. */
export const placeFor = (place: string, day: string, today: string) => (openShows(today).some((e) => e.id === place) ? place : day.slice(0, 4));
export const placeName = (place: string) => EXHIBITIONS.find((e) => e.id === place)?.name ?? place;

/** Every room, the oldest first; the exhibitions at the time they opened. This year always has one, even empty. */
export function roomsOf(works: Work[], today: string): Room[] {
  const at = (place: string) => EXHIBITIONS.find((e) => e.id === place)?.from ?? `${place}-01-01`;
  const places = new Set([today.slice(0, 4), ...openShows(today).map((e) => e.id), ...works.map((w) => w.place)]);
  return [...places]
    .sort((a, b) => at(a).localeCompare(at(b)) || a.localeCompare(b))
    .flatMap((place) => {
      const there = works.filter((w) => w.place === place).sort((a, b) => a.day.localeCompare(b.day) || a.id.localeCompare(b.id));
      const n = Math.max(1, Math.ceil(there.length / HOLDS));
      return Array.from({ length: n }, (_, i) => ({
        id: i ? `${place}:${i + 1}` : place,
        place,
        name: placeName(place) + (n > 1 ? `, salle ${i + 1}` : ""),
        works: there.slice(i * HOLDS, (i + 1) * HOLDS),
      }));
    });
}
/** The room one enters by: the exhibition of the moment, else the last room of the year. */
export function entrance(rooms: Room[], today: string): number {
  const show = EXHIBITIONS.find((e) => today >= e.from && today <= e.until);
  const i = rooms.findIndex((r) => r.place === show?.id);
  return i >= 0 ? i : Math.max(0, rooms.findLastIndex((r) => r.place === today.slice(0, 4)));
}

/** The room itself, in cells: it is `w` by `h`; frames hang on the two walls that stand. */
export const HALL = { w: 17, h: 12 };
export const DOORS = { next: 15, before: 10 };
/** The middle of each frame: along the back wall, then along the left one. */
export const HOOKS: { x: number; y: number; left: boolean }[] = [
  ...[1.7, 4.6, 7.5, 10.4].map((x) => ({ x, y: 0, left: false })),
  // The corner last: two plates would meet there.
  ...[4.95, 7.7, 2.2].map((y) => ({ x: 0, y, left: true })),
  { x: 13.1, y: 0, left: false },
];
/** The size of a picture on the wall. */
export function frameSize(ratio: number): [number, number] {
  const r = Math.min(3, Math.max(0.4, ratio || 1)),
    [W, H] = [2.5, 2.35];
  return r > W / H ? [W, W / r] : [H * r, H];
}
