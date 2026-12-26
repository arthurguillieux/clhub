import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, notification, user, villageHome, villageNote } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { AGORA_BOARD, NOTE_COLORS } from "../domain/catalog";
import type { Note, Word } from "../types";
import { hearsOfIt } from "./access";
import { homeOf, membersOf } from "./prizes";

const MAX = 240;
/** As many as are drawn on the board. */
const DRAWN = 10;
const UUID = /^[0-9a-f-]{36}$/i;
const clean = (text: string) => text.trim().slice(0, MAX);
const paper = (c: number) => (Number.isInteger(c) && c >= 0 && c < NOTE_COLORS.length ? c : 0);

/** As much of a word as is read from afar. */
const GLANCE = 60;
/** By home (and for the Agora), the colours of its last papers, and what the last one says. */
export async function papers(): Promise<{ notes: Record<string, number[]>; words: Record<string, Word> }> {
  const notes: Record<string, number[]> = {};
  const words: Record<string, Word> = {};
  const rows = await db
    .select({ home: villageNote.homeId, color: villageNote.color, text: sql<string>`left(${villageNote.text}, ${GLANCE + 1})`, author: user.name })
    .from(villageNote)
    .innerJoin(member, eq(member.id, villageNote.authorId))
    .innerJoin(user, eq(user.id, member.userId))
    .orderBy(desc(villageNote.createdAt));
  for (const { home, ...n } of rows) {
    const board = home ?? AGORA_BOARD;
    const list = (notes[board] ??= []);
    if (list.length < DRAWN) list.push(n.color);
    words[board] ??= { text: n.text.length > GLANCE ? n.text.slice(0, GLANCE).trimEnd() + "…" : n.text, author: n.author, color: n.color };
  }
  return { notes, words };
}
/** Words left at my home that I haven't read: their notification still waits. Reading the board reads them. */
const unreadNotes = (me: string) => and(eq(notification.memberId, me), eq(notification.kind, "village.note"), isNull(notification.readAt));
export const countUnread = (me: string) => db.$count(notification, unreadNotes(me));

/** `all`: an admin, who may take down any word of the Agora. */
export async function notesOf(homeId: string, me: string, all = false): Promise<Note[]> {
  const club = homeId === AGORA_BOARD;
  if (!club && !UUID.test(homeId)) return [];
  const [rows, home] = await Promise.all([
    db
      .select({ id: villageNote.id, authorId: villageNote.authorId, author: user.name, text: villageNote.text, color: villageNote.color, at: villageNote.createdAt })
      .from(villageNote)
      .innerJoin(member, eq(member.id, villageNote.authorId))
      .innerJoin(user, eq(user.id, member.userId))
      .where(club ? isNull(villageNote.homeId) : eq(villageNote.homeId, homeId))
      .orderBy(desc(villageNote.createdAt))
      .limit(100),
    homeOf(me),
  ]);
  if (home?.id === homeId) await db.update(notification).set({ readAt: new Date() }).where(unreadNotes(me));
  return rows.map(({ authorId, at, ...n }) => ({ ...n, mine: authorId === me, removable: authorId === me || (club ? all : home?.id === homeId), at: at.toISOString() }));
}

/** Pinned there; the others who live there are told, if the village is open to them. */
export async function addNote(homeId: string, by: { id: string; name: string }, text: string, color: number): Promise<boolean> {
  if (!clean(text)) return false;
  if (homeId === AGORA_BOARD) {
    await db.insert(villageNote).values({ homeId: null, authorId: by.id, text: clean(text), color: paper(color) });
    return true;
  }
  if (!UUID.test(homeId)) return false;
  const [home] = await db.select({ id: villageHome.id }).from(villageHome).where(eq(villageHome.id, homeId));
  if (!home) return false;
  await db.insert(villageNote).values({ homeId, authorId: by.id, text: clean(text), color: paper(color) });
  const there = (await membersOf(homeId)).filter((id) => id !== by.id);
  const people = there.length ? await db.select({ id: member.id, role: member.role }).from(member).where(inArray(member.id, there)) : [];
  for (const p of people)
    if (await hearsOfIt(p)) await createNotification({ memberId: p.id, kind: "village.note", payload: { byName: by.name, homeId } }).catch((e: unknown) => console.error("village.note:", e)); // the word is pinned all the same
  return true;
}
export async function editNote(id: string, me: string, text: string, color: number): Promise<boolean> {
  if (!UUID.test(id) || !clean(text)) return false;
  const done = await db.update(villageNote).set({ text: clean(text), color: paper(color) }).where(and(eq(villageNote.id, id), eq(villageNote.authorId, me))).returning({ id: villageNote.id });
  return done.length > 0;
}
/** By who wrote it, or by those it hangs at; in the Agora, by an admin too (`all`). */
export async function removeNote(id: string, me: string, all = false): Promise<void> {
  if (!UUID.test(id)) return;
  const [note] = await db.select().from(villageNote).where(eq(villageNote.id, id));
  if (note && (note.authorId === me || (note.homeId ? (await homeOf(me))?.id === note.homeId : all))) await db.delete(villageNote).where(eq(villageNote.id, id));
}
