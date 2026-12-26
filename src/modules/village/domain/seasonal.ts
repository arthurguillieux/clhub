import type { DecorId } from "@/core/decor/decors";
import { furniture, garden, type Festivity } from "./catalog";
import { addPiece } from "./edit";
import { nearestItem, nearestYard, ROOM, spanOf, type House, type Placed } from "./house";
import { PLOT } from "./lots";

export const festivityOf = (decor: DecorId | null): Festivity | null => (decor === "noel" ? "noel" : decor === "halloween" ? "hall" : null);

const inside = (o: Placed) => furniture(o.k)?.dec;
const outside = (o: Placed) => garden(o.k)?.dec;
/** Of a feast that isn't now: put away by itself, and out of the catalogue. */
export const asleep = (dec: Festivity | undefined, now: Festivity | null) => !!dec && dec !== now;

/** The decorations of another season are put away, each remembering its place. */
export function putAwaySeason(h: House, now: Festivity | null): void {
  const gone = h.items.filter((o) => asleep(inside(o), now));
  const outGone = h.yard.filter((o) => asleep(outside(o), now));
  if (gone.length) [h.items, h.store] = [h.items.filter((o) => !gone.includes(o)), [...h.store, ...gone]];
  if (outGone.length) [h.yard, h.ystore] = [h.yard.filter((o) => !outGone.includes(o)), [...h.ystore, ...outGone]];
}

/** Those of now come back where they were, or beside. What finds no room stays put away. */
export function bringSeason(h: House, now: Festivity | null, gate: [number, number]): void {
  if (!now) return;
  for (const o of h.store.filter((p) => inside(p) === now)) {
    const q = nearestItem(o, h);
    if (q) [h.items, h.store] = [[...h.items, q], h.store.filter((p) => p !== o)];
  }
  for (const o of h.ystore.filter((p) => outside(p) === now)) {
    const q = nearestYard(o, h, gate);
    if (q) [h.yard, h.ystore] = [[...h.yard, q], h.ystore.filter((p) => p !== o)];
  }
}

/** What « Tout installer pour moi » puts out of a season's chest. */
const FIRST: Record<Festivity, { in: string[]; out: string[] }> = {
  noel: { in: ["sapin", "cadeaux"], out: ["renne", "sucre"] },
  hall: { in: ["citr", "toile"], out: ["citrouilles", "fantome"] },
};
export function firstSeason(h: House, now: Festivity | null, gate: [number, number]): House {
  if (!now) return h;
  const room = h.rooms.find((a) => a.t === "salon") ?? h.rooms[0]!;
  const [w, d] = spanOf(h);
  let house: House = now === "noel" ? { ...h, lights: true } : h;
  for (const k of FIRST[now].in) house = addPiece(house, "in", k, [(room.x + 0.5) * ROOM, (room.y + 0.5) * ROOM], gate)?.house ?? house;
  for (const k of FIRST[now].out) house = addPiece(house, "out", k, [Math.min(PLOT, h.hx + w / 2), Math.min(PLOT, h.hy + d + 2)], gate)?.house ?? house;
  return house;
}
