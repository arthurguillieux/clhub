import { eq } from "drizzle-orm";
import { isViewingAsMember } from "@/core/auth/admin";
import { getSession } from "@/core/auth/session";
import { db } from "@/core/db/client";
import { today } from "@/core/date";
import { changelogEntry, clubSetting, villageMember, type Member } from "@/core/db/schema";
import type { VillageMode } from "../types";

const KEY = "village";
const FRESH_MS = 60_000;
// The home page asks each time: kept in memory a minute, replaced at once when an admin changes it (as the décor is).
const holder = globalThis as typeof globalThis & { __clhubVillage?: { mode: VillageMode; at: number } };

export const parseVillageMode = (v: unknown): VillageMode => (v === "open" || v === "closed" ? v : "admins");

export async function villageMode(): Promise<VillageMode> {
  const kept = holder.__clhubVillage;
  if (kept && Date.now() - kept.at < FRESH_MS) return kept.mode;
  try {
    const [row] = await db.select().from(clubSetting).where(eq(clubSetting.key, KEY));
    const mode = parseVillageMode(row?.value);
    holder.__clhubVillage = { mode, at: Date.now() };
    return mode;
  } catch {
    return kept?.mode ?? "closed"; // the village must never keep the home page from showing
  }
}

export async function saveVillageMode(mode: VillageMode): Promise<void> {
  await db.insert(clubSetting).values({ key: KEY, value: mode }).onConflictDoUpdate({ target: clubSetting.key, set: { value: mode, updatedAt: new Date() } });
  holder.__clhubVillage = { mode, at: Date.now() };
}

const OPENING =
  "Le village du CLHUB est ouvert ! Chacun y a sa maison, l'Agora est au milieu, et on voit qui est là. Le bouton « Nouveauté » t'attend sur l'accueil ; ensuite, tu peux y créer ton avatar.";

/**
 * The day the village opens to everyone, once only: the line in the Nouveautés (not by a migration: until then it's a
 * surprise), and the admins who tried it get the « Nouveauté » button like the others.
 */
export async function announceOpening(): Promise<void> {
  const [there] = await db.select({ id: changelogEntry.id }).from(changelogEntry).where(eq(changelogEntry.summary, OPENING));
  if (there) return;
  await db.insert(changelogEntry).values({ entryDate: String(today()), summary: OPENING });
  await db.update(villageMember).set({ discoveredAt: null });
}

/** Is it open to this member, whoever they are? */
export async function openTo(member: Pick<Member, "role">): Promise<boolean> {
  const mode = await villageMode();
  return mode === "open" || (mode === "admins" && member.role === "admin");
}
/**
 * May something of the village reach them where they are (a notification, a wave)? Before it opens, only the admins who
 * went in by themselves: the others must not come upon it from their bell.
 */
export async function hearsOfIt(them: Pick<Member, "id" | "role">): Promise<boolean> {
  if ((await villageMode()) === "open") return true;
  if (!(await openTo(them))) return false;
  const [been] = await db.select({ id: villageMember.memberId }).from(villageMember).where(eq(villageMember.memberId, them.id));
  return !!been;
}
/** May the one who asks go in? An admin seeing the club as a member may not, before it opens. */
export async function mayVisit(member: Pick<Member, "role">): Promise<boolean> {
  return (await openTo(member)) && ((await villageMode()) === "open" || !(await isViewingAsMember()));
}

/** What the home page shows a member: nothing, « Nouveauté », or the band. While it's being tried, nothing for anyone: the admins go in from Admin › Le village. */
export async function villageOnHome(member: Pick<Member, "id">): Promise<"none" | "new" | "band"> {
  if ((await villageMode()) !== "open") return "none";
  const [row] = await db.select({ at: villageMember.discoveredAt }).from(villageMember).where(eq(villageMember.memberId, member.id));
  return row?.at ? "band" : "new";
}

/** Who stands in the museum; null: they may not go in. An admin seeing the club as a member is one. */
export async function museumVisitor(): Promise<{ id: string; name: string; admin: boolean } | null> {
  const session = await getSession();
  if (!session || !(await mayVisit(session.member))) return null;
  return { id: session.member.id, name: session.user.name, admin: session.member.role === "admin" && !(await isViewingAsMember()) };
}
