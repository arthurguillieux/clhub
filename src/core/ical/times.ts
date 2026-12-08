/**
 * When someone is taken, and nothing else: minutes since midnight, Paris time. No parser in here, so
 * the agenda's screen can use it too.
 */

/** From when to when, in minutes since midnight: [540, 720] is 9:00 to 12:00. A whole day is [0, 1440]. */
export type Span = [from: number, to: number];
export const WHOLE_DAY = 24 * 60;

/** The three moments of a day the club plans around: before noon, noon to 6 pm, after 6 pm. */
export type DaySlot = "matin" | "aprem" | "soir";
export const DAY_SLOTS: DaySlot[] = ["matin", "aprem", "soir"];
const SLOT_SPANS: Record<DaySlot, Span> = { matin: [0, 720], aprem: [720, 1080], soir: [1080, WHOLE_DAY] };

/** In order, those that touch or overlap made one: how many appointments there were doesn't show. */
export function mergeSpans(spans: Span[]): Span[] {
  const out: Span[] = [];
  for (const [from, to] of [...spans].sort((a, b) => a[0] - b[0])) {
    const last = out[out.length - 1];
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else out.push([from, to]);
  }
  return out;
}

/** 11:30–12:15 takes the morning and the afternoon; 10:00–12:00, the morning only. */
export function isTaken(spans: Span[] | undefined, slot: DaySlot): boolean {
  const [from, to] = SLOT_SPANS[slot];
  return !!spans?.some((s) => s[0] < to && s[1] > from);
}
