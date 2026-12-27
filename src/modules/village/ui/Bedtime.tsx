"use client";

import { useId } from "react";
import { toast } from "@/core/ui/components/Toaster";
import { saveBedtimeAction } from "../actions";
import { USUAL, type Bedtime } from "../domain/bedtime";
import type { VillageKid } from "../types";
import { patchVillage, reloadVillage } from "./store";

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const SELECT = "min-h-11 rounded-lg border border-line bg-ground px-2 text-base text-ink";

/** Their parents say when a child is in bed at the village; otherwise the child lives as the house does. */
export function BedtimeChoice({ kid }: { kid: VillageKid }) {
  const id = useId();
  const save = async (bed: Bedtime | null) => {
    patchVillage((d) => ({ ...d, homes: d.homes.map((h) => ({ ...h, kids: h.kids.map((k) => (k.id === kid.id ? { ...k, bed } : k)) })) }));
    try {
      await saveBedtimeAction(kid.id, bed);
    } catch {
      toast("Ça n'a pas marché. Réessaie.");
      await reloadVillage();
    }
  };
  const { bed } = kid;
  const hour = (now: Bedtime, which: 0 | 1, label: string) => (
    <select
      aria-label={label}
      value={now[which]}
      onChange={(e) => {
        const h = Number(e.target.value);
        void save(which ? [now[0], h] : [h, now[1]]);
      }}
      className={SELECT}
    >
      {HOURS.map((h) => (
        <option key={h} value={h} disabled={h === now[which ? 0 : 1]}>
          {h} h
        </option>
      ))}
    </select>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <label htmlFor={id} className="flex min-h-11 items-center gap-2">
        <input id={id} type="checkbox" checked={!!bed} onChange={(e) => void save(e.target.checked ? USUAL : null)} className="h-5 w-5 accent-current" />
        Au lit à heure fixe
      </label>
      {bed && (
        <span className="flex items-center gap-2">
          de {hour(bed, 0, `Heure du coucher de ${kid.name}`)} à {hour(bed, 1, `Heure du lever de ${kid.name}`)}
        </span>
      )}
    </div>
  );
}
