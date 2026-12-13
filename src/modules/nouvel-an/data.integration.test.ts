/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * Many guests at once, the menus and who may fill them in, the money announced then spent, next year.
 */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { activity, member, notification, nyeEdition, nyeGuest, nyeTask, recipe, user } from "@/core/db/schema";
import { editFood, removeFood, updateBed, reserveBed, nudge, setBringNothing, confirmPresence, addBed, askBed, answerBed, dropBedRequest, removeBed, setSleepSelf, addDish, takeDish, saveSheet, addFood, setFood, setCoursesHidden, saveInvite, sendNews, applyCore, setCoreMeals, setInvitedMeals, addEmailGuest, markWhatsapp, setPhone, moveMeal, saveMeal, addSuggestedList, addSuggestedTask, setCoreDays, setOpenDays, addExpense, addGuests, assignTask, buildView, createEdition, expenseSpent, getEditionByCode, keepRecipes, markLinkCopied, mayDoMenus, removeDish, removeExpense, removeList, saveDish, saveIngredient, updateAnswer, updateSettings } from "./data";

describe("a nouvel an with its menus", () => {
  const users: string[] = [];
  const members: string[] = [];
  let code: string;

  async function someone(name: string) {
    const id = randomUUID();
    await db.insert(user).values({ id, email: `nye-${id}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId: id }).returning();
    users.push(id);
    members.push(m!.id);
    return { memberId: m!.id, email: `nye-${id}@example.com` };
  }
  const edition = async () => (await getEditionByCode(code))!;
  const look = async () => buildView(await edition(), { organizer: true, memberId: members[0]!, guest: null });
  const guestId = async (name: string) => (await look()).guests.find((g) => g.name === name)!.id;

  beforeAll(async () => {
    const lea = await someone("Léa");
    const made = await createEdition({ hostId: lea.memberId, title: "Nouvel an d'essai", startsOn: "2026-12-31", endsOn: "2027-01-02", fromCode: null });
    if (!made.ok) throw new Error(made.error);
    code = made.code;
  });
  afterAll(async () => {
    await db.delete(nyeEdition).where(inArray(nyeEdition.hostMemberId, members));
    await db.delete(recipe).where(inArray(recipe.createdById, members));
    await db.delete(activity).where(inArray(activity.actorId, members));
    await db.delete(notification).where(inArray(notification.memberId, members));
    await db.delete(member).where(inArray(member.id, members));
    await db.delete(user).where(inArray(user.id, users));
  });

  it("adds a whole list: by account, by a member's address, by mail, without any; doubles once", async () => {
    const sam = await someone("Sam");
    const ines = await someone("Inès");
    const list = [
      { name: "Sam", email: null, memberId: sam.memberId },
      { name: "Nès", email: ines.email, memberId: null },
      { name: "Camille", email: "nye-camille@example.com", memberId: null },
      { name: "Noé", email: null, memberId: null },
    ];
    expect(await addGuests(await edition(), list)).toEqual({ added: 4, already: 0, full: false });
    expect(await addGuests(await edition(), list)).toEqual({ added: 0, already: 4, full: false });
    const v = await look();
    expect(v.guests.find((g) => g.name === "Nès")).toMatchObject({ isMember: true });
    expect(v.guests.find((g) => g.name === "Noé")).toMatchObject({ isMember: false, email: null, invited: false });
    await markLinkCopied(await edition(), await guestId("Noé"));
    await markLinkCopied(await edition(), await guestId("Camille"));
    const after = await look();
    expect(["Noé", "Camille"].map((n) => after.guests.find((g) => g.name === n)!.invitedBy)).toEqual(["link", null]);
  });

  it("the menus: for whoever took on the mission; they fill the shopping and the budget", async () => {
    const e = await edition();
    const camille = await guestId("Camille");
    await updateAnswer(e, camille, { answer: "yes" });
    expect(await mayDoMenus(e, camille)).toBe(false);
    await addSuggestedTask(e, "Élaboration des menus");
    const [task] = (await db.select().from(nyeTask).where(eq(nyeTask.editionId, e.id))).filter((t) => t.menus);
    await assignTask(e, task!.id, camille, true);
    expect(await mayDoMenus(e, camille)).toBe(true);

    const before = await look();
    expect(before.lists.some((l) => l.kind === "menus")).toBe(false);
    const meal = before.meals[0]!;
    await saveDish(e, { id: null, mealId: meal.id, name: "Raclette", pricing: "ingredient", priceCents: null, pricePerPerson: false });
    const dish = (await look()).dishes[0]!;
    await saveIngredient(e, { id: null, dishId: dish.id, name: "Fromage", rule: "person", ratio: 0.2, unit: "kg", priceCents: 1500, priceFor: "unit" });
    const v = await look();
    const list = v.lists.find((l) => l.kind === "menus")!;
    expect([v.meals[0]!.diners, v.dishes[0]!.costCents, list.totalCents, v.budget.totalCents - before.budget.totalCents]).toEqual([2, 600, 600, 600]);

    // The shopping goes with its dishes, not on its own.
    await removeList(e, list.id);
    expect((await look()).dishes).toHaveLength(1);

    // Another edition's dish is out of reach.
    const other = await createEdition({ hostId: members[0]!, title: "Un autre", startsOn: "2027-12-31", endsOn: "2028-01-01", fromCode: null });
    if (!other.ok) throw new Error(other.error);
    const o = (await getEditionByCode(other.code))!;
    expect((await removeDish(o, dish.id)).ok).toBe(false);
    expect((await saveIngredient(o, { id: null, dishId: dish.id, name: "x", rule: "fixed", ratio: 1, unit: "", priceCents: null, priceFor: "total" })).ok).toBe(false);
  });

  it("money announced, then spent for its real amount", async () => {
    const e = await edition();
    const camille = await guestId("Camille");
    await addSuggestedList(await edition(), "Boissons");
    const list = (await look()).lists.find((l) => l.name === "Boissons")!;
    const key = `list:${list.id}`;
    const acc = async () => (await look()).budget.accounts.find((a) => a.guestId === camille)!;
    const start = await acc();
    await addExpense(e, { guestId: camille, label: "Les bières", cents: 1000, lineKey: key, planned: true });
    const planned = await acc();
    expect([planned.dueCents, planned.balanceCents]).toEqual([start.dueCents, start.balanceCents - 1000]);
    const x = (await look()).expenses[0]!;
    await expenseSpent(e, x.id, 1200);
    const spent = await acc();
    expect([spent.dueCents, spent.plannedCents, spent.advancedCents, spent.balanceCents]).toEqual([start.dueCents, 0, 1200, start.balanceCents - 1200]);
    await removeExpense(e, x.id);
    expect((await look()).lists.find((l) => l.id === list.id)!.moreToBuy).toBe(false);
    expect((await acc()).balanceCents).toBe(start.balanceCents);
  });

  it("next year takes the dishes over; after the party they join the recipes, once", async () => {
    const next = await createEdition({ hostId: members[0]!, title: "L'an d'après", startsOn: "2027-12-31", endsOn: "2028-01-02", fromCode: code });
    if (!next.ok) throw new Error(next.error);
    const copy = await buildView((await getEditionByCode(next.code))!, { organizer: true, memberId: members[0]!, guest: null });
    expect(copy.dishes.map((d) => d.name)).toEqual(["Raclette"]);
    expect(copy.lists.find((l) => l.kind === "menus")!.items).toMatchObject([{ name: "Fromage", dishId: copy.dishes[0]!.id }]);

    const s = { title: "Nouvel an d'essai", place: "", message: "", paymentInfo: "", headcountOverride: null };
    await updateSettings(await edition(), { ...s, startsOn: "2027-12-31", endsOn: "2028-01-02" });
    expect((await keepRecipes(await edition(), members[0]!)).ok).toBe(false);
    await updateSettings(await edition(), { ...s, startsOn: "2024-12-31", endsOn: "2025-01-02" });
    expect(await keepRecipes(await edition(), members[0]!)).toEqual({ ok: true, kept: 1 });
    expect(await keepRecipes(await edition(), members[0]!)).toEqual({ ok: true, kept: 0 });
    expect(await db.select({ title: recipe.title, newYear: recipe.newYear }).from(recipe).where(eq(recipe.createdById, members[0]!))).toEqual([{ title: "Raclette", newYear: "Nouvel an d'essai" }]);
    expect(await db.select().from(nyeGuest).where(eq(nyeGuest.editionId, (await edition()).id))).toHaveLength(5);
  });
  it("starts new guests on the core days, keeps others out of the rest, and prefills a member's diet from their profile", async () => {
    const eve = await someone("Véro");
    await db.update(member).set({ dietaryTags: ["vegetarien"], dietaryNotes: "pas de coriandre" }).where(eq(member.id, eve.memberId));
    // The party runs 31 → 2; most are asked for the 31st and the 1st.
    const first = await edition();
    await updateSettings(first, { title: first.title, startsOn: "2026-12-31", endsOn: "2027-01-02", place: "", message: "", paymentInfo: "", headcountOverride: null });
    await setCoreDays(await edition(), ["2026-12-31", "2027-01-01"]);
    await addGuests(await edition(), [{ name: "Véro", email: null, memberId: eve.memberId }, { name: "Bastien", email: null, memberId: null }]);
    const v = await look();
    const vero = v.guests.find((g) => g.name === "Véro")!;
    expect(vero).toMatchObject({ openDays: ["2026-12-31", "2027-01-01"], days: ["2026-12-31", "2027-01-01"], diet: "Végétarien · pas de coriandre" });
    // She cannot take the 2nd by herself; an organizer can open it for her.
    await updateAnswer(await edition(), vero.id, { days: ["2026-12-31", "2027-01-01", "2027-01-02"] });
    expect((await look()).guests.find((g) => g.id === vero.id)!.days).toEqual(["2026-12-31", "2027-01-01"]);
    await setOpenDays(await edition(), vero.id, null);
    await updateAnswer(await edition(), vero.id, { days: null });
    expect((await look()).guests.find((g) => g.id === vero.id)).toMatchObject({ openDays: null, days: null });
    // Shortening the party drops the empty meals of the day that goes, and the day from the guests' choices.
    const e = await edition();
    await updateSettings(e, { title: e.title, startsOn: "2026-12-31", endsOn: "2027-01-01", place: "", message: "", paymentInfo: "", headcountOverride: null });
    const after = await look();
    expect(after.days).toEqual(["2026-12-31", "2027-01-01"]);
    expect(after.meals.every((m) => after.days.includes(m.day))).toBe(true);
  });
  it("moves a meal within its day, and keeps who comes to which meal and what they bring", async () => {
    const e0 = await edition();
    await updateSettings(e0, { title: e0.title, startsOn: "2026-12-31", endsOn: "2027-01-02", place: "", message: "", paymentInfo: "", headcountOverride: null });
    const names = async () => (await look()).meals.filter((m) => m.day === "2027-01-02").map((m) => m.label);
    // The day that just appeared comes with its three meals.
    expect(await names()).toEqual(["Petit déjeuner", "Déjeuner", "Dîner"]);
    for (const label of ["Apéro", "Galette"]) expect(await saveMeal(await edition(), { id: null, day: "2027-01-02", label, menu: "" })).toEqual({ ok: true });
    // A moment places itself when it arrives; a meal with its own name arrives last; both move by hand.
    expect(await names()).toEqual(["Petit déjeuner", "Déjeuner", "Apéro", "Dîner", "Galette"]);
    const galette = (await look()).meals.find((m) => m.label === "Galette")!.id;
    await moveMeal(await edition(), galette, -1);
    expect(await names()).toEqual(["Petit déjeuner", "Déjeuner", "Apéro", "Galette", "Dîner"]);
    const id = (await look()).meals.find((m) => m.day === "2027-01-02" && m.label === "Petit déjeuner")!.id;
    await moveMeal(await edition(), id, 1);
    expect((await names())[1]).toBe("Petit déjeuner");
    await moveMeal(await edition(), id, -1);

    const g = await guestId("Camille");
    await updateAnswer(await edition(), g, { answer: "yes", days: null });
    const before = (await look()).meals.find((m) => m.id === id)!.diners;
    await updateAnswer(await edition(), g, { meals: (await look()).meals.filter((m) => m.id !== id).map((m) => m.id) });
    expect((await look()).meals.find((m) => m.id === id)!.diners).toBe(before - 1);
    await addDish(await edition(), { mealId: id, name: "des viennoiseries", guestId: g, idea: false });
    await addDish(await edition(), { mealId: id, name: "un paquet de chips", guestId: null, idea: true });
    const mine = async () => (await look()).dishes.filter((d) => d.mealId === id);
    expect((await mine()).map((d) => [d.name, d.guestId === g, d.idea])).toEqual([["des viennoiseries", true, false], ["un paquet de chips", false, true]]);
    await takeDish(await edition(), (await mine())[1]!.id, g);
    expect((await mine())[1]).toMatchObject({ guestId: g, idea: false });
  });
  it("keeps the numbers for WhatsApp: the profile's for a member, the typed one otherwise, never for guests", async () => {
    const paul = await someone("Paul");
    await db.update(member).set({ phone: "06 11 22 33 44" }).where(eq(member.id, paul.memberId));
    await addGuests(await edition(), [{ name: "Paul", email: null, memberId: paul.memberId }, { name: "Marie", email: null, memberId: null, phone: "+32 470 12 34 56" }]);
    const phones = async () => Object.fromEntries((await look()).guests.map((g) => [g.name, g.phone]));
    expect(await phones()).toMatchObject({ Paul: "06 11 22 33 44", Marie: "+32 470 12 34 56" });
    expect(await addEmailGuest(await edition(), "Zoé", "nye-zoe@example.com", false, "pas un numéro")).toMatchObject({ ok: false });
    const marie = await guestId("Marie");
    expect(await setPhone(await edition(), marie, "12")).toMatchObject({ ok: false });
    await setPhone(await edition(), marie, "");
    expect((await phones()).Marie).toBeNull();
    await markWhatsapp(await edition(), marie);
    expect((await look()).guests.find((g) => g.id === marie)).toMatchObject({ invited: true, invitedBy: "whatsapp" });
    const asGuest = await buildView(await edition(), { organizer: false, memberId: null, guest: null });
    expect(asGuest.guests.every((g) => g.phone === null)).toBe(true);
  });
  it("invites meal by meal: nobody sits at a meal they aren't invited to, and the usual meals apply to all", async () => {
    const meals = async () => (await look()).meals;
    const id = async (day: string, label: string) => (await meals()).find((m) => m.day === day && m.label === label)!.id;
    const eve = (await meals()).find((m) => m.day === "2026-12-31")!.id;
    const breakfast = await id("2027-01-01", "Petit déjeuner");
    const lunch = await id("2027-01-01", "Déjeuner");
    const g = await guestId("Camille");
    await updateAnswer(await edition(), g, { answer: "yes", meals: null, days: null });
    const before = (await meals()).find((m) => m.id === breakfast)!.diners;
    expect(await setInvitedMeals(await edition(), g, [eve, lunch], [])).toEqual({ ok: true });
    const camille = async () => (await look()).guests.find((x) => x.id === g)!;
    expect((await camille()).invitedTo).toEqual([eve, lunch]);
    expect((await camille()).openDays).toEqual(["2026-12-31", "2027-01-01"]);
    expect((await meals()).find((m) => m.id === breakfast)!.diners).toBe(before - 1);
    expect(await setInvitedMeals(await edition(), g, [], [])).toMatchObject({ ok: false });

    // What most are invited to: new guests start with it, and it can be applied to everyone.
    await setCoreMeals(await edition(), [eve, lunch], []);
    await addGuests(await edition(), [{ name: "Alix", email: null, memberId: null }]);
    expect((await look()).guests.find((x) => x.name === "Alix")!.invitedTo).toEqual([eve, lunch]);
    expect(await applyCore(await edition())).toEqual({ ok: true });
    expect((await look()).guests.every((x) => x.invitedTo.join() === [eve, lunch].join())).toBe(true);
  });
  it("keeps the organizers' invitation, and sends a word to the guests who can be reached", async () => {
    await saveInvite(await edition(), "Viens {prénom} !", "Salut {prénom}, on fête ça.");
    expect(await look()).toMatchObject({ inviteSubject: "Viens {prénom} !", inviteText: "Salut {prénom}, on fête ça." });
    await saveInvite(await edition(), "", "");
    expect(await look()).toMatchObject({ inviteSubject: "", inviteText: "" });
    expect(await sendNews(await edition(), members[0]!, "Léa", { subject: "", text: "x", to: "all" })).toMatchObject({ ok: false });
    const res = await sendNews(await edition(), members[0]!, "Léa", { subject: "L'heure", text: "Salut {prénom}, on commence à 19 h.", to: "all" });
    const guests = (await look()).guests.filter((g) => g.answer !== "no");
    expect(res).toEqual({ ok: true, sent: guests.filter((g) => (g.isMember || g.email) && g.name !== "Léa").length, missed: guests.filter((g) => !g.isMember && !g.email).length });
    expect((await db.select().from(notification).where(inArray(notification.memberId, members))).some((n) => n.kind === "nye.news")).toBe(true);
  }, 60_000);
  it("never sends a guest the days and meals they aren't invited to", async () => {
    const all = (await look()).meals;
    const eve = all.find((m) => m.day === "2026-12-31")!.id;
    const id = await guestId("Camille");
    await setInvitedMeals(await edition(), id, [eve], []);
    const [row] = await db.select().from(nyeGuest).where(eq(nyeGuest.id, id));
    const hers = await buildView(await edition(), { organizer: false, memberId: null, guest: row! });
    expect(hers.days).toEqual(["2026-12-31"]);
    expect(hers.meals.map((m) => m.id)).toEqual([eve]);
    expect([hers.startsOn, hers.endsOn, hers.span.includes("janvier")]).toEqual(["2026-12-31", "2026-12-31", false]);
    expect(hers.dishes.every((d) => d.mealId === eve)).toBe(true);
  });
  it("keeps each one's shopping apart from the shared one, and out of sight when they say so", async () => {
    const g = await guestId("Camille");
    const meal = (await look()).meals.find((m) => m.day === "2026-12-31")!.id;
    await addDish(await edition(), { mealId: meal, name: "Gratin", guestId: g, idea: false });
    const gratin = (await look()).dishes.find((d) => d.name === "Gratin")!.id;
    await saveSheet(await edition(), gratin, { name: "Gratin", kind: "dish", amount: "", duration: "", category: "Plat", parts: 6, needs: ["oven", "inconnu"], suits: ["vegetarian"], note: "", steps: "Au four." });
    for (const name of ["Courgettes", "Crème"]) await addFood(await edition(), { dishId: gratin, guestId: g, name, quantity: 2, unit: "", scope: "dish", category: "", priceCents: null });
    const lines = async () => (await look()).dishes.find((d) => d.id === gratin)!.ingredients;
    expect((await look()).dishes.find((d) => d.id === gratin)).toMatchObject({ parts: 6, needs: ["oven"], suits: ["vegetarian"] });
    const [zucchini, cream] = await lines();
    await setFood(await edition(), zucchini!.id, { scope: "mine", guestId: g });
    await setFood(await edition(), cream!.id, { scope: "common", category: "Frais" });
    const shared = (await look()).lists.find((l) => l.kind === "menus")!.items.map((i) => i.name);
    expect([shared.includes("Crème"), shared.includes("Courgettes")]).toEqual([true, false]);
    expect((await look()).courses.find((c) => c.guestId === g)!.items.map((i) => i.name)).toEqual(["Courgettes"]);
    await setCoursesHidden(await edition(), g, true);
    const organizers = await look();
    expect(organizers.courses.some((c) => c.guestId === g)).toBe(false);
    expect(organizers.dishes.find((d) => d.id === gratin)!.ingredients.map((i) => i.name)).toEqual(["Crème"]);
    const [row] = await db.select().from(nyeGuest).where(eq(nyeGuest.id, g));
    const hers = await buildView(await edition(), { organizer: false, memberId: null, guest: row! });
    expect(hers.courses.find((c) => c.guestId === g)!.items).toHaveLength(1);
  });
  it("gives a bed only with its owner's yes, and its address only then", async () => {
    const host = await guestId("Camille");
    const asker = await guestId("Léa");
    const other = (await look()).guests.find((g) => g.id !== host && g.id !== asker)!.id;
    await addBed(await edition(), { ownerGuestId: host, kind: "place", label: "Canapé", qty: 1, address: "3 rue des Tests", note: "" });
    const bed = (await look()).beds.find((b) => b.label === "Canapé")!.id;
    const seen = async (id: string) => {
      const [row] = await db.select().from(nyeGuest).where(eq(nyeGuest.id, id));
      return (await buildView(await edition(), { organizer: false, memberId: null, guest: row! })).beds.find((b) => b.id === bed)!;
    };
    await setSleepSelf(await edition(), asker, true);
    await askBed(await edition(), bed, asker, "le 31 seulement");
    expect(await seen(asker)).toMatchObject({ address: null, myRequest: "asked", left: 1, requests: [] });
    expect((await seen(host)).requests.map((r) => [r.name, r.status])).toEqual([["Léa", "asked"]]);
    expect((await look()).sleepSelf).not.toContain(asker);
    // The organizers follow the requests of an offer that isn't theirs, without its address.
    const boss = (await look()).beds.find((b) => b.id === bed)!;
    expect(boss.requests).toHaveLength(1);
    expect(boss.address).toBeNull();
    await answerBed(await edition(), bed, asker, true);
    expect(await seen(asker)).toMatchObject({ address: "3 rue des Tests", myRequest: "accepted", left: 0 });
    expect((await seen(other)).address).toBeNull();
    expect(await askBed(await edition(), bed, other, "")).toEqual({ ok: false, error: "Il n'y a plus de place." });
    await dropBedRequest(await edition(), bed, asker);
    expect((await seen(asker)).left).toBe(1);
    await removeBed(await edition(), bed);
    expect((await look()).beds.some((b) => b.id === bed)).toBe(false);
  });
  it("corrects and removes a shopping line", async () => {
    const g = await guestId("Camille");
    expect(await addFood(await edition(), { dishId: null, guestId: g, name: "Pain", quantity: 1, unit: "", scope: "mine", category: "", priceCents: null })).toEqual({ ok: true });
    const mine = async () => (await buildView(await edition(), { organizer: true, memberId: null, guest: (await db.select().from(nyeGuest).where(eq(nyeGuest.id, g)))[0]! })).courses.find((c) => c.guestId === g)!.items;
    const line = (await mine()).find((x) => x.name === "Pain")!;
    expect(await editFood(await edition(), line.id, { name: "Pain aux noix", quantity: 2, unit: "miche" })).toEqual({ ok: true });
    expect((await mine()).find((x) => x.id === line.id)).toMatchObject({ name: "Pain aux noix", ratio: 2, unit: "miche" });
    await removeFood(await edition(), line.id);
    expect((await mine()).some((x) => x.id === line.id)).toBe(false);
  });
  it("lets a named person answer for a bed, and keeps a place for someone", async () => {
    const host = await guestId("Zoé").catch(async () => (await look()).guests[0]!.id);
    const all = (await look()).guests.map((g) => g.id).filter((id) => id !== host);
    const [keeper, friend] = [all[0]!, all[1]!];
    const by = { guestId: host, name: "Zoé" };
    await addBed(await edition(), { ownerGuestId: null, managerGuestId: keeper, by, kind: "place", label: "Cabinet", qty: 1, address: "1 rue du Test", note: "" });
    const bed = (await look()).beds.find((b) => b.label === "Cabinet")!.id;
    const seen = async (id: string) => {
      const [row] = await db.select().from(nyeGuest).where(eq(nyeGuest.id, id));
      return (await buildView(await edition(), { organizer: false, memberId: null, guest: row! })).beds.find((b) => b.id === bed)!;
    };
    expect(await seen(keeper)).toMatchObject({ mine: true, mayEdit: true, address: "1 rue du Test", elsewhere: true });
    expect(await seen(friend)).toMatchObject({ mine: false, mayEdit: false, address: null });
    expect(await reserveBed(await edition(), bed, friend, by, true)).toEqual({ ok: true });
    expect(await seen(friend)).toMatchObject({ myRequest: "accepted", address: "1 rue du Test", left: 0 });
    expect(await updateBed(await edition(), bed, { label: "Cabinet psy", qty: 2, address: "2 rue du Test", note: "clé sous le pot" }, by)).toEqual({ ok: true });
    expect(await seen(friend)).toMatchObject({ label: "Cabinet psy", address: "2 rue du Test", left: 1, managerGuestId: keeper });
    await removeBed(await edition(), bed);
  });
  it("follows what is missing and reminds only those it concerns", async () => {
    const id = await guestId("Camille");
    await updateAnswer(await edition(), id, { answer: "yes" });
    await db.update(nyeGuest).set({ confirmed: false, bringNothing: false }).where(eq(nyeGuest.id, id));
    const missing = async (step: string) => (await look()).following.find((f) => f.step === step)!.missing.includes(id);
    expect(await missing("answer")).toBe(false);
    expect(await missing("meals")).toBe(true);
    const sender = (await edition()).hostMemberId;
    expect(await nudge(await edition(), sender, "Zoé", "meals", id)).toMatchObject({ ok: true, sent: 1 });
    expect((await look()).following.find((f) => f.step === "meals")!.people.find((p) => p.id === id)!.nudgedAt).not.toBeNull();
    // A reminder to many is reported to the organizers (the sender too); one to one person isn't.
    const host = (await edition()).hostMemberId;
    const reports = async () => (await db.select().from(notification).where(eq(notification.memberId, host))).filter((n) => JSON.stringify(n.payload).includes("a envoyé un rappel")).length;
    const before = await reports();
    await nudge(await edition(), sender, "Zoé", "meals", id);
    expect(await reports()).toBe(before);
    expect(await nudge(await edition(), sender, "Zoé", "meals", null)).toMatchObject({ ok: true });
    expect(await reports()).toBe(before + 1);
    await confirmPresence(await edition(), id);
    expect(await missing("meals")).toBe(false);
    expect(await nudge(await edition(), sender, "Zoé", "meals", id)).toEqual({ ok: false, error: "Il ne manque rien à personne pour ça." });
    await setBringNothing(await edition(), id, true);
    expect((await look()).following.find((f) => f.step === "bring")?.missing.includes(id) ?? false).toBe(false);
    const [row] = await db.select().from(nyeGuest).where(eq(nyeGuest.id, id));
    expect((await buildView(await edition(), { organizer: false, memberId: null, guest: row! })).following).toEqual([]);
  }, 30_000);
});
