import type { NextRequest } from "next/server";
import { getSession } from "@/core/auth/session";
import { listen } from "@/core/presence/ears";
import { othersThan } from "@/core/presence/registry";
import { mayVisit } from "@/modules/village/data/access";
import { chatSince } from "@/modules/village/data/chat";
import { recall } from "@/modules/village/data/chatKept";
import { holderOf, holdsLine, keyFor, spotsFor } from "@/modules/village/data/spots";
import { trainFor } from "@/modules/village/data/train";

/**
 * The line kept open with a page of the club (core/presence/ears.ts): first « hello », then whatever happens. `since`:
 * when this visit began, for what was said to all from then on. `once`: only the « hello », for the pages
 * whose network lets no such line through; `key` is then the one they already have.
 */
export const dynamic = "force-dynamic";
/** Under the minute after which the proxies cut a silent line. */
const STILL_MS = 20_000;
/** Then the page opens another, and says again who it is. */
const LONGEST_MS = 15 * 60_000;

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return new Response(null, { status: 204 });
  const { member } = session;
  const village = await mayVisit(member);
  if (village) await recall();
  const asked = request.nextUrl.searchParams;
  const since = Number(asked.get("since")) || Infinity;
  const old = asked.get("key");
  const key = old && holderOf(old)?.member === member.id ? old : keyFor(member.id, member.showPresence);
  const hello = () => ({ key, now: Date.now(), others: othersThan(member.id), lines: village ? chatSince(since) : [], spots: village ? spotsFor(member.id) : {}, train: village ? trainFor(member.id) : null, village });
  if (asked.has("once")) return Response.json(hello(), { headers: { "Cache-Control": "no-store" } });

  let close = () => {};
  const line = new ReadableStream<Uint8Array>({
    start(out) {
      const pen = new TextEncoder();
      const tell = (event: string, data: unknown) => out.enqueue(pen.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      const forget = listen(member.id, tell, village);
      const hangUp = holdsLine(key);
      let closed = false;
      close = () => {
        if (closed) return;
        closed = true;
        clearInterval(still);
        clearTimeout(end);
        forget();
        hangUp();
        try {
          out.close();
        } catch {} // already cut by the page
      };
      const still = setInterval(() => {
        try {
          tell("still", null);
        } catch {
          close();
        }
      }, STILL_MS);
      const end = setTimeout(() => close(), LONGEST_MS);
      request.signal.addEventListener("abort", () => close());
      out.enqueue(pen.encode("retry: 1000\n"));
      tell("hello", hello());
    },
    cancel: () => close(),
  });
  // « no-transform » and « X-Accel-Buffering »: neither Next nor the proxy of the NAS may hold it back to pack it.
  return new Response(line, { headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" } });
}
