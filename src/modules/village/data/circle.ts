import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/core/db/client";
import { duel } from "@/core/db/schema";
import { namesOf } from "@/modules/duel/data/names";
import { challenge, removeDuel, type Outcome } from "@/modules/duel/data/duels";
import { DUEL_GAMES, isDuelGame, type DuelGame } from "@/modules/duel/domain/engine";

/** A challenge made in front of everybody, in the ring of the temple: a duel of the arena whose two banners stay up until it is played. */
export interface Banner {
  id: string;
  game: DuelGame;
  /** « à la bataille navale » */
  at: string;
  host: { id: string; name: string };
  guest: { id: string; name: string };
  /** The other has said yes: the game is on. */
  on: boolean;
}

/** Those that are up, the first planted first. */
export async function banners(): Promise<Banner[]> {
  const rows = await db
    .select({ id: duel.id, game: duel.game, hostId: duel.hostId, guestId: duel.guestId, status: duel.status })
    .from(duel)
    .where(and(eq(duel.circle, true), inArray(duel.status, ["invited", "playing"])))
    .orderBy(asc(duel.createdAt));
  const names = await namesOf([...new Set(rows.flatMap((r) => [r.hostId, r.guestId]))]);
  const who = (id: string) => ({ id, name: names.get(id) ?? "Quelqu'un" });
  return rows.flatMap((r) => (isDuelGame(r.game) ? [{ id: r.id, game: r.game, at: DUEL_GAMES[r.game].at, host: who(r.hostId), guest: who(r.guestId), on: r.status === "playing" }] : []));
}

/** Their banner facing the other's, who is told as for any duel. One already open between them at that game comes into the ring. */
export async function plantBanner(memberId: string, guestId: string, game: string): Promise<Outcome> {
  const done = /^[0-9a-f-]{36}$/i.test(guestId) ? await challenge(memberId, guestId, game) : ({ ok: false, message: "Choisis quelqu'un du club." } as const);
  if (done.ok) await db.update(duel).set({ circle: true }).where(eq(duel.id, done.id));
  return done;
}
/** As long as the other hasn't answered, one takes it back, and the challenge with it. */
export async function foldBanner(memberId: string, id: string): Promise<boolean> {
  const mine = (await banners()).find((b) => b.id === id && b.host.id === memberId && !b.on);
  return !!mine && (await removeDuel(id, memberId)).ok;
}
