import { and, eq, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { arcadeScore } from "@/core/db/schema";
import { beats, gameById, type ArcadeGame } from "./domain/games";

/** One line of a board: a score (a member may hold several lines), with the day it was played. */
export interface BoardRow {
  id: string;
  memberId: string;
  name: string;
  score: number;
  playedAt: string;
}

export interface Board {
  allTime: BoardRow[];
  week: BoardRow[];
  /** The viewer's best, all-time and this week (null: never played / not this week). */
  mine: { allTime: number | null; week: number | null };
}

/** Monday 00:00 of the current week, Paris time, as an instant (SQL). */
const WEEK_START = sql`(date_trunc('week', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris')`;

/** The best scores themselves — a member who set several of the best holds several lines. Ties: the earlier one first. */
async function best(game: ArcadeGame, since: "week" | "all", limit: number): Promise<BoardRow[]> {
  const order = game.better === "high" ? sql`desc` : sql`asc`;
  const where = since === "week" ? sql`and s.created_at >= ${WEEK_START}` : sql``;
  const r = await db.execute(sql`
    select s.id as id, s.member_id as "memberId", u.name as name, s.score as score, s.created_at as "playedAt"
    from arcade_score s join member m on m.id = s.member_id join "user" u on u.id = m.user_id
    where s.game = ${game.id} ${where}
    order by s.score ${order}, s.created_at asc
    limit ${limit}
  `);
  return r.rows.map((x) => ({ id: x.id as string, memberId: x.memberId as string, name: x.name as string, score: Number(x.score), playedAt: new Date(x.playedAt as string | Date).toISOString() }));
}

/** The club's record in a game, and whose it is: what « HI » shows while playing. Null: nobody has played yet. */
export async function clubRecord(game: ArcadeGame): Promise<BoardRow | null> {
  return (await best(game, "all", 1))[0] ?? null;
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
  /** Whose first place of the all-time board this score takes (never the player's own): they are told by the caller. */
  dethroned?: { memberId: string; score: number } | null;
  /** Already recorded (a retry after a lost answer): nothing changed. */
  duplicate?: boolean;
}

/**
 * Records a finished game and says what it changed on the boards. `clientId` makes it safe to send twice;
 * `playedAt` is for a score that waited for a connection (it still counts for the week it was played in).
 */
export async function saveScore(game: ArcadeGame, memberId: string, score: number, opts: { clientId?: string; playedAt?: Date; level?: number; durationSeconds?: number } = {}): Promise<SubmitOutcome> {
  const before = await boardsFor(game, memberId, 1);
  const inserted = await db
    .insert(arcadeScore)
    .values({ game: game.id, memberId, score, clientId: opts.clientId ?? null, level: opts.level ?? null, durationSeconds: opts.durationSeconds ?? null, ...(opts.playedAt ? { createdAt: opts.playedAt } : {}) })
    .onConflictDoNothing({ target: arcadeScore.clientId })
    .returning({ id: arcadeScore.id });
  if (inserted.length === 0) return { personalBest: false, club: false, weekLeader: false, duplicate: true };
  const topAll = before.allTime[0]?.score;
  const topWeek = before.week[0]?.score;
  const club = topAll === undefined || beats(game, score, topAll);
  const holder = before.allTime[0];
  return {
    dethroned: club && holder && holder.memberId !== memberId ? { memberId: holder.memberId, score: holder.score } : null,
    personalBest: before.mine.allTime === null || beats(game, score, before.mine.allTime),
    club,
    weekLeader: topWeek === undefined || beats(game, score, topWeek),
  };
}

/** How many games a member played (Wrapped): per year handled by the caller. */
export async function playsOf(memberId: string): Promise<number> {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(arcadeScore).where(and(eq(arcadeScore.memberId, memberId)));
  return r?.n ?? 0;
}

export interface MyStats {
  best: number | null;
  weekBest: number | null;
  /** Place among the members who played this game, and how many did. */
  rank: number | null;
  players: number;
  plays: number;
  /** Latest scores, newest first. */
  recent: number[];
}

/** What a member sees of their own progress in a game. */
export async function myStats(game: ArcadeGame, memberId: string): Promise<MyStats> {
  const fn = game.better === "high" ? sql`max` : sql`min`;
  const cmp = game.better === "high" ? sql`>` : sql`<`;
  const r = await db.execute(sql`
    with per as (select member_id, ${fn}(score) as s from arcade_score where game = ${game.id} group by member_id)
    select (select s from per where member_id = ${memberId})::int as best,
           (select ${fn}(score) from arcade_score where game = ${game.id} and member_id = ${memberId} and created_at >= ${WEEK_START})::int as "weekBest",
           (select count(*) from per where s ${cmp} (select s from per where member_id = ${memberId}))::int as ahead,
           (select count(*) from per)::int as players,
           (select count(*) from arcade_score where game = ${game.id} and member_id = ${memberId})::int as plays
  `);
  const row = r.rows[0] as { best: number | null; weekBest: number | null; ahead: number; players: number; plays: number };
  const recent = await db.execute(sql`select score from arcade_score where game = ${game.id} and member_id = ${memberId} order by created_at desc limit 5`);
  const best = row.best === null ? null : Number(row.best);
  return {
    best,
    weekBest: row.weekBest === null ? null : Number(row.weekBest),
    rank: best === null ? null : Number(row.ahead) + 1,
    players: Number(row.players),
    plays: Number(row.plays),
    recent: recent.rows.map((x) => Number(x.score)),
  };
}

/** A member's best in every game they played (their card shows them, so others can challenge them). */
export async function recordsOf(memberId: string): Promise<{ gameId: string; best: number }[]> {
  const r = await db.execute(sql`
    select game, case when game = 'demineur' then min(score) else max(score) end::int as best
    from arcade_score where member_id = ${memberId} group by game`);
  return r.rows.map((x) => ({ gameId: x.game as string, best: Number(x.best) }));
}

export interface GameStats {
  gameId: string;
  /** Finished games recorded (one that was abandoned leaves no trace). */
  plays: number;
  players: number;
  last7: number;
  avgScore: number;
  p25: number;
  median: number;
  p75: number;
  /** The best score ever (the lowest for a game where lower wins). */
  record: number;
  /** Games that came with a duration, and their average length in seconds. */
  timed: number;
  avgSeconds: number | null;
}

/** For every game with scores: how much it is played, by how many, and what an ordinary game looks like next to the record. */
export async function statsByGame(): Promise<GameStats[]> {
  const r = await db.execute(sql`
    select game as "gameId", count(*)::int as plays, count(distinct member_id)::int as players,
           count(*) filter (where created_at > now() - interval '7 days')::int as last7,
           avg(score) as avg, percentile_cont(0.25) within group (order by score) as p25,
           percentile_cont(0.5) within group (order by score) as median, percentile_cont(0.75) within group (order by score) as p75,
           max(score)::int as max, min(score)::int as min,
           count(duration_s)::int as timed, avg(duration_s) as avgsec
    from arcade_score group by game`);
  return r.rows.map((x) => {
    const lowWins = gameById(String(x.gameId))?.better === "low";
    return {
      gameId: String(x.gameId),
      plays: Number(x.plays),
      players: Number(x.players),
      last7: Number(x.last7),
      avgScore: Math.round(Number(x.avg)),
      p25: Math.round(Number(x.p25)),
      median: Math.round(Number(x.median)),
      p75: Math.round(Number(x.p75)),
      record: lowWins ? Number(x.min) : Number(x.max),
      timed: Number(x.timed),
      avgSeconds: x.avgsec === null ? null : Math.round(Number(x.avgsec)),
    };
  });
}

export interface CurveStats {
  games: number;
  medianSeconds: number | null;
  medianLevel: number | null;
  /** For each level: how many games got that far. */
  reached: { level: number; games: number }[];
  latest: { name: string; score: number; level: number; seconds: number; playedAt: string }[];
}

/** The real games of a game that reports its level and duration (casse-briques): the data its difficulty curve is judged on. */
export async function curveOf(gameId: string): Promise<CurveStats> {
  const base = sql`from arcade_score where game = ${gameId} and level is not null and duration_s is not null`;
  const sum = await db.execute(sql`select count(*)::int as n, percentile_cont(0.5) within group (order by duration_s) as sec, percentile_cont(0.5) within group (order by level) as lvl ${base}`);
  const row = sum.rows[0] as { n: number; sec: number | null; lvl: number | null };
  const per = await db.execute(sql`select g.l::int as level, count(*)::int as games from generate_series(1, 20) g(l) join arcade_score s on s.game = ${gameId} and s.level >= g.l and s.duration_s is not null group by g.l order by g.l`);
  const last = await db.execute(sql`
    select u.name as name, s.score as score, s.level as level, s.duration_s as seconds, s.created_at as "playedAt"
    from arcade_score s join member m on m.id = s.member_id join "user" u on u.id = m.user_id
    where s.game = ${gameId} and s.level is not null and s.duration_s is not null order by s.created_at desc limit 15`);
  return {
    games: Number(row.n),
    medianSeconds: row.sec === null ? null : Math.round(Number(row.sec)),
    medianLevel: row.lvl === null ? null : Math.round(Number(row.lvl)),
    reached: per.rows.map((x) => ({ level: Number(x.level), games: Number(x.games) })),
    latest: last.rows.map((x) => ({ name: x.name as string, score: Number(x.score), level: Number(x.level), seconds: Number(x.seconds), playedAt: new Date(x.playedAt as string | Date).toISOString() })),
  };
}
