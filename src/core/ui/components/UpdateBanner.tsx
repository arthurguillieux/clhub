"use client";

import { useEffect, useState } from "react";

/** This page's version, fixed when the site was built (next.config.ts), the same on the server. */
const MINE = process.env.CLHUB_BUILD ?? "";

/**
 * « Le CLHUB a été mis à jour » : a page left open across a new version calls buttons the server no
 * longer knows (Next's server actions change with each build), and they fail. When the member comes
 * back to the page, or every ten minutes, it asks the server which version it runs; a different one
 * brings this banner, one tap from reloading.
 */
export function UpdateBanner() {
  const [stale, setStale] = useState(false);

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

  if (!stale) return null;
  return (
    <div role="status" className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-50 flex justify-center px-4 md:bottom-6 print:hidden">
      <div className="flex items-center gap-3 rounded-full border border-primary/50 bg-surface-raised py-2 pr-2 pl-4 text-sm text-ink shadow-lg">
        Le CLHUB a été mis à jour.
        <button type="button" onClick={() => window.location.reload()} className="min-h-9 rounded-full bg-primary px-4 font-semibold text-primary-ink">
          Recharger
        </button>
      </div>
    </div>
  );
}

/** Whether an error comes from a page older than the server (a button the new version doesn't know). */
export const isStaleDeployError = (error: Error) => /Server Action|older or newer deployment|failed-to-find-server-action/i.test(error.message);
