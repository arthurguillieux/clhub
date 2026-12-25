"use client";

import { useState, useTransition } from "react";
import { DECORS, type DecorMode } from "@/core/decor/decors";
import { Garland } from "@/core/decor/Ornaments";
import { toast } from "@/core/ui/components/Toaster";
import { setDecorAction } from "./actions";

const dayOf = (md: string) => new Date(`2000-${md}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" }).replace(/^1 /, "1er ");

/** One choice for the whole club, saved as soon as it's picked. */
export function DecorPicker({ initial, seasonal }: { initial: DecorMode; seasonal: string | null }) {
  const [mode, setMode] = useState<DecorMode>(initial);
  const [pending, start] = useTransition();
  const choices = [
    { id: "auto" as DecorMode, name: "Automatique", emoji: "📅", hint: `Chaque décor à sa saison. En ce moment : ${seasonal ?? "aucun"}.`, card: null },
    ...DECORS.map((d) => ({ id: d.id as DecorMode, name: d.name, emoji: d.emoji, hint: `${d.hint} En automatique : du ${dayOf(d.from)} au ${dayOf(d.to)}.`, card: d })),
    { id: "none" as DecorMode, name: "Aucun décor", emoji: "🌙", hint: "Le CLHUB de toujours, même en pleine saison.", card: null },
  ];
  const pick = (id: DecorMode, name: string) => {
    const before = mode;
    setMode(id);
    start(async () => {
      try {
        await setDecorAction(id);
        toast(`Décor du club : ${name}`);
      } catch {
        setMode(before);
        toast("Le décor n'a pas pu être changé. Réessaie.");
      }
    });
  };
  return (
    <div role="radiogroup" aria-label="Décor du club" className="mt-6 grid gap-3">
      {choices.map((c) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={mode === c.id}
          disabled={pending}
          onClick={() => pick(c.id, c.name)}
          className={`overflow-hidden rounded-card border bg-surface text-left ${mode === c.id ? "border-primary ring-1 ring-primary" : "border-line hover:border-primary/50"}`}
        >
          {c.card && <Garland decor={c.card} id={`choix-${c.id}`} className="block" />}
          <span className="flex min-h-16 items-center gap-3 px-4 py-3">
            <span aria-hidden="true" className="text-2xl">{c.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">{c.name}</span>
              <span className="block text-xs text-muted">{c.hint}</span>
            </span>
            {mode === c.id && <span aria-hidden="true" className="font-bold text-primary">✓</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
