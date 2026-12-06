import { AVATARS, avatarById } from "@/modules/jeux/domain/avatars";
import { forPlayer, mark, type PlayerQuestion, type StoredQuestion } from "./questions";

/**
 * A quiz played live at a soirée: the host's screen (TV) shows the questions, each phone answers,
 * every answer is marked when the question closes. Pure — no clock, no randomness (the caller hands
 * `now` and fresh ids in), like the buzzer's rules in modules/jeux/domain/buzzer.ts. The room that
 * holds a state per running game is data/liveRooms.ts.
 */

export const MAX_PLAYERS = 24;
export const MAX_NAME_LENGTH = 24;
/** Seconds to answer a question that has no clock of its own. */
export const DEFAULT_SECONDS = 20;
/** A phone's answer may land this long after the deadline (network lag) and still count. */
export const GRACE_MS = 1500;

export type LivePhase = "lobby" | "question" | "reveal" | "final";

export interface LivePlayer {
  id: string;
  /** Secret the phone sends with each request. */
  token: string;
  name: string;
  avatarId: string;
  score: number;
  /** Time spent answering, to tell equal scores apart. */
  totalMs: number;
}

export interface LiveState {
  phase: LivePhase;
  index: number;
  startedAt: number | null;
  deadline: number | null;
  players: LivePlayer[];
  /** This question's answers by player id (not marked until the reveal). */
  answers: Record<string, { answer: unknown; ms: number }>;
  /** What each player won on the question just revealed. */
  gains: Record<string, { points: number; correct: boolean }>;
}

export const initialLive = (): LiveState => ({ phase: "lobby", index: 0, startedAt: null, deadline: null, players: [], answers: {}, gains: {} });

export const cleanName = (raw: string) => raw.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH);

export type JoinResult = { ok: true; state: LiveState; player: LivePlayer } | { ok: false; error: string };

export function joinLive(state: LiveState, input: { name: string; avatarId: string | null; token: string | null; freshId: string; freshToken: string }): JoinResult {
  const name = cleanName(input.name);
  if (!name) return { ok: false, error: "Écris un nom" };
  const existing = input.token ? state.players.find((p) => p.token === input.token) : undefined;
  const wanted = input.avatarId ? avatarById(input.avatarId) : null;
  if (input.avatarId && !wanted) return { ok: false, error: "Animal inconnu" };
  if (wanted && state.players.some((p) => p !== existing && p.avatarId === wanted.id)) return { ok: false, error: "Cet animal vient d'être pris, choisis-en un autre" };
  if (state.players.some((p) => p !== existing && p.name.toLowerCase() === name.toLowerCase())) return { ok: false, error: "Ce nom est déjà pris" };
  if (existing) {
    const player = { ...existing, name, avatarId: wanted?.id ?? existing.avatarId };
    return { ok: true, state: { ...state, players: state.players.map((p) => (p === existing ? player : p)) }, player };
  }
  if (state.phase !== "lobby") return { ok: false, error: "La partie a déjà commencé" };
  if (state.players.length >= MAX_PLAYERS) return { ok: false, error: `Déjà ${MAX_PLAYERS} joueurs` };
  const chosen = wanted ?? AVATARS.find((a) => !state.players.some((p) => p.avatarId === a.id));
  // More players than animals: they share the last one (the name tells them apart).
  const avatarId = chosen?.id ?? AVATARS[AVATARS.length - 1]!.id;
  const player: LivePlayer = { id: input.freshId, token: input.freshToken, name, avatarId, score: 0, totalMs: 0 };
  return { ok: true, state: { ...state, players: [...state.players, player] }, player };
}

export const secondsOf = (q: Pick<StoredQuestion, "timeLimit">) => q.timeLimit ?? DEFAULT_SECONDS;

/** Opens question `index` (or ends the game after the last one). */
export function openQuestion(state: LiveState, questions: StoredQuestion[], index: number, now: number): LiveState {
  const q = questions[index];
  if (!q) return { ...state, phase: "final", startedAt: null, deadline: null, answers: {}, gains: {} };
  return { ...state, phase: "question", index, startedAt: now, deadline: now + secondsOf(q) * 1000, answers: {}, gains: {} };
}

export type SubmitResult = { ok: true; state: LiveState } | { ok: false; error: string };

export function submitLive(state: LiveState, token: string, answer: unknown, now: number): SubmitResult {
  const player = state.players.find((p) => p.token === token);
  if (!player) return { ok: false, error: "Joueur inconnu" };
  if (state.phase !== "question" || state.deadline === null || state.startedAt === null) return { ok: false, error: "Pas de question en cours" };
  if (now > state.deadline + GRACE_MS) return { ok: false, error: "Trop tard" };
  // The first answer stands.
  if (state.answers[player.id]) return { ok: true, state };
  return { ok: true, state: { ...state, answers: { ...state.answers, [player.id]: { answer, ms: Math.max(0, now - state.startedAt) } } } };
}

export const everyoneAnswered = (state: LiveState) => state.players.length > 0 && state.players.every((p) => state.answers[p.id]);

/** Marks the question's answers, adds the points up, and shows the answer. A player who said nothing wins nothing. */
export function revealLive(state: LiveState, questions: StoredQuestion[]): LiveState {
  const q = questions[state.index];
  if (!q || state.phase !== "question") return state;
  const gains: LiveState["gains"] = {};
  const players = state.players.map((p) => {
    const a = state.answers[p.id];
    if (!a) {
      gains[p.id] = { points: 0, correct: false };
      return { ...p, totalMs: p.totalMs + secondsOf(q) * 1000 };
    }
    const m = mark(q, a.answer);
    gains[p.id] = { points: m.points, correct: m.correct };
    return { ...p, score: p.score + m.points, totalMs: p.totalMs + a.ms };
  });
  return { ...state, phase: "reveal", players, gains };
}

export const ranked = (players: LivePlayer[]) => [...players].sort((a, b) => b.score - a.score || a.totalMs - b.totalMs || a.name.localeCompare(b.name));

export interface LiveView {
  code: string;
  version: number;
  ended: boolean;
  title: string;
  phase: LivePhase;
  index: number;
  total: number;
  /** The question as a player sees it: never the right answers. */
  question: PlayerQuestion | null;
  deadline: number | null;
  serverNow: number;
  players: { id: string; name: string; avatarId: string; score: number; answered: boolean; online: boolean; gain: { points: number; correct: boolean } | null }[];
  /** After the reveal only. */
  expected: string | null;
  /** The phone's own player. */
  me: { id: string; rank: number } | null;
}

export function toLiveView(state: LiveState, questions: StoredQuestion[], meta: { code: string; version: number; ended: boolean; title: string; now: number }, token: string | null, online: (token: string) => boolean): LiveView {
  const q = questions[state.index];
  const shown = state.phase === "question" || state.phase === "reveal";
  const order = ranked(state.players);
  const me = token ? state.players.find((p) => p.token === token) : undefined;
  return {
    code: meta.code,
    version: meta.version,
    ended: meta.ended,
    title: meta.title,
    phase: state.phase,
    index: state.index,
    total: questions.length,
    question: shown && q ? forPlayer(q, `${meta.code}|${state.index}`) : null,
    deadline: state.phase === "question" ? state.deadline : null,
    serverNow: meta.now,
    players: (state.phase === "lobby" ? state.players : order).map((p) => ({
      id: p.id,
      name: p.name,
      avatarId: p.avatarId,
      score: p.score,
      answered: !!state.answers[p.id],
      online: online(p.token),
      gain: state.phase === "reveal" ? (state.gains[p.id] ?? null) : null,
    })),
    expected: state.phase === "reveal" && q ? mark(q, null).expected : null,
    me: me ? { id: me.id, rank: order.findIndex((p) => p.id === me.id) + 1 } : null,
  };
}
