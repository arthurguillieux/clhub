"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { garageTourAction } from "./actions";

/** Room by room, things to tick; the button counts them and sends them all. */
export function GarageTour({ rooms }: { rooms: { room: string; things: { name: string; have: boolean }[] }[] }) {
  const [ticked, setTicked] = useState<string[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toggle = (name: string) => setTicked((t) => (t.includes(name) ? t.filter((n) => n !== name) : [...t, name]));

  return (
    <div className="mt-6 flex flex-col gap-6 pb-28">
      {rooms.map((r) => (
        <fieldset key={r.room}>
          <legend className="font-display text-lg font-extrabold text-ink">{r.room}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {r.things.map((t) =>
              t.have ? (
                <span key={t.name} className="inline-flex min-h-11 items-center rounded-full border border-line-soft px-4 text-sm text-muted" title="Déjà dans ta Prêtothèque">
                  ✓ {t.name}
                </span>
              ) : (
                <label
                  key={t.name}
                  className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm font-semibold focus-within:ring-2 focus-within:ring-primary ${ticked.includes(t.name) ? "bg-primary text-ground" : "border border-line text-ink hover:bg-surface"}`}
                >
                  <input type="checkbox" checked={ticked.includes(t.name)} onChange={() => toggle(t.name)} className="sr-only" />
                  {t.name}
                </label>
              ),
            )}
          </div>
        </fieldset>
      ))}

      <div className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md flex-col gap-2 rounded-card border border-line bg-surface-raised p-3 shadow-[0_12px_30px_rgba(0,0,0,0.45)] md:bottom-6">
        {problem && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {problem}
          </p>
        )}
        <Button
          type="button"
          variant="accent"
          disabled={pending || ticked.length === 0}
          onClick={() =>
            start(async () => {
              const r = await garageTourAction(ticked);
              if (r?.status === "error") setProblem(r.message);
            })
          }
        >
          {pending ? "Rangement…" : ticked.length ? `Mettre ${ticked.length === 1 ? "cet objet" : `ces ${ticked.length} objets`} dans la Prêtothèque` : "Coche ce que tu as"}
        </Button>
      </div>
    </div>
  );
}
