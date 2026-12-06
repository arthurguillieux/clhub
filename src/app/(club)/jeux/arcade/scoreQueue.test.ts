import { describe, expect, it } from "vitest";
import { dequeue, enqueue, flushQueue, readQueue, send, type PendingScore } from "./scoreQueue";

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};
const p = (n: number): PendingScore => ({ game: "serpent", score: 10 * n, clientId: `00000000-0000-4000-8000-00000000000${n}`, playedAt: 1 });
const reply = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("score queue", () => {
  it("keeps a score until it is removed, once per id", () => {
    const s = memory();
    enqueue(p(1), s);
    enqueue(p(1), s);
    enqueue(p(2), s);
    expect(readQueue(s)).toHaveLength(2);
    dequeue(p(1).clientId, s);
    expect(readQueue(s).map((x) => x.score)).toEqual([20]);
  });

  it("survives broken or missing storage", () => {
    expect(readQueue(null)).toEqual([]);
    expect(readQueue({ getItem: () => "not json", setItem: () => {} })).toEqual([]);
    expect(() => enqueue(p(1), { getItem: () => null, setItem: () => { throw new Error("full"); } })).not.toThrow();
  });

  it("tells done, refused for good, or later", async () => {
    expect((await send(p(1), reply(200, { ok: true, personalBest: true, club: false, weekLeader: false }))).kind).toBe("done");
    expect(await send(p(1), reply(400, { ok: false, message: "Trop beau." }))).toEqual({ kind: "refused", message: "Trop beau." });
    // An update: the server answers with a page that is not ours, or not at all.
    expect((await send(p(1), reply(502, "<html>Bad gateway</html>"))).kind).toBe("later");
    expect((await send(p(1), reply(404, "x"))).kind).toBe("later");
    expect((await send(p(1), reply(401, { ok: false }))).kind).toBe("later");
    expect((await send(p(1), (async () => { throw new TypeError("network"); }) as unknown as typeof fetch)).kind).toBe("later");
  });

  it("sends what waited, and stops at the first one that must still wait", async () => {
    const s = memory();
    enqueue(p(1), s);
    enqueue(p(2), s);
    enqueue(p(3), s);
    let calls = 0;
    const flaky = (async () => {
      calls++;
      return calls === 1 ? new Response(JSON.stringify({ ok: true }), { status: 200 }) : new Response("down", { status: 503 });
    }) as unknown as typeof fetch;
    expect(await flushQueue(flaky, s)).toBe(1);
    expect(readQueue(s).map((x) => x.score)).toEqual([20, 30]);
    expect(await flushQueue(reply(200, { ok: true }), s)).toBe(2);
    expect(readQueue(s)).toEqual([]);
  });
});
