/** What waits for the organizers, so that they open the party on what there is to do. Pure. */

import type { EditionView } from "../data";

const DAY = 86_400_000;
/** Someone just written to is left in peace for a while. */
const PATIENCE = 3 * DAY;

type Guest = EditionView["guests"][number];
type Seen = Pick<EditionView, "guests" | "me" | "following" | "beds" | "budget" | "modules">;

export interface Waiting {
  /** To invite by the club's mail or notification. */
  toInvite: Guest[];
  /** Without a mail: their link goes by hand. */
  byHand: Guest[];
  /** Invited, something still unanswered, and not written to lately. */
  late: string[];
  /** Asked for, and theirs to answer. */
  beds: { bedId: string; label: string; name: string }[];
  /** Said they paid: to check. */
  paid: { guestId: string; name: string }[];
}

export function waiting(view: Seen, now = new Date()): Waiting {
  const me = view.me?.guestId;
  const notYet = view.guests.filter((g) => !g.invited && g.answer === "pending" && g.id !== me);
  const missing = new Map<string, string | null>();
  for (const f of view.following)
    for (const p of f.people) {
      const before = missing.get(p.id) ?? null;
      missing.set(p.id, p.nudgedAt && (!before || p.nudgedAt > before) ? p.nudgedAt : before);
    }
  const late = view.guests.filter((g) => {
    if (g.id === me || !missing.has(g.id) || (!g.invited && g.answer === "pending")) return false;
    const last = Math.max(...[g.invitedAt, missing.get(g.id)].map((d) => (d ? Date.parse(d) : 0)));
    return now.getTime() - last >= PATIENCE;
  });
  const owing = new Set(view.budget.accounts.filter((a) => a.balanceCents > 0).map((a) => a.guestId));
  return {
    toInvite: notYet.filter((g) => g.isMember || g.email),
    byHand: notYet.filter((g) => !g.isMember && !g.email),
    late: late.map((g) => g.id),
    beds: view.modules.includes("sleep") ? view.beds.flatMap((b) => (b.mine ? b.requests.filter((r) => r.status === "asked").map((r) => ({ bedId: b.id, label: b.label, name: r.name })) : [])) : [],
    paid: view.modules.includes("budget") ? view.guests.filter((g) => g.paidDeclared && owing.has(g.id)).map((g) => ({ guestId: g.id, name: g.name })) : [],
  };
}

/** Tab by tab, how many things wait there. */
export function waitingByTab(w: Waiting): { invites: number; couchage: number; budget: number } {
  return { invites: (w.toInvite.length ? 1 : 0) + (w.byHand.length ? 1 : 0) + (w.late.length ? 1 : 0), couchage: w.beds.length, budget: w.paid.length };
}
