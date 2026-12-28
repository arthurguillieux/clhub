import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { db } from "@/core/db/client";
import { member, user, villageLine } from "@/core/db/schema";
import { chat, chatSince, unsay } from "./chat";
import { recall, strikeOut, writeDown } from "./chatKept";

const who = randomUUID();
let lea = "";
const memory = globalThis as typeof globalThis & { __clhubChat?: unknown; __clhubChatBack?: unknown };
/** What putting something new online does: nothing in memory any more. */
const restart = () => {
  memory.__clhubChat = undefined;
  memory.__clhubChatBack = undefined;
};
const heard = () => chatSince(0).filter((l) => l.by === lea).map((l) => l.text);

beforeAll(async () => {
  await db.insert(user).values({ id: who, name: "Léa", email: `${who}@test.local` });
  lea = (await db.insert(member).values({ userId: who }).returning({ id: member.id }))[0]!.id;
});
afterAll(async () => {
  restart();
  await db.delete(member).where(eq(member.id, lea));
  await db.delete(user).where(inArray(user.id, [who]));
});

test("what was said to the whole village outlives a restart, except what was taken back", async () => {
  await writeDown(chat(lea, "Léa", "Qui vient ?"));
  const oops = chat(lea, "Léa", "Oups")!;
  await writeDown(oops);
  restart();
  await recall();
  // Said again while it was coming back: nothing twice.
  await recall();
  expect(heard()).toEqual(["Qui vient ?", "Oups"]);
  expect(unsay(lea, oops.id)).toBe(true);
  await strikeOut(lea, oops.id);
  restart();
  await recall();
  expect(heard()).toEqual(["Qui vient ?"]);
});

test("nothing is kept beyond the evening", async () => {
  await db.insert(villageLine).values({ id: "vieux-" + who, byMember: lea, name: "Léa", text: "Hier", at: new Date(Date.now() - 13 * 3600_000) });
  await writeDown(chat(lea, "Léa", "Aujourd'hui"));
  expect(await db.select().from(villageLine).where(eq(villageLine.id, "vieux-" + who))).toEqual([]);
});
