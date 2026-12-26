/**
 * New Year's Eve: who has just thrown confetti from their phone, for the television and the other phones to see it fall.
 * In memory only, the last few: nothing is kept.
 */
const MOST = 40;
const EACH_MS = 500;
const holder = globalThis as typeof globalThis & { __clhubConfetti?: { n: number; last: { n: number; by: string; at: number }[] } };
const box = () => (holder.__clhubConfetti ??= { n: 0, last: [] });

export function throwConfetti(by: string, now = Date.now()): void {
  const b = box();
  if (b.last.some((c) => c.by === by && now - c.at < EACH_MS)) return;
  b.last = [...b.last, { n: ++b.n, by, at: now }].slice(-MOST);
}
/** Those thrown after the `since`-th; from the start when this server's count is behind (it has restarted). */
export function confettiSince(since: number): { n: number; by: string[] } {
  const { n, last } = box();
  return { n, by: last.filter((c) => c.n > (since > n ? 0 : since)).map((c) => c.by) };
}
