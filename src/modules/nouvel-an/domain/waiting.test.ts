import { describe, expect, it } from "vitest";
import { waiting, waitingByTab } from "./waiting";

const now = new Date("2026-12-13T12:00:00Z");
const ago = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
const guest = (id: string, more: object = {}) => ({ id, name: id, answer: "pending", email: `${id}@example.com`, isMember: false, invited: true, invitedAt: ago(10), paidDeclared: false, ...more });
const view = (more: object) => ({ guests: [], me: { guestId: "me", token: "t" }, following: [], beds: [], budget: { accounts: [] }, modules: ["sleep", "budget"], ...more }) as unknown as Parameters<typeof waiting>[0];

describe("what waits for the organizers", () => {
  it("tells the invitations the club can send from the links to send by hand", () => {
    const w = waiting(view({ guests: [guest("me", { invited: false }), guest("a", { invited: false }), guest("b", { invited: false, email: null }), guest("c", { invited: false, email: null, isMember: true }), guest("d", { invited: false, answer: "yes" })] }), now);
    expect(w.toInvite.map((g) => g.id)).toEqual(["a", "c"]);
    expect(w.byHand.map((g) => g.id)).toEqual(["b"]);
  });

  it("leaves in peace whoever was just invited or reminded", () => {
    const people = ["me", "old", "new", "nudged", "again", "never"].map((id) => ({ id, name: id, reachable: true, nudgedAt: id === "nudged" ? ago(1) : id === "again" ? ago(5) : null }));
    const guests = [guest("me"), guest("old"), guest("new", { invitedAt: ago(1) }), guest("nudged"), guest("again"), guest("never", { invited: false, invitedAt: null }), guest("done")];
    const following = [{ step: "answer", people }, { step: "sleep", people: [{ id: "nudged", name: "nudged", reachable: true, nudgedAt: null }] }];
    expect(waiting(view({ guests, following }), now).late).toEqual(["old", "again"]);
  });

  it("asks for an answer on the beds that are theirs, and to check who says they paid", () => {
    const request = { guestId: "a", name: "Alix", status: "asked", note: "" };
    const w = waiting(
      view({
        guests: [guest("a", { paidDeclared: true }), guest("b", { paidDeclared: true })],
        beds: [{ id: "1", label: "Canapé", mine: true, requests: [request, { ...request, status: "accepted" }] }, { id: "2", label: "Chez Bo", mine: false, requests: [request] }],
        budget: { accounts: [{ guestId: "a", balanceCents: 100 }, { guestId: "b", balanceCents: 0 }] },
      }),
      now,
    );
    expect(w.beds).toEqual([{ bedId: "1", label: "Canapé", name: "Alix" }]);
    expect(w.paid.map((p) => p.guestId)).toEqual(["a"]);
    expect(waitingByTab(w)).toEqual({ invites: 0, couchage: 1, budget: 1 });
  });

  it("says nothing of what is switched off", () => {
    const beds = [{ id: "1", label: "Canapé", mine: true, requests: [{ guestId: "a", name: "Alix", status: "asked", note: "" }] }];
    expect(waiting(view({ beds, modules: [] }), now).beds).toEqual([]);
  });
});
