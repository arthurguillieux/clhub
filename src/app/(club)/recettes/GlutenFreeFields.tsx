"use client";

import { useRef, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { FormField, Textarea } from "@/core/ui/components/Field";

/**
 * « Version sans gluten », folded until asked for: starts as a copy of what the form says of the recipe,
 * so there's only the flours to change. Taking it away leaves the recipe itself as it was.
 */
export function GlutenFreeFields({ ingredients = "", instructions = "" }: { ingredients?: string | null; instructions?: string | null }) {
  const [copy, setCopy] = useState(ingredients ? { ingredients, instructions: instructions ?? "" } : null);
  const box = useRef<HTMLDivElement>(null);

  const start = () => {
    const form = box.current?.closest("form");
    const typed = (name: string) => (form?.elements.namedItem(name) as HTMLTextAreaElement | null)?.value ?? "";
    setCopy({ ingredients: typed("ingredients"), instructions: typed("instructions") });
  };

  return (
    <div ref={box} className="rounded-md border border-line p-4">
      <p className="text-sm font-semibold text-ink">Version sans gluten</p>
      {!copy ? (
        <>
          <p className="mt-1 text-sm text-muted">Tu sais la faire sans gluten ? On repart de ta recette : tu changes juste les farines et ce qui va avec.</p>
          <Button type="button" variant="ghost" onClick={start} className="mt-3 min-h-11">
            Ajouter une version sans gluten
          </Button>
        </>
      ) : (
        <div className="mt-3 flex flex-col gap-4">
          <FormField label="Ingrédients sans gluten *" htmlFor="gfIngredients">
            <Textarea id="gfIngredients" name="gfIngredients" rows={6} maxLength={3000} defaultValue={copy.ingredients} required />
          </FormField>
          <FormField label="Préparation sans gluten (vide si elle ne change pas)" htmlFor="gfInstructions">
            <Textarea id="gfInstructions" name="gfInstructions" rows={8} maxLength={5000} defaultValue={copy.instructions} />
          </FormField>
          <button type="button" onClick={() => setCopy(null)} className="min-h-11 self-start text-sm text-muted underline underline-offset-2 hover:text-ink">
            Retirer la version sans gluten
          </button>
        </div>
      )}
    </div>
  );
}
