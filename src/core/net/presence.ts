/**
 * Who has a screen open right now, in this server's memory (one container on the NAS). A game room asks the server
 * for its version every few seconds while it is in front of the player: that is the sign. A restart forgets it,
 * which only means one notification more.
 */
const seen = new Map<string, number>();
const WATCHING_MS = 8000;

const keyOf = (room: string, memberId: string) => `${room}|${memberId}`;

/** `memberId` has `room` open in front of them just now. */
export function markWatching(room: string, memberId: string, now = Date.now()): void {
  seen.set(keyOf(room, memberId), now);
  if (seen.size > 2000) for (const [k, t] of seen) if (now - t > WATCHING_MS) seen.delete(k);
}

/** Whether `memberId` is looking at `room` (their last sign was a few seconds ago at most). */
export function isWatching(room: string, memberId: string, now = Date.now()): boolean {
  const t = seen.get(keyOf(room, memberId));
  return t !== undefined && now - t < WATCHING_MS;
}
