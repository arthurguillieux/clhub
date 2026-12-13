import { describe, expect, it } from "vitest";
import { follow, type Standing } from "./follow";

const g = (id: string, more: Partial<Standing> = {}): Standing => ({ id, answer: "yes", confirmed: false, brings: false, nothing: false, sleeps: false, ...more });

describe("follow", () => {
  it("counts those not coming for the answer only", () => {
    const res = follow([g("a", { confirmed: true, nothing: true }), g("b", { answer: "no" }), g("c", { answer: "pending" }), g("d", { brings: true })], ["bring", "sleep"]);
    expect(res.map((f) => [f.step, f.total, f.missing])).toEqual([
      ["answer", 4, ["c"]],
      ["meals", 2, ["d"]],
      ["bring", 2, []],
      ["sleep", 2, ["a", "d"]],
    ]);
  });
  it("leaves out the steps whose module is off", () => {
    expect(follow([g("a")], []).map((f) => f.step)).toEqual(["answer", "meals"]);
  });
});
