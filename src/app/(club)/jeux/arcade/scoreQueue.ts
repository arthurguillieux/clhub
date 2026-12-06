/**
 * Sending a finished game's score so that an update of the site (the server restarting, a new version going live)
 * never eats it: the score is written to the phone first, sent, and kept until the server has said yes (or refused
 * it for good). Each score carries its own id, so a second send after a lost answer counts once.
 */
export interface PendingScore {
  game: string;
  score: number;
  clientId: string;
  playedAt: number;
  /** The version of the game's rules it was played with (see ArcadeGame.rules). */
  rules?: number;
  /** How the game went, when the game says (level reached, seconds of play). */
  level?: number;
  seconds?: number;
}

export interface ScoreOutcome {
  personalBest: boolean;
  club: boolean;
  weekLeader: boolean;
  duplicate?: boolean;
}

export type ScoreResult = ({ ok: true } & ScoreOutcome) | { ok: false; message: string; kept?: boolean };

export type Attempt = { kind: "done"; outcome: ScoreOutcome } | { kind: "refused"; message: string } | { kind: "later" };

const KEY = "clhub-arcade-pending";

type Store = Pick<Storage, "getItem" | "setItem">;
const defaultStore = (): Store | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null; // storage blocked (private mode…)
  }
};

export function readQueue(store: Store | null = defaultStore()): PendingScore[] {
  try {
    const raw = store?.getItem(KEY);
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((p): p is PendingScore => !!p && typeof p.clientId === "string" && typeof p.game === "string" && typeof p.score === "number") : [];
  } catch {
    return [];
  }
}

function write(list: PendingScore[], store: Store | null) {
  try {
    store?.setItem(KEY, JSON.stringify(list.slice(-30)));
  } catch {
    /* full or blocked: the score still goes out now, it just can't wait */
  }
}

export function enqueue(p: PendingScore, store: Store | null = defaultStore()) {
  write([...readQueue(store).filter((q) => q.clientId !== p.clientId), p], store);
}

export function dequeue(clientId: string, store: Store | null = defaultStore()) {
  write(
    readQueue(store).filter((q) => q.clientId !== clientId),
    store,
  );
}

/** One try. Only a clear « no » (400) is final; anything else — an update in progress, a bad network, a lapsed session — means later. */
export async function send(p: PendingScore, fetchFn: typeof fetch = fetch): Promise<Attempt> {
  try {
    const res = await fetchFn("/api/arcade/score", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p), credentials: "same-origin" });
    const json = (await res.json().catch(() => null)) as ({ ok?: boolean; message?: string } & Partial<ScoreOutcome>) | null;
    if (res.ok && json?.ok) return { kind: "done", outcome: { personalBest: !!json.personalBest, club: !!json.club, weekLeader: !!json.weekLeader, duplicate: json.duplicate } };
    if (res.status === 400) return { kind: "refused", message: json?.message ?? "Ce score n'est pas enregistré." };
    return { kind: "later" };
  } catch {
    return { kind: "later" };
  }
}

/** Sends what was kept from earlier games (an update, a lost signal). Returns how many reached the club. */
export async function flushQueue(fetchFn: typeof fetch = fetch, store: Store | null = defaultStore()): Promise<number> {
  let sent = 0;
  for (const p of readQueue(store)) {
    const r = await send(p, fetchFn);
    if (r.kind === "later") break; // the server is not back yet: keep the rest
    dequeue(p.clientId, store);
    if (r.kind === "done") sent++;
  }
  return sent;
}

export function newClientId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  const h = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  return `${h(8)}-${h(4)}-4${h(3)}-a${h(3)}-${h(12)}`;
}
