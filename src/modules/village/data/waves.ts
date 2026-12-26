import { eq } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { isHere } from "@/core/presence/registry";
import { leaveWave, mayWave, noteWave } from "@/core/presence/waves";
import { hearsOfIt } from "./access";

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
