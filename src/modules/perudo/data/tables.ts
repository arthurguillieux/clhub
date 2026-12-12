import { randomInt } from "node:crypto";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { notification, perudo, perudoPlayer, type Perudo, type PerudoPlayer } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { isWatching } from "@/core/net/presence";
import { namesOf } from "@/modules/duel/data/names";
import { MAX_SEATS, leavePerudo, newPerudo, parsePerudo, playPerudo, viewPerudo, type PerudoState, type PerudoView } from "../domain/perudo";

/** Un hasard sans biais, pour les dés : tiré par le serveur, jamais par un téléphone. */
const rng = () => randomInt(0, 2 ** 31) / 2 ** 31;

export type Outcome = { ok: true; id: string } | { ok: false; message: string };

export interface PlayerRow {
  memberId: string;
  name: string;
  answer: "host" | "invited" | "joined" | "declined" | "left";
  seat: number | null;
  /** Combien de dés il lui reste (null avant le lancement). */
  dice: number | null;
  me: boolean;
}

export interface TableView {
  id: string;
  status: "lobby" | "playing" | "done";
  isHost: boolean;
  myAnswer: PlayerRow["answer"];
  hostName: string;
  players: PlayerRow[];
  /** La partie, telle que CETTE personne peut la voir (ses dés seulement). */
  game: PerudoView | null;
  /** C'est à moi : de répondre à l'invitation, ou de jouer. */
  myTurn: boolean;
  result: "won" | "lost" | null;
  winnerName: string | null;
  version: number;
  updatedAt: Date;
}

const STATUSES = ["lobby", "playing", "done"] as const;
const NOTICES = ["perudo.invited", "perudo.accepted", "perudo.declined", "perudo.started", "perudo.turn", "perudo.over"];

async function load(id: string): Promise<{ t: Perudo; players: PerudoPlayer[] } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [t] = await db.select().from(perudo).where(eq(perudo.id, id));
  if (!t) return null;
  const players = await db.select().from(perudoPlayer).where(eq(perudoPlayer.perudoId, id)).orderBy(perudoPlayer.position);
  return { t, players };
}

const stateOf = (t: Perudo): PerudoState | null => (t.status === "lobby" ? null : parsePerudo(t.state));

/**
 * Prévient quelqu'un. Une seule notification non lue à la fois par table (la plus récente), sauf les réponses des
 * invités : l'hôte doit savoir qui a rejoint la table et qui l'a refusée.
 */
async function tell(to: string, kind: string, t: Perudo, by: string, extra: Record<string, unknown> = {}) {
  // Already looking at this table: the screen shows it, no need to ping them (nor their phone) at every move.
  if (isWatching(`perudo:${t.id}`, to)) return;
  if (kind !== "perudo.accepted" && kind !== "perudo.declined")
    await db.delete(notification).where(and(eq(notification.memberId, to), inArray(notification.kind, NOTICES), sql`${notification.payload}->>'perudoId' = ${t.id}`, isNull(notification.readAt)));
  await createNotification({ memberId: to, kind, entityRef: `perudo:${t.id}`, payload: { perudoId: t.id, by, ...extra } });
}

function toView(t: Perudo, players: PerudoPlayer[], memberId: string, names: Map<string, string>): TableView | null {
  const me = players.find((p) => p.memberId === memberId);
  if (!me) return null;
  const status = (STATUSES as readonly string[]).includes(t.status) ? (t.status as TableView["status"]) : "done";
  const state = stateOf(t);
  const game = state && me.seat !== null ? viewPerudo(state, me.seat) : null;
  const rows: PlayerRow[] = players.map((p) => ({
    memberId: p.memberId,
    name: names.get(p.memberId) ?? "Quelqu'un",
    answer: p.answer as PlayerRow["answer"],
    seat: p.seat,
    dice: state && p.seat !== null ? (state.dice[p.seat]?.length ?? 0) : null,
    me: p.memberId === memberId,
  }));
  return {
    id: t.id,
    status,
    isHost: me.answer === "host",
    myAnswer: me.answer as PlayerRow["answer"],
    hostName: rows.find((r) => r.answer === "host")?.name ?? "Quelqu'un",
    players: rows,
    game,
    myTurn: status === "lobby" ? me.answer === "invited" : status === "playing" && !!game?.myTurn,
    result: status !== "done" || me.seat === null ? null : t.winnerId === memberId ? "won" : "lost",
    winnerName: t.winnerId ? (names.get(t.winnerId) ?? null) : null,
    version: t.version,
    updatedAt: t.updatedAt,
  };
}

/** Une table vue par l'un de ses membres ; personne d'autre n'y a accès. */
export async function getTableView(id: string, memberId: string): Promise<TableView | null> {
  const l = await load(id);
  if (!l || !l.players.some((p) => p.memberId === memberId)) return null;
  return toView(l.t, l.players, memberId, await namesOf(l.players.map((p) => p.memberId)));
}

export async function getTableVersion(id: string, memberId: string): Promise<number | null> {
  const l = await load(id);
  return l && l.players.some((p) => p.memberId === memberId) ? l.t.version : null;
}

/** Mes tables, celles qui m'attendent d'abord. Les invitations refusées et les parties retirées de ma liste n'y sont plus. */
export async function listMyTables(memberId: string): Promise<TableView[]> {
  const mine = await db.select({ id: perudoPlayer.perudoId }).from(perudoPlayer).where(and(eq(perudoPlayer.memberId, memberId), eq(perudoPlayer.hidden, false)));
  if (!mine.length) return [];
  const ids = mine.map((m) => m.id);
  const tables = await db.select().from(perudo).where(inArray(perudo.id, ids)).orderBy(desc(perudo.updatedAt)).limit(60);
  const players = await db.select().from(perudoPlayer).where(inArray(perudoPlayer.perudoId, tables.map((t) => t.id))).orderBy(perudoPlayer.position);
  const names = await namesOf([...new Set(players.map((p) => p.memberId))]);
  const views = tables
    .map((t) => toView(t, players.filter((p) => p.perudoId === t.id), memberId, names))
    .filter((v): v is TableView => v !== null && v.myAnswer !== "declined");
  return views.sort((a, b) => Number(b.myTurn) - Number(a.myTurn));
}

/** Combien de tables attendent une réponse ou un coup de ma part. */
export async function waitingPerudo(memberId: string): Promise<number> {
  return (await listMyTables(memberId)).filter((v) => v.myTurn && v.status !== "done").length;
}

/** Invite de une à trois personnes à une table de Perudo : elles reçoivent une notification et rejoignent (ou non). */
export async function createTable(hostId: string, guestIds: string[]): Promise<Outcome> {
  const guests = [...new Set(guestIds)].filter((g) => g !== hostId);
  if (guests.length < 1 || guests.length > MAX_SEATS - 1) return { ok: false, message: `Invite de 1 à ${MAX_SEATS - 1} personnes du club.` };
  const names = await namesOf([hostId, ...guests]);
  if (guests.some((g) => !names.has(g)) || !names.has(hostId)) return { ok: false, message: "Une de ces personnes n'est pas dans le club." };
  const [t] = await db.insert(perudo).values({ hostId, status: "lobby" }).returning();
  await db.insert(perudoPlayer).values([
    { perudoId: t!.id, memberId: hostId, position: 0, answer: "host" },
    ...guests.map((g, i) => ({ perudoId: t!.id, memberId: g, position: i + 1, answer: "invited" })),
  ]);
  for (const g of guests) await tell(g, "perudo.invited", t!, names.get(hostId) ?? "Quelqu'un", { players: guests.length + 1 });
  return { ok: true, id: t!.id };
}

const bump = { version: sql`${perudo.version} + 1`, updatedAt: new Date() };

/** Un invité rejoint la table, ou la refuse. */
export async function answerInvite(id: string, memberId: string, accept: boolean): Promise<Outcome> {
  const l = await load(id);
  const me = l?.players.find((p) => p.memberId === memberId);
  if (!l || !me || me.answer !== "invited") return { ok: false, message: "Cette invitation n'est pas pour toi." };
  if (l.t.status !== "lobby") return { ok: false, message: "La partie est déjà lancée." };
  await db.update(perudoPlayer).set({ answer: accept ? "joined" : "declined" }).where(and(eq(perudoPlayer.perudoId, id), eq(perudoPlayer.memberId, memberId)));
  const [t] = await db.update(perudo).set(bump).where(eq(perudo.id, id)).returning();
  const names = await namesOf([memberId]);
  await tell(l.t.hostId, accept ? "perudo.accepted" : "perudo.declined", t!, names.get(memberId) ?? "Quelqu'un");
  return { ok: true, id };
}

/** L'hôte lance la partie avec ceux qui sont venus ; ceux qui n'ont pas répondu sont laissés de côté. */
export async function startTable(id: string, hostId: string): Promise<Outcome> {
  const l = await load(id);
  if (!l || l.t.hostId !== hostId) return { ok: false, message: "Seul celui qui a lancé la table peut la démarrer." };
  if (l.t.status !== "lobby") return { ok: false, message: "La partie est déjà lancée." };
  const seated = l.players.filter((p) => p.answer === "host" || p.answer === "joined");
  if (seated.length < 2) return { ok: false, message: "Il faut au moins un invité qui a rejoint la table." };
  const [t] = await db
    .update(perudo)
    .set({ status: "playing", state: newPerudo(seated.length, rng), ...bump })
    .where(and(eq(perudo.id, id), eq(perudo.status, "lobby")))
    .returning();
  if (!t) return { ok: false, message: "La partie est déjà lancée." };
  for (const [seat, p] of seated.entries()) await db.update(perudoPlayer).set({ seat }).where(and(eq(perudoPlayer.perudoId, id), eq(perudoPlayer.memberId, p.memberId)));
  await db.update(perudoPlayer).set({ answer: "declined" }).where(and(eq(perudoPlayer.perudoId, id), eq(perudoPlayer.answer, "invited")));
  const names = await namesOf([hostId]);
  for (const p of seated.filter((x) => x.memberId !== hostId)) await tell(p.memberId, "perudo.started", t, names.get(hostId) ?? "Quelqu'un", { players: seated.length });
  return { ok: true, id };
}

/** Écrit un nouvel état (si personne n'a joué entre-temps) et prévient ceux qui doivent l'être. */
async function commit(l: { t: Perudo; players: PerudoPlayer[] }, next: PerudoState, byId: string, left?: string): Promise<boolean> {
  const winner = next.over && next.winner !== null ? l.players.find((p) => p.seat === next.winner) : null;
  const [row] = await db
    .update(perudo)
    .set({ state: next, ...bump, ...(next.over ? { status: "done", winnerId: winner?.memberId ?? null, finishedAt: new Date() } : {}) })
    .where(and(eq(perudo.id, l.t.id), eq(perudo.version, l.t.version), eq(perudo.status, "playing")))
    .returning();
  if (!row) return false;
  if (left) await db.update(perudoPlayer).set({ answer: "left" }).where(and(eq(perudoPlayer.perudoId, l.t.id), eq(perudoPlayer.memberId, left)));
  const names = await namesOf([byId]);
  const by = names.get(byId) ?? "Quelqu'un";
  if (next.over) {
    for (const p of l.players.filter((x) => x.seat !== null && x.memberId !== byId && x.answer !== "left")) await tell(p.memberId, "perudo.over", row, by, { result: p.memberId === winner?.memberId ? "won" : "lost" });
  } else {
    const who = l.players.find((p) => p.seat === next.turn);
    if (who && who.memberId !== byId) await tell(who.memberId, "perudo.turn", row, by);
  }
  return true;
}

/** Joue un coup (annoncer, dudo, calza). Si quelqu'un a joué à la même seconde, on relit et on rejoue. */
export async function playMove(id: string, memberId: string, move: unknown): Promise<Outcome> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const l = await load(id);
    const me = l?.players.find((p) => p.memberId === memberId);
    if (!l || !me) return { ok: false, message: "Cette partie n'est pas la tienne." };
    if (l.t.status !== "playing" || me.seat === null || me.answer === "left") return { ok: false, message: "La partie n'est pas en cours." };
    const state = stateOf(l.t);
    if (!state) return { ok: false, message: "Cette partie est abîmée." };
    if (state.turn !== me.seat || state.over) return { ok: false, message: "Ce n'est pas encore ton tour." };
    const next = playPerudo(state, move, me.seat, rng);
    if (!next) return { ok: false, message: "Ce coup n'est pas possible." };
    if (await commit(l, next, memberId)) return { ok: true, id };
  }
  return { ok: false, message: "Quelqu'un a joué entre-temps : regarde la table." };
}

/** Quitter la table en cours de partie (ses dés disparaissent), ou refuser/annuler avant le lancement. */
export async function leaveTable(id: string, memberId: string): Promise<Outcome> {
  const l = await load(id);
  const me = l?.players.find((p) => p.memberId === memberId);
  if (!l || !me) return { ok: false, message: "Cette partie n'est pas la tienne." };
  if (l.t.status === "lobby") {
    if (me.answer === "host") return removeTable(id, memberId);
    if (me.answer === "invited") return answerInvite(id, memberId, false);
    if (me.answer !== "joined") return { ok: false, message: "Tu n'es pas à cette table." };
    // arrivé à la table puis changé d'avis : on repasse en « refusé », l'hôte est prévenu
    await db.update(perudoPlayer).set({ answer: "declined" }).where(and(eq(perudoPlayer.perudoId, id), eq(perudoPlayer.memberId, memberId)));
    const [t] = await db.update(perudo).set(bump).where(eq(perudo.id, id)).returning();
    await tell(l.t.hostId, "perudo.declined", t!, (await namesOf([memberId])).get(memberId) ?? "Quelqu'un");
    return { ok: true, id };
  }
  if (l.t.status !== "playing" || me.seat === null || me.answer === "left") return { ok: false, message: "La partie n'est pas en cours." };
  for (let attempt = 0; attempt < 4; attempt++) {
    const cur = attempt === 0 ? l : await load(id);
    if (!cur || cur.t.status !== "playing") return { ok: false, message: "La partie est déjà finie." };
    const state = stateOf(cur.t);
    const next = state ? leavePerudo(state, me.seat, rng) : null;
    if (!next) return { ok: false, message: "Tu as déjà quitté la table." };
    if (await commit(cur, next, memberId, memberId)) return { ok: true, id };
  }
  return { ok: false, message: "Quelqu'un a joué entre-temps : réessaie." };
}

/**
 * Retire une table de MA liste. Une table pas encore lancée, que j'ai ouverte, part pour de bon. Une partie finie est
 * masquée pour moi seulement et disparaît quand plus personne ne la garde (elle compte dans les bilans d'ici là).
 */
export async function removeTable(id: string, memberId: string): Promise<Outcome> {
  const l = await load(id);
  const me = l?.players.find((p) => p.memberId === memberId);
  if (!l || !me) return { ok: false, message: "Cette partie n'est pas la tienne." };
  const forget = (idOnly: boolean) => db.delete(notification).where(and(inArray(notification.kind, NOTICES), sql`${notification.payload}->>'perudoId' = ${id}`, idOnly ? sql`true` : eq(notification.memberId, memberId)));
  if (l.t.status === "lobby" && me.answer === "host") {
    await db.delete(perudo).where(eq(perudo.id, id));
    await forget(true);
    return { ok: true, id };
  }
  if (l.t.status === "playing" && me.answer !== "left" && me.answer !== "declined") return { ok: false, message: "Une partie en cours : quitte d'abord la table." };
  await db.update(perudoPlayer).set({ hidden: true }).where(and(eq(perudoPlayer.perudoId, id), eq(perudoPlayer.memberId, memberId)));
  const stay = l.players.filter((p) => p.memberId !== memberId && !p.hidden && p.answer !== "declined");
  if (l.t.status === "done" && stay.length === 0) await db.delete(perudo).where(eq(perudo.id, id));
  await forget(false);
  return { ok: true, id };
}

/** Une nouvelle partie avec les mêmes joueurs, lancée par celui qui la demande. */
export async function rematchTable(id: string, memberId: string): Promise<Outcome> {
  const l = await load(id);
  const me = l?.players.find((p) => p.memberId === memberId);
  if (!l || !me) return { ok: false, message: "Cette partie n'est pas la tienne." };
  if (l.t.status !== "done") return { ok: false, message: "La partie n'est pas finie." };
  const others = l.players.filter((p) => p.seat !== null && p.memberId !== memberId).map((p) => p.memberId);
  return createTable(memberId, others);
}

export interface Record3 {
  won: number;
  lost: number;
  draw: number;
}

/** Le bilan de chacun au Perudo (`perudo:membre`) : une victoire = dernier en vie ; toute autre place, sortie ou départ = une défaite. */
export async function perudoRecords(): Promise<Map<string, Record3>> {
  const rows = await db.execute(sql`
    select pp.member_id,
           count(*) filter (where p.winner_id = pp.member_id)::int as won,
           count(*) filter (where p.winner_id is distinct from pp.member_id)::int as lost
    from perudo p join perudo_player pp on pp.perudo_id = p.id
    where p.status = 'done' and pp.seat is not null
    group by pp.member_id
  `);
  const out = new Map<string, Record3>();
  for (const r of rows.rows as { member_id: string; won: number; lost: number }[]) out.set(`perudo:${r.member_id}`, { won: r.won, lost: r.lost, draw: 0 });
  return out;
}
