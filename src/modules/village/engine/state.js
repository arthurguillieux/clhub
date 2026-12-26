/**
 * What the engine shares between its modules: who lives in the village, where, the season, and what is on stage.
 * There is one village on a page, so one state. Only village.js writes to it, from what the page gives.
 */
export const world = {
  /** noel, nye, hall, clair, ete: engine/seasons.js */
  season: "clair",
  /** Everyone: { id, n: name, o: look, on: is here now, doing } and, once on stage, where they stand. */
  people: [],
  me: null,
  /** The houses (domain/house.ts), with { id, who: member ids, names, kids, lights }. */
  homes: [],
  /** One plot per house, [x, y]; its gate, [x, y] within the plot; the roads; the whole ground. */
  lots: [],
  gates: [],
  roads: [13, 27],
  bounds: { x0: 0, x1: 42, y1: 42 },
  /** By member: { icon, rank (1 to 3, none for a badge), label }. */
  trophies: {},
  /** Decorating my home: « out » (the plot), « in » (the rooms), or null; and what is chosen (engine/decorate.js). */
  edit: null,
  sel: null,
  /** The places where a room can be added are shown. */
  growing: false,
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
