"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { CoverProgress as Progress } from "@/modules/recos/data/import";

const POLL_MS = 5000;

const hour = (ms: number) => new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(ms)).replace(":", " h ");

/**
 * The covers of a Babelio import arriving, live: a bar, how many found, when it should end. Asks
 * the server every few seconds while it runs; says so when it's done, with the shelves to reload.
 */
export function CoverProgress({ initial, watch = false }: { initial: Progress | null; watch?: boolean }) {
  const router = useRouter();
  const [p, setP] = useState(initial);
  const running = p ? !p.finished : watch;

  useEffect(() => {
    if (!running) return;
    let alive = true;
    // The shelves follow: reloaded when new covers came (at most once a minute), and at the end.
    let shownFound = initial?.found ?? 0;
    let lastRefresh = Date.now();
    const tick = async () => {
      const res = await fetch("/api/bibliotheque/couvertures", { cache: "no-store" }).catch(() => null);
      if (!alive || !res?.ok) return;
      const body = (await res.json().catch(() => null)) as { progress: Progress | null } | null;
      if (!alive || !body) return;
      setP(body.progress);
      const now = Date.now();
      const fresh = body.progress && body.progress.found > shownFound;
      if (fresh && (body.progress!.finished || now - lastRefresh > 60_000)) {
        shownFound = body.progress!.found;
        lastRefresh = now;
        router.refresh();
      }
    };
    const timer = window.setInterval(tick, POLL_MS);
    void tick();
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
    // initial: only where the count starts; a new one mustn't restart the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, router]);

  if (!p) return null;
  const pct = p.total ? Math.round((p.done / p.total) * 100) : 100;
  const left = p.minutesLeft;
  return (
    <section aria-label="Les couvertures de ton import" className="mt-5 rounded-xl border border-cat-bricolage/50 bg-cat-bricolage/10 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-bold text-ink">{p.finished ? "Les couvertures sont arrivées" : "Les couvertures arrivent…"}</p>
        <p className="text-xs text-muted tabular-nums">
          {p.done.toLocaleString("fr-FR")} sur {p.total.toLocaleString("fr-FR")} cherchées · {p.found.toLocaleString("fr-FR")} trouvée{p.found > 1 ? "s" : ""}
        </p>
      </div>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={p.total} aria-valuenow={p.done} aria-label="Couvertures cherchées" className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-black/30">
        <div className="h-full rounded-full bg-cat-bricolage transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">{p.finished ? "Tes étagères sont à jour." : left > 0 ? `Encore ${left} min environ, fin vers ${hour(p.endsAt)}. Tu peux fermer la page.` : "Presque fini…"}</p>
        <button type="button" onClick={() => router.refresh()} className="min-h-10 rounded-md border border-line px-3 text-xs font-semibold text-ink hover:bg-surface">
          Recharger les étagères
        </button>
      </div>
    </section>
  );
}
