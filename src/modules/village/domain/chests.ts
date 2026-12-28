import { FURNITURE, furniture, GARDEN, garden, type Festivity, type Piece } from "./catalog";
import { addPiece, installStore, type Change, type Where } from "./edit";
import { doorstep, houseCells, partsOf, piecesOf, ROOM, yardCellsOf, type House, type Placed } from "./house";
import { overlaps, slimmer } from "./shape";
import { PLOT } from "./lots";
import { asleep, firstSeason } from "./seasonal";

/**
 * The chests: how the club offers things for the houses. One waits before a member's door until they open it; what
 * it holds is then in the catalogue of their home, for good. Two kinds come by themselves (the welcome one, those of
 * the feasts); the others are sent from Admin › Le village.
 * To offer something new: draw it (engine/gifts.js), name it in the catalogue with `gift`, and send it from there.
 */
export interface Chest {
  id: string;
  title: string;
  text: string;
  /** « in:cage », « out:nichoir » */
  pieces: string[];
}
export const WELCOME = "bienvenue";
export const pieceKey = (where: Where, k: string) => `${where}:${k}`;
export const fromKey = (key: string): [Where, string] => [key.startsWith("in:") ? "in" : "out", key.slice(key.indexOf(":") + 1)];
export const pieceOfKey = (key: string): Piece | undefined => {
  const [where, k] = fromKey(key);
  return where === "in" ? furniture(k) : garden(k);
};
const every = (want: (p: Piece) => unknown): string[] => [
  ...Object.entries(FURNITURE as Record<string, Piece>).flatMap(([k, p]) => (p.n && want(p) ? [pieceKey("in", k)] : [])),
  ...Object.entries(GARDEN as Record<string, Piece>).flatMap(([k, p]) => (p.n && want(p) ? [pieceKey("out", k)] : [])),
];
const WELCOMING = ["out:drapeau", "out:paillasson", "in:maquette"];
/** What an admin can put in a chest. */
export const GIFTS = every((p) => p.gift).filter((k) => !WELCOMING.includes(k));
const ofFeast = (f: Festivity) => every((p) => p.dec === f);

const FEAST_CHESTS: Record<Festivity, Chest> = {
  noel: { id: "noel", title: "Le coffre de Noël", text: "Sapins, guirlandes et rennes : de quoi décorer dedans et dehors. Tout se range tout seul après les fêtes, et revient l'année prochaine.", pieces: ofFeast("noel") },
  hall: { id: "hall", title: "Le coffre d'Halloween", text: "Citrouilles, toiles et fantômes, pour faire frissonner le voisinage. Tout se range tout seul après la fête, et revient l'année prochaine.", pieces: ofFeast("hall") },
};
/** Those that come by themselves, at this time of the year. The welcome one holds what the feast of the moment brings, too. */
export function builtIn(feast: Festivity | null): Chest[] {
  const now = feast ? [FEAST_CHESTS[feast]] : [];
  return [
    { id: WELCOME, title: "Bienvenue chez toi", text: `Ta maison n'attend que toi : voici de quoi la meubler et planter ton jardin${feast === "noel" ? ", et toute la déco de Noël" : feast === "hall" ? ", et toute la déco d'Halloween" : ""}.`, pieces: [...WELCOMING, ...now.flatMap((c) => c.pieces)] },
    ...now,
  ];
}
/** Those this member hasn't opened, the welcome one first; it brings the feast's along. */
export function pendingChests(opened: string[], sent: Chest[], feast: Festivity | null): Chest[] {
  const all = [...builtIn(feast), ...sent].filter((c) => !opened.includes(c.id));
  return all.some((c) => c.id === WELCOME) ? all.filter((c) => c.id !== feast) : all;
}
/** What opening this one counts for. */
export const opensToo = (id: string, feast: Festivity | null) => (id === WELCOME && feast ? [id, feast] : [id]);
/** What the chests opened in a home give it. */
export function grantedBy(opened: string[], sent: Chest[]): string[] {
  const own = [...(opened.includes(WELCOME) ? WELCOMING : []), ...(["noel", "hall"] as const).flatMap((f) => (opened.includes(f) ? ofFeast(f) : []))];
  return [...new Set([...own, ...sent.filter((c) => opened.includes(c.id)).flatMap((c) => c.pieces)])];
}

/** The pieces of a house that only come from a chest. */
export function chestPiecesIn(h: House | null): string[] {
  if (!h) return [];
  const all = [...[...piecesOf(h), ...h.store].map((o) => pieceKey("in", o.k)), ...[...h.yard, ...h.ystore].map((o) => pieceKey("out", o.k))];
  return [...new Set(all)].filter((key) => pieceOfKey(key)?.gift || pieceOfKey(key)?.dec);
}
/** The same house without what this home was never given. */
export function withoutUngiven(h: House, granted: string[]): House {
  const given = (where: Where) => (o: Placed) => {
    const key = pieceKey(where, o.k);
    return granted.includes(key) || !(pieceOfKey(key)?.gift || pieceOfKey(key)?.dec);
  };
  return { ...h, ...(h.top ? { top: { ...h.top, items: h.top.items.filter(given("in")) } } : {}), items: h.items.filter(given("in")), store: h.store.filter(given("in")), yard: h.yard.filter(given("out")), ystore: h.ystore.filter(given("out")) };
}

/** The cell where the chest stands: by the door, never before it, and where nothing else does if possible. */
export function chestSpot(h: House, gate: [number, number]): [number, number] {
  const [door, beside] = doorstep(h);
  const key = (c: [number, number]) => c.join();
  const shut = new Set([...houseCells(h), door, beside, gate, [gate[0] + 1, gate[1]] as [number, number], ...h.yard.filter((o) => !garden(o.k)?.flat).flatMap(yardCellsOf)].map(key));
  const stand = h.yard.filter((o) => !garden(o.k)?.flat).flatMap((o) => partsOf(o).filter((p) => p.from < 1)).map((p) => slimmer(p, 0.05));
  const free = (x: number, y: number) => !stand.some((s) => overlaps(s, { x: x + 0.5, y: y + 0.5, w: 0.84, d: 0.84, r: 0 }));
  let best = beside;
  let least = Infinity;
  for (let x = 0; x < PLOT; x++)
    for (let y = 0; y < PLOT; y++) {
      const d = Math.hypot(x - beside[0], y - beside[1]);
      if (d < least && !shut.has(key([x, y])) && free(x, y)) [best, least] = [[x, y], d];
    }
  return best;
}

/** « Tout installer pour moi »: what waits to be placed, a few decorations of the feast, and one of each gift. */
/** `all`: the house was bare, and what waits is what it takes to furnish it. */
export function installAll(before: House, gate: [number, number], pieces: string[], feast: Festivity | null, all: boolean): Change | null {
  let h = before;
  if (all) for (const where of ["in", "out"] as const) h = installStore(h, where, gate, (k) => asleep(pieceOfKey(pieceKey(where, k))?.dec, feast))?.house ?? h;
  if (feast && pieces.some((key) => pieceOfKey(key)?.dec === feast)) h = firstSeason(h, feast, gate);
  const room = h.rooms.find((a) => a.t === "salon") ?? h.rooms[0]!;
  for (const key of pieces) {
    const [where, k] = fromKey(key);
    if (!pieceOfKey(key)?.gift || (where === "in" ? piecesOf(h) : h.yard).some((o) => o.k === k)) continue;
    const near: [number, number] = where === "in" ? [(room.x + 0.5) * ROOM, (room.y + 0.5) * ROOM] : k === "paillasson" ? [doorstep(h)[0][0] + 0.5, doorstep(h)[0][1] + 0.5] : [chestSpot(h, gate)[0] + 0.5, chestSpot(h, gate)[1] + 0.5];
    h = addPiece(h, where, k, near, gate)?.house ?? h;
  }
  return h === before ? null : { house: h };
}
