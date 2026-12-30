import { hourNow, inBed } from "../domain/bedtime";
import { roomsOf } from "../domain/museum";

/**
 * What the engine shares between its modules: who lives in the village, where, the season, and what is on stage.
 * There is one village on a page, so one state. Only village.js writes to it, from what the page gives.
 */
export const world = {
  /** noel, nye, janv, hall, ete: a key of engine/seasons.js, always (small pictures are drawn before any village is shown). */
  season: "ete",
  /** How high the sun is, in degrees (engine/sun.js); « evening »: as if it were setting, for the reveal. */
  sun: 30,
  evening: false,
  /** Everyone: { id, n: name, o: look, on: is here now, doing } and, once on stage, where they stand. */
  people: [],
  me: null,
  /** The houses (domain/house.ts), with { id, who: member ids, names, kids, lights }. */
  homes: [],
  /** One plot per house, [x, y]; its gate, [x, y] within the plot; the roads; the whole ground. */
  lots: [],
  /** The plots offered to me, by their number, while I choose mine; every plot of the ground, those included. */
  offer: [],
  /** The plot of the park (domain/park.ts). */
  park: 5,
  play: 6,
  ground: [],
  /** The woods beside a house, [x, y] (domain/grove.ts). */
  woods: [],
  gates: [],
  roads: [],
  bounds: { x0: -7, y0: -7, x1: 49, y1: 49 },
  /** A chest waits at my door; one has just been opened, and stays there until its panel closes. */
  chest: false,
  unlocked: false,
  /** By member: { icon, rank (1 to 3, none for a badge), label }. */
  trophies: {},
  /** Decorating my home: « out » (the plot), « in » (the rooms), or null; and what is chosen (engine/decorate.js). */
  edit: null,
  sel: null,
  /** What is moved follows the cells of the ground; without it, it goes anywhere. */
  grid: true,
  /** The places where a room can be added are shown. */
  growing: false,
  /** Building walls inside: the lines are shown, a finger draws. */
  walling: false,
  /** What the finger paints inside (engine/paint.js); null: nothing. */
  paint: null,
  /** Size of the canvas on the page; what a panel covers of it, on the right and at the bottom. */
  width: 800,
  height: 220,
  inset: [0, 0],
  /** The scene shown: { t: band | village | agora | home, i: which home }, what it is made of, who is in it. */
  scene: { t: "band" },
  stage: {},
  cast: [],
  /** On a phone's band, the house beside mine; and where the Agora stands in the band. */
  guest: -1,
  band: { cx: 0 },
  /** By member, the line they wrote, over their head. */
  voices: {},
  /** Those on the water of the Source (data/lights.ts). */
  lights: [],
  /** The challenges whose banners are up in the ring of the temple (data/circle.ts). */
  banners: [],
  /** Those only I can see: who for, in a few words. */
  asides: {},
  /** Where the others really are, by member (live.js). */
  spots: new Map(),
  /** The board of the Agora: the colours of its last papers, and what the last one says. */
  board: { notes: [], word: null, news: false },
  /** How thick the mist is around me, at the edge of the Lost Woods, from 0 to 1 (mist.js). */
  mist: 0,
  /** I lead the works: the « en construction » signs let me through (domain/sites.ts). */
  builder: false,
  /** The goats, the garden and its pot (engine/commons.js); null: not for me yet. */
  commons: null,
  /** The tower of the east: how far I may go (`way`), and what its stone says. */
  east: { way: "shut", plaque: "" },
  /** The rooms of the museum (domain/museum.ts › roomsOf). */
  rooms: roomsOf([], ""),
  /** Those of the founders' wing: { id, n, seat, totem, look }; no look until the totem is chosen. */
  founders: [],
  /** The corridor of the wing of Sekhmet: the portraits of its last frame, the one shown large, the pictures of the year once unveiled. */
  corridor: { women: [], shown: null, unveiled: [null, null] },
  /** I walk softly, so as not to scare anyone. */
  soft: false,
  /** The souvenirs I have already (domain/souvenirs.ts). */
  found: new Set(),
  /** Who put each part of today's snowman; whose birthday it is. */
  snowman: [],
  birthdays: [],
  /** The drawing's own dice, and how dark the surroundings are. */
  seed: 7,
  dim: 1,
};

export const personOf = (id) => world.people.find((p) => p.id == id);
export const nameOf = (id) => personOf(id)?.n ?? "un membre";
export const online = (id) => id == world.me?.id || !!personOf(id)?.on;

/** « Léa et Sam », « Léa, Sam et Noé ». */
export const together = (names) => (names.length > 1 ? names.slice(0, -1).join(", ") + " et " + names[names.length - 1] : (names[0] ?? ""));
/** « de Léa », « d'Alma ». */
export const deName = (n) => (/^[aeiouyhàâéèêëîïôùû]/i.test(n) ? "d'" : "de ") + n;
/** A child whose bedtime it is. */
export const abed = (k) => inBed(k.bed, hourNow());
