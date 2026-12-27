/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * What hangs in the museum belongs to who hung it; a word under it tells them; and nothing of the photograph's origin is kept.
 */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import sharp from "sharp";
import { afterAll, beforeAll, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { member, museumWork, notification, user } from "@/core/db/schema";
import { eraseWord, hang, picture, relabel, takeDown, wordsUnder, works, writeWord, type Visitor } from "./museum";

const users: string[] = [];
let lea: Visitor;
let sam: Visitor;
let boss: Visitor;
const label = { title: "  Notre   maison ", by: "Zoé, 5 ans", day: "2024-05-04", place: "" };

beforeAll(async () => {
  const someone = async (name: string, admin = false): Promise<Visitor> => {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `museum-${userId}@example.com`, name, emailVerified: true });
    users.push(userId);
    return { id: (await db.insert(member).values({ userId }).returning())[0]!.id, name, admin };
  };
  [lea, sam, boss] = [await someone("Léa"), await someone("Sam"), await someone("Noé", true)];
});
afterAll(async () => {
  const ids = [lea.id, sam.id, boss.id];
  await db.delete(museumWork).where(inArray(museumWork.hungBy, ids));
  await db.delete(notification).where(inArray(notification.memberId, ids));
  await db.delete(member).where(inArray(member.id, ids));
  await db.delete(user).where(inArray(user.id, users));
});

it("hangs, is talked about, corrected and taken down", async () => {
  const photo = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: "#c33" } }).withExif({ IFD0: { Make: "Un téléphone" } }).jpeg().toBuffer();
  await expect(hang(lea, Buffer.from("pas une image"), label)).rejects.toThrow();
  expect(await hang(lea, photo, { ...label, day: "2999-01-01" })).toBeNull();
  const id = (await hang(lea, photo, label))!;
  const mine = async (who: Visitor) => (await works(who)).find((w) => w.id === id);
  expect(await mine(lea)).toMatchObject({ title: "Notre maison", by: "Zoé, 5 ans", place: "souvenirs", ratio: 2, hungBy: "Léa", mine: true, removable: true, words: 0 });
  expect(await mine(sam)).toMatchObject({ mine: false, removable: false });
  const big = await sharp((await picture(id, false))!).metadata();
  expect([big.width, big.height, big.exif]).toEqual([1600, 800, undefined]);
  expect((await picture(id, true))!.length).toBeLessThan((await picture(id, false))!.length + 1);
  expect(await picture("rien", false)).toBeNull();

  // A word: who hung it is told, not for their own.
  expect(await writeWord(sam, id, " Quelle belle maison ! ")).toBe(true);
  expect(await writeWord(lea, id, "Merci !")).toBe(true);
  const told = await db.select().from(notification).where(eq(notification.memberId, lea.id));
  expect(told.map((n) => [n.kind, n.payload])).toEqual([["village.museum", { byName: "Sam", title: "Notre maison", workId: id }]]);
  const [hers, his] = [(await wordsUnder(lea, id))[1]!, (await wordsUnder(sam, id))[0]!];
  expect([his.text, his.mine, his.removable]).toEqual(["Quelle belle maison !", true, true]);
  expect(await writeWord(lea, id, "Autre chose", his.id)).toBe(false);
  expect(await writeWord(sam, id, "Bravo !", his.id)).toBe(true);
  expect(await eraseWord(sam, hers.id)).toBe(false);
  expect(await eraseWord(lea, his.id)).toBe(true); // under her own frame
  expect(await eraseWord(boss, hers.id)).toBe(true);

  expect(await relabel(sam, id, label)).toBe(false);
  expect(await relabel(lea, id, { ...label, title: "La maison", day: "2023-01-01", place: "dessins" })).toBe(true);
  expect(await mine(lea)).toMatchObject({ title: "La maison", day: "2023-01-01", place: "dessins" });
  expect(await takeDown(sam, id)).toBe(false);
  expect(await takeDown(lea, id)).toBe(true);
  expect(await mine(lea)).toBeUndefined();
});
