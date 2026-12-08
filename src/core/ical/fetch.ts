import { readLimited, safeFetch } from "@/core/net/urlSafety";
import { addDays, startOfMonth, today, type CalendarDate } from "@/core/date";
import { parseBusyDays, parseBusySlots, type DaySlot } from "./parse";

async function readFeed(rawUrl: string): Promise<string | null> {
  try {
    const res = await safeFetch(rawUrl, { timeoutMs: 8000 });
    if (!res?.ok) return null;
    const body = await readLimited(res, 20_000_000);
    return body ? body.toString("utf8") : null;
  } catch {
    return null;
  }
}

/**
 * `null` means "couldn't read this feed" (bad URL, unreachable, not an
 * ICS file, malformed) — distinct from an empty `Set`, which genuinely
 * means "no events in this window". Callers treat `null` as "exclude this
 * member from the count", not as "they're free".
 */
export async function fetchBusyDays(rawUrl: string, windowStart: CalendarDate, windowEnd: CalendarDate): Promise<Set<CalendarDate> | null> {
  const text = await readFeed(rawUrl);
  if (text === null) return null;
  try {
    return parseBusyDays(text, windowStart, windowEnd);
  } catch {
    return null;
  }
}

type Busy = Map<CalendarDate, Set<DaySlot>>;
interface Kept {
  /** When it was last read (or tried). */
  at: number;
  busy: Promise<Busy | null>;
  refreshing: boolean;
}

/**
 * What each calendar says, kept: the busy moments only (a few kilobytes), never the calendar's text,
 * from three months ago to a year and a half ahead. Going from day to day or month to month then reads nothing
 * again. Past ten minutes, the page still answers at once with what is known while the calendar is
 * read again behind it. An unreadable one is tried again after two minutes: a dead address doesn't
 * hold every page for its whole delay. On globalThis: one store for every bundle.
 */
const FRESH_MS = 10 * 60_000;
const RETRY_MS = 2 * 60_000;
const FORGET_MS = 24 * 60 * 60_000;
interface Store {
  kept: Map<string, Kept>;
  /** The calendars are read one after the other: several large ones at once don't fit in the NAS's memory. */
  queue: Promise<unknown>;
}
const store = ((globalThis as typeof globalThis & { __clhubIcalBusy?: Store }).__clhubIcalBusy ??= { kept: new Map(), queue: Promise.resolve() });

function read(rawUrl: string, from: CalendarDate, to: CalendarDate): Promise<Busy | null> {
  const turn = store.queue.then(async () => {
    const text = await readFeed(rawUrl);
    if (text === null) return null;
    try {
      return parseBusySlots(text, from, to);
    } catch {
      return null;
    }
  });
  store.queue = turn;
  return turn;
}

/** The same feed, read moment by moment (morning, afternoon, evening) for « l'agenda en commun ». Null: unreadable. */
export async function fetchBusySlots(rawUrl: string, windowStart: CalendarDate, windowEnd: CalendarDate): Promise<Busy | null> {
  const now = Date.now();
  // From the first of a month: the same key all month long.
  const month = startOfMonth(today());
  const usual = { from: addDays(month, -92), to: addDays(month, 550) };
  const { from, to } = windowStart >= usual.from && windowEnd <= usual.to ? usual : { from: windowStart, to: windowEnd };
  const key = `${from} ${to} ${rawUrl}`;
  for (const [k, f] of store.kept) if (now - f.at >= FORGET_MS) store.kept.delete(k);

  const kept = store.kept.get(key);
  if (!kept) {
    const busy = read(rawUrl, from, to);
    store.kept.set(key, { at: now, busy, refreshing: false });
    return busy;
  }
  const known = kept.refreshing ? null : await kept.busy;
  if (!kept.refreshing && now - kept.at >= (known ? FRESH_MS : RETRY_MS)) {
    kept.refreshing = true;
    void read(rawUrl, from, to).then((busy) => {
      // A calendar that doesn't answer this time keeps what it last said.
      store.kept.set(key, { at: Date.now(), busy: busy ? Promise.resolve(busy) : kept.busy, refreshing: false });
    });
  }
  return kept.busy;
}
