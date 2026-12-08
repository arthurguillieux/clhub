import { describe, expect, it } from "vitest";
import { parse, type CalendarDate } from "@/core/date";
import { parseBusyTimes } from "./parse";
import { DAY_SLOTS, isTaken } from "./times";

const parseBusyDays = (text: string, start: CalendarDate, end: CalendarDate) => new Set(parseBusyTimes(text, start, end).keys());

function ics(events: string[]): string {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", ...events, "END:VCALENDAR"].join("\r\n");
}

function vevent(lines: string[]): string {
  return ["BEGIN:VEVENT", `UID:${Math.random().toString(36).slice(2)}@test`, ...lines, "END:VEVENT"].join("\r\n");
}

function d(s: string): CalendarDate {
  return parse(s);
}

describe("the days taken", () => {
  const window = { start: d("2026-08-01"), end: d("2026-08-31") };

  it("marks a single UTC timed event's day as busy", () => {
    const text = ics([vevent(["DTSTART:20260815T170000Z", "DTEND:20260815T190000Z"])]);
    const busy = parseBusyDays(text, window.start, window.end);
    expect(busy).toEqual(new Set([d("2026-08-15")]));
  });

  it("marks an all-day event's day as busy, not the exclusive DTEND day", () => {
    const text = ics([vevent(["DTSTART;VALUE=DATE:20260815", "DTEND;VALUE=DATE:20260816"])]);
    const busy = parseBusyDays(text, window.start, window.end);
    expect(busy).toEqual(new Set([d("2026-08-15")]));
  });

  it("marks every day of a multi-day all-day event", () => {
    const text = ics([vevent(["DTSTART;VALUE=DATE:20260815", "DTEND;VALUE=DATE:20260818"])]);
    const busy = parseBusyDays(text, window.start, window.end);
    expect(busy).toEqual(new Set([d("2026-08-15"), d("2026-08-16"), d("2026-08-17")]));
  });

  it("ignores an event entirely outside the window", () => {
    const text = ics([vevent(["DTSTART:20260901T100000Z", "DTEND:20260901T110000Z"])]);
    const busy = parseBusyDays(text, window.start, window.end);
    expect(busy).toEqual(new Set());
  });

  it("handles a TZID-qualified event (Europe/Paris, UTC+2 in August)", () => {
    // 23:30 Paris time on the 15th is still the 15th in Paris, but would be
    // the 16th if it had been misread as a floating/UTC time.
    const text = ics([
      vevent(["DTSTART;TZID=Europe/Paris:20260815T233000", "DTEND;TZID=Europe/Paris:20260816T003000"]),
    ]);
    const busy = parseBusyDays(text, window.start, window.end);
    expect(busy).toEqual(new Set([d("2026-08-15"), d("2026-08-16")]));
  });

  it("treats a floating time (no TZID, no Z) as the club's default zone", () => {
    const text = ics([vevent(["DTSTART:20260815T090000", "DTEND:20260815T100000"])]);
    const busy = parseBusyDays(text, window.start, window.end);
    expect(busy).toEqual(new Set([d("2026-08-15")]));
  });

  it("expands a weekly recurring event across the window", () => {
    const text = ics([
      vevent(["DTSTART:20260803T180000Z", "DTEND:20260803T190000Z", "RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=5"]),
    ]);
    const busy = parseBusyDays(text, window.start, window.end);
    // Mondays 08-03, 08-10, 08-17, 08-24, 08-31.
    expect(busy).toEqual(
      new Set([d("2026-08-03"), d("2026-08-10"), d("2026-08-17"), d("2026-08-24"), d("2026-08-31")]),
    );
  });

  it("excludes an EXDATE occurrence from a recurring series", () => {
    const text = ics([
      vevent([
        "DTSTART:20260803T180000Z",
        "DTEND:20260803T190000Z",
        "RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=3",
        "EXDATE:20260810T180000Z",
      ]),
    ]);
    const busy = parseBusyDays(text, window.start, window.end);
    expect(busy).toEqual(new Set([d("2026-08-03"), d("2026-08-17")]));
  });

  it("stops an UNTIL-bounded recurrence correctly", () => {
    const text = ics([
      vevent([
        "DTSTART:20260803T180000Z",
        "DTEND:20260803T190000Z",
        "RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20260812T000000Z",
      ]),
    ]);
    const busy = parseBusyDays(text, window.start, window.end);
    expect(busy).toEqual(new Set([d("2026-08-03"), d("2026-08-10")]));
  });

  it("combines busy days across multiple events", () => {
    const text = ics([
      vevent(["DTSTART:20260805T100000Z", "DTEND:20260805T110000Z"]),
      vevent(["DTSTART:20260806T100000Z", "DTEND:20260806T110000Z"]),
    ]);
    const busy = parseBusyDays(text, window.start, window.end);
    expect(busy).toEqual(new Set([d("2026-08-05"), d("2026-08-06")]));
  });

  it("skips a malformed event with no UID or DTSTART instead of throwing", () => {
    const text = ["BEGIN:VCALENDAR", "BEGIN:VEVENT", "SUMMARY:Broken", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    expect(() => parseBusyDays(text, window.start, window.end)).not.toThrow();
    expect(parseBusyDays(text, window.start, window.end)).toEqual(new Set());
  });

  it("unfolds a continuation line without corrupting the following property", () => {
    const text = [
      "BEGIN:VCALENDAR",
      "BEGIN:VEVENT",
      "UID:folded@test",
      "SUMMARY:A very long summary that wraps onto",
      " a continuation line per RFC 5545",
      "DTSTART:20260812T100000Z",
      "DTEND:20260812T110000Z",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const busy = parseBusyDays(text, window.start, window.end);
    expect(busy).toEqual(new Set([d("2026-08-12")]));
  });

  it("returns an empty set for a feed with no events", () => {
    const text = ics([]);
    expect(parseBusyDays(text, window.start, window.end)).toEqual(new Set());
  });
});

describe("the moments taken", () => {
  const window = { start: d("2026-08-01"), end: d("2026-08-31") };
  const slotsOf = (text: string, day: string) => {
    const spans = parseBusyTimes(text, window.start, window.end).get(d(day));
    return DAY_SLOTS.filter((slot) => isTaken(spans, slot)).sort();
  };

  it("a morning appointment only takes the morning", () => {
    const text = ics([vevent(["DTSTART;TZID=Europe/Paris:20260815T090000", "DTEND;TZID=Europe/Paris:20260815T100000"])]);
    expect(slotsOf(text, "2026-08-15")).toEqual(["matin"]);
  });

  it("an event across noon takes the morning and the afternoon", () => {
    const text = ics([vevent(["DTSTART;TZID=Europe/Paris:20260815T113000", "DTEND;TZID=Europe/Paris:20260815T121500"])]);
    expect(slotsOf(text, "2026-08-15")).toEqual(["aprem", "matin"]);
  });

  it("ending exactly at noon doesn't touch the afternoon", () => {
    const text = ics([vevent(["DTSTART;TZID=Europe/Paris:20260815T100000", "DTEND;TZID=Europe/Paris:20260815T120000"])]);
    expect(slotsOf(text, "2026-08-15")).toEqual(["matin"]);
  });

  it("an evening in UTC is read in Paris time (19:00 Paris = 17:00 UTC in August)", () => {
    const text = ics([vevent(["DTSTART:20260815T170000Z", "DTEND:20260815T190000Z"])]);
    expect(slotsOf(text, "2026-08-15")).toEqual(["soir"]);
  });

  it("a night out runs into the next morning", () => {
    const text = ics([vevent(["DTSTART;TZID=Europe/Paris:20260815T220000", "DTEND;TZID=Europe/Paris:20260816T020000"])]);
    expect(slotsOf(text, "2026-08-15")).toEqual(["soir"]);
    expect(slotsOf(text, "2026-08-16")).toEqual(["matin"]);
  });

  it("an all-day event takes all three moments", () => {
    const text = ics([vevent(["DTSTART;VALUE=DATE:20260815", "DTEND;VALUE=DATE:20260816"])]);
    expect(slotsOf(text, "2026-08-15")).toEqual(["aprem", "matin", "soir"]);
  });

  it("ignores an event marked « disponible » (TRANSP:TRANSPARENT)", () => {
    const text = ics([vevent(["DTSTART;TZID=Europe/Paris:20260815T090000", "DTEND;TZID=Europe/Paris:20260815T100000", "TRANSP:TRANSPARENT"])]);
    expect(slotsOf(text, "2026-08-15")).toEqual([]);
    expect(parseBusyDays(text, window.start, window.end)).toEqual(new Set());
  });
});

describe("the hours taken", () => {
  const times = (text: string) => Object.fromEntries(parseBusyTimes(text, d("2026-08-01"), d("2026-10-31")));
  const paris = (from: string, to: string) => [`DTSTART;TZID=Europe/Paris:${from}`, `DTEND;TZID=Europe/Paris:${to}`];
  const weekly = (...more: string[]) => ["BEGIN:VEVENT", "UID:serie@test", ...more, "END:VEVENT"].join("\r\n");

  it("makes one of the appointments that touch", () => {
    const text = ics([vevent(paris("20260815T090000", "20260815T103000")), vevent(paris("20260815T100000", "20260815T110000")), vevent(paris("20260815T110000", "20260815T120000")), vevent(paris("20260815T140000", "20260815T150000"))]);
    expect(times(text)).toEqual({ "2026-08-15": [[540, 720], [840, 900]] });
  });

  it("cuts a night at midnight, and a stay day by day", () => {
    expect(times(ics([vevent(paris("20260815T220000", "20260817T020000"))]))).toEqual({ "2026-08-15": [[1320, 1440]], "2026-08-16": [[0, 1440]], "2026-08-17": [[0, 120]] });
    expect(times(ics([vevent(paris("20260815T200000", "20260816T000000"))]))).toEqual({ "2026-08-15": [[1200, 1440]] });
  });

  it("follows the clocks going back: 9:00 every day stays 9:00", () => {
    const text = ics([vevent([...paris("20261024T090000", "20261024T100000"), "RRULE:FREQ=DAILY;COUNT=3"])]);
    expect(times(text)).toEqual({ "2026-10-24": [[540, 600]], "2026-10-25": [[540, 600]], "2026-10-26": [[540, 600]] });
  });

  it("one time of a series moved: shown where it went, not where it was", () => {
    const text = ics([
      weekly(...paris("20260803T090000", "20260803T100000"), "RRULE:FREQ=WEEKLY;COUNT=4"),
      weekly("RECURRENCE-ID;TZID=Europe/Paris:20260810T090000", ...paris("20260811T140000", "20260811T150000")),
      // Written in UTC, and cancelled: that week is free.
      weekly("RECURRENCE-ID:20260817T070000Z", ...paris("20260817T090000", "20260817T100000"), "STATUS:CANCELLED"),
    ]);
    expect(times(text)).toEqual({ "2026-08-03": [[540, 600]], "2026-08-11": [[840, 900]], "2026-08-24": [[540, 600]] });
  });
});

describe("calendars of many years", () => {
  const window = ["2026-11-30" as CalendarDate, "2027-01-10" as CalendarDate] as const;
  const event = (i: number, lines: string) => `BEGIN:VEVENT\r\nUID:${i}\r\n${lines}\r\nEND:VEVENT\r\n`;

  it("goes through thousands of past events without stalling the club", () => {
    let ics = "";
    for (let i = 0; i < 5000; i++) ics += event(i, `DTSTART;TZID=Europe/Paris:20${10 + (i % 15)}0${1 + (i % 9)}15T090000\r\nDTEND;TZID=Europe/Paris:20${10 + (i % 15)}0${1 + (i % 9)}15T100000`);
    ics += event(5000, "DTSTART;TZID=Europe/Paris:20261210T090000\r\nDTEND;TZID=Europe/Paris:20261210T100000");
    const start = performance.now();
    expect([...parseBusyTimes(ics, ...window).keys()]).toEqual(["2026-12-10"]);
    expect(performance.now() - start).toBeLessThan(1000); // some 30 ms; it was 1 800, and 500 MB
  });

  it("an old rule keeps its rhythm: every other week since 2015, and COUNT from its first time", () => {
    const every2 = parseBusyTimes(event(1, "DTSTART;TZID=Europe/Paris:20150105T090000\r\nDTEND;TZID=Europe/Paris:20150105T100000\r\nRRULE:FREQ=WEEKLY;INTERVAL=2"), ...window);
    expect([...every2.keys()]).toEqual(["2026-12-07", "2026-12-21", "2027-01-04"]);
    expect(parseBusyTimes(event(1, "DTSTART:20150105T090000Z\r\nDTEND:20150105T100000Z\r\nRRULE:FREQ=DAILY;COUNT=10"), ...window).size).toBe(0);
  });

  it("reads Outlook's own zone names as the club's zone", () => {
    const busy = parseBusyTimes(event(1, "DTSTART;TZID=Romance Standard Time:20261210T090000\r\nDTEND;TZID=Romance Standard Time:20261210T100000"), ...window);
    expect(busy.get("2026-12-10" as CalendarDate)).toEqual([[540, 600]]);
  });
});
