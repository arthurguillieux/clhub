"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { saveWomenAction } from "./actions";

/** Who may write in the grimoire of the wing of Sekhmet. */
export function WomenPicker({ members, initial }: { members: { id: string; name: string }[]; initial: string[] }) {
  const [chosen, setChosen] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <div className="mt-3">
      <ul className="grid gap-x-5 sm:grid-cols-2">
        {members.map((m) => (
          <li key={m.id}>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" checked={chosen.includes(m.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, m.id] : chosen.filter((id) => id !== m.id))} className="h-5 w-5 accent-primary" />
              {m.name}
            </label>
          </li>
        ))}
      </ul>
      <Button
        className="mt-3"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const done = await saveWomenAction(chosen).then(() => true, () => false);
            toast(done ? "La liste est enregistrée" : "La liste n'a pas pu être enregistrée. Réessaie.");
          })
        }
      >
        Enregistrer la liste
      </Button>
    </div>
  );
}
