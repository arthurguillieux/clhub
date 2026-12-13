import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { boolean, date, index, integer, jsonb, pgTable, primaryKey, real, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { member } from "./member";
import { recipe } from "./recipe";

/**
 * « Nouvel an » (Célébrer): the New Year's Eve of the old gîte days, with its habits of military
 * organization — one edition a year, often taken over from last year's (`previousEditionId`).
 *
 * The organizers (the creator and their co-organizers) set everything up: the dates, the guests
 * (club members, or anyone with an email: their personal link opens their page without an
 * account), the meals, who does what, the lists whose quantities follow the headcount, the budget.
 * The guests answer, take on a mission, note what they paid out of their own pocket, and say
 * « j'ai payé »; the organizers confirm what they received and remind those who haven't.
 * The club handles no money: everything here is what people declare.
 */
export const nyeEdition = pgTable("nye_edition", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  hostMemberId: uuid("host_member_id")
    .notNull()
    .references(() => member.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  startsOn: date("starts_on", { mode: "string" }).notNull(),
  endsOn: date("ends_on", { mode: "string" }).notNull(),
  place: text("place").notNull().default(""),
  /** The organizers' word to the guests, on their page and in the invitation. */
  message: text("message").notNull().default(""),
  /** The invitation mail as the organizers wrote it; empty: the club's own words. */
  inviteSubject: text("invite_subject").notNull().default(""),
  inviteText: text("invite_text").notNull().default(""),
  /** The mail's other lines they changed, or took out (""): see domain/invite. */
  inviteLines: jsonb("invite_lines").$type<Partial<Record<string, string>>>().notNull().default({}),
  /** How to pay, as written in the request: « Wero au 06 12 34 56 78, ou virement à Justine ». */
  paymentInfo: text("payment_info").notNull().default(""),
  /** When the lists should be computed on another headcount than the guests who said yes. */
  headcountOverride: integer("headcount_override"),
  /** The place's price follows the nights each one spends there (an option's price is for the whole stay). Off: everyone pays their option in full. */
  placeByNights: boolean("place_by_nights").notNull().default(false),
  /** The days most guests are invited for (the extended version of the party has days only some are asked to). Null: every day. */
  coreDays: jsonb("core_days").$type<string[] | null>(),
  /** The meals (ids) most guests are not invited to: new guests start without them. */
  coreClosed: jsonb("core_closed").$type<string[] | null>(),
  /** What this edition switches on: presence (by meal), bring (what each brings), missions, lists, budget. Every year is different: a small party needs few. */
  modules: jsonb("modules").$type<string[]>().notNull().default(["presence", "bring", "missions", "lists", "budget"]),
  previousEditionId: uuid("previous_edition_id").references((): AnyPgColumn => nyeEdition.id, { onDelete: "set null" }),
  requestSentAt: timestamp("request_sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const nyeCohost = pgTable(
  "nye_cohost",
  {
    editionId: uuid("edition_id")
      .notNull()
      .references(() => nyeEdition.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.editionId, t.memberId] })],
);

/**
 * A way of taking part at its own price (the gîte's « bâtiment A », « chambre partagée »…). When an
 * edition has options, the cost lines split « selon l'option » are paid through them.
 */
export const nyeOption = pgTable(
  "nye_option",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => nyeEdition.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    priceCents: integer("price_cents").notNull().default(0),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("nye_option_edition_idx").on(t.editionId)],
);

/**
 * A guest: a club member (`memberId`, their address read from their account) or anyone with an
 * `email`. `token` is the secret of their personal page. `days`: the dates they are there (all of
 * them by default). Payments are declared: « j'ai payé » (`paidDeclaredAt`), then what the
 * organizers confirm having received (`receivedCents`).
 */
export const nyeGuest = pgTable(
  "nye_guest",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => nyeEdition.id, { onDelete: "cascade" }),
    memberId: uuid("member_id").references(() => member.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email"),
    /** For the WhatsApp invitation. Null for a member: their profile's number is used. */
    phone: text("phone"),
    token: text("token").notNull().unique(),
    /** pending | yes | maybe | no */
    answer: text("answer").notNull().default("pending"),
    days: jsonb("days").$type<string[] | null>(),
    /** The days they may take part in: those they are invited for. Null: every day. `days` is what they chose among them. */
    openDays: jsonb("open_days").$type<string[] | null>(),
  /** The meals (ids) they are not invited to, on the days they are. A meal added later is open to all. */
  closedMeals: jsonb("closed_meals").$type<string[] | null>(),
    /** The meals they come to (ids), among those of their days. Null: all of them. */
    meals: jsonb("meals").$type<string[] | null>(),
    /** Their own shopping list is theirs alone. */
    coursesHidden: boolean("courses_hidden").notNull().default(false),
    /** « Je me débrouille » : nothing to find them for the night. */
    sleepSelf: boolean("sleep_self").notNull().default(false),
    /** Their days and meals are said (by them, or by an organizer for them). */
    confirmed: boolean("confirmed").notNull().default(false),
    /** « Je ne ramène rien ». */
    bringNothing: boolean("bring_nothing").notNull().default(false),
    /** Last reminded of what is missing. */
    nudgedAt: timestamp("nudged_at", { withTimezone: true }),
    optionId: uuid("option_id").references(() => nyeOption.id, { onDelete: "set null" }),
    diet: text("diet").notNull().default(""),
    note: text("note").notNull().default(""),
    invitedAt: timestamp("invited_at", { withTimezone: true }),
    /** How the last invitation went: mail | notif (a member who turned these mails off) | link (copied by an organizer) | whatsapp (the message opened by an organizer). Null: before it was kept. */
    invitedBy: text("invited_by"),
    mailError: text("mail_error"),
    /** The last invitation's mail at the sending service, to ask whether it arrived. */
    mailId: text("mail_id"),
    /** When their page was first opened, by them: told to the organizers only. */
    openedAt: timestamp("opened_at", { withTimezone: true }),
    paidDeclaredAt: timestamp("paid_declared_at", { withTimezone: true }),
    receivedCents: integer("received_cents").notNull().default(0),
    receivedAt: timestamp("received_at", { withTimezone: true }),
    remindedAt: timestamp("reminded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("nye_guest_edition_idx").on(t.editionId), index("nye_guest_member_idx").on(t.memberId), uniqueIndex("nye_guest_edition_member_idx").on(t.editionId, t.memberId)],
);

/**
 * What someone brings to a meal (« une salade de fruits », « un paquet de chips »), or an idea left for
 * whoever wants it (`guestId` null: nobody took it yet).
 */
export const nyeBring = pgTable(
  "nye_bring",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => nyeEdition.id, { onDelete: "cascade" }),
    mealId: uuid("meal_id")
      .notNull()
      .references(() => nyeMeal.id, { onDelete: "cascade" }),
    guestId: uuid("guest_id").references(() => nyeGuest.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("nye_bring_edition_idx").on(t.editionId), index("nye_bring_meal_idx").on(t.mealId)],
);

/** A meal of the evening: its day, its moment (« Soir », « Midi », « Apéro »), its menu, who cooks. */
export const nyeMeal = pgTable(
  "nye_meal",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => nyeEdition.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    label: text("label").notNull(),
    menu: text("menu").notNull().default(""),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("nye_meal_edition_idx").on(t.editionId)],
);

/**
 * Who does what: a mission in a pole (« Manger / boire », « Fun »…), its deadline in words (« 20
 * novembre », « dernière minute »), its progress. Meals' cooking is a mission like the others.
 */
export const nyeTask = pgTable(
  "nye_task",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => nyeEdition.id, { onDelete: "cascade" }),
    pole: text("pole").notNull(),
    title: text("title").notNull(),
    due: text("due").notNull().default(""),
    /** todo | doing | done */
    status: text("status").notNull().default("todo"),
    note: text("note").notNull().default(""),
    /** The mission that opens the menus: whoever takes it on fills them in, like an organizer. */
    menus: boolean("menus").notNull().default(false),
    sort: integer("sort").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("nye_task_edition_idx").on(t.editionId)],
);

export const nyeTaskGuest = pgTable(
  "nye_task_guest",
  {
    taskId: uuid("task_id")
      .notNull()
      .references(() => nyeTask.id, { onDelete: "cascade" }),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => nyeGuest.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.taskId, t.guestId] })],
);

/**
 * A shopping list (« Boissons », « Courses », « Matos et déco »…): its total goes to the budget,
 * split between the guests by their presence (food and drinks) or equally (the rest).
 */
export const nyeList = pgTable(
  "nye_list",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => nyeEdition.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** presence | equal */
    split: text("split").notNull().default("presence"),
    /** list | menus (the shopping of the dishes: one per edition, its lines are their ingredients) */
    kind: text("kind").notNull().default("list"),
    /** Some was bought, some is still to come: the estimate stays what is shared (see nyeCost.moreToBuy). */
    moreToBuy: boolean("more_to_buy").notNull().default(false),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("nye_list_edition_idx").on(t.editionId)],
);

/**
 * A dish of a meal. Its cost is the sum of its ingredients (the `nye_item` lines that carry its id),
 * or one price for the whole dish (`pricing` « dish »): its ingredients are then only to buy.
 */
export const nyeDish = pgTable(
  "nye_dish",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mealId: uuid("meal_id")
      .notNull()
      .references(() => nyeMeal.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** ingredient | dish */
    pricing: text("pricing").notNull().default("ingredient"),
    priceCents: integer("price_cents"),
    pricePerPerson: boolean("price_per_person").notNull().default(false),
    /** Kept in the club's recipes after the party. */
    recipeId: uuid("recipe_id").references(() => recipe.id, { onDelete: "set null" }),
    /** Who brings it. Null: on the organizers' menu, or an idea nobody took (`idea`). */
    guestId: uuid("guest_id").references(() => nyeGuest.id, { onDelete: "cascade" }),
    idea: boolean("idea").notNull().default(false),
    /** dish | ready | drink | game | other (domain/dish), or "" while nobody said (an idea). */
    kind: text("kind").notNull().default(""),
    /** In their words: « 6 bouteilles », « 4 à 8 » players; and how long a game lasts. */
    amount: text("amount").notNull().default(""),
    duration: text("duration").notNull().default(""),
    /** Apéro, Entrée, Plat… (domain/dish). */
    category: text("category").notNull().default(""),
    parts: integer("parts"),
    /** What it needs on the spot: oven, hob, fridge… */
    needs: jsonb("needs").$type<string[]>().notNull().default([]),
    /** Who can eat it: vegetarians, without gluten… */
    suits: jsonb("suits").$type<string[]>().notNull().default([]),
    note: text("note").notNull().default(""),
    /** The recipe, for whoever cares to write it. */
    steps: text("steps").notNull().default(""),
    sort: integer("sort").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("nye_dish_meal_idx").on(t.mealId)],
);

/**
 * A line of a list. Its quantity follows a rule — fixed, per person, per person and per day, per
 * person and per meal — times `ratio`, minus what is already in `stock`, rounded up to whole packs
 * of `perPack`. `overridePacks` wins when the organizers know better. `guestId`: who takes care of it.
 */
export const nyeItem = pgTable(
  "nye_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listId: uuid("list_id")
      .notNull()
      .references(() => nyeList.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** fixed | person | person_day | person_meal */
    rule: text("rule").notNull().default("fixed"),
    ratio: real("ratio").notNull().default(1),
    /** What one unit is (« bouteille 75 cl »), and what one buys (« pack de 20 » = 20 units). */
    unit: text("unit").notNull().default(""),
    perPack: integer("per_pack").notNull().default(1),
    packPriceCents: integer("pack_price_cents"),
    /** What the price is for: pack | unit (per kg, nothing rounded) | total (whatever the quantity). The last two: ingredients. */
    priceFor: text("price_for").notNull().default("pack"),
    /** The dish it goes into; « per person » then means those there at that meal. */
    dishId: uuid("dish_id").references(() => nyeDish.id, { onDelete: "cascade" }),
    stock: real("stock").notNull().default(0),
    overridePacks: integer("override_packs"),
    guestId: uuid("guest_id").references(() => nyeGuest.id, { onDelete: "set null" }),
    /** common (the shared shopping, in the budget) | mine (the shopping of `guestId` alone) | dish (only written on the dish) */
    scope: text("scope").notNull().default("common"),
    /** The aisle, for the shared shopping (domain/dish). */
    category: text("category").notNull().default(""),
    bought: boolean("bought").notNull().default(false),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("nye_item_list_idx").on(t.listId), index("nye_item_dish_idx").on(t.dishId)],
);

/**
 * A cost that isn't a list (the place, the sound system, the games): its estimate, and how it is
 * split — « options » (paid through each guest's option price), « equal », or « presence ».
 */
export const nyeCost = pgTable(
  "nye_cost",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => nyeEdition.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    cents: integer("cents").notNull().default(0),
    split: text("split").notNull().default("equal"),
    /** Real expenses usually replace the estimate; here they are only a part of it, the rest is to come. */
    moreToBuy: boolean("more_to_buy").notNull().default(false),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("nye_cost_edition_idx").on(t.editionId)],
);

/**
 * Money a guest paid out of their own pocket for the evening (the drinks run, the deposit). Tied to
 * a cost line or a list (`costId` / `listId`): once a budget line has real expenses, they replace its
 * estimate in everyone's part; what someone advanced is taken off what they owe. `planned`: they
 * said they will (« je m'occupe des courses, 100 € »); it already comes off what they pay now.
 */
export const nyeExpense = pgTable(
  "nye_expense",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => nyeEdition.id, { onDelete: "cascade" }),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => nyeGuest.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    cents: integer("cents").notNull(),
    planned: boolean("planned").notNull().default(false),
    costId: uuid("cost_id").references(() => nyeCost.id, { onDelete: "set null" }),
    listId: uuid("list_id").references(() => nyeList.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("nye_expense_edition_idx").on(t.editionId)],
);

/**
 * Somewhere to sleep, or something to sleep on. `ownerGuestId` null: the organizers' (the venue's
 * rooms, their mattresses); else a guest's offer to the others. The address is shown to those accepted.
 */
export const nyeBed = pgTable(
  "nye_bed",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => nyeEdition.id, { onDelete: "cascade" }),
    ownerGuestId: uuid("owner_guest_id").references(() => nyeGuest.id, { onDelete: "cascade" }),
    /** Who answers for it when that isn't whoever offers it (« la résa du cabinet : voir avec… »). */
    managerGuestId: uuid("manager_guest_id").references(() => nyeGuest.id, { onDelete: "set null" }),
    /** place | gear */
    kind: text("kind").notNull().default("place"),
    label: text("label").notNull(),
    qty: integer("qty").notNull().default(1),
    address: text("address").notNull().default(""),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("nye_bed_edition_idx").on(t.editionId)],
);

/** Asking for one: nothing is theirs until whoever offers it says yes. */
export const nyeBedRequest = pgTable(
  "nye_bed_request",
  {
    bedId: uuid("bed_id")
      .notNull()
      .references(() => nyeBed.id, { onDelete: "cascade" }),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => nyeGuest.id, { onDelete: "cascade" }),
    /** asked | accepted | refused */
    status: text("status").notNull().default("asked"),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.bedId, t.guestId] })],
);

export type NyeEdition = typeof nyeEdition.$inferSelect;
export type NyeGuest = typeof nyeGuest.$inferSelect;
export type NyeItem = typeof nyeItem.$inferSelect;
