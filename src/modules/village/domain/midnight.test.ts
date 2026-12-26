import { expect, test } from "vitest";
import { isParty, isTimeToTell, momentOf, newYearNear } from "./midnight";

const at = (iso: string) => Date.parse(iso);

test("minuit est celui de Paris, avant comme après", () => {
  const zero = at("2027-01-01T00:00:00+01:00");
  for (const now of ["2026-12-26T21:00:00+01:00", "2026-12-31T23:59:59+01:00", "2027-01-01T00:20:00+01:00"]) expect(newYearNear(at(now))).toEqual({ at: zero, year: 2027 });
  expect(newYearNear(at("2027-12-31T23:30:00+01:00")).year).toBe(2028);
});

test("la fête va de 23 h 30 à 0 h 30, et l'invitation part à 23 h 30, une seule fois possible", () => {
  const left = (iso: string) => newYearNear(at(iso)).at - at(iso);
  expect(isParty(left("2026-12-31T23:29:59+01:00"))).toBe(false);
  expect(isParty(left("2026-12-31T23:30:00+01:00"))).toBe(true);
  expect(isParty(left("2027-01-01T00:29:00+01:00"))).toBe(true);
  expect(isParty(left("2027-01-01T00:30:00+01:00"))).toBe(false);
  expect(isParty(left("2026-07-14T23:45:00+02:00"))).toBe(false);
  expect(isTimeToTell(left("2026-12-31T23:29:30+01:00"))).toBe(false);
  expect(isTimeToTell(left("2026-12-31T23:30:10+01:00"))).toBe(true);
  expect(isTimeToTell(left("2026-12-31T23:50:00+01:00"))).toBe(false);
});

test("l'horloge : minutes, puis secondes, puis dix chiffres géants", () => {
  expect(momentOf(29 * 60_000 + 5_000)).toEqual({ phase: "before", text: "29:05" });
  expect(momentOf(3 * 3_600_000 + 61_000).text).toBe("3:01:01"); // the television, put on early in the evening
  expect(momentOf(60_000)).toEqual({ phase: "minute", text: "60" });
  expect(momentOf(10_001)).toEqual({ phase: "minute", text: "11" });
  expect(momentOf(10_000)).toEqual({ phase: "ten", text: "10" });
  expect(momentOf(1)).toEqual({ phase: "ten", text: "1" });
  expect(momentOf(0).phase).toBe("new");
});
