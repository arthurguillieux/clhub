import { and, asc, count, desc, eq, max, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { item, member, scoreGame, scoreSheet, user } from "@/core/db/schema";

/**
 * The club's score book: the point counter's games, kept by game. Every member reads it; a sheet is
 * removed by whoever saved it (or an admin). Only games are listed, never members against each other.
 */

export const SCORE_LIMITS = { gameName: 60, playerName: 40, players: 20, note: 300, score: 1_000_000 };

export type SheetPlayer = { name: string; colorKey: string; score: number };
type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

/** The games already in the book, the most recently played first, with their number of sheets. */
export async function listScoreGames() {
  const rows = await db
    .select({ id: scoreGame.id, name: scoreGame.name, sheets: count(scoreSheet.id), lastPlayed: max(scoreSheet.playedOn) })
    .from(scoreGame)
    .leftJoin(scoreSheet, eq(scoreSheet.gameId, scoreGame.id))
    .groupBy(scoreGame.id)
    .orderBy(desc(max(scoreSheet.playedOn)), asc(scoreGame.name));
  return rows.map((r) => ({ id: r.id, name: r.name, sheets: Number(r.sheets), lastPlayed: r.lastPlayed }));
}

/** The Prêtothèque's games not in the book yet: suggestions when saving a first game. */
export async function lendableGameNames(): Promise<string[]> {
  const rows = await db
    .select({ name: item.name })
    .from(item)
    .where(and(eq(item.category, "jeux"), sql`not exists (select 1 from ${scoreGame} where lower(${scoreGame.name}) = lower(${item.name}))`))
    .orderBy(asc(item.name));
  return [...new Set(rows.map((r) => r.name.trim()))].slice(0, 40);
}

/** The players as the counter had them, cleaned: names trimmed, empty names dropped, whole scores. */
export function cleanPlayers(players: SheetPlayer[]): SheetPlayer[] {
  return players
    .map((p) => ({ name: p.name.replace(/\s+/g, " ").trim().slice(0, SCORE_LIMITS.playerName), colorKey: p.colorKey.slice(0, 30), score: Math.round(p.score) }))
    .filter((p) => p.name && Math.abs(p.score) <= SCORE_LIMITS.score);
}

/** A sheet saved into a game of the book, or into a new game created on the way. */
export async function saveSheet(
  memberId: string,
  input: { gameId: string | null; newGame: string | null; playedOn: string; players: SheetPlayer[]; note: string },
): Promise<Result<{ gameId: string; gameName: string }>> {
  const players = cleanPlayers(input.players);
  if (players.length === 0) return fail("Il n'y a aucun joueur à enregistrer.");
  if (players.length > SCORE_LIMITS.players) return fail(`${SCORE_LIMITS.players} joueurs au plus.`);
  let game: { id: string; name: string } | undefined;
  if (input.gameId) {
    [game] = await db.select({ id: scoreGame.id, name: scoreGame.name }).from(scoreGame).where(eq(scoreGame.id, input.gameId)).limit(1);
    if (!game) return fail("Ce jeu n'est plus dans le carnet.");
  } else {
    const name = (input.newGame ?? "").replace(/\s+/g, " ").trim().slice(0, SCORE_LIMITS.gameName);
    if (!name) return fail("Dis à quel jeu vous avez joué.");
    // The same game typed again (« catan » for « Catan ») goes into the one already there.
    [game] = await db.select({ id: scoreGame.id, name: scoreGame.name }).from(scoreGame).where(sql`lower(${scoreGame.name}) = lower(${name})`).limit(1);
    if (!game) [game] = await db.insert(scoreGame).values({ name, createdById: memberId }).returning({ id: scoreGame.id, name: scoreGame.name });
  }
  if (!game) return fail("Impossible d'ajouter ce jeu.");
  await db.insert(scoreSheet).values({ gameId: game.id, playedOn: input.playedOn, players, note: input.note.trim().slice(0, SCORE_LIMITS.note), savedById: memberId });
  return { ok: true, gameId: game.id, gameName: game.name };
}

/** One game of the book and its sheets, the latest first; each player in the order of their score. */
export async function getScoreGame(id: string) {
  const [game] = await db.select().from(scoreGame).where(eq(scoreGame.id, id)).limit(1);
  if (!game) return null;
  const sheets = await db
    .select({ sheet: scoreSheet, savedBy: user.name })
    .from(scoreSheet)
    .leftJoin(member, eq(member.id, scoreSheet.savedById))
    .leftJoin(user, eq(user.id, member.userId))
    .where(eq(scoreSheet.gameId, id))
    .orderBy(desc(scoreSheet.playedOn), desc(scoreSheet.createdAt));
  return {
    id: game.id,
    name: game.name,
    sheets: sheets.map(({ sheet, savedBy }) => ({
      id: sheet.id,
      playedOn: sheet.playedOn,
      note: sheet.note,
      savedById: sheet.savedById,
      savedBy,
      players: [...sheet.players].sort((a, b) => b.score - a.score),
    })),
  };
}

/** A sheet removed by whoever saved it, or an admin; a game left without sheets leaves the book. */
export async function deleteSheet(sheetId: string, by: { memberId: string; admin: boolean }): Promise<Result<{ gameId: string; gameLeft: boolean }>> {
  const [sheet] = await db.select({ gameId: scoreSheet.gameId, savedById: scoreSheet.savedById }).from(scoreSheet).where(eq(scoreSheet.id, sheetId)).limit(1);
  if (!sheet) return fail("Cette partie n'est plus dans le carnet.");
  if (!by.admin && sheet.savedById !== by.memberId) return fail("Seule la personne qui l'a enregistrée peut la retirer.");
  await db.delete(scoreSheet).where(eq(scoreSheet.id, sheetId));
  const [left] = await db.select({ n: count() }).from(scoreSheet).where(eq(scoreSheet.gameId, sheet.gameId));
  if (!left || Number(left.n) === 0) await db.delete(scoreGame).where(eq(scoreGame.id, sheet.gameId));
  return { ok: true, gameId: sheet.gameId, gameLeft: !!left && Number(left.n) > 0 };
}
