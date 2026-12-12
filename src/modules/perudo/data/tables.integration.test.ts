/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * Les tables de Perudo : invitations, lancement, dés secrets, tours, départ, bilans, retrait.
 */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { member, notification, perudo, user } from "@/core/db/schema";
import { answerInvite, createTable, getTableVersion, getTableView, leaveTable, listMyTables, perudoRecords, playMove, rematchTable, removeTable, startTable, waitingPerudo } from "./tables";

describe("les tables de Perudo", () => {
  const ids = { users: [] as string[], members: [] as string[] };
  let lea: string;
  let sam: string;
  let zoe: string;
  let noa: string;

  async function someone(name: string) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `perudo-${userId}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId }).returning();
    ids.users.push(userId);
    ids.members.push(m!.id);
    return m!.id;
  }
  const must = (r: { ok: boolean; id?: string; message?: string }) => {
    expect(r.ok, r.message).toBe(true);
    return (r as { id: string }).id;
  };
  const notices = async (who: string, kind: string) => (await db.select().from(notification).where(eq(notification.memberId, who))).filter((n) => n.kind === kind);
  /** Impose les dés de la table, pour que le test sache ce qui se passe. */
  async function setDice(id: string, dice: number[][], turn = 0) {
    await db.update(perudo).set({ state: { seats: dice.length, dice, turn, bid: null, round: 1, last: null, over: false, winner: null } }).where(eq(perudo.id, id));
  }

  beforeAll(async () => {
    lea = await someone("Léa Perudo");
    sam = await someone("Sam Perudo");
    zoe = await someone("Zoé Perudo");
    noa = await someone("Noa Perudo");
  });

  afterAll(async () => {
    if (ids.members.length) {
      await db.delete(notification).where(inArray(notification.memberId, ids.members));
      await db.delete(perudo).where(inArray(perudo.hostId, ids.members));
      await db.delete(member).where(inArray(member.id, ids.members));
    }
    if (ids.users.length) await db.delete(user).where(inArray(user.id, ids.users));
  });

  it("invite de 1 à 3 personnes du club, elles sont prévenues, l'hôte lance avec ceux qui sont venus", async () => {
    expect((await createTable(lea, [])).ok).toBe(false);
    expect((await createTable(lea, [lea])).ok).toBe(false); // soi-même ne compte pas
    expect((await createTable(lea, [sam, zoe, noa, randomUUID()])).ok).toBe(false);
    expect((await createTable(lea, [sam, randomUUID()])).ok).toBe(false); // inconnu
    const id = must(await createTable(lea, [sam, zoe, noa]));
    expect(await notices(sam, "perudo.invited")).toHaveLength(1);
    expect((await getTableView(id, sam))!).toMatchObject({ status: "lobby", isHost: false, myAnswer: "invited", myTurn: true, hostName: "Léa Perudo" });
    expect((await getTableView(id, lea))!.players).toHaveLength(4);
    expect(await getTableView(id, randomUUID())).toBeNull();
    expect(await waitingPerudo(sam)).toBe(1);

    expect((await startTable(id, lea)).ok).toBe(false); // personne n'a rejoint
    expect((await answerInvite(id, lea, true)).ok).toBe(false); // l'hôte n'a rien à répondre
    must(await answerInvite(id, sam, true));
    must(await answerInvite(id, zoe, false));
    expect(await notices(lea, "perudo.accepted")).toHaveLength(1);
    expect(await notices(lea, "perudo.declined")).toHaveLength(1);
    expect((await answerInvite(id, sam, true)).ok).toBe(false); // déjà répondu
    expect((await startTable(id, sam)).ok).toBe(false); // seul l'hôte lance
    must(await startTable(id, lea)); // Noa n'a pas répondu : laissée de côté
    const v = (await getTableView(id, lea))!;
    expect(v).toMatchObject({ status: "playing", myTurn: true });
    expect(v.players.filter((p) => p.seat !== null)).toHaveLength(2);
    expect(v.game!.myDice).toHaveLength(5);
    expect(await notices(sam, "perudo.started")).toHaveLength(1);
    expect((await listMyTables(zoe)).some((t) => t.id === id)).toBe(false); // elle a refusé : plus dans sa liste
    expect((await listMyTables(noa)).some((t) => t.id === id)).toBe(false);
    expect((await answerInvite(id, noa, true)).ok).toBe(false); // trop tard
    must(await leaveTable(id, lea));
    await removeTable(id, lea);
    await removeTable(id, sam);
  });

  it("une partie : dés secrets, chacun son tour, dudo, coups simultanés, départ, bilan, retrait", async () => {
    const id = must(await createTable(lea, [sam, zoe]));
    must(await answerInvite(id, sam, true));
    must(await answerInvite(id, zoe, true));
    must(await startTable(id, lea));
    const lv = await getTableView(id, lea);
    expect(lv!.players.map((p) => p.seat)).toEqual([0, 1, 2]);

    await setDice(id, [[6, 6, 6, 6, 6], [2, 3, 4, 5, 2], [3, 3, 4, 4, 5]]);
    // Sam ne reçoit jamais les dés de Léa ni de Zoé.
    const seen = JSON.stringify((await getTableView(id, sam))!.game);
    expect(seen).not.toContain("[6,6,6,6,6]");
    expect(seen).not.toContain("[3,3,4,4,5]");
    expect((await getTableView(id, sam))!.game!.myDice).toEqual([2, 3, 4, 5, 2]);
    expect((await getTableView(id, sam))!.game!.counts).toEqual([5, 5, 5]);

    expect((await playMove(id, sam, { t: "bid", qty: 2, face: 3 })).ok).toBe(false); // pas son tour
    expect((await playMove(id, lea, { t: "dudo" })).ok).toBe(false); // rien à contester
    expect((await playMove(id, lea, { t: "bid", qty: 1, face: 1 })).ok).toBe(false); // pas d'as en ouverture
    const [a, b] = await Promise.all([playMove(id, lea, { t: "bid", qty: 3, face: 6 }), playMove(id, lea, { t: "bid", qty: 4, face: 6 })]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1); // un seul coup passe
    expect((await getTableView(id, sam))!).toMatchObject({ myTurn: true });
    expect(await notices(sam, "perudo.turn")).toHaveLength(1);
    expect(await waitingPerudo(sam)).toBe(1);

    // Sam surenchérit, Zoé conteste : il y a bien assez de 6 (5 chez Léa) pour le « 4 × 6 »... on regarde la manche dévoilée.
    must(await playMove(id, sam, { t: "bid", qty: 5, face: 6 }));
    must(await playMove(id, zoe, { t: "dudo" }));
    const after = (await getTableView(id, zoe))!;
    expect(after.game!.last).toMatchObject({ kind: "dudo", caller: 2, bidder: 1, count: 5, correct: true, loser: 2 });
    expect(after.game!.last!.dice[0]).toEqual([6, 6, 6, 6, 6]); // dévoilé à tous après le dudo
    expect(after.game!.counts).toEqual([5, 5, 4]);
    expect(after.game!.turn).toBe(2); // le perdant ouvre
    expect(after.game!.myTurn).toBe(true);
    expect((await getTableView(id, sam))!.game!.myDice).not.toEqual([2, 3, 4, 5, 2]); // tout le monde a relancé

    expect(await getTableVersion(id, sam)).toBeGreaterThan(0);
    expect(await getTableVersion(id, noa)).toBeNull();

    // Sam part : sa place disparaît, la partie continue à deux.
    must(await leaveTable(id, sam));
    expect((await getTableView(id, sam))!.myAnswer).toBe("left");
    expect((await playMove(id, sam, { t: "bid", qty: 1, face: 2 })).ok).toBe(false);
    expect((await getTableView(id, lea))!.game!.counts[1]).toBe(0);
    expect((await removeTable(id, lea)).ok).toBe(false); // en cours : on quitte d'abord

    // Zoé part aussi : Léa reste seule, elle gagne.
    const before = (await perudoRecords()).get(`perudo:${lea}`) ?? { won: 0, lost: 0, draw: 0 };
    const beforeSam = (await perudoRecords()).get(`perudo:${sam}`) ?? { won: 0, lost: 0, draw: 0 };
    must(await leaveTable(id, zoe));
    const end = (await getTableView(id, lea))!;
    expect(end).toMatchObject({ status: "done", result: "won", winnerName: "Léa Perudo" });
    expect((await getTableView(id, zoe))!.result).toBe("lost");
    expect(await notices(lea, "perudo.over")).toHaveLength(1); // elle n'a rien joué : elle apprend qu'elle a gagné
    const rec = await perudoRecords();
    expect(rec.get(`perudo:${lea}`)).toEqual({ ...before, won: before.won + 1, draw: 0 });
    expect(rec.get(`perudo:${sam}`)).toMatchObject({ lost: beforeSam.lost + 1 });

    // Retirer de sa liste masque pour soi ; elle disparaît quand tous l'ont retirée.
    must(await removeTable(id, sam));
    expect((await listMyTables(sam)).some((t) => t.id === id)).toBe(false);
    expect((await listMyTables(lea)).some((t) => t.id === id)).toBe(true);
    // revanche : une nouvelle table avec les mêmes joueurs
    const again = must(await rematchTable(id, lea));
    expect((await getTableView(again, sam))!.myAnswer).toBe("invited");
    expect((await getTableView(again, lea))!.players).toHaveLength(3);
    must(await removeTable(again, lea));
    must(await removeTable(id, lea));
    must(await removeTable(id, zoe));
    expect(await getTableView(id, lea)).toBeNull();
  });

  it("une table pas lancée : l'hôte l'annule, un invité déjà arrivé peut repartir", async () => {
    const id = must(await createTable(lea, [sam, zoe]));
    must(await answerInvite(id, sam, true));
    must(await leaveTable(id, sam)); // changé d'avis
    expect((await getTableView(id, sam))!.myAnswer).toBe("declined");
    expect((await startTable(id, lea)).ok).toBe(false); // plus personne
    must(await leaveTable(id, lea)); // l'hôte annule
    expect(await getTableView(id, lea)).toBeNull();
    expect((await notices(zoe, "perudo.invited")).filter((n) => (n.payload as { perudoId?: string }).perudoId === id)).toHaveLength(0); // table annulée : l'invitation disparaît aussi
  });
});
