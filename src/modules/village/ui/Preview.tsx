"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { miniOf } from "@/core/storage/coverMini";
import type { Preview, PreviewGroup } from "../types";
import { RecipeBook } from "./RecipeBook";

// The shelves of the Bibliothèque itself: only fetched when one stops in front of them.
const Bookcase = dynamic(() => import("@/app/(club)/bibliotheque/Bookcase").then((m) => m.Bookcase), { ssr: false });

interface Props {
  what: string;
  home?: string;
  /** Those who live there: whose shelves, one person at a time. */
  people?: { id: string; name: string }[];
  me: string;
}

/** What a piece of furniture shows of its section: a look at it, without leaving the village. */
export function PreviewBody({ what, home, people = [], me }: Props) {
  const [who, setWho] = useState<string | null>(null);
  const [seen, setSeen] = useState<Preview | "failed" | null>(null);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    const stop = new AbortController();
    const q = new URLSearchParams({ quoi: what, ...(home ? { chez: home } : {}), ...(who ? { de: who } : {}) });
    fetch(`/api/village/apercu?${q}`, { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((p: Preview) => setSeen(p))
      .catch(() => stop.signal.aborted || setSeen("failed"));
    return () => stop.abort();
  }, [what, home, who, again]);

  if (!seen) return <p className="py-6 text-sm text-muted">Un instant…</p>;
  if (seen === "failed")
    return (
      <p className="py-4 text-sm text-muted">
        L&apos;aperçu n&apos;a pas pu s&apos;afficher.{" "}
        <button type="button" className="min-h-11 underline" onClick={() => setAgain((n) => n + 1)}>
          Réessayer
        </button>
      </p>
    );
  if (seen.recipes) return <RecipeBook recipes={seen.recipes} />;
  const { library } = seen;
  if (library) {
    const mine = library.owner === me;
    const name = people.find((p) => p.id === library.owner)?.name ?? null;
    return (
      <>
        {people.length > 1 && (
          <div role="group" aria-label="Les lectures de" className="mb-3 flex flex-wrap gap-2">
            {people.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.id === library.owner} onClick={() => setWho(p.id)} className={`min-h-10 rounded-full px-4 text-sm font-semibold ${p.id === library.owner ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}>
                {p.id === me ? "Moi" : p.name}
              </button>
            ))}
          </div>
        )}
        {library.total ? (
          <Bookcase key={library.owner} shelves={library.shelves} wood="chene" ownerName={mine ? null : (name ?? "ce membre")} />
        ) : (
          <p className="py-4 text-sm text-muted">{mine ? "Tes étagères sont encore vides. Ajoute un livre, un film ou un jeu dans la bibliothèque." : "Ces étagères sont encore vides."}</p>
        )}
      </>
    );
  }
  return seen.groups.map((g) => <Group key={g.title} group={g} />);
}

function Group({ group: g }: { group: PreviewGroup }) {
  return (
    <section aria-label={g.title} className="mb-5 last:mb-0">
      <h3 className="mb-2 text-sm font-semibold text-muted">{g.title}</h3>
      {!g.items.length && <p className="text-sm">{g.empty}</p>}
      {g.look === "covers" ? (
        <ul className="vg-covers grid grid-cols-3 gap-3">
          {g.items.map((i) => (
            <li key={i.href} className="min-w-0">
              <Link href={i.href} className="group block">
                <span className="grid aspect-[3/4] place-items-center overflow-hidden rounded-lg bg-surface-raised text-3xl">
                  {i.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- stored under /uploads
                    <img src={miniOf(i.image) ?? undefined} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <span aria-hidden="true">{i.icon ?? "📚"}</span>
                  )}
                </span>
                <b className="mt-1.5 line-clamp-2 text-[13px] leading-tight group-hover:underline">{i.title}</b>
                {i.sub && <span className="vg-tag block truncate text-xs text-muted">{i.sub}</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="vg-lines divide-y divide-line-soft">
          {g.items.map((i) => (
            <li key={i.href}>
              <Link href={i.href} className="group flex min-h-13 items-center gap-3 py-1.5 text-sm">
                <span aria-hidden="true" className="text-2xl">
                  {i.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate group-hover:underline">{i.title}</b>
                  {i.sub && <span className="block truncate text-xs text-muted">{i.sub}</span>}
                </span>
                <span aria-hidden="true" className="text-muted">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
