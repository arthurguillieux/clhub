"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { writeMottoAction } from "../actions";
import { MOTTO_MAX } from "../domain/founders";
import type { VillageData } from "../types";
import { patchVillage, type loadEngine } from "./store";

type Engine = Awaited<ReturnType<typeof loadEngine>>;

/** In front of a founder's portrait: the painting, its plate; their motto, which they alone write. */
export function FounderBody({ id, data, engine }: { id: string; data: VillageData; engine: React.RefObject<Engine | null> }) {
  const n = data.founders.findIndex((f) => f.id === id);
  const founder = data.founders[n];
  const who = data.people.find((p) => p.id === id);
  const wall = useRef<HTMLSpanElement>(null);
  const [writing, setWriting] = useState(false);
  const [pending, start] = useTransition();
  const look = who?.look;
  const totem = founder?.totem;
  useEffect(() => {
    if (!look || !wall.current) return;
    const copy = engine.current?.portraitOf(id);
    if (!copy) return;
    copy.setAttribute("role", "img");
    copy.setAttribute("aria-label", totem ? "Le portrait" : "Un portrait voilé, avec un point d'interrogation");
    wall.current.replaceChildren(copy);
  }, [look, totem, id, engine]);
  if (!founder || !who) return <h2 className="shrink-0 px-5 pt-4 pr-14 pb-5 font-display text-xl font-extrabold">Ce portrait n&apos;est plus accroché</h2>;
  const mine = id === data.me;
  return (
    <div className="min-h-0 overflow-y-auto px-5 pt-14 pb-7 md:px-8">
      <span ref={wall} className="vg-work vg-ancestor mx-auto block w-fit" />
      <div className="vg-cartel mx-auto mt-6">
        <h2 className="font-display text-xl font-extrabold break-words">{who.name}</h2>
        <p>L&apos;aile des fondateurs du CLHUB</p>
        {!totem && <p className="mt-1">En attente de {mine ? "ton" : "son"} animal totem</p>}
        {founder.motto && <p className="mt-1 font-semibold italic break-words">« {founder.motto} »</p>}
      </div>
      {mine && !writing && (
        <div className="mt-4 text-center">
          <Button variant="ghost" onClick={() => setWriting(true)}>
            {founder.motto ? "Modifier ma devise" : "Écrire ma devise"}
          </Button>
        </div>
      )}
      {mine && writing && (
        <form
          className="mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            const motto = String(new FormData(e.currentTarget).get("motto")).replace(/\s+/g, " ").trim();
            start(async () => {
              const ok = await writeMottoAction(motto).catch(() => false);
              if (!ok) return toast("Ta devise n'a pas pu être enregistrée. Réessaie.");
              patchVillage((d) => ({ ...d, founders: d.founders.map((f) => (f.id === id ? { ...f, motto: motto || null } : f)) }));
              setWriting(false);
            });
          }}
        >
          <label className="block text-sm font-semibold">
            Ta devise <span className="font-normal text-muted">(vide pour l&apos;enlever)</span>
            <input name="motto" maxLength={MOTTO_MAX} defaultValue={founder.motto ?? ""} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface-raised px-3 text-base text-ink" />
          </label>
          <span className="mt-3 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setWriting(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={pending}>
              Graver sur la plaque
            </Button>
          </span>
        </form>
      )}
    </div>
  );
}
