/**
 * The founders' wing of the museum: whose portraits hang there, and the motto each may give theirs. Each founder has a
 * totem, an animal of the village: it is their portrait and the arms of their own wing of the Agora (domain/wings.ts).
 */
import { CAPUCHIN, NATURAL_FUR, PLAIN_LOOK, SEKHMET, SPECIES, type Look } from "./look";

export interface Founder {
  id: string;
  /** From left to right, 0 to 3: which portrait, and which wing. */
  seat: number;
  /** Its place in SPECIES; null until it is chosen: a question mark in the frame and on the banner. */
  totem: number | null;
  motto: string | null;
}
export const MOST_FOUNDERS = 4;
export const MOTTO_MAX = 80;

/** Whatever was kept, made a list: each once, one per place, four at most. */
export function readFounders(raw: unknown): Founder[] {
  const out: Founder[] = [];
  (Array.isArray(raw) ? raw : []).forEach((f, i) => {
    const { id, motto, seat = i, totem } = (f ?? {}) as Partial<Founder>;
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || !Number.isInteger(seat) || seat < 0 || seat >= MOST_FOUNDERS) return;
    if (out.some((o) => o.id === id || o.seat === seat)) return;
    out.push({
      id,
      seat,
      totem: typeof totem === "number" && Number.isInteger(totem) && totem > 0 && totem < SPECIES.length ? totem : null,
      motto: typeof motto === "string" && motto.trim() ? motto.slice(0, MOTTO_MAX) : null,
    });
  });
  return out.sort((a, b) => a.seat - b.seat);
}
/** Those two were painted once and for all, whatever they wear afterwards. */
const SOVEREIGN: Look = { ...PLAIN_LOOK, es: SEKHMET };
const GENTLEMAN: Look = { ...PLAIN_LOOK, es: CAPUCHIN };
/** Who sits for the portrait: their villager as it is today, as their totem if they are something else for a while. */
export const sitterOf = (look: Look, totem: number): Look => (totem === SEKHMET ? SOVEREIGN : totem === CAPUCHIN ? GENTLEMAN : look.es === totem ? look : { ...look, es: totem, fu: NATURAL_FUR[totem] ?? 0, mk: 0 });
