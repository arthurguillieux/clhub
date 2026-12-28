import { expect, it, vi } from "vitest";
import { furniture } from "../domain/catalog";
import { HOWS } from "../domain/spot";

const paint: unknown = new Proxy(() => paint, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === Symbol.toPrimitive ? () => 0 : paint), set: () => true });
vi.stubGlobal("Path2D", class {});
vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
vi.stubGlobal("document", { createElement: () => ({ getContext: () => paint, style: {}, width: 1, height: 1 }) });

it("only plays with furniture there is, in ways the other pages know", async () => {
  const { ANTICS } = await import("./antics");
  for (const [k, list] of Object.entries(ANTICS as unknown as Record<string, { n: string; pose: string; lines: unknown }[]>)) {
    expect(furniture(k), k).toBeDefined();
    // Those open something: a touch is already taken.
    expect(furniture(k)!.use, k).toBeFalsy();
    for (const { n, pose, lines } of list) {
      expect(n && lines, k).toBeTruthy();
      expect(["sit", "hands", "warm", "read", "look", ...Object.keys(HOWS)], k).toContain(pose);
    }
  }
}, 30_000);
