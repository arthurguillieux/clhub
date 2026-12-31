import { randomInt, randomUUID } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, notification, user, villageMember } from "@/core/db/schema";
import { createNotification } from "@/core/notifications";
import { tellMember } from "@/core/presence/ears";
import { holderOf } from "@/modules/village/data/spots";
import { defaultLook, readLook, type Look } from "@/modules/village/domain/look";
import { HIGH, SEATS, STEP, WIDE } from "../domain/ground";
import { Round, type Bot, type Said } from "../domain/round";
import { stateOf, type Hand, type Phase, type Room, type Seat, type State, type Terrain, type Told } from "../domain/wire";

/**
 * The games of « Plouf ! »: in the server's memory only, for as long as someone is there. Each page moves its own member and says
 * so; the club holds the balloons, the crates, the water and those it plays, and tells everyone ten times a second.
 */
interface There {
  id: string;
  name: string;
  look: Look;
  /** Last heard of. */
  at: number;
}
interface Game {
  id: string;
  terrain: Terrain;
  bots: number;
  sharp: boolean;
  phase: Phase;
  members: Map<string, There>;
  R: Round | null;
  playing: Seat[];
  /** When the round begins, or when the crown is given. */
  next: number;
  crowns: Map<string, number>;
  said: Said[];
  /** Member → the last they said, and when. */
  hands: Map<string, { n: number; at: number }>;
  /** Up to where the round has been played, and when everyone was last told. */
  played: number;
  toldAt: number;
  /** Since when nobody has been there; 0: someone is. */
  empty: number;
}
interface Memory {
  games: Map<string, Game>;
  timer?: ReturnType<typeof setInterval>;
}
const holder = globalThis as typeof globalThis & { __clhubPlouf?: Memory };
const memory = (): Memory => (holder.__clhubPlouf ??= { games: new Map() });

export const COUNT_MS = 3400;
/** Between the last splash and the crown. */
const BREATH_MS = 1700;
const TELLS_MS = 95;
/** Not heard of for that long: they have left. */
export const GONE_MS = 12_000;
/** Their page says nothing any more: they stop where they are. */
const STILL_MS = 900;
const MOST_GAMES = 12;
/** A phone put down, the time to tell someone to come: an empty game waits that long. */
export const EMPTY_MS = 15 * 60_000;
const CLUB = ["Arrosoir", "Épuisette", "Parapluie", "Gouttière", "Bouée"];
/** The faces of those the club plays. */
const clubLook = (i: number): Look => defaultLook(`plouf-${CLUB[i]}`);

const roomOf = (g: Game, now = Date.now()): Room => ({
  id: g.id,
  terrain: g.terrain,
  bots: g.bots,
  sharp: g.sharp,
  phase: g.phase,
  seats: seatsOf(g),
  playing: g.R ? g.playing.map((s) => ({ ...s, crowns: g.crowns.get(s.member ?? s.name) ?? 0 })) : [],
  wait: g.phase === "count" ? Math.max(0, g.next - now) : 0,
  winner: g.phase === "end" ? (g.R?.winner ?? null) : null,
});
function seatsOf(g: Game): Seat[] {
  const seats: Seat[] = [...g.members.values()].slice(0, SEATS).map((m) => ({ member: m.id, name: m.name, look: m.look, crowns: g.crowns.get(m.id) ?? 0 }));
  for (let i = 0; i < g.bots && seats.length < SEATS; i++) seats.push({ member: null, name: CLUB[i]!, look: clubLook(i), crowns: g.crowns.get(CLUB[i]!) ?? 0 });
  return seats;
}
const tellAll = (g: Game, what: { room: Room } | { s: State; n: Record<string, number> }) => {
  for (const id of g.members.keys()) tellMember(id, "plouf", { id: g.id, ...what } satisfies Told);
};
const tellRoom = (g: Game) => tellAll(g, { room: roomOf(g) });
function stateNow(g: Game, said: Said[] = []): { s: State; n: Record<string, number> } {
  return { s: stateOf(g.R!, said), n: Object.fromEntries([...g.hands].map(([id, h]) => [id, h.n])) };
}

// ───────── Coming and going ─────────

async function faceOf(id: string): Promise<{ name: string; look: Look } | null> {
  const [row] = await db.select({ name: user.name, look: villageMember.look }).from(member).innerJoin(user, eq(user.id, member.userId)).leftJoin(villageMember, eq(villageMember.memberId, member.id)).where(eq(member.id, id));
  return row ? { name: row.name, look: row.look ? readLook(row.look) : defaultLook(id) } : null;
}
export interface Open {
  id: string;
  names: string[];
  phase: Phase;
}
/** The games with someone in them. */
export function openGames(now = Date.now()): Open[] {
  sweep(now);
  return [...memory().games.values()].filter((g) => g.members.size).map((g) => ({ id: g.id, names: [...g.members.values()].map((m) => m.name), phase: g.phase }));
}
/** A new game, with whoever opens it. Null: too many are open. */
export async function openGame(id: string, now = Date.now()): Promise<string | null> {
  sweep(now);
  const { games } = memory();
  if (games.size >= MOST_GAMES) for (const g of [...games.values()]) if (!g.members.size) games.delete(g.id);
  if (games.size >= MOST_GAMES) return null;
  const g: Game = { id: randomUUID(), terrain: "jardin", bots: 2, sharp: false, phase: "lobby", members: new Map(), R: null, playing: [], next: 0, crowns: new Map(), said: [], hands: new Map(), played: 0, toldAt: 0, empty: now };
  games.set(g.id, g);
  if (await enter(g.id, id, now)) return g.id;
  games.delete(g.id);
  return null;
}
/** Comes in, or comes back. Null: this game is over. */
export async function enter(game: string, id: string, now = Date.now()): Promise<Room | null> {
  const g = memory().games.get(game);
  if (!g) return null;
  if (!g.members.has(id)) {
    const face = await faceOf(id);
    if (!face || memory().games.get(game) !== g) return null;
    leaveOthers(id, game);
    g.members.set(id, { id, ...face, at: now });
    g.empty = 0;
    run();
    tellRoom(g);
  }
  g.members.get(id)!.at = now;
  return roomOf(g, now);
}
function leaveOthers(id: string, but: string) {
  for (const g of [...memory().games.values()]) if (g.id !== but) leave(g.id, id);
}
export function leave(game: string, id: string, now = Date.now()): void {
  const g = memory().games.get(game);
  if (!g?.members.delete(id)) return;
  g.hands.delete(id);
  if (!g.members.size) return void Object.assign(g, { empty: now, phase: "lobby", R: null, playing: [] });
  // In the middle of a round: they go and dry themselves.
  const seat = g.playing.findIndex((s) => s.member === id);
  const p = g.R?.ps[seat];
  if (p && g.phase !== "end") {
    [p.dx, p.dy] = [0, 0];
    g.R!.soak(p);
  }
  tellRoom(g);
}
function sweep(now: number) {
  for (const g of [...memory().games.values()]) for (const m of [...g.members.values()]) if (now - m.at > GONE_MS) leave(g.id, m.id, now);
  for (const g of [...memory().games.values()]) if (g.empty && now - g.empty > EMPTY_MS) memory().games.delete(g.id);
}

// ───────── Getting ready ─────────

/** The game where they are, if they are there. */
const theirs = (game: string, id: string) => {
  const g = memory().games.get(game);
  return g?.members.has(id) ? g : null;
};
/** Anyone there may change it. False: not while a round is on. */
export function arrange(game: string, id: string, what: { terrain?: unknown; bots?: unknown; sharp?: unknown }): boolean {
  const g = theirs(game, id);
  if (!g || g.phase === "count" || g.phase === "play") return false;
  if (what.terrain === "jardin" || what.terrain === "neige") g.terrain = what.terrain;
  if (typeof what.bots === "number" && Number.isInteger(what.bots)) g.bots = Math.max(0, Math.min(CLUB.length, what.bots));
  if (typeof what.sharp === "boolean") g.sharp = what.sharp;
  tellRoom(g);
  return true;
}
/** « alone »: nobody to play against. */
export function launch(game: string, id: string, now = Date.now()): "ok" | "alone" | "no" {
  const g = theirs(game, id);
  if (!g || g.phase === "count" || g.phase === "play") return "no";
  sweep(now);
  const seats = seatsOf(g);
  if (seats.length < 2) return "alone";
  g.playing = seats;
  g.R = new Round(WIDE, HIGH, randomInt(1, 2 ** 31), seats.map((s): Bot => (s.member ? 0 : g.sharp ? 2 : 1)));
  Object.assign(g, { phase: "count", next: now + COUNT_MS, said: [], hands: new Map(), toldAt: now });
  run();
  tellRoom(g);
  tellAll(g, stateNow(g));
  return "ok";
}
/** Back to the settings, once a round is over. */
export function settle(game: string, id: string): boolean {
  const g = theirs(game, id);
  if (!g || g.phase !== "end") return false;
  Object.assign(g, { phase: "lobby", R: null, playing: [] });
  tellRoom(g);
  return true;
}

// ───────── Playing ─────────

/** What a page says of its member; a page without a line is answered with all there is to know. Null: this game is over for them. */
export function heard(key: string, game: string, hand: Hand | null, now = Date.now()): { room: Room; s?: State; n?: Record<string, number> } | null {
  const who = holderOf(key)?.member;
  const g = who ? theirs(game, who) : null;
  if (!g) return null;
  g.members.get(who!)!.at = now;
  const p = g.R?.ps[g.playing.findIndex((s) => s.member === who)];
  if (hand && p && g.phase === "play") {
    const last = g.hands.get(who!);
    // Two may cross on the way: the newest counts, but no balloon is lost.
    if (!last || hand.n > last.n) {
      const was = [p.dx, p.dy, p.out].join();
      if (hand.wet) g.R!.touched(p);
      g.R!.placed(p, hand.x, hand.y, hand.dx, hand.dy, last ? Math.min(1, (now - last.at) / 1000) : 0.3);
      g.hands.set(who!, { n: hand.n, at: now });
      if (was !== [p.dx, p.dy, p.out].join()) g.toldAt = Math.min(g.toldAt, now - TELLS_MS / 2);
    }
    for (const cell of hand.drop) g.R!.act(p, cell);
  }
  return { room: roomOf(g, now), ...(g.R ? stateNow(g) : {}) };
}

/** Plays every game up to now, and tells what is new. */
export function tick(now = Date.now()): void {
  sweep(now);
  for (const g of [...memory().games.values()]) {
    if (g.phase === "count" && now >= g.next) {
      Object.assign(g, { phase: "play", played: g.next, next: 0 });
      tellRoom(g);
    }
    if (g.phase !== "play") continue;
    const R = g.R!;
    for (const [i, s] of g.playing.entries())
      if (s.member && now - (g.hands.get(s.member)?.at ?? 0) > STILL_MS) [R.ps[i]!.dx, R.ps[i]!.dy] = [0, 0];
    // Held up for a while: it goes on from here, nobody is soaked by what they couldn't see.
    if (now - g.played > 300) g.played = now - 300;
    for (; now - g.played >= STEP * 1000; g.played += STEP * 1000) R.step();
    g.said.push(...R.said);
    R.said = [];
    if (R.over && !g.next) g.next = now + BREATH_MS;
    const ended = !!g.next && now >= g.next;
    if (g.said.length || ended || now - g.toldAt >= TELLS_MS) {
      tellAll(g, stateNow(g, g.said));
      g.said = [];
      g.toldAt = now;
    }
    if (ended) {
      g.phase = "end";
      const won = R.winner === null ? null : g.playing[R.winner]!;
      if (won) g.crowns.set(won.member ?? won.name, (g.crowns.get(won.member ?? won.name) ?? 0) + 1);
      tellRoom(g);
    }
  }
}
function run() {
  const m = memory();
  m.timer ??= setInterval(() => {
    tick();
    if ([...memory().games.values()].some((g) => g.members.size)) return;
    clearInterval(m.timer);
    m.timer = undefined;
  }, 33);
  (m.timer as { unref?: () => void }).unref?.();
}

// ───────── Inviting ─────────

/** Rings the bell of these members, but not twice for the same game. How many were told. */
export async function invite(game: string, id: string, to: string[]): Promise<number> {
  const g = theirs(game, id);
  if (!g) return 0;
  const by = g.members.get(id)!.name;
  let told = 0;
  for (const guest of [...new Set(to)].slice(0, 30)) {
    if (g.members.has(guest)) continue;
    const [known] = await db.select({ id: member.id }).from(member).where(eq(member.id, guest));
    if (!known) continue;
    const [already] = await db.select({ id: notification.id }).from(notification).where(and(eq(notification.memberId, guest), eq(notification.kind, "plouf.invited"), sql`${notification.payload}->>'gameId' = ${game}`)).limit(1);
    if (already) continue;
    // The one of an earlier game, still unread, leads nowhere any more.
    await db.delete(notification).where(and(eq(notification.memberId, guest), eq(notification.kind, "plouf.invited"), isNull(notification.readAt)));
    await createNotification({ memberId: guest, kind: "plouf.invited", entityRef: `plouf:${game}`, payload: { gameId: game, by } });
    told++;
  }
  return told;
}
