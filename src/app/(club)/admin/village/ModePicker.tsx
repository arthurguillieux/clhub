"use client";

import { useState, useTransition } from "react";
import { toast } from "@/core/ui/components/Toaster";
import type { VillageMode } from "@/modules/village/types";
import { setVillageModeAction } from "./actions";

const CHOICES: { id: VillageMode; name: string; hint: string; done: string }[] = [
  { id: "admins", name: "Entre admins", hint: "Rien n'apparaît sur l'accueil, pour personne. Les admins entrent par cette page, et « Qui est là ? » n'en dit rien.", done: "Le village est réservé aux admins" },
  { id: "open", name: "Ouvert à tout le club", hint: "Chacun trouve sur son accueil le bouton « Nouveauté : Le village du CLHUB », et le découvre en le touchant.", done: "Le village est ouvert à tout le club" },
  { id: "closed", name: "Fermé", hint: "Personne ne le voit. Les avatars déjà créés sont gardés.", done: "Le village est fermé" },
];

/** Who sees the village, saved as soon as it's picked. */
export function ModePicker({ initial }: { initial: VillageMode }) {
  const [mode, setMode] = useState(initial);
  const [pending, start] = useTransition();
  const pick = (c: (typeof CHOICES)[number]) => {
    const before = mode;
    setMode(c.id);
    start(async () => {
      try {
        await setVillageModeAction(c.id);
        toast(c.done);
      } catch {
        setMode(before);
        toast("Le réglage n'a pas pu être changé. Réessaie.");
      }
    });
  };
  return (
    <div role="radiogroup" aria-label="Qui voit le village" className="mt-6 grid gap-3">
      {CHOICES.map((c) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={mode === c.id}
          disabled={pending}
          onClick={() => pick(c)}
          className={`flex min-h-16 items-center gap-3 rounded-card border bg-surface px-4 py-3 text-left ${mode === c.id ? "border-primary ring-1 ring-primary" : "border-line hover:border-primary/50"}`}
        >
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-ink">{c.name}</span>
            <span className="block text-xs text-muted">{c.hint}</span>
          </span>
          {mode === c.id && <span aria-hidden="true" className="font-bold text-primary">✓</span>}
        </button>
      ))}
    </div>
  );
}
