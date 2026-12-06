import { randomBytes, randomInt } from "node:crypto";
import { db } from "@/core/db/client";
import { quizSoiree } from "@/core/db/schema";
import { everyoneAnswered, initialLive, joinLive, openQuestion, ranked, revealLive, submitLive, toLiveView, type LiveState, type LiveView } from "./domain/live";
import type { StoredQuestion } from "./domain/questions";

/**
 * Live quizzes (soirée mode) live in the server's memory, like the buzzer's rooms (see
 * modules/jeux/data/buzzerRooms.ts for the why): fair and instant in one Node process, nothing to
 * migrate, over in an evening. A redeploy ends the games in progress. The standings are written to
 * Postgres only when a game reaches its end.
 */

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;
const POLL_TIMEOUT_MS = 20_000;
const ONLINE_GRACE_MS = 8_000;
const ROOM_IDLE_TTL_MS = 8 * 60 * 60 * 1000;
const MAX_ROOMS = 50;
const MAX_WAITERS_PER_ROOM = 60;
const SWEEP_INTERVAL_MS = 3_000;

interface Waiter {
  token: string | null;
  release: (view: LiveView) => void;
}

export interface LiveRoom {
  code: string;
  quizId: string;
  title: string;
  questions: StoredQuestion[];
  hostMemberId: string;
  hostName: string;
  createdAt: number;
  lastActivityAt: number;
  state: LiveState;
  version: number;
  ended: boolean;
  saved: boolean;
  lastSeen: Map<string, number>;
  waiters: Set<Waiter>;
  /** Closes the question by itself when its clock runs out. */
  timer: ReturnType<typeof setTimeout> | null;
  onlineSignature: string;
}

interface Registry {
  rooms: Map<string, LiveRoom>;
  sweeper: ReturnType<typeof setInterval> | null;
}

const holder = globalThis as typeof globalThis & { __clhubLiveQuizRegistry?: Registry };
const registry: Registry = (holder.__clhubLiveQuizRegistry ??= { rooms: new Map(), sweeper: null });

const rid = (bytes: number) => randomBytes(bytes).toString("hex");

function isOnline(room: LiveRoom, token: string): boolean {
  if ([...room.waiters].some((w) => w.token === token)) return true;
  return Date.now() - (room.lastSeen.get(token) ?? 0) < ONLINE_GRACE_MS;
}

export function viewOf(room: LiveRoom, token: string | null = null): LiveView {
  return toLiveView(room.state, room.questions, { code: room.code, version: room.version, ended: room.ended, title: room.title, now: Date.now() }, token, (t) => isOnline(room, t));
}

function notify(room: LiveRoom): void {
  room.version++;
  for (const waiter of [...room.waiters]) waiter.release(viewOf(room, waiter.token));
}

const touch = (room: LiveRoom) => {
  room.lastActivityAt = Date.now();
};

const onlineSignature = (room: LiveRoom) => room.state.players.map((p) => (isOnline(room, p.token) ? 1 : 0)).join("");

function clearTimer(room: LiveRoom) {
  if (room.timer) clearTimeout(room.timer);
  room.timer = null;
}

/** Persists the standings once, when the game is over. */
async function saveStandings(room: LiveRoom): Promise<void> {
  if (room.saved || room.state.players.length === 0) return;
  room.saved = true;
  try {
    await db.insert(quizSoiree).values({
      quizId: room.quizId,
      hostId: room.hostMemberId,
      roomCode: room.code,
      results: ranked(room.state.players).map((p) => ({ name: p.name, avatarId: p.avatarId, score: p.score, totalMs: p.totalMs })),
    });
  } catch (error) {
    console.error("Live quiz standings not saved", error);
  }
}

function setState(room: LiveRoom, state: LiveState) {
  room.state = state;
  room.onlineSignature = onlineSignature(room);
  touch(room);
  if (state.phase === "final") void saveStandings(room);
  notify(room);
}

function armTimer(room: LiveRoom) {
  clearTimer(room);
  const { deadline, phase } = room.state;
  if (phase !== "question" || deadline === null) return;
  // A little after the deadline, so a phone's last-second answer still lands.
  room.timer = setTimeout(() => reveal(room), Math.max(0, deadline - Date.now()) + 1600);
  room.timer.unref?.();
}

function reveal(room: LiveRoom) {
  clearTimer(room);
  if (room.state.phase !== "question") return;
  setState(room, revealLive(room.state, room.questions));
}

function sweep(): void {
  const now = Date.now();
  for (const room of [...registry.rooms.values()]) {
    if (now - room.lastActivityAt > ROOM_IDLE_TTL_MS && room.waiters.size === 0) {
      clearTimer(room);
      registry.rooms.delete(room.code);
      continue;
    }
    const signature = onlineSignature(room);
    if (signature !== room.onlineSignature) {
      room.onlineSignature = signature;
      notify(room);
    }
  }
}

function ensureSweeper(): void {
  if (registry.sweeper) return;
  registry.sweeper = setInterval(sweep, SWEEP_INTERVAL_MS);
  registry.sweeper.unref?.();
}

export function createLiveRoom(input: { quizId: string; title: string; questions: StoredQuestion[]; hostMemberId: string; hostName: string }): LiveRoom {
  ensureSweeper();
  if (registry.rooms.size >= MAX_ROOMS) {
    const oldest = [...registry.rooms.values()].sort((a, b) => a.lastActivityAt - b.lastActivityAt)[0];
    if (oldest) {
      clearTimer(oldest);
      registry.rooms.delete(oldest.code);
    }
  }
  let code = "";
  do {
    code = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
  } while (registry.rooms.has(code));
  const now = Date.now();
  const room: LiveRoom = { code, ...input, createdAt: now, lastActivityAt: now, state: initialLive(), version: 0, ended: false, saved: false, lastSeen: new Map(), waiters: new Set(), timer: null, onlineSignature: "" };
  registry.rooms.set(code, room);
  return room;
}

export const getLiveRoom = (code: string): LiveRoom | null => registry.rooms.get(code.trim().toUpperCase()) ?? null;

export const listLiveRoomsByHost = (hostMemberId: string): LiveRoom[] => [...registry.rooms.values()].filter((r) => r.hostMemberId === hostMemberId).sort((a, b) => b.createdAt - a.createdAt);

export const hasPlayer = (room: LiveRoom, token: string) => room.state.players.some((p) => p.token === token);

/** Long-poll: answers at once if the caller is behind, else holds the request until something changes. */
export function longPoll(room: LiveRoom, token: string | null, since: number, signal?: AbortSignal): Promise<LiveView> {
  touch(room);
  if (token) {
    const wasOnline = isOnline(room, token);
    room.lastSeen.set(token, Date.now());
    if (!wasOnline) {
      room.onlineSignature = onlineSignature(room);
      notify(room);
    }
  }
  if (since !== room.version || room.waiters.size >= MAX_WAITERS_PER_ROOM) return Promise.resolve(viewOf(room, token));
  return new Promise((resolve) => {
    let finished = false;
    const waiter: Waiter = { token, release: (view) => finish(view) };
    const timer = setTimeout(() => finish(viewOf(room, token)), POLL_TIMEOUT_MS);
    function finish(view: LiveView) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      room.waiters.delete(waiter);
      if (token) room.lastSeen.set(token, Date.now());
      resolve(view);
    }
    signal?.addEventListener("abort", () => finish(viewOf(room, token)), { once: true });
    room.waiters.add(waiter);
  });
}

export type JoinOutcome = { ok: true; token: string; playerId: string } | { ok: false; error: string };

export function joinRoom(room: LiveRoom, input: { name: string; avatarId: string | null; token: string | null }): JoinOutcome {
  const r = joinLive(room.state, { ...input, freshId: rid(8), freshToken: rid(16) });
  if (!r.ok) return r;
  room.lastSeen.set(r.player.token, Date.now());
  setState(room, r.state);
  return { ok: true, token: r.player.token, playerId: r.player.id };
}

export function answerRoom(room: LiveRoom, token: string, answer: unknown): { ok: true } | { ok: false; error: string } {
  const r = submitLive(room.state, token, answer, Date.now());
  if (!r.ok) return r;
  room.lastSeen.set(token, Date.now());
  const changed = r.state !== room.state;
  room.state = r.state;
  touch(room);
  if (changed) {
    // All in: no need to wait for the clock.
    if (everyoneAnswered(room.state)) reveal(room);
    else notify(room);
  }
  return { ok: true };
}

export type LiveHostAction = "start" | "reveal" | "next" | "again";

/** `start`: from the lobby; `reveal`: close the question now; `next`: after a reveal; `again`: back to the lobby, scores cleared. */
export function applyLiveHost(room: LiveRoom, action: LiveHostAction): LiveView {
  const s = room.state;
  if (action === "start" && s.phase === "lobby" && s.players.length > 0) {
    setState(room, openQuestion(s, room.questions, 0, Date.now()));
    armTimer(room);
  } else if (action === "reveal") reveal(room);
  else if (action === "next" && s.phase === "reveal") {
    setState(room, openQuestion(s, room.questions, s.index + 1, Date.now()));
    armTimer(room);
  } else if (action === "again" && s.phase === "final") {
    room.saved = false;
    setState(room, { ...initialLive(), players: s.players.map((p) => ({ ...p, score: 0, totalMs: 0 })) });
  }
  return viewOf(room);
}

export function endLiveRoom(room: LiveRoom): void {
  clearTimer(room);
  room.ended = true;
  notify(room);
  registry.rooms.delete(room.code);
}
