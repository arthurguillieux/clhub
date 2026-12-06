import { and, eq, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { arcadeScore } from "@/core/db/schema";
import { beats, type ArcadeGame } from "./domain/games";

export interface BoardRow {
  memberId: string;
  name: string;
  score: number;
}

export interface Board {
  allTime: BoardRow[];
  week: BoardRow[];
  /** The viewer's best, all-time and this week (null: never played / not this week). */
  mine: { allTime: number | null; week: number | null };
}

/** Monday 00:00 of the current week, Paris time, as an instant (SQL). */
const WEEK_START = sql`(date_trunc('week', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris')`;

async function best(game: ArcadeGame, since: "week" | "all", limit: number): Promise<BoardRow[]> {
  const fn = game.better === "high" ? sql`max` : sql`min`;
  const order = game.better === "high" ? sql`desc` : sql`asc`;
  const where = since === "week" ? sql`and s.created_at >= ${WEEK_START}` : sql``;
  const r = await db.execute(sql`
    select s.member_id as "memberId", u.name as name, ${fn}(s.score)::int as score, min(s.created_at) as first
    from arcade_score s join member m on m.id = s.member_id join "user" u on u.id = m.user_id
    where s.game = ${game.id} ${where}
    group by s.member_id, u.name
    order by score ${order}, first asc
    limit ${limit}
  `);
  return r.rows.map((x) => ({ memberId: x.memberId as string, name: x.name as string, score: Number(x.score) }));
}

export async function boardsFor(game: ArcadeGame, viewerId: string, limit = 10): Promise<Board> {
  const [allTime, week] = await Promise.all([best(game, "all", limit), best(game, "week", limit)]);
  const mineOf = async (since: "week" | "all") => {
    const fn = game.better === "high" ? sql`max` : sql`min`;
    const where = since === "week" ? sql`and created_at >= ${WEEK_START}` : sql``;
    const r = await db.execute(sql`select ${fn}(score)::int as s from arcade_score where game = ${game.id} and member_id = ${viewerId} ${where}`);
    const v = r.rows[0]?.s;
    return v === null || v === undefined ? null : Number(v);
  };
  return { allTime, week, mine: { allTime: await mineOf("all"), week: await mineOf("week") } };
}

export interface SubmitOutcome {
  /** Beats the member's own best, all-time. */
  personalBest: boolean;
  /** Takes the first place of the all-time board. */
  club: boolean;
  /** Takes the first place of this week's board. */
  weekLeader: boolean;
}

/** Records a finished game and says what it changed on the boards. */
export async function saveScore(game: ArcadeGame, memberId: string, score: number): Promise<SubmitOutcome> {
  const before = await boardsFor(game, memberId, 1);
  await db.insert(arcadeScore).values({ game: game.id, memberId, score });
  const topAll = before.allTime[0]?.score;
  const topWeek = before.week[0]?.score;
  return {
    personalBest: before.mine.allTime === null || beats(game, score, before.mine.allTime),
    club: topAll === undefined || beats(game, score, topAll),
    weekLeader: topWeek === undefined || beats(game, score, topWeek),
  };
}

/** How many games a member played (Wrapped): per year handled by the caller. */
export async function playsOf(memberId: string): Promise<number> {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(arcadeScore).where(and(eq(arcadeScore.memberId, memberId)));
  return r?.n ?? 0;
}
