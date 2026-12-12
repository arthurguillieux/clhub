import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { duel, notification, type Duel } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { isWatching } from "@/core/net/presence";
import { perudoRecords } from "@/modules/perudo/data/tables";
import { namesOf } from "./names";
import { DUEL_GAMES, ENGINES, isDuelGame, soleActor, type DuelGame, type Side } from "../domain/engine";

export interface DuelView {
  id: string;
  game: DuelGame;
  gameName: string;
  /** « au morpion », « à la bataille navale » */
  gameAt: string;
  status: "invited" | "playing" | "done" | "declined";
  side: Side;
  opponent: { id: string; name: string };
  /** Ce que JE peux voir de la partie (jamais les secrets de l'autre : sa flotte, par exemple). */
  state: unknown;
  /** C'est à moi de jouer (ou, pour une invitation, à moi de répondre). */
  myTurn: boolean;
  /** Pour une partie finie : ce que ça donne pour moi. */
  result: "won" | "lost" | "draw" | null;
  /** Fini parce que l'un a abandonné. */
  resigned: boolean;
  version: number;
  updatedAt: Date;
}

export type Outcome = { ok: true; id: string } | { ok: false; message: string };

const STATES = ["invited", "playing", "done", "declined"] as const;

const sideOf = (d: Duel, memberId: string): Side | null => (d.hostId === memberId ? "host" : d.guestId === memberId ? "guest" : null);
const otherOf = (d: Duel, side: Side) => (side === "host" ? d.guestId : d.hostId);

function toView(d: Duel, memberId: string, names: Map<string, string>): DuelView | null {
  const side = sideOf(d, memberId);
  if (!side || !isDuelGame(d.game)) return null;
  const status = (STATES as readonly string[]).includes(d.status) ? (d.status as DuelView["status"]) : "done";
  const oppId = otherOf(d, side);
  const resigned = status === "done" && (d.state as { resigned?: unknown } | null)?.resigned === true;
  return {
    id: d.id,
    game: d.game,
    gameName: DUEL_GAMES[d.game].name,
    gameAt: DUEL_GAMES[d.game].at,
    status,
    side,
    opponent: { id: oppId, name: names.get(oppId) ?? "Quelqu'un" },
    state: ENGINES[d.game].view(d.state, side),
    myTurn: status === "invited" ? side === "guest" : status === "playing" && ENGINES[d.game].canAct(d.state, side),
    result: status !== "done" ? null : d.winnerId === null ? "draw" : d.winnerId === memberId ? "won" : "lost",
    resigned,
    version: d.version,
    updatedAt: d.updatedAt,
  };
}

async function load(id: string): Promise<Duel | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [d] = await db.select().from(duel).where(eq(duel.id, id));
  return d ?? null;
}

/** Une partie vue par l'un des deux joueurs ; personne d'autre n'y a accès. */
export async function getDuelView(id: string, memberId: string): Promise<DuelView | null> {
  const d = await load(id);
  if (!d || !sideOf(d, memberId)) return null;
  return toView(d, memberId, await namesOf([d.hostId, d.guestId]));
}

/** Le numéro de version, pour savoir si l'autre téléphone a joué (une requête minuscule). */
export async function getDuelVersion(id: string, memberId: string): Promise<number | null> {
  const d = await load(id);
  return d && sideOf(d, memberId) ? d.version : null;
}

/** Tous mes duels, ceux où c'est à moi en premier, puis les plus récents. */
export async function listMyDuels(memberId: string): Promise<DuelView[]> {
  const rows = await db.select().from(duel).where(or(eq(duel.hostId, memberId), eq(duel.guestId, memberId))).orderBy(desc(duel.updatedAt)).limit(60);
  const names = await namesOf([...new Set(rows.flatMap((r) => [r.hostId, r.guestId]))]);
  const views = rows.filter((r) => !(r.hostId === memberId ? r.hostHidden : r.guestHidden)).map((r) => toView(r, memberId, names)).filter((v): v is DuelView => v !== null);
  return views.sort((a, b) => Number(b.myTurn) - Number(a.myTurn));
}

/** Combien de duels attendent une réponse ou un coup de ma part. */
export async function waitingForMe(memberId: string): Promise<number> {
  const rows = await db
    .select()
    .from(duel)
    .where(and(inArray(duel.status, ["invited", "playing"]), or(eq(duel.hostId, memberId), eq(duel.guestId, memberId))));
  return rows.filter((d) => {
    const side = sideOf(d, memberId)!;
    if (d.status === "invited") return side === "guest";
    return isDuelGame(d.game) && ENGINES[d.game].canAct(d.state, side);
  }).length;
}

/** Retire les notifications d'un duel que la personne n'a pas encore lues (il n'y en a qu'une à la fois qui compte). */
async function clearUnread(memberId: string, duelId: string, kinds: string[]) {
  await db.delete(notification).where(and(eq(notification.memberId, memberId), inArray(notification.kind, kinds), sql`${notification.payload}->>'duelId' = ${duelId}`, isNull(notification.readAt)));
}

async function tell(to: string, kind: string, d: Duel, by: string, extra: Record<string, unknown> = {}) {
  // Already looking at this duel: the screen shows it, no need to ping them (nor their phone) at every move.
  if (isWatching(`duel:${d.id}`, to)) return;
  await clearUnread(to, d.id, ["duel.invited", "duel.turn", "duel.accepted", "duel.declined", "duel.over"]);
  await createNotification({ memberId: to, kind, entityRef: `duel:${d.id}`, payload: { duelId: d.id, game: d.game, by, ...extra } });
}

/** Lance un défi : l'invité reçoit une notification et accepte ou refuse. Un seul duel ouvert par jeu entre deux personnes. */
export async function challenge(hostId: string, guestId: string, game: unknown): Promise<Outcome> {
  if (!isDuelGame(game)) return { ok: false, message: "Ce jeu n'existe pas encore." };
  if (hostId === guestId) return { ok: false, message: "Il faut un adversaire : choisis quelqu'un du club." };
  const names = await namesOf([hostId, guestId]);
  if (!names.has(guestId)) return { ok: false, message: "Cette personne n'est pas dans le club." };
  const [open] = await db
    .select({ id: duel.id })
    .from(duel)
    .where(and(eq(duel.game, game), inArray(duel.status, ["invited", "playing"]), or(and(eq(duel.hostId, hostId), eq(duel.guestId, guestId)), and(eq(duel.hostId, guestId), eq(duel.guestId, hostId)))));
  if (open) return { ok: true, id: open.id }; // le duel est déjà là : on y retourne
  const [d] = await db.insert(duel).values({ game, hostId, guestId, status: "invited", state: ENGINES[game].initial() }).returning();
  await tell(guestId, "duel.invited", d!, names.get(hostId) ?? "Quelqu'un");
  return { ok: true, id: d!.id };
}

/** L'invité répond : accepter lance la partie (l'hôte commence), refuser la ferme. */
export async function answerChallenge(id: string, memberId: string, accept: boolean): Promise<Outcome> {
  const d = await load(id);
  if (!d || d.guestId !== memberId) return { ok: false, message: "Ce défi n'est pas pour toi." };
  if (d.status !== "invited") return { ok: false, message: "Ce défi a déjà reçu une réponse." };
  const [row] = await db
    .update(duel)
    .set(accept ? { status: "playing", turnId: turnIdOf(d, ENGINES[d.game as DuelGame].initial()), version: sql`${duel.version} + 1`, updatedAt: new Date() } : { status: "declined", version: sql`${duel.version} + 1`, updatedAt: new Date() })
    .where(and(eq(duel.id, id), eq(duel.status, "invited")))
    .returning();
  if (!row) return { ok: false, message: "Ce défi a déjà reçu une réponse." };
  const names = await namesOf([memberId]);
  await tell(d.hostId, accept ? "duel.accepted" : "duel.declined", row, names.get(memberId) ?? "Quelqu'un");
  return { ok: true, id };
}

/** Qui doit jouer (en base) quand il n'y en a qu'un ; personne quand les deux jouent à la fois. */
function turnIdOf(d: Duel, state: unknown): string | null {
  if (!isDuelGame(d.game)) return null;
  const who = soleActor(ENGINES[d.game], state);
  return who === null ? null : who === "host" ? d.hostId : d.guestId;
}

/**
 * Joue un coup. Si l'autre a joué à la même seconde (la version a changé), on relit et on rejoue : aucun coup n'en
 * écrase un autre, et deux joueurs qui posent leur flotte en même temps passent tous les deux.
 */
export async function playMove(id: string, memberId: string, move: unknown): Promise<Outcome> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const d = await load(id);
    if (!d || !isDuelGame(d.game)) return { ok: false, message: "Cette partie n'existe plus." };
    const side = sideOf(d, memberId);
    if (!side) return { ok: false, message: "Cette partie n'est pas la tienne." };
    if (d.status !== "playing") return { ok: false, message: "La partie n'est pas en cours." };
    const engine = ENGINES[d.game];
    if (!engine.canAct(d.state, side)) return { ok: false, message: "Ce n'est pas encore ton tour." };
    const result = engine.apply(d.state, move, side);
    if (!result) return { ok: false, message: "Ce coup n'est pas possible." };
    const opp = otherOf(d, side);
    const winnerId = result.winner === null ? null : result.winner === side ? memberId : opp;
    const [row] = await db
      .update(duel)
      .set({
        state: result.state,
        version: sql`${duel.version} + 1`,
        updatedAt: new Date(),
        ...(result.over ? { status: "done", turnId: null, winnerId, finishedAt: new Date() } : { turnId: turnIdOf(d, result.state) }),
      })
      .where(and(eq(duel.id, id), eq(duel.version, d.version), eq(duel.status, "playing")))
      .returning();
    if (!row) continue; // l'autre a joué entre-temps : on relit
    const names = await namesOf([memberId]);
    const me = names.get(memberId) ?? "Quelqu'un";
    if (result.over) await tell(opp, "duel.over", row, me, { result: result.winner === null ? "draw" : "lost" });
    else if (engine.canAct(result.state, side === "host" ? "guest" : "host")) await tell(opp, "duel.turn", row, me);
    return { ok: true, id };
  }
  return { ok: false, message: "L'autre joueur a joué entre-temps : regarde le plateau." };
}

/** Abandonner : l'adversaire gagne. */
export async function resign(id: string, memberId: string): Promise<Outcome> {
  const d = await load(id);
  const side = d ? sideOf(d, memberId) : null;
  if (!d || !side) return { ok: false, message: "Cette partie n'est pas la tienne." };
  if (d.status !== "playing") return { ok: false, message: "La partie n'est pas en cours." };
  const opp = otherOf(d, side);
  const [row] = await db
    .update(duel)
    .set({ status: "done", turnId: null, winnerId: opp, finishedAt: new Date(), version: sql`${duel.version} + 1`, updatedAt: new Date(), state: { ...(ENGINES[d.game as DuelGame].concede(d.state, side) as object), resigned: true } })
    .where(and(eq(duel.id, id), eq(duel.status, "playing")))
    .returning();
  if (!row) return { ok: false, message: "La partie est déjà finie." };
  const names = await namesOf([memberId]);
  await tell(opp, "duel.over", row, names.get(memberId) ?? "Quelqu'un", { result: "won-resigned" });
  return { ok: true, id };
}

/**
 * Retire un duel de MA liste. Un défi que j'ai lancé sans réponse part pour de bon ; une partie finie ou refusée est
 * seulement masquée pour moi (elle reste dans les bilans, et l'autre la garde) et disparaît quand les deux l'ont retirée.
 * Une partie en cours, on l'abandonne d'abord.
 */
export async function removeDuel(id: string, memberId: string): Promise<Outcome> {
  const d = await load(id);
  const side = d ? sideOf(d, memberId) : null;
  if (!d || !side) return { ok: false, message: "Cette partie n'est pas la tienne." };
  const inbox = ["duel.invited", "duel.turn", "duel.accepted", "duel.declined", "duel.over"];
  const forget = () => db.delete(notification).where(and(eq(notification.memberId, memberId), sql`${notification.payload}->>'duelId' = ${id}`, inArray(notification.kind, inbox)));
  if (d.status === "invited" && side === "host") {
    await db.delete(duel).where(eq(duel.id, id));
    await db.delete(notification).where(and(sql`${notification.payload}->>'duelId' = ${id}`, inArray(notification.kind, inbox)));
    return { ok: true, id };
  }
  if (d.status !== "done" && d.status !== "declined") return { ok: false, message: "Une partie en cours : abandonne-la d'abord." };
  const bothGone = side === "host" ? d.guestHidden : d.hostHidden;
  if (bothGone) await db.delete(duel).where(eq(duel.id, id));
  else await db.update(duel).set(side === "host" ? { hostHidden: true } : { guestHidden: true }).where(eq(duel.id, id));
  await forget();
  return { ok: true, id };
}

/** Revanche : un nouveau défi à l'autre, dans l'autre sens (c'est celui qui la demande qui commence). */
export async function rematch(id: string, memberId: string): Promise<Outcome> {
  const d = await load(id);
  const side = d ? sideOf(d, memberId) : null;
  if (!d || !side) return { ok: false, message: "Cette partie n'est pas la tienne." };
  if (d.status !== "done") return { ok: false, message: "La partie n'est pas finie." };
  return challenge(memberId, otherOf(d, side), d.game);
}

export interface Record3 {
  won: number;
  lost: number;
  draw: number;
}

/** Le bilan de chacun, jeu par jeu : parties finies seulement (un abandon compte comme une défaite). */
export async function duelRecords(): Promise<Map<string, Record3>> {
  const rows = await db.execute(sql`
    select d.game, v.m as member_id,
           count(*) filter (where d.winner_id = v.m)::int as won,
           count(*) filter (where d.winner_id is not null and d.winner_id <> v.m)::int as lost,
           count(*) filter (where d.winner_id is null)::int as draw
    from duel d, lateral (values (d.host_id), (d.guest_id)) v(m)
    where d.status = 'done'
    group by d.game, v.m
  `);
  const out = new Map<string, Record3>();
  for (const r of rows.rows as { game: string; member_id: string; won: number; lost: number; draw: number }[]) out.set(`${r.game}:${r.member_id}`, { won: r.won, lost: r.lost, draw: r.draw });
  for (const [k, v] of await perudoRecords()) out.set(k, v); // le Perudo se joue à plusieurs : même bilan, même présentation
  return out;
}

/** Le bilan d'une personne tous jeux confondus, pour sa fiche et le Wrapped. */
export async function recordOf(memberId: string, since?: Date, until?: Date): Promise<Record3> {
  const rows = await db.execute(sql`
    select count(*) filter (where winner_id = ${memberId})::int as won,
           count(*) filter (where winner_id is not null and winner_id <> ${memberId})::int as lost,
           count(*) filter (where winner_id is null)::int as draw
    from duel
    where status = 'done' and (host_id = ${memberId} or guest_id = ${memberId})
      ${since ? sql`and finished_at >= ${since.toISOString()}` : sql``} ${until ? sql`and finished_at < ${until.toISOString()}` : sql``}
  `);
  const r = rows.rows[0] as Record3 | undefined;
  return { won: r?.won ?? 0, lost: r?.lost ?? 0, draw: r?.draw ?? 0 };
}

/** Mes confrontations directes, par jeu et par adversaire : `jeu:adversaire` → ce que j'y ai gagné, perdu, fait nul. */
export async function headToHead(memberId: string): Promise<Map<string, Record3>> {
  const rows = await db.execute(sql`
    select d.game,
           case when d.host_id = ${memberId} then d.guest_id else d.host_id end as other_id,
           count(*) filter (where d.winner_id = ${memberId})::int as won,
           count(*) filter (where d.winner_id is not null and d.winner_id <> ${memberId})::int as lost,
           count(*) filter (where d.winner_id is null)::int as draw
    from duel d
    where d.status = 'done' and (d.host_id = ${memberId} or d.guest_id = ${memberId})
    group by d.game, other_id
  `);
  const out = new Map<string, Record3>();
  for (const r of rows.rows as { game: string; other_id: string; won: number; lost: number; draw: number }[]) out.set(`${r.game}:${r.other_id}`, { won: r.won, lost: r.lost, draw: r.draw });
  return out;
}
