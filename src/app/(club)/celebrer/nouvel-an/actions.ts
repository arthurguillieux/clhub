"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { typedEuros } from "@/core/money";
import { flash } from "@/core/ui/flash";
import { KIND_IDS } from "@/modules/nouvel-an/domain/dish";
import { INVITE_LINES } from "@/modules/nouvel-an/domain/invite";
import {
  LIMITS,
  addEmailGuest,
  addExpense,
  addGuests,
  addMemberGuest,
  linkGuestToMember,
  renameGuest,
  unlinkGuest,
  assignTask,
  buildView,
  createEdition,
  declarePaid,
  deleteEdition,
  mayDeleteEdition,
  editionPath,
  expenseOwner,
  expenseSpent,
  findByToken,
  getEditionByCode,
  guestOfMember,
  isOnTask,
  isOrganizer,
  itemCarer,
  keepRecipes,
  markLinkCopied,
  markWhatsapp,
  setPhone,
  mayDoMenus,
  removeCost,
  removeDish,
  removeExpense,
  editExpense,
  removeGuest,
  removeIngredient,
  removeItem,
  removeList,
  removeMeal,
  removeOption,
  removeTask,
  saveCost,
  saveDish,
  saveIngredient,
  saveItem,
  saveList,
  saveMeal,
  saveOption,
  saveTask,
  invitationEvents,
  markOpened,
  sendInvitations,
  sendPaymentMails,
  setCohost,
  setItemCare,
  setMoreToBuy,
  setPlaceByNights,
  moveMeal,
  setModules,
  addSuggestedTask,
  addSuggestedList,
  addDish,
  addBed,
  guestCalled,
  editFood,
  updateBed,
  reserveBed,
  bedOf,
  removeBed,
  askBed,
  answerBed,
  dropBedRequest,
  setSleepSelf,
  setBringNothing,
  confirmPresence,
  nudge,
  saveSheet,
  takeDish,
  dishOwner,
  addFood,
  food,
  setFood,
  removeFood,
  setCoursesHidden,
  dishToRecipes,
  setOpenDays,
  setCoreDays,
  setCoreMeals,
  setInvitedMeals,
  applyCore,
  saveInvite,
  testInvite,
  sendNews,
  setReceived,
  setTaskStatus,
  updateAnswer,
  updateEmailGuest,
  updateSettings,
  type EditionView,
  type Result,
} from "@/modules/nouvel-an/data";

export type NyeResult = { ok: true; view: EditionView; info?: string } | { ok: false; error: string };

const uuid = z.string().uuid();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choisis une date.");
const text = (max: number) => z.string().trim().max(max);
const name = z.string().trim().min(1, "Écris un nom.").max(LIMITS.name);
const cents = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? 0 : typedEuros(v)),
  z.number({ error: "Écris un montant, par exemple 12,50." }).min(0, "Pas de montant négatif.").max(100000).transform((n) => Math.round(n * 100)),
);
const optionalCents = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? null : typedEuros(v)),
  z.number({ error: "Écris un prix, par exemple 10,29." }).min(0).max(100000).transform((n) => Math.round(n * 100)).nullable(),
);
const number = (max: number) => z.preprocess((v) => (typeof v === "string" ? Number(v.replace(",", ".")) : v), z.number({ error: "Écris un nombre." }).min(0).max(max));
const answer = z.enum(["pending", "yes", "maybe", "no"]);
const status = z.enum(["todo", "doing", "done"]);
const rule = z.enum(["fixed", "person", "person_day", "person_meal"]);
const split = z.enum(["presence", "equal", "options"]);
const lineKey = z.string().regex(/^(cost|list):[0-9a-f-]{36}$/);
const email = z.string().trim().toLowerCase().email("Une adresse ne ressemble pas à une adresse mail.").max(200);
const paid = cents.refine((c) => c > 0, "Écris le montant.");

const sheetFields = { kind: z.enum(["", ...KIND_IDS]), category: text(30), parts: z.number().int().min(1).max(500).nullable(), needs: z.array(z.string().max(20)).max(10), suits: z.array(z.string().max(20)).max(10), amount: text(60), duration: text(60), note: text(LIMITS.short), steps: text(LIMITS.text) };

// What a guest may do on their own page (and an organizer for them).
const guestMoves = [
  z.object({ type: z.literal("answer"), guestId: uuid.optional(), answer: answer.optional(), meals: z.array(uuid).max(200).nullable().optional(), days: z.array(day).max(31).nullable().optional(), optionId: uuid.nullable().optional(), diet: text(LIMITS.short).optional(), note: text(LIMITS.short).optional() }),
  z.object({ type: z.literal("takeTask"), taskId: uuid, guestId: uuid.optional(), on: z.boolean() }),
  z.object({ type: z.literal("addDish"), guestId: uuid.optional(), mealId: uuid, name: z.string().trim().min(1, "Dis ce que c'est.").max(120), idea: z.boolean(), menu: z.boolean().optional(), sheet: z.object(sheetFields).optional() }),
  z.object({ type: z.literal("sheet"), id: uuid, name: z.string().trim().min(1, "Dis ce que c'est.").max(120), ...sheetFields }),
  z.object({ type: z.literal("takeDish"), id: uuid, guestId: uuid.optional(), on: z.boolean() }),
  z.object({ type: z.literal("dropDish"), id: uuid }),
  z.object({ type: z.literal("addFood"), dishId: uuid.nullable(), guestId: uuid.optional(), name: z.string().trim().min(1, "Dis ce qu'il faut.").max(80), quantity: z.number().min(0).max(100000), unit: text(30), scope: z.enum(["common", "mine", "dish"]), category: text(30), price: text(20), rule: z.enum(["fixed", "person"]).optional(), priceFor: z.enum(["unit", "total"]).optional() }),
  z.object({ type: z.literal("setFood"), id: uuid, guestId: uuid.optional(), scope: z.enum(["common", "mine", "dish"]).optional(), category: text(30).optional(), bought: z.boolean().optional() }),
  z.object({ type: z.literal("removeFood"), id: uuid }),
  z.object({ type: z.literal("editFood"), id: uuid, name: z.string().trim().min(1, "Dis ce qu'il faut.").max(80), quantity: z.number().min(0).max(100000), unit: text(30) }),
  z.object({ type: z.literal("coursesHidden"), hidden: z.boolean() }),
  z.object({ type: z.literal("addBed"), common: z.boolean(), managerId: uuid.nullable().optional(), kind: z.enum(["place", "gear"]), label: z.string().trim().min(1, "Dis ce que c'est.").max(80), qty: z.number().int().min(1).max(50), address: text(200), note: text(200) }),
  z.object({ type: z.literal("removeBed"), id: uuid }),
  z.object({ type: z.literal("updateBed"), id: uuid, label: z.string().trim().min(1, "Dis ce que c'est.").max(80), qty: z.number().int().min(1).max(50), address: text(200), note: text(200), managerId: uuid.nullable().optional() }),
  z.object({ type: z.literal("reserveBed"), id: uuid, guestId: uuid }),
  z.object({ type: z.literal("askBed"), id: uuid, guestId: uuid.optional(), note: text(200) }),
  z.object({ type: z.literal("dropBedRequest"), id: uuid, guestId: uuid.optional() }),
  z.object({ type: z.literal("answerBed"), id: uuid, askerId: uuid, accept: z.boolean() }),
  z.object({ type: z.literal("sleepSelf"), guestId: uuid.optional(), on: z.boolean() }),
  z.object({ type: z.literal("bringNothing"), guestId: uuid.optional(), on: z.boolean() }),
  z.object({ type: z.literal("confirm"), guestId: uuid.optional() }),
  z.object({ type: z.literal("dishToRecipes"), id: uuid }),
  z.object({ type: z.literal("taskStatus"), taskId: uuid, status }),
  z.object({ type: z.literal("takeItem"), itemId: uuid, guestId: uuid.nullable().optional(), on: z.boolean() }),
  z.object({ type: z.literal("itemBought"), itemId: uuid, bought: z.boolean() }),
  z.object({ type: z.literal("addExpense"), guestId: uuid.optional(), label: z.string().trim().min(1, "Dis ce que c'était.").max(LIMITS.short), cents: paid, lineKey: lineKey.nullable(), planned: z.boolean() }),
  z.object({ type: z.literal("expenseSpent"), id: uuid, cents: paid }),
  z.object({ type: z.literal("removeExpense"), id: uuid }),
  z.object({ type: z.literal("editExpense"), id: uuid, label: z.string().trim().min(1, "Dis ce que c'était.").max(LIMITS.short), cents: paid }),
  z.object({ type: z.literal("declarePaid"), guestId: uuid.optional(), paid: z.boolean() }),
  // One line of the dishes' shopping: the same thing in several dishes.
  z.object({ type: z.literal("shop"), itemIds: z.array(uuid).min(1).max(60), guestId: uuid.nullable().optional(), on: z.boolean().optional(), bought: z.boolean().optional() }),
  // The menus: the organizers, and whoever took on that mission.
  z.object({ type: z.literal("dish"), id: uuid.nullable(), mealId: uuid, name, pricing: z.enum(["ingredient", "dish"]), priceCents: optionalCents, pricePerPerson: z.boolean() }),
  z.object({ type: z.literal("removeDish"), id: uuid }),
  z.object({ type: z.literal("ingredient"), id: uuid.nullable(), dishId: uuid, name, rule: z.enum(["fixed", "person"]), ratio: number(100000), unit: text(60), priceCents: optionalCents, priceFor: z.enum(["unit", "total"]) }),
  z.object({ type: z.literal("removeIngredient"), id: uuid }),
] as const;

const orgSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("refresh") }),
  ...guestMoves,
  z.object({
    type: z.literal("settings"),
    title: z.string().trim().min(1, "Donne un titre.").max(LIMITS.title),
    startsOn: day,
    endsOn: day,
    place: text(LIMITS.short),
    message: text(LIMITS.text),
    paymentInfo: text(LIMITS.short),
    headcountOverride: z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(v)), z.number().int().min(1).max(500).nullable()),
  }),
  z.object({ type: z.literal("cohost"), memberId: uuid, on: z.boolean() }),
  z.object({ type: z.literal("addMember"), memberId: uuid, name: z.string().trim().max(60).nullish() }),
  z.object({ type: z.literal("addPeople"), people: z.array(z.object({ name, email: email.nullable(), memberId: uuid.nullable(), phone: text(40).nullish() })).min(1).max(LIMITS.guests) }),
  z.object({ type: z.literal("linkCopied"), guestId: uuid }),
  z.object({ type: z.literal("whatsapp"), guestId: uuid }),
  z.object({ type: z.literal("phone"), guestId: uuid, phone: text(40) }),
  z.object({ type: z.literal("placeByNights"), on: z.boolean() }),
  z.object({ type: z.literal("moveMeal"), id: uuid, dir: z.union([z.literal(-1), z.literal(1)]) }),
  z.object({ type: z.literal("modules"), modules: z.array(z.string().max(20)).max(10) }),
  z.object({ type: z.literal("suggestTask"), title: z.string().max(200) }),
  z.object({ type: z.literal("suggestList"), name: z.string().max(200) }),
  z.object({ type: z.literal("openDays"), guestId: uuid, days: z.array(day).max(31).nullable() }),
  z.object({ type: z.literal("coreDays"), days: z.array(day).max(31).nullable() }),
  z.object({ type: z.literal("invitedMeals"), guestId: uuid, mealIds: z.array(uuid).max(200), days: z.array(day).max(31) }),
  z.object({ type: z.literal("coreMeals"), mealIds: z.array(uuid).max(200), days: z.array(day).max(31) }),
  z.object({ type: z.literal("applyCore") }),
  z.object({ type: z.literal("inviteMail"), subject: text(150), text: text(LIMITS.text), lines: z.partialRecord(z.enum(INVITE_LINES.map((l) => l.id)), text(200)).optional() }),
  z.object({ type: z.literal("testInvite") }),
  z.object({ type: z.literal("news"), subject: z.string().trim().min(1, "Écris un objet.").max(120), text: z.string().trim().min(1, "Écris le message.").max(LIMITS.text), to: z.enum(["all", "coming", "pending"]) }),
  z.object({ type: z.literal("moreToBuy"), lineKey, on: z.boolean() }),
  z.object({ type: z.literal("keepRecipes") }),
  z.object({ type: z.literal("renameGuest"), guestId: uuid, name }),
  z.object({ type: z.literal("linkMember"), guestId: uuid, memberId: uuid }),
  z.object({ type: z.literal("unlinkMember"), guestId: uuid }),
  z.object({ type: z.literal("addEmail"), name, email: z.string().trim().email("Cette adresse ne ressemble pas à une adresse mail.").max(200), phone: text(40).optional() }),
  z.object({ type: z.literal("editEmail"), guestId: uuid, name, email: z.string().trim().email("Cette adresse ne ressemble pas à une adresse mail.").max(200) }),
  z.object({ type: z.literal("removeGuest"), guestId: uuid }),
  z.object({ type: z.literal("invite"), guestIds: z.array(uuid).max(LIMITS.guests).nullable() }),
  z.object({ type: z.literal("payMails"), kind: z.enum(["request", "reminder"]), guestId: uuid.optional() }),
  z.object({ type: z.literal("nudge"), step: z.enum(["answer", "meals", "bring", "sleep", "all"]), target: uuid.nullable() }),
  z.object({ type: z.literal("received"), guestId: uuid, cents }),
  z.object({ type: z.literal("option"), id: uuid.nullable(), label: name, priceCents: cents }),
  z.object({ type: z.literal("removeOption"), id: uuid }),
  z.object({ type: z.literal("meal"), id: uuid.nullable(), day, label: name, menu: text(LIMITS.text) }),
  z.object({ type: z.literal("removeMeal"), id: uuid }),
  z.object({ type: z.literal("task"), id: uuid.nullable(), pole: name, title: z.string().trim().min(1, "Dis ce qu'il y a à faire.").max(LIMITS.short), due: text(60), status, note: text(LIMITS.short), menus: z.boolean().optional() }),
  z.object({ type: z.literal("removeTask"), id: uuid }),
  z.object({ type: z.literal("list"), id: uuid.nullable(), name, split: z.enum(["presence", "equal"]) }),
  z.object({ type: z.literal("removeList"), id: uuid }),
  z.object({
    type: z.literal("item"),
    id: uuid.nullable(),
    listId: uuid,
    name,
    rule,
    ratio: number(10000),
    unit: text(60),
    perPack: z.preprocess((v) => (v === "" || v === undefined ? 1 : Number(v)), z.number().int("Un nombre entier par lot.").min(1).max(10000)),
    packPriceCents: optionalCents,
    stock: number(100000),
    overridePacks: z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(v)), z.number().int("Un nombre entier.").min(0).max(100000).nullable()),
  }),
  z.object({ type: z.literal("removeItem"), id: uuid }),
  z.object({ type: z.literal("cost"), id: uuid.nullable(), label: name, cents, split }),
  z.object({ type: z.literal("removeCost"), id: uuid }),
]);

type OrgInput = z.infer<typeof orgSchema>;
type GuestInput = Extract<OrgInput, { type: (typeof guestMoves)[number]["shape"]["type"]["value"] }>;

const guestSchema = z.discriminatedUnion("type", [z.object({ type: z.literal("refresh") }), ...guestMoves]);

async function me() {
  const session = await getSession();
  return session ? { id: session.member.id, name: session.user.name || "Quelqu'un" } : null;
}

/** A guest's own moves: on their own row only (an organizer passes the guest it is for). */
async function guestMove(e: NonNullable<Awaited<ReturnType<typeof getEditionByCode>>>, self: string, a: GuestInput, organizer: boolean, memberId: string | null): Promise<Result> {
  const who = organizer && "guestId" in a && a.guestId ? a.guestId : self;
  switch (a.type) {
    case "answer":
      return updateAnswer(e, who, a);
    // ── Dishes: whoever brings one fills its sheet; an idea is anyone's until taken.
    case "addDish": {
      const chef = organizer || (await mayDoMenus(e, self));
      if (!chef && (a.menu || !e.modules.includes("bring"))) return { ok: false, error: "Ce n'est pas ouvert aux invités." };
      return addDish(e, { mealId: a.mealId, name: a.name, guestId: a.menu ? null : who, idea: a.idea, sheet: a.sheet });
    }
    case "sheet":
    case "takeDish":
    case "dropDish":
    case "dishToRecipes": {
      const dish = await dishOwner(e, a.id);
      if (!dish) return { ok: false, error: "Ça n'existe plus." };
      const chef = organizer || (await mayDoMenus(e, self));
      const mine = dish.guestId === self;
      if (a.type === "takeDish") {
        if (!chef && !mine && !dish.idea) return { ok: false, error: "Quelqu'un s'en charge déjà." };
        return takeDish(e, a.id, a.on ? who : null);
      }
      if (a.type === "dropDish") return chef || mine || dish.idea ? removeDish(e, a.id) : { ok: false, error: "Ce n'est pas à toi." };
      if (!chef && !mine) return { ok: false, error: "Ce n'est pas à toi." };
      if (a.type === "sheet") return saveSheet(e, a.id, a);
      return memberId ? dishToRecipes(e, a.id, memberId) : { ok: false, error: "Les recettes du CLHUB sont à ses membres." };
    }
    case "addFood": {
      if (a.dishId) {
        const dish = await dishOwner(e, a.dishId);
        if (!dish) return { ok: false, error: "Ça n'existe plus." };
        if (!organizer && dish.guestId !== self && !(await mayDoMenus(e, self))) return { ok: false, error: "Ce n'est pas à toi." };
      }
      const typed = a.price ? Number(typedEuros(a.price)) : 0;
      const price = typed > 0 && typed <= 100000 ? Math.round(typed * 100) : null;
      return addFood(e, { dishId: a.dishId, guestId: who, name: a.name, quantity: a.quantity, unit: a.unit, scope: a.scope, category: a.category, priceCents: price, rule: a.rule, priceFor: a.priceFor });
    }
    case "setFood":
    case "editFood":
    case "removeFood": {
      const line = await food(e, a.id);
      if (!line) return { ok: false, error: "Cette ligne n'existe plus." };
      const dish = line.dishId ? await dishOwner(e, line.dishId) : null;
      if (!organizer && line.guestId !== self && dish?.guestId !== self && !(await mayDoMenus(e, self))) return { ok: false, error: "Ce n'est pas à toi." };
      if (a.type === "editFood") return editFood(e, a.id, a);
      return a.type === "removeFood" ? removeFood(e, a.id) : setFood(e, a.id, { scope: a.scope, category: a.category, bought: a.bought, guestId: who });
    }
    // ── The night: whoever offers decides; the organizers for their own.
    case "addBed":
    case "removeBed":
    case "updateBed":
    case "reserveBed":
    case "askBed":
    case "dropBedRequest":
    case "answerBed":
    case "sleepSelf": {
      if (!organizer && !e.modules.includes("sleep")) return { ok: false, error: "Le couchage n'est pas ouvert." };
      // Who signs what is done to a bed, in the mails it sends.
      const actor = self ? await guestCalled(self) : "Un organisateur";
      if (a.type === "addBed") return addBed(e, { ownerGuestId: organizer && a.common ? null : self, managerGuestId: organizer ? (a.managerId ?? null) : null, by: { guestId: self, name: actor }, kind: a.kind, label: a.label, qty: a.qty, address: a.address, note: a.note });
      if (a.type === "sleepSelf") return setSleepSelf(e, who, a.on);
      if (a.type === "askBed") return askBed(e, a.id, who, a.note);
      const bed = await bedOf(e, a.id);
      if (!bed) return { ok: false, error: "Ce couchage n'est plus proposé." };
      // Who answers: the named person; the organizers for their own; else whoever offers it.
      const answers = (!!self && bed.managerGuestId === self) || (!bed.ownerGuestId && organizer) || (!bed.managerGuestId && !!self && bed.ownerGuestId === self);
      const mayEdit = answers || organizer || (!!self && bed.ownerGuestId === self);
      if (a.type === "removeBed") return mayEdit ? removeBed(e, a.id) : { ok: false, error: "Ce n'est pas à toi." };
      if (a.type === "updateBed") return mayEdit ? updateBed(e, a.id, { label: a.label, qty: a.qty, address: a.address, note: a.note, managerGuestId: organizer ? a.managerId : undefined }, { guestId: self, name: actor }) : { ok: false, error: "Ce n'est pas à toi." };
      if (a.type === "reserveBed") return organizer || answers ? reserveBed(e, a.id, a.guestId, { guestId: self, name: actor }, answers) : { ok: false, error: "Ce n'est pas à toi." };
      if (a.type === "answerBed") return answers ? answerBed(e, a.id, a.askerId, a.accept) : { ok: false, error: "Ce n'est pas à toi de répondre." };
      return dropBedRequest(e, a.id, who);
    }
    case "bringNothing":
      return setBringNothing(e, who, a.on);
    case "confirm":
      return confirmPresence(e, who);
    case "coursesHidden":
      return setCoursesHidden(e, self, a.hidden);
    case "takeTask":
      return assignTask(e, a.taskId, who, a.on);
    case "taskStatus":
      if (!organizer && !(await isOnTask(a.taskId, self))) return { ok: false, error: "Seuls ceux qui s'en chargent changent son avancement." };
      return setTaskStatus(e, a.taskId, a.status);
    case "takeItem": {
      const carer = await itemCarer(e, a.itemId);
      if (carer === undefined) return { ok: false, error: "Article introuvable." };
      if (!organizer && carer && carer !== self) return { ok: false, error: "Quelqu'un s'en occupe déjà." };
      // Let go of, it is to be bought again.
      return setItemCare(e, a.itemId, a.on ? { guestId: organizer && a.guestId !== undefined ? a.guestId : self } : { guestId: null, bought: false });
    }
    case "itemBought": {
      const carer = await itemCarer(e, a.itemId);
      if (!organizer && carer !== self) return { ok: false, error: "Seul celui qui s'en occupe le coche." };
      return setItemCare(e, a.itemId, { bought: a.bought });
    }
    case "addExpense":
      return addExpense(e, { guestId: who, label: a.label, cents: a.cents, lineKey: a.lineKey, planned: a.planned });
    case "expenseSpent":
      if (!organizer && (await expenseOwner(e, a.id)) !== self) return { ok: false, error: "Ce n'est pas ta dépense." };
      return expenseSpent(e, a.id, a.cents);
    case "editExpense":
      if (!organizer && (await expenseOwner(e, a.id)) !== self) return { ok: false, error: "Ce n'est pas ta dépense." };
      return editExpense(e, a.id, a.label, a.cents);
    case "removeExpense":
      if (!organizer && (await expenseOwner(e, a.id)) !== self) return { ok: false, error: "Ce n'est pas ta dépense." };
      return removeExpense(e, a.id);
    case "declarePaid":
      return declarePaid(e, who, a.paid);
    case "shop": {
      const carers: (string | null | undefined)[] = [];
      for (const id of a.itemIds) carers.push(await itemCarer(e, id));
      if (carers.includes(undefined)) return { ok: false, error: "Cette liste vient de changer : recharge la page." };
      if (!organizer && carers.some((c) => c && c !== self)) return { ok: false, error: "Quelqu'un s'en occupe déjà." };
      if (!organizer && a.bought !== undefined && !carers.includes(self)) return { ok: false, error: "Seul celui qui s'en occupe le coche." };
      const carer = a.on === undefined ? (organizer ? undefined : self) : a.on ? (organizer && a.guestId !== undefined ? a.guestId : self) : null;
      for (const id of a.itemIds) {
        const r = await setItemCare(e, id, { ...(carer === undefined ? {} : { guestId: carer }), ...(a.bought === undefined ? (carer === null ? { bought: false } : {}) : { bought: a.bought }) });
        if (!r.ok) return r;
      }
      return { ok: true };
    }
    case "dish":
    case "removeDish":
    case "ingredient":
    case "removeIngredient":
      if (!organizer && !(await mayDoMenus(e, self))) return { ok: false, error: "Les menus sont à ceux qui ont pris cette mission." };
      if (a.type === "dish") return saveDish(e, a);
      if (a.type === "removeDish") return removeDish(e, a.id);
      if (a.type === "ingredient") return saveIngredient(e, a);
      return removeIngredient(e, a.id);
  }
}

/** What became of each guest's invitation, asked to the sending service; null when it can't be read. */
export async function nyeMailEvents(code: string): Promise<Record<string, string> | null> {
  const m = await me();
  const e = await getEditionByCode(code);
  if (!m || !e || !(await isOrganizer(e, m.id))) return null;
  return invitationEvents(e);
}

/** Everything the organizers do; each call answers with the edition as it now is. */
export async function nyeOrgAction(code: string, input: unknown): Promise<NyeResult> {
  const m = await me();
  const e = await getEditionByCode(code);
  if (!m || !e || !(await isOrganizer(e, m.id))) return { ok: false, error: "Ce nouvel an n'est pas à toi." };
  const parsed = orgSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Action invalide." };
  const a = parsed.data;
  const self = (await guestOfMember(e, m.id))?.id ?? "";
  let info: string | undefined;
  const r: Result = await (async (): Promise<Result> => {
    switch (a.type) {
      case "refresh":
        return { ok: true };
      case "settings":
        return updateSettings(e, a);
      case "cohost":
        return setCohost(e, a.memberId, a.on);
      case "addMember":
        return addMemberGuest(e, a.memberId, a.name);
      case "addPeople": {
        const res = await addGuests(e, a.people);
        info = [`${res.added} ajouté${res.added > 1 ? "s" : ""}`, ...(res.full ? [`la liste est pleine (${LIMITS.guests} invités au plus)`] : res.already ? [`${res.already} déjà sur la liste`] : [])].join(", ");
        return { ok: true };
      }
      case "linkCopied":
        return markLinkCopied(e, a.guestId);
      case "whatsapp":
        return markWhatsapp(e, a.guestId);
      case "phone":
        return setPhone(e, a.guestId, a.phone);
      case "placeByNights":
        return setPlaceByNights(e, a.on);
      case "moveMeal":
        return moveMeal(e, a.id, a.dir);
      case "modules":
        return setModules(e, a.modules);
      case "suggestTask":
        return addSuggestedTask(e, a.title);
      case "suggestList":
        return addSuggestedList(e, a.name);
      case "openDays":
        return setOpenDays(e, a.guestId, a.days);
      case "invitedMeals":
        return setInvitedMeals(e, a.guestId, a.mealIds, a.days);
      case "coreMeals":
        return setCoreMeals(e, a.mealIds, a.days);
      case "inviteMail":
        return saveInvite(e, a.subject, a.text, a.lines);
      case "testInvite": {
        const res = await testInvite(e, m.id, m.name);
        if (res.ok) info = `Essai envoyé à ${res.email}`;
        return res.ok ? { ok: true } : res;
      }
      case "news": {
        const res = await sendNews(e, m.id, m.name, a);
        if (res.ok) info = `Message envoyé à ${res.sent} invité${res.sent > 1 ? "s" : ""}${res.missed ? ` (${res.missed} sans mail ne l'${res.missed > 1 ? "ont" : "a"} pas reçu)` : ""}`;
        return res.ok ? { ok: true } : res;
      }
      case "nudge": {
        const res = await nudge(e, m.id, m.name, a.step, a.target);
        if (res.ok) info = `Rappel envoyé à ${res.sent} invité${res.sent > 1 ? "s" : ""}${res.missed ? ` (${res.missed} sans mail : préviens-les autrement)` : ""}`;
        return res.ok ? { ok: true } : res;
      }
      case "applyCore":
        return applyCore(e);
      case "coreDays":
        return setCoreDays(e, a.days);
      case "moreToBuy":
        return setMoreToBuy(e, a.lineKey, a.on);
      case "keepRecipes": {
        const res = await keepRecipes(e, m.id);
        if (res.ok) {
          info = `${res.kept} plat${res.kept > 1 ? "s" : ""} dans les recettes du club`;
          revalidatePath("/recettes");
        }
        return res.ok ? { ok: true } : res;
      }
      case "renameGuest":
        return renameGuest(e, a.guestId, a.name);
      case "linkMember":
        return linkGuestToMember(e, a.guestId, a.memberId);
      case "unlinkMember":
        return unlinkGuest(e, a.guestId);
      case "addEmail":
        return addEmailGuest(e, a.name, a.email, false, a.phone);
      case "editEmail":
        return updateEmailGuest(e, a.guestId, a.name, a.email);
      case "removeGuest":
        return removeGuest(e, a.guestId);
      case "invite": {
        const res = await sendInvitations(e, m.name, a.guestIds);
        // A failure is not a « ✓ »: the report that opens says it.
        if (res.ok && !res.failed) info = res.sent ? `${res.sent} invitation${res.sent > 1 ? "s" : ""} envoyée${res.sent > 1 ? "s" : ""}${res.copies ? ", et aux organisateurs" : ""}` : "Tout le monde est déjà invité";
        return res.ok ? { ok: true } : res;
      }
      case "payMails": {
        const res = await sendPaymentMails(e, m.name, a.kind, a.guestId);
        if (res.ok) info = `${res.sent} ${a.kind === "request" ? "demande" : "relance"}${res.sent > 1 ? "s" : ""} envoyée${res.sent > 1 ? "s" : ""}`;
        return res.ok ? { ok: true } : res;
      }
      case "received":
        return setReceived(e, a.guestId, a.cents);
      case "option":
        return saveOption(e, a);
      case "removeOption":
        return removeOption(e, a.id);
      case "meal":
        return saveMeal(e, a);
      case "removeMeal":
        return removeMeal(e, a.id);
      case "task":
        return saveTask(e, a);
      case "removeTask":
        return removeTask(e, a.id);
      case "list":
        return saveList(e, a);
      case "removeList":
        return removeList(e, a.id);
      case "item":
        return saveItem(e, a);
      case "removeItem":
        return removeItem(e, a.id);
      case "cost":
        return saveCost(e, a);
      case "removeCost":
        return removeCost(e, a.id);
      default:
        return guestMove(e, self, a, true, m.id);
    }
  })();
  if (!r.ok) return r;
  const fresh = (await getEditionByCode(code))!; // just read above: the edition is there
  return { ok: true, view: await buildView(fresh, { organizer: true, memberId: m.id, guest: await guestOfMember(fresh, m.id) }), info };
}

/** Their page is on a screen. Told by the browser, not by the page's address: mail apps and WhatsApp read addresses too. */
export async function nyeOpened(token: string): Promise<void> {
  const found = await findByToken(token);
  if (found) await markOpened(found.edition, found.guest, (await me())?.id ?? null);
}

/** A guest's page, through their personal link: no account needed. */
export async function nyeGuestAction(token: string, input: unknown): Promise<NyeResult> {
  const found = await findByToken(token);
  if (!found) return { ok: false, error: "Ce lien ne mène plus nulle part." };
  const parsed = guestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Action invalide." };
  const a = parsed.data;
  if (a.type !== "refresh") {
    const r = await guestMove(found.edition, found.guest.id, a, false, found.guest.memberId);
    if (!r.ok) return r;
  }
  const again = (await findByToken(token))!; // the guest was found just above
  return { ok: true, view: await buildView(again.edition, { organizer: false, memberId: again.guest.memberId, guest: again.guest }) };
}

export type NewEditionState = { status: "idle" } | { status: "error"; message: string };

const newSchema = z.object({ title: z.string().trim().min(1, "Donne un titre.").max(LIMITS.title), startsOn: day, endsOn: day, from: z.string().regex(/^[A-Z0-9]{6}$/).or(z.literal("")) });

export async function createEditionAction(_prev: NewEditionState, formData: FormData): Promise<NewEditionState> {
  const m = await me();
  if (!m) redirect("/sign-in");
  const parsed = newSchema.safeParse({ title: formData.get("title"), startsOn: formData.get("startsOn"), endsOn: formData.get("endsOn"), from: formData.get("from") ?? "" });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Formulaire incomplet." };
  const res = await createEdition({ hostId: m.id, title: parsed.data.title, startsOn: parsed.data.startsOn, endsOn: parsed.data.endsOn, fromCode: parsed.data.from || null });
  if (!res.ok) return { status: "error", message: res.error };
  revalidatePath("/celebrer");
  await flash(parsed.data.from ? "Nouvel an créé : la liste d'invités et l'organisation de l'an dernier sont reprises" : "Nouvel an créé");
  redirect(editionPath(res.code));
}

export async function deleteEditionAction(code: string): Promise<void> {
  const m = await me();
  const e = await getEditionByCode(code);
  const allowed = !!m && !!e && mayDeleteEdition(e, m.id, await isAdminModeActive());
  if (allowed) await deleteEdition(e, m.id);
  revalidatePath("/celebrer");
  await flash(allowed ? `« ${e.title} » supprimé` : e ? "Rien n'a été supprimé : c'est à la personne qui l'a créé de le faire, ou à un admin" : "Ce nouvel an n'existe plus");
  redirect("/celebrer/nouvel-an");
}
