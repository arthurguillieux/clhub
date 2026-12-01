import { describe, expect, it } from "vitest";
import { notifyGame, waitForChangeSince } from "./notifier";

const waiters = () => (globalThis as { __clhubKillerWaiters?: Map<string, Set<unknown>> }).__clhubKillerWaiters;
/** How long the wait took, capped: a wait that hangs shows as `cap`. */
async function timed(p: Promise<void>, cap = 2000): Promise<number> {
  const start = Date.now();
  await Promise.race([p, new Promise((r) => setTimeout(r, cap))]);
  return Date.now() - start;
}

describe("waitForChangeSince", () => {
  it("does not wait when the game changed between the first look and the listening", async () => {
    const took = await timed(waitForChangeSince("g1", 10_000, undefined, async () => false));
    expect(took).toBeLessThan(500);
    expect(waiters()?.has("g1")).toBeFalsy();
  });

  it("hears a change notified while it looks again (the wake-up that used to go to nobody)", async () => {
    // The second look still sees the old version (read before the commit), and the commit's
    // notification lands during that look: it must wake this wait, not leave it to the timeout.
    const took = await timed(
      waitForChangeSince("g2", 10_000, undefined, async () => {
        notifyGame("g2");
        return true;
      }),
    );
    expect(took).toBeLessThan(500);
    expect(waiters()?.has("g2")).toBeFalsy();
  });

  it("wakes on the next change, and otherwise ends with its timeout", async () => {
    const wait = waitForChangeSince("g3", 10_000, undefined, async () => true);
    setTimeout(() => notifyGame("g3"), 50);
    expect(await timed(wait)).toBeLessThan(500);
    expect(await timed(waitForChangeSince("g4", 100, undefined, async () => true))).toBeGreaterThanOrEqual(90);
    expect(waiters()?.has("g4")).toBeFalsy();
  });

  it("ends when the client goes away, leaving no waiter behind", async () => {
    const client = new AbortController();
    const wait = waitForChangeSince("g5", 10_000, client.signal, async () => true);
    setTimeout(() => client.abort(), 50);
    expect(await timed(wait)).toBeLessThan(500);
    expect(waiters()?.has("g5")).toBeFalsy();
    // Already gone before asking: nothing to wait for.
    expect(await timed(waitForChangeSince("g6", 10_000, client.signal, async () => true))).toBeLessThan(100);
  });
});
