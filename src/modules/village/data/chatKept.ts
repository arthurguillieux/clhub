import { and, eq, gte, lt } from "drizzle-orm";
import { db } from "@/core/db/client";
import { villageLine } from "@/core/db/schema";
import { LASTS_MS, remember, type ChatLine } from "./chat";

/**
 * The conversation of the village, written down for as long as it can be read again (data/chat.ts › LASTS_MS): the club
 * restarts each time something new is put online, and nobody's words may go with it.
 */
const holder = globalThis as typeof globalThis & { __clhubChatBack?: Promise<void> };

/** What had been said before the club restarted, once. Never in the way of who speaks: without the database, the evening goes on. */
export const recall = () =>
  (holder.__clhubChatBack ??= db
    .select()
    .from(villageLine)
    .where(gte(villageLine.at, new Date(Date.now() - LASTS_MS)))
    .then((rows) => remember(rows.map((r) => ({ id: r.id, by: r.byMember, name: r.name, face: r.face, text: r.text, at: r.at.getTime() }))))
    .catch((e: unknown) => {
      console.error("village: the conversation could not be read again", e);
      holder.__clhubChatBack = undefined;
    }));

export async function writeDown(line: ChatLine | null): Promise<void> {
  if (!line) return;
  try {
    await db.insert(villageLine).values({ id: line.id, byMember: line.by, name: line.name, face: line.face, text: line.text, at: new Date(line.at) });
    await db.delete(villageLine).where(lt(villageLine.at, new Date(Date.now() - LASTS_MS)));
  } catch (e) {
    console.error("village: a line could not be written down", e);
  }
}
export async function strikeOut(by: string, id: string): Promise<void> {
  await db.delete(villageLine).where(and(eq(villageLine.id, id), eq(villageLine.byMember, by)));
}
