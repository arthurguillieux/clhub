"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { loadPlanAction } from "./actions";

/** A house prepared in a file, put in place of mine. */
export function PlanPicker() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [pending, start] = useTransition();
  const load = () =>
    start(async () => {
      try {
        if (await loadPlanAction(await file!.text())) {
          toast("Ta maison est en place");
          router.push("/village");
        } else toast("Ce fichier n'est pas un plan de maison, ou elle ne tient pas sur ton terrain.");
      } catch {
        toast("Le plan n'a pas pu être chargé. Réessaie.");
      }
    });
  return (
    <div className="mt-3">
      <label className="block text-sm font-semibold">
        Le fichier du plan
        <input type="file" accept=".json,application/json" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm font-normal file:mr-3 file:min-h-11 file:rounded-full file:border file:border-line file:bg-surface file:px-4 file:text-ink" />
      </label>
      {file && (
        <Button className="mt-3" disabled={pending} onClick={load}>
          Remplacer ma maison par ce plan
        </Button>
      )}
    </div>
  );
}
