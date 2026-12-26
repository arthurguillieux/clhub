import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, user, villageHome, villageNote } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { NOTE_COLORS } from "../domain/catalog";
import type { Note } from "../types";
import { mayVisit } from "./access";
import { homeOf, membersOf } from "./prizes";

const MAX = 240;
/** As many as are drawn on the board. */
const DRAWN = 10;
const UUID = /^[0-9a-f-]{36}$/i;
const clean = (text: string) => text.trim().slice(0, MAX);
const paper = (c: number) => (Number.isInteger(c) && c >= 0 && c < NOTE_COLORS.length ? c : 0);

/** By home, the colours of its last papers. */
export async function papers(): Promise<Record<string, number[]>> {
  const out: Record<string, number[]> = {};
  for (const n of await db.select({ home: villageNote.homeId, color: villageNote.color }).from(villageNote).orderBy(desc(villageNote.createdAt))) {
    const list = (out[n.home] ??= []);
    if (list.length < DRAWN) list.push(n.color);
  }
  return out;
}

export async function notesOf(homeId: string, me: string): Promise<Note[]> {
  if (!UUID.test(homeId)) return [];
  const [rows, home] = await Promise.all([
    db
      .select({ id: villageNote.id, authorId: villageNote.authorId, author: user.name, text: villageNote.text, color: villageNote.color, at: villageNote.createdAt })
      .from(villageNote)
      .innerJoin(member, eq(member.id, villageNote.authorId))
      .innerJoin(user, eq(user.id, member.userId))
      .where(eq(villageNote.homeId, homeId))
      .orderBy(desc(villageNote.createdAt))
      .limit(100),
    homeOf(me),
  ]);
  return rows.map(({ authorId, at, ...n }) => ({ ...n, mine: authorId === me, removable: authorId === me || home?.id === homeId, at: at.toISOString() }));
}

/** Pinned there; the others who live there are told, if the village is open to them. */
export async function addNote(homeId: string, by: { id: string; name: string }, text: string, color: number): Promise<boolean> {
  if (!UUID.test(homeId) || !clean(text)) return false;
  const [home] = await db.select({ id: villageHome.id }).from(villageHome).where(eq(villageHome.id, homeId));
  if (!home) return false;
  await db.insert(villageNote).values({ homeId, authorId: by.id, text: clean(text), color: paper(color) });
  const there = (await membersOf(homeId)).filter((id) => id !== by.id);
  const people = there.length ? await db.select({ id: member.id, role: member.role }).from(member).where(inArray(member.id, there)) : [];
  for (const p of people)
    if (await mayVisit(p)) await createNotification({ memberId: p.id, kind: "village.note", payload: { byName: by.name, homeId } }).catch((e: unknown) => console.error("village.note:", e)); // the word is pinned all the same
  return true;
}
export async function editNote(id: string, me: string, text: string, color: number): Promise<boolean> {
  if (!UUID.test(id) || !clean(text)) return false;
  const done = await db.update(villageNote).set({ text: clean(text), color: paper(color) }).where(and(eq(villageNote.id, id), eq(villageNote.authorId, me))).returning({ id: villageNote.id });
  return done.length > 0;
}
/** By who wrote it, or by those it hangs at. */
export async function removeNote(id: string, me: string): Promise<void> {
  if (!UUID.test(id)) return;
  const [note] = await db.select().from(villageNote).where(eq(villageNote.id, id));
  if (note && (note.authorId === me || (await homeOf(me))?.id === note.homeId)) await db.delete(villageNote).where(eq(villageNote.id, id));
}
