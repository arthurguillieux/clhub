import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { listen } from "@/core/presence/ears";
import { spotFrom, type Spot } from "../domain/spot";
import { chat, chatSince, reface, unsay } from "./chat";
import { faceOf, faceUrl, keepFace } from "./faces";
import { holdsLine, isInVillage, keyFor, LINGERS_MS, moveTo, showSpot, spotsFor } from "./spots";
import { speak } from "./voices";

const at = (s: string, x = 1): Spot => ({ s, x, y: 2, a: 0, up: 0, pose: null });
const heard: Record<string, [string, unknown][]> = {};
const stops: (() => void)[] = [];
const open = (id: string, village = true, shown = true) => {
  heard[id] = [];
  const key = keyFor(id, shown);
  stops.push(listen(id, (e, d) => void heard[id]!.push([e, d]), village));
  const hangUp = holdsLine(key);
  stops.push(hangUp);
  return { key, hangUp };
};
beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  stops.splice(0).forEach((s) => s());
  vi.advanceTimersByTime(LINGERS_MS * 2);
  for (const id of ["lea", "sam", "nour"]) showSpot(id, true);
  vi.useRealTimers();
});

it("only believes what makes sense", () => {
  expect(spotFrom({ ...at("agora"), pose: "sit" })).toEqual({ ...at("agora"), pose: "sit" });
  expect(spotFrom({ ...at("musee:dessins:2"), pose: "nothing" })!.pose).toBeNull();
  expect(spotFrom({ ...at("agora"), pose: "sit", how: "lie" })).toEqual({ ...at("agora"), pose: "sit", how: "lie" });
  // The skates and the sword, with the last gesture made with them, and no other.
  expect(spotFrom({ ...at("village"), gear: "patins", act: { k: "saut", n: 4, x: 1 } })).toEqual({ ...at("village"), gear: "patins", act: { k: "saut", n: 4 } });
  expect(spotFrom({ ...at("bois"), gear: "epee", act: { k: "saut", n: 4 } })).toEqual({ ...at("bois"), gear: "epee" });
  expect(spotFrom({ ...at("bois"), gear: "toString", act: { k: "coup", n: 4 } })).toEqual(at("bois"));
  expect(spotFrom({ ...at("agora"), pose: "sit", how: "toString" })).toEqual({ ...at("agora"), pose: "sit" });
  // Among the books one climbs higher than anywhere else, and one sits at the organ.
  for (const one of [{ ...at("livres"), up: 18, pose: "sit" as const, how: "orgue" }, { ...at("livres:dedale"), up: -240 }]) expect(spotFrom(one)).toEqual(one);
  for (const v of [{ ...at("agora"), up: 240 }, { ...at("livres"), up: 5000 }, at("livres:cave")]) expect(spotFrom(v)).toBeNull();
  for (const v of [null, {}, at("band"), at("home:chez-moi"), { ...at("agora"), x: "1" }, { ...at("agora"), x: 1e9 }, { ...at("agora"), y: NaN }]) expect(spotFrom(v)).toBeNull();
});

it("tells the steps to those who see them, and the doors to the whole village", () => {
  const [lea, sam, nour] = [open("lea"), open("sam"), open("nour")];
  expect(moveTo(lea.key, at("agora"))).toBe("new");
  expect(moveTo(sam.key, at("agora"))).toBe("new");
  moveTo(nour.key, at("village"));
  for (const id in heard) heard[id] = [];
  expect(moveTo(lea.key, at("agora", 5))).toBe("here");
  expect(heard.sam).toEqual([["spot", { id: "lea", spot: at("agora", 5) }]]);
  expect([heard.lea, heard.nour]).toEqual([[], []]);
  moveTo(lea.key, at("village"));
  expect(heard.nour).toEqual([["spot", { id: "lea", spot: at("village") }]]);
  expect(Object.keys(spotsFor("sam")).sort()).toEqual(["lea", "nour"]);
  moveTo(lea.key, null);
  expect(heard.sam!.at(-1)).toEqual(["spot", { id: "lea", spot: null }]);
  expect(moveTo("0".repeat(24), at("agora"))).toBe("unknown");
});

it("never shows whoever chose not to be, who still sees the others", () => {
  const [lea, sam] = [open("lea"), open("sam", true, false)];
  moveTo(lea.key, at("agora"));
  moveTo(sam.key, at("agora"));
  expect(heard.lea).toEqual([]);
  expect(spotsFor("lea")).toEqual({});
  moveTo(lea.key, at("agora", 3));
  expect(heard.sam!.at(-1)![1]).toEqual({ id: "lea", spot: at("agora", 3) });
  showSpot("sam", true);
  expect(heard.lea!.at(-1)).toEqual(["spot", { id: "sam", spot: at("agora") }]);
  showSpot("sam", false);
  expect(heard.lea!.at(-1)).toEqual(["spot", { id: "sam", spot: null }]);
});

it("keeps a closed page's villager for a while, unless it comes back", () => {
  const [lea, sam] = [open("lea"), open("sam")];
  moveTo(lea.key, at("agora"));
  moveTo(sam.key, at("agora"));
  lea.hangUp();
  vi.advanceTimersByTime(LINGERS_MS / 2);
  expect(spotsFor("sam").lea).toBeDefined();
  const back = holdsLine(lea.key);
  stops.push(back);
  vi.advanceTimersByTime(LINGERS_MS * 2);
  expect(spotsFor("sam").lea).toBeDefined();
  back();
  vi.advanceTimersByTime(LINGERS_MS + 2000);
  expect(spotsFor("sam").lea).toBeUndefined();
  expect(heard.sam!.at(-1)).toEqual(["spot", { id: "lea", spot: null }]);
});

it("passes what is said on at once: to all, or to the one it is for", () => {
  const [lea, sam] = [open("lea"), open("sam")];
  open("nour");
  moveTo(lea.key, at("agora"));
  moveTo(sam.key, at("village"));
  expect([isInVillage("sam"), isInVillage("nour")]).toEqual([true, false]);
  for (const id in heard) heard[id] = [];
  speak("lea", "Une surprise", "sam");
  expect(heard.sam!.map(([e]) => e)).toEqual(["voices"]);
  expect(heard.nour).toEqual([]);
  const start = Date.now();
  expect(faceUrl("lea")).toBeNull();
  for (const bad of [null, "data:image/svg+xml;base64,PHN2Zz4=", "data:image/png;base64,PHN2Zz4=", "https://ailleurs.test/a.png"]) keepFace("lea", bad);
  expect(faceUrl("lea")).toBeNull();
  keepFace("lea", "data:image/png;base64,iVBORw0KGgo=");
  expect(faceOf("lea")).toHaveLength(8);
  const line = chat("lea", "Léa", "  Qui joue\n ce soir ? ", faceUrl("lea"))!;
  expect(line.face).toMatch(/^\/api\/village\/visage\/lea\?v=\w{10}$/);
  expect(line.text).toBe("Qui joue ce soir ?");
  for (const id of ["lea", "sam", "nour"]) expect(heard[id]!.at(-1)).toEqual(["line", line]);
  expect(chatSince(start)).toEqual([line]);
  expect(chatSince(start + 1)).toEqual([]);
  reface("sam", "/visage-de-sam");
  expect(heard.nour!.at(-1)).toEqual(["line", line]);
  reface("lea", "/autre-visage");
  expect(heard.nour!.at(-1)).toEqual(["face", { by: "lea", face: "/autre-visage" }]);
  expect(chatSince(start)).toEqual([{ ...line, face: "/autre-visage" }]);
  expect(unsay("sam", line.id)).toBe(false);
  expect(unsay("lea", line.id)).toBe(true);
  expect(heard.nour!.at(-1)).toEqual(["unsaid", line.id]);
  expect(chatSince(start)).toEqual([]);
  speak("lea", "");
});
