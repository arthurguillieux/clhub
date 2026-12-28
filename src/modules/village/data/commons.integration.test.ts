/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * The goats and the garden everybody looks after: one goat each, one crop a bed, one watering a day, six baskets a soup.
 */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { today } from "@/core/date";
import { db } from "@/core/db/client";
import { member, user, villageCrop, villageGoat } from "@/core/db/schema";
import { SOUP } from "../domain/garden";
import { OURS } from "../domain/goats";
import { commonsFor, freeGoat, keepGoat, pickBed, sow, unsow, waterBed } from "./commons";

const users: string[] = [];
let lea: string, sam: string;
const LOOK = { coat: "noire", horns: "aucune", collar: "bleu" } as const;
/** Sown that many days ago. */
const ago = (days: number) => new Date(Date.parse(`${today()}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
const older = (bed: number, days: number) => db.update(villageCrop).set({ sownOn: ago(days) }).where(eq(villageCrop.bed, bed));
const bed = async (who: string, n: number) => (await commonsFor(who)).beds.find((b) => b.bed === n);

const wipe = async () => {
  await db.delete(villageCrop);
  await db.delete(villageGoat);
};
beforeAll(async () => {
  // Shared by all: a garden someone uses here must not be emptied by a test.
  if ((await db.$count(villageCrop)) || (await db.$count(villageGoat))) throw new Error("The garden of this database is in use.");
  const someone = async (name: string) => {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `commons-${userId}@example.com`, name, emailVerified: true });
    users.push(userId);
    return (await db.insert(member).values({ userId }).returning())[0]!.id;
  };
  [lea, sam] = [await someone("Léa"), await someone("Sam")];
});
beforeEach(wipe);
afterAll(async () => {
  if (!lea) return;
  await wipe();
  await db.delete(member).where(inArray(member.id, [lea, sam].filter(Boolean)));
  await db.delete(user).where(inArray(user.id, users));
});

it("gives one goat to each, that they name and dress as they like", async () => {
  expect(await keepGoat(lea, "   ", LOOK)).toBe(false);
  expect(await keepGoat(lea, " Biquette ", LOOK)).toBe(true);
  expect(await keepGoat(lea, "Brindille", { ...LOOK, horns: "enroulees" })).toBe(true);
  const { goats } = await commonsFor(sam);
  expect(goats.slice(0, OURS.length)).toEqual(OURS);
  expect(goats.slice(OURS.length)).toMatchObject([{ name: "Brindille", by: lea, look: { coat: "noire", horns: "enroulees", collar: "bleu" } }]);
  await freeGoat(sam);
  expect((await commonsFor(sam)).goats).toHaveLength(OURS.length + 1);
  await freeGoat(lea);
  expect((await commonsFor(sam)).goats).toHaveLength(OURS.length);
});
it("lets someone take the goat of a member who has left, not anyone else's", async () => {
  await keepGoat(lea, "Biquette", LOOK);
  const id = (await commonsFor(sam)).goats.at(-1)!.id;
  expect(await keepGoat(sam, "Volée", LOOK, id)).toBe(false);
  expect(await keepGoat(sam, "Volée", LOOK, "roquefort")).toBe(false);
  await db.update(villageGoat).set({ sponsorId: null }).where(eq(villageGoat.id, id));
  expect(await keepGoat(sam, "Biquette", LOOK, id)).toBe(true);
  expect((await commonsFor(sam)).goats.at(-1)).toMatchObject({ id, by: sam });
});
it("sows once in a bed, waters it once a day, and keeps it from being pulled out by someone else", async () => {
  expect(await sow(lea, 0, "radis")).toBe(true);
  expect(await sow(sam, 0, "chou")).toBe(false);
  expect(await sow(sam, 99, "chou")).toBe(false);
  expect(await bed(lea, 0)).toMatchObject({ kind: "radis", stage: 0, dry: true, mine: true, by: "Léa", left: 4 });
  expect(await waterBed(sam, 0)).toBe(true);
  expect(await waterBed(lea, 0)).toBe(true);
  expect(await bed(sam, 0)).toMatchObject({ dry: false, mine: false, left: 3 });
  expect(await waterBed(sam, 1)).toBe(false);
  expect(await unsow(sam, 0)).toBe(false);
  expect(await unsow(lea, 0)).toBe(true);
  expect(await bed(lea, 0)).toBeUndefined();
});
it("picks only what is ripe, once, and makes a soup of six baskets with everyone who helped", async () => {
  await sow(lea, 0, "radis");
  expect(await pickBed(sam, 0)).toBe(false);
  await older(0, 3);
  await waterBed(sam, 0);
  expect(await bed(lea, 0)).toMatchObject({ ripe: 1, stage: 3, dry: false });
  expect((await Promise.all([pickBed(sam, 0), pickBed(sam, 0)])).filter(Boolean)).toHaveLength(1);
  expect((await commonsFor(lea)).soup).toEqual({ inside: ["radis"], ready: null });
  for (let i = 1; i < SOUP; i++) {
    await sow(lea, i, "carotte");
    await older(i, 90);
    expect(await pickBed(lea, i)).toBe(true);
  }
  expect((await commonsFor(sam)).soup).toEqual({ inside: [], ready: { kinds: ["radis", "carotte"], by: ["Léa", "Sam"] } });
  // The bed is free again.
  expect(await sow(sam, 0, "pois")).toBe(true);
});
