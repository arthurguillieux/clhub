import { boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { member } from "./member";

/**
 * « Quiz et buzzer »: quizzes written by members, to play at a soirée or alone at home. A quiz is a
 * list of questions of many formats (modules/quiz/domain/questions.ts); `kind: "mix"` is a « grand
 * mélange », made on the spot from questions of the others (copies, so the originals can change).
 */
export const quiz = pgTable(
  "quiz",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    authorId: uuid("author_id").references(() => member.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    description: text("description"),
    /** 'draft' (only its author sees it) | 'published'. */
    status: text("status").notNull().default("draft"),
    /** 'quiz' | 'mix'. */
    kind: text("kind").notNull().default("quiz"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("quiz_status_idx").on(t.status)],
);

export const quizQuestion = pgTable(
  "quiz_question",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    quizId: uuid("quiz_id")
      .notNull()
      .references(() => quiz.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    prompt: text("prompt").notNull(),
    /** 'qcm' | 'truefalse' | 'estimate' | 'text' | 'order'. */
    kind: text("kind").notNull(),
    /** The format's own settings, with the right answers: never sent to a player. */
    config: jsonb("config").notNull(),
    points: integer("points").notNull().default(100),
    timeLimit: integer("time_limit"),
    /** 'none' | 'image' | 'audio', and the file under /uploads/quiz. */
    mediaKind: text("media_kind").notNull().default("none"),
    mediaPath: text("media_path"),
    /** A mix's copy: the question it comes from. */
    sourceQuestionId: uuid("source_question_id"),
  },
  (t) => [index("quiz_question_quiz_idx").on(t.quizId, t.position)],
);

/** One go at a quiz: alone (`solo`) or at a soirée (`soiree`). */
export const quizPlay = pgTable(
  "quiz_play",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    quizId: uuid("quiz_id")
      .notNull()
      .references(() => quiz.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    mode: text("mode").notNull().default("solo"),
    /** 1 for the first go of this member at this quiz in this mode: the one the ranking keeps. */
    attemptNo: integer("attempt_no").notNull().default(1),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    score: integer("score").notNull().default(0),
    maxScore: integer("max_score").notNull().default(0),
    /** Time spent answering, to tell two equal scores apart. */
    totalMs: integer("total_ms").notNull().default(0),
    /** A soirée's room (the buzzer's code), to group its players. */
    roomCode: text("room_code"),
  },
  (t) => [uniqueIndex("quiz_play_attempt_idx").on(t.quizId, t.memberId, t.mode, t.attemptNo), index("quiz_play_quiz_idx").on(t.quizId, t.finishedAt)],
);

export const quizAnswer = pgTable(
  "quiz_answer",
  {
    playId: uuid("play_id")
      .notNull()
      .references(() => quizPlay.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => quizQuestion.id, { onDelete: "cascade" }),
    answer: jsonb("answer"),
    points: integer("points").notNull().default(0),
    correct: boolean("correct").notNull().default(false),
    ms: integer("ms").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.playId, t.questionId] })],
);

export type Quiz = typeof quiz.$inferSelect;
export type QuizQuestionRow = typeof quizQuestion.$inferSelect;
export type QuizPlay = typeof quizPlay.$inferSelect;

/** A quiz played live at a soirée: the final standings, kept apart from the solo ranking. */
export const quizSoiree = pgTable(
  "quiz_soiree",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    quizId: uuid("quiz_id")
      .notNull()
      .references(() => quiz.id, { onDelete: "cascade" }),
    hostId: uuid("host_id").references(() => member.id, { onDelete: "set null" }),
    roomCode: text("room_code").notNull(),
    playedAt: timestamp("played_at", { withTimezone: true }).notNull().defaultNow(),
    /** [{ name, avatarId, score, totalMs }] best first. */
    results: jsonb("results").notNull(),
  },
  (t) => [index("quiz_soiree_quiz_idx").on(t.quizId, t.playedAt)],
);
