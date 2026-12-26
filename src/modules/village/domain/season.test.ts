import { expect, it } from "vitest";
import { seasonOf } from "./season";

it("follows the club's décor, then the time of year", () => {
  expect(seasonOf("noel", "2026-12-24")).toBe("noel");
  expect(seasonOf("noel", "2026-12-31")).toBe("nye");
  expect(seasonOf("noel", "2027-01-01")).toBe("nye");
  expect(seasonOf("noel", "2027-01-03")).toBe("noel");
  expect(seasonOf("halloween", "2026-10-31")).toBe("hall");
  expect(seasonOf(null, "2027-02-10")).toBe("janv");
  expect(seasonOf(null, "2027-07-10")).toBe("ete");
});
