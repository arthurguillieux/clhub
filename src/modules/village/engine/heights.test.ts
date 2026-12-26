import { beforeAll, describe, expect, it, vi } from "vitest";
import * as T from "three";
import { FURNITURE, GARDEN, furniture, garden, type Piece } from "../domain/catalog";
import { heightOf } from "../domain/heights";
import { partsOf, shapeOf, yardFits, type House } from "../domain/house";
import { PLOT } from "../domain/lots";
import { overlaps } from "../domain/shape";

// The drawings only need a page to paint their textures on: this one paints nothing.
const paint: unknown = new Proxy(() => paint, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === Symbol.toPrimitive ? () => 0 : paint), set: () => true, apply: () => paint });
vi.stubGlobal("Path2D", class {});
vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
vi.stubGlobal("document", { createElement: () => ({ getContext: () => paint, style: {}, width: 1, height: 1 }) });

type Dot = [x: number, y: number, z: number];
/** Points all over what is solid in a drawing, its lights left aside. */
function dotsOf(g: T.Object3D): Dot[] {
  const out: Dot[] = [];
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    const m = o as T.Mesh;
    const mat = m.material as (T.Material & { blending?: number }) | undefined;
    const p = m.geometry?.attributes?.position as T.BufferAttribute | undefined;
    if (!m.isMesh || !p || mat?.blending === T.AdditiveBlending || (mat?.transparent && mat.opacity < 0.5)) return;
    const at = (i: number) => new T.Vector3().fromBufferAttribute(p, m.geometry.index ? m.geometry.index.getX(i) : i).applyMatrix4(m.matrixWorld);
    const n = m.geometry.index?.count ?? p.count;
    for (let i = 0; i < n; i += 3) {
      const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
      const steps = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c)) / 0.2));
      for (let u = 0; u <= steps; u++)
        for (let v = 0; v <= steps - u; v++) {
          const q = a.clone().addScaledVector(b.clone().sub(a), u / steps).addScaledVector(c.clone().sub(a), v / steps);
          out.push([q.x, q.z, q.y]);
        }
    }
  });
  return out;
}
const drawn = { in: new Map<string, Dot[]>(), out: new Map<string, Dot[]>() };
const NEAR = [-2, -1, 0, 1, 2].flatMap((x) => [-2, -1, 0, 1, 2].flatMap((y) => [-2, -1, 0, 1, 2].map((z) => [x, y, z])));
/** No two of them are alike. */
const GROWN = ["sapin", "arbre", "buisson"];
const named = Object.keys(FURNITURE).filter((k) => furniture(k)?.n);

beforeAll(async () => {
  const { pieceModel } = await import("./furniture");
  const { gardenModel } = await import("./yard");
  const { airOf } = await import("./sun");
  const o = { x: 0, y: 0, c: 0, r: 0 };
  for (const k of named) drawn.in.set(k, dotsOf(pieceModel({ k, ...o })));
  for (const k of Object.keys(GARDEN)) drawn.out.set(k, dotsOf(gardenModel({ k, ...o }, airOf("noel", 20))));
}, 60_000);

describe("what the rules know of the drawings", () => {
  it("each piece is as high as it is said to be", () => {
    for (const where of ["in", "out"] as const)
      for (const [k, dots] of drawn[where]) expect(Math.abs(Math.max(...dots.map((d) => d[2])) - heightOf(where, k)), `${where} ${k}`).toBeLessThan(GROWN.includes(k) ? 0.5 : 0.06);
  });
  it("nothing hangs lower than said between the feet", () => {
    const check = (k: string, p: Piece | undefined, dots: Dot[]) => {
      if (!p?.over) return;
      const low = dots.filter(([x, y, z]) => z < p.over! - 0.01 && !(p.feet ?? []).some(([a, b, w, d]) => x >= a - 0.05 && x <= a + w + 0.05 && y >= b - 0.05 && y <= b + d + 0.05));
      expect(low, k).toEqual([]);
    };
    for (const [k, dots] of drawn.in) check(k, furniture(k), dots);
    for (const [k, dots] of drawn.out) check(k, garden(k), dots);
  });

  /** Every pair of the garden, one over the other: refused only when their drawings really run into each other. */
  it("two things of the garden are only in each other's way when they would touch", () => {
    const gate: [number, number] = [8, PLOT - 1];
    const cube = 0.25;
    const boxes = new Map([...drawn.out].map(([k, dots]) => [k, [...new Set(dots.map((d) => d.map((v) => Math.floor(v / cube)).join()))].map((s) => s.split(",").map(Number) as Dot)]));
    const wrong: string[] = [];
    const id = (x: number, y: number, z: number) => (x + 50) * 1e4 + (y + 50) * 100 + z + 10;
    for (const [a, A] of boxes) {
      const set = new Set(A.map((c) => id(...c)));
      for (const [b, B] of boxes) {
        if (garden(a)!.flat || garden(b)!.flat) continue;
        // Side by side by their middles, moved along by a cell at a time.
        for (const dx of [0, 1, 2]) {
          const base = { rooms: [{ x: 0, y: 0, t: "salon", w: 0, f: 0 }], hx: 1, hy: 1, hr: 0, items: [], yard: [{ k: a, x: 9, y: 7, c: 0, r: 0 }] } as unknown as House;
          const o = { k: b, x: 9 + dx, y: 7, c: 0, r: 0 };
          const refused = !yardFits(o, base, gate);
          const run = B.some(([x, y, z]) => set.has(id(x + dx / cube, y, z)));
          const cover = overlaps(shapeOf(base.yard[0]!), shapeOf(o));
          // Closer than half a cell in every direction: near enough to be refused.
          const near = () => run || B.some(([x, y, z]) => NEAR.some(([i, j, k]) => set.has(id(x + dx / cube + i!, y + j!, z + k!))));
          if (refused && partsOf(o).length + partsOf(base.yard[0]!).length > 2 && !near()) wrong.push(`${a} / ${b} +${dx}: refused for nothing`);
          if (!refused && run && cover) wrong.push(`${a} / ${b} +${dx}: runs into it`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});
