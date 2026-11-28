import { getSession } from "@/core/auth/session";
import type { Letter } from "@/core/db/schema";
import { getLetterByCode, getLetterByOrgToken, isCohost } from "./data/letters";

/**
 * Who organizes: the member who created the letter (`host`), a member they let in (`cohost`), or
 * someone outside the club holding the organizer's link the creator gave them (`guest`: no account,
 * that letter only, never its organization's settings).
 */
export type OrganizerCheck =
  | { ok: true; letter: Letter; memberId: string; role: "host" | "cohost" }
  | { ok: true; letter: Letter; memberId: null; role: "guest" }
  | { ok: false; reason: "signed-out" | "missing" | "not-organizer" };

/** An organizer's link: the long secret, not a six-letter code. */
export const isOrgToken = (key: string) => /^[\w-]{30,64}$/.test(key);

/**
 * The organizers' page and actions. `key` is the letter's code (a signed-in member, the letter is
 * theirs or shared with them; no admin bypass), or an organizer's link (someone outside the club).
 */
export async function checkOrganizer(key: string): Promise<OrganizerCheck> {
  if (isOrgToken(key)) {
    const entrusted = await getLetterByOrgToken(key);
    return entrusted ? { ok: true, letter: entrusted, memberId: null, role: "guest" } : { ok: false, reason: "missing" };
  }
  const session = await getSession();
  if (!session) return { ok: false, reason: "signed-out" };
  const found = await getLetterByCode(key);
  if (!found) return { ok: false, reason: "missing" };
  return roleOf(found, session.member.id);
}

/** The same check once the letter is known, from its family link: an organizer may look before it's sent. */
export async function organizerOf(found: Letter): Promise<boolean> {
  const session = await getSession();
  return !!session && (await roleOf(found, session.member.id)).ok;
}

async function roleOf(found: Letter, memberId: string): Promise<OrganizerCheck> {
  if (found.hostMemberId === memberId) return { ok: true, letter: found, memberId, role: "host" };
  if (await isCohost(found, memberId)) return { ok: true, letter: found, memberId, role: "cohost" };
  return { ok: false, reason: "not-organizer" };
}
