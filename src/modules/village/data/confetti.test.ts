import { expect, test } from "vitest";
import { confettiSince, throwConfetti } from "./confetti";

test("les confettis lancés depuis un téléphone sont vus une fois par chacun, sans rafale", () => {
  const { n } = confettiSince(0);
  throwConfetti("a", 1000);
  throwConfetti("a", 1100); // too soon
  throwConfetti("b", 1200);
  expect(confettiSince(n)).toEqual({ n: n + 2, by: ["a", "b"] });
  expect(confettiSince(n + 2).by).toEqual([]);
  // The server has restarted: its count starts again below what the television had seen.
  expect(confettiSince(n + 99).by).toEqual(["a", "b"]);
});
