/** The point counter: players with a running score, and a table of rounds. One phone on the table, nothing is shared. */
export interface ScorePlayer {
  id: string;
  name: string;
  colorKey: string;
  /** Points counted with + and − (the « Compteur » view). */
  score: number;
}

/** One round: the points of each player, by player id (a player missing from it scored nothing). */
export type ScoreRound = Record<string, number>;

export type ScoreWin = "hi" | "lo";

export interface ScoreState {
  players: ScorePlayer[];
  rounds: ScoreRound[];
  /** How many points one tap on + or − is worth. */
  step: number;
  /** Who is ahead: the highest total, or the lowest (golf-like games). */
  win: ScoreWin;
}

export const SCORE_STEPS = [1, 5, 10, 100] as const;
export const SCORE_MAX_PLAYERS = 8;
export const SCORE_LIMIT = 999_999;
export const EMPTY_SCORES: ScoreState = { players: [], rounds: [], step: 1, win: "hi" };

const clamp = (n: number) => Math.min(SCORE_LIMIT, Math.max(-SCORE_LIMIT, Math.round(n)));
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? clamp(v) : null);

/** What the phone had kept, read back with distrust. The first version kept a bare list of players: still understood. */
export function readScores(raw: unknown): ScoreState {
  const list = Array.isArray(raw) ? raw : typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>).players : null;
  const o = typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const players: ScorePlayer[] = [];
  for (const p of Array.isArray(list) ? list : []) {
    if (typeof p !== "object" || p === null) continue;
    const q = p as Record<string, unknown>;
    if (typeof q.id !== "string" || players.some((x) => x.id === q.id)) continue;
    players.push({ id: q.id, name: typeof q.name === "string" ? q.name.slice(0, 40) : "Joueur", colorKey: typeof q.colorKey === "string" ? q.colorKey : "primary", score: num(q.score) ?? 0 });
    if (players.length >= SCORE_MAX_PLAYERS) break;
  }
  const rounds: ScoreRound[] = [];
  for (const r of Array.isArray(o.rounds) ? o.rounds : []) {
    if (typeof r !== "object" || r === null) continue;
    const round: ScoreRound = {};
    for (const p of players) {
      const v = num((r as Record<string, unknown>)[p.id]);
      if (v) round[p.id] = v;
    }
    rounds.push(round);
  }
  const step = SCORE_STEPS.find((s) => s === o.step) ?? 1;
  return { players, rounds: rounds.slice(0, 200), step, win: o.win === "lo" ? "lo" : "hi" };
}

/** The total of a player: the points counted with + and −, plus every round. */
export const totalOf = (s: ScoreState, id: string): number => clamp((s.players.find((p) => p.id === id)?.score ?? 0) + s.rounds.reduce((a, r) => a + (r[id] ?? 0), 0));

/** The players ahead (several when tied), none while nobody has scored anything. */
export function leaders(s: ScoreState): string[] {
  if (s.players.length < 2) return [];
  const totals = s.players.map((p) => totalOf(s, p.id));
  if (totals.every((t) => t === 0)) return [];
  const best = s.win === "hi" ? Math.max(...totals) : Math.min(...totals);
  return s.players.filter((_, i) => totals[i] === best).map((p) => p.id);
}

export const stepScore = (s: ScoreState, id: string, direction: 1 | -1): ScoreState => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, score: clamp(p.score + direction * s.step) } : p)) });

export const addPlayer = (s: ScoreState, id: string, colorKey: string): ScoreState => (s.players.length >= SCORE_MAX_PLAYERS ? s : { ...s, players: [...s.players, { id, name: `Joueur ${s.players.length + 1}`, colorKey, score: 0 }] });

/** A player leaves, and so do their points in every round. */
export const removePlayer = (s: ScoreState, id: string): ScoreState => ({ ...s, players: s.players.filter((p) => p.id !== id), rounds: s.rounds.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== id))) });

/** A score typed in (rather than counted by tap): whole points, kept within the limits. */
export function setScore(s: ScoreState, id: string, value: number): ScoreState {
  if (!Number.isFinite(value)) return s;
  return { ...s, players: s.players.map((p) => (p.id === id ? { ...p, score: clamp(value) } : p)) };
}

/** « Nouvelle manche »: what the counters show is written down as a round, and the counters start again from zero. Nothing to write down while all show zero. */
export function nextRound(s: ScoreState): ScoreState {
  if (s.players.every((p) => p.score === 0)) return s;
  const round: ScoreRound = {};
  for (const p of s.players) if (p.score) round[p.id] = p.score;
  return { ...s, rounds: [...s.rounds, round], players: s.players.map((p) => ({ ...p, score: 0 })) };
}

/** Takes the last round back: its points are on the counters again (added to what they show). */
export function undoRound(s: ScoreState): ScoreState {
  const last = s.rounds[s.rounds.length - 1];
  if (!last) return s;
  return { ...s, rounds: s.rounds.slice(0, -1), players: s.players.map((p) => ({ ...p, score: clamp(p.score + (last[p.id] ?? 0)) })) };
}

/** A new game: every score back to zero and no round, the players stay. */
export const clearScores = (s: ScoreState): ScoreState => ({ ...s, players: s.players.map((p) => ({ ...p, score: 0 })), rounds: [] });
