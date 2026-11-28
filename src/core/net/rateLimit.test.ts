import { describe, expect, it } from "vitest";
import { allow } from "./rateLimit";

describe("allow", () => {
  it("lets `limit` acts through in the window, then refuses until the oldest one leaves it", () => {
    const k = `t-${Math.random()}`;
    expect(allow(k, 2, 1000, 0)).toBe(true);
    expect(allow(k, 2, 1000, 10)).toBe(true);
    expect(allow(k, 2, 1000, 20)).toBe(false);
    expect(allow(k, 2, 1000, 1001)).toBe(true);
  });

  it("counts each key apart", () => {
    const a = `a-${Math.random()}`;
    const b = `b-${Math.random()}`;
    expect(allow(a, 1, 1000, 0)).toBe(true);
    expect(allow(a, 1, 1000, 1)).toBe(false);
    expect(allow(b, 1, 1000, 1)).toBe(true);
  });
});
