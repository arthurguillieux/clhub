import { inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { member, user } from "@/core/db/schema";
import { FIRST_GNOME, writeGnome } from "../domain/gnomes";
import { breakGnome, gnomesOf, saveGnome } from "./gnomes";

const users = ["nain-lea", "nain-sam"];
const code = writeGnome(FIRST_GNOME);
let lea = "";
let sam = "";
beforeAll(async () => {
  await db.insert(user).values(users.map((id) => ({ id, name: id, email: `${id}@example.test` })));
  const made = await db.insert(member).values(users.map((userId) => ({ userId }))).returning({ id: member.id });
  [lea, sam] = made.map((m) => m.id) as [string, string];
});
afterAll(async () => {
  await db.delete(member).where(inArray(member.userId, users));
  await db.delete(user).where(inArray(user.id, users));
});

describe("the gnomes of a home", () => {
  it("are seen by those who live there, and changed only by whoever made them", async () => {
    const id = (await saveGnome(lea, " Grelot ", code))!;
    await saveGnome(lea, "Pissenlit", "5");
    expect((await gnomesOf(sam, [lea, sam])).map((g) => [g.name, g.mine])).toEqual([["Pissenlit", false], ["Grelot", false]]);
    expect(await saveGnome(sam, "À moi", code, id)).toBeNull();
    await breakGnome(sam, id);
    expect(await saveGnome(lea, "Grelot II", `3${code.slice(1)}`, id)).toBe(id);
    expect((await gnomesOf(lea, [lea])).find((g) => g.id === id)).toMatchObject({ name: "Grelot II", code: `3${code.slice(1)}`, mine: true });
    await breakGnome(lea, id);
    expect((await gnomesOf(lea, [lea])).map((g) => g.name)).toEqual(["Pissenlit"]);
  });
  it("need a name, and an id that is one", async () => {
    expect(await saveGnome(lea, "   ", code)).toBeNull();
    expect(await saveGnome(lea, "Grelot", code, "1 or 1=1")).toBeNull();
    await breakGnome(lea, { id: 1 });
  });
});
