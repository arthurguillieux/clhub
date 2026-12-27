import { tellMember, tellEach } from "@/core/presence/ears";
import { isInVillage } from "./spots";

/**
 * What members say in the village, over their villager's head: a line at a time, five minutes, then it's gone. To everyone
 * there, or to one member, who is then the only one to be told. In memory only.
 */
const LASTS_MS = 5 * 60_000;
export const VOICE_MAX = 80;
/** A page of the village without a line open (core/presence/ears.ts) asks every four seconds. */
const LISTENS_MS = 12_000;

export interface Voice {
  text: string;
  /** Only between the two of them: who it was said to, and when. */
  to?: string;
  at?: number;
  /** It has already come to them as a wave does. */
  told?: boolean;
}
interface Line {
  by: string;
  to: string | null;
  text: string;
  at: number;
  told: boolean;
  /** Their page has it. */
  heard: boolean;
}
const holder = globalThis as typeof globalThis & { __clhubLines?: { lines: Line[]; listening: Map<string, number> } };
const memory = () => (holder.__clhubLines ??= { lines: [], listening: new Map() });

/** An empty line takes back all they have said. */
export function speak(by: string, line: string, to: string | null = null, now = Date.now(), told = false): Line | null {
  const m = memory();
  const text = line.replace(/\s+/g, " ").trim().slice(0, VOICE_MAX);
  m.lines = m.lines.filter((l) => l.by !== by || (text && l.to !== to));
  const said = { by, to, text, at: now, told, heard: false };
  if (text) m.lines.push(said);
  // Those whose page is on the village see it now.
  if (to) {
    for (const id of [by, to]) if (isInVillage(id)) tellMember(id, "voices", voices(id, now));
  } else tellEach("voices", (id) => (isInVillage(id) ? voices(id, now) : undefined), true);
  return text ? said : null;
}
/** What this member hears, by speaker: the last line that was meant for them. Null: only what is meant for all. */
export function voices(viewer: string | null, now = Date.now()): Record<string, Voice> {
  const m = memory();
  m.lines = m.lines.filter((l) => now - l.at < LASTS_MS);
  const heard: Record<string, Voice> = {};
  for (const l of m.lines) {
    const { by, to, text, at, told } = l;
    if (to && to !== viewer && by !== viewer) continue;
    heard[by] = to ? { text, to, at, ...(told && { told }) } : { text };
    if (to === viewer) l.heard = true;
  }
  return heard;
}
/** Their page is on the village: whatever is said to them, they'll see it there. */
export function listens(viewer: string, now = Date.now()): void {
  const { listening } = memory();
  if (listening.size > 500) listening.clear();
  listening.set(viewer, now);
}
export const isListening = (id: string, now = Date.now()): boolean => isInVillage(id) || now - (memory().listening.get(id) ?? -Infinity) < LISTENS_MS;
