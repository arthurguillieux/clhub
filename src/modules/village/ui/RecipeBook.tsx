"use client";

import Link from "next/link";
import { useState } from "react";
import type { BookRecipe } from "../types";

/** The recipes as an open book: what's in it on the left, one recipe on the right; on a phone, one page at a time. */
export function RecipeBook({ recipes }: { recipes: BookRecipe[] }) {
  // On a phone the book opens on its contents (-1); with two pages the first recipe faces them.
  const [page, setPage] = useState(-1);
  const at = Math.max(0, page);
  const r = recipes[at];
  return (
    <div className="vg-book min-h-0 flex-1 md:grid md:grid-cols-2">
      <section aria-label="Sommaire" className={`vg-leaf vg-left ${page >= 0 ? "vg-under" : ""}`}>
        <h2 className="vg-script text-center text-4xl">Nos recettes</h2>
        <p className="mb-3 text-center text-xs opacity-75">Le livre du CLHUB, écrit à plusieurs mains</p>
        <ol className="min-h-0 flex-1 overflow-y-auto">
          {recipes.map((x, i) => (
            <li key={x.id}>
              <button type="button" aria-current={i === at ? "true" : undefined} onClick={() => setPage(i)} className="flex min-h-11 w-full items-baseline gap-2 py-2 text-left text-[15px] hover:underline md:aria-[current]:font-bold">
                <span className="min-w-0 truncate">{x.title}</span>
                <span aria-hidden="true" className="min-w-4 flex-1 border-b border-dotted border-current opacity-50" />
                <span className="tabular-nums">{i + 1}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>
      <section aria-label="La recette" className={`vg-leaf vg-right ${page < 0 ? "vg-under" : ""}`}>
        {r ? (
          <article key={r.id} className="vg-turn flex min-h-0 flex-1 flex-col">
            <h3 className="pr-10 text-xl leading-tight font-bold">{r.title}</h3>
            <p className="mt-1 text-xs opacity-80">{[`par ${r.author}`, r.rating && `★ ${r.rating}`, r.servings && `pour ${r.servings}`, r.minutes && `${r.minutes} min`].filter(Boolean).join(" · ")}</p>
            <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1 text-sm leading-relaxed">
              <h4 className="font-bold">Ingrédients</h4>
              <p className="whitespace-pre-line">{r.ingredients}</p>
              <h4 className="mt-3 font-bold">Préparation</h4>
              <p className="whitespace-pre-line">{r.instructions}</p>
              {r.cut && (
                <Link href={`/recettes/${r.id}`} className="mt-2 inline-flex min-h-11 items-center font-bold underline">
                  Lire la suite
                </Link>
              )}
            </div>
          </article>
        ) : (
          <p className="m-auto text-center italic">Les pages sont encore blanches.</p>
        )}
        {r && (
          <div className="mt-2 flex shrink-0 items-center justify-between">
            <button type="button" className="grid h-11 w-11 place-items-center rounded-full text-2xl hover:bg-black/10 disabled:opacity-30 max-md:disabled:opacity-100" aria-label={page <= 0 ? "Revenir au sommaire" : "Page précédente"} disabled={at === 0 && page < 0} onClick={() => setPage(page - 1)}>
              ‹
            </button>
            <span className="text-xs tabular-nums">{at + 1}</span>
            <button type="button" className="grid h-11 w-11 place-items-center rounded-full text-2xl hover:bg-black/10 disabled:opacity-30" aria-label="Page suivante" disabled={at >= recipes.length - 1} onClick={() => setPage(at + 1)}>
              ›
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
