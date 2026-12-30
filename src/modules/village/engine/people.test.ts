import { beforeAll, expect, it, vi } from "vitest";
import * as T from "three";
import { CAPUCHIN, diceOf, PLAIN_LOOK, randomLook, SEKHMET, type Look } from "../domain/look";

// The drawings only need a page to paint their textures on: this one paints nothing.
const paint: unknown = new Proxy(() => paint, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === Symbol.toPrimitive ? () => 0 : paint), set: () => true, apply: () => paint });
vi.stubGlobal("Path2D", class {});
vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
vi.stubGlobal("document", { createElement: () => ({ getContext: () => paint, style: {}, width: 1, height: 1, setAttribute() {}, remove() {} }) });

let villager: (look: Look) => T.Group;
beforeAll(async () => {
  ({ villager } = (await import("./people")) as unknown as { villager: typeof villager });
});

/** The sword, the armours, the portraits, skating and dancing all move these: one missing, and the village stops for its owner. */
it("gives every villager, whatever they look like, the parts that move", () => {
  const looks: Look[] = Array.from({ length: CAPUCHIN + 1 }, (_, es) => ({ ...randomLook(diceOf(es + 1)), es }));
  for (const sm of [0, 1, 2, 3]) looks.push({ ...PLAIN_LOOK, es: SEKHMET, sm });
  for (const v of [0, 1, 2]) looks.push({ ...PLAIN_LOOK, es: CAPUCHIN, cv: v % 2, cw: v, cy: v, ch: v, cm: v });
  for (const look of looks) {
    const { I, L, A, torso, head, eye } = villager(look).userData as Record<string, T.Object3D & T.Object3D[] & number[]>;
    for (const part of [I, torso, head, ...L!, ...A!]) expect(part, JSON.stringify(look)).toBeInstanceOf(T.Object3D);
    expect([L!.length, A!.length, eye!.length], JSON.stringify(look)).toEqual([2, 2, 3]);
  }
});

/** Taken, swung, put away on leaving: whoever holds it, in the version of three we have. */
it("lets every villager take the sword, swing it and leave with it", async () => {
  const { armed, justTaken, leaveSword, press, swing, swordArm, takeSword, takingLife, takingSword } = await import("./fencing");
  const { world } = (await import("./state")) as unknown as { world: Record<string, unknown> };
  const wrong = vi.spyOn(console, "error").mockImplementation(() => {});
  const clock = vi.spyOn(performance, "now");
  let t = 10_000;
  const at = (ms: number) => clock.mockReturnValue((t += ms));
  for (const es of [0, 1, SEKHMET, CAPUCHIN]) {
    const me = { g: villager({ ...PLAIN_LOOK, es }), e: { parentElement: { append() {} } }, x: 9, y: 9, a: 0, path: null };
    const planted = new T.Object3D();
    planted.position.set(9.5, 0, 8);
    Object.assign(world, { me, scene: { t: "bois", n: 6, dead: false }, found: new Set(), stage: { planted, tufts: [] } });
    at(0);
    takeSword();
    let mine = false;
    for (let i = 0; i < 80; i++) {
      at(100);
      swordArm(me, false, t, 100);
      takingLife(t);
      if (!justTaken()) continue;
      (world.found as Set<string>).add("epee");
      mine = true;
    }
    expect([mine, takingSword(), armed()]).toEqual([true, false, true]);
    swing();
    for (let i = 0; i < 8; i++) {
      at(60);
      swordArm(me, false, t, 60);
    }
    expect(me.g.userData.gear).toBeDefined();
    // Kept down until it shines, then let go: all the way round, and what stands behind is mown too.
    const tufts = [[9, 10.5], [9, 7.5], [11, 9], [13, 9]].map(([x, y]) => ({ x, y, g: { visible: true } }));
    Object.assign(world.stage as object, { tufts });
    Object.assign(me, { x: 9, y: 9, a: 0 });
    press(true);
    for (let i = 0; i < 20; i++) {
      at(60);
      swordArm(me, false, t, 60);
    }
    expect(tufts.map((c) => c.g.visible)).toEqual([false, true, true, true]);
    press(false);
    for (let i = 0; i < 12; i++) {
      at(60);
      swordArm(me, false, t, 60);
    }
    expect(tufts.map((c) => c.g.visible)).toEqual([false, false, false, true]);
    leaveSword();
    expect(me.g.userData.gear).toBeUndefined();
  }
  expect(wrong).not.toHaveBeenCalled();
  clock.mockRestore();
  wrong.mockRestore();
}, 30_000);
