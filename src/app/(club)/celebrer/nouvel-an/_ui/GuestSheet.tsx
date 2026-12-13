"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Input } from "@/core/ui/components/Field";
import type { EditionView } from "@/modules/nouvel-an/data";
import { daysOf } from "@/modules/nouvel-an/domain/plan";
import { BringBox } from "./Bring";
import { dayLabel, type Run } from "./kit";

/** What an organizer already knows of a guest, filled in for them: their diet, a note, their meals and what they bring. */
export function GuestSheet({ view, run, pending, guest: g }: { view: EditionView; run: Run; pending: boolean; guest: EditionView["guests"][number] }) {
  const [diet, setDiet] = useState(g.diet);
  const [note, setNote] = useState(g.note);
  const byMeal = view.modules.includes("presence");
  const bring = view.modules.includes("bring");
  const mine = daysOf({ days: g.days }, view.days);
  const attended = new Set(g.meals ?? view.meals.map((m) => m.id));
  const first = g.name.split(" ")[0] ?? g.name;
  const toggle = (id: string) => {
    const next = new Set(attended);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    void run({ type: "answer", guestId: g.id, meals: view.meals.filter((m) => next.has(m.id)).map((m) => m.id) });
  };
  const changed = diet.trim() !== g.diet || note.trim() !== g.note;
  return (
    <details className="rounded-xl border border-line-soft px-3">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-ink">Remplir sa fiche à sa place</summary>
      <div className="flex flex-col gap-3 pb-3">
        <p className="text-justify text-sm text-muted">Ce que tu sais déjà : {first} le retrouve sur sa page et peut le corriger.</p>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run({ type: "answer", guestId: g.id, ...(diet.trim() !== g.diet ? { diet } : {}), ...(note.trim() !== g.note ? { note } : {}) }, "Fiche enregistrée");
          }}
        >
          <Input aria-label={`Régime de ${g.name}`} value={diet} onChange={(e) => setDiet(e.target.value)} placeholder="Ce que la personne ne mange pas" className="min-w-48 flex-1" maxLength={200} />
          <Input aria-label={`Note sur ${g.name}`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Une note (arrivée tard, vient en train…)" className="min-w-48 flex-1" maxLength={200} />
          <Button type="submit" variant="ghost" disabled={pending || !changed}>
            Enregistrer sa fiche
          </Button>
        </form>
        {(byMeal || bring) &&
          view.meals
            .filter((m) => mine.includes(m.day) && (!byMeal || g.invitedTo.includes(m.id)))
            .map((m) => {
              const here = !byMeal || attended.has(m.id);
              const label = `${dayLabel(m.day)} · ${m.label}`;
              return (
                <div key={m.id} className="border-t border-line-soft pt-2">
                  {byMeal ? (
                    <label className="flex min-h-11 items-center gap-2.5 text-sm font-semibold text-ink">
                      <input type="checkbox" checked={here} disabled={pending} onChange={() => toggle(m.id)} />
                      {label}
                    </label>
                  ) : (
                    <p className="text-sm font-semibold text-ink">{label}</p>
                  )}
                  {bring && here && <BringBox view={view} run={run} pending={pending} meal={m} me={g.id} forName={first} />}
                </div>
              );
            })}
      </div>
    </details>
  );
}
