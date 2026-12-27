/**
 * The museum of the club: drawings and photographs hung by the members, in frames. Behind the founders' wing a corridor
 * opens on its halls; one of them that holds many has several rooms. Now and then an exhibition has a room of its own,
 * after those of the souvenirs. Nothing here is drawn (engine/museum.js and engine/halls.js do).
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
  /** A hall, or the id of an exhibition; a year for what was hung before there were halls: it is among the souvenirs. */
  place: string;
  /** Width over height. */
  ratio: number;
  /** How many words were left under it. */
  words: number;
}
export interface Room {
  /** The place, then its number when the place has several rooms: « souvenirs », « souvenirs:2 ». */
  id: string;
  place: string;
  /** The hall it belongs to: one goes from room to room inside it, and to the others by the corridor. */
  hall: string;
  name: string;
  works: Work[];
}
export interface Exhibition {
  id: string;
  name: string;
  /** From this day on it is open; its room stays afterwards. */
  from: string;
  invite: string;
}
export interface Hall {
  id: string;
  name: string;
  /** The colour of its walls. */
  tone: string;
  /** What its little sign says: a few words on the sign itself, the rest once one reads it. */
  sign: string;
  text: string;
  /** The button that hangs something there, and what the empty fields suggest. */
  hang: string;
  title: string;
  by: string;
}
export const SOUVENIRS = "souvenirs";
/** In the order of the corridor. */
export const HALLS: Hall[] = [
  {
    id: "origins",
    name: "Origins",
    tone: "#26405f",
    sign: "Et toi, enfant ?",
    text: "Ici, on remonte le temps : nos bouilles d'enfants, nos coupes d'ados, avant qu'on se connaisse. Et toi, tu étais comment ? Accroche une photo de toi plus jeune.",
    hang: "Accrocher une photo de moi",
    title: "Moi, à 6 ans",
    by: "Moi, évidemment",
  },
  {
    id: "minecraft",
    name: "Minecraft",
    tone: "#3d4a24",
    sign: "Nos mondes",
    text: "On a bâti des mondes entiers ensemble, sur plusieurs serveurs. Ils arrivent ici, un par un. En attendant, si tu as gardé des captures d'écran de l'époque, accroche-les.",
    hang: "Accrocher une capture d'écran",
    title: "Le château, le premier soir",
    by: "Toute la bande",
  },
  {
    id: "dessins",
    name: "Dessins d'enfants",
    tone: "#5b2a45",
    sign: "À nos artistes",
    text: "Les artistes de nos maisons sont exposés ici. Prends leur dessin en photo, bien à plat, et accroche-le : il aura son cadre et son nom sur la plaque.",
    hang: "Accrocher un dessin",
    title: "La maison et le soleil",
    by: "Zoé, 5 ans",
  },
  {
    id: SOUVENIRS,
    name: "Souvenirs",
    tone: "#5c3a1f",
    sign: "Nos souvenirs",
    text: "Les soirées, les vacances, les fous rires : tout ce que la bande a vécu ensemble a sa place ici. Une photo qui te fait sourire ? Accroche-la.",
    hang: "Accrocher un souvenir",
    title: "Les vacances à la mer",
    by: "Toute la bande",
  },
];
export const hallOf = (id: string) => HALLS.find((h) => h.id === id);
export const EXHIBITIONS: Exhibition[] = [
  { id: "nouvel-an-2027", name: "Notre Nouvel An", from: "2026-12-31", invite: "Une photo de la soirée ?" },
];
/** A room holds that many; one more frame, empty, waits for the next one. */
export const HOLDS = 7;
export const TITLE_MAX = 60;
export const BY_MAX = 40;
export const WORD_MAX = 240;

export const isDay = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
export const openShows = (today: string) => EXHIBITIONS.filter((e) => today >= e.from);
/** Where a work hangs: a hall, or an exhibition already open; otherwise among the souvenirs. */
export const placeFor = (place: string, today: string) => (hallOf(place) || openShows(today).some((e) => e.id === place) ? place : SOUVENIRS);
export const placeName = (place: string) => (hallOf(place) ?? EXHIBITIONS.find((e) => e.id === place))?.name ?? place;

/** Every room, hall after hall, the oldest works first; the exhibitions come after the souvenirs. Each place always has a room, even empty. */
export function roomsOf(works: Work[], today: string): Room[] {
  return [...HALLS, ...openShows(today)].flatMap(({ id: place, name }) => {
    const there = works.filter((w) => placeFor(w.place, today) === place).sort((a, b) => a.day.localeCompare(b.day) || a.id.localeCompare(b.id));
    const n = Math.max(1, Math.ceil(there.length / HOLDS));
    return Array.from({ length: n }, (_, i) => ({
      id: i ? `${place}:${i + 1}` : place,
      place,
      hall: hallOf(place) ? place : SOUVENIRS,
      name: name + (n > 1 ? `, salle ${i + 1}` : ""),
      works: there.slice(i * HOLDS, (i + 1) * HOLDS),
    }));
  });
}
/** The room a hall is entered by: its latest, where there is still a hook. */
export const roomOfHall = (rooms: Room[], hall: string) => rooms.findLastIndex((r) => r.place === hall);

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
