"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { WhoLine, WhoThing } from "@/modules/partager/whoHas";
import { miniOf } from "@/core/storage/coverMini";

const VERB: Record<WhoLine["kind"], (who: string) => string> = {
  emprunter: (who) => `À emprunter chez ${who}`,
  don: (who) => (who === "toi" ? "Tu le donnes" : `Donné par ${who}`),
  chez: (who) => (who === "toi" ? "Tu l'as à la maison" : who.endsWith(" et toi") ? `${who}, vous l'avez à la maison` : `${who} ${/ et /.test(who) ? "l'ont" : "l'a"} à la maison`),
  reco: (who) => `Recommandé par ${who}`,
  recette: (who) => (who === "toi" ? "Ta recette" : `La recette de ${who}`),
};

const ICON: Record<WhoLine["kind"], string> = { emprunter: "🤝", don: "🎁", chez: "🏠", reco: "💬", recette: "🍲" };

/**
 * « Que cherchez-vous ? » at the top of Partager: one types a book, a tool, a dish… and the club
 * answers in plain words — to borrow from Léa, given by Sam, at two people's home, recommended by three.
 */
export function WhoHas({ color }: { color: string }) {
  const [q, setQ] = useState("");
  const [result, setResult] = useState<{ q: string; things: WhoThing[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const query = q.trim();

  useEffect(() => {
    if (query.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/qui-l-a?q=${encodeURIComponent(query)}`, { signal: ctrl.signal, cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        setResult(await res.json());
        setFailed(false);
      } catch (e) {
        if (!ctrl.signal.aborted) setFailed(true);
        void e;
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query]);

  const shown = query.length >= 2 && result ? result : null;
  const waiting = query.length >= 2 && result?.q !== query && !failed;

  return (
    <section aria-label="Que cherchez-vous ?" className="mt-6">
      <label htmlFor="qui-l-a" className="font-display text-lg font-extrabold text-ink">
        Que cherchez-vous ?
      </label>
      <div className="relative mt-2">
        <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">
          🔎
        </span>
        <input
          id="qui-l-a"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Un livre, une perceuse, un pull, un gratin dauphinois…"
          autoComplete="off"
          className="min-h-12 w-full rounded-full border bg-surface pr-4 pl-11 text-base text-ink placeholder:text-muted focus:ring-2 focus:outline-none"
          style={{ borderColor: `color-mix(in srgb, ${color} 40%, var(--line))`, ["--tw-ring-color" as string]: color }}
        />
      </div>
      <p className="mt-1.5 text-xs text-muted">Dans la Prêtothèque, les Cabanes à dons, les bibliothèques, les recos et les recettes de tout le club.</p>

      {failed && query.length >= 2 && <p className="mt-3 text-sm text-red-600 dark:text-red-400">La recherche n&apos;a pas répondu : réessaie dans un instant.</p>}
      {shown && !waiting && shown.things.length === 0 && (
        <p className="mt-3 text-sm text-muted">Rien au club pour « {query} » pour l&apos;instant. Tu peux le demander au club avec « Besoin d&apos;un coup de main ? » dans la Prêtothèque.</p>
      )}
      {shown && shown.things.length > 0 && (
        <ul aria-busy={waiting} className={`mt-3 flex flex-col gap-2 transition-opacity ${waiting ? "opacity-60" : ""}`}>
          {shown.things.map((t) => (
            <li key={t.key} className="rounded-card border border-line bg-surface">
              <div className="flex gap-3 p-3">
                <Link href={t.href} className="h-16 w-12 shrink-0 overflow-hidden rounded-md bg-line-soft" tabIndex={-1} aria-hidden="true">
                  {t.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- a photo or cover stored under /uploads
                    <img src={miniOf(t.image) ?? undefined} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-xl">{ICON[t.lines[0]?.kind ?? "reco"]}</span>
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={t.href} className="block font-semibold text-ink hover:underline">
                    {t.title}
                  </Link>
                  {t.detail && <p className="truncate text-xs text-muted">{t.detail}</p>}
                  <ul className="mt-1.5 flex flex-col gap-1">
                    {t.lines.map((l, i) => {
                      // One child in the flex line, or its spaces are trimmed (« Sam· gratuit »).
                      const text = (
                        <span>
                          <span aria-hidden="true">{ICON[l.kind]} </span>
                          {VERB[l.kind](l.who)}
                          {l.note && <span className="text-muted">{` · ${l.note}`}</span>}
                        </span>
                      );
                      return (
                        <li key={i} className="text-sm text-ink">
                          {l.href ? (
                            <Link href={l.href} className="inline-flex min-h-8 items-center font-medium hover:underline" style={{ color }}>
                              {text}
                            </Link>
                          ) : (
                            <span className="inline-flex min-h-8 items-center">{text}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
