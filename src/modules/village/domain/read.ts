import { z } from "zod";
import { COATS, furniture, PIECE_COLORS, STYLE_NAMES, WOODS } from "./catalog";
import { GRID, MAX_DOGS, MAX_ITEMS, MAX_YARD, joined } from "./edit";
import { CLADDINGS, FENCES, FLOORS, FRAMES, INSIDE_COLORS, MAX_ROOMS, OPENINGS, ROOF_COLORS, ROOF_SHAPES, ROOM, ROOM_KINDS, WALL_COLORS, soundHouse, type House, type RoomKind } from "./house";
import { PLOT } from "./lots";
import { PANES } from "./panes";
import { soundStorey, withStorey } from "./storey";
import { CAT_COATS, FISH, MAX_CATS, MAX_FISH } from "./pets";

/** A house as a browser or the database gives it (server side). */
const upTo = (n: number) => z.number().int().min(0).max(n - 1);
const cell = z.number().int().min(-1).max(40);
const quarter = z.number().min(0).max(PLOT).multipleOf(0.25);
const more = { k: z.string().max(20), c: upTo(PIECE_COLORS.length), w: z.string().max(40).optional(), g: z.string().max(30).optional(), t: upTo(PIECE_COLORS.length).optional(), b: upTo(WOODS.length).optional(), s: upTo(STYLE_NAMES.length).min(1).optional(), n: z.string().regex(/^[0-9a-z]{1,30}$/).optional(), u: z.literal(1).optional() };
const item = z.object({ ...more, x: cell, y: cell, r: upTo(4) });
const outdoor = z.object({ ...more, x: quarter, y: quarter, r: z.number().min(0).max(3.5).multipleOf(0.5) });
/** Domain/paint.ts: so many signs per cell of a room, each the rank of a colour. */
const painted = (per: number, of: number) => z.string().length(ROOM * ROOM * per).regex(/^[0-9a-z]+$/).refine((s) => [...s].every((c) => parseInt(c, 36) < of)).optional();
/** A floor: its rooms, what they hold, its walls. */
const floor = {
  rooms: z.array(z.object({ x: upTo(GRID[0]), y: upTo(GRID[1]), t: z.enum(Object.keys(ROOM_KINDS) as [RoomKind, ...RoomKind[]]), w: upTo(INSIDE_COLORS.length), f: upTo(FLOORS.length), fs: painted(1, FLOORS.length), ws: painted(4, INSIDE_COLORS.length), wn: z.string().regex(PANES).optional() })).min(1).max(MAX_ROOMS),
  items: z.array(item).max(MAX_ITEMS),
  walls: z.array(z.string().regex(/^[vh],\d{1,2},\d{1,2}$/)).max(300).optional(),
  gaps: z.array(z.string().regex(/^([vh],)?\d{1,2},\d{1,2}$/)).max(300).optional(),
};
const house = z.object({
  ...floor,
  top: z.object({ ...floor, items: z.array(item).max(MAX_ITEMS + 1) }).optional(),
  yard: z.array(outdoor).max(MAX_YARD),
  clad: upTo(CLADDINGS.length),
  wall: upTo(WALL_COLORS.length),
  fr: upTo(FRAMES.length),
  win: upTo(OPENINGS.length),
  lv: z.number().int().min(1).max(2),
  roof: upTo(ROOF_COLORS.length),
  sh: upTo(ROOF_SHAPES.length),
  fence: upTo(FENCES.length),
  hx: upTo(PLOT),
  hy: upTo(PLOT),
  hr: upTo(4),
  dogs: z.array(z.object({ n: z.string().trim().max(20), c: upTo(COATS.length) })).max(MAX_DOGS),
  cats: z.array(z.object({ n: z.string().trim().max(20), c: upTo(CAT_COATS.length) })).max(MAX_CATS).optional(),
  fish: z.array(z.object({ n: z.string().trim().max(20), c: upTo(FISH.length) })).max(MAX_FISH).optional(),
  lights: z.boolean().optional(),
  store: z.array(item).max(300),
  ystore: z.array(outdoor).max(300),
});

/** Null when it isn't a house we could draw. */
export function readHouse(raw: unknown): House | null {
  const r = house.safeParse(raw);
  if (!r.success) return null;
  // Of what a house has only one of, the first is kept.
  const seen = new Set<string>();
  // Cats were once placed like a chair: they are adopted now.
  const first = (o: { k: string }) => o.k !== "chat" && (!furniture(o.k)?.one || (!seen.has(o.k) && !!seen.add(o.k)));
  const items = r.data.items.filter(first);
  const top = r.data.top && { ...r.data.top, items: r.data.top.items.filter(first) };
  const h: House = { ...r.data, items, store: r.data.store.filter(first), ...(top ? { top } : {}) };
  // A page opened before houses had a floor above may have moved the staircase without what it leads to.
  return withStorey(h);
}
/** The same, and following every rule on its plot: what a member may save. */
export function readSoundHouse(raw: unknown, gate: [number, number]): House | null {
  const h = readHouse(raw);
  return h && joined(h.rooms) && soundHouse(h, gate) && soundStorey(h) ? h : null;
}
