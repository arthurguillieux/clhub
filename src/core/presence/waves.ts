import { tellMember } from "./ears";

/**
 * The little « coucou » one member sends another: kept in the server's memory until the other's page fetches it with
 * its next sign of life (registry.ts), like the presence itself. `late` is called for what nobody came to fetch.
 */
export interface Wave {
  id: string;
  from: string;
  name: string;
  image: string | null;
  /** Their villager, drawn by their own page. */
  portrait: string | null;
  /** An answer to mine: no need to answer it again. */
  reply: boolean;
  /** What they say, to this member only; null: just hello. */
  text?: string | null;
}
/** Between two waves to the same person, so that it stays a pleasure. */
export const AGAIN_MS = 3 * 60_000;
/** How long one can be answered. */
const ANSWER_MS = 10 * 60_000;
/** Not fetched by then: they have gone. */
export const LATE_MS = 60_000;

interface Memory {
  waiting: Map<string, Wave[]>;
  /** « from>to »: when. */
  last: Map<string, number>;
  /** « from>to »: when, until it has been answered. */
  open: Map<string, number>;
  count: number;
  /** The last picture of each villager, for the answers sent from a page that draws none. */
  portraits: Map<string, string>;
}
const holder = globalThis as typeof globalThis & { __clhubWaves?: Memory };
const memory = () => (holder.__clhubWaves ??= { waiting: new Map(), last: new Map(), open: new Map(), count: 0, portraits: new Map() });

/** May this one go now? An answer always may, once. */
export function mayWave(from: string, to: string, reply: boolean, now = Date.now()): boolean {
  const { last, open } = memory();
  if (reply) return now - (open.get(`${to}>${from}`) ?? -Infinity) < ANSWER_MS;
  return now - (last.get(`${from}>${to}`) ?? -Infinity) >= AGAIN_MS;
}
export function noteWave(from: string, to: string, reply: boolean, now = Date.now()): void {
  const { last, open } = memory();
  if (last.size > 2000) last.clear();
  if (open.size > 2000) open.clear();
  if (reply) open.delete(`${to}>${from}`);
  else {
    last.set(`${from}>${to}`, now);
    open.set(`${from}>${to}`, now);
  }
}

/** A small picture and nothing else: it comes from a browser. */
const PICTURE = /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/;
const HEAVY = 120_000;

export function leaveWave(by: { id: string; name: string; image: string | null }, to: string, reply: boolean, late: () => void, portrait?: string | null, text: string | null = null): void {
  const m = memory();
  if (portrait && portrait.length <= HEAVY && PICTURE.test(portrait)) {
    if (m.portraits.size > 200) m.portraits.clear();
    m.portraits.set(by.id, portrait);
  }
  const wave: Wave = { id: String(++m.count), from: by.id, name: by.name, image: by.image, portrait: m.portraits.get(by.id) ?? null, reply, text };
  m.waiting.set(to, [...(m.waiting.get(to) ?? []), wave]);
  // Their page comes for it at once.
  tellMember(to, "beat");
  setTimeout(() => {
    const left = m.waiting.get(to);
    if (!left?.includes(wave)) return;
    m.waiting.set(to, left.filter((w: Wave) => w !== wave));
    late();
  }, LATE_MS).unref?.();
}
/** Those waiting for this member, once. */
export function takeWaves(to: string): Wave[] {
  const { waiting } = memory();
  const mine = waiting.get(to) ?? [];
  waiting.delete(to);
  return mine;
}
