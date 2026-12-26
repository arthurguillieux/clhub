import { expect, it } from "vitest";
import { MOTTO_MAX, readFounders } from "./founders";

it("reads whose portraits hang in the founders' wing: each once, four at most", () => {
  const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
  expect(readFounders(null)).toEqual([]);
  expect(readFounders([{ id: "Lou" }, null, 3, { id: id(1) }, { id: id(1), motto: "Deux fois" }])).toEqual([{ id: id(1), motto: null }]);
  expect(readFounders([1, 2, 3, 4, 5].map((n) => ({ id: id(n), motto: " " })))).toHaveLength(4);
  expect(readFounders([{ id: id(2), motto: "x".repeat(200) }])[0]!.motto).toHaveLength(MOTTO_MAX);
});
