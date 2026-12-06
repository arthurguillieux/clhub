"use client";

import { useState } from "react";
import { BOOK_SHELF_IDS, SHELVES, type ShelfId } from "@/modules/recos/domain/shelves";
import type { ShelfItem } from "@/modules/recos/data/library";
import { ShelfIcon } from "../recos/ShelfIcon";
import type { ShelfView } from "./Shelves";

const BOOKS: readonly ShelfId[] = BOOK_SHELF_IDS;
const fr = (n: number) => n.toLocaleString("fr-FR");

/**
 * A Bibliothèque at a glance, first thing on it: how many works, finished, being read, on the list,
 * at home, to borrow — then each rayon, its bar filled as far as what's finished. Touching a figure
 * opens those covers; touching a rayon keeps only it.
 */
export function Overview({ items, mine, atHome, shelf, onView, onShelf }: { items: ShelfItem[]; mine: boolean; atHome: string; shelf: ShelfId | null; onView: (v: ShelfView) => void; onShelf: (s: ShelfId | null) => void }) {
  // Folded to one line by default: the shelves come first; « Détails » opens the rayons.
  const [open, setOpen] = useState(false);
  if (items.length === 0) return null;
  // Only books: their own words (« 625 livres, 410 lus »); anything else: works, finished.
  const books = items.every((e) => BOOKS.includes(e.shelf));
  const count = (pred: (e: ShelfItem) => boolean) => items.filter(pred).length;
  const done = count((e) => e.status === "lu");
  const figures: { view: ShelfView; n: number; label: string }[] = [
    { view: "lu", n: done, label: books ? (done > 1 ? "lus" : "lu") : done > 1 ? "finis" : "fini" },
    { view: "en-cours", n: count((e) => e.status === "en-cours"), label: "en cours" },
    { view: "a-lire", n: count((e) => e.status === "a-lire"), label: mine ? "dans ma liste" : "dans sa liste" },
    { view: "chez-moi", n: count((e) => e.owned), label: atHome.charAt(0).toLowerCase() + atHome.slice(1) },
  ];
  const lendable = count((e) => !!e.itemSlug);
  const rayons = SHELVES.map((s) => ({ ...s, n: count((e) => e.shelf === s.id), done: count((e) => e.shelf === s.id && e.status === "lu") }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n);
  const most = rayons[0]?.n ?? 1;

  return (
    <section aria-label="Vue d’ensemble" className="mt-4 rounded-card border border-line bg-surface px-3 py-2">
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
        <span className="mr-1 font-display text-lg font-extrabold text-ink tabular-nums">
          {fr(items.length)} <span className="text-sm font-bold text-muted">{books ? (items.length > 1 ? "livres" : "livre") : items.length > 1 ? "œuvres" : "œuvre"}</span>
        </span>
        {figures
          .filter((f) => f.n > 0)
          .map((f) => (
            <button key={f.view} type="button" onClick={() => onView(f.view)} className="inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-sm text-muted hover:bg-ground/40 hover:text-ink">
              <span className="font-bold text-ink tabular-nums">{fr(f.n)}</span> {f.label}
            </button>
          ))}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="ml-auto inline-flex min-h-9 items-center px-2 text-sm font-semibold text-primary">
          {open ? "Replier" : "Détails"}
        </button>
      </div>
      {open && (
      <div className="pb-2">
      {lendable > 0 && (
        <p className="mt-2 text-xs text-muted">
          dont <b className="text-ink tabular-nums">{fr(lendable)}</b> {mine ? "que tu prêtes" : "à lui emprunter"} dans la Prêtothèque
        </p>
      )}

      {rayons.length > 0 && (
        <ul className="mt-4 flex flex-col gap-1" aria-label="Par rayon">
          {rayons.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                aria-pressed={shelf === r.id}
                onClick={() => onShelf(shelf === r.id ? null : r.id)}
                className={`grid min-h-11 w-full grid-cols-[minmax(6.5rem,auto)_1fr_auto] items-center gap-3 rounded-md px-2 text-left text-sm ${shelf === r.id ? "bg-cat-bricolage/15" : "hover:bg-ground/40"}`}
              >
                <span className="flex items-center gap-1.5 font-semibold text-ink">
                  <ShelfIcon shelf={r.id} size={14} />
                  {r.name}
                </span>
                <span aria-hidden="true" className="relative h-2.5 overflow-hidden rounded-full bg-line-soft">
                  <span className="absolute inset-y-0 left-0 rounded-full bg-cat-bricolage/35" style={{ width: `${(r.n / most) * 100}%` }} />
                  <span className="absolute inset-y-0 left-0 rounded-full bg-cat-bricolage" style={{ width: `${(r.done / most) * 100}%` }} />
                </span>
                <span className="text-xs whitespace-nowrap text-muted tabular-nums">
                  <b className="text-ink">{fr(r.n)}</b>
                  {r.done > 0 && ` · ${fr(r.done)} ${BOOKS.includes(r.id) ? "lu" : "fini"}${r.done > 1 ? "s" : ""}`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      </div>
      )}
    </section>
  );
}
