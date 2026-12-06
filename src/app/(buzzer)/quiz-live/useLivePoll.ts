"use client";

import { useEffect, useRef, useState } from "react";
import type { LiveView } from "@/modules/quiz/domain/live";

const REQUEST_TIMEOUT_MS = 30_000;
const STALE_AFTER_MS = 30_000;

/** The long-poll loop of a live quiz: the server holds each request until the room changes, then we ask again at once. */
export function useLivePoll(code: string, token: string | null, enabled: boolean, onKicked?: () => void) {
  const [view, setView] = useState<LiveView | null>(null);
  const [gone, setGone] = useState(false);
  const [restartCount, setRestartCount] = useState(0);
  const lastMessageAt = useRef(0);
  const kicked = useRef(onKicked);
  useEffect(() => {
    kicked.current = onKicked;
  });

  useEffect(() => {
    if (!enabled || gone) return;
    let alive = true;
    let controller: AbortController | null = null;
    let version = -1;
    lastMessageAt.current = Date.now();
    (async () => {
      while (alive) {
        controller = new AbortController();
        const timeout = setTimeout(() => controller?.abort(), REQUEST_TIMEOUT_MS);
        try {
          const query = `v=${version}${token ? `&token=${encodeURIComponent(token)}` : ""}`;
          const response = await fetch(`/api/quiz-live/${code}/poll?${query}`, { cache: "no-store", signal: controller.signal });
          if (!alive) return;
          if (response.status === 404) return setGone(true);
          if (response.status === 410) return kicked.current?.();
          const next = (await response.json()) as LiveView;
          if (!alive) return;
          version = next.version;
          lastMessageAt.current = Date.now();
          setView(next);
          if (next.ended) return setGone(true);
        } catch {
          if (alive) await new Promise((r) => setTimeout(r, 1000));
        } finally {
          clearTimeout(timeout);
        }
      }
    })();
    return () => {
      alive = false;
      controller?.abort();
    };
  }, [code, token, enabled, gone, restartCount]);

  // Sleeping phone, app switch, network change: reconnect by itself.
  useEffect(() => {
    const restart = () => setRestartCount((n) => n + 1);
    const watchdog = setInterval(() => {
      if (lastMessageAt.current && Date.now() - lastMessageAt.current > STALE_AFTER_MS) restart();
    }, 4000);
    const onVisible = () => {
      if (!document.hidden) restart();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", restart);
    return () => {
      clearInterval(watchdog);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", restart);
    };
  }, []);

  return { view, gone };
}

/** Seconds left on a question, from the server's clock (corrected for the device's own drift). */
export function useCountdown(deadline: number | null, serverNow: number | undefined): number | null {
  const [now, setNow] = useState<number | null>(null);
  const offset = useRef(0);
  useEffect(() => {
    if (serverNow !== undefined) offset.current = serverNow - Date.now();
  }, [serverNow]);
  useEffect(() => {
    if (deadline === null) return;
    const tick = () => setNow(Date.now() + offset.current);
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, [deadline]);
  return deadline === null || now === null ? null : Math.max(0, Math.ceil((deadline - now) / 1000));
}
