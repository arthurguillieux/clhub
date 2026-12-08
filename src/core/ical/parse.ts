/**
 * Read-only RFC 5545 parsing, just enough to answer "when is this
 * calendar busy" — never event titles, descriptions, or locations,
 * which this parser doesn't even extract. That's the whole privacy
 * guarantee behind "L'agenda en commun" (docs/03-roadmap.md): members
 * connect a personal calendar and only ever see busy/free, never content.
 */
import { RRule, RRuleSet, type Options } from "rrule";
import { addDays, compare, fromTimestamp, type CalendarDate } from "@/core/date";
import { mergeSpans, WHOLE_DAY, type Span } from "./times";

/**
 * Unfolds RFC 5545 continuation lines (a line starting with a space or tab extends the previous one),
 * one line at a time: a calendar of several years is tens of thousands of lines, and the NAS gives
 * the whole club 400 MB.
 */
function* unfoldLines(raw: string): Generator<string> {
  const end = /\r\n|\n|\r/g;
  let current = "";
  for (let at = 0; at <= raw.length; ) {
    end.lastIndex = at;
    const stop = end.exec(raw);
    const line = raw.slice(at, stop ? stop.index : raw.length);
    at = stop ? end.lastIndex : raw.length + 1;
    if (line.startsWith(" ") || line.startsWith("\t")) current += line.slice(1);
    else if (line.length > 0) {
      if (current) yield current;
      current = line;
    }
  }
  if (current) yield current;
}

interface Property {
  name: string;
  params: Record<string, string>;
  value: string;
}

function parseLine(line: string): Property | null {
  const colonIndex = line.indexOf(":");
  if (colonIndex === -1) return null;
  const head = line.slice(0, colonIndex);
  const value = line.slice(colonIndex + 1);
  const [name, ...paramParts] = head.split(";");
  const params: Record<string, string> = {};
  for (const part of paramParts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    params[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1);
  }
  return { name: (name ?? "").toUpperCase(), params, value };
}

/**
 * A wall-clock date/time as written in the file, plus the zone it's meant
 * to be read in — kept apart from any UTC conversion until we know whether
 * it belongs to a plain occurrence or one we're about to hand to `rrule`
 * (which wants "local time pretending to be UTC", see `toRRuleUtc` below).
 */
interface IcsDateTime {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
  second: number;
  allDay: boolean;
  /** IANA zone name, "UTC", or null for a floating time (no TZID, no trailing Z). */
  timeZone: string | null;
}

const DEFAULT_TIME_ZONE = "Europe/Paris";

/**
 * One formatter per zone, kept: making one costs a hundred times more than using it (a calendar of
 * 5 000 events used to take 500 MB that way). A name we don't know (Outlook writes « Romance Standard
 * Time ») reads as the club's own zone.
 */
const zones = new Map<string, Intl.DateTimeFormat>();
function zoneFormatter(timeZone: string): Intl.DateTimeFormat {
  const kept = zones.get(timeZone);
  if (kept) return kept;
  const make = (tz: string) =>
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    });
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = make(timeZone);
  } catch {
    formatter = make(DEFAULT_TIME_ZONE);
  }
  if (zones.size < 100) zones.set(timeZone, formatter);
  return formatter;
}

function parseIcsDateTime(prop: Property): IcsDateTime | null {
  const isDateOnly = prop.params.VALUE === "DATE" || /^\d{8}$/.test(prop.value);
  const match = isDateOnly
    ? /^(\d{4})(\d{2})(\d{2})$/.exec(prop.value)
    : /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/.exec(prop.value);
  if (!match) return null;

  if (isDateOnly) {
    const [, y, m, d] = match as unknown as [string, string, string, string];
    return {
      year: Number(y), month: Number(m), day: Number(d),
      hour: 0, minute: 0, second: 0, allDay: true, timeZone: null,
    };
  }

  const [, y, m, d, h, mi, s, z] = match as unknown as [
    string, string, string, string, string, string, string, string | undefined,
  ];
  return {
    year: Number(y), month: Number(m), day: Number(d),
    hour: Number(h), minute: Number(mi), second: Number(s),
    allDay: false,
    timeZone: z ? "UTC" : (prop.params.TZID ?? null),
  };
}

/**
 * Converts a wall-clock date/time in a given IANA zone to the true UTC
 * instant — the standard "format a guess, measure the drift, correct"
 * technique (no `Temporal` support to rely on yet). Good enough at
 * day-granularity, which is all this feature needs; exact-second accuracy
 * right at a DST transition isn't guaranteed.
 */
function zonedWallClockToUtc(dt: IcsDateTime, timeZone: string): Date {
  const guess = Date.UTC(dt.year, dt.month - 1, dt.day, dt.hour, dt.minute, dt.second);
  if (timeZone === "UTC") return new Date(guess);

  const parts = Object.fromEntries(zoneFormatter(timeZone).formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
  const readsAs = Date.UTC(
    Number(parts.year), Number(parts.month) - 1, Number(parts.day),
    Number(parts.hour), Number(parts.minute), Number(parts.second),
  );
  return new Date(guess - (readsAs - guess));
}

/** The true UTC instant this wall-clock value represents, applying the club's default zone to floating times. */
function toUtcInstant(dt: IcsDateTime): Date {
  if (dt.allDay) return new Date(Date.UTC(dt.year, dt.month - 1, dt.day));
  return zonedWallClockToUtc(dt, dt.timeZone ?? DEFAULT_TIME_ZONE);
}

/**
 * `rrule` does its calendar arithmetic (weekday/month patterns) on a Date's
 * UTC getters — feeding it the wall-clock numbers "as if" they were UTC is
 * the library's documented way to keep that arithmetic anchored to the
 * event's own local calendar, independent of its real zone.
 */
function toRRuleUtc(dt: IcsDateTime): Date {
  return new Date(Date.UTC(dt.year, dt.month - 1, dt.day, dt.hour, dt.minute, dt.second));
}

function fromRRuleUtc(date: Date, allDay: boolean, timeZone: string | null): IcsDateTime {
  return {
    year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate(),
    hour: date.getUTCHours(), minute: date.getUTCMinutes(), second: date.getUTCSeconds(),
    allDay, timeZone,
  };
}

interface RawVEvent {
  uid: string;
  start: IcsDateTime;
  end: IcsDateTime | null;
  rrule: string | null;
  exdates: IcsDateTime[];
  /** One time of a series, moved or changed: which one it stands for. */
  replaces: IcsDateTime | null;
  /** False: « disponible », or cancelled. Still read when it replaces one time of a series. */
  blocking: boolean;
}

function parseVEvents(lines: Iterable<string>): RawVEvent[] {
  const events: RawVEvent[] = [];
  let current: {
    uid: string | null;
    start: IcsDateTime | null;
    end: IcsDateTime | null;
    rrule: string | null;
    exdates: IcsDateTime[];
    replaces: IcsDateTime | null;
    blocking: boolean;
  } | null = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      current = { uid: null, start: null, end: null, rrule: null, exdates: [], replaces: null, blocking: true };
      continue;
    }
    if (line === "END:VEVENT") {
      if (current?.uid && current.start && (current.blocking || current.replaces)) {
        events.push({
          uid: current.uid,
          start: current.start,
          end: current.end,
          rrule: current.rrule,
          exdates: current.exdates,
          replaces: current.replaces,
          blocking: current.blocking,
        });
      }
      current = null;
      continue;
    }
    if (!current) continue;

    const prop = parseLine(line);
    if (!prop) continue;

    switch (prop.name) {
      case "UID":
        current.uid = prop.value;
        break;
      case "DTSTART":
        current.start = parseIcsDateTime(prop);
        break;
      case "DTEND":
        current.end = parseIcsDateTime(prop);
        break;
      case "RRULE":
        current.rrule = prop.value;
        break;
      case "EXDATE":
        // EXDATE can list several comma-separated values on one property.
        for (const value of prop.value.split(",")) {
          const parsed = parseIcsDateTime({ ...prop, value });
          if (parsed) current.exdates.push(parsed);
        }
        break;
      case "RECURRENCE-ID":
        current.replaces = parseIcsDateTime(prop);
        break;
      case "TRANSP":
        // « Disponible » in Google / Apple / Outlook: shown, but not blocking.
        if (prop.value.trim().toUpperCase() === "TRANSPARENT") current.blocking = false;
        break;
      case "STATUS":
        if (prop.value.trim().toUpperCase() === "CANCELLED") current.blocking = false;
        break;
    }
  }

  return events;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Reads the (y, m, d) an "as-if-UTC" occurrence Date represents directly — no zone involved, which is exactly right for a DATE-only value that has no timezone of its own per RFC 5545. */
function calendarDateFromUtcParts(date: Date): CalendarDate {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}` as CalendarDate;
}

/** The calendar days an all-day occurrence covers, clipped to the window — pure date arithmetic, deliberately never routed through a UTC-instant/timezone conversion (see the bug this was fixed from: a UTC midnight-to-midnight span reads as spilling into the next day in any zone ahead of UTC). */
function daysCoveredAllDay(
  occurrenceStart: Date,
  durationDays: number,
  windowStart: CalendarDate,
  windowEnd: CalendarDate,
): CalendarDate[] {
  const days: CalendarDate[] = [];
  let cursor = calendarDateFromUtcParts(occurrenceStart);
  for (let i = 0; i < Math.max(durationDays, 1); i++) {
    if (compare(cursor, windowStart) >= 0 && compare(cursor, windowEnd) <= 0) {
      days.push(cursor);
    }
    cursor = addDays(cursor, 1);
  }
  return days;
}

interface Busy {
  day: CalendarDate;
  span: Span;
}

const HOUR = 60 * 60 * 1000;
const parisClock = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const parisMinutes = (at: Date) => {
  const [h, m] = parisClock.format(at).split(":");
  return Number(h) * 60 + Number(m);
};

/** What a timed occurrence takes of each day it runs through, on Paris' clock. */
function spansOfInstant(start: Date, durationMs: number, windowStart: CalendarDate, windowEnd: CalendarDate): Busy[] {
  const end = new Date(start.getTime() + Math.max(durationMs, 0));
  const lastDay = fromTimestamp(end);
  const out: Busy[] = [];
  let from = parisMinutes(start);
  // At most 60 days: a runaway event can't stall the page.
  for (let day = fromTimestamp(start), n = 0; compare(day, lastDay) <= 0 && n < 60; day = addDays(day, 1), n++) {
    // An appointment without a duration still shows, for a minute. On the night the clocks go back, an end can read earlier than its start.
    const to = day !== lastDay ? WHOLE_DAY : n === 0 ? Math.max(parisMinutes(end), from + 1) : parisMinutes(end);
    if (to > from && compare(day, windowStart) >= 0 && compare(day, windowEnd) <= 0) out.push({ day, span: [from, to] });
    from = 0;
  }
  return out;
}

const DAY = 24 * HOUR;

/**
 * Where a rule that has run for years can start from instead, without changing what it gives in the
 * window: a whole number of its own steps later. Only for the rules counted in hours, days or weeks
 * (by month or year there are few to go through), and never with COUNT, which counts from the start.
 */
function laterStart(options: Partial<Options>, dtstart: Date, from: Date): Date {
  const unit = options.freq === RRule.HOURLY ? HOUR : options.freq === RRule.DAILY ? DAY : options.freq === RRule.WEEKLY ? 7 * DAY : null;
  if (unit === null || options.count) return dtstart;
  const step = unit * Math.max(1, options.interval ?? 1);
  // One step of margin: the first week of a rule may be cut.
  const steps = Math.floor((from.getTime() - dtstart.getTime()) / step) - 1;
  return steps > 0 ? new Date(dtstart.getTime() + steps * step) : dtstart;
}

/**
 * When an event's occurrences keep its owner busy, within the window. All-day: the whole day.
 * `replaced`: the times of this series that another block tells differently.
 */
function expandEvent(event: RawVEvent, replaced: Set<number> | undefined, windowStart: CalendarDate, windowEnd: CalendarDate): Busy[] {
  const allDay = event.start.allDay;
  const windowStartMs = new Date(`${windowStart}T00:00:00Z`).getTime();
  const windowEndMs = new Date(`${windowEnd}T23:59:59Z`).getTime();
  // Most of a calendar is years of past events: set aside on their plain dates (two days of margin
  // for the zones), before any conversion.
  const roughStart = toRRuleUtc(event.start).getTime();
  if (roughStart > windowEndMs + 2 * DAY) return [];
  if (!event.rrule && (event.end ? toRRuleUtc(event.end).getTime() : roughStart) < windowStartMs - 2 * DAY) return [];

  const durationMs = event.end
    ? toUtcInstant(event.end).getTime() - toUtcInstant(event.start).getTime()
    : allDay
      ? 24 * 60 * 60 * 1000
      : 0;

  const occurrenceStarts: Date[] = [];

  if (event.rrule) {
    try {
      const dtstart = toRRuleUtc(event.start);
      const options = RRule.parseString(event.rrule);
      // Every minute or second: not something anyone is busy with, and endless to go through.
      if (options.freq === RRule.MINUTELY || options.freq === RRule.SECONDLY) return [];
      // Pad the search start by the event's own duration so an occurrence
      // that starts before the window but runs into it is still counted.
      const padStart = new Date(windowStartMs - Math.max(durationMs, 0) - 24 * 60 * 60 * 1000);
      if (options.until && options.until.getTime() < padStart.getTime() - 2 * DAY) return [];
      const set = new RRuleSet(true);
      set.rrule(new RRule({ ...options, dtstart: laterStart(options, dtstart, padStart) }, true));
      for (const exdate of event.exdates) set.exdate(toRRuleUtc(exdate));
      for (const occurrence of set.between(padStart, new Date(windowEndMs), true)) {
        occurrenceStarts.push(occurrence);
      }
    } catch {
      return [];
    }
  } else {
    occurrenceStarts.push(toRRuleUtc(event.start));
  }

  const out: Busy[] = [];
  for (const occurrenceStart of occurrenceStarts) {
    const start = allDay ? occurrenceStart : toUtcInstant(fromRRuleUtc(occurrenceStart, false, event.start.timeZone));
    if (!event.replaces && replaced?.has(start.getTime())) continue;
    if (allDay) {
      const durationDays = Math.round(durationMs / (24 * 60 * 60 * 1000));
      for (const day of daysCoveredAllDay(occurrenceStart, durationDays, windowStart, windowEnd)) out.push({ day, span: [0, WHOLE_DAY] });
    } else {
      out.push(...spansOfInstant(start, durationMs, windowStart, windowEnd));
    }
  }
  return out;
}

/** Day by day within `[windowStart, windowEnd]`, the hours this feed is busy. A day with nothing isn't there. */
export function parseBusyTimes(icsText: string, windowStart: CalendarDate, windowEnd: CalendarDate): Map<CalendarDate, Span[]> {
  const events = parseVEvents(unfoldLines(icsText));
  const replaced = new Map<string, Set<number>>();
  for (const { uid, replaces } of events) {
    if (!replaces) continue;
    const times = replaced.get(uid) ?? new Set<number>();
    times.add(toUtcInstant(replaces).getTime());
    replaced.set(uid, times);
  }
  const busy = new Map<CalendarDate, Span[]>();
  for (const event of events) {
    if (!event.blocking) continue;
    for (const { day, span } of expandEvent(event, replaced.get(event.uid), windowStart, windowEnd)) {
      const spans = busy.get(day);
      if (spans) spans.push(span);
      else busy.set(day, [span]);
    }
  }
  for (const [day, spans] of busy) busy.set(day, mergeSpans(spans));
  return busy;
}
