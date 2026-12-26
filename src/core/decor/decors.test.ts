import { describe, expect, it } from "vitest";
import { decorOn, parseMode } from "./decors";

describe("decorOn", () => {
  it("follows the calendar, over the new year too", () => {
    expect(decorOn("auto", "2026-11-30")).toBeNull();
    expect(decorOn("auto", "2026-12-01")).toBe("noel");
    expect(decorOn("auto", "2027-01-01")).toBe("noel");
    expect(decorOn("auto", "2027-01-02")).toBeNull();
    expect(decorOn("auto", "2027-09-30")).toBeNull();
    expect(decorOn("auto", "2027-10-01")).toBe("halloween");
    expect(decorOn("auto", "2027-11-02")).toBe("halloween");
    expect(decorOn("auto", "2027-11-03")).toBeNull();
  });
  it("does as the admins say, whatever the date", () => {
    expect(decorOn("halloween", "2026-12-25")).toBe("halloween");
    expect(decorOn("none", "2026-12-25")).toBeNull();
  });
  it("reads an unknown choice as the calendar", () => {
    expect(parseMode("paques")).toBe("auto");
    expect(parseMode(undefined)).toBe("auto");
    expect(parseMode("none")).toBe("none");
  });
});
