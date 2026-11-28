/**
 * A plain counter per key over a sliding window, in this server's memory (one container on the NAS:
 * no need for more). For the links that work without an account — a leaked link can't hammer the
 * server with photos or page fetches. A restart forgets the counts, which is fine.
 */
const hits = new Map<string, number[]>();

/** Whether `key` may act once more: at most `limit` times in the last `windowMs`. Counts this one when allowed. */
export function allow(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  // Keep the map small: forget keys idle for long.
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return true;
}
