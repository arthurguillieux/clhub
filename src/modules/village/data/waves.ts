import { eq } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { isHere } from "@/core/presence/registry";
import { leaveWave, mayWave, noteWave } from "@/core/presence/waves";
import { hearsOfIt } from "./access";
import { isListening, speak, VOICE_MAX } from "./voices";

/** « now »: they'll see it in a moment, wherever they are in the club; « later »: it waits in their bell; « again »: too soon after the last. */
export type Waved = "now" | "later" | "again" | "no";
const UUID = /^[0-9a-f-]{36}$/i;

export async function waveTo(by: { id: string; name: string; image: string | null }, to: string, reply: boolean, portrait?: string | null): Promise<Waved> {
  if (!UUID.test(to) || to === by.id) return "no";
  const [them] = await db.select({ id: member.id, role: member.role }).from(member).where(eq(member.id, to));
  // Until the village is open, it stays between the admins who are in.
  if (!them || !(await hearsOfIt(them))) return "no";
  if (!mayWave(by.id, to, reply)) return "again";
  noteWave(by.id, to, reply);
  const bell = () => createNotification({ memberId: to, kind: "village.wave", payload: { byName: by.name, byId: by.id } });
  if (!isHere(to)) {
    await bell();
    return "later";
  }
  leaveWave(by, to, reply, () => void bell().catch((e: unknown) => console.error("village.wave:", e)), portrait);
  return "now";
}

/** Two rounds of their page. */
const UNHEARD_MS = 10_000;

/**
 * A line for one member alone. In the village, their page shows it by itself; elsewhere in the club it comes to them as a
 * wave does; gone, it waits in their bell.
 */
export async function whisper(by: { id: string; name: string; image: string | null }, to: string, line: string, portrait: string | null = null): Promise<Waved> {
  const text = line.replace(/\s+/g, " ").trim().slice(0, VOICE_MAX);
  if (!text || !UUID.test(to) || to === by.id) return "no";
  const [them] = await db.select({ id: member.id, role: member.role }).from(member).where(eq(member.id, to));
  if (!them || !(await hearsOfIt(them))) return "no";
  const bell = () => createNotification({ memberId: to, kind: "village.wave", payload: { byName: by.name, byId: by.id, text } });
  const carry = () => leaveWave(by, to, true, () => void bell().catch((e: unknown) => console.error("village.wave:", e)), portrait, text);
  if (isListening(to)) {
    const said = speak(by.id, text, to);
    // They may have left the village at that very moment.
    setTimeout(() => {
      if (!said || said.heard) return;
      said.told = true;
      carry();
    }, UNHEARD_MS).unref();
  } else if (isHere(to)) {
    speak(by.id, text, to, undefined, true);
    carry();
  } else {
    await bell();
    return "later";
  }
  return "now";
}
