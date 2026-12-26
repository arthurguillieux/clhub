"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { hangFoundersAction } from "./actions";

/** Whose portraits hang in the founders' wing, from left to right. */
export function FoundersPicker({ members, initial }: { members: { id: string; name: string }[]; initial: string[] }) {
  const [ids, setIds] = useState<string[]>([0, 1, 2, 3].map((i) => initial[i] ?? ""));
  const [pending, start] = useTransition();
  return (
    <div className="mt-3 space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {["Une fraise et un collier d'or", "Un manteau d'hermine", "Un habit vert à épaulettes", "Un grand col et un monocle"].map((costume, i) => (
          <label key={costume} className="block text-sm font-semibold">
            Portrait {i + 1} <span className="font-normal text-muted">({costume.toLowerCase()})</span>
            <select value={ids[i]} onChange={(e) => setIds(ids.map((v, j) => (j === i ? e.target.value : v === e.target.value ? "" : v)))} className="mt-2 block min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base font-normal text-ink">
              <option value="">Personne</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <Button
        disabled={pending}
        onClick={() =>
          start(async () => {
            try {
              await hangFoundersAction(ids.filter(Boolean));
              toast(ids.some(Boolean) ? "Les portraits sont accrochés" : "L'aile des fondateurs est fermée");
            } catch {
              toast("Les portraits n'ont pas pu être accrochés. Réessaie.");
            }
          })
        }
      >
        {ids.some(Boolean) || !initial.length ? "Accrocher les portraits" : "Décrocher les portraits"}
      </Button>
    </div>
  );
}
