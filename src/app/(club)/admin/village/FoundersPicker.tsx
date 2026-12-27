"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { SPECIES } from "@/modules/village/domain/look";
import { WINGS } from "@/modules/village/domain/wings";
import { hangFoundersAction } from "./actions";

const COSTUMES = ["Une fraise et un collier d'or", "Un manteau d'hermine", "Un habit vert à épaulettes", "Un grand col et un monocle"];
const FIELD = "mt-1 block min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base font-normal text-ink";
type Chosen = { id: string; seat: number; totem: number | null };

/** Whose portraits hang in the founders' wing, from left to right: each with their wing of the Agora and their totem. */
export function FoundersPicker({ members, initial }: { members: { id: string; name: string }[]; initial: Chosen[] }) {
  const [seats, setSeats] = useState<Chosen[]>(COSTUMES.map((_, seat) => initial.find((f) => f.seat === seat) ?? { id: "", seat, totem: null }));
  const [pending, start] = useTransition();
  const some = seats.some((f) => f.id);
  return (
    <div className="mt-3 space-y-4">
      <div className="grid gap-5 sm:grid-cols-2">
        {seats.map(({ id, seat, totem }) => (
          <fieldset key={seat} className="space-y-3">
            <legend className="text-sm font-semibold">
              {WINGS.find((w) => w.seat === seat)?.name} <span className="font-normal text-muted">(sur le portrait : {COSTUMES[seat]!.toLowerCase()})</span>
            </legend>
            <label className="block text-sm">
              Fondateur
              <select
                value={id}
                // Whoever moves takes their totem along; nobody is in two places.
                onChange={(e) => {
                  const who = e.target.value;
                  const was = who ? seats.find((f) => f.id === who) : undefined;
                  setSeats(seats.map((f) => (f.seat === seat ? { id: who, seat, totem: was?.totem ?? null } : f === was ? { ...f, id: "", totem: null } : f)));
                }}
                className={FIELD}
              >
                <option value="">Personne</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            {id && (
              <label className="block text-sm">
                Son animal totem
                <select value={totem ?? ""} onChange={(e) => setSeats(seats.map((f) => (f.seat === seat ? { ...f, totem: Number(e.target.value) || null } : f)))} className={FIELD}>
                  <option value="">Pas encore choisi</option>
                  {SPECIES.map((name, i) => i > 0 && <option key={name} value={i}>{name}</option>)}
                </select>
              </label>
            )}
          </fieldset>
        ))}
      </div>
      <Button
        disabled={pending}
        onClick={() =>
          start(async () => {
            try {
              await hangFoundersAction(seats.filter((f) => f.id));
              toast(some ? "Les portraits sont accrochés" : "L'aile des fondateurs est fermée");
            } catch {
              toast("Les portraits n'ont pas pu être accrochés. Réessaie.");
            }
          })
        }
      >
        {some || !initial.length ? "Accrocher les portraits" : "Décrocher les portraits"}
      </Button>
    </div>
  );
}
