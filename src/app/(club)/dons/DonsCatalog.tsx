"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { matchesQuery } from "@/modules/recos/domain/shelves";
import { PretoShelfIcon } from "../pretotheque/PretoShelfIcon";

export interface DonItem {
  id: string;
  title: string;
  categoryId: string;
  photoPath: string | null;
  authorId: string;
  authorName: string;
  status: string;
  /** « Gratuit », a price, or « Prix à discuter ». */
  price: string;
  free: boolean;
  interested: number;
  /** A word of description: what the search looks into. */
  words: string;
}

export interface DonCategoryTile {
  id: string;
  name: string;
}

/** The categories are the admin's words: their icon is guessed from the name (a parcel otherwise). */
function iconOf(name: string): string {
  const n = name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
  if (/brico|outil/.test(n)) return "bricolage";
  if (/jardin|plante/.test(n)) return "jardinage";
  if (/menage|maison|cuisine/.test(n)) return "menage";
  if (/fest|fete|deco/.test(n)) return "festif";
  if (/jeu.*soc|societe/.test(n)) return "jeux";
  if (/jeu.*vid|console/.test(n)) return "jeux-video";
  if (/vetement|habit|textile|mode/.test(n)) return "vetements";
  if (/\bbd\b|bande/.test(n)) return "bd";
  if (/livre|lecture/.test(n)) return "livres";
  if (/film|dvd/.test(n)) return "films";
  if (/musique|disque|vinyle/.test(n)) return "musique";
  return "cadeau";
}

const STATUS: Record<string, string> = { reserved: "Réservé" };

/**
 * The Cabanes à dons the way the Prêtothèque and the Recos look: a category by its icon, a few
 * words to find it, who gives it; every object as a photo, its price underneath. Filtered here as
 * one types, the address following along.
 */
export function DonsCatalog({ items, categories, me, initial }: { items: DonItem[]; categories: DonCategoryTile[]; me: string; initial: { category: string | null; q: string; giver: string | null } }) {
  const [category, setCategory] = useState<string | null>(initial.category);
  const [q, setQ] = useState(initial.q);
  const [giver, setGiver] = useState<string | null>(initial.giver);
  const [freeOnly, setFreeOnly] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (q.trim()) params.set("q", q.trim());
    if (giver) params.set("de", giver);
    const qs = params.toString();
    const address = qs ? `/dons?${qs}` : "/dons";
    // Only when it really changes: rewriting the same address on arrival
    // cancelled a link tapped while the page was still waking up.
    if (address !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, "", address);
    }
  }, [category, q, giver]);

  const nameOf = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const givers = useMemo(() => {
    const names = new Map<string, string>();
    for (const it of items) names.set(it.authorId, it.authorName);
    return [...names].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "fr"));
  }, [items]);

  const narrowed = useMemo(
    () => items.filter((it) => (!giver || it.authorId === giver) && (!freeOnly || it.free) && matchesQuery(q, it.title, it.words, it.authorName, nameOf.get(it.categoryId))),
    [items, giver, freeOnly, q, nameOf],
  );
  const shown = category ? narrowed.filter((it) => it.categoryId === category) : narrowed;
  const count = (c: string | null) => (c ? narrowed.filter((it) => it.categoryId === c).length : narrowed.length);
  // Empty categories stay out of the way (but the one chosen stays visible).
  const tiles = categories.filter((c) => c.id === category || items.some((it) => it.categoryId === c.id));
  const chosen = category ? nameOf.get(category) : null;

  return (
    <div className="mt-5">
      {tiles.length > 0 && (
        <div role="group" aria-label="Les rayons" className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {[null, ...tiles].map((c) => {
            const active = category === (c?.id ?? null);
            return (
              <button
                key={c?.id ?? "tout"}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(c?.id ?? null)}
                className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2.5 text-center transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                  active ? "border-cat-bricolage bg-cat-bricolage/15 text-ink" : "border-line bg-surface text-muted hover:border-cat-bricolage/60 hover:text-ink"
                }`}
              >
                <PretoShelfIcon category={c ? iconOf(c.name) : "cadeau"} size={24} className={active ? "text-cat-bricolage" : ""} />
                <span className="text-xs leading-tight font-semibold">{c ? c.name : "Tout"}</span>
                <span className="text-[11px] leading-none tabular-nums opacity-70">{count(c?.id ?? null)}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-full sm:basis-64">
          <span className="sr-only">{chosen ? `Chercher dans ${chosen}` : "Chercher dans les Cabanes à dons"}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={chosen ? `Chercher dans ${chosen}…` : "Chercher un objet…"}
            className="min-h-11 w-full rounded-full border border-line bg-surface-raised py-2 pr-4 pl-10 text-sm text-ink placeholder:text-muted focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </label>
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm text-muted sm:flex-none">
          <span className="shrink-0">Donné par</span>
          <select value={giver ?? ""} onChange={(e) => setGiver(e.target.value || null)} className="min-h-9 min-w-0 flex-1 bg-transparent font-semibold text-ink focus:outline-none">
            <option value="">tout le monde</option>
            {givers.map((g) => (
              <option key={g.id} value={g.id}>
                {g.id === me ? `${g.name} (moi)` : g.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-pressed={freeOnly}
          onClick={() => setFreeOnly((f) => !f)}
          className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${freeOnly ? "bg-cat-bricolage text-black" : "border border-line text-muted hover:text-ink"}`}
        >
          Gratuit seulement
        </button>
      </div>

      <p className="mt-4 text-sm text-muted" aria-live="polite">
        {shown.length === 0
          ? items.length === 0
            ? "Rien dans les cabanes pour l'instant : à toi le premier objet !"
            : `Rien ${chosen ? `en ${chosen}` : "ici"}${q.trim() ? ` pour « ${q.trim()} »` : ""}.`
          : `${shown.length} objet${shown.length > 1 ? "s" : ""}${chosen ? ` en ${chosen}` : ""}`}
      </p>

      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4">
        {shown.map((it) => {
          const icon = iconOf(nameOf.get(it.categoryId) ?? "");
          return (
            <li key={it.id}>
              <Link href={`/dons/${it.id}`} className="group block rounded-lg focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none">
                <div className="relative aspect-square overflow-hidden rounded-lg bg-surface-raised ring-1 ring-line transition-transform group-hover:-translate-y-0.5">
                  {it.photoPath ? (
                    // eslint-disable-next-line @next/next/no-img-element -- an object's photo, stored under /uploads
                    <img src={it.photoPath} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full flex-col justify-between bg-gradient-to-br from-surface-raised to-surface p-3">
                      <PretoShelfIcon category={icon} size={26} className="text-cat-bricolage" />
                      <p className="line-clamp-4 font-display text-sm leading-tight font-extrabold text-ink [text-wrap:balance]">{it.title}</p>
                    </div>
                  )}
                  {!category && it.photoPath && (
                    <span className="absolute top-2 left-2 flex items-center rounded-full bg-black/60 px-2 py-0.5 text-white backdrop-blur" title={nameOf.get(it.categoryId)}>
                      <PretoShelfIcon category={icon} size={12} />
                      <span className="sr-only">{nameOf.get(it.categoryId)}</span>
                    </span>
                  )}
                  {it.free && <span className="absolute top-2 right-2 rounded-full bg-cat-bricolage px-2 py-0.5 text-[11px] font-bold text-black">Gratuit</span>}
                  {STATUS[it.status] && <span className="absolute right-2 bottom-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">{STATUS[it.status]}</span>}
                  {it.interested > 0 && it.status === "available" && (
                    <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">
                      {it.interested} intéressé{it.interested > 1 ? "s" : ""}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 line-clamp-2 text-sm leading-snug font-bold text-ink">{it.title}</h3>
                <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                  {it.free ? "" : <span className="font-semibold text-ink">{it.price} · </span>}
                  de {it.authorId === me ? "toi" : it.authorName}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
