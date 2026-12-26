"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { keepPlanAction, loadPlanAction } from "./actions";

interface Home {
  /** One of those who live there. */
  who: string;
  name: string;
  mine: boolean;
  /** Nobody has decorated it yet. */
  bare: boolean;
}

/** A house prepared in a file, put in place of one of the village. */
export function PlanPicker({ homes }: { homes: Home[] }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [who, setWho] = useState(homes[0]?.who ?? "");
  const [pending, start] = useTransition();
  const home = homes.find((h) => h.who === who);
  const load = () =>
    start(async () => {
      try {
        if (await loadPlanAction(await file!.text(), who)) {
          toast(home?.mine ? "Ta maison est en place" : `La maison est en place : ${home?.name}`);
          if (home?.mine) router.push("/village");
          else router.refresh();
        } else toast("Ce fichier n'est pas un plan de maison, ou elle ne tient pas sur ce terrain.");
      } catch {
        toast("Le plan n'a pas pu être chargé. Réessaie.");
      }
    });
  const keep = () =>
    start(async () => {
      try {
        const plan = await keepPlanAction(who);
        if (!plan) throw new Error("no plan");
        const url = URL.createObjectURL(new Blob([plan], { type: "application/json" }));
        const a = Object.assign(document.createElement("a"), { href: url, download: `maison-${home?.name.toLowerCase().replace(/[^\p{L}\d]+/gu, "-")}.json` });
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      } catch {
        toast("La copie n'a pas pu être faite. Réessaie.");
      }
    });
  return (
    <div className="mt-3 space-y-4">
      <label className="block text-sm font-semibold">
        Pour quelle maison
        <select value={who} onChange={(e) => setWho(e.target.value)} className="mt-2 block min-h-11 w-full max-w-sm rounded-lg border border-line bg-surface px-3 text-base font-normal text-ink">
          {homes.map((h) => (
            <option key={h.who} value={h.who}>
              {h.name}
              {h.mine ? " (la tienne)" : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold">
        Le fichier du plan
        <input type="file" accept=".json,application/json" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm font-normal file:mr-3 file:min-h-11 file:rounded-full file:border file:border-line file:bg-surface file:px-4 file:text-ink" />
      </label>
      {file && home && (
        <div className="space-y-3">
          {!home.bare && <p className="text-sm">Cette maison est déjà décorée : sa déco sera remplacée. Gardes-en une copie pour pouvoir la remettre.</p>}
          <div className="flex flex-wrap gap-2">
            <Button disabled={pending} onClick={load}>
              {home.mine ? "Remplacer ma maison par ce plan" : `Remplacer la maison par ce plan (${home.name})`}
            </Button>
            <Button variant="ghost" disabled={pending} onClick={keep}>
              Garder une copie de la maison actuelle
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
