import { describe, expect, it } from "vitest";
import { dot, faceText, faceValue, freshLabels, length, restingLayout, rotate, simulate, solid, sub, topOf, withTop, type Shape } from "./dice3d";

const SHAPES: Shape[] = ["d4", "d6", "d8", "d10", "d12", "d20"];
const FACES: Record<Shape, number> = { d4: 4, d6: 6, d8: 8, d10: 10, d12: 12, d20: 20 };
const CORNERS: Record<Shape, number> = { d4: 3, d6: 4, d8: 3, d10: 4, d12: 5, d20: 3 };
const TRAY = { w: 12, h: 7.5 };

describe("the solids", () => {
  it.each(SHAPES)("%s has the right faces, flat, facing out, in opposite pairs", (shape) => {
    const s = solid(shape);
    expect(s.faces).toHaveLength(FACES[shape]);
    for (const f of s.faces) {
      expect(f.idx).toHaveLength(CORNERS[shape]);
      expect(dot(f.normal, f.center)).toBeGreaterThan(0);
      // Every corner of a face lies in its plane.
      for (const i of f.idx) expect(Math.abs(dot(sub(s.vertices[i]!, f.center), f.normal))).toBeLessThan(1e-9);
      expect(Math.abs(dot(f.up, f.normal))).toBeLessThan(1e-9);
      expect(f.inradius).toBeGreaterThan(0.1);
      if (shape !== "d4") expect(dot(f.normal, s.faces[f.opposite]!.normal)).toBeCloseTo(-1, 9);
    }
    // Convex: every corner is behind every face.
    for (const f of s.faces) for (const v of s.vertices) expect(dot(sub(v, f.center), f.normal)).toBeLessThan(1e-9);
  });

  it.each(SHAPES)("%s numbers: each once, opposite faces adding up", (shape) => {
    const labels = freshLabels(shape);
    const n = shape === "d4" ? 4 : FACES[shape];
    expect([...labels].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => (shape === "d10" ? i : i + 1)));
    if (shape !== "d4") {
      const s = solid(shape);
      const sum = shape === "d10" ? 9 : n + 1;
      s.faces.forEach((f, i) => expect(labels[i]! + labels[f.opposite]!).toBe(sum));
    }
  });
});

describe("the result", () => {
  it.each(SHAPES)("%s: any face can be made to carry any number, opposite faces still adding up", (shape) => {
    const s = solid(shape);
    const labels = freshLabels(shape);
    const count = shape === "d4" ? 4 : s.faces.length;
    for (let top = 0; top < count; top++)
      for (const value of labels) {
        const out = withTop(shape, labels, top, value);
        expect(out[top]).toBe(value);
        expect([...out].sort((a, b) => a - b)).toEqual([...labels].sort((a, b) => a - b));
        if (shape !== "d4") s.faces.forEach((f, i) => expect(out[i]! + out[f.opposite]!).toBe(labels[0]! + labels[s.faces[0]!.opposite]!));
      }
  });

  it("reads a d10 and the d100 like the real ones", () => {
    expect(faceValue("d10", 0)).toBe(10);
    expect(faceValue("d10", 7)).toBe(7);
    expect(faceValue("d10-tens", 4)).toBe(40);
    expect(faceText("d10-tens", 0)).toBe("00");
    expect(faceText("d10-tens", 3)).toBe("30");
    expect(faceText("d10-units", 0)).toBe("0");
  });
});

describe("the throw", () => {
  it.each(SHAPES)("%s × 6: every die ends still, flat, inside the tray, apart from the others", (shape) => {
    for (let seed = 1; seed <= 12; seed++) {
      const shapes = Array<Shape>(6).fill(shape);
      const t = simulate(shapes, TRAY, seed * 7919);
      const end = t.frames[t.frames.length - 1]!;
      expect(t.frames.length).toBeLessThan(6 * 60 + 10);
      end.forEach((d, i) => {
        const s = solid(shape);
        const world = s.vertices.map((v) => rotate(d.q, v));
        const low = Math.min(...world.map((v) => v[2] + d.p[2]));
        expect(low).toBeCloseTo(0, 6);
        // Flat: a whole face on the felt.
        const bottom = s.faces.some((f) => rotate(d.q, f.normal)[2] < -0.99999);
        expect(bottom).toBe(true);
        expect(Math.abs(d.p[0])).toBeLessThan(TRAY.w / 2);
        expect(Math.abs(d.p[1])).toBeLessThan(TRAY.h / 2);
        expect(t.tops[i]).toBe(topOf(shape, d.q));
        // Never one inside the other: their inner balls stay apart.
        const inner = Math.min(...s.faces.map((f) => length(f.center)));
        for (let j = i + 1; j < end.length; j++) expect(length(sub(end[j]!.p, d.p))).toBeGreaterThan(inner * 2);
      });
    }
  });

  it("takes about as long as a real throw", () => {
    const lengths = Array.from({ length: 20 }, (_, k) => simulate(["d20", "d20", "d6"], TRAY, 101 + k).frames.length / 60);
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    expect(mean).toBeGreaterThan(1);
    expect(mean).toBeLessThan(4);
  });

  it("is the same throw for the same seed", () => {
    expect(simulate(["d12", "d8"], TRAY, 42)).toEqual(simulate(["d12", "d8"], TRAY, 42));
  });

  it("lays the dice flat and apart before the first throw", () => {
    const layout = restingLayout(Array<Shape>(16).fill("d10"), TRAY, 3);
    for (const d of layout) {
      expect(solid("d10").faces.some((f) => rotate(d.q, f.normal)[2] < -0.99999)).toBe(true);
      expect(Math.abs(d.p[0])).toBeLessThan(TRAY.w / 2);
      expect(Math.abs(d.p[1])).toBeLessThan(TRAY.h / 2);
    }
  });
});
