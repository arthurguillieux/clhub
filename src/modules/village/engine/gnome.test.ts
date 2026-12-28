import { describe, expect, it, vi } from "vitest";
import * as T from "three";
import { FIRST_GNOME, gnomeHeight, PARTS, choicesOfPart, writeGnome, type GnomeLook } from "../domain/gnomes";

// The drawing only needs a page to paint its textures on: this one paints nothing (as in heights.test.ts).
const paint: unknown = new Proxy(() => paint, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === Symbol.toPrimitive ? () => 0 : paint), set: () => true, apply: () => paint });
vi.stubGlobal("Path2D", class {});
vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
vi.stubGlobal("document", { createElement: () => ({ getContext: () => paint, style: {}, width: 1, height: 1 }) });

describe("the drawing of a garden gnome", () => {
  it("is as high as the rules say, stands on the ground and keeps to its cell", async () => {
    const { Batch } = await import("./bricks");
    const { gnome } = await import("./gnome");
    const count = (k: string) => choicesOfPart(PARTS.find((p) => p.k === k)!);
    const all: Partial<GnomeLook>[] = [];
    for (let pose = 0; pose < count("pose"); pose++) {
      for (let hat = 0; hat < count("hat"); hat++) all.push({ pose, hat });
      for (let held = 0; held < count("held"); held++) all.push({ pose, held, hat: 5 });
    }
    for (let base = 0; base < count("base"); base++) all.push({ base, size: 2 });
    const wrong: unknown[] = [];
    for (const over of all) {
      const code = writeGnome({ ...FIRST_GNOME, base: 0, size: 2, ...over });
      const b = new Batch() as { group(): T.Group };
      gnome(b as never, code);
      const g = b.group();
      g.updateMatrixWorld(true);
      const box = new T.Box3();
      g.traverse((o) => {
        const m = o as T.Mesh;
        if (m.isMesh) box.expandByObject(m);
      });
      const wide = Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z);
      if (Math.abs(box.max.y - gnomeHeight(code)) > 0.07 || box.min.y < -0.11 || wide > 0.95) wrong.push({ ...over, drawn: +box.max.y.toFixed(2), said: +gnomeHeight(code).toFixed(2), low: +box.min.y.toFixed(2), wide: +wide.toFixed(2) });
    }
    expect(wrong.map((w) => JSON.stringify(w)).join("\n")).toBe("");
  });
});
