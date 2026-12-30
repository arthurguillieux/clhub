import { sql } from "drizzle-orm";
import { boolean, customType, date, index, integer, jsonb, pgTable, primaryKey, real, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { child } from "./child";
import { household } from "./household";
import { member } from "./member";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

/**
 * What a member chose in « Le village » (src/modules/village). No row until they do something there:
 * a look, and a house, are drawn from their id meanwhile, always the same.
 */
export const villageMember = pgTable("village_member", {
  memberId: uuid("member_id")
    .primaryKey()
    .references(() => member.id, { onDelete: "cascade" }),
  /** Their villager (domain/look.ts), or null: not made yet. */
  look: jsonb("look"),
  /** When they saw the village come out of the ground; until then the home page only shows the button. */
  discoveredAt: timestamp("discovered_at", { withTimezone: true }),
  /** When they made their house appear on its plot: until someone of the home has, the plot is kept for them, empty. */
  raisedAt: timestamp("raised_at", { withTimezone: true }),
  /** Lives with someone, and would rather have a house to themselves. */
  ownHouse: boolean("own_house").notNull().default(false),
  /** Where their villager was the last time (domain/spot.ts): they come back there. */
  lastSpot: jsonb("last_spot"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** A child's villager, dressed by their parents. */
export const villageChild = pgTable("village_child", {
  childId: uuid("child_id")
    .primaryKey()
    .references(() => child.id, { onDelete: "cascade" }),
  /** None until a parent has chosen it. */
  look: jsonb("look"),
  /** When they go to bed and get up, [20, 7] (domain/bedtime.ts); none: they live as their house does. */
  bedtime: jsonb("bedtime"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * A home of the village: its plot, for good, and the house once someone has touched it (until then it is drawn
 * from who lives there). `id` is the household's, or the member's who has a house of their own.
 */
export const villageHome = pgTable("village_home", {
  id: uuid("id").primaryKey(),
  /** One of the two is that id, so that the home goes with them. */
  householdId: uuid("household_id").references(() => household.id, { onDelete: "cascade" }),
  memberId: uuid("member_id").references(() => member.id, { onDelete: "cascade" }),
  /** Its number in domain/lots.ts; null when nobody lives there any more and someone else took the plot. */
  plot: integer("plot").unique(),
  /** The side of the plot beside it that they keep as a wood (domain/grove.ts); null: none. */
  wood: text("wood").$type<"est" | "ouest" | "nord" | "sud">(),
  /** domain/house.ts › House */
  house: jsonb("house"),
  /** One more at each change: two people of the same home don't undo each other's work unknowingly. */
  rev: integer("rev").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** A chest sent to the whole club from Admin › Le village: new things for the houses. Those that come by themselves are in domain/chests.ts. */
export const villageChest = pgTable("village_chest", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  text: text("text").notNull(),
  /** « in:cage », « out:nichoir » */
  pieces: jsonb("pieces").$type<string[]>().notNull(),
  sentBy: uuid("sent_by").references(() => member.id, { onDelete: "set null" }),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  /** Taken back: it no longer waits at anyone's door. Who had opened it keeps what it held. */
  withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
});

/** Who has opened which: `chest` is an id above, or the name of one that comes by itself (« bienvenue », « noel »). */
export const villageChestOpened = pgTable(
  "village_chest_opened",
  {
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    chest: text("chest").notNull(),
    openedAt: timestamp("opened_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.memberId, t.chest] })],
);

/** The album of each: what they found (domain/souvenirs.ts), and when. */
export const villageSouvenir = pgTable(
  "village_souvenir",
  {
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    souvenir: text("souvenir").notNull(),
    foundAt: timestamp("found_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.memberId, t.souvenir] })],
);

/** The snowman of the day, built together: who put each part, from 1 up. It melts overnight. */
export const villageSnowman = pgTable(
  "village_snowman",
  {
    day: date("day", { mode: "string" }).notNull(),
    step: integer("step").notNull(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.day, t.step] })],
);

/** The last day each plant of a home was watered: « monstera#1 » (modules/village/domain/plants.ts). */
export const villageWatering = pgTable(
  "village_watering",
  {
    homeId: uuid("home_id")
      .notNull()
      .references(() => villageHome.id, { onDelete: "cascade" }),
    plant: text("plant").notNull(),
    day: date("day", { mode: "string" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.homeId, t.plant] })],
);

/** A word left on the cork board of a home, by those who live there or who came by; without a home, on the board of the Agora. */
export const villageNote = pgTable(
  "village_note",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    homeId: uuid("home_id").references(() => villageHome.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    /** NOTE_COLORS (modules/village/domain/catalog.ts) */
    color: integer("color").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("village_note_home_idx").on(t.homeId, t.createdAt)],
);

/**
 * The museum of the club: a drawing or a photograph in its frame (modules/village/domain/museum.ts). The pictures are kept in
 * the database rather than under /uploads, which anyone with the address can read: there are children on them.
 */
export const museumWork = pgTable(
  "museum_work",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Null once that member has left the club: what they hung stays. */
    hungBy: uuid("hung_by").references(() => member.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    madeBy: text("made_by"),
    day: date("day", { mode: "string" }).notNull(),
    /** A year, or the id of an exhibition. */
    place: text("place").notNull(),
    ratio: real("ratio").notNull(),
    picture: bytea("picture").notNull(),
    thumb: bytea("thumb").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("museum_work_day_idx").on(t.day)],
);

/** On the water of the Source: a light, for a member or for everybody, with a word if one likes. It burns a week (modules/village/data/lights.ts). */
export const villageLight = pgTable(
  "village_light",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    byMember: uuid("by_member")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    toMember: uuid("to_member").references(() => member.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("village_light_created_idx").on(t.createdAt)],
);

/** A word thrown into the pond, for whoever fishes it out: each member finds a bottle once, then it is back on the water (modules/village/data/bottles.ts). */
export const villageBottle = pgTable("village_bottle", {
  id: uuid("id").primaryKey().defaultRandom(),
  byMember: uuid("by_member")
    .notNull()
    .references(() => member.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  /** Whether those who find it are told whose it is. */
  signed: boolean("signed").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
/** Who has found it, and what they answered. */
export const villageBottleFound = pgTable(
  "village_bottle_found",
  {
    bottleId: uuid("bottle_id")
      .notNull()
      .references(() => villageBottle.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    reply: text("reply"),
    foundAt: timestamp("found_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.bottleId, t.memberId] })],
);

/**
 * The wing of Sekhmet, at the end of its corridor: a woman of their life, hung by a woman of the club; one each. It leaves
 * with who hung it. Kept here for the same reason as the museum (modules/village/data/corridor.ts).
 */
export const womanPortrait = pgTable("woman_portrait", {
  id: uuid("id").primaryKey().defaultRandom(),
  hungBy: uuid("hung_by")
    .notNull()
    .unique()
    .references(() => member.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  words: text("words").notNull(),
  picture: bytea("picture").notNull(),
  thumb: bytea("thumb").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** The moment a woman of the club would like to see in the corridor on the 8th of March of that year. */
export const marchIdea = pgTable(
  "march_idea",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    year: integer("year").notNull(),
    byMember: uuid("by_member")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    moment: text("moment").notNull(),
    text: text("text").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("march_idea_year_idx").on(t.year, t.createdAt)],
);

/** What waits under each of the two veils of that year, 1 or 2; it lifts on the day, if there is a picture. */
export const marchPicture = pgTable(
  "march_picture",
  {
    year: integer("year").notNull(),
    place: integer("place").notNull(),
    name: text("name").notNull(),
    moment: text("moment").notNull(),
    text: text("text").notNull(),
    /** Another one with each picture: a browser keeps them for good. */
    pictureId: uuid("picture_id"),
    picture: bytea("picture"),
  },
  (t) => [primaryKey({ columns: [t.year, t.place] })],
);

/** A word left under a frame. */
export const museumWord = pgTable(
  "museum_word",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workId: uuid("work_id")
      .notNull()
      .references(() => museumWork.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("museum_word_work_idx").on(t.workId, t.createdAt)],
);

/** Someone's climb of the tower of the east, where they left it (modules/village/domain/tower.ts › Run). No row: none under way. */
export const villageTower = pgTable("village_tower", {
  memberId: uuid("member_id")
    .primaryKey()
    .references(() => member.id, { onDelete: "cascade" }),
  run: jsonb("run").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** The best climb of each: of a day's challenge, or of their own climbs (`day` empty). */
export const villageClimb = pgTable(
  "village_climb",
  {
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    day: text("day").notNull(),
    score: integer("score").notNull(),
    floor: integer("floor").notNull(),
    hero: text("hero").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.memberId, t.day] }), index("village_climb_day_idx").on(t.day, t.score)],
);

/** A goat of the village's meadow, and the member who looks after it (modules/village/domain/goats.ts). It stays when they leave the club, for someone else to take. */
export const villageGoat = pgTable("village_goat", {
  id: uuid("id").primaryKey().defaultRandom(),
  sponsorId: uuid("sponsor_id")
    .unique()
    .references(() => member.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  look: jsonb("look").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** A garden gnome made in L'Atelier (modules/village/domain/gnomes.ts). What stands in the gardens carries its own look: this is what a member may put out again, repaint or break. */
export const villageGnome = pgTable(
  "village_gnome",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("village_gnome_member_idx").on(t.memberId, t.createdAt)],
);

/** What was sown in a bed of the shared garden (modules/village/domain/garden.ts); once picked, it is in the pot and its bed is free. */
export const villageCrop = pgTable(
  "village_crop",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bed: integer("bed").notNull(),
    kind: text("kind").notNull(),
    sownBy: uuid("sown_by").references(() => member.id, { onDelete: "set null" }),
    sownOn: date("sown_on", { mode: "string" }).notNull(),
    pickedBy: uuid("picked_by").references(() => member.id, { onDelete: "set null" }),
    pickedAt: timestamp("picked_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("village_crop_bed_idx").on(t.bed).where(sql`${t.pickedAt} is null`), index("village_crop_picked_idx").on(t.pickedAt)],
);
/** The days it was watered, once each, whoever did it. */
export const villageWaterday = pgTable(
  "village_waterday",
  {
    cropId: uuid("crop_id")
      .notNull()
      .references(() => villageCrop.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    memberId: uuid("member_id").references(() => member.id, { onDelete: "set null" }),
  },
  (t) => [primaryKey({ columns: [t.cropId, t.day] })],
);

/** What was said to the whole village in the last hours (modules/village/data/chatKept.ts): it outlives a restart, not the night. */
export const villageLine = pgTable(
  "village_line",
  {
    id: text("id").primaryKey(),
    byMember: uuid("by_member")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** The address of their picture as they spoke. */
    face: text("face"),
    text: text("text").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull(),
  },
  (t) => [index("village_line_at_idx").on(t.at)],
);
