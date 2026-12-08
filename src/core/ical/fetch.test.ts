import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { CalendarDate } from "@/core/date";

const safeFetch = vi.fn();
vi.mock("@/core/net/urlSafety", () => ({ safeFetch: (...a: unknown[]) => safeFetch(...a), readLimited: async (r: { text: string }) => Buffer.from(r.text) }));
const { fetchBusySlots } = await import("./fetch");

const ics = (day: string) => ({ ok: true, text: `BEGIN:VEVENT\nUID:1\nDTSTART:${day}T080000Z\nDTEND:${day}T090000Z\nEND:VEVENT` });
const december = (url: string) => fetchBusySlots(url, "2026-11-30" as CalendarDate, "2027-01-10" as CalendarDate);
const january = (url: string) => fetchBusySlots(url, "2026-12-28" as CalendarDate, "2027-02-07" as CalendarDate);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-08T10:00:00Z"), toFake: ["Date"] });
  safeFetch.mockReset();
});
afterEach(() => vi.useRealTimers());
const later = (minutes: number) => vi.setSystemTime(Date.now() + minutes * 60_000);

it("reads a calendar once for every month, then again behind the page", async () => {
  safeFetch.mockResolvedValue(ics("20261210"));
  expect([...(await december("a"))!.keys()]).toEqual(["2026-12-10"]);
  await january("a");
  expect(safeFetch).toHaveBeenCalledTimes(1);

  later(11);
  safeFetch.mockResolvedValue(ics("20261211"));
  expect([...(await december("a"))!.keys()]).toEqual(["2026-12-10"]); // at once, with what is known
  await vi.waitFor(async () => expect([...(await december("a"))!.keys()]).toEqual(["2026-12-11"]));
  expect(safeFetch).toHaveBeenCalledTimes(2);

  // It stops answering: what it last said stays.
  later(11);
  safeFetch.mockResolvedValue(null);
  await december("a");
  await vi.waitFor(() => expect(safeFetch).toHaveBeenCalledTimes(3));
  expect([...(await december("a"))!.keys()]).toEqual(["2026-12-11"]);
});

it("an address that doesn't answer is only tried again after a while", async () => {
  safeFetch.mockResolvedValue(null);
  expect(await december("b")).toBeNull();
  expect(await december("b")).toBeNull();
  expect(safeFetch).toHaveBeenCalledTimes(1);
  later(3);
  safeFetch.mockResolvedValue(ics("20261210"));
  await december("b");
  await vi.waitFor(async () => expect(await december("b")).not.toBeNull());
});
