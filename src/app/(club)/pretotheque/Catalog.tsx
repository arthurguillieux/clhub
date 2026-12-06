"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { categoryLabel, itemStatusLabel } from "@/core/ui/categories";
import { matchesQuery } from "@/modules/recos/domain/shelves";
import { PretoShelfIcon } from "./PretoShelfIcon";

export interface CatalogItem {
  slug: string;
  name: string;
  category: string;
  photoPath: string | null;
  /** Whose it is: a member, or everyone of their home (named after the first of them). */
  homeId: string;
  homeName: string;
  /** « toi », or « vous » when one doesn't live alone; null for the others' things. */
  ours: "toi" | "vous" | null;
  status: string;
  /** Brand, model, a word of description: what the search looks into. */
  words: string;
}

/**
 * The Prêtothèque the way the Recos look: a shelf by its icon, a few words to find it, whose it
 * is; every item as a photo. Filtered here as one types, the address following along.
 */
export function Catalog({ items, categories, initial }: { items: CatalogItem[]; categories: readonly string[]; initial: { category: string | null; q: string; home: string | null } }) {
  const [category, setCategory] = useState<string | null>(initial.category);
  const [q, setQ] = useState(initial.q);
  const [owner, setOwner] = useState<string | null>(initial.home);

  useEffect(() => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (q.trim()) params.set("q", q.trim());
    if (owner) params.set("chez", owner);
    const qs = params.toString();
    const address = qs ? `/pretotheque?${qs}` : "/pretotheque";
    // Only when it really changes: rewriting the same address on arrival
    // cancelled a link tapped while the page was still waking up.
    if (address !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, "", address);
    }
  }, [category, q, owner]);

  const owners = useMemo(() => {
    const names = new Map<string, string>();
    for (const it of items) names.set(it.homeId, it.ours ? `${it.homeName} (${it.ours === "vous" ? "nous" : "moi"})` : it.homeName);
    return [...names].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "fr"));
  }, [items]);

  const narrowed = useMemo(() => items.filter((it) => (!owner || it.homeId === owner) && matchesQuery(q, it.name, it.words, it.homeName, categoryLabel(it.category))), [items, owner, q]);
  const shown = category ? narrowed.filter((it) => it.category === category) : narrowed;
  const count = (c: string | null) => (c ? narrowed.filter((it) => it.category === c).length : narrowed.length);
  // Empty shelves stay out of the way (but the one chosen stays visible).
  const shelves = categories.filter((c) => c === category || items.some((it) => it.category === c));

  return (
    <div className="mt-5">
      <div role="group" aria-label="Les rayons" className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {[null, ...shelves].map((c) => {
          const active = category === c;
          return (
            <button
              key={c ?? "tout"}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(c)}
              className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2.5 text-center transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                active ? "border-cat-bricolage bg-cat-bricolage/15 text-ink" : "border-line bg-surface text-muted hover:border-cat-bricolage/60 hover:text-ink"
              }`}
            >
              <PretoShelfIcon category={c ?? "tout"} size={24} className={active ? "text-cat-bricolage" : ""} />
              <span className="text-xs leading-tight font-semibold">{c ? categoryLabel(c) : "Tout"}</span>
              <span className="text-[11px] leading-none tabular-nums opacity-70">{count(c)}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-full sm:basis-64">
          <span className="sr-only">{category ? `Chercher dans ${categoryLabel(category)}` : "Chercher dans la Prêtothèque"}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={category ? `Chercher dans ${categoryLabel(category)}…` : "Chercher un objet, une marque, un titre…"}
            className="min-h-11 w-full rounded-full border border-line bg-surface-raised py-2 pr-4 pl-10 text-sm text-ink placeholder:text-muted focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </label>
        <label className="flex min-h-11 min-w-0 flex-1 basis-full items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm text-muted sm:flex-none sm:basis-auto">
          <span className="shrink-0">Chez</span>
          <select value={owner ?? ""} onChange={(e) => setOwner(e.target.value || null)} className="min-h-9 min-w-0 flex-1 bg-transparent font-semibold text-ink focus:outline-none">
            <option value="">tout le monde</option>
            {owners.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="mt-4 text-sm text-muted" aria-live="polite">
        {shown.length === 0
          ? items.length === 0
            ? "Rien dans la Prêtothèque pour l'instant : à toi le premier objet !"
            : `Rien ${category ? `en ${categoryLabel(category)}` : "ici"}${q.trim() ? ` pour « ${q.trim()} »` : ""}.`
          : `${shown.length} objet${shown.length > 1 ? "s" : ""}${category ? ` en ${categoryLabel(category)}` : ""}`}
      </p>

      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4">
        {shown.map((it) => (
          <li key={it.slug}>
            <Link href={`/pretotheque/${it.slug}`} className="group block rounded-lg focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none">
              <div className="relative aspect-square overflow-hidden rounded-lg bg-surface-raised ring-1 ring-line transition-transform group-hover:-translate-y-0.5">
                {it.photoPath ? (
                  // eslint-disable-next-line @next/next/no-img-element -- an item's photo, stored under /uploads
                  <img src={it.photoPath} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full flex-col justify-between bg-gradient-to-br from-surface-raised to-surface p-3">
                    <PretoShelfIcon category={it.category} size={26} className="text-cat-bricolage" />
                    <p className="line-clamp-4 font-display text-sm leading-tight font-extrabold text-ink [text-wrap:balance]">{it.name}</p>
                  </div>
                )}
                {!category && it.photoPath && (
                  <span className="absolute top-2 left-2 flex items-center rounded-full bg-black/60 px-2 py-0.5 text-white backdrop-blur" title={categoryLabel(it.category)}>
                    <PretoShelfIcon category={it.category} size={12} />
                    <span className="sr-only">{categoryLabel(it.category)}</span>
                  </span>
                )}
                {it.status !== "available" && <span className="absolute right-2 bottom-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">{itemStatusLabel(it.status)}</span>}
              </div>
              <h3 className="mt-2 line-clamp-2 text-sm leading-snug font-bold text-ink">{it.name}</h3>
              <p className="mt-0.5 line-clamp-1 text-xs text-muted">chez {it.ours ?? it.homeName}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
