"use client";

import { useState, useTransition } from "react";
import type { CoverProgress as Progress } from "@/modules/recos/data/import";
import { CoverProgress } from "./CoverProgress";
import { missingCoversAction } from "./actions";

/**
 * Top of one's Bibliothèque: the covers being looked for (the bar), or, when some books still have
 * none, the button that looks for them again.
 */
export function CoversBar({ initial, missing }: { initial: Progress | null; missing: number }) {
  const [started, setStarted] = useState(false);
  const [refused, setRefused] = useState(false);
  const [pending, start] = useTransition();

  if ((initial && !initial.finished) || started) return <CoverProgress initial={initial} watch />;
  if (initial?.finished) return <CoverProgress initial={initial} />;
  if (missing === 0) return null;
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm">
      <span className="text-ink">
        {missing.toLocaleString("fr-FR")} livre{missing > 1 ? "s" : ""} sans couverture.
        {refused && <span className="block text-xs text-muted">Déjà cherché plusieurs fois cette heure-ci : réessaie un peu plus tard.</span>}
      </span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const n = await missingCoversAction();
            if (n > 0) setStarted(true);
            else setRefused(true);
          })
        }
        className="inline-flex min-h-11 items-center rounded-md bg-cat-bricolage px-4 text-sm font-bold text-black disabled:opacity-60"
      >
        {pending ? "Un instant…" : "Chercher leurs couvertures"}
      </button>
    </div>
  );
}
