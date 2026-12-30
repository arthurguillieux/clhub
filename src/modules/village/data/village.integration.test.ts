/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * A home keeps its plot whoever comes and goes, and its house is only changed by those who live there.
 */
import { randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { arcadeScore, child, childParent, recipe, household, householdMember, member, notification, user, villageChest, villageMember, villageHome, villageSnowman, villageWatering } from "@/core/db/schema";
import { addPiece, movePiece, setCats, setFish, turnHouse } from "../domain/edit";
import { isTank } from "../domain/pets";
import { plots } from "../domain/homes";
import { besideOf, numberOf, openSides } from "../domain/grove";
import { freeLots, gateOf, lotOf, PLOT } from "../domain/lots";
import { WELCOME } from "../domain/chests";
import { sendChest, withdrawChest } from "./chests";
import { addNote, editNote, notesOf, removeNote } from "./notes";
import { describeNotification } from "@/core/notifications/describe";
import { beat, leave } from "@/core/presence/registry";
import { takeWaves } from "@/core/presence/waves";
import { listens, speak, voices } from "./voices";
import { waveTo, whisper } from "./waves";
import { today } from "@/core/date";
import { isPlant } from "../domain/plants";
import { waterPlant } from "./plants";
import { albumOf, birthdaysOn, buildSnowman, keepSouvenir, snowmanOf } from "./souvenirs";
import { preview } from "./preview";
import { keepWood, loadPlan, loadVillage, openChest, planOf, raiseHouse, saveBedtime, saveChildLook, saveHouse, saveLook, saveOwnHouse } from "./village";
import { PLAIN_LOOK } from "../domain/look";

describe("the plots", () => {
  it("are kept, and the first free one goes to who arrives", () => {
    const { at, changed } = plots(["a", "c", "d"], new Map([["a", 0], ["b", 1], ["c", 2]]));
    expect([...at]).toEqual([["a", 0], ["c", 2], ["d", 1]]);
    expect([...changed]).toEqual([["d", 1]]);
  });
});

describe("a house of the village", () => {
  const users: string[] = [];
  let lea: string;
  let sam: string;
  let noe: string;
  let homeId: string;
  const home = async (me: string) => (await loadVillage(me)).homes.find((h) => h.members.includes(me))!;
  const gate = (plot: number | null) => gateOf(lotOf(plot));

  beforeAll(async () => {
    const someone = async (name: string) => {
      const userId = randomUUID();
      await db.insert(user).values({ id: userId, email: `village-${userId}@example.com`, name, emailVerified: true });
      users.push(userId);
      return (await db.insert(member).values({ userId }).returning())[0]!.id;
    };
    [lea, sam, noe] = [await someone("Léa"), await someone("Sam"), await someone("Noé")];
    homeId = (await db.insert(household).values({}).returning())[0]!.id;
    await db.insert(householdMember).values([lea, sam].map((memberId) => ({ householdId: homeId, memberId })));
  });
  afterAll(async () => {
    await db.delete(household).where(eq(household.id, homeId));
    await db.delete(member).where(inArray(member.id, [lea, sam, noe]));
    await db.delete(user).where(inArray(user.id, users));
  });

  it("has no plot until someone who lives there chooses it, then stays there", async () => {
    const seen = async (me: string) => {
      const v = await loadVillage(me);
      const { up, plot } = v.homes.find((h) => h.members.includes(me))!;
      return { up, plot, came: v.people.find((p) => p.id === me)!.came, chests: v.chests.length };
    };
    expect(await seen(lea)).toEqual({ up: false, plot: null, came: false, chests: 0 });
    const { homes, park, play } = await loadVillage(lea);
    const taken = [park, play, ...homes.flatMap((h) => (h.plot === null ? [] : [h.plot]))];
    const [first, second, third] = freeLots(taken) as [number, number, number];
    // Not one of those that are offered.
    expect(await raiseHouse(lea, 5000)).toBe("taken");
    // Nor the park and the children's, that stay where they are.
    expect(play).not.toBe(park);
    for (const kept of [park, play]) expect(await raiseHouse(lea, kept)).toBe("taken");
    expect(await loadVillage(noe)).toMatchObject({ park, play });
    expect((await seen(lea)).up).toBe(false);
    expect(await raiseHouse(lea, second)).toBe("up");
    expect(await seen(lea)).toMatchObject({ up: true, plot: second, came: true });
    expect((await seen(lea)).chests).toBeGreaterThan(0);
    expect(await seen(sam)).toMatchObject({ up: true, plot: second, came: false }); // under the same roof
    expect(await seen(noe)).toMatchObject({ up: false, plot: null });
    expect(await raiseHouse(noe, second)).toBe("taken");
    // Once it stands, asking again moves nothing.
    const at = (await db.select().from(villageMember).where(eq(villageMember.memberId, lea)))[0]!.raisedAt;
    expect(await raiseHouse(lea, third)).toBe("up");
    expect((await db.select().from(villageMember).where(eq(villageMember.memberId, lea)))[0]!.raisedAt).toEqual(at);
    expect((await seen(lea)).plot).toBe(second);
    // Unless they move, with all they have; the plot they leave is free again.
    expect(await raiseHouse(lea, second, true)).toBe("taken");
    expect(await raiseHouse(lea, third, true)).toBe("up");
    expect(await seen(sam)).toMatchObject({ up: true, plot: third });
    expect(await raiseHouse(lea, second, true)).toBe("up");
    await raiseHouse(sam);
    // Without a wish, the nearest to the Agora.
    await raiseHouse(noe);
    expect((await seen(noe)).plot).toBe(first);
  });

  it("keeps the plot beside it as a wood, that nobody else may choose, until it is given back or they move", async () => {
    const { plot } = await home(lea);
    const v = await loadVillage(lea);
    const lived = v.homes.flatMap((h) => (h.plot === null ? [] : [h.plot]));
    const [side] = openSides(lotOf(plot), [v.park, v.play, ...lived].map(lotOf)).filter((s) => numberOf(besideOf(lotOf(plot), s)) !== null);
    const wood = numberOf(besideOf(lotOf(plot), side!))!;
    expect(await keepWood(lea, side!)).toBe("done");
    expect(await home(sam)).toMatchObject({ plot, wood: side });
    expect(await raiseHouse(noe, wood, true)).toBe("taken");
    expect((await home(noe)).plot).not.toBe(wood);
    // Where someone lives, no wood; and only for those who have a house.
    const [beside] = (["est", "ouest", "nord", "sud"] as const).filter((s) => lived.includes(numberOf(besideOf(lotOf(plot), s)) ?? -1));
    if (beside) expect(await keepWood(lea, beside)).toBe("taken");
    expect(await keepWood(randomUUID(), "est")).toBe("no");
    expect(await keepWood(lea, null)).toBe("done");
    expect((await home(lea)).wood).toBeNull();
    // They move: the wood stays behind, for whoever wants the plot.
    await keepWood(lea, side!);
    const [other] = freeLots([v.park, v.play, wood, ...lived]);
    expect(await raiseHouse(lea, other, true)).toBe("up");
    expect(await home(lea)).toMatchObject({ plot: other, wood: null });
    expect(await raiseHouse(lea, plot!, true)).toBe("up");
  });

  it("gives a plot to one home only when two people want it at the same moment", async () => {
    const more: string[] = [];
    try {
      const two = [];
      for (const name of ["Nour", "Ali"]) {
        const userId = randomUUID();
        more.push(userId);
        await db.insert(user).values({ id: userId, email: `village-${userId}@example.com`, name, emailVerified: true });
        two.push((await db.insert(member).values({ userId }).returning())[0]!.id);
      }
      const now = await loadVillage(lea);
      const [plot] = freeLots([now.park, now.play, ...now.homes.flatMap((h) => (h.plot === null ? [] : [h.plot]))]);
      expect((await Promise.all(two.map((id) => raiseHouse(id, plot)))).sort()).toEqual(["taken", "up"]);
    } finally {
      await db.delete(member).where(inArray(member.userId, more));
      await db.delete(user).where(inArray(user.id, more));
    }
  });

  it("keeps its plot while others arrive and several visitors look at once", async () => {
    const { plot } = await home(lea);
    const more: string[] = [];
    try {
      for (let n = 0; n < 4; n++) {
        const looking = [loadVillage(lea), loadVillage(noe)];
        const userId = randomUUID();
        more.push(userId);
        await db.insert(user).values({ id: userId, email: `village-${userId}@example.com`, name: "Nour", emailVerified: true });
        const id = (await db.insert(member).values({ userId }).returning())[0]!.id;
        looking.push(raiseHouse(id).then(() => loadVillage(id)));
        const seen = await Promise.all([...looking, loadVillage(sam), loadVillage(lea), loadVillage(noe)]);
        for (const v of seen) expect(v.homes.find((h) => h.id === homeId)!.plot).toBe(plot);
      }
      const rows = await db.select({ plot: villageHome.plot }).from(villageHome).where(eq(villageHome.id, homeId));
      expect(rows).toEqual([{ plot }]);
    } finally {
      await db.delete(member).where(inArray(member.userId, more));
      await db.delete(user).where(inArray(user.id, more));
    }
  }, 20_000);

  it("is saved by those who live there, and by nobody else", async () => {
    const before = await home(lea);
    expect(before).toMatchObject({ id: homeId, members: [lea, sam], rev: 0 });
    const turned = turnHouse(before.house, gate(before.plot))!.house;
    expect(await saveHouse(noe, homeId, turned, 0)).toBe("refused");
    expect(await saveHouse(lea, homeId, { ...turned, hx: PLOT - 1 }, 0)).toBe("refused");
    expect(await saveHouse(lea, homeId, turned, 0)).toBe(1);
    // Sam had it open too: told, rather than undoing what Léa did.
    expect(await saveHouse(sam, homeId, before.house, 0)).toBe("stale");
    const after = await home(sam);
    expect(after).toMatchObject({ plot: before.plot, rev: 1 });
    expect(after.house).toEqual(turned);
    const moved = movePiece(after.house, "in", 0, [3, 3], gate(after.plot))!.house;
    expect(await saveHouse(sam, homeId, moved, 1)).toBe(2);
  });

  it("stays on its plot when someone takes a house of their own, and is there when they come back", async () => {
    const [shared, neighbour] = [await home(lea), await home(noe)];
    await saveOwnHouse(sam, true);
    const own = await home(sam);
    expect(own.id).toBe(sam);
    expect([shared.plot, neighbour.plot]).not.toContain(own.plot);
    expect(await home(lea)).toMatchObject({ plot: shared.plot, rev: 2, members: [lea] });
    expect((await home(noe)).plot).toBe(neighbour.plot);
    expect(await saveHouse(sam, homeId, shared.house, 2)).toBe("refused");
    await saveOwnHouse(sam, false);
    expect(await home(sam)).toMatchObject({ id: homeId, plot: shared.plot, rev: 2 });
  });

  it("only takes a prize once someone there has won it", async () => {
    const { house, plot, rev } = await home(lea);
    const withThrone = addPiece(house, "in", "trone", [3, 3], gate(plot))!.house;
    expect(await saveHouse(lea, homeId, withThrone, rev)).toBe("refused");
    // The first score ever of a game takes its crown: here one far above any other.
    await db.insert(arcadeScore).values({ game: "pigeon", memberId: sam, score: 1_000_000 });
    expect(await saveHouse(lea, homeId, withThrone, rev)).toBe(rev + 1);
    // Won for good: it can still be moved around once the score is gone.
    await db.delete(arcadeScore).where(eq(arcadeScore.memberId, sam));
    const again = movePiece(withThrone, "in", withThrone.items.length - 1, [4, 4], gate(plot))!.house;
    expect(await saveHouse(lea, homeId, again, rev + 1)).toBe(rev + 2);
  });

  it("can come from a file, boards given to those who live there", async () => {
    const plan = structuredClone((await home(noe)).house);
    plan.items = [...plan.items.filter((o) => o.k !== "tableau"), { k: "tableau", x: plan.items.find((o) => o.k === "tableau")!.x, y: plan.items.find((o) => o.k === "tableau")!.y, c: 0, r: plan.items.find((o) => o.k === "tableau")!.r, w: "2" }];
    plan.wall = 1;
    expect(await loadPlan(lea, { rooms: "none" })).toBe(false);
    expect(await loadPlan(lea, plan)).toBe(true);
    const { house } = await home(lea);
    expect(house.wall).toBe(1);
    expect(house.items.filter((o) => o.k === "tableau").map((o) => o.w).sort()).toEqual([lea, sam].sort());
  });

  it("is given what its chests hold, once one of its people has opened them", async () => {
    const { house, plot, rev } = await home(sam);
    const withFlag = addPiece(house, "out", "drapeau", [2, 2], gate(plot))!.house;
    expect(await saveHouse(sam, homeId, withFlag, rev)).toBe("refused");
    expect((await loadVillage(lea)).chests[0]!.id).toBe(WELCOME);
    expect(await openChest(lea, WELCOME)).toBe(true);
    expect(await openChest(lea, WELCOME)).toBe(false);
    // Sam, who had the house open too, still has theirs to open.
    const now = await home(sam);
    expect(now.rev).toBe(rev + 1);
    expect(await saveHouse(sam, homeId, addPiece(now.house, "out", "drapeau", [2, 2], gate(plot))!.house, rev + 1)).toBe(rev + 2);
    expect((await loadVillage(sam)).chests[0]!.id).toBe(WELCOME);

    const [before] = await db.select().from(villageChest).where(eq(villageChest.title, "Test : des oiseaux"));
    expect(before).toBeUndefined();
    try {
      expect(await sendChest({ title: "Test : rien", text: "", pieces: ["in:canape"] }, lea)).toBeNull();
      await sendChest({ title: "Test : des oiseaux", text: "", pieces: ["in:cage"] }, lea);
      const [chest] = await db.select().from(villageChest).where(eq(villageChest.title, "Test : des oiseaux"));
      expect((await loadVillage(noe)).chests.map((c) => c.id)).toContain(chest!.id);
      expect(await openChest(lea, chest!.id)).toBe(true);
      await withdrawChest(chest!.id);
      expect((await loadVillage(noe)).chests.map((c) => c.id)).not.toContain(chest!.id);
      expect((await loadVillage(sam)).granted).toContain("in:cage"); // who opened it keeps it, for the whole home
    } finally {
      await db.delete(villageChest).where(eq(villageChest.title, "Test : des oiseaux"));
      await db.delete(notification).where(sql`${notification.kind} = 'village.chest' and ${notification.payload}->>'title' = 'Test : des oiseaux'`);
    }
  });

  it("is never an old one kept in memory, even when it starts again from the first save", async () => {
    const first = await home(noe);
    const save = (wall: number) => saveHouse(noe, noe, { ...first.house, wall }, 0);
    for (const wall of [1, 2]) {
      await db.delete(villageHome).where(eq(villageHome.id, noe));
      await loadVillage(noe); // a plot again
      expect(await save(wall)).toBe(1);
      expect((await home(noe)).house.wall).toBe(wall);
    }
    await db.delete(villageHome).where(eq(villageHome.id, noe));
  });

  it("fills the store of a house nobody has furnished", async () => {
    const bare = await home(noe);
    expect(bare.house.yard).toEqual([]);
    expect(await openChest(noe, WELCOME)).toBe(true);
    const { house } = await home(noe);
    expect(house.items).toEqual(bare.house.items);
    expect(house.store.length).toBeGreaterThan(3);
    expect(house.ystore.length).toBeGreaterThan(0);
  });

  it("has a cork board anyone can write on, and only its people can clear", async () => {
    expect(await addNote(homeId, { id: noe, name: "Noé" }, "  Coucou !  ", 1)).toBe(true);
    expect(await addNote(homeId, { id: noe, name: "Noé" }, "   ", 1)).toBe(false);
    expect(await addNote(randomUUID(), { id: noe, name: "Noé" }, "Perdu", 1)).toBe(false);
    const [note] = await notesOf(homeId, lea);
    expect(note).toMatchObject({ author: "Noé", text: "Coucou !", color: 1, mine: false, removable: true });
    expect((await loadVillage(sam)).notes[homeId]).toEqual([1]);
    expect(await editNote(note!.id, lea, "Pas de moi", 0)).toBe(false);
    expect(await editNote(note!.id, noe, "Salut !", 0)).toBe(true);
    await addNote(homeId, { id: lea, name: "Léa" }, "Bienvenue", 2);
    const hers = (await notesOf(homeId, noe)).find((n) => n.author === "Léa")!;
    expect(hers.removable).toBe(false);
    await removeNote(hers.id, noe);
    expect(await notesOf(homeId, noe)).toHaveLength(2);
    // The board of the Agora is everyone's: each takes down their own, an admin any.
    expect(await addNote("agora", { id: noe, name: "Noé" }, "Qui vient au marché ?", 2)).toBe(true);
    const shared = (await notesOf("agora", lea)).find((n) => n.text === "Qui vient au marché ?")!;
    expect(shared.removable).toBe(false);
    expect((await notesOf(homeId, lea)).some((n) => n.id === shared.id)).toBe(false);
    await removeNote(shared.id, lea);
    expect((await notesOf("agora", noe)).find((n) => n.id === shared.id)?.removable).toBe(true);
    await removeNote(shared.id, lea, true);
    expect((await notesOf("agora", noe)).some((n) => n.id === shared.id)).toBe(false);
    await removeNote(note!.id, sam);
    expect((await notesOf(homeId, lea)).map((n) => n.text)).toEqual(["Bienvenue"]);
  });

  it("says hello to who is there, and leaves a word in the bell of who isn't", async () => {
    const as = (id: string, name: string) => ({ id, name, image: null });
    const bell = (id: string) => db.select().from(notification).where(and(eq(notification.memberId, id), eq(notification.kind, "village.wave")));
    // Not open to members yet: it would give the village away.
    expect(await waveTo(as(lea, "Léa"), noe, false)).toBe("no");
    await db.update(member).set({ role: "admin" }).where(inArray(member.id, [lea, noe]));
    await db.delete(villageMember).where(eq(villageMember.memberId, noe));
    // An admin who hasn't gone in yet mustn't learn of it from the bell either.
    expect(await waveTo(as(lea, "Léa"), noe, false)).toBe("no");
    await addNote(noe, { id: lea, name: "Léa" }, "Coucou", 1);
    expect(await db.select().from(notification).where(eq(notification.memberId, noe))).toHaveLength(0);
    for (const id of [lea, noe]) await saveLook(id, PLAIN_LOOK);
    await addNote(noe, { id: lea, name: "Léa" }, "Je repasse demain. ".repeat(8), 2);
    expect(await db.select().from(notification).where(and(eq(notification.memberId, noe), eq(notification.kind, "village.note")))).toHaveLength(1);
    const seen = await loadVillage(noe);
    expect(seen.unread).toBe(1);
    // Enough of it to be read from the door, no more.
    expect(seen.words[noe]).toMatchObject({ author: "Léa", color: 2 });
    expect(seen.words[noe]!.text.length).toBeLessThanOrEqual(61);
    expect((await loadVillage(lea)).unread).toBe(0);
    await notesOf(noe, noe);
    expect((await loadVillage(noe)).unread).toBe(0);
    beat(as(noe, "Noé"), "/jeux/salon/solitaire");
    try {
      expect(await waveTo(as(lea, "Léa"), noe, false)).toBe("now");
      expect(await waveTo(as(lea, "Léa"), noe, false)).toBe("again");
      expect(takeWaves(noe)).toMatchObject([{ from: lea, name: "Léa", reply: false }]);
      expect(await bell(noe)).toHaveLength(0);
      // Léa has gone in the meantime.
      expect(await waveTo(as(noe, "Noé"), lea, true)).toBe("later");
      expect(await waveTo(as(noe, "Noé"), lea, true)).toBe("again");
      expect(await bell(lea)).toMatchObject([{ payload: { byName: "Noé", byId: noe } }]);
      expect(await waveTo(as(lea, "Léa"), lea, false)).toBe("no");

      // A line for him alone: on the page he is on; over her head if he's in the village; in his bell once he has gone.
      expect(await whisper(as(lea, "Léa"), noe, "  Tu viens\n jouer ? ")).toBe("now");
      expect(takeWaves(noe)).toMatchObject([{ from: lea, text: "Tu viens jouer ?" }]);
      expect(voices(noe)[lea]).toMatchObject({ text: "Tu viens jouer ?", to: noe, told: true });
      expect(voices(sam)[lea]).toBeUndefined();
      listens(noe);
      expect(await whisper(as(lea, "Léa"), noe, "Je suis à la mare")).toBe("now");
      expect(takeWaves(noe)).toEqual([]);
      expect(voices(noe)[lea]).toMatchObject({ text: "Je suis à la mare", to: noe });
      expect(voices(noe)[lea]!.told).toBeUndefined();
      expect(await whisper(as(noe, "Noé"), lea, "J'arrive")).toBe("later");
      const [last] = (await bell(lea)).filter((n) => (n.payload as { text?: string }).text);
      expect(describeNotification(last!)).toBe("💬 Noé t'a dit : « J'arrive »");
      for (const [to, text] of [[lea, "Moi"], [noe, "  "], ["personne", "Ohé"], [randomUUID(), "Ohé"]]) expect(await whisper(as(lea, "Léa"), to!, text!)).toBe("no");
    } finally {
      speak(lea, "");
      leave(noe);
      await db.update(member).set({ role: "member" }).where(inArray(member.id, [lea, noe]));
    }
  });

  it("takes the plan of another house, and keeps the one it replaces", async () => {
    const before = await planOf(noe);
    expect(before).not.toBeNull();
    const plan = JSON.parse(JSON.stringify(await planOf(lea)));
    expect(await loadPlan(noe, plan)).toBe(true);
    expect((await home(noe)).house.rooms).toEqual((await home(lea)).house.rooms);
    expect(await loadPlan(noe, JSON.parse(JSON.stringify(before)))).toBe(true);
    expect((await home(noe)).house.rooms).toEqual(before!.rooms);
    expect(await planOf(randomUUID())).toBeNull();
  });

  it("opens the recipe book on the recipes of the house", async () => {
    const [r] = await db.insert(recipe).values({ createdById: sam, title: "Essai du village", servings: 4, ingredients: "Farine\nŒufs", instructions: "Mélanger. ".repeat(200) }).returning();
    try {
      const book = (await preview("recettes", { id: noe, admin: false }, homeId, null))!.recipes!;
      expect(book[0]).toMatchObject({ title: "Essai du village", author: "Sam", servings: 4, ingredients: "Farine\nŒufs", cut: true });
      expect(book[0]!.instructions.length).toBeLessThan(720);
    } finally {
      await db.delete(recipe).where(eq(recipe.id, r!.id));
    }
  });

  it("fills an album, one of each, each their own", async () => {
    for (const k of ["gland", "plume", "gland"]) expect(await keepSouvenir(lea, k)).toBe(true);
    expect(await keepSouvenir(lea, "inconnu")).toBe(false);
    const { souvenirs } = await loadVillage(lea);
    expect(souvenirs.map((s) => s.k)).toEqual(["gland", "plume"]);
    expect(souvenirs[0]!.day).toBe(today());
    expect(await albumOf(sam)).toEqual([]);
  });

  it("builds one snowman a day, a part each, whoever is first", async () => {
    // The one of the real club, if it has begun today, is put back.
    const kept = await db.select().from(villageSnowman);
    await db.delete(villageSnowman);
    try {
      await db.insert(villageSnowman).values({ day: "2020-01-01", step: 1, memberId: sam });
      expect(await buildSnowman(lea, 2)).toEqual([]);
      const two = await Promise.all([buildSnowman(lea, 1), buildSnowman(noe, 1)]);
      const first = (await snowmanOf(today()))[0]!;
      for (const seen of two) expect(seen).toEqual([first]);
      expect(await snowmanOf("2020-01-01")).toEqual([]);
      for (const [n, who] of [sam, lea, noe, sam].entries()) await buildSnowman(who, n + 2);
      const whole = [first, sam, lea, noe, sam];
      expect(await buildSnowman(lea, 6)).toEqual(whole);
      expect((await loadVillage(noe)).snowman).toEqual(whole);
    } finally {
      await db.delete(villageSnowman);
      if (kept.length) await db.insert(villageSnowman).values(kept);
    }
  });

  it("has plants that anyone in the village may water", async () => {
    const before = await home(lea);
    const planted = addPiece({ ...before.house, items: before.house.items.filter((o) => !isPlant(o.k)) }, "in", "monstera", [1, 1], gate(before.plot))!.house;
    expect(await saveHouse(lea, homeId, planted, before.rev)).toBe(before.rev + 1);
    const dry = async () => (await loadVillage(noe)).thirsty[before.id];
    expect(await dry()).toEqual(["monstera#0"]);
    // Neither a plant that isn't there nor a home that isn't one.
    expect(await waterPlant(before.id, "cactus#0")).toBe(false);
    expect(await waterPlant("nowhere", "monstera#0")).toBe(false);
    expect(await dry()).toEqual(["monstera#0"]);
    // Noé is a neighbour, and touches it twice.
    expect(await Promise.all([waterPlant(before.id, "monstera#0"), waterPlant(before.id, "monstera#0")])).toEqual([true, true]);
    expect(await dry()).toBeUndefined();
  });

  it("keeps the animals one adopts, no cat placed like a chair, and an aquarium clean on its first day", async () => {
    const before = await home(lea);
    const house = setFish(setCats(before.house, [{ n: "Moka", c: 0 }]).house, [{ n: "Bulle", c: 1 }])!.house;
    house.items = [...house.items, { k: "chat", x: 0, y: 0, c: 0, r: 0 }];
    expect(await saveHouse(lea, homeId, house, before.rev)).toBe(before.rev + 1);
    const now = (await loadVillage(noe)).homes.find((h) => h.id === before.id)!.house;
    expect([now.cats, now.fish]).toEqual([[{ n: "Moka", c: 0 }], [{ n: "Bulle", c: 1 }]]);
    expect(now.items.some((o) => o.k === "chat")).toBe(false);
    const tank = now.items.find((o) => isTank(o.k))!;
    const green = async () => ((await loadVillage(noe)).thirsty[before.id] ?? []).filter((id) => isTank(id.split("#")[0]!));
    expect(await green()).toEqual([]);
    // Days later its water has turned; whoever comes by may clean it.
    await db.update(villageWatering).set({ day: "2026-01-01" }).where(eq(villageWatering.homeId, before.id));
    expect(await green()).toEqual([`${tank.k}#0`]);
    expect(await waterPlant(before.id, `${tank.k}#0`)).toBe(true);
    expect(await green()).toEqual([]);
  });

  it("puts a child to bed when their parents say so, whatever they look like", async () => {
    const { id } = (await db.insert(child).values({ name: "Lou" }).returning())[0]!;
    try {
      await db.insert(childParent).values({ childId: id, memberId: lea });
      const lou = async () => (await home(lea)).kids.find((k) => k.id === id)!;
      expect((await lou()).bed).toBeNull();
      await saveBedtime(id, [20, 7]);
      expect((await lou()).bed).toEqual([20, 7]);
      await saveChildLook(id, PLAIN_LOOK);
      expect(await lou()).toMatchObject({ bed: [20, 7], look: PLAIN_LOOK });
      await saveBedtime(id, null);
      expect(await lou()).toMatchObject({ bed: null, look: PLAIN_LOOK });
    } finally {
      await db.delete(child).where(eq(child.id, id));
    }
  });

  it("knows whose birthday it is, the 29th of February too", async () => {
    const ours = async (day: string) => (await birthdaysOn(day)).filter((id) => [lea, sam, noe].includes(id));
    await db.update(member).set({ birthday: "02-29" }).where(eq(member.id, lea));
    await db.update(member).set({ birthday: "02-28" }).where(eq(member.id, sam));
    expect((await ours("2027-02-28")).sort()).toEqual([lea, sam].sort());
    expect(await ours("2028-02-28")).toEqual([sam]);
    expect(await ours("2028-02-29")).toEqual([lea]);
    expect(await ours("2027-03-01")).toEqual([]);
  });

  it("goes with its household, and leaves its plot", async () => {
    await db.delete(household).where(eq(household.id, homeId));
    expect(await db.select().from(villageHome).where(eq(villageHome.id, homeId))).toHaveLength(0);
    const all = (await loadVillage(lea)).homes;
    // Which plot they get depends on who else has just left: domain/homes.test.ts.
    expect(all.filter((h) => h.members.includes(lea) || h.members.includes(noe)).map((h) => h.members.length)).toEqual([1, 1]);
    const plots = all.filter((h) => h.up).map((h) => h.plot);
    expect(plots).not.toContain(null);
    expect(new Set(plots).size).toBe(plots.length);
  });
});
