/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * A Babelio file imported again puts the fiches already in the club on a finer shelf (a manga
 * that was in « BD »), but never one a member put there by hand.
 */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { member, reco, user } from "@/core/db/schema";
import type { BabelioBook } from "@/modules/recos/domain/library";
import { importBooks } from "./import";

const userId = randomUUID();
const stamp = randomUUID().slice(0, 8);
const works: string[] = [];

const book = (title: string): BabelioBook => ({ isbn: null, title, author: "Autrice Test", publisher: "Kana", year: 2010, addedOn: "2026-11-02", status: "lu", rating: null, shelf: "manga" });

describe("importBooks, a second time", () => {
  afterAll(async () => {
    if (works.length) await db.delete(reco).where(inArray(reco.id, works));
    await db.delete(user).where(eq(user.id, userId));
  });

  it("moves an old guess to the finer shelf, and leaves a shelf chosen by hand", async () => {
    await db.insert(user).values({ id: userId, email: `test-${userId}@example.com`, name: "Test Import", emailVerified: true });
    const [m] = await db.insert(member).values({ userId }).returning({ id: member.id });
    const [guessed] = await db.insert(reco).values({ shelf: "bd", title: `Adabana ${stamp}`, creator: "Autrice Test", createdById: m!.id }).returning({ id: reco.id });
    const [chosen] = await db.insert(reco).values({ shelf: "bd", title: `Choisi ${stamp}`, creator: "Autrice Test", createdById: m!.id, shelfByHand: true }).returning({ id: reco.id });
    works.push(guessed!.id, chosen!.id);

    const result = await importBooks(m!.id, [book(`Adabana ${stamp}`), book(`Choisi ${stamp}`)], { owned: false, discreet: false });

    expect(result).toMatchObject({ created: 0, matched: 2, moved: 1 });
    const shelves = await db.select({ id: reco.id, shelf: reco.shelf }).from(reco).where(inArray(reco.id, works));
    expect(shelves.find((w) => w.id === guessed!.id)?.shelf).toBe("manga");
    expect(shelves.find((w) => w.id === chosen!.id)?.shelf).toBe("bd");
  });
});
