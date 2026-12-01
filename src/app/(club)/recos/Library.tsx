"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SHELVES, matchesQuery, scopeLabel, shelfOf, voicesLine, type ShelfId } from "@/modules/recos/domain/shelves";
import type { LibraryEntry } from "@/modules/recos/data/recos";
import { Cover } from "./Cover";
import { ShelfIcon } from "./ShelfIcon";

/**
 * The library: pick a shelf by its icon, type a few words, narrow to one friend's recos or to one's
 * own list. Everything is filtered here as one types; the address follows, so a filtered library
 * can be shared or come back to.
 */
export function Library({
  entries,
  me,
  initial,
}: {
  entries: LibraryEntry[];
  me: string;
  initial: { shelf: ShelfId | null; q: string; by: string | null; mine: boolean };
}) {
  const [shelf, setShelf] = useState<ShelfId | null>(initial.shelf);
  const [q, setQ] = useState(initial.q);
  const [by, setBy] = useState<string | null>(initial.by);
  const [mine, setMine] = useState(initial.mine);

  useEffect(() => {
    const params = new URLSearchParams();
    if (shelf) params.set("rayon", shelf);
    if (q.trim()) params.set("q", q.trim());
    if (by) params.set("par", by);
    if (mine) params.set("liste", "1");
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/recos?${qs}` : "/recos");
  }, [shelf, q, by, mine]);

  const people = useMemo(() => {
    const names = new Map<string, string>();
    for (const e of entries) for (const v of e.voices) names.set(v.memberId, v.name);
    return [...names].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "fr"));
  }, [entries]);

  // Everything but the shelf: the counts on the shelves' buttons follow the other filters.
  const narrowed = useMemo(
    () =>
      entries.filter(
        (e) =>
          (!by || e.voices.some((v) => v.memberId === by)) &&
          (!mine || e.wishedBy.includes(me)) &&
          matchesQuery(q, e.title, e.creator, e.year ? String(e.year) : null, e.notes, scopeLabel(e.scope), e.voices.map((v) => v.name).join(" ")),
      ),
    [entries, by, mine, me, q],
  );
  // One friend's recos: their top 3s first.
  const inTopOf = (e: LibraryEntry, id: string | null) => !!id && e.voices.some((v) => v.memberId === id && v.isTop);
  const onShelf = shelf ? narrowed.filter((e) => e.shelf === shelf) : narrowed;
  const shown = by ? [...onShelf].sort((a, b) => Number(inTopOf(b, by)) - Number(inTopOf(a, by))) : onShelf;
  const count = (id: ShelfId | null) => (id ? narrowed.filter((e) => e.shelf === id).length : narrowed.length);
  const myList = entries.filter((e) => e.wishedBy.includes(me)).length;
  const where = shelf ? shelfOf(shelf).name : "toutes les recos";

  return (
    <div className="mt-5">
      <div role="group" aria-label="Les rayons" className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
        {[null, ...SHELVES.map((s) => s.id)].map((id) => {
          const active = shelf === id;
          const name = id ? shelfOf(id).name : "Tout";
          return (
            <button
              key={id ?? "tout"}
              type="button"
              aria-pressed={active}
              onClick={() => setShelf(id)}
              className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2.5 text-center transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                active ? "border-cat-bricolage bg-cat-bricolage/15 text-ink" : "border-line bg-surface text-muted hover:border-cat-bricolage/60 hover:text-ink"
              }`}
            >
              <ShelfIcon shelf={id ?? "tout"} size={24} className={active ? "text-cat-bricolage" : ""} />
              <span className="text-xs leading-tight font-semibold">{name}</span>
              <span className="text-[11px] leading-none tabular-nums opacity-70">{count(id)}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-full sm:basis-64">
          <span className="sr-only">{shelf ? `Chercher dans ${shelfOf(shelf).name}` : "Chercher dans toutes les recos"}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={shelf ? `Chercher dans ${shelfOf(shelf).name}…` : "Chercher dans toutes les recos…"}
            className="min-h-11 w-full rounded-full border border-line bg-surface-raised py-2 pr-4 pl-10 text-sm text-ink placeholder:text-muted focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </label>
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm text-muted sm:flex-none">
          <span className="shrink-0">
            <span className="sm:hidden">Par</span>
            <span className="hidden sm:inline">Recommandé par</span>
          </span>
          <select value={by ?? ""} onChange={(e) => setBy(e.target.value || null)} className="min-h-9 min-w-0 flex-1 bg-transparent font-semibold text-ink focus:outline-none">
            <option value="">tout le monde</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id === me ? `${p.name} (moi)` : p.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-pressed={mine}
          onClick={() => setMine(!mine)}
          className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold ${mine ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill={mine ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true">
            <path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          Ma liste <span className="tabular-nums opacity-70">{myList}</span>
        </button>
      </div>

      <p className="mt-4 text-sm text-muted" aria-live="polite">
        {shown.length === 0
          ? entries.length === 0
            ? "La bibliothèque est encore vide : à toi la première reco !"
            : mine && myList === 0
              ? "Ta liste est vide. Sur une reco qui te tente, touche « Je le note »."
              : `Rien dans ${where}${q.trim() ? ` pour « ${q.trim()} »` : ""}${by ? ` recommandé par ${people.find((p) => p.id === by)?.name ?? "?"}` : ""}.`
          : `${shown.length} reco${shown.length > 1 ? "s" : ""}${shelf ? ` en ${shelfOf(shelf).name}` : ""}`}
      </p>

      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {shown.map((e) => {
          const wished = e.wishedBy.includes(me);
          return (
            <li key={e.id}>
              <Link href={`/recos/${e.id}`} className="group block rounded-lg focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none">
                <div className="relative transition-transform group-hover:-translate-y-0.5">
                  <Cover shelf={e.shelf} title={e.title} src={e.imagePath} />
                  {!shelf && (
                    <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur" title={shelfOf(e.shelf).name}>
                      <ShelfIcon shelf={e.shelf} size={12} />
                      <span className="sr-only">{shelfOf(e.shelf).name}</span>
                    </span>
                  )}
                  {wished && <span className="absolute top-2 right-2 rounded-full bg-cat-bricolage px-2 py-0.5 text-[11px] font-bold text-black">Noté</span>}
                  {inTopOf(e, by) && (
                    <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold text-cat-bricolage backdrop-blur">
                      ★ Top 3 de {by === me ? "toi" : (people.find((p) => p.id === by)?.name ?? "?")}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 line-clamp-2 text-sm leading-snug font-bold text-ink">{e.title}</h3>
                <p className="mt-0.5 line-clamp-1 text-xs text-muted">{[scopeLabel(e.scope), e.creator, e.year].filter(Boolean).join(" · ")}</p>
                <p className="mt-1 line-clamp-1 text-xs text-muted">
                  par <span className="text-ink">{voicesLine(e.voices.map((v) => (v.memberId === me ? "toi" : v.name)))}</span>
                  {e.comments > 0 && <span> · {e.comments} comm.</span>}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
