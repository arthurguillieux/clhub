"use client";

import { useEffect, useState } from "react";
import { newsSeenAction } from "@/app/(club)/nouveautes/actions";
import { LinkButton } from "@/core/ui/components/Button";
import { AGORA_BOARD } from "../domain/catalog";
import type { Preview } from "../types";
import { Words } from "./Board";
import { CORNERS } from "./places";
import { PreviewBody } from "./Preview";
import { reloadVillage } from "./store";

const PARTS = ["Nouveautés", "Petits mots", "Dates"] as const;

/** The notice board of the square: the news of the club, the words of everyone, the dates to come. `at`: straight to that part. */
export function ClubBoard({ at, me }: { at?: "mots" | "dates"; me: string }) {
  const [part, setPart] = useState<(typeof PARTS)[number]>(PARTS[at === "mots" ? 1 : at === "dates" ? 2 : 0]);
  return (
    <>
      <h2 className="shrink-0 px-5 pt-4 pr-14 pb-2 font-display text-xl font-extrabold">Le panneau du club</h2>
      <div role="tablist" aria-label="Sur le panneau" className="flex shrink-0 border-b border-line-soft px-3">
        {PARTS.map((p) => (
          <button key={p} type="button" role="tab" aria-selected={part === p} onClick={() => setPart(p)} className={`min-h-11 flex-1 border-b-2 text-sm font-semibold ${part === p ? "border-primary text-ink" : "border-transparent text-muted hover:text-ink"}`}>
            {p}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={part} className="min-h-0 overflow-y-auto px-5 pt-4 pb-6">
        {part === "Nouveautés" && <News />}
        {part === "Petits mots" && <Words home={AGORA_BOARD} mine={false} />}
        {part === "Dates" && (
          <>
            <PreviewBody what="affiche" me={me} />
            <div className="flex flex-wrap gap-2">
              {CORNERS.affiche!.links.map((l) => (
                <LinkButton key={l.href} href={l.href} variant="ghost">
                  {l.label}
                </LinkButton>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}

/** The last news, day by day, and the way to all the others. Once read here, neither the home page nor the board mentions them any more. */
function News() {
  const [days, setDays] = useState<Preview["news"] | "failed" | null>(null);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    const stop = new AbortController();
    fetch("/api/village/apercu?quoi=nouvelles", { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((p: Preview) => {
        setDays(p.news ?? []);
        void newsSeenAction().then(reloadVillage, () => {});
      })
      .catch(() => stop.signal.aborted || setDays("failed"));
    return () => stop.abort();
  }, [again]);

  if (!days) return <p className="py-6 text-sm text-muted">Un instant…</p>;
  if (days === "failed")
    return (
      <p className="py-4 text-sm text-muted">
        Les nouveautés n&apos;ont pas pu s&apos;afficher.{" "}
        <button type="button" className="min-h-11 underline" onClick={() => setAgain((n) => n + 1)}>
          Réessayer
        </button>
      </p>
    );
  return (
    <>
      {!days.length && <p className="text-sm text-muted">Rien pour l&apos;instant.</p>}
      {days.map((d) => (
        <section key={d.day} aria-label={d.day} className="mb-5">
          <h3 className="mb-2 text-sm font-semibold text-muted first-letter:uppercase">{d.day}</h3>
          <ul className="space-y-3">
            {d.entries.map((e) => (
              <li key={e} className="rounded-xl bg-surface-raised p-3.5 text-[15px] leading-relaxed">
                {e}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <LinkButton href="/nouveautes" variant="ghost">
        Voir toutes les nouveautés
      </LinkButton>
    </>
  );
}
