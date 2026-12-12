"use client";

import { useEffect, useState } from "react";

/** This page's version, fixed when the site was built (next.config.ts), the same on the server. */
export const MINE = process.env.CLHUB_BUILD ?? "";

/**
 * « Le CLHUB a été mis à jour » : a page left open across a new version calls buttons the server no
 * longer knows (Next's server actions change with each build), and they fail. When the member comes
 * back to the page, or every ten minutes, it asks the server which version it runs; a different one
 * brings this banner, one tap from reloading.
 *
 * It sits at the top, small, and never over the controls of a game (they are at the bottom of the screen); « Plus
 * tard » puts it away until the next new version, so it can never stand between a member and the game.
 */
export function UpdateBanner() {
  const [stale, setStale] = useState(false);
  const [later, setLater] = useState(false);

  useEffect(() => {
    if (!MINE || process.env.NODE_ENV !== "production") return;
    let stop = false;
    const check = async () => {
      if (stop || document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/version", { cache: "no-store" });
        const { v } = (await res.json()) as { v?: string };
        if (!stop && v && v !== MINE) setStale(true);
      } catch {
        // offline or restarting: ask again later
      }
    };
    const timer = window.setInterval(check, 10 * 60 * 1000);
    document.addEventListener("visibilitychange", check);
    return () => {
      stop = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  if (!stale || later) return null;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.5rem)] z-50 flex justify-center px-4 print:hidden">
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-primary/50 bg-surface-raised py-1 pr-1 pl-3 text-xs text-ink shadow-lg">
        Le CLHUB a été mis à jour.
        <button type="button" onClick={() => window.location.reload()} className="min-h-9 rounded-full bg-primary px-3 font-semibold text-primary-ink">
          Recharger
        </button>
        <button type="button" onClick={() => setLater(true)} className="min-h-9 rounded-full px-2 text-muted">
          Plus tard
        </button>
      </div>
    </div>
  );
}

/** Whether an error comes from a page older than the server (a button the new version doesn't know). */
export const isStaleDeployError = (error: Error) => /Server Action|older or newer deployment|failed-to-find-server-action|Loading chunk|ChunkLoadError|dynamically imported module|Failed to load chunk/i.test(error.message);
