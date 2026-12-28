import { tellEach } from "@/core/presence/ears";
import { VOICE_MAX } from "./voices";

/**
 * What is said to the whole village, for all those who are connected: it goes by at the top of their screen, and each page
 * can read again what was said since it arrived. In memory, and written down for the evening (data/chatKept.ts); what is said to one member never comes here.
 */
export interface ChatLine {
  id: string;
  by: string;
  name: string;
  /** The address of their picture (data/faces.ts, else their photo). */
  face: string | null;
  text: string;
  at: number;
}
const KEPT = 300;
export const LASTS_MS = 12 * 3600_000;
const holder = globalThis as typeof globalThis & { __clhubChat?: { lines: ChatLine[]; count: number } };
const memory = () => (holder.__clhubChat ??= { lines: [], count: 0 });

export function chat(by: string, name: string, line: string, face: string | null = null, now = Date.now()): ChatLine | null {
  const m = memory();
  const text = line.replace(/\s+/g, " ").trim().slice(0, VOICE_MAX);
  if (!text) return null;
  const said: ChatLine = { id: `${now.toString(36)}-${++m.count}`, by, name, face, text, at: now };
  m.lines = [...m.lines.filter((l) => now - l.at < LASTS_MS), said].slice(-KEPT);
  tellEach("line", () => said, true);
  return said;
}
export const chatSince = (since: number, now = Date.now()): ChatLine[] => memory().lines.filter((l) => l.at >= since && now - l.at < LASTS_MS);
/** What had been said before the club restarted comes back, before what has been said since. */
export function remember(lines: ChatLine[]): void {
  const m = memory();
  const known = new Set(m.lines.map((l) => l.id));
  m.lines = [...lines.filter((l) => !known.has(l.id)), ...m.lines].sort((a, b) => a.at - b.at).slice(-KEPT);
}
/** Taken back by whoever said it: it leaves every screen. */
export function unsay(by: string, id: string): boolean {
  const m = memory();
  if (!m.lines.some((l) => l.id === id && l.by === by)) return false;
  m.lines = m.lines.filter((l) => l.id !== id);
  tellEach("unsaid", () => id, true);
  return true;
}
/** Their picture came after what they said, or they changed their look. */
export function reface(by: string, face: string): void {
  const m = memory();
  if (!m.lines.some((l) => l.by === by && l.face !== face)) return;
  m.lines = m.lines.map((l) => (l.by === by ? { ...l, face } : l));
  tellEach("face", () => ({ by, face }), true);
}
/** The last thing they said to all: what is over their head, most often. */
export const lastOf = (by: string): ChatLine | undefined => memory().lines.findLast((l) => l.by === by);
