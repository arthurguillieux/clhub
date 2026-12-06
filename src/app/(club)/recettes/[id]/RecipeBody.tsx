"use client";

import { useState } from "react";
import { Card } from "@/core/ui/components/Card";
import { changedLines } from "@/modules/recipes/versions";

type Version = { ingredients: string; instructions: string };

/** The ingredients and the steps; with a gluten-free version, a switch between the two, what changes being marked. */
export function RecipeBody({ original, glutenFree, startGlutenFree }: { original: Version; glutenFree: Version | null; startGlutenFree: boolean }) {
  const [gf, setGf] = useState(startGlutenFree && !!glutenFree);
  const shown = gf && glutenFree ? glutenFree : original;
  return (
    <div className="mt-6">
      {glutenFree && (
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div role="group" aria-label="Version de la recette" className="inline-flex rounded-full border border-line p-1">
            {[
              { on: false, label: "Classique" },
              { on: true, label: "Sans gluten" },
            ].map((v) => (
              <button key={v.label} type="button" aria-pressed={gf === v.on} onClick={() => setGf(v.on)} className={`min-h-10 rounded-full px-4 text-sm font-semibold ${gf === v.on ? "bg-ink text-ground" : "text-muted hover:text-ink"}`}>
                {v.label}
              </button>
            ))}
          </div>
          {gf && (
            <p className="text-xs text-muted">
              <mark className="rounded bg-primary/20 px-1 text-ink">Surligné</mark> : ce qui change.
            </p>
          )}
        </div>
      )}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Card className="p-5 sm:col-span-1">
          <h2 className="font-display text-sm font-extrabold tracking-wide text-ink uppercase">Ingrédients</h2>
          <Lines original={original.ingredients} text={shown.ingredients} />
        </Card>
        <Card className="p-5 sm:col-span-2">
          <h2 className="font-display text-sm font-extrabold tracking-wide text-ink uppercase">Préparation</h2>
          <Lines original={original.instructions} text={shown.instructions} />
        </Card>
      </div>
    </div>
  );
}

function Lines({ original, text }: { original: string; text: string }) {
  return (
    <p className="mt-3 text-sm whitespace-pre-line text-ink">
      {changedLines(original, text).map((l, i) => (
        <span key={i}>
          {i > 0 && "\n"}
          {l.changed ? <mark className="rounded bg-primary/20 box-decoration-clone px-1 text-ink">{l.text}</mark> : l.text}
        </span>
      ))}
    </p>
  );
}
