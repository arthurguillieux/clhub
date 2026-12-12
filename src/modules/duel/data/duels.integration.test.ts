/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * Les duels : défi, réponse, coups à tour de rôle, fin de partie, abandon, retrait, revanche.
 */
import { randomUUID } from "node:crypto";
import { eq, inArray, or } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { duel, member, notification, user } from "@/core/db/schema";
import { markWatching } from "@/core/net/presence";
import { defaultFleet, randomFleet } from "../domain/naval";
import { answerChallenge, challenge, duelRecords, getDuelVersion, getDuelView, listMyDuels, playMove, recordOf, removeDuel, rematch, resign, waitingForMe } from "./duels";

describe("les duels", () => {
  const ids = { users: [] as string[], members: [] as string[] };
  let lea: string;
  let sam: string;
  let zoe: string;

  async function someone(name: string) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `duel-${userId}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId }).returning();
    ids.users.push(userId);
    ids.members.push(m!.id);
    return m!.id;
  }
  const unread = async (who: string, kind: string) => (await db.select().from(notification).where(eq(notification.memberId, who))).filter((n) => n.kind === kind);
  const must = (r: { ok: boolean; id?: string; message?: string }) => {
    expect(r.ok, r.message).toBe(true);
    return (r as { id: string }).id;
  };

  beforeAll(async () => {
    lea = await someone("Léa Duel");
    sam = await someone("Sam Duel");
    zoe = await someone("Zoé Duel");
  });

  afterAll(async () => {
    if (ids.members.length) {
      await db.delete(notification).where(inArray(notification.memberId, ids.members));
      await db.delete(duel).where(or(inArray(duel.hostId, ids.members), inArray(duel.guestId, ids.members)));
      await db.delete(member).where(inArray(member.id, ids.members));
    }
    if (ids.users.length) await db.delete(user).where(inArray(user.id, ids.users));
  });

  it("lance un défi : l'invité est prévenu, et un seul duel reste ouvert entre deux personnes", async () => {
    expect((await challenge(lea, lea, "morpion")).ok).toBe(false);
    expect((await challenge(lea, sam, "echecs")).ok).toBe(false);
    expect((await challenge(lea, randomUUID(), "morpion")).ok).toBe(false);
    const id = must(await challenge(lea, sam, "morpion"));
    expect(must(await challenge(sam, lea, "morpion"))).toBe(id); // dans l'autre sens : c'est le même duel
    expect(await unread(sam, "duel.invited")).toHaveLength(1);
    const v = (await getDuelView(id, sam))!;
    expect(v).toMatchObject({ status: "invited", side: "guest", myTurn: true, opponent: { name: "Léa Duel" } });
    expect(await getDuelView(id, zoe)).toBeNull(); // un tiers n'y a pas accès
    expect(await waitingForMe(sam)).toBe(1);
    await removeDuel(id, lea);
  });

  it("une partie entière : l'hôte commence, chacun son tour, le gagnant est enregistré", async () => {
    const id = must(await challenge(lea, sam, "morpion"));
    expect((await answerChallenge(id, lea, true)).ok).toBe(false); // l'hôte ne répond pas à son propre défi
    must(await answerChallenge(id, sam, true));
    expect((await answerChallenge(id, sam, true)).ok).toBe(false); // déjà répondu
    expect(await unread(lea, "duel.accepted")).toHaveLength(1);
    expect((await getDuelView(id, lea))!).toMatchObject({ status: "playing", myTurn: true });

    expect((await playMove(id, sam, 4)).ok).toBe(false); // pas son tour
    must(await playMove(id, lea, 0));
    expect((await getDuelView(id, sam))!.myTurn).toBe(true);
    expect((await playMove(id, lea, 1)).ok).toBe(false); // elle vient de jouer
    expect((await playMove(id, sam, 0)).ok).toBe(false); // case prise
    expect((await playMove(id, sam, "x")).ok).toBe(false);
    expect((await unread(sam, "duel.turn")).length).toBe(1); // « à toi de jouer »
    must(await playMove(id, sam, 3));
    must(await playMove(id, lea, 1));
    must(await playMove(id, sam, 4));
    expect((await unread(lea, "duel.turn")).length).toBe(1); // une seule à la fois, pas une par coup
    must(await playMove(id, lea, 2)); // 0 1 2 : Léa gagne

    const end = (await getDuelView(id, lea))!;
    expect(end).toMatchObject({ status: "done", result: "won", myTurn: false });
    expect((await getDuelView(id, sam))!.result).toBe("lost");
    expect((await playMove(id, sam, 8)).ok).toBe(false);
    expect(await unread(sam, "duel.over")).toHaveLength(1);
    expect(await waitingForMe(sam)).toBe(0);
    await removeDuel(id, lea);
  });

  it("ne notifie pas celui qui a l'écran du duel ouvert devant lui", async () => {
    const id = must(await challenge(lea, sam, "morpion"));
    must(await answerChallenge(id, sam, true));
    markWatching(`duel:${id}`, sam); // l'écran de Sam interroge la version : il est devant
    must(await playMove(id, lea, 0));
    expect(await unread(sam, "duel.turn")).toHaveLength(0);
    // Il a quitté l'écran (plus de signe depuis longtemps) : le coup suivant le prévient.
    markWatching(`duel:${id}`, sam, Date.now() - 60_000);
    must(await playMove(id, sam, 4));
    must(await playMove(id, lea, 1));
    expect(await unread(sam, "duel.turn")).toHaveLength(1);
    await resign(id, lea);
    await removeDuel(id, lea).catch(() => null);
  });

  it("ne laisse pas deux coups simultanés s'écraser", async () => {
    const id = must(await challenge(lea, sam, "morpion"));
    must(await answerChallenge(id, sam, true));
    const [a, b] = await Promise.all([playMove(id, lea, 0), playMove(id, lea, 1)]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1); // un seul coup passe
    const v = (await getDuelView(id, lea))!;
    expect((v.state as { cells: unknown[] }).cells.filter((c) => c !== null)).toHaveLength(1);
    await removeDuel(id, lea).catch(() => null);
    await resign(id, lea);
    await removeDuel(id, lea);
  });

  it("refuser ferme le défi ; abandonner donne la partie à l'autre", async () => {
    const refused = must(await challenge(lea, zoe, "morpion"));
    must(await answerChallenge(refused, zoe, false));
    expect((await getDuelView(refused, lea))!.status).toBe("declined");
    expect(await unread(lea, "duel.declined")).toHaveLength(1);
    expect((await playMove(refused, lea, 0)).ok).toBe(false);
    must(await removeDuel(refused, zoe));
    must(await removeDuel(refused, lea)); // les deux l'ont retirée : elle disparaît pour de bon
    expect(await getDuelView(refused, lea)).toBeNull();

    const id = must(await challenge(sam, zoe, "morpion"));
    must(await answerChallenge(id, zoe, true));
    expect((await removeDuel(id, sam)).ok).toBe(false); // en cours : on abandonne d'abord
    must(await resign(id, sam));
    const v = (await getDuelView(id, zoe))!;
    expect(v).toMatchObject({ status: "done", result: "won", resigned: true });
    expect((await resign(id, sam)).ok).toBe(false); // déjà finie
    // revanche : l'autre sens, celui qui la demande commence
    const again = must(await rematch(id, sam));
    expect(again).not.toBe(id);
    expect((await getDuelView(again, sam))!.side).toBe("host");
    must(await removeDuel(again, sam));
    must(await removeDuel(id, zoe));
  });

  it("liste mes duels, ceux qui m'attendent d'abord ; la version change à chaque coup", async () => {
    const id = must(await challenge(lea, sam, "morpion"));
    const other = must(await challenge(zoe, lea, "morpion"));
    must(await answerChallenge(id, sam, true));
    const v0 = (await getDuelVersion(id, lea))!;
    must(await playMove(id, lea, 4));
    expect((await getDuelVersion(id, sam))!).toBeGreaterThan(v0);
    expect(await getDuelVersion(id, zoe)).toBeNull();
    const mine = (await listMyDuels(lea)).filter((d) => [other, id].includes(d.id));
    expect(mine.map((d) => d.id)).toEqual([other, id]); // « répondre à Zoé » attend Léa ; l'autre attend Sam
    expect(mine[0]!.myTurn).toBe(true);
    expect(mine[1]!.myTurn).toBe(false);
    await resign(id, lea);
    await removeDuel(id, lea);
    await removeDuel(other, zoe);
  });
  it("retirer une partie finie la masque pour moi seulement : elle reste dans les bilans de chacun", async () => {
    const id = must(await challenge(lea, sam, "morpion"));
    must(await answerChallenge(id, sam, true));
    const before = (await duelRecords()).get(`morpion:${lea}`) ?? { won: 0, lost: 0, draw: 0 };
    const beforeSam = (await duelRecords()).get(`morpion:${sam}`) ?? { won: 0, lost: 0, draw: 0 };
    const beforeAll = await recordOf(lea);
    must(await resign(id, sam)); // Léa gagne
    must(await removeDuel(id, lea));
    expect((await listMyDuels(lea)).some((d) => d.id === id)).toBe(false);
    expect((await listMyDuels(sam)).some((d) => d.id === id)).toBe(true); // Sam la voit encore
    expect(await getDuelView(id, lea)).not.toBeNull(); // et la partie existe toujours
    const rec = await duelRecords();
    expect(rec.get(`morpion:${lea}`)).toMatchObject({ won: before.won + 1, lost: before.lost });
    expect(rec.get(`morpion:${sam}`)).toMatchObject({ lost: beforeSam.lost + 1, won: beforeSam.won });
    expect((await recordOf(lea)).won).toBe(beforeAll.won + 1);
    expect(await recordOf(lea, new Date(Date.now() + 60_000))).toEqual({ won: 0, lost: 0, draw: 0 });
    must(await removeDuel(id, sam)); // quand les deux l'ont retirée, elle disparaît (et sort des bilans)
    expect(await getDuelView(id, lea)).toBeNull();
  });

  it("la bataille navale : flottes secrètes, placement en même temps, tirs à tour de rôle", async () => {
    const id = must(await challenge(lea, sam, "bataille"));
    must(await answerChallenge(id, sam, true));
    const placing = (await getDuelView(id, lea))!;
    expect(placing).toMatchObject({ status: "playing", myTurn: true }); // les deux posent leur flotte
    expect((await getDuelView(id, sam))!.myTurn).toBe(true);
    expect(await waitingForMe(sam)).toBeGreaterThanOrEqual(1);
    expect((await playMove(id, lea, { t: "fire", cell: 0 })).ok).toBe(false); // pas avant d'avoir posé
    expect((await playMove(id, lea, { t: "ready", ships: [] })).ok).toBe(false);

    const leaFleet = defaultFleet();
    const samFleet = randomFleet(((x) => () => (x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296)(31));
    const [a, b] = await Promise.all([playMove(id, lea, { t: "ready", ships: leaFleet }), playMove(id, sam, { t: "ready", ships: samFleet })]);
    expect([a.ok, b.ok]).toEqual([true, true]); // simultanés : les deux passent
    expect((await getDuelView(id, sam))!.myTurn).toBe(false); // l'hôte tire en premier
    expect((await getDuelView(id, lea))!.myTurn).toBe(true);

    // Sam ne voit jamais la flotte de Léa dans ce que le serveur lui envoie.
    const seen = JSON.stringify((await getDuelView(id, sam))!.state);
    for (const ship of leaFleet) expect(seen).not.toContain(JSON.stringify(ship));
    const mine = (await getDuelView(id, sam))!.state as { myFleet: unknown };
    expect(mine.myFleet).toEqual(samFleet);

    expect((await playMove(id, sam, { t: "fire", cell: 0 })).ok).toBe(false); // pas son tour
    must(await playMove(id, lea, { t: "fire", cell: 99 }));
    expect((await playMove(id, lea, { t: "fire", cell: 98 })).ok).toBe(false); // à Sam
    const lv = (await getDuelView(id, lea))!.state as { myShots: { cell: number }[] };
    expect(lv.myShots.map((x) => x.cell)).toEqual([99]);
    must(await resign(id, sam));
    // la partie finie : tout se dévoile
    const end = (await getDuelView(id, lea))!.state as { foeShips: unknown[] };
    expect(end.foeShips.length).toBe(5);
    await removeDuel(id, lea);
    await removeDuel(id, sam);
  });
});
