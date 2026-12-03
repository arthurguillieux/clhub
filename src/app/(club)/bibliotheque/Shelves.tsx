"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SHELVES, matchesQuery, shelfOf, type ShelfId } from "@/modules/recos/domain/shelves";
import { statusLabel, type ReadingStatus } from "@/modules/recos/domain/library";
import type { ShelfItem } from "@/modules/recos/data/library";
import { Cover } from "../recos/Cover";
import { ShelfIcon } from "../recos/ShelfIcon";
import { StarsView } from "./Stars";

export type ShelfView = "en-cours" | "a-lire" | "lu" | "chez-moi" | "tout";

const VIEWS: { id: ShelfView; label: string; owner: string }[] = [
  { id: "en-cours", label: "En cours", owner: "En cours" },
  { id: "a-lire", label: "Ma liste", owner: "Sa liste" },
  { id: "lu", label: "Finis", owner: "Finis" },
  { id: "chez-moi", label: "Chez moi", owner: "Chez " },
  { id: "tout", label: "Tout", owner: "Tout" },
];

const PAGE = 60;

const inView = (e: ShelfItem, view: ShelfView) => (view === "tout" ? true : view === "chez-moi" ? e.owned : e.status === view);

/** « Finis » : the newest finish first (a day, else when it was marked). Others: the latest change first. */
function sortFor(view: ShelfView) {
  return (a: ShelfItem, b: ShelfItem) => (view === "lu" ? (b.finishedOn ?? b.updatedAt).localeCompare(a.finishedOn ?? a.updatedAt) : b.updatedAt.localeCompare(a.updatedAt));
}

const dayLabel = (iso: string) => new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(new Date(`${iso}T12:00:00Z`));

/**
 * One member's Bibliothèque: what they're on, their list, what they finished, what they have at
 * home. Filtered here as one types; the address follows.
 */
export function Shelves({ items, mine, ownerId, ownerName, initial }: { items: ShelfItem[]; mine: boolean; ownerId: string; ownerName: string; initial: { view: ShelfView | null; shelf: ShelfId | null; q: string } }) {
  // With nothing on, open on what's being read; else on the list; else everything.
  const fallback: ShelfView = items.some((e) => e.status === "en-cours") ? "en-cours" : items.some((e) => e.status === "lu") ? "lu" : "tout";
  const [view, setView] = useState<ShelfView>(initial.view ?? fallback);
  const [shelf, setShelf] = useState<ShelfId | null>(initial.shelf);
  const [q, setQ] = useState(initial.q);
  // « Voir les suivants » counts for one shelf and one search: changing them starts over.
  const pageKey = `${view}|${shelf ?? ""}|${q}`;
  const [paging, setPaging] = useState({ key: pageKey, n: PAGE });
  const shown = paging.key === pageKey ? paging.n : PAGE;

  useEffect(() => {
    const params = new URLSearchParams();
    if (!mine) params.set("de", ownerId);
    params.set("vue", view);
    if (shelf) params.set("rayon", shelf);
    if (q.trim()) params.set("q", q.trim());
    window.history.replaceState(null, "", `/bibliotheque?${params}`);
  }, [view, shelf, q, mine, ownerId]);

  const searched = useMemo(() => items.filter((e) => matchesQuery(q, e.title, e.creator, e.year ? String(e.year) : null)), [items, q]);
  const inThisView = searched.filter((e) => inView(e, view));
  const list = (shelf ? inThisView.filter((e) => e.shelf === shelf) : inThisView).sort(sortFor(view));
  const shelvesHere = SHELVES.filter((s) => inThisView.some((e) => e.shelf === s.id));

  return (
    <div className="mt-6">
      <div role="tablist" aria-label="Les étagères" className="flex flex-wrap gap-2">
        {VIEWS.map((v) => {
          const n = searched.filter((e) => inView(e, v.id)).length;
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={view === v.id}
              onClick={() => setView(v.id)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${view === v.id ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}
            >
              {mine ? v.label : v.id === "chez-moi" ? `Chez ${ownerName}` : v.owner}
              <span className={`text-xs tabular-nums ${view === v.id ? "opacity-70" : ""}`}>{n}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Un titre, un auteur…"
          aria-label="Chercher dans la bibliothèque"
          className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink sm:w-72"
        />
        {shelvesHere.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            <button type="button" aria-pressed={!shelf} onClick={() => setShelf(null)} className={`min-h-10 rounded-full px-3 text-xs font-semibold ${!shelf ? "bg-cat-bricolage text-black" : "border border-line text-muted hover:text-ink"}`}>
              Tous les rayons
            </button>
            {shelvesHere.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={shelf === s.id}
                onClick={() => setShelf(shelf === s.id ? null : s.id)}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${shelf === s.id ? "bg-cat-bricolage text-black" : "border border-line text-muted hover:text-ink"}`}
              >
                <ShelfIcon shelf={s.id} size={14} />
                {s.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {list.length === 0 ? (
        <p className="mt-6 text-sm text-muted">
          {items.length === 0
            ? mine
              ? "Ta bibliothèque est vide : scanne un livre, ou ajoute ce que tu lis, regardes, écoutes."
              : "Rien à voir ici pour l’instant."
            : q.trim()
              ? `Rien pour « ${q.trim()} » sur cette étagère.`
              : "Rien sur cette étagère."}
        </p>
      ) : (
        <>
          <p className="mt-4 text-xs text-muted">
            {list.length} {list.length > 1 ? "œuvres" : "œuvre"}
            {shelf ? ` en ${shelfOf(shelf).name}` : ""}
          </p>
          <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
            {list.slice(0, shown).map((e) => (
              <li key={e.recoId}>
                <Link href={`/recos/${e.recoId}`} className="group block rounded-lg focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none">
                  <div className="relative transition-transform group-hover:-translate-y-0.5">
                    <Cover shelf={e.shelf} title={e.title} src={e.imagePath} />
                    {view === "tout" && e.status && (
                      <span className="absolute top-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur">{statusLabel(e.shelf, e.status as ReadingStatus)}</span>
                    )}
                    {e.owned && view !== "chez-moi" && (
                      <span className="absolute top-1.5 right-1.5 rounded-full bg-cat-bricolage px-1.5 py-0.5 text-[10px] font-bold text-black" title="Chez moi">
                        {e.itemSlug ? "Prêtable" : "Chez moi"}
                      </span>
                    )}
                    {e.recommended && (
                      <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-cat-bricolage backdrop-blur">Recommandé</span>
                    )}
                    {mine && e.discreet && (
                      <span className="absolute right-1.5 bottom-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur" title="Discret : les autres ne le voient pas">
                        Discret
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 line-clamp-2 text-xs leading-snug font-bold text-ink sm:text-sm">{e.title}</h3>
                  {e.creator && <p className="mt-0.5 line-clamp-1 text-[11px] text-muted">{e.creator}</p>}
                  {(e.rating || (view === "lu" && e.finishedOn)) && (
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted">
                      <StarsView rating={e.rating} size={11} />
                      {view === "lu" && e.finishedOn && <span>{dayLabel(e.finishedOn)}</span>}
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          {list.length > shown && (
            <div className="mt-6 flex justify-center">
              <button type="button" onClick={() => setPaging({ key: pageKey, n: shown + PAGE })} className="min-h-11 rounded-md border border-line px-5 text-sm font-semibold text-ink hover:bg-surface">
                Voir les {Math.min(PAGE, list.length - shown)} suivants
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
