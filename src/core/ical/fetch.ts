import { readLimited, safeFetch } from "@/core/net/urlSafety";
import { parseBusyDays, parseBusySlots, type DaySlot } from "./parse";
import type { CalendarDate } from "@/core/date";

/**
 * `null` means "couldn't read this feed" (bad URL, unreachable, not an
 * ICS file, malformed) — distinct from an empty `Set`, which genuinely
 * means "no events in this window". Callers treat `null` as "exclude this
 * member from the count", not as "they're free".
 */
export async function fetchBusyDays(
  rawUrl: string,
  windowStart: CalendarDate,
  windowEnd: CalendarDate,
): Promise<Set<CalendarDate> | null> {
  let text: string;
  try {
    const res = await safeFetch(rawUrl, { timeoutMs: 8000 });
    if (!res?.ok) return null;
    const body = await readLimited(res, 20_000_000);
    if (!body) return null;
    text = body.toString("utf8");
  } catch {
    return null;
  }

  try {
    return parseBusyDays(text, windowStart, windowEnd);
  } catch {
    return null;
  }
}

/**
 * Feeds read in the last few minutes, kept so that going from month to month in the agenda doesn't
 * download every member's calendar again each time (several seconds). Five minutes: a meeting
 * added meanwhile shows a little later, nothing more. On globalThis: one store for every bundle.
 */
const FEED_TTL_MS = 5 * 60_000;
const feeds = ((globalThis as typeof globalThis & { __clhubIcalFeeds?: Map<string, { at: number; text: Promise<string | null> }> }).__clhubIcalFeeds ??= new Map());

function feedText(rawUrl: string): Promise<string | null> {
  const now = Date.now();
  const kept = feeds.get(rawUrl);
  if (kept && now - kept.at < FEED_TTL_MS) return kept.text;
  for (const [url, f] of feeds) if (now - f.at >= FEED_TTL_MS) feeds.delete(url);
  const text = (async () => {
    try {
      const res = await safeFetch(rawUrl, { timeoutMs: 8000 });
      if (!res?.ok) return null;
      const body = await readLimited(res, 20_000_000);
      return body ? body.toString("utf8") : null;
    } catch {
      return null;
    }
  })();
  feeds.set(rawUrl, { at: now, text });
  // An unreadable feed is asked again next time rather than kept unreadable for five minutes.
  void text.then((t) => {
    if (t === null && feeds.get(rawUrl)?.text === text) feeds.delete(rawUrl);
  });
  return text;
}

/** The same feed, read moment by moment (morning, afternoon, evening) for « l'agenda en commun ». Null: unreadable. */
export async function fetchBusySlots(rawUrl: string, windowStart: CalendarDate, windowEnd: CalendarDate): Promise<Map<CalendarDate, Set<DaySlot>> | null> {
  const text = await feedText(rawUrl);
  if (text === null) return null;
  try {
    return parseBusySlots(text, windowStart, windowEnd);
  } catch {
    return null;
  }
}
