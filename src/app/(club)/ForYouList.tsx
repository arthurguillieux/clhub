"use client";

import { useState, type ReactNode } from "react";

/** « Pour toi »: the first lines, and the others on demand, in place. */
export function ForYouList({ rows, shown }: { rows: { key: string; row: ReactNode }[]; shown: number }) {
  const [all, setAll] = useState(false);
  const more = rows.length - shown;
  return (
    <>
      <div className="flex min-h-7 items-center justify-between gap-3">
        <h2 className="font-display text-lg font-extrabold text-ink">Pour toi</h2>
        {more > 0 && (
          <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="-my-2 min-h-11 text-sm font-semibold text-primary hover:underline">
            {all ? "Voir moins" : more === 1 ? "Voir une autre" : `Voir les ${more} autres`}
          </button>
        )}
      </div>
      <ul className="mt-2.5 flex flex-col gap-1.5">
        {rows.slice(0, all ? undefined : shown).map((r) => (
          <li key={r.key}>{r.row}</li>
        ))}
      </ul>
    </>
  );
}
