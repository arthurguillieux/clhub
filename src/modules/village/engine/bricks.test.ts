import { expect, it, vi } from "vitest";
import * as T from "three";

// The drawings only need a page to paint their textures on: this one paints nothing.
const paint: unknown = new Proxy(() => paint, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === Symbol.toPrimitive ? () => 0 : paint), set: () => true, apply: () => paint });
vi.stubGlobal("Path2D", class {});
vi.stubGlobal("document", { createElement: () => ({ getContext: () => paint, style: {}, width: 1, height: 1 }) });
vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));

it("frees what has gone to the graphics card, but never the sheet every decal lies on", async () => {
  const { DG, handOver } = await import("./bricks");
  const own = new T.BoxGeometry(1, 1, 1);
  const G = new T.Group().add(new T.Mesh(own), new T.Mesh(DG));
  // Drawn twice: what is shared must still be there the second time.
  handOver(G);
  for (const g of [own, DG]) for (const a of Object.values(g.attributes)) (a as T.BufferAttribute).onUploadCallback();
  expect(own.attributes.position!.array).toBeNull();
  expect(() => handOver(new T.Group().add(new T.Mesh(DG)))).not.toThrow();
  expect(DG.attributes.position!.array).toHaveLength(12);
});
