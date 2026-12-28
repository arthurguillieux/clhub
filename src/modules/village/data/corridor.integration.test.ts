/** Integration test — needs a live Postgres with migrations applied (DATABASE_URL). The last frame, what is suggested, and what waits under the veils. */
import { randomUUID } from "node:crypto";
import { eq, inArray, like } from "drizzle-orm";
import sharp from "sharp";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/core/db/client";
import { clubSetting, marchPicture, member, notification, user } from "@/core/db/schema";
import { SEKHMET } from "../domain/look";
import { YEAR } from "../domain/pictures";
import { corridorFor, corridorPicture, hangWoman, paintUnder, putUnder, suggest, takeDownWoman, takeFromUnder, tellOfMarch, unsuggest } from "./corridor";
import type { Visitor } from "./museum";

const { who, chooses } = vi.hoisted(() => ({ who: { women: [] as string[] }, chooses: { id: "" } }));
vi.mock("./women", () => ({ women: async () => who.women }));
vi.mock("./founders", () => ({ founders: async () => [{ id: chooses.id, seat: 0, totem: SEKHMET, motto: null }] }));
vi.mock("./access", () => ({ hearsOfIt: async () => true }));

const names = ["Léa", "Inès", "Sam"];
const users = names.map(() => randomUUID());
let lea: Visitor, ines: Visitor, sam: Visitor;
let photo: Buffer;
const before = `${YEAR}-02-25`,
  after = `${YEAR}-03-08`;
let kept: (typeof marchPicture.$inferSelect)[] = [];
beforeAll(async () => {
  kept = await db.select().from(marchPicture).where(eq(marchPicture.year, YEAR));
  await db.delete(marchPicture).where(eq(marchPicture.year, YEAR));
  await db.insert(user).values(users.map((id, i) => ({ id, email: `couloir-${id}@example.com`, name: names[i]!, emailVerified: true })));
  const rows = await db.insert(member).values(users.map((userId) => ({ userId }))).returning();
  [lea, ines, sam] = users.map((u, i) => ({ id: rows.find((r) => r.userId === u)!.id, name: names[i]!, admin: false })) as [Visitor, Visitor, Visitor];
  who.women = [lea.id, ines.id];
  chooses.id = lea.id;
  photo = await sharp({ create: { width: 300, height: 200, channels: 3, background: "#a060c0" } }).jpeg().toBuffer();
});
afterAll(async () => {
  await db.delete(clubSetting).where(like(clubSetting.key, `village_march_%_${YEAR}`));
  await db.delete(marchPicture).where(eq(marchPicture.year, YEAR));
  if (kept.length) await db.insert(marchPicture).values(kept);
  await db.delete(user).where(inArray(user.id, users));
});
const mine = async (me: Visitor, day = before) => {
  const c = await corridorFor(me, day);
  return { ...c, portraits: c.portraits.filter((p) => names.includes(p.by)) };
};

it("hangs one portrait each, for the women of the club; it is corrected and taken down", async () => {
  expect(await hangWoman(sam, "Rose", "", photo)).toBe("no");
  expect(await hangWoman(ines, " ", "", photo)).toBe("name");
  expect(await hangWoman(ines, "Rose", "", null)).toBe("photo");
  expect(await hangWoman(ines, " Rose ", "Ma tante,\n qui répare tout.", photo)).toBe("ok");
  const [first] = (await mine(sam)).portraits;
  expect(first).toMatchObject({ name: "Rose", words: "Ma tante, qui répare tout.", by: "Inès", mine: false, removable: false });
  expect((await sharp((await corridorPicture(sam, first!.id, false))!).metadata()).height).toBe(1280);
  // Other words keep the photo; another photo has another address.
  expect(await hangWoman(ines, "Rosa", "", null)).toBe("ok");
  expect((await mine(ines)).portraits).toMatchObject([{ id: first!.id, name: "Rosa", mine: true, removable: true }]);
  await hangWoman(ines, "Rosa", "", photo);
  const [second] = (await mine(ines)).portraits;
  expect(second!.id).not.toBe(first!.id);
  expect(await corridorPicture(ines, first!.id, true)).toBeNull();
  expect(await takeDownWoman(sam, second!.id)).toBe(false);
  expect(await takeDownWoman(lea, second!.id)).toBe(true);
  expect((await mine(ines)).portraits).toEqual([]);
});

it("keeps what is suggested between who wrote it and who chooses", async () => {
  const m = { name: "La grève", when: "1975", text: "Un jour sans elles." };
  expect(await suggest(sam, m, undefined, before)).toBe("no");
  for (let i = 0; i < 3; i++) expect(await suggest(ines, m, undefined, before)).toBe("ok");
  expect(await suggest(ines, m, undefined, before)).toBe("full");
  const own = (await mine(ines)).ideas;
  expect(own).toHaveLength(3);
  expect(await suggest(lea, { name: "Autre" }, own[0]!.id, before)).toBe("no");
  expect(await suggest(ines, { ...m, name: "La grande grève" }, own[0]!.id, before)).toBe("ok");
  expect(await suggest(ines, m, own[0]!.id, after)).toBe("no");
  expect(await unsuggest(lea, own[1]!.id)).toBe(false);
  expect(await unsuggest(ines, own[1]!.id)).toBe(true);
  expect((await mine(lea)).ideas.filter((i) => i.by === "Inès").map((i) => i.name)).toEqual(["La grande grève", "La grève"]);
  expect((await mine(sam)).ideas).toEqual([]);
});

it("shows what is under a veil to who chose it, and to all on the day", async () => {
  const m = { name: "La grève", when: "1975", text: "Un jour sans elles." };
  expect(await putUnder(ines, 1, m, false)).toBe(false);
  expect(await putUnder(lea, 3, m, false)).toBe(false);
  expect(await paintUnder(lea, 1, photo)).toBe(false);
  expect(await putUnder(lea, 1, m, false)).toBe(true);
  // Without a picture, the veil stays.
  expect((await mine(sam, after)).unveiled).toEqual([null, null]);
  expect(await paintUnder(ines, 1, photo)).toBe(false);
  expect(await paintUnder(lea, 1, photo)).toBe(true);
  expect(await putUnder(lea, 1, { ...m, text: "Tout s'arrête." }, true)).toBe(true);
  const [under] = (await mine(lea)).under,
    id = under!.src!.split("/").at(-1)!;
  expect(under).toMatchObject({ name: "La grève", text: "Tout s'arrête." });
  expect(await mine(ines)).toMatchObject({ under: [null, null], unveiled: [null, null] });
  expect(await corridorPicture(ines, id, false, before)).toBeNull();
  expect(await corridorPicture(lea, id, false, before)).not.toBeNull();
  expect((await mine(sam, after)).unveiled).toMatchObject([{ id: "voile-1", src: under!.src }, null]);
  expect(await corridorPicture(sam, id, false, after)).not.toBeNull();
  // Another moment does not keep the picture of the first.
  await putUnder(lea, 1, { name: "Une autre" }, false);
  expect((await mine(lea)).under[0]!.src).toBeNull();
  expect(await takeFromUnder(lea, 1)).toBe(true);
  expect((await mine(lea)).under).toEqual([null, null]);
});

it("asks the women once, then reminds who chooses", async () => {
  const at = (day: string) => new Date(`${YEAR}-${day}T10:30:00+01:00`);
  expect(await tellOfMarch(at("02-19"))).toBeNull();
  expect(await tellOfMarch(at("02-20"))).toBe(2);
  expect(await tellOfMarch(at("02-20"))).toBeNull();
  expect(await tellOfMarch(at("03-01"))).toBe(1);
  const told = await db.select().from(notification).where(inArray(notification.memberId, [lea.id, ines.id, sam.id]));
  expect(told.map((n) => [n.memberId === lea.id ? "Léa" : "Inès", n.kind]).sort()).toEqual([["Inès", "village.moment"], ["Léa", "village.choose"], ["Léa", "village.moment"]]);
});
